// Headless component checks with synthetic DOM nodes. No browser required.
// This deliberately tests event handlers and HTTP/engine integration, not CSS.
const fs=require('node:fs')
const url=new URL(process.argv.at(-1))
const nodes=new Map()
global.location=url
global.history={replaceState(){}}
global.sessionStorage={setItem(){},getItem(){}}
global.window=global
const listeners={}
global.addEventListener=(k,fn)=>listeners[k]=fn
global.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),16)
global.cancelAnimationFrame=clearTimeout
global.ResizeObserver=class {observe(){}}
global.devicePixelRatio=1
const contexts=new Map()
function context(id){
 if(contexts.has(id))return contexts.get(id)
 let c
 try{
   let {createCanvas}=require('@napi-rs/canvas')
   c=createCanvas(id=='mini'?180:900,id=='mini'?110:550).getContext('2d')
 }catch{c=new Proxy({},{get:()=>()=>{}})}
 contexts.set(id,c);return c
}
class El{
 constructor(id=''){
   this.id=id;this.style={};this.dataset={};this.className='';this.value=''
   this.children=[];this.textContent='';this.hidden=false;this.sub={};this.scrollTop=0;this.scrollLeft=0
   this.clientWidth=id=='mini'?180:900;this.clientHeight=id=='mini'?110:550
   let list=new Set()
   this.classList={add:k=>list.add(k),toggle:(k,v)=>v?list.add(k):list.delete(k),contains:k=>list.has(k)}
   if(id)nodes.set(id,this)
 }
 set innerHTML(text){
  this._html=text;this.children=[]
  for(let x of text.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)){
   let attr=x[2],id=attr.match(/\bid="(.*?)"/)?.[1]||''
   let child=new El(id)
   child.value=attr.match(/value="(.*?)"/)?.[1]||''
   this.children.push(child)
  }
 }
 get innerHTML(){return this._html}
 get firstChild(){return this.querySelector('first')}
 querySelector(s){return this.sub[s]??=new El()}
 getContext(){return context(this.id)}
 click(){if(!this.disabled)this.onclick({target:this})}
 dispatchEvent(ev){this['on'+ev.type]({target:this})}
}
global.document={getElementById:k=>nodes.get(k),querySelector:k=>nodes.get(k.slice(1)),querySelectorAll:()=>[],documentElement:new El()}
new El().innerHTML=fs.readFileSync(__dirname+'/../web/index.html','utf8')
nodes.get('rate').value='1×'
let latest
URL.createObjectURL=blob=>{latest=blob;return 'blob:test'}
document.createElement=tag=>({click(){}})
global.checkDownloads=async(stage)=>{
 const el=id=>nodes.get(id)
 if(stage=='track'){
   el('trackSave').click()
   let file=latest
   el('blank').click()
   const input=el('file')
   input.onclick=()=>{};el('trackLoad').click();input.files=[file]
   await input.onchange()
   return el('pName').value==='S Virajı'
 }
 if(stage=='csv'){
   el('csv').click()
   let lines=(await latest.text()).trim().split(/\r?\n/)
   return lines.length>2&&lines[0].includes('pwmL')&&lines[0].includes('rc7')&&lines[0].split(',').length===lines[1].split(',').length
 }
 return false
}
const request=global.fetch
global.fetch=async (path,opts)=>{
 if(process.env.FLINE_CANVAS_TEST&&nodes.get('speed')?.textContent==='0.00'&&!fs.existsSync(process.env.FLINE_CANVAS_TEST))
    fs.writeFileSync(process.env.FLINE_CANVAS_TEST,contexts.get('world').canvas.toBuffer('image/png'))
 const response=await request(new URL(path,url),{...opts,headers:{...opts.headers,Origin:url.origin}})
 if(path=='/test-result')process.exit(JSON.parse(opts.body).ok?0:1)
 return response
}
;(async()=>{await import('../web/app.js');await import('./selftest.js')})()
