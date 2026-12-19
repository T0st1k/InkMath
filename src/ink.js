'use strict';
const Hand=(()=>{
// Centerline paths, in units of 1/14 of a written digit. | starts another stroke.
const shapes={
'k':'4,0 1,14|10,5 2,10 8,14','ℤ':'1,0 12,0 0,14 11,14|3,0 14,0 2,14',

'<':'10,1 0,7 10,13','>':'0,1 10,7 0,13',
'≤':'10,0 0,5 10,10|0,14 10,14','≥':'0,0 10,5 0,10|0,14 10,14',
'[':'5,0 1,0 1,15 5,15',']':'0,0 4,0 4,15 0,15',
';':'2,6 2,7|2,13 0,17','∪':'0,4 0,10 1,13 5,14 8,13 10,10 10,4',
'∞':'6,8 3,5 1,5 0,7 0,10 2,12 4,11 9,6 11,5 13,6 14,9 13,11 11,12 9,11 6,8',
'∈':'9,2 5,2 1,5 1,10 4,13 9,13|1,8 8,8','≈':'0,6 3,4 7,6 10,4|0,10 3,8 7,10 10,8',
'{':'5,0 2,1 2,6 0,8 2,9 2,14 5,16','}':'0,0 3,1 3,6 5,8 3,9 3,14 0,16',
'0':'6,0 3,1 1,4 0,9 1,13 4,14 7,12 9,7 9,3 8,1 6,0',
'1':'1,5 4,3 7,0 6,6 5,14',
'2':'0,4 2,1 5,0 8,1 9,4 7,7 3,11 0,14 5,13 10,13',
'3':'0,2 4,0 8,0 9,2 8,4 4,7 7,7 9,9 8,12 5,14 1,14 0,13',
'4':'6,0 3,4 0,9 5,9 10,9|8,4 7,14',
'5':'9,0 2,1 1,7 4,6 7,6 9,9 8,12 5,14 1,14 0,13',
'6':'8,0 5,1 2,5 0,10 1,13 4,14 7,13 9,10 8,7 5,6 2,8 0,10',
'7':'0,1 9,0 6,5 2,14|2,7 8,7',
'8':'6,0 3,0 1,2 2,5 6,8 8,11 7,13 4,14 1,14 0,11 2,8 7,5 9,2 8,0 6,0',
'9':'9,3 7,0 4,0 1,2 0,6 2,8 5,8 8,5 9,1 8,7 6,12 3,14',
'+':'0,7 10,7|6,2 5,12','-':'0,7 10,7','=':'0,5 11,5|0,9 11,9','x':'1,5 8,14|9,5 0,14','*':'0,4 8,12|8,4 0,12',
'/':'0,15 9,-1','(':'6,0 3,3 1,8 1,12 3,16',')':'2,0 5,4 5,9 3,13 0,16',
'.':'1,13 1,14',',':'2,13 0,17','^':'0,5 4,0 8,5',
'l':'4,0 1,10 1,14 4,13','o':'6,5 3,5 1,8 0,12 2,14 5,14 8,11 8,7 6,5',
'g':'9,7 7,5 4,5 1,8 0,12 2,14 5,13 9,6 7,16 5,20 2,21 0,19',
's':'8,6 5,5 2,6 1,8 6,11 6,13 3,14 0,13','i':'3,5 1,14|4,1 4,1.5','n':'1,5 0,14 3,8 6,5 8,6 7,14',
'c':'8,6 6,5 3,6 1,9 1,13 3,14 7,13','t':'5,1 2,11 2,14 6,13|0,6 9,6',
'a':'8,8 7,5 3,6 1,9 0,13 3,14 8,6 7,13 9,14','√':'0,8 2,7 5,14 10,0 18,0',
'π':'0,5 11,5|4,5 2,14|9,5 8,14','°':'3,0 0,1 0,3 2,4 4,3 4,1 3,0',
'e':'1,10 6,9 8,6 5,5 2,7 0,11 2,14 7,13','∅':'6,0 2,2 0,10 3,14 8,12 10,4 6,0|0,15 11,-1',
'ℝ':'1,14 1,0 8,0 10,3 8,7 2,7 10,14|3,1 3,14'
}
const parse=s=>s.split('|').map(p=>p.split(' ').map(x=>x.split(',').map(Number)))
const paths=Object.fromEntries(Object.entries(shapes).map(([k,s])=>[k,parse(s)]))
function box(ss){
 let l=Infinity,r=-Infinity,t=l,b=r
 for(const s of ss)for(const [x,y] of s.p||s){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
 return {l,r,t,b,w:r-l,h:b-t,x:(l+r)/2,y:(t+b)/2}
}
function write(text,x,y,h,color=0,w=3,compact=false){
 let ss=[],s=h/14,k=0
 for(let char of text){
   const sub=/[₀-₉]/.test(char),sup=char==='²'||char==='³'
   let a=paths[sub?char.charCodeAt(0)-8320:sup?char==='²'?2:3:char]
   if(!a){x+=s*5;continue}
   let z=s*(sub||sup?.64:1),d=y+(sub?h*.72:sup?-h*.37:0)+Math.sin(++k*2.9)*.35*s
   for(let p of a)ss.push({smooth:true,p:p.map(([u,v])=>[x+z*(u+(.05*Math.sin(k*7))*v),d+v*z]),w:w*(sub||sup?.85:1),color})
   x+=(compact&&char==='√'?11:box(a).r+3.6)*z
 }
 return ss
}
function sample(ss){
 const b=box(ss),points=[]
 for(const s of ss){
   let a=s.p||s,lines=[],len=0
   for(let i=1;i<a.length;i++){const [x,y]=a[i-1],[u,v]=a[i],d=Math.hypot(u-x,v-y);if(d)lines.push([len,d,x,y,u-x,v-y]);len+=d}
   if(!len)continue
   let j=0
   for(let i=0;i<24;i++){
     let t=len*i/23
     while(j<lines.length-1&&t>lines[j][0]+lines[j][1])j++
     let [r,d,x,y,dx,dy]=lines[j]
     points.push([(x+dx*(t-r)/d-b.l)/(b.w||1),(y+dy*(t-r)/d-b.t)/(b.h||1)])
   }
 }
 return {points,ratio:Math.atan2(b.h,b.w)}
}
function dist(a,b){
 let sum=0
 for(const [x,y] of a){
   let best=2
   for(const [u,v] of b)best=Math.min(best,(u-x)**2+(v-y)**2)
   sum+=best
 }
 return sum/a.length
}
let bank=[]
function add(ch,p){bank.push({ch,...sample(p)})}
for(let c of '0123456789+xtinacsg√π()^')add(c,paths[c])
for(let [ch,s] of [
 ['1','0,4 4,0 4,14'],['1','0,5 4,0 4,14 0,14 8,14'],['1','0,4 3,0 3,14|0,14 7,14'],
 ['2','0,3 3,0 7,0 9,2 9,4 2,12 0,13 1,10 7,13 10,13'],
 ['3','0,1 8,0 4,6 8,7 9,11 5,14 1,13'],
 ['4','8,14 8,0 0,9 10,9'],['4','1,0 0,8 9,8|8,1 8,14'],
 ['5','2,0 1,7 6,6 9,8 9,12 6,14 1,13|2,0 9,0'],
 ['7','0,0 9,0 3,14'],['7','0,0 9,0 3,14|1,7 9,7'],
 ['8','5,7 1,4 1,2 5,0 8,2 8,5 5,7|5,7 1,9 1,12 5,14 9,12 9,9 5,7'],
 ['9','9,1 8,12 5,14|9,3 6,0 2,1 0,5 3,8 7,7 9,3'],
 ['√','0,6 3,14 9,0'],['x','1,0 9,10|0,10 9,0'],
 ['g','8,1 3,0 0,4 1,8 5,8 8,2 8,13 4,16 0,14']
])add(ch,parse(s))
function classify(ss,H){
 let b=box(ss)
 if(Math.max(b.h,b.w)<H*.19)return '.'
 if(b.h<b.w*.26)return '-'
 if(b.w<b.h*.23)return '1'
 if(ss.length===2){
   let a=ss.map(s=>box([s]))
   if(a.every(v=>v.h<v.w*.32))return '='
   if(a.some(v=>v.h<v.w*.28)&&a.some(v=>v.w<v.h*.4))return '+'
 }
 if(ss.length===1&&b.w<b.h*1.25){
   let p=ss[0].p||ss[0],u=p[0],v=p.at(-1)
   if(p.every(([x,y])=>Math.abs((x-u[0])*(v[1]-u[1])-(y-u[1])*(v[0]-u[0]))<b.h*b.w*.2)&&Math.abs(u[1]-v[1])>b.h*.9&&Math.abs(u[0]-v[0])>b.w*.89&&u[0]!==v[0]&&(u[0]-v[0])*(u[1]-v[1])<0&&b.w>b.h*.31)return '/'
 }
 let {points,ratio}=sample(ss)
 if(!points.length)return '.'
 let best=Infinity,ch='?'
 for(const z of bank){
   const score=dist(points,z.points)+dist(z.points,points)+.06*(ratio-z.ratio)**2
   if(score<best){ch=z.ch;best=score}
 }
 return ch
}
function read(ss,depth=0){
 if(!ss.length||depth>5||ss.length>160)return ''
 let arr=ss.map(s=>({...box([s]),s})).sort((a,b)=>a.l-b.l)
 let heights=arr.filter(a=>a.h>4&&a.h>a.w*.4).map(a=>a.h).sort((a,b)=>a-b)
 const H=heights[Math.floor(heights.length*.7)]||box(ss).h||20
 let tokens=[]
 // Remove real fraction bars before merging crossing strokes into a single symbol.
 for(let bar of arr.filter(v=>v.h<v.w*.22).sort((a,b)=>b.w-a.w)){
   if(!arr.includes(bar))continue
   let area=arr.filter(v=>v!==bar&&v.x>bar.l&&v.x<bar.r&&v.w<bar.w*1.18&&Math.abs(v.y-bar.y)<H*1.7)
   let top=area.filter(v=>v.b<bar.y),bottom=area.filter(v=>v.t>bar.y)
   if(!top.length||!bottom.length||area.some(v=>v.b>=bar.y&&v.t<=bar.y))continue
   let f='('+read(top.map(v=>v.s),depth+1)+')/('+read(bottom.map(v=>v.s),depth+1)+')'
   tokens.push({...bar,ch:f});arr=arr.filter(v=>v!==bar&&!area.includes(v))
 }
 let groups=[]
 for(let a of arr){
   let g=groups.at(-1)
   if(g&&Math.min(a.r,g.r)-a.l>Math.min(a.w,g.w)*.32&&a.t<g.b+H*.61&&a.b>g.t-H*.61&&!(g.w>H&&g.h>H*.8&&g.b>a.b-H*.2&&a.t>g.t+H*.03)){
     g.ss.push(a.s);Object.assign(g,box(g.ss))
   }else groups.push({...a,ss:[a.s]})
 }
 for(const g of groups)tokens.push({...g,ch:classify(g.ss,H)})
 tokens.sort((a,b)=>a.l-b.l)
 let res='',exp=false
 for(let j=0;j<tokens.length;j++){
   let a=tokens[j],c=a.ch,next=tokens[j+1],prev=tokens[j-1]
   if((['1','(','/','l'].includes(c)||a.w<a.h*.46&&tokens[j+2]?.ch==='g')&&next?.ch==='0'&&(tokens[j+2]?.ch==='g'||tokens[j+2]?.ch==='9'&&next.h<a.h*.84)){res+='log';j+=2;continue}
   if(c==='c'&&next?.ch==='0'){res+='cos';j+=2;continue}
   if((c==='s'||c==='5')&&next&&['i','1'].includes(next.ch)&&tokens[j+2]){res+='sin';j+=tokens[j+3]?.ch==='n'?3:2;continue}
   if(c==='x'&&res&&!/[=+\-*/(]$/.test(res)&&next&&/^[\d(]/.test(next.ch)&&next.y>a.t+a.h*.2)c='*'
   if(prev&&c==='0'&&a.h<prev.h*.49&&a.y<prev.y)c='°'
   if(prev&&/^[0-9]$/.test(c)&&(a.h<prev.h*.86||prev.ch==='x')&&a.y<prev.t+prev.h*.15&&/[\dx)]$/.test(res)){res+='^';exp=true}
   else if(exp)exp=false
   if(res.match(/log\d+$/)&&/\d/.test(c)&&(a.h>prev.h*1.25||a.l-prev.r>.41*H||!res.endsWith('log1')))res+=' '
   res+=c
 }
 return res.replace(/√/g,'sqrt')
}
return {read,write,box}
})();
if(typeof module!=='undefined')module.exports=Hand
