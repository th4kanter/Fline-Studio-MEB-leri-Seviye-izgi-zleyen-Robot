#pragma once
#include <cstdint>
#include <cstdlib>
#include <cmath>
#include <cstring>
#include <cstdio>
#include <algorithm>
#include <string>
#include <sstream>
#include <iomanip>
#include <type_traits>
#include <stdexcept>
using std::max;
using std::min;
using std::abs;
using byte=uint8_t;
using boolean=bool;
using word=uint16_t;
using String=std::string;
constexpr int LOW=0,HIGH=1,INPUT=0,OUTPUT=1,INPUT_PULLUP=2,LED_BUILTIN=13;
constexpr int A0=14,A1=15,A2=16,A3=17,A4=18,A5=19;
constexpr int DEC=10,HEX=16,OCT=8,BIN=2;
constexpr double PI=3.141592653589793,TWO_PI=2*PI,HALF_PI=PI/2;
#define F(s) (s)
#define bit(x) (1UL<<(x))
#define bitRead(x,b) (((x)>>(b))&1)
#define bitSet(x,b) ((x)|=bit(b))
#define bitClear(x,b) ((x)&=~bit(b))
#define bitWrite(x,b,v) ((v)?bitSet(x,b):bitClear(x,b))
template<class T,class L,class H> T constrain(T x,L a,H b){return x<a?T(a):x>b?T(b):x;}
template<class T>T sq(T x){return x*x;}
inline double radians(double d){return d*PI/180;}
inline double degrees(double r){return r*180/PI;}
inline long map(long x,long a,long b,long c,long d){if(a==b)throw std::runtime_error("map: aralık sıfır");return (x-a)*(d-c)/(b-a)+c;}
void pinMode(int,int);
void digitalWrite(int,int);
int digitalRead(int);
int analogRead(int);
void analogWrite(int,int);
uint32_t millis();
uint32_t micros();
void delay(uint32_t);
void delayMicroseconds(uint32_t);
void yield();
void simSerial(const std::string&);
void simBaud(unsigned long);
double simTune(const char*,double);
void simPID(double kp,double ki,double kd,double error,double previous,double integral,double base);
int simScale(int index,int raw);
void simRC(const uint8_t*,int,unsigned int,unsigned int*);
class SerialPort {
public:
    void begin(unsigned long b){simBaud(b);}
    operator bool() const {return true;}
    size_t print(const std::string& s){simSerial(s);return s.size();}
    size_t print(const char* s){return print(std::string(s));}
    size_t print(char c){return print(std::string(1,c));}
    template<typename T> typename std::enable_if<std::is_integral<T>::value,size_t>::type
    print(T v,int base=DEC){
        if(base==DEC)return print(std::to_string(v));
        if(base<2||base>36)throw std::runtime_error("Serial: geçersiz sayı tabanı");
        uint32_t n=uint32_t(v);std::string s;
        do{s="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[n%base]+s;n/=base;}while(n);
        return print(s);
    }
    size_t print(double d,int places=2){std::ostringstream o;o<<std::fixed<<std::setprecision(constrain(places,0,12))<<d;return print(o.str());}
    template<class... T>size_t println(T... v){return print(v...)+print("\r\n");}
    size_t println(){return print("\r\n");}
};
extern SerialPort Serial;
