'use strict'
const $=id=>document.getElementById(id),el=(tag,cls='',txt='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
const {write,box,read}=Hand,{solve}=MathInk,bridge=window.desktop
const ico=(e,k)=>e.insertAdjacentHTML('afterbegin',icons[k]||'')
document.querySelectorAll('[data-i]').forEach(e=>ico(e,e.dataset.i))
function btn(text,icon,fn,cls=''){let e=el('button',cls,text);ico(e,icon);e.onclick=fn;return e}
const canvas=$('canvas'),ctx=canvas.getContext('2d'),paper=$('paper'),panel=$('panel'),pop=$('pop')
let W,H,ratio,tool='pen',width=3,color=0,space=false,drag,sel=[],undo=[],redo=[],timer,delay,saver,anim,requestId=0
let state,storageKey='inkmath-v1',recovered=false,readOnly=false
function loadNotes(key){
 const data=localStorage.getItem(key)
 if(data===null)return
 const doc=JSON.parse(data)
 if(!Array.isArray(doc?.notes)||!Number.isInteger(doc.current)||!doc.notes[doc.current])throw Error('Invalid notebook')
 for(const n of doc.notes){
   if(!Array.isArray(n?.ss)||typeof n.name!=='string'||!n.ss.every(s=>Array.isArray(s?.p)&&s.p.length&&s.p.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))))throw Error('Invalid strokes')
   if(!Number.isFinite(n.z)||n.z<.15||n.z>5)n.z=1
   for(const axis of ['x','y'])if(!Number.isFinite(n[axis])||Math.abs(n[axis])>1e8)n[axis]=0
 }
 if(!Array.isArray(doc.recent))doc.recent=[0]
 if(!['local','cloud'].includes(doc.mode))doc.mode='local'
 return doc
}
try{state=loadNotes(storageKey)}catch{
 // Never replace an unreadable notebook with the first-launch demo.
 recovered=true;storageKey+='-recovery'
 try{state=loadNotes(storageKey)}catch{readOnly=true}
}
const first=!state
const blank=name=>({name,ss:[],x:0,y:0,z:1,manual:false})
state??={notes:[blank('Примеры')],current:0,grid:true,mode:'local',model:'qwen3-vl:4b',light:false}
let board=state.notes[state.current]
state.wait??=1800
for(const note of state.notes)note.manual??=Boolean(state.manual)
delete state.manual
state.recent??=[0]
color=state.ink??0
let palette
function ink(c){return typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)?c:palette[c]||palette[0]}
function penCursor(){
 const tint=ink(color).trim()
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28"><g stroke-linejoin="round"><path d="M2 26L4 18 20 2Q21 1 22 2L26 6Q27 7 26 8L10 24Z" fill="'+tint+'" stroke="#101214" stroke-width="2.8"/><path d="M2 26L4 18 20 2Q21 1 22 2L26 6Q27 7 26 8L10 24Z" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M4 18L10 24M17 5L23 11" stroke="#151719" stroke-width="1.6"/><path d="M2 26L3 22 6 25Z" fill="#121416"/></g></svg>'
 return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 2 26, crosshair'
}
function remember(c){
 state.recent=[c,...state.recent.filter(x=>ink(x).toLowerCase()!==ink(c).toLowerCase())].slice(0,3)
 state.ink=c;color=c
}
function chooseColor(c){remember(c);theme();selectTool('pen');save()}
function showColors(){
 $('recent').replaceChildren(...state.recent.map(c=>{
    let dot=btn('','',()=>chooseColor(c),'swatch')
    dot.title='Чернила '+ink(c);dot.style.setProperty('--swatch',ink(c))
    dot.setAttribute('aria-label',dot.title)
    dot.setAttribute('aria-pressed',String(ink(c)===ink(color)))
    return dot
 }))
 if(tool==='pen'&&!space)canvas.style.cursor=penCursor()
}
const css=k=>getComputedStyle(document.body).getPropertyValue('--'+k)
function syncAuto(){
 $('autoSolve').setAttribute('aria-checked',String(!board.manual))
 $('solveNow').hidden=!board.manual
 $('hint').hidden=board.manual
}
$('autoSolve').onclick=()=>{
 cancelPending()
 board.manual=!board.manual
 $('toast').hidden=true
 syncAuto();save()
}
function theme(){
 syncAuto()
 document.body.classList.toggle('light',!!state.light)
 palette=[css('ink'),css('accent'),...(state.light?['#2452bb','#bc580f','#ab277d']:['#8bbaff','#f6be7b','#efa0bd'])]
 $('mode').textContent=state.mode==='local'?'На этом ПК':'DeepSeek';ico($('mode'),state.mode==='local'?'cpu':'cloud')
 showColors()
 $('size').firstChild.style.height=width+'px'
 $('name').textContent=board.name
}
function toast(msg,fn){
 clearTimeout(timer);let t=$('toast');t.textContent=msg;t.hidden=false
 t.onclick=()=>{t.hidden=true;fn?.()};timer=setTimeout(()=>t.hidden=true,fn?5500:3100)
}
function save(){try{if(readOnly)throw Error();localStorage.setItem(storageKey,JSON.stringify(state))}catch{toast('Не удалось сохранить доску. Экспортируйте записи.')}}
function saveWhenIdle(){
 if(drag){saver=setTimeout(saveWhenIdle,300);return}
 save()
}
function changed(defer=false){clearTimeout(saver);saver=setTimeout(saveWhenIdle,300);if(defer)schedulePaint();else paint()}
window.onbeforeunload=save
// Keep bitmap bytes out of localStorage and out of recognition requests.
const bitmaps=new Map()
let database
function imagesDB(){
 return database??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('inkmath-images',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('pictures')
   req.onsuccess=()=>resolve(req.result)
   req.onerror=()=>reject(req.error)
 })
}
async function pictureStore(action){
 const db=await imagesDB()
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('pictures','readwrite')
   const request=action(tx.objectStore('pictures'))
   tx.oncomplete=()=>resolve(request?.result)
   tx.onabort=()=>reject(tx.error)
 })
}
// Only collect unreferenced blobs on a normal launch, before new pastes or undo.
if(!recovered&&!localStorage.getItem(storageKey+'-recovery')){
 const keep=new Set(state.notes.flatMap(n=>(n.pictures||[]).map(pic=>pic.id)))
 pictureStore(store=>{
   store.openKeyCursor().onsuccess=e=>{
     const cursor=e.target.result
     if(!cursor)return
     if(!keep.has(cursor.key))store.delete(cursor.key)
     cursor.continue()
   }
 }).catch(()=>{})
}
function pictures(){return board.pictures||[]}
function contents(){return [...pictures(),...board.ss]}
async function loadPictures(){
 const current=board
 for(const pic of pictures()){
   if(current!==board)return
   if(bitmaps.has(pic.id))continue
   try{
     const blob=await pictureStore(store=>store.get(pic.id))
     const image=await createImageBitmap(blob)
     if(current!==board){image.close();return}
     bitmaps.set(pic.id,image);paint()
   }catch{toast('Не удалось открыть изображение')}
 }
}
function drawPictures(g){
 for(const pic of pictures()){
   const image=bitmaps.get(pic.id),[[x,y],[r,b]]=pic.p
   if(image)g.drawImage(image,x,y,r-x,b-y)
 }
}
function removePicture(pic){
 snapshot()
 board.pictures=pictures().filter(v=>v!==pic)
 changed()
}
window.addEventListener('paste',async e=>{
 if(dlg.open||drag||e.target.closest?.('input,textarea,[contenteditable]'))return
 const file=Array.from(e.clipboardData?.files||[]).find(f=>/^image\/(png|jpeg|webp|bmp|gif)$/.test(f.type))
 if(!file)return
 e.preventDefault()
 if(readOnly||file.size>32*1024*1024)return toast('Не удалось вставить изображение. Максимум 32 МБ.')
 const current=board
 let image
 try{
   image=await createImageBitmap(file)
   if(image.width*image.height>24000000||Math.max(image.width,image.height)>16384){
     image.close();return toast('Слишком большое изображение. Вставьте фрагмент.')
   }
   const id=crypto.randomUUID()
   await pictureStore(store=>store.add(file.slice(0,file.size,file.type),id))
   if(current!==board||drag||dlg.open){
     image.close();await pictureStore(store=>store.delete(id));return
   }
   const scale=Math.min(1,(W-96)/image.width,(H-200)/image.height)
   const w=image.width*scale,h=image.height*scale
   const x=((W-w)/2-board.x)/board.z,y=((H-h)/2-board.y)/board.z
   cancelPending();deselect();snapshot()
   bitmaps.set(id,image)
   board.pictures=[...pictures(),{id,p:[[x,y],[x+w/board.z,y+h/board.z]]}]
   selectTool('pen');changed();save()
   toast('Alt + перетаскивание двигает картинку. Alt + правый клик удаляет.')
 }catch{image?.close();toast('Не удалось вставить изображение')}
})
function historyEntry(){return {ss:board.ss.slice(),pictures:pictures()}}
function snapshot(){undo.push(historyEntry());if(undo.length>90)undo.shift();redo=[]}
function historyMove(from,to){
 if(!from.length)return
 cancelPending();to.push(historyEntry());Object.assign(board,from.pop());deselect();changed()
}
$('undo').onclick=()=>historyMove(undo,redo);$('redo').onclick=()=>historyMove(redo,undo)
// Finished strokes are immutable. Never cache the live pen or partial animation.
const shapesCache=new WeakMap()
function strokePath(s,progress){
 const path=new Path2D(),p=s.p
 path.moveTo(...p[0])
 if(p.length===1)path.lineTo(p[0][0]+.01,p[0][1])
 const end=Math.min(p.length-1,progress*(p.length-1))
 for(let i=1;i<=Math.floor(end);i++){
   const [x,y]=p[i],last=p[i-1],next=p[i+1]
   if(!next)path.lineTo(x,y)
   else{
     const d=Math.hypot(x-last[0],y-last[1]),f=Math.hypot(x-next[0],y-next[1])
     const radius=s.smooth?Math.max(3,Math.min(d,f)*.48):2.4
     const k=Math.min(.48,radius/(d||1)),m=Math.min(.48,radius/(f||1))
     path.lineTo(x+(last[0]-x)*k,y+(last[1]-y)*k)
     path.quadraticCurveTo(x,y,x+(next[0]-x)*m,y+(next[1]-y)*m)
   }
 }
 if(end%1){let i=Math.floor(end),a=p[i],b=p[i+1];path.lineTo(a[0]+(b[0]-a[0])*(end-i),a[1]+(b[1]-a[1])*(end-i))}
 return path
}
function stroke(g,s,progress=1,mono=false){
 if(!s.p.length||progress<=0)return
 let path
 if(progress>=1&&s!==drag?.s){
   let shape=shapesCache.get(s)
   if(!shape){
     shape=box([s])
     shapesCache.set(s,shape)
   }
   if(g===ctx){
     const {x,y,z}=board,pad=s.w*z/2+1
     if(shape.r*z+x<-pad||shape.l*z+x>W+pad||shape.b*z+y<-pad||shape.t*z+y>H+pad)return
   }
   path=shape.path??=strokePath(s,1)
 }else path=strokePath(s,Math.min(progress,1))
 g.strokeStyle=mono?'#151515':ink(s.color)
 // Preserve contrast at overview scales without changing the saved ink or export.
 g.lineWidth=g===ctx&&board.z<1?Math.max(s.w,1/board.z):s.w
 g.lineJoin=g.lineCap='round'
 g.stroke(path)
}
let paintFrame=0
function schedulePaint(){
 if(!paintFrame)paintFrame=requestAnimationFrame(paint)
}
let gridCache
function drawGrid(g,x,y,z){
 let gap=z*28
 while(gap<14)gap*=2
 const color=css('dot')
 if(gridCache?.gap!==gap){
   const path=new Path2D()
   for(let a=-gap;a<W+gap;a+=gap)for(let b=-gap;b<H+gap;b+=gap){
     path.moveTo(a+1,b);path.arc(a,b,1,0,Math.PI*2)
   }
   gridCache={gap,path}
 }
 g.save();g.translate(x%gap,y%gap);g.fillStyle=color;g.fill(gridCache.path);g.restore()
}
function paint(){
 if(paintFrame){cancelAnimationFrame(paintFrame);paintFrame=0}
 if(!W)return
 const {x,y,z,ss}=board,g=ctx
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,W,H)
 if(state.grid)drawGrid(g,x,y,z)
 g.save();g.translate(x,y);g.scale(z,z)
 drawPictures(g)
 let progress=anim?(performance.now()-anim.start)/anim.ms:1
 for(const s of ss)stroke(g,s,anim&&anim.items.has(s)?progress*anim.items.size-anim.items.get(s):1)
 if(drag?.tool==='pen')stroke(g,drag.s)
 g.restore()
 if(anim){if(progress<1)schedulePaint();else anim=null}
 $('action').hidden=true
 if(sel.length){
   let b=box(sel)
   const pad=drag?0:16,l=b.l*z+x-pad,t=b.t*z+y-pad,w=b.w*z+2*pad,h=b.h*z+2*pad
   g.save();g.beginPath();g.strokeStyle=css('accent');g.fillStyle=css('tint');g.setLineDash([6,5]);g.lineWidth=1.25
   g.roundRect(l,t,w,h,10)
   g.globalAlpha=.35;g.fill();g.globalAlpha=.9;g.stroke();g.restore()
   if(!drag&&t+h>0&&l+w>0&&l<W&&t<H){
     let a=$('action');a.hidden=false
     a.style.left=Math.max(8,Math.min(W-a.offsetWidth-8,l+(w-a.offsetWidth)/2))+'px'
     const below=ss.filter(s=>s.output&&sel.some(v=>v.group===s.group))
     const hasRoots=below.length&&box(below).t>=b.b
     const bottom=hasRoots?box(below).b*z+y+16:t+h+12
     a.style.top=Math.max(8,Math.min(H-58,bottom+64>H-64&&t>145?t-60:bottom))+'px'
   }
 }
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
 $('zoom').textContent=Math.round(z*100)+'%'
 $('solveNow').hidden=!board.manual
 $('hint').hidden=board.manual
 $('hint').textContent=tool==='select'?'Обведите пример или выделите его рамкой':!ss.length&&!pictures().length?'Напишите пример и поставьте знак =':''
}
function resize(){
 gridCache=null
 W=paper.clientWidth;H=paper.clientHeight;ratio=Math.min(2,devicePixelRatio)
 canvas.width=marquee.width=W*ratio;canvas.height=marquee.height=H*ratio;paint()
 if(drag?.tool==='select')scheduleMarquee()
}
function fit(){
 let all=contents(),b=box(all)
 board.z=all.length?Math.max(.15,Math.min(1.35,(W-124)/Math.max(1,b.w),(H-246)/Math.max(1,b.h))):1
 board.x=all.length?W/2-b.x*board.z:0
 board.y=all.length?H/2-b.y*board.z-4:0
 changed()
}
function zoom(f,a=W/2,b=H/2){
 const z=board.z,k=Math.min(5,Math.max(.15,z*f))/z
 board.x=a+(board.x-a)*k;board.y=b+(board.y-b)*k;board.z=z*k;changed(true)
}
$('in').onclick=()=>zoom(1.2);$('out').onclick=()=>zoom(1/1.2);$('zoom').onclick=()=>zoom(1/board.z);$('fit').onclick=fit
$('grid').onclick=()=>{state.grid=!state.grid;changed()}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.0016),e.offsetX,e.offsetY)}
function selectTool(t){
 tool=t;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===t))
 canvas.style.cursor=space||t==='hand'?'grab':t==='eraser'?'cell':t==='pen'?penCursor():'crosshair'
 paint()
}
document.querySelectorAll('[data-tool]').forEach(e=>e.onclick=()=>{deselect();selectTool(e.dataset.tool)})
const cleanInput=ss=>ss.filter(s=>!s.output)
function expression(ss){
 let a=cleanInput(ss),s=a[0]
 if(!s)return ''
 if(s.group&&a.every(v=>v.group===s.group)&&board.ss.filter(v=>!v.output&&v.group===s.group).length===a.length)return s.raw
 return read(a)
}
let gid=Date.now(),recognitionTicket=0
const scanned=new WeakMap()
async function recognize(input,force=false){
 if(input.length>160)throw Error('Выделите одну строку')
 if(!input.length||!bridge?.recognize)return {raw:expression(input),score:1}
 const stored=input[0]
 if(!force&&stored.group&&stored.engine>=2&&input.every(v=>v.group===stored.group)&&board.ss.filter(v=>!v.output&&v.group===stored.group).length===input.length)return {raw:stored.raw,score:1}
 if(!force&&scanned.has(input))return scanned.get(input)
 const task=(async()=>{
   const {paths,terminal}=InkLines.prepare(input)
   const {text,score}=await bridge.recognize(paths)
   let raw=InkLines.normalize(text)
   if(terminal&&raw&&!/[=<>≤≥]/.test(raw)&&/^[0-9+()*^ .\-/a-z°]+$/i.test(raw))raw+='='
   return {raw:raw||text,score}
 })()
 scanned.set(input,task)
 try{return await task}catch(err){scanned.delete(input);throw err}
}
async function scanSelection(force=false){
 const current=sel
 if(!current.length)return null
 try{
   const {raw}=await recognize(current,force)
   if(current!==sel||dlg.open)return null
   return raw
 }catch(e){if(current===sel)toast('Не удалось запустить распознавание. Проверьте формулу вручную.');return current===sel?expression(current):null}
}
$('retry').onclick=async()=>{
 const raw=await scanSelection(true)
 if(raw!==null)editor(sel,raw)
}
$('retry').hidden=!bridge?.recognize
function unlink(groups){
 board.ss=board.ss.filter(s=>!s.output||!groups.has(s.group)).map(s=>groups.has(s.group)?{p:s.p,w:s.w,color:s.color}:s)
}
function answer(input,raw,animate=true){
 const {answer,equation,inequality,period}=solve(raw)
 let b=box(input),group=++gid,groups=new Set(input.map(s=>s.group).filter(Boolean))
 let keep=board.ss.filter(s=>!input.includes(s))
 board.ss=keep;unlink(groups)
 let linked=input.map(({p,w,color,smooth})=>({p,w,color,smooth,group,raw,engine:3}))
 const heights=input.map(s=>box([s])).filter(v=>v.h>b.h*.25&&v.h>v.w*.42).sort((a,b)=>a.h-b.h)
 // Prefer full-size digits on the baseline over the smaller exponent.
 const baseline=heights.filter(v=>v.b>=b.b-b.h*.22)
 const digits=baseline.length>=2?baseline:heights
 const digit=digits[Math.floor(digits.length*.62)]
 const bars=input.map(s=>box([s])).filter(a=>a.h<a.w*.32).sort((a,b)=>b.x-a.x)
 let h=Math.max(10,digit?.h||b.h),x=b.r+h*.42,y=(bars.length>=2?(bars[0].y+bars[1].y)/2:b.y)-h*.5
 
 let display=answer
 if(!equation&&!raw.trim().endsWith('='))display='= '+answer
 if(equation){
   x=b.l;y=b.b+Math.max(h*.51,14/board.z)
   if(inequality||period){
     const preview=write(display,0,0,h)
     h*=Math.min(.88,Math.max(b.w,h*6)/Math.max(1,box(preview).w))
     h=Math.max(14/board.z,h)
   }
   const roots=answer.match(/^x = (.+), (.+)$/)
   if(roots&&!period)display='x₁ = '+roots[1]+', x₂ = '+roots[2]
 }
 let glyphs=write(display,x,y,h,1,input[0].w,true)
 if(/^-?\d+\/\d+$/.test(display)&&raw.includes(')/(')){
    const parts=answer.split('/'),len=(Math.max(...parts.map(a=>a.length))*.94+.5)*h
    glyphs=[{p:[[x,y+h*.5],[x+len,y+h*.5]],color:1,w:input[0].w}]
    parts.forEach((v,i)=>{const a=write(v,0,y+h*(i?.84:-.86),h,1,input[0].w),cx=box(a).x
      glyphs.push(...a.map(s=>({...s,p:s.p.map(([u,v])=>[u+x+len/2-cx,v])})))})
 }
 let result=glyphs.map(s=>({...s,group,output:true}))
 if(!result.length)throw Error('Не удалось вывести ответ')
 if(!equation&&animate&&box(result).r*board.z+board.x>W-12)result=result.map(s=>({...s,p:s.p.map(([u,v])=>[u-x+b.l,v-y+b.b+h*.7])}))
 board.ss.push(...linked,...result)
 if((inequality||period)&&W>0&&box(result).r*board.z+board.x>W-12){
   board.x=Math.max(16-b.l*board.z,W-16-box(result).r*board.z)
 }
 if(equation&&animate&&H>0){
   const cutoff=box(result).b*board.z+board.y-(H-98)
   if(cutoff>0)board.y-=Math.min(cutoff,Math.max(0,b.t*board.z+board.y-100))
 }
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)anim={start:performance.now(),ms:Math.min(900,200+result.length*90),items:new Map(result.map((s,i)=>[s,i]))}
 return linked
}
function cancelPending(){clearTimeout(delay);recognitionTicket++}
function queueAnswer(s){
 cancelPending()
 if(board.manual)return
 delay=setTimeout(()=>auto(s),state.wait)
}
$('solveNow').onclick=async()=>{
 if(drag||dlg.open)return
 cancelPending()
 let input=sel
 if(!input.length){
   const waiting=board.ss.filter(s=>!s.output&&!s.group)
   if(!waiting.length)return toast('Напишите пример или выделите запись')
   input=InkLines.row(board.ss,waiting.at(-1))
   if(!input.length)return toast('Выделите пример инструментом S')
 }
 const current=board,ticket=recognitionTicket
 const valid=()=>current===board&&ticket===recognitionTicket&&!drag&&!dlg.open&&input.every(s=>board.ss.includes(s))
 let raw=''
 try{
   const result=await recognize(input);raw=result.raw
   if(!valid())return
   if(result.score<.61)return editor(input,raw)
   solve(raw)
   snapshot();answer(input,raw);deselect();changed()
 }catch(err){if(valid())editor(input,raw||expression(input))}
}
async function auto(s){
 if(board.manual||!board.ss.includes(s)||drag)return
 const row=InkLines.row(board.ss,s)
 if(!row.length)return
 const ticket=++recognitionTicket,current=board
 const valid=()=>ticket===recognitionTicket&&board===current&&!drag&&!dlg.open&&row.every(v=>board.ss.includes(v))
 let predicted
 try{predicted=await recognize(row)}catch(e){
   if(valid())toast('Не удалось прочитать формулу · Исправить',()=>editor(row,read(row)))
   return
 }
 if(!valid())return
 let {raw,score}=predicted
 const fix=()=>{if(valid())editor(row,raw)}
 if(!InkLines.complete(raw))return
 if(score<.61||raw.includes('\\')){
   toast('Проверить запись «'+raw+'»',fix);return
 }
 try{
   answer(row,raw);changed()
 }catch(err){
   toast('Распознано «'+raw+'» · Исправить',fix)
 }
}
function erase(point){
 let removed=[],p=point
 for(const s of board.ss){
   let a=s.p[0]
   for(const b of s.p){
     let u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/(u*u+v*v||1)))
     if(Math.hypot(p[0]-a[0]-t*u,p[1]-a[1]-t*v)<9/board.z+s.w/2){removed.push(s);break}
     a=b
   }
 }
 if(removed.length){
   if(!drag.erased)snapshot()
   drag.erased=true
   board.ss=board.ss.filter(s=>!removed.includes(s))
   unlink(new Set(removed.map(s=>s.group).filter(Boolean)));changed()
 }
}
function point(e){return [(e.offsetX-board.x)/board.z,(e.offsetY-board.y)/board.z]}
// Keep selection feedback off the ink layer. Dragging back shrinks the
// rectangle, even when earlier samples lie farther from the starting point.
const marquee=$('marquee'),overlay=marquee.getContext('2d')
let marqueeFrame=0
// A rectangular drag uses the start and current tip. An ordinary lasso
// keeps its concave shape. Once a loop is traced again, merge the laps
// into a single outer boundary for BOTH the preview and the hit test.
function outerBoundary(points){
 const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 function half(vertices){
   const out=[]
   for(const p of vertices){
     while(out.length>=2){
       const a=out.at(-2),b=out.at(-1)
       if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break
       out.pop()
     }
     out.push(p)
   }
   return out.slice(0,-1)
 }
 return half(sorted).concat(half(sorted.reverse()))
}
function selectionBounds(path,gesture={}){
 const ends=[path[0],path.at(-1)],bounds=box([path])
 const size=Math.max(bounds.w,bounds.h)
 const dist=Math.hypot(ends[0][0]-ends[1][0],ends[0][1]-ends[1][1])
 if(!gesture.repeated&&path.length>5&&bounds.w*bounds.h>0){
   let area=0,turn=0
   for(let i=0;i<path.length;i++){
     const [a,b]=path[i],[u,v]=path[(i+1)%path.length]
     area+=a*v-u*b
     if(i+1<path.length){
       const ax=a-bounds.x,ay=b-bounds.y,bx=u-bounds.x,by=v-bounds.y
       turn+=Math.atan2(ax*by-ay*bx,ax*bx+ay*by)
     }
   }
   if(Math.abs(area)>bounds.w*bounds.h*.48){
     if(dist<size*.6||Math.abs(turn)>Math.PI*1.6)gesture.loop=true
     if(Math.abs(turn)>Math.PI*2.01)gesture.repeated=true
   }
 }
 if(!gesture.loop)return {loop:false,b:box([ends]),path:ends}
 if(dist<size*.12)gesture.closed=true
 if(gesture.closed&&dist>size*.15)gesture.repeated=true
 if(gesture.repeated){
   // Compact each additional sweep to the current hull, retaining the tip.
   const outline=outerBoundary(path)
   path.splice(1,path.length-1,...outline,ends[1])
   return {loop:true,b:bounds,path:outline}
 }
 return {loop:true,b:bounds,path}
}
function clearMarquee(){
 cancelAnimationFrame(marqueeFrame);marqueeFrame=0
 overlay.resetTransform();overlay.clearRect(0,0,marquee.width,marquee.height)
}
function scheduleMarquee(){
 if(marqueeFrame)return
 marqueeFrame=requestAnimationFrame(()=>{
   marqueeFrame=0
   if(drag?.tool!=='select')return
   const g=overlay,{x,y,z}=board,{loop,b,path}=selectionBounds(drag.s.p,drag.s)
   g.resetTransform();g.clearRect(0,0,marquee.width,marquee.height);g.setTransform(ratio,0,0,ratio,0,0)
   g.strokeStyle=drag.accent;g.fillStyle=drag.tint;g.lineWidth=1.5;g.setLineDash([6,5])
   g.beginPath()
   if(loop){
     for(const [u,v] of path)g.lineTo(u*z+x,v*z+y)
     g.closePath()
   }else g.roundRect(b.l*z+x,b.t*z+y,b.w*z,b.h*z,8)
   g.fill("evenodd");g.stroke()
 })
}
function contains(p,path){
 let c=false,[x,y]=p
 for(let i=0,j=path.length-1;i<path.length;j=i++){
   let [a,b]=path[i],[u,v]=path[j]
   if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)c=!c
 }
 return c
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(drag)return
 if(document.activeElement===$('autoSolve')||document.activeElement?.closest('.rangePicker'))document.activeElement.blur()
 $('toast').hidden=true
 const p=point(e),t=e.button===1||space?'hand':e.button===2?'eraser':tool
 if(e.altKey){
   const pic=pictures().findLast(({p:[[x,y],[r,b]]})=>p[0]>=x&&p[0]<=r&&p[1]>=y&&p[1]<=b)
   if(pic){
     if(e.button===2)return removePicture(pic)
     canvas.setPointerCapture(e.pointerId)
     drag={tool:'picture',pic,start:p,id:e.pointerId}
     return
   }
 }
 if(t!=='hand'){
   let hit=t==='pen'&&board.ss.find(s=>s.output&&s.p.some(([u,v])=>Math.hypot(p[0]-u,p[1]-v)<12/board.z))
   if(hit&&t==='pen'){sel=InkLines.withPowers(cleanInput(board.ss),board.ss.filter(s=>s.group===hit.group&&!s.output));paint();$('edit').click();return}
   cancelPending();if(t==='select')anim=null
   if(sel.length)deselect(false)
 }
 canvas.setPointerCapture(e.pointerId)
 drag={tool:t,start:[e.offsetX-board.x,e.offsetY-board.y],s:{p:[p],w:width,color},id:e.pointerId}
 if(t==='select'){drag.accent=css('accent');drag.tint=css('tint');return}
 if(t==='eraser')erase(p);paint()
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(drag.tool==='picture'){
   if(!drag.moved){snapshot();drag.moved=true}
   const [x,y]=point(e),{pic,start}=drag
   board.pictures=pictures().map(v=>v.id===pic.id?{...pic,p:pic.p.map(([a,b])=>[a+x-start[0],b+y-start[1]])}:v)
 }else if(drag.tool==='hand'){board.x=e.offsetX-drag.start[0];board.y=e.offsetY-drag.start[1];return schedulePaint()}
 else if(drag.tool==='eraser')erase(point(e))
 else{
   let p=point(e),l=drag.s.p.at(-1)
   if((drag.tool==='select'&&e.type==='pointerup')||Math.hypot(p[0]-l[0],p[1]-l[1])*board.z>1.3)drag.s.p.push(p)
   if(drag.tool==='select'){
     // Check closure on input samples even when multiple events share a frame.
     const path=drag.s.p
     if(path.length>5&&!drag.s.closed&&Math.hypot(path[0][0]-p[0],path[0][1]-p[1])*board.z<12)selectionBounds(path,drag.s)
     return scheduleMarquee()
   }
 }
 paint()
}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 canvas.onpointermove(e)
 const {tool:t,s}=drag;drag=null
 if(t==='pen'){
   snapshot()
   const prior=InkLines.continuation(board.ss,s)
   if(prior)unlink(new Set([prior]))
   board.ss.push(s)
   if(state.recent[0]!==color){remember(color);showColors()}
   queueAnswer(s)
 }
 if(t==='select'){
   clearMarquee()
   const {path,b:a,loop}=selectionBounds(s.p,s)
   sel=cleanInput(board.ss).filter(v=>{let b=box([v]);return loop?contains([b.x,b.y],path):b.x>=a.l&&b.x<=a.r&&b.y>=a.t&&b.y<=a.b})
   if(!sel.length)toast('Обведите штрихи примера целиком')
   return paint()
 }
 changed()
}
function cancelDrag(){
 if(!drag)return
 if(drag.tool==='select')clearMarquee()
 drag=null;paint()
}
canvas.onpointercancel=canvas.onlostpointercapture=cancelDrag
$('delete').onclick=()=>{if(!sel.length)return;snapshot();board.ss=board.ss.filter(s=>!sel.includes(s));unlink(new Set(sel.map(v=>v.group).filter(Boolean)));deselect();changed()}
const dlg=$('dialog'),inside=$('inside')
dlg.addEventListener('close',()=>{for(const input of inside.querySelectorAll('input[type=password]'))input.value=''})
function modal(title,...children){cancelPending();$('heading').textContent=title;inside.replaceChildren(...children);dlg.showModal()}
$('cancel').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}}
function field(title,value='',type='text'){
 let l=el('label','',title),i=el('input');i.type=type;i.value=value;i.autocomplete='off';l.append(i);l.input=i;return l
}
function menu(anchor,...items){
 const was=pop.anchor===anchor&&!pop.hidden;pop.hidden=true;if(was)return
 pop.replaceChildren(...items);pop.anchor=anchor;pop.hidden=false
 let r=anchor.getBoundingClientRect()
 pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,r.left-8))+'px'
 pop.style.top=r.bottom+8+'px'
}
document.addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&!pop.anchor?.contains(e.target))pop.hidden=true})
pop.onclick=()=>pop.hidden=true
$('color').onclick=()=>{
 const grid=el('div','colors')
 const options=[0,1,2,3,4,'#bc9afe','#ec5757','#ff974d','#ffd950','#83d465','#29bbde','#777d87']
 for(const c of options){
   let dot=btn('',ink(c)===ink(color)?'check':'',()=>chooseColor(c),'swatch')
   dot.style.setProperty('--swatch',ink(c))
   dot.title=ink(c);dot.setAttribute('aria-label',dot.title);grid.append(dot)
 }
 menu($('color'),grid,el('hr'),btn('Свой цвет…','settings-2',()=>{
   $('customColor').value=ink(color)
   $('customColor').click()
 }))
}
$('customColor').onchange=e=>chooseColor(e.target.value.toLowerCase())
$('size').onclick=()=>menu($('size'),...[1.5,3,5,8,12].map(v=>{
 let b=btn(v+' px',v===width?'check':'',()=>{width=v;theme();selectTool('pen')})
 let bar=el('span');bar.style.cssText='height:'+v+'px;width:52px;border-radius:8px;background:var(--ink)';b.prepend(bar);return b
}))
function newNote(i){
 cancelDrag();anim=null
 $('toast').hidden=true;cancelPending();deselect();undo=[];redo=[]
 if(i===undefined)i=state.notes.push(blank('Доска '+state.notes.length))-1
 bitmaps.clear();state.current=i;board=state.notes[i];loadPictures();theme();selectTool('pen');changed()
}
$('new').onclick=()=>newNote()
$('notes').onclick=()=>menu($('notes'),...state.notes.map((n,j)=>btn(n.name,n===board?'check':'notebook-pen',()=>newNote(j))),el('hr'),btn('Переименовать','pencil',()=>{
 let f=field('Название',board.name);f.input.maxLength=36
 const done=()=>{if(f.input.value.trim())board.name=f.input.value.trim();theme();save();dlg.close()}
 f.input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();done()}}
 modal('Название доски',f,btn('Сохранить','',done,'primary'));f.input.select()
}),btn('Удалить доску','trash-2',()=>modal('Удалить доску?',el('p','','Все записи на доске «'+board.name+'» будут удалены без возможности восстановления.'),btn('Удалить','trash-2',()=>{state.notes.splice(state.current,1);newNote(state.notes.length?0:undefined);dlg.close()},'secondary'))))
function editor(input=[],raw=''){
 clearTimeout(delay)
 let f=field('Формула',raw),err=el('p','error')
 f.input.placeholder='sin π/6 или log2(x-1) ≤ 3'
 function run(){
   try{
     let r=f.input.value.trim();solve(r)
     let a=input
     if(!a.length){
       if(!/[=<>≤≥]/.test(r))r+='='
       const text=r.replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/пи/gi,'π').replace(/log_?\{([\d./]+)\}/gi,'log($1)').replace(/log_\(/gi,'log(').replace(/log_(\d)/gi,'log$1').replace(/(\d)\s*:\s*(?=\d)/g,'$1/').replace(/[·⋅∙]/g,'*').replace(/log_?(\d+)(?![\d.,])/gi,(_,n)=>'log'+[...n].map(c=>String.fromCharCode(8320+Number(c))).join('')).replace(/sqrt/gi,'√').replace(/\^2(?!\d)/g,'²').replace(/\^3(?!\d)/g,'³').replace(/pi/gi,'π').replace(/[−–]/g,'-').replace(/×/g,'*').replace(/÷/g,'/').replace(/х/g,'x')
       if(/[^0-9\s.+=<>≤≥()*\/^,²³₀-₉xlogasincte√π°-]/i.test(text))throw Error('Для этой записи используйте кисть или разбор с ИИ')
       const y=(board.ss.length?box(board.ss).b+62:(H*.35-board.y)/board.z)
       a=write(text.toLowerCase(),(W*.18-board.x)/board.z,y,36,color,width)
       if(!a.length)throw Error('Введите пример')
       if(y*board.z+board.y>H-120)board.y=H*.55-y*board.z
     }
     snapshot();sel=answer(a,r);dlg.close();showSteps();changed()
   }catch(e){err.textContent=e.message}
 }
 f.input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();run()}}
 modal(input.length?'Проверить формулу':'Ввести формулу',f,el('p','',input.length?'Поправьте распознанную запись. Исходные штрихи останутся на доске.':'Попробуйте sin π/6, x² − 9 ≥ 0 или log_(1/2)(x) < 2. Для градусов добавьте °.'),err,btn('Вычислить','equal',run,'primary'))
 f.input.focus()
}
$('type').onclick=()=>editor()
$('edit').onclick=async()=>{const r=await scanSelection();if(r!==null)editor(sel,r)}
function closePanel(){
 requestId++;bridge?.stop();panel.hidden=true;resize()
}
function deselect(close=true){sel=[];if(close&&!panel.hidden)closePanel();paint()}
$('close').onclick=()=>deselect()
function formula(s,cls='eq'){
 const node=el('div',cls)
 try{katex.render(s,node,{throwOnError:true,trust:false,maxSize:8,maxExpand:150,strict:'ignore'})}catch{node.textContent=s}
 return node
}
function tex(raw){
 raw=raw.replace(/²/g,'^2').replace(/\^\(\s*(sin|cos)\^2\s*\(?x\)?\s*\)/g,'^{$1^2 x}')
   .replace(/\^\(([-+0-9x.^*/ ]+)\)/g,'^{$1}')
   .replace(/(?:sqrt|√)\(([^()]+)\)/g,'sqrt{$1}')
 return raw.replace(/([₀-₉])(?=\d)/g,'$1 ').replace(/[₀-₉]/g,n=>n.charCodeAt(0)-8320).replace(/=\s*$/,'').replace(/log_?(\d+[.,]\d+)/g,'log_($1)').replace(/<=|≤/g,'\\le ').replace(/>=|≥/g,'\\ge ').replace(/(?:пи|pi|π)/gi,'\\pi ').replace(/(sin|cos|tan|ln)/g,'\\$1 ').replace(/log_?\(([\d./]+)\)(?=\s*[(x])/g,'\\log_{$1} ').replace(/log_?(\d+)/g,'\\log_{$1} ').replace(/sqrt/g,'\\sqrt').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\*/g,' \\cdot ').replace(/\((\d+)\)\/\((\d+)\)/g,'\\frac{$1}{$2}')
}
function reveal(title){
 $('panelTitle').textContent=title;panel.hidden=false
 $('detail').replaceChildren();$('panelButtons').replaceChildren();$('detail').scrollTop=0;resize()
}
function numberLine({points,nodes}){
 const wrap=el('div','axis'),c=el('canvas'),g=c.getContext('2d')
 const gap=Math.max(56,Math.min(116,298/(points.length+1)),...points.map(p=>9*p.length+12))
 const w=Math.max(295,gap*(points.length+1)),step=w/(points.length+1)
 c.width=2*w;c.height=124;c.style.width=w+'px';c.style.height='62px'
 g.scale(2,2);g.strokeStyle=css('sub');g.lineWidth=1.5
 g.beginPath();g.moveTo(6,23);g.lineTo(w-6,23);g.stroke()
 const line=css('accent')
 for(let i=0;i<=points.length;i++){
   if(!nodes[2*i])continue
   g.fillStyle=line;g.fillRect(i*step,21,step,4)
 }
 g.font='14px Inter';g.textAlign='center'
 points.forEach((v,i)=>{
   let x=(i+1)*step
   g.beginPath();g.arc(x,23,5,0,2*Math.PI)
   g.strokeStyle=line;g.lineWidth=2;g.fillStyle=nodes[2*i+1]?line:css('panel');g.fill();g.stroke()
   g.fillStyle=css('ink');g.fillText(v,x,51)
 })
 wrap.append(c);return wrap
}
function segmentPicker(r){
 const region=el('div','rangePicker'),fields=el('div','rangeFields')
 const left=field('От','0'),right=field('До','2π'),out=el('p','')
 fields.append(left,right)
 const update=()=>{
   try{
     const roots=MathInk.inSegment(r,left.input.value,right.input.value)
     out.className='';out.textContent=roots.length?roots.join('   ·   '):'На отрезке нет корней'
   }catch(e){out.className='error';out.textContent=e.message}
 }
 left.input.oninput=right.input.oninput=update
 region.append(el('h3','','Корни на отрезке'),fields,out)
 update()
 return region
}
function showSteps(raw=expression(sel)){
 let r
 try{r=solve(raw)}catch(e){editor(sel,raw);return}
 requestId++;bridge?.stop()
 reveal('Решение по шагам')
 const d=$('detail')
 d.append(formula(tex(r.source),'formula'))
 let steps=r.steps.slice()
 if(steps.at(-1)?.[0]==='Записываем ответ')steps.pop()
 steps.forEach(([title,math],i)=>{
    let n=el('div','step');n.append(el('small','',i+1),el('h3','',title),formula(math));d.append(n)
 })
 let res=el('div','result')
 res.append(el('h3','','Ответ'),formula(r.tex||((r.steps.at(-1)?.[0]==='Записываем ответ')?r.steps.at(-1)[1]:r.answer==='∅'?'\\varnothing':r.answer==='ℝ'?'\\mathbb R':r.answer.replace(/^(-?\d+)\/(\d+)$/,'\\frac{$1}{$2}'))))
 if(r.axis)res.append(numberLine(r.axis))
 d.append(res)
 if(r.period)d.append(segmentPicker(r))
 const current=sel.slice()
 $('panelButtons').append(btn('Проверить формулу','pencil',()=>{if(current.every(s=>board.ss.includes(s)))editor(current,r.source);else closePanel()}))
 if(!current.every(s=>s.group&&s.raw===r.source))$('panelButtons').prepend(btn('Дописать ответ','pen-line',()=>{if(!current.every(s=>board.ss.includes(s)))return closePanel();snapshot();sel=answer(current,r.source);showSteps();changed()}))
}
$('steps').onclick=async()=>{const r=await scanSelection();if(r!==null)showSteps(r)}
function raster(ss,mono=false){
 let b=box(mono?ss:contents()),pad=mono?14:40,c=el('canvas'),s=Math.min(mono?3:2,(mono?1536:4600)/(Math.max(b.w,b.h)+2*pad))
 c.width=Math.ceil((b.w+2*pad)*s);c.height=Math.ceil((b.h+2*pad)*s)
 let g=c.getContext('2d');g.fillStyle=mono?'white':css('bg');g.fillRect(0,0,c.width,c.height)
 g.scale(s,s);g.translate(pad-b.l,pad-b.t);if(!mono)drawPictures(g);for(const v of ss)stroke(g,v,1,mono)
 return c
}
function pdf(c){
 const bytes=atob(c.toDataURL('image/jpeg',.97).split(',')[1])
 const w=c.width/2,h=c.height/2,cmd='q '+w+' 0 0 '+h+' 0 0 cm /I Do Q'
 let s='%PDF-1.4\n',pos=[]
 function obj(body){pos.push(s.length);s+=pos.length+' 0 obj\n'+body+'\nendobj\n'}
 obj('<< /Type /Catalog /Pages 2 0 R >>')
 obj('<< /Type /Pages /Count 1 /Kids [3 0 R] >>')
 obj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /I 4 0 R >> >> /Contents 5 0 R >>')
 obj('<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /BitsPerComponent 8 /Width '+c.width+' /Height '+c.height+' /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n'+bytes+'\nendstream')
 obj('<< /Length '+cmd.length+' >>\nstream\n'+cmd+'\nendstream')
 let x=s.length;s+='xref\n0 6\n0000000000 65535 f \n'+pos.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+x+'\n%%EOF'
 return btoa(s)
}
$('export').onclick=()=>menu($('export'),...['png','pdf'].map(kind=>btn('Сохранить '+kind.toUpperCase(),'download',async()=>{
 if(!contents().length)return toast('Доска пуста')
 if(pictures().some(v=>!bitmaps.has(v.id)))return toast('Дождитесь загрузки картинок')
 try{
   let c=raster(board.ss),data=kind==='pdf'?pdf(c):c.toDataURL().split(',')[1]
   if(bridge){if(await bridge.save({kind,data}))toast('Файл сохранён')}
   else{const a=el('a');a.href='data:'+(kind==='pdf'?'application/pdf':'image/png')+';base64,'+data;a.download='InkMath.'+kind;a.click()}
 }catch(e){toast(e.message)}
})))
function settings(){
 const mode=el('select'),model=field('Локальная модель',state.model),cloud=field('API-ключ DeepSeek','','password'),themeSwitch=el('select'),info=el('p'),err=el('p','error'),forget=btn('Удалить сохранённый ключ','trash-2',async()=>{try{await bridge.key(null);forget.hidden=true;cloud.input.placeholder='Введите ключ'}catch(e){err.textContent=e.message}})
 forget.hidden=true
 themeSwitch.add(new Option('Тёмная доска','dark'));themeSwitch.add(new Option('Светлая доска','light'));themeSwitch.value=state.light?'light':'dark'
 mode.add(new Option('На этом ПК · Ollama','local'));mode.add(new Option('Облако · DeepSeek Flash','cloud'));mode.value=state.mode
 let m=el('label','','Пошаговый разбор с ИИ'),t=el('label','','Оформление');m.append(mode);t.append(themeSwitch)
 const keys=el('div');keys.append(cloud,forget);cloud.input.placeholder='Введите ключ';model.input.setAttribute('list','models')
 const list=el('datalist');list.id='models'
 const status=el('p')
 if(bridge){
 bridge.models().then(names=>{if(!dlg.open)return;for(let n of names)list.append(new Option(n));status.textContent=names.length?'На компьютере: '+names.join(', '):'Модели пока не установлены'}).catch(()=>status.textContent='Ollama не запущена или не установлена')
 bridge.hasKey().then(yes=>{if(yes){cloud.input.placeholder='Ключ сохранён';forget.hidden=false}})
 }
 function sync(){
  const local=mode.value==='local'
  keys.hidden=local;model.hidden=status.hidden=!local
  info.textContent=!bridge?'Настройки ИИ доступны в приложении Windows.':local?'Для работы с рисунками установите Ollama и выполните в терминале команду ollama pull qwen3-vl:4b. Текстовые модели принимают только формулу.':'Ключ хранится на этом ПК в зашифрованном виде. В DeepSeek передаётся только подтверждённое выделение или текст. Запросы оплачиваются по тарифу API.'
  info.style.userSelect='text'
 }
 mode.onchange=sync;sync()
 const timing=el('label','','Ответ на доске'),selectTiming=el('select')
 selectTiming.id='timing'
 for(const [ms,title] of [[900,'Через 0,9 с'],[1800,'Через 1,8 с'],[3000,'Через 3 с'],[5000,'Через 5 с'],[0,'Вручную · кнопка «Решить» или Enter']])selectTiming.add(new Option(title,String(ms)))
 selectTiming.value=String(board.manual?0:state.wait)
 timing.append(selectTiming,el('p','','Ручной режим сохраняется для этой доски. Длительность паузы общая для всех досок.'))
 modal('Настройки',t,timing,m,model,list,status,keys,info,err,btn('Сохранить','check',async()=>{
   try{
     if(mode.value==='cloud'&&cloud.input.value&&bridge)await bridge.key(cloud.input.value.trim())
     cancelPending()
     board.manual=selectTiming.value==='0'
     if(!board.manual)state.wait=Number(selectTiming.value)
     state.light=themeSwitch.value==='light';state.mode=mode.value;state.model=model.input.value.trim()||'qwen3-vl:4b'
     theme();changed();dlg.close()
   }catch(e){err.textContent=e.message}
 },'primary'))
}
$('mode').onclick=$('config').onclick=settings
function renderText(s){
 let e=el('div','aiText')
 for(const v of s.replace(/^\s{0,3}#{1,6}\s+/gm,'').replace(/\*\*/g,'').split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+\$)/g)){
  if(v.length>=3&&v.startsWith('$')&&v.endsWith('$')){
    let displayMode=v.startsWith('$$'),a=displayMode?2:1,span=el('span')
    try{katex.render(v.slice(a,-a),span,{displayMode,throwOnError:true,trust:false,maxSize:6,maxExpand:150});e.append(span)}catch{e.append(document.createTextNode(v))}
  }else e.append(document.createTextNode(v))
 }
 return e
}
$('ai').onclick=async()=>{
 if(!bridge)return modal('Разбор с ИИ',el('p','','Откройте InkMath.exe в Windows, чтобы подключить Ollama или DeepSeek.'))
 const mode=state.mode,model=state.model,local=mode==='local',selected=sel
 if(!local&&!await bridge.hasKey())return settings()
 if(!selected.length||sel!==selected||dlg.open)return
 const scannedText=await scanSelection();if(scannedText===null)return; const kind=el('select'),f=field('Проверьте формулу',scannedText),im=el('img'),info=el('p')
 im.id='preview';im.src=raster(sel,true).toDataURL()
 kind.add(new Option('Изображение выделения','image'));kind.add(new Option('Только текст формулы','text'))
 if(local&&!/vl|vision|gemma3|llava|minicpm|moondream|gemma4/i.test(model))kind.value='text'
 kind.onchange=()=>{im.hidden=kind.value==='text';f.hidden=!im.hidden};kind.onchange()
 info.textContent=local?'Запрос получит локальная модель '+model+'.':'Выбранные данные будут отправлены в DeepSeek. Запрос оплачивается по тарифу API.'
 modal(local?'Разобрать на этом ПК':'Отправить в DeepSeek?',kind,im,f,info,btn(local?'Начать разбор':'Отправить','arrow-right',async()=>{
   if(!dlg.open)return
   const q={mode,model,formula:im.hidden?f.input.value:'',png:im.hidden?'':im.src.split(',')[1]}
   dlg.close();let id=++requestId;reveal('Разбор с ИИ')
   const d=$('detail'),foot=$('panelButtons')
   d.append(el('p','',local?'Модель решает пример на этом ПК…':'Ожидаем ответ DeepSeek…'))
   foot.append(btn('Остановить','x',closePanel))
   try{
     const res=await bridge.ask(q)
     if(requestId!==id)return
     d.replaceChildren(el('p','',local?model:'DeepSeek Flash'),renderText(res),el('p','','ИИ может ошибаться. Проверьте формулу и ответ.'))
     foot.replaceChildren(btn('Разобрать ещё раз','rotate-ccw',$('ai').onclick))
   }catch(e){
     if(requestId!==id)return
     d.replaceChildren(el('p','error',e.message))
     foot.replaceChildren(btn('Повторить','rotate-ccw',$('ai').onclick),btn('Настройки','settings',settings))
   }
 },'primary'))
}
$('help').onclick=()=>modal('Как пользоваться',
 el('p','','Тумблер «Авторешение» действует только на текущей доске. Пишите знаки раздельно. Закончите пример знаком = и сделайте паузу. В настройках можно изменить паузу или включить ручной режим «Решить». Для логарифма пишите log2 8 = с пробелом перед 8. Уравнение завершите правой частью, например x² − 5x + 6 = 0.'),
 el('p','','Запишите sin π/6, cos 45° или неравенство без знака = в конце. Например, x² − 9 ≥ 0 или log₂(x − 1) ≤ 3. Для дробного основания введите log_(1/2)(x) > 2.'),
 el('p','','Для уравнений с sin x или cos x в разделе «По шагам» можно выбрать отрезок. Вводите границы в радианах, например −π и 2π.'),
 el('p','','Клик по ответу открывает формулу для исправления. Можно также выделить пример и нажать карандаш. Круговая стрелка запускает повторное распознавание выделения.'),
 el('p','','Обведите пример лассо или протяните рамку по диагонали. «По шагам» работает без ИИ. Для сложных задач нажмите «Разобрать с ИИ».'),
 el('p','','Ctrl+V или ⌘V вставляет картинку под штрихи. С Alt (⌥) перетащите её или нажмите правой кнопкой для удаления.'),
 el('p','','B — кисть, E — ластик, S — выделение, T — формула. Правая кнопка стирает штрих, пробел и перетаскивание двигают доску. Масштаб меняется колесом.'),
 el('p','','InkMath 0.5.2 · Локальное распознавание ink2latex R3, Kazi Abu Rousan. Данные MathWriting, Gervais и др., Google Research (2024). Веса CC BY-NC-SA 4.0, только для некоммерческого использования.'),btn('Понятно','check',()=>dlg.close(),'primary'))
window.onkeydown=e=>{
 if(dlg.open||e.target.tagName==='INPUT')return
 if(e.target===$('autoSolve')&&(e.code==='Space'||e.code==='Enter'))return
 if(e.code==='Escape'){cancelDrag();pop.hidden=true;deselect();selectTool('pen');return}
 if(drag)return
 const k=e.code
 if(e.ctrlKey||e.metaKey){
  if(k==='KeyZ'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  else if(k==='KeyY')$('redo').click()
  else if(k==='KeyN')$('new').click()
  return
 }
 if(k==='Space'){e.preventDefault();space=true;selectTool(tool)}
 if(k==='Delete'||k==='Backspace')$('delete').click()
 if(k==='Enter'&&board.manual){e.preventDefault();$('solveNow').click();return}
 if(k==='KeyT')editor()
 const t={KeyB:'pen',KeyE:'eraser',KeyS:'select',KeyH:'hand'}[k]
 if(t){deselect();selectTool(t)}
}
window.onkeyup=e=>{if(e.code==='Space'){space=false;selectTool(tool)}}
window.onblur=()=>{cancelDrag();space=false;selectTool(tool)}
function demo(){
 const a=write('log₂ 8 =',0,0,42,0,3.2)
 const frac=(x,n,d)=>[...write(n,x+10,103,30),{p:[[x,144],[x+44,143]],w:3,color:0},...write(d,x+10,154,30)]
 const b=[...frac(0,'3','4'),...write('+',70,122,40),...frac(130,'1','2'),...write('=',206,122,40)]
 const c=write('x² - 5x + 6 = 0',0,263,42,0,3.2)
 answer(a,'log2 8=',false);answer(b,'(3)/(4)+(1)/(2)=',false);sel=answer(c,'x^2-5x+6=0',false)
 showSteps();fit()
}
theme();resize();loadPictures();selectTool('pen')
if(first&&!recovered)demo()
if(recovered)modal('Не удалось открыть прежние доски',el('p','',readOnly?'Автосохранение отключено. Исходные данные сохранены. Экспортируйте новые записи вручную.':'Исходные данные оставлены без изменений. Новые записи сохраняются отдельно.'),btn('Понятно','check',()=>dlg.close(),'primary'))
new ResizeObserver(resize).observe(paper)
