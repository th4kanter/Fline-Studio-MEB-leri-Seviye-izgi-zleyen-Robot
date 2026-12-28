#pragma once
#include "Model.h"
namespace fl {
struct Channel {
    int mode=0; // 0 normal, 1 disconnected (low), 2 stuck high
    double dust=0,bias=0,low=120,high=2600,filtered=0,jitter=0,extraLag=0,contrast=1;
    int raw=0,value=0;
    void read(std::istream& in){in>>mode>>dust>>bias>>low>>high>>jitter>>extraLag>>contrast;}
    int scale(int us) const{return clamp(int((us-low)*1000/max(1.,high-low)),0,1000);}
};
struct Array {
    Channel ch[8];
    uint32_t seed=739;
    double error=0,dist=0;bool lost=true,previous=true;
    int losses=0;
    double noise(){
        seed=1664525u*seed+1013904223u;return seed/2147483648.-1.;
    }
    void update(const Params& c,const Track& t,const Motion& m,bool initial=false){
        int sum=0,weighted=0;lost=true;
        double along=c.front-c.nose, height=c.sensorH/3;
        double spot=c.spot*height;
        double white=c.white*pow(height,1.70),black=c.black*pow(height,1.23);

        for(int i=0;i<8;i++){
            Channel& s=ch[i];
            double lag=c.qLag+s.extraLag;
            double mix=lag>0?1-exp(-dt*1000/lag):1;
            Vec p=m.point(along,(i-3.5)*c.pitch);
            double edge=t.nearest(p,true);
            double f=clamp(.5-.5*edge/spot,0.,1.);
            f=f*f*(3-2*f); // integrated spot near the closest edge
            double dark=t.inverted?1.-f:f;
            dark=(.5+(dark-.5)*t.contrast*s.contrast);
            double time=(white+(black-white)*dark)*(1.+s.dust/100.)+s.bias;
            s.filtered=initial?time:s.filtered+(time-s.filtered)*mix;
            s.raw=s.mode==1?0:s.mode==2?65535:clamp(int(std::round(s.filtered+(c.noise+s.jitter)*noise())),1,65534);
            s.value=s.scale(s.raw);
            int weight=t.inverted?1000-s.value:s.value;
            if(weight>c.threshold)lost=false;
            if(weight>50){weighted+=weight*i*1000;sum+=weight;}
        }
        if(sum && !lost)error=double(weighted)/sum-3500;
        if(!initial&&lost&&!previous)++losses;
        previous=lost;
    }
};
}
