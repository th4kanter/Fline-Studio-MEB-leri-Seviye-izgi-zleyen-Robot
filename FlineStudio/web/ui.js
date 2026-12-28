import {esc} from './editor.js'
export const $=id=>document.getElementById(id)
const icons={
 run:'M6 4L20 12 6 20Z',pause:'M6 4H9V20H6ZM15 4H18V20H15Z',stop:'M5 5H19V19H5Z',
 reset:'M3 5V11H9M3 11A9 9 0 1 1 5 18',restart:'M4 5V19M9 5L20 12 9 19Z',
 folder:'M2 7V5Q2 4 4 4H10L13 7H21Q22 7 22 9V19Q22 20 20 20H4Q2 20 2 19ZM2 9H22',
 save:'M4 3H16L21 8V21H3V3ZM8 3V9H16V3M8 21V14H16V21',down:'M6 10L12 16 18 10',check:'M4 12L9 17 20 6',
 layout:'M3 4H21V20H3ZM8 4V20M16 4V20M8 15H16',scene:'M2 7L12 2 22 7 12 12ZM2 12L12 17 22 12M2 17L12 22 22 17',
 robot:'M8 3V6M16 3V6M5 6H19V20H5ZM2 10V16M22 10V16M9 11V13M15 11V13M9 17H15',
 track:'M4 17Q2 3 9 4C17 5 8 16 17 16Q22 16 20 7M2 17H6V21H2ZM18 3H22V7H18Z',
 code:'M7 6L1 12 7 18M17 6L23 12 17 18M14 3L10 21',sensor:'M3 8Q12 0 21 8M6 12Q12 6 18 12M9 16Q12 13 15 16M11 20H13',
 pid:'M3 6H7M11 6H21M3 12H13M17 12H21M3 18H7M11 18H21M7 4H11V8H7ZM13 10H17V14H13ZM7 16H11V20H7Z',
 power:'M13 2L4 14H11L10 22 20 9H13Z',chart:'M3 3V21H21M6 15L10 10 14 13 21 5',battery:'M2 6H19V18H2ZM22 10V14M6 10V14M10 10V14M14 10V14',
 speed:'M3 18A10 10 0 1 1 21 18H3ZM12 14L17 8M6 11L7 12M12 6V8',motor:'M4 6H16V18H4ZM16 10H22V14H16M1 9V15M8 9V15M12 9V15',
 grid:'M3 3H21V21H3ZM3 9H21M3 15H21M9 3V21M15 3V21',ruler:'M2 16L16 2 22 8 8 22ZM6 12L9 15M10 8L13 11M14 4L17 7',
 follow:'M12 2V6M12 18V22M2 12H6M18 12H22M20 12A8 8 0 1 1 4 12 8 8 0 1 1 20 12M14 12A2 2 0 1 1 10 12 2 2 0 1 1 14 12',
 fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',plus:'M4 12H20M12 4V20',minus:'M4 12H20',cross:'M5 5L19 19M19 5L5 19',
 road:'M6 3L2 21M18 3L22 21M12 3V6M12 11V14M12 19V21',console:'M4 6L10 12 4 18M12 18H20',
 trash:'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',file:'M5 3H14L19 8V21H5ZM14 3V9H19M9 13H15M9 17H15',
 ahead:'M9 6L15 12 9 18',download:'M12 3V16M7 11L12 16 17 11M3 16V21H21V16',upload:'M12 16V3M7 8L12 3 17 8M3 16V21H21V16',
 clock:'M21 12A9 9 0 1 1 3 12 9 9 0 1 1 21 12M12 6V12L16 14',arrow:'M5 12H19M13 6L19 12 13 18',
 trace:'M3 17C3 8 12 16 12 9S21 5 21 5M3 18H4M7 19H9M13 19H15M19 19H21',
 undo:'M9 5L3 11 9 17M3 11H15Q21 11 21 19',redo:'M15 5L21 11 15 17M21 11H9Q3 11 3 19',pin:'M12 21Q3 12 5 7A7 7 0 0 1 19 7Q21 12 12 21ZM14 9A2 2 0 1 1 10 9 2 2 0 1 1 14 9',
 help:'M21 12A9 9 0 1 1 3 12 9 9 0 1 1 21 12M9 9A3 3 0 1 1 14 11L12 13V14M12 17V17.1',
 chip:'M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M2 9H5M2 15H5M19 9H22M19 15H22M9 19V22M15 19V22'
}
export const icon=k=>icons[k]?`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`:''
export const btn=(id,k,label='',title='',cls='')=>`<button id="${id}" class="${cls} ${label?'':'square'}" title="${esc(title||label)}">${icon(k)}${label}</button>`
export const field=(id,label,v,step='any',type='number')=>`<label class="field">${label}<input id="${id}" type="${type}" step="${step}" value="${esc(v)}"></label>`
export const fmt=(n,k=2)=>Number.isFinite(n)?n.toFixed(k):'—'
export const time=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0')
export const pair=(label,id)=>`<div class="pair"><span>${label}</span><b id="${id}">—</b></div>`
export const stat=(label,key)=>`<div class="stat"><small>${label}</small><b data-live="${key}">—</b></div>`
export const modes={scene:'Simülasyon',folder:'Projeler',robot:'Robot ayarları',track:'Pist editörü',code:'Kod editörü',sensor:'Sensörler',pid:'PID ayarları',power:'Elektronik',chart:'Telemetri',help:'Kılavuz'}
export function sidebar(){
 $('menu').innerHTML='<div class="eyebrow">Çalışma alanı</div>'+Object.entries(modes).map(([k,v])=>(k=='sensor'?'<hr><div class="eyebrow">Analiz</div>':k=='help'?'<hr>':'')+btn('nav-'+k,k,'<span>'+v+'</span>',v)).join('')
 $('profile').innerHTML='<canvas id="mini"></canvas><div><b>Fline MEB</b><small>Uno R3 · QTR-8RC</small></div>'
 $('right').innerHTML=`<section><h3>${icon('speed')}Robot telemetrisi<small id="liveInfo">Anlık</small></h3>
 <div class="row"><div class="speed"><span id="speed">—</span> <small>m/s</small></div><div class="space"></div><small class="mono" id="kmh"></small></div>
 <div class="meter" id="speedMeter"><span></span></div>
 ${pair('İvme','accel')}${pair('Açısal hız','omega')}${pair('Çizgiye uzaklık','distance')}${pair('Konum X / Y','xy')}</section>
 <section><h3>${icon('sensor')}QTR-8RC<small id="lineStatus">—</small></h3>
 <div id="sensors">${Array.from({length:8},(_,i)=>`<div class="sensor" id="s${i}">S${i+1}<div><i></i></div><b>—</b></div>`).join('')}</div>
 ${pair('Çizgi hatası','optical')}${pair('Ön sensör','door')}</section>
 <section><h3>${icon('motor')}Motorlar<small>PWM / 255</small></h3>
 ${['L','R'].map((s,i)=>`<div class="motor"><div class="row"><i class="dot" style="color:var(--${i?'orange':'blue'})"></i>${i?'Sağ':'Sol'} motor<div class="space"></div><b class="mono" id="pwm${s}">—</b></div><div class="meter"><span id="m${s}" style="background:var(--${i?'orange':'blue'})"></span></div><div class="info" id="i${s}"></div></div>`).join('')}</section>
 <section><h3>${icon('battery')}Güç sistemi<small class="good" id="soc">—</small></h3>${pair('Robovolt çıkışı','bus')}${pair('Toplam güç','watts')}</section>
 <section><h3>${icon('clock')}Tur bilgisi</h3>${pair('Tamamlanan tur','laps')}${pair('Son tur','lastLap')}${pair('En yüksek hız','maxSpeed')}</section>`
}
export function measurements(state){
 const f=state.frame,put=(id,v)=>$(id).textContent=v
 put('clock',time(f?.t||0))
 for(let [k,u,n] of [['speed','',2],['accel',' m/s²',2],['omega',' rad/s',2],['optical','',0],['bus',' V',2],['soc',' %',0],['watts',' W',2],['laps','',0],['maxSpeed',' m/s',2]])
  put(k,!f||k=='optical'&&f.lost?'—':fmt(f[k],n)+u)
 put('kmh',f?fmt(f.speed*3.6)+' km/h':'—')
 put('lastLap',f?.lastLap?time(f.lastLap):'—')
 put('distance',f&&f.distance>=0?fmt(f.distance,1)+' mm':'—')
 put('xy',f?fmt(f.x,0)+' / '+fmt(f.y,0)+' mm':'—')
 put('door',!f?'—':f.obstacle?'Engel var':'Açık')
 put('lineStatus',!f?'—':f.lost?'Çizgi kayıp':'Çizgi algılandı')
 $('lineStatus').className=f?.lost?'bad':'good'
 $('speedMeter').firstChild.style.width=Math.min(100,(f?.speed||0)*100/3)+'%'
 for(let i=0;i<8;i++){
  let s=$('s'+i),v=f?(state.track.inverse?1000-f['q'+i]:f['q'+i]):0
  s.querySelector('b').textContent=f?fmt(v,0):'—'
  s.querySelector('i').style.cssText='height:'+Math.max(5,v/10)+'%;background:'+(v>state.settings.threshold?'var(--mint)':'#536576')
  s.title=f?`S${i+1} · ${f['rc'+i]} µs · Çizgi gücü ${v} / 1000`:''
 }
 for(let s of ['L','R']){
  put('pwm'+s,f?fmt(f['pwm'+s],0):'—')
  $('m'+s).style.width=Math.abs(f?.['pwm'+s]||0)*100/255+'%'
  $('i'+s).innerHTML=f?`${fmt(f['rpm'+s],0)} rpm<div class="space"></div>${fmt(f['amp'+s])} A`:'—'
 }
 let warnings=f?[state.settings.sensorH>9.5&&'QTR yüksekliği > 9,5 mm',f.overCurrent&&'Kanal akımı yüksek',f.overload&&'Robovolt sınırı',f.unload&&'Yük kaybı',f.collision&&'Çarpışma',f.lost&&'Çizgi kayıp',f.soc<=0&&'Pil boş'].filter(Boolean):[]
 $('alert').hidden=!warnings.length;put('alert',warnings.join(' · '))
 if(!f)return
 let g={...f,kmh:f.speed*3.6,radius:Math.abs(f.omega)>.0001?Math.abs(f.speed/f.omega):Infinity,delta:f.error-f.previous,sag:state.settings.bus-f.bus}
 for(let el of document.querySelectorAll('[data-live]')){
   const k=el.dataset.live,v=g[k]
   el.textContent=(!f.hasPID&&['error','previous','delta','integral','kp','ki','kd','base'].includes(k))||k=='distance'&&v<0?'—':v===Infinity?'∞':fmt(v,['kp','kd','ki'].includes(k)?6:['laps','losses','base','pwmL','pwmR','error','previous','integral','delta'].includes(k)?0:3)
 }
 for(let i=0;i<8;i++)if($('rc'+i))put('rc'+i,f['rc'+i]+' µs · '+f['q'+i])
}

