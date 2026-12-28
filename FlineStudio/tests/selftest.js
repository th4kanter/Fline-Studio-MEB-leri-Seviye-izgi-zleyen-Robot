const el=id=>document.getElementById(id),checks=[]
const test=(label,p)=>{if(!p)throw Error(label);checks.push(label)}
const wait=async (pred,label)=>{for(let n=0;n<500;n++){if(pred())return;await new Promise(r=>setTimeout(r,35))}throw Error(label+': '+el('toast').textContent+' '+el('logs').textContent.slice(-300))}
const result=async(ok,msg)=>fetch('/test-result',{method:'POST',body:JSON.stringify({ok,msg,checks})})
window.addEventListener('error',e=>result(false,e.message+' '+e.lineno))
window.addEventListener('unhandledrejection',e=>result(false,String(e.reason)))
try{
 await wait(()=>el('speed')?.textContent==='0.00','Initial scene')
 test('QTR preview',el('s3').querySelector('b').textContent==='1000')
 for(let id of ['folder','robot','sensor','power','chart','help','pid','track','code','scene']){
  el('nav-'+id).click()
  test('panel '+id,el('nav-'+id).classList.contains('active') && (id==='scene'||el('panel').children.length>0))
 }
 el('nav-track').click()
 el('blank').click()
 test('blank',el('pName').value==='Yeni pist')
 el('undo').click()
 test('undo',el('pName').value==='S Virajı')
 el('redo').click()
 test('redo',el('pName').value==='Yeni pist')
 el('undo').click()
 if(globalThis.checkDownloads)test('track export/import',await checkDownloads('track'))
 el('nav-scene').click()
 el('run').click()
 await wait(()=>el('status').textContent==='Çalışıyor'&&parseFloat(el('speed').textContent)>0.2,'PWM movement')
 el('run').click()
 test('pause',el('status').textContent==='Duraklatıldı')
 el('run').click()
 test('resume',el('status').textContent==='Çalışıyor')
 el('stop').click()
 let frozen=el('clock').textContent
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 test('stop',el('status').textContent==='Durduruldu'&&el('clock').textContent===frozen)
 if(globalThis.checkDownloads)test('CSV export',await checkDownloads('csv'))
 el('reset').click()
 await wait(()=>el('speed').textContent==='0.00','reset')
 el('nav-code').click()
 const code=el('source')
 code.value='void setup(){bozuk();}\nvoid loop(){}'
 code.dispatchEvent(new Event('input'))
 el('compile').click()
 await wait(()=>el('status').textContent==='Hata','compiler feedback')
 test('diagnostic',el('logs').textContent.includes('bozuk'))
 await result(true,'ok')
}catch(e){await result(false,String(e)+' '+e.stack)}
