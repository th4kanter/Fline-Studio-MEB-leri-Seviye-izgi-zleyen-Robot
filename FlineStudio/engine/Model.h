#pragma once
#include <iostream>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <stdexcept>
#include <iomanip>
#include "Params.h"
namespace fl {
constexpr double pi=3.141592653589793, dt=.0005, g=9.80665;
using std::min;
using std::max;
using std::clamp;
struct Vec {
    double x=0,y=0;
    Vec operator+(Vec b) const{return {x+b.x,y+b.y};}
    Vec operator-(Vec b) const{return {x-b.x,y-b.y};}
    Vec operator*(double k) const{return {x*k,y*k};}
    double dot(Vec b) const{return x*b.x+y*b.y;}
    double norm() const{return std::hypot(x,y);}
};
struct Stroke {
    Vec a,d; double r,inv; int type;
    Vec offset(Vec p) const {Vec b=p-a;return b-d*clamp(b.dot(d)*inv,0.,1.);}
    double distance(Vec p) const {return offset(p).norm();}
};
struct Track {
    std::vector<Stroke> ink,holes,blocks;
    Vec finish,normal;
    double surface=1,contrast=1,finishWidth=180;
    int inverted=0;
    void load(std::istream& in){
        double angle;int n;
        in>>inverted>>surface>>contrast>>finish.x>>finish.y>>angle>>finishWidth>>n;
        normal={cos(angle),sin(angle)};
        for(int i=0;i<n;i++){
            Stroke s{};Vec b;
            in>>s.type>>s.a.x>>s.a.y>>b.x>>b.y>>s.r;
            s.d=b-s.a;s.inv=1/max(1.e-10,s.d.dot(s.d));
            (s.type>1?blocks:s.type?holes:ink).push_back(s);
        }
    }
    double nearest(Vec p,bool edge=false)const{
        double best=1e8;
        for(const auto& s:ink){
            double r=edge?s.r:0;
            if(p.x<min(s.a.x,s.a.x+s.d.x)-best-r || p.x>max(s.a.x,s.a.x+s.d.x)+best+r ||
               p.y<min(s.a.y,s.a.y+s.d.y)-best-r || p.y>max(s.a.y,s.a.y+s.d.y)+best+r)continue;
            best=min(best,s.distance(p)-r);
        }
        if(edge)for(auto& s:holes)best=max(best,s.r-s.distance(p));
        return best;
    }
};
struct Drive {
    double omega=0,roll=0,pwm=0,amp=0,volt=0,force=0,slip=0,tau=0,load=0;
    double rate,freeSpeed,i0,stall,lag,torque;
    void configure(double rated,double rpm,double idle,double locked,double ms,double t,double gear){
        rate=rated;freeSpeed=rpm*pi/30/gear;i0=idle;stall=locked;lag=ms*.001;torque=t*gear*.001;
    }
    double electrical(double bus,double drop){
        double duty=std::abs(pwm)/255.,dir=pwm<0?-1:1;
        double emf=omega/freeSpeed*rate*(1-i0/stall);
        // Average PWM, series resistance and current-dependent bridge drop.
        double R=rate/stall;
        double net=dir*duty*max(0.,bus-drop*.65)-emf;
        amp=duty==0?0:net/(R+duty*.35*drop);
        volt=dir*duty*max(0.,bus-drop*(.65+.35*std::abs(amp)));
        return max(0.,dir*amp)*duty;
    }
    void wheel(double speed,double side,double normal,double mu,const Params& c){
        double r=c.diam*.0005;
        double inertia=c.wheelMass*.0005*r*r;
        double target=torque*(amp-i0*std::tanh(omega/5.0))/(stall-i0);
        if(!pwm) target=-0.00025*std::tanh(omega/5.);
        tau+=(target-tau)*(1-exp(-dt/lag));
        load=normal;
        slip=omega*r-speed;
        double cap=sqrt(max(0.,mu*mu*load*load-side*side));
        // Semi-implicit tire relaxation. Impulse cannot overshoot rolling speed.
        double free=omega+dt*tau/inertia;
        double need=(free*r-speed)*inertia/(dt*r*r);
        force=clamp(cap*std::tanh((free*r-speed)/c.slipScale),-std::abs(need),std::abs(need));
        omega=clamp(free-dt*r*force/inertia,-freeSpeed*max(1.,c.bus/rate),freeSpeed*max(1.,c.bus/rate));
        roll+=omega*dt;
    }
};
struct Power {
    double soc=0,bus=0,cell=0,amps=0,watts=0,ib=0,peak=0;
    bool overload=false,channel=false;
    void step(Drive& l,Drive& r,const Params& c){
        double ocv=3.+(c.full-3.)*soc;
        double source=c.cellR/1000.;
        double vmax=soc>0?c.bus:0;
        // Solve converter/load intersection. Peak limit applies to both channels together.
        double lo=0,hi=vmax;
        auto draw=[&](double v){return l.electrical(v,c.drop)+r.electrical(v,c.drop)+c.aux/max(3.,v);};
        double demand=draw(vmax);
        double available=source>0?ocv*ocv/(4*source)*c.eff/100:1e6;
        for(int i=0;i<14;i++){
            double v=(lo+hi)/2,a=draw(v);
            if(v>vmax-c.boostR*a||a>c.peak||a*v>available)hi=v;else lo=v;
        }
        bus=lo;amps=draw(bus);
        if(bus<0.1){bus=amps=l.amp=r.amp=l.volt=r.volt=0;}
        watts=bus*amps;
        cell=(ocv+sqrt(max(0.,ocv*ocv-4*source*watts*100/c.eff)))/2;
        ib=watts*100/c.eff/cell;
        soc=max(0.,soc-ib*dt/(3.6*c.capacity));
        peak=max(peak,demand);
        overload=demand>c.continuous;
        channel=max(fabs(l.amp),fabs(r.amp))>c.limit;
    }
};
struct Motion {
    // Axle coordinates in mm, CG velocities in body axes in m/s. Y right, yaw clockwise.
    Vec pos,heading,leftToRight;
    double yaw=0,u=0,v=0,w=0,acc=0,lat=0,top=0,elapsed=0,travel=0,lastLap=0,lapStart=0;
    bool unloaded=false,hit=false,gateOpen=false,obstacle=false;
    int laps=0;
    Drive L,R;Power power;
    void orient(){heading={cos(yaw),sin(yaw)};leftToRight={-heading.y,heading.x};}
    Vec point(double x,double y=0)const{return pos+heading*x+leftToRight*y;}
    void init(const Params& c){
        orient();
        L.configure(c.ratedL,c.rpmL,c.idleL,c.stallL,c.lagL,c.torqueL,c.ratioL/c.refGearL);
        R.configure(c.ratedR,c.rpmR,c.idleR,c.stallR,c.lagR,c.torqueR,c.ratioR/c.refGearR);
        power.soc=c.charge/100; power.step(L,R,c);
    }
    void proximity(const Params& c,const Track& track){
        obstacle=false;hit=false;
        for(auto& s:track.blocks){
            if(s.type==3&&gateOpen)continue;
            Vec rel=s.a-pos;
            double x=rel.dot(heading),y=rel.dot(leftToRight);
            if(x>=c.front-s.r&&x<c.front+c.range+s.r&&fabs(y)<s.r+8+.1*max(0.,x-c.front))obstacle=true;
            double dx=x-clamp(x,c.front-c.length,c.front),dy=max(0.,fabs(y)-c.width/2);
            if(dx*dx+dy*dy<s.r*s.r)hit=true;
        }
    }
    void tick(const Params& c,const Track& track){
        power.step(L,R,c);
        const double m=c.mass*.001,b=c.spacing*.0005,x=c.cg*.001,y=c.cgY*.001,h=c.cgH*.001,a=c.support*.001;
        double iz=m*(c.length*c.length+c.width*c.width)*1e-6*c.inertia/12;
        double mu=c.grip*c.floor*track.surface;
        double nf=m*(g*x-acc*h)/a;
        unloaded=nf<0||nf>m*g;
        nf=clamp(nf,0.,m*g);
        double nr=m*g-nf,transfer=m*(lat*h-g*y)/(2*b);
        if(fabs(transfer)>nr/2) unloaded=true;
        double nl=clamp(nr/2+transfer,0.,nr);
        double side=-mu*std::tanh((v-w*x)/c.slipScale);
        double yl=side*nl,yr=side*(nr-nl),yf=clamp(-c.caster*(v+w*(a-x)),-nf*mu,nf*mu);
        L.wheel(u+w*(b+y),yl,nl,mu,c);
        R.wheel(u-w*(b-y),yr,nr-nl,mu,c);
        double fx=L.force+R.force,fy=yl+yr+yf;
        double ax=fx/m-c.roll*g*std::tanh(u/.025),ay=fy/m;
        double alpha=(b*(L.force-R.force)+y*fx-x*(yl+yr)+(a-x)*yf-.0006*w)/iz;
        double oldU=u;
        u+=(ax+w*v)*dt;v+=(ay-w*oldU)*dt;w+=alpha*dt;
        acc+=.12*(ax-acc);lat+=.12*(ay-lat);
        Vec prev=pos; double prevYaw=yaw;
        yaw+=w*dt;orient();
        pos=pos+(heading*(u+w*y)+leftToRight*(v-w*x))*(1000*dt);
        proximity(c,track);
        if(hit){pos=prev;yaw=prevYaw;orient();u=v=w=0;}
        top=max(top,hypot(u,v)); elapsed+=dt;travel+=(pos-prev).norm();
        Vec q=pos-track.finish;
        if((prev-track.finish).dot(track.normal)<0&&q.dot(track.normal)>=0&&q.norm()<track.finishWidth*.5&&travel>c.length){
            ++laps;lastLap=elapsed-lapStart;lapStart=elapsed;travel=0;
        }
        if(!std::isfinite(u+v+w+pos.x+pos.y)||fabs(w)>1000)throw std::runtime_error("Sayısal kararsızlık. Kütle, iz ve tutuşu kontrol edin.");
    }
};
}
