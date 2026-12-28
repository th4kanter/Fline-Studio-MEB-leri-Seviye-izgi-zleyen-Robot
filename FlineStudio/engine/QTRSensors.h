#pragma once
#include "Arduino.h"
constexpr uint8_t QTR_NO_EMITTER_PIN=255,QTR_EMITTERS_OFF=0,QTR_EMITTERS_ON=1,QTR_EMITTERS_ON_AND_OFF=2;
enum class QTRReadMode:uint8_t {Off,On,OnAndOff,Manual};
class QTRSensors {
protected:
    uint8_t pins[8]{},count=0,emit=255;
    uint16_t timeout=2500,last=0,lo[8]{},hi[8]{};
    bool rc=false;
    void check()const{if(!rc||!count)throw std::runtime_error("QTR: setTypeRC ve setSensorPins gerekli");}
    void modeCheck(QTRReadMode mode)const{
        if(mode!=QTRReadMode::On && mode!=QTRReadMode::Manual)
            throw std::runtime_error("QTR: yalnız On ve Manual ölçüm kipleri desteklenir");
    }
    template<class T> void sample(T *out,QTRReadMode mode){
        check();modeCheck(mode);
        if(mode==QTRReadMode::On)emittersOn();
        unsigned int raw[8];simRC(pins,count,timeout,raw);
        for(int i=0;i<count;i++)out[i]=raw[i];
        if(mode==QTRReadMode::On)emittersOff();
    }
    template<class T> void calibrated(T* out,QTRReadMode mode){
        if(!calibrationOn.initialized)throw std::runtime_error("QTR: önce calibrate() çağırın veya read() kullanın");
        sample(out,mode);
        for(int i=0;i<count;i++){
            int span=int(hi[i])-lo[i];
            out[i]=span>0?constrain(1000*(int(out[i])-lo[i])/span,0,1000):0;
        }
    }
    template<class T>uint16_t line(T* out,bool white,QTRReadMode mode){
        calibrated(out,mode);
        bool found=false;uint32_t sum=0,weighted=0;
        for(int i=0;i<count;i++){
            int v=white?1000-out[i]:out[i];
            if(v>200)found=true;
            if(v>50){sum+=v;weighted+=1000*i*v;}
        }
        if(!found)return last<(count-1)*500?0:(count-1)*1000;
        last=weighted/sum;return last;
    }
public:
    struct Data{bool initialized;uint16_t *minimum,*maximum;};
    Data calibrationOn{false,lo,hi};
    void setTypeRC(){rc=true;}
    void setSensorPins(const uint8_t *p,uint8_t n){
        if(n<1||n>8)throw std::runtime_error("QTR: 1…8 kanal gerekli");
        count=n;std::copy(p,p+n,pins);resetCalibration();calibrationOn.initialized=false;
    }
    void setEmitterPin(uint8_t p){emit=p;}
    void setTimeout(uint16_t t){timeout=t;}
    uint16_t getTimeout()const{return timeout;}
    void emittersOn(){if(emit!=255){pinMode(emit,OUTPUT);digitalWrite(emit,HIGH);delayMicroseconds(200);}}
    void emittersOff(){if(emit!=255){pinMode(emit,OUTPUT);digitalWrite(emit,LOW);delayMicroseconds(200);}}
    void resetCalibration(){for(int i=0;i<count;i++){lo[i]=timeout;hi[i]=0;}}
    void calibrate(QTRReadMode mode=QTRReadMode::On){
        uint16_t minimum[8],maximum[8]{},vals[8];std::fill_n(minimum,8,timeout);
        for(int k=0;k<10;k++){
            sample(vals,mode);
            for(int i=0;i<count;i++){minimum[i]=min(minimum[i],vals[i]);maximum[i]=max(maximum[i],vals[i]);}
        }
        for(int i=0;i<count;i++){lo[i]=min(lo[i],maximum[i]);hi[i]=max(hi[i],minimum[i]);}
        calibrationOn.initialized=true;
    }
    template<class T>void read(T* v,QTRReadMode m=QTRReadMode::On){sample(v,m);}
    template<class T>void readCalibrated(T* v,QTRReadMode m=QTRReadMode::On){calibrated(v,m);}
    template<class T>uint16_t readLineBlack(T* v,QTRReadMode m=QTRReadMode::On){return line(v,false,m);}
    template<class T>uint16_t readLineWhite(T* v,QTRReadMode m=QTRReadMode::On){return line(v,true,m);}
};
class QTRSensorsRC: public QTRSensors {
    QTRReadMode legacy(uint8_t m){if(m!=1)throw std::runtime_error("QTR v3: yalnız QTR_EMITTERS_ON desteklenir");return QTRReadMode::On;}
public:
    uint16_t *calibratedMinimumOn=lo,*calibratedMaximumOn=hi;
    QTRSensorsRC()=default;
    QTRSensorsRC(const uint8_t* p,uint8_t n,unsigned int t=2500,uint8_t e=255){init(p,n,t,e);}
    void init(const uint8_t* p,uint8_t n,unsigned int t=2500,uint8_t e=255){setTypeRC();setTimeout(t);setSensorPins(p,n);setEmitterPin(e);}
    void calibrate(uint8_t m=1){QTRSensors::calibrate(legacy(m));}
    template<class T> void read(T*v,uint8_t m=1){sample(v,legacy(m));}
    template<class T> void readCalibrated(T*v,uint8_t m=1){calibrated(v,legacy(m));}
    template<class T> unsigned int readLine(T*v,uint8_t m=1,uint8_t white=0){return line(v,white,legacy(m));}
};
