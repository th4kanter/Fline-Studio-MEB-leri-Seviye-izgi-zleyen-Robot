import {Scene,blueprint,charts,plot} from './view.js'
import {esc,editor} from './editor.js'
import {validate,geometry,rad,deg,points,kinds,blank,newPart,hitPart,clamp} from './geometry.js'
import {$,icon,btn,field,pair,stat,fmt,time,modes,sidebar,measurements} from './ui.js'
const key=location.hash.slice(1)||sessionStorage.getItem('auth')
if(key){sessionStorage.setItem('auth',key);history.replaceState({},'',location.pathname)}
async function api(action,data={}){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json','X-Fline':key||''},body:JSON.stringify({action,...data})})
 if(r.status===403)throw Error('Oturum anahtarı eksik. Başlatıcının açtığı sekmeyi kullanın.')
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 return result
}
const bind=(id,fn)=>$(id).onclick=fn
let toastTimer
function toast(s){$('toast').hidden=false;$('toast').textContent=String(s).slice(0,500);clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4800)}
window.addEventListener('unhandledrejection',e=>{toast(e.reason.message);log('Hata',e.reason.message,'bad')})
const scene=new Scene($('world')),panel=$('panel')
let info,state={},events=[],tab='console',chart='speed',all=false,serial='',buildLog='',busy=false,epoch=0,previewEpoch=0,dirty=true,id=null,session=null,frameTimer=0,realRate=0
let selectedFile,undo=[],redo=[],tool='select',unit=1,gridSnap=10,radius=350,angle=-90,bearing=0,drag=null
const defaultSensors=()=>Array.from({length:8},()=>[0,0,0,120,2600,0,0,1])
function project(){
 let {name,files,main,track,settings,tune,sensors,adc,open,notes}=state
 return {format:'fline-1',name,files,main,track,settings,tune,sensors,adc,open,notes}
}
function init(){
 state={name:'Fline MEB',files:{'Takip.ino':info.sample},main:'Takip.ino',settings:Object.fromEntries(Object.entries(info.fields).map(([k,v])=>[k,v.value])),track:structuredClone(info.tracks[0]),sensors:defaultSensors(),tune:[.024,.000003,.12,89],open:false,notes:'',adc:[0,0,0,0,0,0],mode:'scene',rows:[],selected:-1,phase:'ready',frame:null}
 selectedFile=state.main;scene.fit(state.track)
}
const controls=()=>({tune:state.tune,sensors:state.sensors,adc:state.adc,open:state.open})
const config=()=>({...controls(),settings:state.settings,track:geometry(state.track)})
function log(type,msg,cls=''){
 events.push([time(state.frame?.t||0),type,msg,cls]);if(events.length>400)events.shift()
 if(tab=='console')logs()
}
function logs(){
 const el=$('logs');if(!el||tab=='chart')return
 if(tab=='console')el.innerHTML=events.map(([t,k,v,cls])=>`<div class="log"><time>${t}</time><strong class="${cls}">${esc(k)}</strong><span>${esc(v)}</span></div>`).join('')
 else{el.style.whiteSpace='pre-wrap';el.textContent=tab=='serial'?serial||'Serial.print() çıktısı bekleniyor.':buildLog||'Henüz derleme yapılmadı.'}
 el.scrollTop=el.scrollHeight
}
function changeTab(next){
 state.inspect=null
 tab=next
 $('tabs').innerHTML=[['console','Konsol'],['file','Derleme'],['chip','Seri port'],['chart','Grafikler']].map(([k,v])=>btn('tab-'+k,k,v,'',k===tab?'current':'')).join('')+'<div class="space"></div>'+btn('csv','download','CSV','Ölçümleri dışa aktar')+btn('clear','trash','','Çıktıyı temizle')
 for(let t of ['console','file','chip','chart'])bind('tab-'+t,()=>changeTab(t=='chip'?'serial':t))
 if(tab=='serial')$('tab-chip').classList.add('current')
 $('logs').hidden=tab=='chart';$('plots').hidden=tab!='chart';$('clear').hidden=tab=='chart'
 bind('csv',exportCSV);bind('clear',()=>{if(tab=='console')events=[];if(tab=='serial')serial='';if(tab=='file')buildLog='';logs()})
 if(tab=='chart'){
  $('legend').innerHTML=`<select id="series">${Object.entries(charts).map(([k,v])=>`<option value="${k}" ${chart==k?'selected':''}>${({speed:'Hız',error:'Hata',pwm:'Motor PWM',slip:'Kayma',amp:'Akım',distance:'Sapma',yaw:'Viraj',rc:'QTR'})[k]}</option>`).join('')}</select>`+charts[chart].map(([k,v,c])=>`<span style="color:${c}">● ${v}</span>`).join('')+`<div class="space"></div><label><input type="checkbox" id="range" ${all?'checked':''}>Tüm koşu</label>`
  $('series').onchange=e=>{chart=e.target.value;changeTab('chart')}
  $('range').onchange=e=>{all=e.target.checked;draw()}
  draw()
 }else logs()
}
function status(p){
 state.phase=p
 $('status').textContent=({ready:'Hazır',building:'Derleniyor',running:'Çalışıyor',paused:'Duraklatıldı',stopped:'Durduruldu',error:'Hata'})[p]
 $('status').className=p=='running'?'live':p=='error'?'bad':p=='paused'||p=='building'?'warn':''
 $('run').innerHTML=p=='running'?icon('pause')+'Duraklat':icon('run')+(p=='paused'?'Devam et':'Başlat')
 $('stop').disabled=!['running','paused'].includes(p)
 for(let k of ['run','compile','restart','reset'])$(k).disabled=p=='building'
 $('liveInfo').textContent=p=='running'?'Canlı':p=='paused'?'Donduruldu':p=='stopped'?'Son örnek':'Ölçüm'
}
function draw(){
 scene.draw(state)
 if(tab=='chart')plot($('chart'),state.rows,chart,all,state.inspect)
 $('follow').classList.toggle('on',scene.follow)
 $('gate').classList.toggle('on',state.open)
}
function render(){
 measurements(state);draw();blueprint($('mini'),state.settings,state.frame)
 $('bar').innerHTML=`<span class="${info.compiler?'good':'bad'}">${icon('chip')}${info.compiler?'GNU C++17':'Derleyici yok'}</span><span>Uno · Sanal G/Ç</span><span>Δt 0,5 ms</span><span>${state.rows.length} örnek</span><div class="space"></div><span>${state.phase=='running'?fmt(realRate,2)+'× ölçülen':'100 Hz kayıt'}</span><span>${esc(state.main)}</span>`
}
function receive(r,save=true){
 for(let row of r.frames){
  let f=Object.fromEntries(info.columns.map((k,i)=>[k,row[i]]))
  let prev=state.frame;state.frame=f
  if(!save)continue
  state.rows.push(f)
  if(f.lost&&!prev?.lost)log('QTR',`Çizgi kaybı · X ${fmt(f.x,0)}, Y ${fmt(f.y,0)} mm`,'bad')
  if(!f.lost&&prev?.lost)log('QTR','Çizgi yeniden algılandı.','good')
  if(f.laps>prev?.laps)log('Tur',`${f.laps}. tur · ${fmt(f.lastLap,3)} s`,'good')
  for(let [k,msg] of [['collision','Engelle temas'],['overload','Robovolt sürekli akım sınırı aşıldı'],['overCurrent','Ardumoto kanal sınırı aşıldı'],['unload','Destek yükü sıfıra indi']])if(f[k]&&!prev?.[k])log('Uyarı',msg,'warn')
 }
 if(r.serial){serial=(serial+r.serial).slice(-150000);if(tab=='serial')logs()}
 render()
}
async function preview(){
 const seq=++previewEpoch
 if(!info.compiler){render();return}
 try{let r=await api('preview',config());if(seq===previewEpoch&&state.phase=='ready')receive(r,false)}
 catch(e){if(seq===previewEpoch){log('Model',e.message,'bad');toast(e.message)}}
}
function stop(silent=false){
 ++epoch;++previewEpoch;cancelAnimationFrame(frameTimer)
 if(session&&id)api('stop',{session,id}).catch(()=>{})
 session=null;busy=false;realRate=0
 if(!silent){status('stopped');log('Sistem','Durduruldu. Son durum ve CSV kaydı korundu.');render()}
}
function reset(refresh=true){
 stop(true);state.rows=[];state.inspect=null;state.frame=null;serial='';status('ready');render();if(refresh)preview()
}
function invalidate(){
 dirty=true
 if(session){stop();log('Kod','Proje değişti. Başlat ile yeniden derleyin.','warn')}
}
async function compile(){
 stop(true)
 const job=epoch
 status('building');buildLog='GNU C++17 · '+state.main+' derleniyor…';changeTab('file')
 const snapshot=JSON.stringify([state.main,state.files])
 try{
  let r=await api('compile',{files:state.files,main:state.main})
  if(job!==epoch)return false
  if(snapshot!==JSON.stringify([state.main,state.files]))throw Error('Derleme sırasında kod değişti. Tekrar derleyin.')
  id=r.id;dirty=false;buildLog=(r.log||'')+'\n✓ Derleme başarılı · '+state.main+' · GNU C++17'
  log('Derleme',r.log?'Başarılı, uyarıları inceleyin.':'C++ projesi derlendi.',r.log?'warn':'good')
  status('ready');logs();return true
 }catch(e){
  if(job!==epoch)return false
  id=null;dirty=true;buildLog='Derleme başarısız\n'+e.message;logs();status('error');log('Hata','Derleme durdu. Ayrıntılar Derleme sekmesinde.','bad');return false
 }
}
function failure(e){
 stop(true);status('error');log('Hata',e.message,'bad');changeTab('console');toast(e.message)
}
async function start(){
 if(state.phase=='building')return
 if((dirty||!id)&&!await compile())return
 reset(false)
 if(state.mode=='track')navigate('scene')
 let job=epoch;status('building')
 try{
  let r=await api('start',{id,...config()})
  if(job!==epoch)return
  session=r.session;receive(r);log('Arduino','setup() ve loop() başlatıldı · '+state.main,'good')
  if(tab=='file'&&!buildLog.includes('warning:'))changeTab('console')
  resume()
 }catch(e){if(job===epoch)failure(e)}
}
let credit=0,last=0,mark=0,virtualMark=0
function resume(){
 status('running');last=mark=performance.now();virtualMark=state.frame?.t||0;credit=0
 frameTimer=requestAnimationFrame(tick)
}
async function tick(now){
 if(state.phase!='running')return
 frameTimer=requestAnimationFrame(tick)
 let speed=parseFloat($('rate').value)
 credit=Number.isNaN(speed)?60:Math.min(100,credit+Math.max(0,Math.min(now-last,150))*speed/10)
 last=now
 if(busy||credit<1)return
 let job=epoch,steps=Math.floor(credit);credit-=steps;busy=true
 try{
  let r=await api('step',{session,id,steps,...controls()})
  if(job!==epoch)return
  receive(r)
  if(now-mark>500){realRate=(state.frame.t-virtualMark)*1000/(now-mark);mark=now;virtualMark=state.frame.t}
 }catch(e){if(job===epoch)failure(e)}
 finally{if(job===epoch)busy=false}
}
function pause(){
 if(state.phase!='running')return
 cancelAnimationFrame(frameTimer);status('paused');render()
}
function play(){
 if(state.phase=='paused'&&state.mode=='track')navigate('scene')
 if(state.phase=='running')pause()
 else if(state.phase=='paused'&&!dirty)resume()
 else start()
}
function download(name,content,type='text/plain;charset=utf-8'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function saveJSON(name,obj){download(name+'.json',JSON.stringify(obj,null,2),'application/json')}
function exportCSV(){
 if(!state.rows.length)return toast('Önce simülasyonu çalıştırın.')
 let header=[...info.columns,'kmh','turnRadius_m','deltaError']
 let lines=state.rows.map(f=>[...info.columns.map(k=>(!f.hasPID&&['kp','ki','kd','error','previous','integral','base'].includes(k))||(k=='optical'&&f.lost)||k=='distance'&&f.distance<0?'':f[k]),f.speed*3.6,Math.abs(f.omega)>.0001?Math.abs(f.speed/f.omega):'',f.hasPID?f.error-f.previous:''].join(','))
 download(state.name+'-telemetri.csv','\ufeff'+header.join(',')+'\r\n'+lines.join('\r\n'),'text/csv;charset=utf-8')
}
function pick(accept,fn,folder=false){
 let input=$(folder?'folder':'file');input.value='';input.accept=accept
 input.onchange=async()=>{if(input.files.length)await fn([...input.files])};input.click()
}
function filename(v){
 if(!v||!/^([\w +().çğıöşüÇĞİÖŞÜ-]+\/)*[\w +().çğıöşüÇĞİÖŞÜ-]+\.(ino|h|hpp|cpp)$/.test(v)||v.includes('..'))throw Error('Dosya uzantısı .ino, .h, .hpp veya .cpp olmalı.')
 return v
}
function importCode(append=false,folder=false){
 pick('.zip,.ino,.h,.hpp,.cpp',async items=>{
   let files={}
   for(let f of items){
    if(f.size>4000000)throw Error('Kaynak dosyası 4 MB sınırını aşıyor.')
    if(f.name.toLowerCase().endsWith('.zip')){
     let buf=new Uint8Array(await f.arrayBuffer()),raw=''
     for(let i=0;i<buf.length;i+=16000)raw+=String.fromCharCode(...buf.slice(i,i+16000))
     Object.assign(files,(await api('unzip',{zip:btoa(raw)})).files)
    }else if(/\.(ino|h|hpp|cpp)$/.test(f.name))files[filename(f.webkitRelativePath||f.name)]=await f.text()
   }
   if(!Object.keys(files).length)throw Error('Desteklenen kaynak yok.')
   if(append&&Object.keys(files).some(k=>Object.hasOwn(state.files,k)))throw Error('Aynı adla bir dosya zaten açık.')
   let ino=Object.keys(files).find(k=>k.endsWith('.ino'))
   if(!append&&!ino)throw Error('Projede .ino yok. Başlık ve kitaplık için Kaynak ekle seçin.')
   invalidate();state.files=append?{...state.files,...files}:files
   if(!append)state.main=ino
   selectedFile=ino||Object.keys(files)[0];navigate('code')
 },folder)
}
async function saveCode(){
 let r=await api('zip',{files:state.files})
 download(state.name+'-Arduino.zip',Uint8Array.from(atob(r.zip),c=>c.charCodeAt(0)),'application/zip')
}
function showCode(){
 panel.className='code'
 panel.innerHTML=`<div class="tools">${btn('import','upload','Aç / ZIP')}${btn('openDir','folder','Klasör')}${btn('lib','plus','Kaynak ekle')}${btn('newFile','file','Yeni')}${btn('codeZip','download','ZIP')}${btn('oneFile','save','','Etkin dosyayı kaydet')}${btn('removeFile','trash','','Dosyayı kaldır')}<select id="mainFile" title="Ana .ino dosyası">${Object.keys(state.files).filter(k=>k.endsWith('.ino')).map(k=>`<option ${k==state.main?'selected':''} value="${esc(k)}">Ana · ${esc(k)}</option>`).join('')}</select></div>
 <div class="files">${Object.keys(state.files).map((k,i)=>btn('file'+i,'',esc(k),k,k==selectedFile?'on':'')).join('')}</div>
 <div class="edit"><div class="gutter"><pre id="nums"></pre></div><div class="source"><pre id="highlight"></pre><textarea id="source" spellcheck="false" wrap="off" autocorrect="off" aria-label="Arduino C++"></textarea></div></div>
 <div class="note">Yerel C++ çalışır. Yalnızca güvendiğiniz kaynakları derleyin. Arduino ve QTR RC 3/4 API alt kümesi paketlidir.</div>`
 editor(state.files[selectedFile],s=>{state.files[selectedFile]=s;invalidate()})
 for(let [i,k] of Object.keys(state.files).entries())bind('file'+i,()=>{selectedFile=k;showCode()})
 $('mainFile').onchange=e=>{state.main=e.target.value;invalidate()}
 bind('import',()=>importCode());bind('openDir',()=>importCode(false,true));bind('lib',()=>importCode(true))
 bind('codeZip',saveCode);bind('oneFile',()=>download(selectedFile.split('/').pop(),state.files[selectedFile]))
 bind('newFile',()=>{let k=prompt('Yeni kaynak adı','Motor.h');if(!k)return
   try{filename(k);if(Object.hasOwn(state.files,k))throw Error('Dosya mevcut.');state.files[k]='';selectedFile=k;invalidate();showCode()}catch(e){toast(e.message)}})
 bind('removeFile',()=>{if(selectedFile==state.main)return toast('Önce farklı bir ana dosya seçin.');if(confirm(selectedFile+' kaldırılsın mı?')){delete state.files[selectedFile];selectedFile=state.main;invalidate();showCode()}})
}
function showProjects(){
 panel.innerHTML=`<h2>Proje yönetimi</h2><p>Arduino kaynaklarını, pistinizi ve kalibrasyonunuzu tek proje dosyasında tutun.</p>
 <div class="block">${field('projectName','Proje adı',state.name,'any','text')}<div class="tools">${btn('saveProj','save','Projeyi kaydet','','primary')}${btn('loadProj','folder','Projeyi aç')}${btn('factory','reset','Örneği yükle')}</div>
 <label class="field">Ölçüm ve revizyon notları<textarea id="notes" rows="3">${esc(state.notes)}</textarea></label></div>
 <div class="block"><h3>Arduino kaynakları</h3><p>${esc(state.main)} · ${Object.keys(state.files).length} dosya</p><div class="tools">${btn('import','upload','Dosya veya ZIP')}${btn('openDir','folder','Klasör')}${btn('codeZip','save','Arduino ZIP')}</div>
 <p>İçe aktarma açık kaynakların yerini alır. Kod editöründen kaynak ekleyerek .h ve .cpp bağımlılıklarını dahil edebilirsiniz.</p></div>
 <div class="block"><h3>Pist dosyası</h3><div class="tools">${btn('trackSave','save','Pisti kaydet')}${btn('trackLoad','folder','Pist aç')}</div></div>`
 $('projectName').onchange=e=>{state.name=e.target.value.trim()||'Fline MEB';header()}
 $('notes').oninput=e=>state.notes=e.target.value
 bind('saveProj',()=>saveJSON(state.name+'.fline',project()))
 bind('loadProj',()=>pick('.json',async files=>{
  let p=JSON.parse(await files[0].text())
  if(p.format!='fline-1'||typeof p.files[p.main]!='string'||!p.main.endsWith('.ino')||!Object.values(p.files).every(v=>typeof v=='string')||!Array.isArray(p.sensors)||p.sensors.length!=8||!p.sensors.every(s=>Array.isArray(s)&&s.length==8&&s.every(Number.isFinite))||!['adc','tune'].every(k=>Array.isArray(p[k])&&p[k].every(Number.isFinite))||!Object.values(p.settings).every(Number.isFinite))throw Error('Proje biçimi hatalı.')
  geometry(p.track);stop(true);init()
  for(let k of Object.keys(project()))if(k!='format'&&Object.hasOwn(p,k))state[k]=p[k]
  selectedFile=state.main;dirty=true;undo=[];redo=[];scene.fit(state.track);navigate('scene');reset()
  log('Dosya','Proje açıldı. Derlemeden önce kaynak kodunu inceleyin.','warn')
 }))
 bind('factory',()=>{if(confirm('Açık proje yerine ilk örneği yükle?')){stop(true);init();dirty=true;undo=[];redo=[];navigate('scene');reset()}})
 bind('import',()=>importCode());bind('openDir',()=>importCode(false,true));bind('codeZip',saveCode);trackFiles()
}

function showSettings(){
 let groups=[...new Set(Object.values(info.fields).map(v=>v.group))]
 let cat=['','Üretici','Teknik kaynak','Hesap','Kalibre et']
 panel.innerHTML=`<h2>Robot ayarları</h2><p>Katalog örneği JS15296 ve SLT20. Fiziksel kitteki eşleşme doğrulanmadı. Sınıflar ilk değerlere aittir.</p>
 <div id="boxCheck" class="tag"></div><div class="tools">${btn('apply','check','Uygula ve sıfırla','','primary')}${btn('defaults','reset','Referansa dön')}</div>
 ${groups.map((group,i)=>`<details ${i===0?'open':''}><summary>${group}</summary>${Object.entries(info.fields).filter(([k,v])=>v.group==group).map(([k,v])=>`<div class="setting"><div>${v.label}<span class="tag cat${v.category}">${v.category} · ${cat[v.category]}</span><small>${v.help} İlk değer ${v.value}.</small></div><input type="number" id="cfg-${k}" step="any" min="${v.low}" max="${v.high}" required value="${state.settings[k]}"><small>${v.unit}</small></div>`).join('')}</details>`).join('')}`
 function envelope(){
   const valid=$('cfg-length').valueAsNumber<=250&&$('cfg-width').valueAsNumber<=250&&$('cfg-height').valueAsNumber<=60
   const box=$('boxCheck');box.className='tag '+(valid?'ok':'warn')
   box.textContent=(valid?'Katalog kutusuna sığıyor':'Kutu ölçüsü aşıldı')+' · 250 × 250 × 60 mm'
 }
 for(let k of ['length','width','height'])$('cfg-'+k).oninput=envelope
 envelope()
 bind('defaults',()=>{for(let [k,v] of Object.entries(info.fields))$('cfg-'+k).value=v.value;envelope();toast('Referans değerleri forma alındı. Uygula ile etkinleştirin.')})
 bind('apply',async()=>{
  let next={}
  for(let k of Object.keys(info.fields)){
    let el=$('cfg-'+k)
    if(!el.checkValidity()){el.closest('details').open=true;el.reportValidity();return}
    next[k]=el.valueAsNumber
  }
  let d={...config(),settings:next}
  if(info.compiler)await api('preview',d)
  state.settings=next;reset();toast('Robot parametreleri güncellendi.')
 })
}
function showSensors(){
 panel.innerHTML=`<h2>QTR-8RC dizisi</h2><p>Soldan sağa ham RC süresi ve kalibre edilmiş koyuluk (0–1000). Ana panelde seçili çizgi rengine göre güç görünür.</p>
 <div class="grid">${state.sensors.map((s,i)=>`<div class="stat"><small>S${i+1} · D${state.settings['pin'+i]}</small><b id="rc${i}" style="font-size:12px">—</b></div>`).join('')}</div>
 <h3>Kanal ayarları</h3>
 <div class="scell"><small>Giriş</small><small>Durum</small><small>Kir %</small><small>Ofset µs</small><small>Min µs</small><small>Maks µs</small></div>
 ${state.sensors.map((s,i)=>`<div class="scell"><span>S${i+1}</span><select id="fault${i}">${['Açık','Kapalı','Takılı 1'].map((n,j)=>`<option value="${j}" ${s[0]==j?'selected':''}>${n}</option>`).join('')}</select>${s.slice(1,5).map((n,j)=>`<input id="sen${i}-${j+1}" type="number" value="${n}">`).join('')}</div>`).join('')}
 <details><summary>Kanal başına gürültü, gecikme ve kontrast</summary>
 <p>Gürültü (µs) ve gecikme (ms) genel değerlere eklenir. Kontrast yüzey değerini çarpar.</p>
 ${state.sensors.map((s,i)=>`<div class="extras"><span>S${i+1}</span>${field('noise'+i,'Gürültü',s[5])}${field('lag'+i,'Gecikme',s[6])}${field('gain'+i,'Kontrast',s[7])}</div>`).join('')}</details>
 <div class="tools">${btn('cal','sensor','Son 5 s ile kalibre et')}${btn('sensorReset','reset','Sıfırla')}${btn('optics','pid','Optik ayarlar')}</div>
 <p>Her kanalın açık ve koyu yüzeylerden geçmesi gerekir. Ölçüm aralığı 100 µs altında kalan kanallar korunur. Bu ölçek simScale ve panel içindir. QTRSensors.calibrate() ayrı çalışır.</p>
 <h3>Analog test girişleri · 0–1023</h3><div class="grid">${state.adc.map((v,i)=>field('adc'+i,'A'+i+(i+14==state.settings.gatePin?' · kapı':' '),v,1)).join('')}</div>`
 for(let i=0;i<8;i++){
  for(let [name,j,max] of [['noise',5,5000],['lag',6,100],['gain',7,1]])$(name+i).onchange=e=>{
    e.target.value=state.sensors[i][j]=clamp(+e.target.value,0,max);controlChange()
  }
  $('fault'+i).onchange=e=>{state.sensors[i][0]=+e.target.value;controlChange()}
  for(let j=1;j<=4;j++)$('sen'+i+'-'+j).onchange=e=>{
   let s=state.sensors[i].slice();s[j]=+e.target.value
   if(s[1]<0||s[1]>100||s[3]<0||s[4]<=s[3]||s[4]>65535||Math.abs(s[2])>65535){e.target.value=state.sensors[i][j];return toast('Kir %0–100 ve 0 ≤ min < maks ≤ 65535 olmalı.')}
   state.sensors[i]=s;controlChange()
  }
 }
 state.adc.forEach((v,i)=>{let el=$('adc'+i);el.disabled=i+14==state.settings.gatePin;el.onchange=()=>{state.adc[i]=clamp(Math.round(+el.value),0,1023);el.value=state.adc[i]}})
 bind('cal',()=>{
  let rows=state.rows.slice(-500),used=0
  for(let i=0;i<8;i++){
   let v=rows.map(r=>r['rc'+i]),lo=Math.min(...v),hi=Math.max(...v)
   if(hi-lo>=100&&hi<65535&&lo>0){state.sensors[i].splice(3,2,lo,hi);used++}
  }
  showSensors();controlChange();toast(used+' / 8 kanal kalibre edildi.')
 })
 bind('sensorReset',()=>{state.sensors=defaultSensors();showSensors();controlChange()})
 bind('optics',()=>{navigate('robot');let el=$('cfg-sensorH');el.closest('details').open=true;el.scrollIntoView()})
 measurements(state)
}
function controlChange(){if(state.phase=='ready')preview();draw()}
function showPid(){
 panel.className='slim'
 panel.innerHTML=`<h2>PID ayarları</h2><p>Girişler yalnızca simTune çağıran kodu etkiler. Ölçümler simPID ile koddan gelir.</p>
 <div class="grid">${['Kp','Ki','Kd','Taban PWM'].map((v,i)=>field('tune'+i,v,state.tune[i],[.001,.000001,.01,1][i])).join('')}</div>
 <div class="tools">${btn('pidDefault','reset','Örnek değerler')}${btn('showError','chart','Hata grafiği')}</div>
 <h3>Koddan okunan</h3><div class="grid">${[['Kp','kp'],['Ki','ki'],['Kd','kd'],['Taban','base'],['Hata','error'],['Önceki','previous'],['Δ hata','delta'],['İntegral','integral'],['Sol PWM','pwmL'],['Sağ PWM','pwmR'],['Hız · m/s','speed']].map(x=>stat(...x)).join('')}</div>`
 for(let i=0;i<4;i++)$('tune'+i).oninput=e=>{let v=e.target.valueAsNumber;if(Number.isFinite(v)&&Math.abs(v)<100000)state.tune[i]=i==3?clamp(Math.round(v),0,255):v}
 bind('pidDefault',()=>{state.tune=[.024,.000003,.12,89];showPid()});bind('showError',()=>{chart='error';changeTab('chart')})
}
function showData(power){
 let data=power?[
 ['Pil · V','cell'],['Şarj · %','soc'],['Pil · A','cellA'],['Çıkış · V','bus'],['Düşüm · V','sag'],['Çıkış · A','outA'],['Güç · W','watts'],['Tepe talep · A','peak'],['Sol · A','ampL'],['Sağ · A','ampR'],['Sol · V','voltL'],['Sağ · V','voltR'],['Sol · PWM','pwmL'],['Sağ · PWM','pwmR']]:
 [['Süre · s','t'],['Hız · m/s','speed'],['Hız · km/h','kmh'],['Maks · m/s','maxSpeed'],['İvme · m/s²','accel'],['Yanal · m/s²','lateral'],['Dönüş · rad/s','omega'],['Yarıçap · m','radius'],['X · mm','x'],['Y · mm','y'],['Açı · rad','yaw'],['Aks sapması · mm','distance'],['Sol · rpm','rpmL'],['Sağ · rpm','rpmR'],['Sol kayma · m/s','slipL'],['Sağ kayma · m/s','slipR'],['Sol yük · N','loadL'],['Sağ yük · N','loadR'],['Kayıp sayısı','losses'],['Tur','laps'],['Tur süresi · s','lapTime'],['Son tur · s','lastLap']]
 panel.className='slim'
 panel.innerHTML=`<h2>${power?'Güç sistemi':'Koşu analizi'}</h2><p>${power?`Robovolt ${state.settings.continuous} A sürekli toplam · L298P ${state.settings.limit} A / kanal. Hesaplanan değerler.`:'Kırmızı çizgiler ve izdeki noktalar çizgi kaybı başlangıcını gösterir.'}</p><div class="tools">${btn('showPlot','chart','Grafik')}${btn('csv2','download','CSV')}</div><div class="grid">${data.map(x=>stat(...x)).join('')}</div>
 <p>${power?'Aşırı akım bir uyarıdır. Ölçüm veya donanım koruması yerine kullanmayın.':'Aks sapması en yakın yol merkezine işaretsiz uzaklıktır. Kesintilerin altında geometrik yol sürer.'}</p>`
 bind('showPlot',()=>{chart=power?'amp':'speed';changeTab('chart')});bind('csv2',exportCSV)
}
function showHelp(){
 panel.innerHTML=`<h2>İlk koşu</h2>
 <div class="block"><h3>1 · Örneği dene</h3><p>Başlat, Takip.ino dosyasını yerel C++ ile derler. Örnek beyaz çizgi ve LOW ileri yön kullanır. Siyah çizgi için kodda beyaz = false yapın. Derleyebilmek için Python 3.10+ ve g++ gerekir. Kurulum README dosyasında.</p>
 <h3>2 · Gerçek projenizi açın</h3><p>Kod editörüne yapıştırın veya klasör, .ino ya da ZIP açın. Yalnızca güvendiğiniz kodları çalıştırın. Yerel işlem bilgisayarınızdaki dosyalara erişebilir. API sınırları ve zaman varsayımları için docs/KULLANIM.md dosyasına bakın.</p>
 <h3>3 · Bağlantıları doğrulayın</h3><p>Örnek profil soldan sağa D2, D4–D10 kullanır. A ve B motorları D3/D12 ve D11/D13, ön giriş A0. Gerçek bağlantılar, kütle, lastikler ve motor varyantı kontrol edilmelidir. Kaynaklar docs/TEKNIK.md içinde.</p>
 <h3>4 · Analiz edin</h3><p>PID değerlerini koddan almak için simPID(kp,ki,kd,hata,onceki,integral,taban) çağırın. Kazancı döngüde kp = simTune("Kp",kp) ile okuyun. Kendi algoritmanız bu verileri kullanır. Fonksiyonları #ifdef FLINE_SIM içinde tutun.</p>
 <h3>5 · Kaydedin</h3><p>Sağ üstteki disket proje, pist, kaynaklar ve ayarları kaydeder. Ölçümleri ayrıca CSV olarak alın. Yeniden başlatmak ölçümleri sıfırlar. Üstteki düzen simgesinden panelleri gizleyebilir, ayırıcıları sürükleyebilirsiniz.</p></div>`
}
function trackFiles(){
 bind('trackSave',()=>saveJSON(state.track.name+'.pist',state.track))
 bind('trackLoad',()=>pick('.json',async files=>replaceTrack(JSON.parse(await files[0].text()))))
}
function replaceTrack(t){
 geometry(t);pushHistory();state.track=structuredClone(t);state.selected=-1;scene.fit(t);reset();navigate('track')
}
function pushHistory(){undo.push(structuredClone(state.track));if(undo.length>100)undo.shift();redo=[]}
function historyStep(from,to){
 if(!from.length)return
 to.push(structuredClone(state.track));state.track=from.pop();state.selected=-1;scene.fit(state.track);commit()
}
function commit(){
 try{validate(state.track)}
 catch(e){toast(e.message);state.track=undo.pop()||blank();state.selected=-1}
 reset();header();showTrack()
}
function trackChange(fn){
 pushHistory();fn();commit()
}
function showTrack(){
 panel.className='slim'
 const t=state.track,p=t.parts[state.selected],u=unit==1?'mm':'cm'
 let length=geometry(t).length
 const inp=(id,label,v,raw=false)=>field(id,label,+(v/(raw?1:unit)).toFixed(4))
 let labels={line:['X₁','Y₁','X₂','Y₂'],curve:['X₁','Y₁','K₁ X','K₁ Y','K₂ X','K₂ Y','X₂','Y₂'],arc:['X','Y','Yön °','Yarıçap','Dönüş °'],obstacle:['X','Y'],gate:['X','Y'],gap:['X₁','Y₁','X₂','Y₂']}
 let old=panel.scrollTop
 panel.innerHTML=`<div class="row"><h2>Pist editörü</h2><div class="space"></div>${btn('undo','undo','','Geri al')}${btn('redo','redo','','İleri al')}</div>
 <div class="tools">${btn('blank','plus','Yeni')}${btn('trackLoad','folder','Aç')}${btn('trackSave','save','Kaydet')}<select id="unit"><option value="1">mm</option><option value="10" ${unit==10?'selected':''}>cm</option></select></div>
 <div class="tools"><select id="template"><option value="">Hazır pist seçin</option>${info.tracks.map((t,i)=>`<option value="${i}">${esc(t.name)}</option>`).join('')}</select><span class="mono">${fmt(length/1000)} m</span></div>
 <div class="tools">${Object.entries({select:'Seç / taşı',...kinds,start:'Başlangıç',finish:'Bitiş',measure:'Ölç'}).map(([k,v])=>btn('tool-'+k,'',v,'',tool==k?'on':'')).join('')}</div>
 <p>${tool=='select'?'Parçayı veya sarı noktayı sürükleyin. Boş alanda kamerayı taşıyın.':tool=='arc'?'Başlangıca tıklayın. Pozitif açı sağ, negatif açı sol.':['gate','obstacle'].includes(tool)?'Nesneyi yerleştirmek için tıklayın.':'Başlangıçtan bitişe sürükleyin. Orta tuşla kamerayı taşıyın.'}</p>
 <div id="measureText" class="good"></div>
 <div class="grid" style="margin-top:9px">${inp('snap','Yakalama · '+u,gridSnap)}${inp('lineW','Yeni çizgi · '+u,t.line)}
 ${['arc','obstacle','gate'].includes(tool)?inp('radius','Yarıçap · '+u,radius):''}${tool=='arc'?inp('angle','Dönüş °',angle,true)+inp('bearing','Yön °',bearing,true):''}</div>
 ${p?`<h3>${state.selected+1} · ${kinds[p.kind]}</h3><div class="grid">${p.p.map((v,i)=>inp('part'+i,labels[p.kind][i],v,p.kind=='arc'&&[2,4].includes(i))).join('')}${inp('partW',p.kind=='gate'||p.kind=='obstacle'?'Çap':'Genişlik',p.width)}</div><div class="tools">${btn('del','trash','Parçayı sil','','danger')}</div>`:''}
 <h3>Pist ve yüzey</h3>
 ${field('pName','Ad',t.name,'any','text')}
 <div class="grid" style="margin-top:9px">${inp('w','En · '+u,t.w)}${inp('h','Boy · '+u,t.h)}${inp('lane','Koridor · '+u,t.lane)}${inp('surface','Tutuş ×',t.surface,true)}${inp('contrast','IR kontrastı 0–1',t.contrast,true)}<label>Çizgi<select id="inverse"><option value="1">Beyaz</option><option value="0" ${!t.inverse?'selected':''}>Siyah</option></select></label>${field('bg','Zemin',t.bg,1,'color')}${field('ink','Şerit',t.ink,1,'color')}</div>
 <p>Renkler görseldir. IR tepkisini çizgi yönü ve kontrast belirler. Koridor görsel sınırdır.</p>
 <div class="tools">${btn('applyW','','Tüm çizgilere genişliği uygula')}</div>
 ${['start','finish'].map(k=>`<h3>${k=='start'?'Başlangıç':'Bitiş'}</h3><div class="grid">${t[k].map((v,i)=>inp(k+i,['X','Y','Yön °','En'][i],v,i==2)).join('')}</div>`).join('')}
 <p>Yol uzunluğu çizilen parçaların toplamıdır. Üst üste binen bölümler ve kesintiler düşülmez.</p>`
 panel.scrollTop=old;trackFiles()
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
 bind('undo',()=>historyStep(undo,redo));bind('redo',()=>historyStep(redo,undo))
 bind('blank',()=>replaceTrack(blank()))
 $('template').onchange=e=>{if(e.target.value!=='')replaceTrack(info.tracks[+e.target.value])}
 $('unit').onchange=e=>{unit=+e.target.value;showTrack()}
 for(let k of ['select',...Object.keys(kinds),'start','finish','measure'])bind('tool-'+k,()=>{
  tool=k;if(['gate','obstacle'].includes(k)&&radius>150)radius=55;if(k=='arc'&&radius<150)radius=350
  state.selected=-1;showTrack();draw()
 })
 const number=(k,fn,mul=unit)=>{if($(k))$(k).onchange=e=>{let v=e.target.valueAsNumber;if(Number.isFinite(v))fn(v*mul);else showTrack()}}
 number('snap',v=>gridSnap=Math.max(0,v));number('radius',v=>radius=Math.max(1,v));number('angle',v=>angle=clamp(v,-360,360),1);number('bearing',v=>bearing=v,1)
 number('lineW',v=>trackChange(()=>t.line=Math.max(1,v)))
 for(let k of ['w','h','lane','surface','contrast'])number(k,v=>trackChange(()=>t[k]=clamp(v,k=='contrast'?0:k=='surface'?.01:k=='lane'?1:100,k=='contrast'?1:k=='surface'?3:100000)),['surface','contrast'].includes(k)?1:unit)
 for(let k of ['bg','ink','pName'])$(k).onchange=e=>trackChange(()=>t[k=='pName'?'name':k]=e.target.value)
 $('inverse').onchange=e=>trackChange(()=>{t.inverse=!!+e.target.value;t.bg=t.inverse?'#11171e':'#fafafa';t.ink=t.inverse?'#f0f4f7':'#121922'})
 bind('applyW',()=>trackChange(()=>t.parts.forEach(p=>{if(['line','arc','curve'].includes(p.kind))p.width=t.line})))
 for(let k of ['start','finish'])t[k].forEach((v,i)=>number(k+i,x=>trackChange(()=>t[k][i]=i==3?Math.max(1,x):x),i==2?1:unit))
 if(p){
  p.p.forEach((v,i)=>number('part'+i,x=>trackChange(()=>p.p[i]=x),p.kind=='arc'&&[2,4].includes(i)?1:unit))
  number('partW',v=>trackChange(()=>p.width=Math.max(1,v)))
  bind('del',()=>trackChange(()=>{t.parts.splice(state.selected,1);state.selected=-1}))
 }
}

function snapped(e){
 let p=scene.world(e.offsetX,e.offsetY)
 return gridSnap&&!e.altKey?p.map(v=>Math.round(v/gridSnap)*gridSnap):p.map(v=>+v.toFixed(2))
}
function sceneEvents(){
 const chartEl=$('chart')
 chartEl.onpointermove=e=>{
  if(tab!='chart'||!state.rows.length)return
  let count=all?state.rows.length:Math.min(1000,state.rows.length)
  const x=clamp((e.offsetX-55)/(chartEl.clientWidth-70),0,1)
  state.inspect=state.rows[state.rows.length-count+Math.round(x*(count-1))]
  draw()
 }
 chartEl.onpointerleave=()=>{state.inspect=null;draw()}
 const el=$('world')
 el.onwheel=e=>{e.preventDefault();scene.follow=false;scene.magnify(e.deltaY<0?1.15:1/1.15,e.offsetX,e.offsetY);draw()}
 el.oncontextmenu=e=>e.preventDefault()
 el.onpointerdown=e=>{
  el.setPointerCapture(e.pointerId)
  let a=snapped(e),t=state.track
  drag={mode:'pan',px:e.offsetX,py:e.offsetY,cx:scene.cx,cy:scene.cy,a}
  scene.follow=false
  if(state.mode!='track'||e.button!==0||e.shiftKey)return
  if(tool=='select'){
   let p=t.parts[state.selected],index=-1
   if(p)for(let i=0;i<(p.kind=='arc'?2:p.p.length);i+=2)if(Math.hypot(a[0]-p.p[i],a[1]-p.p[i+1])*scene.s<10)index=i
   if(index<0)state.selected=hitPart(t,...a,8/scene.s)
   if(state.selected>=0){
    let part=t.parts[state.selected]
    drag={mode:'move',a,index,part,orig:part.p.slice(),changed:false}
   }
   showTrack();draw()
  }else drag={mode:'make',a}
 }
 el.onpointermove=e=>{
  let b=snapped(e);$('coord').textContent='X '+b[0]+'  Y '+b[1]+' mm'
  if(!drag)return
  let {mode,a,index,part,orig}=drag
  if(mode=='pan'){
   scene.cx=drag.cx-(e.offsetX-drag.px)/scene.s;scene.cy=drag.cy-(e.offsetY-drag.py)/scene.sy
  }else if(mode=='move'){
   if(!drag.changed){pushHistory();drag.changed=true}
   for(let i=0;i<(part.kind=='arc'?2:orig.length);i+=2)if(index<0||i==index){part.p[i]=orig[i]+b[0]-a[0];part.p[i+1]=orig[i+1]+b[1]-a[1]}
  }else state.draft=newPart(['measure','start','finish'].includes(tool)?'gap':tool,a,b,['measure','start','finish'].includes(tool)?3/scene.s:state.track.line,radius,angle,bearing)
  draw()
 }
 el.onpointerup=e=>{
  if(!drag)return
  let {a,mode,changed}=drag,b=snapped(e),t=state.track
  drag=state.draft=null
  if(mode=='move'&&changed)commit()
  if(mode!='make')return draw()
  let d=Math.hypot(a[0]-b[0],a[1]-b[1])
  if(tool=='measure'){$('measureText').textContent=fmt(d,1)+' mm · '+fmt(d/10)+' cm';draw();return}
  if(['start','finish'].includes(tool)){
   trackChange(()=>t[tool].splice(0,3,...a,d?+deg(Math.atan2(b[1]-a[1],b[0]-a[0])).toFixed(2):t[tool][2]));return
  }
  if(!d&&['gap','line','curve'].includes(tool))return draw()
  trackChange(()=>{t.parts.push(newPart(tool,a,b,t.line,radius,angle,bearing));state.selected=t.parts.length-1})
 }
 el.onpointercancel=()=>{if(drag?.changed)commit();drag=state.draft=null;draw()}
}
function header(){
 $('project').innerHTML=icon('folder')+'<b>'+esc(state.name)+'</b>'+icon('down')
 $('crumb').innerHTML=icon(state.mode)+modes[state.mode]+(state.mode=='scene'?icon('ahead')+'<small>'+esc(state.track.name)+'</small>':'')
 $('trackLabel').innerHTML=icon('ruler')+fmt(state.track.w,0)+' × '+fmt(state.track.h,0)+' mm'
 $('trackLabel').hidden=state.mode=='track'||scene.w<440
}
function navigate(mode){
 state.mode=mode;state.selected=-1;panel.scrollTop=0
 if(mode=='track')pause()
 for(let k in modes)$('nav-'+k).classList.toggle('active',k==mode)
 panel.hidden=mode=='scene';panel.className='';panel.innerHTML=''
 $('scene').hidden=!['scene','track','pid','power','chart'].includes(mode)
 header()
 const show={folder:showProjects,code:showCode,track:showTrack,robot:showSettings,sensor:showSensors,pid:showPid,power:()=>showData(true),chart:()=>showData(false),help:showHelp}
 show[mode]?.()
 if(mode=='pid'||mode=='chart'||mode=='power'){chart=mode=='pid'?'error':mode=='power'?'amp':'speed';changeTab('chart')}
 render()
}
function layoutEvents(){
 const root=document.documentElement.style
 for(let [key,el] of [['left','nav'],['right','right'],['bottom','tabs']]){
  let grip=$(key+'Grip')
  grip.onpointerdown=e=>{
   grip.setPointerCapture(e.pointerId);e.preventDefault()
   grip.onpointermove=e=>{
    let n=key=='left'?clamp(e.clientX,145,320):key=='right'?clamp(innerWidth-e.clientX,215,440):clamp(innerHeight-e.clientY-26,90,innerHeight*.64)
    root.setProperty('--'+key,n+'px')
   }
  }
  grip.onpointerup=grip.onpointercancel=()=>grip.onpointermove=null
  grip.ondblclick=()=>root.removeProperty('--'+key)
 }
 bind('layout',()=>{
  let dialog=$('dialog')
  dialog.innerHTML=`<div class="row"><h2>Panel düzeni</h2><div class="space"></div>${btn('dismiss','cross','','Kapat')}</div><p>Boyutlandırmak için panel kenarını sürükleyin. Çift tıklama boyutu sıfırlar.</p>
  ${['left','right','bottom'].map((k,i)=>`<label><input type="checkbox" id="vis${k}" ${root.getPropertyValue('--'+k)=='0px'?'':'checked'}> ${['Çalışma alanı','Telemetri','Konsol ve grafikler'][i]}</label>`).join('')}
  ${btn('normal','layout','Varsayılan düzen')}`
  dialog.showModal();bind('dismiss',()=>dialog.close())
  for(let k of ['left','right','bottom'])$('vis'+k).onchange=e=>e.target.checked?root.removeProperty('--'+k):root.setProperty('--'+k,'0px')
  bind('normal',()=>{for(let k of ['left','right','bottom'])root.removeProperty('--'+k);dialog.close()})
 })
}
async function boot(){
 info=await api('info');init();sidebar()
 $('sceneTools').innerHTML=[['grid','Izgara'],['ruler','Cetvel'],['road','Pist koridoru'],['trace','Hareket izi'],['tiltButton','Eğik görünüm'],['gate','Kapıları aç / kapat']].map(([k,v])=>btn(k,k=='gate'?'pin':k=='tiltButton'?'scene':k,'',v)).join('')
 for(let [id,key] of [['grid','grid'],['ruler','ruler'],['road','lane'],['trace','trace'],['tiltButton','tilt']]){
  let el=$(id)
  el.classList.toggle('on',!!scene[key]);el.onclick=()=>{scene[key]=!scene[key];el.classList.toggle('on',scene[key]);draw()}
 }
 bind('gate',()=>{state.open=!state.open;controlChange();toast(state.open?'Kapılar açık':'Kapılar kapalı')})
 $('zoom').innerHTML=btn('minus','minus','','Uzaklaştır')+btn('percent','','100%','Sığdır')+btn('plus','plus','','Yakınlaştır')+btn('fit','fit','','Piste sığdır')+btn('follow','follow','','Robotu izle')
 bind('plus',()=>{scene.magnify(1.25);draw()});bind('minus',()=>{scene.magnify(.8);draw()})
 for(let k of ['fit','percent'])bind(k,()=>{scene.fit(state.track);draw()})
 bind('follow',()=>{scene.follow=!scene.follow;if(scene.follow)scene.zoom=Math.max(2.6,scene.zoom);draw()})
 for(let k in modes)bind('nav-'+k,()=>navigate(k))
 bind('sensors',()=>navigate('sensor'));bind('profile',()=>navigate('robot'))
 for(let k of ['stop','reset','restart','save','layout']){$(k).innerHTML=icon(k);$(k).classList.add('square')}
 $('compile').innerHTML=icon('check')+'Derle'
 bind('compile',compile);bind('run',play);bind('stop',()=>stop());bind('reset',()=>reset());bind('restart',start)
 bind('save',()=>saveJSON(state.name+'.fline',project()));bind('project',()=>navigate('folder'))
 layoutEvents();sceneEvents()
 document.onkeydown=e=>{
  let typing=['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)
  if(e.ctrlKey&&e.key=='Enter'){e.preventDefault();compile()}
  if(e.ctrlKey&&e.key=='s'){e.preventDefault();$('save').click()}
  if(!typing&&!$('dialog').open){
   if(e.code=='Space'&&e.target.tagName!='BUTTON'){e.preventDefault();play()}
   if(state.mode=='track'&&e.ctrlKey&&['z','y'].includes(e.key)){e.preventDefault();$(e.key=='z'?'undo':'redo').click()}
   if(state.mode=='track'&&e.key=='Delete')$('del')?.click()
  }
 }
 status('ready');navigate('scene');changeTab('console')
 let observer=new ResizeObserver(()=>{draw();header();blueprint($('mini'),state.settings,state.frame)})
 for(let k of ['scene','chart','mini'])observer.observe($(k))
 log('Sistem',info.compiler?'Yerel C++ derleyicisi bulundu. Sanal Arduino Uno hazır.':'g++ bulunamadı. Kurulum için README dosyasını açın.',info.compiler?'good':'bad')
 log('Proje','Takip.ino açıldı · QTR-8RC · Ardumoto · Robovolt 1S')
 log('Pist',state.track.name+' yüklendi · '+fmt(geometry(state.track).length/1000)+' m · Beyaz çizgi')
 log('Model','JS15296 ve SLT20 referans profili · Gerçek robotta kalibrasyon gerekli.','warn')
 await preview()
}
boot().catch(e=>{toast(e.message);console.error(e)})

