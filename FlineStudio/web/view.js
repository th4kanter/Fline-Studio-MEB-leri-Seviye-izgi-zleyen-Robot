import {points,clamp,rad} from './geometry.js'
const mint='#43e1b4', amber='#ffb35a'
function ctx(canvas){
 let d=window.devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight
 if(canvas.width!=Math.round(w*d)||canvas.height!=Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 let c=canvas.getContext('2d')
 c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return [c,w,h]
}
function box(c,x,y,w,h,color,r=0){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function path(c,pts,col,width=1,fill=false){
 c.beginPath();for(let [x,y] of pts)c.lineTo(x,y)
 if(fill){c.fillStyle=col;c.fill()}else{c.lineWidth=width;c.strokeStyle=col;c.stroke()}
}
function dot(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function label(c,s,x,y,col,font='10px monospace',align='left'){c.font=font;c.fillStyle=col;c.textAlign=align;c.fillText(s,x,y)}
export function robot(c,a,f,show=true){
 let front=a.front,back=front-a.chassis,Y=a.plate/2,b=a.spacing/2,r=a.diam/2
 c.save()
 c.shadowColor='#000c';c.shadowBlur=8
 if(show){
  path(c,[[front,-8],[front+a.range,-24],[front+a.range,24],[front,8]],f?.obstacle?'#ff776966':'#43e1b423',1,true)
  path(c,[[front,-8],[front+a.range,-24],[front+a.range,24],[front,8]],'#43e1b47a',1)
 }
 let body=[[back+9,-Y],[50,-Y],[front-28,-33],[front-26,-43],[front,-43],[front,43],[front-26,43],[front-28,33],[50,Y],[back+9,Y],[back,Y-10],[back,-Y+10],[back+9,-Y]]
 path(c,body,'#f5b832',1,true);c.shadowBlur=0;path(c,body,'#ffe198',2)
 for(let i=0;i<3;i++)box(c,front-45-i*12,-22,6,44,'#513b20',2)
 for(let side of [-1,1]){
  c.save();c.scale(1,side)
  box(c,-9,9,19,b-4,'#ccd2d5',2);box(c,-12,39,24,18,'#8d682a',3)
  box(c,-r-2,b-a.tireW/2-2,2*r+4,a.tireW+4,'#87949f',4)
  box(c,-r,b-a.tireW/2,2*r,a.tireW,'#171c25',3)
  let phase=((side<0?f?.angleL:f?.angleR)||0)*r
  for(let x=-r+((phase%6)+6)%6;x<r;x+=6)box(c,x,b-a.tireW/2+1,2,a.tireW-2,'#3f4a55')
  for(let x of [back+9,41,front-20]){dot(c,x,x==front-20?30:Y-8,3.8,'#686766');dot(c,x,x==front-20?30:Y-8,2,'#cfd6e3')}
  c.restore()
 }
 box(c,back+8,-44,23,88,'#252d39',5);box(c,back+11,-40,17,80,'#198f81',5)
 box(c,back+11,22,17,9,'#50d8b1')
 box(c,8,-40,73,80,'#073947',5);box(c,11,-37,67,74,'#117379',4)
 for(let i=0;i<12;i++)for(let y of [-33,33])dot(c,16+i*5.1,y,1.65,'#f5d294')
 box(c,28,-17,29,34,'#1b2835',3);box(c,60,-14,16,28,'#ccd2d5',1)
 for(let i=0;i<5;i++)for(let x of [25,57])box(c,x,-12+i*6,4,3,'#bec7cf')
 dot(c,18,20,4,mint);dot(c,18,10,3,'#ff625d')
 for(let j=0;j<3;j++)path(c,[[74,20-j*5],[93,23-j*6],[front-a.nose,8-j*4]],['#222835','#ed632f','#fdeba5'][j],2.6)
 let q=front-a.nose,half=3.5*a.pitch+6
 box(c,q-7,-half,14,half*2,'#122939',2)
 for(let i=0;i<8;i++){
  let y=(i-3.5)*a.pitch,col=f&&f['q'+i]<500?'#efffff':mint
  box(c,q-3.5,y-3,7,6,col,1)
  if(show){dot(c,q,y,a.spot*a.sensorH/3,'#ffffff99');dot(c,q,y,1.2,'#183833')}
 }
 box(c,front-5,-10,9,20,'#1d242e',1);dot(c,front,0,3,f?.obstacle?'#ff5b47':mint)
 if(show)path(c,[[front+17,-14],[front+34,0],[front+17,14]],mint,6)
 c.restore()
}
export function blueprint(el,a,f){
 let [c,w,h]=ctx(el);c.translate(w/2,h/2);let s=Math.min(w/270,h/195);c.scale(s,s);c.translate(a.length/2-a.front,0);robot(c,a,f,false)
}
export class Scene{
 constructor(canvas){
  this.el=canvas;this.grid=true;this.lane=true;this.follow=false;this.trace=true;this.ruler=false;this.zoom=1;this.tilt=false
 }
 fit(t){this.zoom=1;this.cx=t.w/2;this.cy=t.h/2;this.follow=false}
 world(x,y){return [(x-this.w/2)/this.s+this.cx,(y-this.h/2)/this.sy+this.cy]}
 magnify(f,x=this.w/2,y=this.h/2){
  let [ax,ay]=this.world(x,y),z=clamp(this.zoom*f,.12,80)
  this.cx=ax-(ax-this.cx)*this.zoom/z;this.cy=ay-(ay-this.cy)*this.zoom/z;this.zoom=z
 }
 draw(state){
  const {track:t,settings:a,frame:f,rows,mode,selected,draft,open}=state
  let [c,w,h]=ctx(this.el);if(!w||!h)return
  let s=this.s=Math.max(.0001,Math.min((w-55)/t.w,(h-58)/t.h))*this.zoom
  this.w=w;this.h=h;this.sy=s*(this.tilt?.74:1)
  let x=f?.x??t.start[0],y=f?.y??t.start[1],yaw=f?.yaw??rad(t.start[2])
  if(this.follow){this.cx=x;this.cy=y}
  let [x0,y0]=this.world(0,0),[x1,y1]=this.world(w,h)
  c.fillStyle=t.bg;c.fillRect(0,0,w,h)
  let dark=parseInt(t.bg.slice(1,3),16)<145,grid=dark?'#8eabc0':'#394858'
  let step=10**Math.floor(Math.log10(105/s));if(step*s<24)step*=2
  c.save();c.scale(s,this.sy);c.translate(-x0,-y0)
  c.lineJoin='round';c.lineCap='round'
  if(this.grid){
   for(let i=Math.floor(x0/step);i<=x1/step;i++)path(c,[[i*step,y0],[i*step,y1]],grid+(i%5?'14':'25'),1/s)
   for(let i=Math.floor(y0/step);i<=y1/step;i++)path(c,[[x0,i*step],[x1,i*step]],grid+(i%5?'14':'25'),1/s)
   for(let i=Math.floor(x0/step/5);i<=x1/step/5;i++)for(let j=Math.floor(y0/step/5);j<=y1/step/5;j++){
    let x=i*step*5,y=j*step*5
    path(c,[[x-3/s,y],[x+3/s,y]],grid+'77',1/s);path(c,[[x,y-3/s],[x,y+3/s]],grid+'77',1/s)
   }
  }
  c.strokeStyle=grid+'40';c.lineWidth=1/s;c.setLineDash([4/s,5/s]);c.strokeRect(0,0,t.w,t.h);c.setLineDash([])
  for(let i of [0,t.w])for(let j of [0,t.h])path(c,[[i+(i?-13:13)/s,j],[i,j],[i,j+(j?-13:13)/s]],grid+'ac',1.5/s)
  let pieces=t.parts.map(p=>({...p,pts:points(p)})),ink=pieces.filter(p=>['line','curve','arc'].includes(p.kind))
  if(this.lane){
   for(let [width,col] of [[t.lane+2/s,dark?'#364350':'#a6b2c0'],[t.lane,dark?'#1c252f':'#dde4ea']]){
    c.beginPath()
    for(let p of ink){c.moveTo(...p.pts[0]);for(let pt of p.pts)c.lineTo(...pt)}
    c.strokeStyle=col;c.lineWidth=width;c.stroke()
   }
  }
  for(let p of ink)path(c,p.pts,t.ink,p.width)
  for(let p of pieces.filter(p=>p.kind=='gap'))path(c,p.pts,t.bg,p.width)
  for(let p of pieces.filter(p=>['gate','obstacle'].includes(p.kind))){
   let [x,y]=p.p;dot(c,x,y,p.width/2,p.kind=='gate'&&open?'#43e1b442':'#c36e38')
   label(c,p.kind=='gate'?'K':'!',x,y+4/s,'white','bold '+12/s+'px sans-serif','center')
  }
  let [fx,fy,fa,fw]=t.finish
  c.save();c.translate(fx,fy);c.rotate(rad(fa))
  let unit=fw/10
  for(let i=0;i<2;i++)for(let j=0;j<10;j++)box(c,(i-1)*unit,(j-5)*unit,unit+.4,unit+.4,(i+j)%2?'#13181e':'#d5dee5')
  c.restore()
  if(this.trace&&rows.length){
   c.lineWidth=2/s;c.beginPath()
   for(let i=Math.max(0,rows.length-2400);i<rows.length;i++)c.lineTo(rows[i].x,rows[i].y)
   c.strokeStyle='#22d9aeaa';c.stroke()
   for(let i=Math.max(1,rows.length-2400);i<rows.length;i++)if(rows[i].lost&&!rows[i-1].lost)dot(c,rows[i].x,rows[i].y,4/s,'#ff6553')
  }
  if(mode=='track'&&pieces[selected]){
    let part=pieces[selected];path(c,part.pts,'#10dbac99',part.width+4/s)
    if(part.kind=='curve')path(c,Array.from({length:4},(_,i)=>part.p.slice(i*2,i*2+2)),amber,1/s)
    for(let i=0;i<(part.kind=='arc'?2:part.p.length);i+=2)dot(c,part.p[i],part.p[i+1],5/s,amber)
  }
  if(draft){path(c,points(draft),amber,draft.width);if(draft.kind=='gap')label(c,Math.hypot(draft.p[0]-draft.p[2],draft.p[1]-draft.p[3]).toFixed(1)+' mm',draft.p[2],draft.p[3]-12/s,amber,12/s+'px monospace')}
  if(state.inspect){
   const r=state.inspect
   dot(c,r.x,r.y,9/s,'#ffa75077');dot(c,r.x,r.y,4/s,'#ff9b3a')
   label(c,r.t.toFixed(2)+' s',r.x,r.y-15/s,'#ffa442','bold '+12/s+'px monospace','center')
  }
  c.save();c.translate(x,y);c.rotate(yaw);robot(c,a,f);c.restore()
  c.restore()
  if(this.zoom<2.1&&mode!='track'){
   let px=(x-x0)*s,py=(y-y0)*this.sy
   if(px>0&&px<w&&py>0&&py<h){
    let pos=py>h*.52?-1:1,off=Math.max(44,a.width/2*s+30)
    path(c,[[px,py+pos*(a.width*s/2+3)],[px,py+pos*off]],'#46deb2a8')
    box(c,px-35,py+pos*off-10,70,20,'#113e37',4)
    label(c,'FLINE  01',px,py+pos*off+3.5,'#76f7ce','bold 10px monospace','center')
   }
  }
  if(this.ruler||mode=='track'){
   box(c,0,0,w,18,'#141b23ee');box(c,0,0,30,h,'#141b23ee')
   for(let i=Math.ceil(x0/step);i<x1/step;i++)if(i%2==0)label(c,(i*step).toFixed(0),(i*step-x0)*s,12,'#a2b1be','9px monospace','center')
   for(let j=Math.ceil(y0/step);j<y1/step;j++)if(j%2==0)label(c,(j*step).toFixed(0),2,(j*step-y0)*this.sy,'#a2b1be','9px monospace')
  }
  let scale=step;while(scale*s<50)scale*=2
  const el=document.querySelector('#scale')
  el.style.width=scale*s+'px';el.textContent=scale<1000?scale.toFixed(1).replace('.0','')+' mm':scale/1000+' m'
  document.querySelector('#percent').textContent=Math.round(this.zoom*100)+'%'
 }
}
export const charts={
 speed:[['speed','Hız · m/s',mint],['maxSpeed','En yüksek · m/s','#7aa6fe']],
 error:[['error','PID hatası',mint],['optical','QTR hatası','#f5bb60']],
 pwm:[['pwmL','Sol PWM','#67a7ff'],['pwmR','Sağ PWM',amber]],
 slip:[['slipL','Sol kayma · m/s','#67a7ff'],['slipR','Sağ kayma · m/s',amber]],
 amp:[['ampL','Sol · A','#67a7ff'],['ampR','Sağ · A',amber]],
 distance:[['distance','Aks sapması · mm',mint]],
 yaw:[['omega','Dönüş · rad/s',mint],['lateral','Yanal ivme · m/s²',amber]],
 rc:Array.from({length:8},(_,i)=>['rc'+i,'S'+(i+1)+' · µs','hsl('+i*43+',80%,66%)'])
}
export function plot(el,rows,kind,all,inspect){
 let [c,w,h]=ctx(el);if(!w||!h)return
 let list=charts[kind],data=all?rows:rows.slice(-1000)
 let hi=.01,lo=0
 for(let f of data)for(let [k] of list){if(k=='error'&&!f.hasPID)continue;lo=Math.min(lo,f[k]);hi=Math.max(hi,f[k])}
 let scale=(h-31)/(hi-lo),begin=data[0]?.t||0,end=data.at(-1)?.t||0
 let X=i=>55+(w-70)*i/Math.max(1,data.length-1)
 for(let i=0;i<4;i++){
   let y=10+i*(h-31)/3
   label(c,(hi-i*(hi-lo)/3).toFixed(hi-lo>100?0:2),47,y+3,'#92a2b7','10px monospace','right')
   path(c,[[55,y],[w-12,y]],'#2a3542')
 }
 for(let i=0;i<6;i++)label(c,(begin+i*(end-begin)/5).toFixed(1)+'s',55+i*(w-88)/5,h-4,'#8295a8','10px monospace','center')
 if(data.length<2){label(c,'Çalıştırınca ölçümler burada görünür',w/2,h/2,'#9aacbb','12px sans-serif','center');return}
 for(let i=1;i<data.length;i++)if(data[i].lost&&!data[i-1].lost)path(c,[[X(i),8],[X(i),h-20]],'#f96957')
 for(let [k,_,color] of list){
  c.beginPath()
  for(let i=0;i<data.length;i++)if(k!='error'||data[i].hasPID)c.lineTo(X(i),10+(hi-data[i][k])*scale)
  c.lineWidth=1.5;c.strokeStyle=color;c.stroke()
 }

 if(inspect){
  let x=X(Math.round((inspect.t-begin)*100))
  if(x>=54&&x<w){
   path(c,[[x,7],[x,h-20]],amber)
   const text=inspect.t.toFixed(2)+' s  ·  '+inspect.speed.toFixed(2)+' m/s  ·  '+Math.round(inspect.x)+', '+Math.round(inspect.y)+' mm'
   let left=clamp(x-108,56,w-246)
   box(c,left,2,233,19,'#293542',4);label(c,text,left+6,15,'#ffcd98','11px monospace')
  }
 }
}
