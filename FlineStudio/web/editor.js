export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const tokens=/(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|(^\s*#\s*\w+[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|\b(void|int|byte|long|bool|char|short|float|double|const|unsigned|static|volatile|class|enum|struct|uint\d+_t|int\d+_t|String|QTRSensorsRC|QTRSensors|if|else|return|switch|case|for|do|while|break|continue|auto|using|namespace|template|true|false|HIGH|LOW|INPUT_PULLUP|INPUT|OUTPUT)\b|\b(\d+\.?\d*(?:[eE][+-]?\d+)?[ulfULF]*)\b|(\w+)(?=\s*\()/gm
function highlight(s){
 let out='',last=0
 for(let m of s.matchAll(tokens)){
  out+=esc(s.slice(last,m.index))+'<span class="tok'+m.slice(1).findIndex(Boolean)+'">'+esc(m[0])+'</span>';last=m.index+m[0].length
 }
 return out+esc(s.slice(last))+'\n'
}
export function editor(text,onChange){
 const el=document.querySelector('#source'),pre=document.querySelector('#highlight'),nums=document.querySelector('#nums')
 el.value=text
 function paint(){pre.innerHTML=highlight(el.value);nums.textContent=el.value.split('\n').map((_,i)=>i+1).join('\n');sync()}
 function sync(){pre.style.transform='translate('+(-el.scrollLeft)+'px,'+(-el.scrollTop)+'px)';nums.style.transform='translateY('+(-el.scrollTop)+'px)'}
 el.onscroll=sync
 el.oninput=()=>{paint();onChange(el.value)}
 el.onkeydown=e=>{
  if(e.key!='Tab'&&e.key!='Enter')return
  e.preventDefault()
  let line=el.value.slice(0,el.selectionStart).split('\n').pop(),indent=line.match(/^\s*/)[0]
  let insertion=e.key=='Tab'?'  ':'\n'+indent+(/\{\s*$/.test(line)?'  ':'')
  if(!document.execCommand('insertText',false,insertion)){el.setRangeText(insertion,el.selectionStart,el.selectionEnd,'end');el.oninput()}
 }
 paint()
}
