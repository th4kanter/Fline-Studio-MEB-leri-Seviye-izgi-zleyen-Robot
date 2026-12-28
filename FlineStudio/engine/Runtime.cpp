#include "Sensors.h"
#include "Arduino.h"
#include <array>
#include <limits>
#include <cstdlib>

namespace fl {
struct Pin {int mode=0,level=0,pwm=0,channel=-1; uint64_t charge=0,fall=0;};
struct Board {
    Params c;
    Motion m;
    Track track;
    Array q;
    Pin pin[20];
    int adc[6]{};
    double tune[4]{},pid[7]{};
    bool pidValid=false,baudSet=false;
    unsigned long baud=0;
    uint64_t now=0,next=500,until=0,reportAt=10000;
    std::string serial;
    Pin& get(int n){
        if(n<0||n>=20)throw std::runtime_error("Uno: geçersiz pin "+std::to_string(n));
        return pin[n];
    }
    void controls(){
        int gate;
        std::cin>>gate;m.gateOpen=gate;
        for(auto& v:tune)std::cin>>v;
        for(auto& s:q.ch)s.read(std::cin);
        for(auto& v:adc)std::cin>>v;
        if(!std::cin)std::exit(0);
    }
    void init(){
        c.load(std::cin);
        std::cin>>m.pos.x>>m.pos.y>>m.yaw;
        track.load(std::cin);
        controls();
        int i=0;
        for(double p:{c.pin0,c.pin1,c.pin2,c.pin3,c.pin4,c.pin5,c.pin6,c.pin7})get(int(p)).channel=i++;
        m.init(c);m.proximity(c,track);q.update(c,track,m,true);
    }
    bool lit(){return c.ledPin<0||get(c.ledPin).mode!=OUTPUT||get(c.ledPin).level;}
    int duration(int idx){return lit()?q.ch[idx].raw:65535;}
    int motor(int pwm,int dir,int inv){
        auto& p=get(pwm);
        return p.mode==OUTPUT?p.pwm*(get(dir).level==inv?1:-1):0;
    }
    void output(){
        std::cout<<"T "<<std::setprecision(9);
        auto send=[](double v){if(!std::isfinite(v))throw std::runtime_error("Sonlu olmayan telemetri");std::cout<<v<<' ';};
        auto& e=m.power;
        for(double x:{m.elapsed,m.pos.x,m.pos.y,m.yaw,m.u,m.v,hypot(m.u,m.v),m.acc,m.lat,m.w,m.top,
            track.ink.empty()?-1.:track.nearest(m.pos),q.error,double(q.lost),double(q.losses),double(m.laps),m.elapsed-m.lapStart,m.lastLap,
            e.bus,e.cell,e.soc*100,e.amps,e.ib,e.watts,e.peak,double(e.overload),double(e.channel),
            double(m.unloaded),double(m.obstacle),double(m.hit),double(pidValid)})send(x);
        for(auto& d:{m.L,m.R})for(double x:{d.pwm,d.omega*30/pi,d.amp,d.volt,d.slip,d.force,d.load,d.roll})send(x);
        for(auto& s:q.ch){send(s.raw);send(s.value);}
        for(auto n:pid)send(n);
        std::cout<<"\n";
        if(!serial.empty()){
            static const char *hex="0123456789abcdef";
            std::cout<<"S ";
            for(unsigned char b:serial)std::cout<<hex[b>>4]<<hex[b&15];
            std::cout<<"\n";serial.clear();
        }
    }
    void wait(){
        std::cout<<"END\n"<<std::flush;
        int ticks;
        if(!(std::cin>>ticks)||ticks<=0)std::exit(0);
        controls();until=now+uint64_t(ticks)*10000;
    }
    void advance(uint64_t us){
        uint64_t end=now+us;
        while(next<=end){
            now=next;next+=500;
            m.L.pwm=motor(c.pwmL,c.dirL,c.invL);m.R.pwm=motor(c.pwmR,c.dirR,c.invR);
            m.tick(c,track);q.update(c,track,m);
            if(now>=reportAt){
                output();reportAt+=10000;
                if(now>=until)wait();
            }
        }
        now=end;
    }
};
Board& board(){static Board b;return b;}
}
using fl::board;
void pinMode(int n,int mode){
    auto& b=board();auto& p=b.get(n);
    if(mode!=INPUT&&mode!=OUTPUT&&mode!=INPUT_PULLUP)throw std::runtime_error("pinMode: geçersiz mod");
    if(p.mode==OUTPUT&&p.level&&mode==INPUT&&p.channel>=0){
        double fraction=std::min(1.,double(b.now-p.charge)/10.);
        p.fall=b.now+uint64_t(b.duration(p.channel)*fraction);
    }
    if(mode!=OUTPUT){p.level=mode==INPUT_PULLUP;p.pwm=0;}
    p.mode=mode;b.advance(3);
}
void digitalWrite(int n,int val){
    auto& b=board();auto& p=b.get(n);p.level=!!val;p.pwm=p.level*255;
    if(p.level&&p.mode==OUTPUT)p.charge=b.now;
    if(!p.level&&p.mode==OUTPUT)p.fall=0;
    b.advance(4);
}
int digitalRead(int n){
    auto& b=board();auto& p=b.get(n);b.advance(4);
    if(p.mode==OUTPUT)return p.level;
    if(n==b.c.gatePin)return b.m.obstacle?int(b.c.active):!int(b.c.active);
    if(p.channel>=0)return b.now<p.fall||p.level;
    if(n>=14)return p.level||b.adc[n-14]>=512;
    return p.level;
}
int analogRead(int n){
    auto& b=board();if(n>=14)n-=14;
    if(n<0||n>=6)throw std::runtime_error("analogRead: A0…A5 bekleniyor");
    b.advance(104);
    if(n+14==b.c.gatePin)return (b.m.obstacle?b.c.active:!b.c.active)*1023;
    if(b.get(n+14).channel>=0)throw std::runtime_error("QTR-8RC analog giriş değil. RC süresi ölçün.");
    return b.adc[n];
}
void analogWrite(int n,int v){
    auto& b=board();auto& p=b.get(n);p.mode=OUTPUT;
    if(v<0||v>255)throw std::runtime_error("analogWrite: 0…255 dışında PWM");
    bool pwm=n==3||n==5||n==6||n==9||n==10||n==11;
    p.pwm=pwm?v:255*(v>=128);p.level=p.pwm>=128;b.advance(5);
}
uint32_t micros(){auto& b=board();b.advance(4);return uint32_t(b.now)&~3u;}
uint32_t millis(){auto& b=board();b.advance(2);return uint32_t(b.now/1000);}
void delay(uint32_t ms){board().advance(uint64_t(ms)*1000);}
void delayMicroseconds(uint32_t us){board().advance(us);}
void yield(){board().advance(1);}
SerialPort Serial;
void simBaud(unsigned long b){board().baud=b;board().baudSet=true;}
void simSerial(const std::string& s){
    auto& b=board();
    if(!b.baud)throw std::runtime_error("Önce Serial.begin(baud) çağırın");
    if(b.serial.size()<8192)b.serial.append(s,0,8192-b.serial.size());
    b.advance(s.size()*10000000ull/b.baud);
}
double simTune(const char* name,double fallback){
    auto& b=board();
    for(int i=0;i<4;i++)if(std::string(name)==std::array<const char*,4>{"Kp","Ki","Kd","Base"}[i])return b.tune[i];
    return fallback;
}
void simPID(double kp,double ki,double kd,double error,double previous,double integral,double base){
    auto& b=board();b.pidValid=true;int i=0;
    for(auto v:{kp,ki,kd,error,previous,integral,base})b.pid[i++]=v;
}
int simScale(int i,int raw){
    if(i<0||i>=8)throw std::runtime_error("QTR sıra numarası geçersiz");
    return board().q.ch[i].scale(raw);
}
void simRC(const uint8_t* pins,int n,unsigned int timeout,unsigned int* out){
    auto& b=board();
    for(int i=0;i<n;i++){
        auto& p=b.get(pins[i]);
        if(p.channel<0)throw std::runtime_error("QTR kablosu tanımsız: D"+std::to_string(pins[i]));
        p.mode=OUTPUT;p.level=1;p.charge=b.now;
    }
    b.advance(10);
    for(int i=0;i<n;i++){
        auto& p=b.get(pins[i]);p.mode=INPUT;p.level=0;
        unsigned int t=b.duration(p.channel);p.fall=b.now+t;
        out[i]=std::min(timeout,(t+3u)&~3u);
    }
    b.advance(timeout);
}
extern void setup();
extern void loop();
int main(){
    try{
        auto& b=board();b.init();b.output();b.wait();
        setup();for(;;){loop();b.advance(10);}
    }catch(const std::exception& ex){std::cout<<"ERR "<<ex.what()<<"\nEND\n"<<std::flush;return 1;}
}
