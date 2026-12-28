export const rad=d=>d*Math.PI/180, deg=r=>r*180/Math.PI, clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
export const kinds={line:'Düz çizgi',curve:'Bézier',arc:'Viraj',gap:'Kesinti',obstacle:'Engel',gate:'Kapı'}
export const blank=()=>({name:'Yeni pist',w:3500,h:2100,start:[480,1050,0],finish:[3000,1050,0,210],surface:1,contrast:1,bg:'#11171e',ink:'#f0f4f7',inverse:true,line:24,lane:300,parts:[]})
export function points(part){
 const {kind,p}=part
 if(kind=='line'||kind=='gap')return [p.slice(0,2),p.slice(2)]
 if(kind=='obstacle'||kind=='gate')return [p.slice(),p.slice()]
 if(kind=='arc'){
   let [x,y,a,r,d]=p,k=rad(a),s=Math.sign(d)||1
   let n=Math.ceil(Math.abs(d)/3)+1
   return Array.from({length:n+1},(_,i)=>[x+s*r*(Math.sin(k+rad(d)*i/n)-Math.sin(k)),y+s*r*(Math.cos(k)-Math.cos(k+rad(d)*i/n))])
 }
 let n=60
 return Array.from({length:n+1},(_,i)=>{
   let t=i/n,u=1-t
   return [0,1].map(j=>u*u*u*p[j]+3*u*u*t*p[j+2]+3*u*t*t*p[j+4]+t*t*t*p[j+6])
 })
}
export function validate(t){
 if(!t||typeof t.name!='string'||!Array.isArray(t.parts)||typeof t.inverse!='boolean'||!/^#[0-9a-f]{6}$/i.test(t.ink)||!/^#[0-9a-f]{6}$/i.test(t.bg))throw Error('Pist biçimi tanınmadı.')
 if(![t.w,t.h,t.line,t.lane,t.surface,t.contrast,...t.start,...t.finish].every(Number.isFinite)||t.w<100||t.h<100||t.start.length!==3||t.finish.length!==4||t.lane<=0||t.line<1||t.parts.length>1000)throw Error('Ölçüleri kontrol edin.')
 let n=0
 for(let s of t.parts){
  if(!Object.hasOwn(kinds,s.kind)||s.p.length!==({curve:8,line:4,gap:4,arc:5,obstacle:2,gate:2})[s.kind]||!s.p.every(Number.isFinite)||!Number.isFinite(s.width)||s.width<=0||(s.kind=='arc'&&(Math.abs(s.p[4])>720||s.p[3]<1)))throw Error('Pist parçası hatalı.')
  n+=points(s).length-1
 }
 if(n>12000)throw Error('Pist çok ayrıntılı. En çok 12000 alt parça.')
 return t
}
export function geometry(t){
 validate(t)
 let segments=[],length=0
 for(let part of t.parts){
  let pts=points(part),type=({gap:1,obstacle:2,gate:3})[part.kind]||0
  for(let i=1;i<pts.length;i++){
    let a=pts[i-1],b=pts[i]
    if(!type)length+=Math.hypot(a[0]-b[0],a[1]-b[1])
    segments.push([type,...a,...b,part.width/2])
  }
 }
 const convert=([x,y,a,...rest])=>[x,y,rad(a),...rest]
 return {segments,length,start:convert(t.start),finish:convert(t.finish),inverse:t.inverse,surface:t.surface,contrast:t.contrast}
}
export function hitPart(t,x,y,eps){
 let hit=-1,best=Infinity
 t.parts.forEach((s,j)=>{
   let v=points(s)
   for(let i=1;i<v.length;i++){
    let [a,b]=v[i-1],u=v[i][0]-a,w=v[i][1]-b
    let k=clamp(((x-a)*u+(y-b)*w)/(u*u+w*w||1),0,1)
    let d=Math.hypot(x-a-u*k,y-b-w*k)-s.width/2
    if(d<eps&&d<=best){best=d;hit=j}
   }
 })
 return hit
}
export function newPart(tool,a,b,width,radius,angle,heading){
 let [x,y]=a,[u,v]=b,dx=u-x,dy=v-y
 if(tool=='arc')return {kind:'arc',p:[x,y,heading,radius,angle],width}
 if(tool=='curve')return {kind:'curve',p:[x,y,x+dx*.4-dy*.45,y+dy*.4+dx*.45,u-dx*.4+dy*.45,v-dy*.4-dx*.45,u,v],width}
 if(['obstacle','gate'].includes(tool))return {kind:tool,p:[x,y],width:radius*2}
 return {kind:tool,p:[x,y,u,v],width:tool=='gap'?width*2:width}
}
