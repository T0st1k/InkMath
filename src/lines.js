'use strict'
const InkLines=(()=>{
 const {box}=typeof module!=='undefined'?require('./ink.js'):Hand
 const horizontal=b=>b.w>3&&b.h<Math.max(2,b.w*.30)
 function bars(ss){
   const info=ss.map(s=>({...box([s]),s})),flat=info.filter(horizontal)
   const pairs=[]
   for(let i=0;i<flat.length;i++)for(let j=0;j<i;j++){
     let a=flat[i],b=flat[j],w=Math.max(a.w,b.w),gap=Math.abs(a.y-b.y)
     let common=Math.min(a.r,b.r)-Math.max(a.l,b.l)
     if(gap<.085*w||gap>1.17*w||common<.35*Math.min(a.w,b.w)||Math.min(a.w,b.w)<.32*w)continue
     const pair={x:(a.x+b.x)/2,y:(a.y+b.y)/2,w,gap,parts:[a.s,b.s]}
     if(info.some(v=>v.h>gap*.85&&Math.abs(v.x-pair.x)<w*.47&&v.b>pair.y-gap*.47&&v.t<pair.y+gap*.47))continue
     pairs.push(pair)
   }
   return pairs
 }
 // A high exponent may sit above the line's normal vertical bounds.
 // Require a nearby base on its left, with the exponent smaller than the base.
 function withPowers(all,input){
   const bases=input.map(s=>box([s])).filter(v=>v.h>4&&v.h>v.w*.58)
   if(!bases.length)return input
   const lineHeight=bases.map(a=>a.h).sort((a,b)=>a-b)[Math.floor(bases.length*.7)]
   const items=new Set(input)
   for(const s of all){
     if(items.has(s)||s.output||s.group)continue
     const v=box([s])
     if(bases.some(a=>{
       // A lowercase x can be much shorter than the full-height digits.
       const crossed=bases.some(b=>a!==b&&Math.abs(a.x-b.x)<a.h*.28&&Math.abs(a.y-b.y)<a.h*.25&&b.h>a.h*.65)
       const h=crossed?Math.max(a.h,Math.min(1.6*a.h,lineHeight)):a.h
       return v.h>.14*h&&v.h<.85*h&&v.w<h&&v.x>a.r-.12*h&&v.l<a.r+.62*h&&
              v.y<a.t+.15*h&&v.y>a.b-1.76*h&&v.b>a.b-1.8*h
     }))items.add(s)
   }
   return all.filter(s=>items.has(s))
 }
 // No equals sign is required for inequalities or a complete trigonometric value.
 // Anchor the line at a full-height nearby stroke, then expand horizontally.
 function openRow(list,last){
   const b=box([last])
   const near=list.filter(a=>a.h>4&&a.h>a.w*.4&&Math.abs(a.y-b.y)<Math.max(1.1*a.h,1.3*b.h,b.w,18)&&Math.abs(a.x-b.x)<Math.max(5*a.h,5*b.h,4*b.w,80))
   if(!near.length)return []
   const h=near.map(a=>a.h).sort((a,b)=>a-b)[Math.floor(near.length*.77)]
   const anchor=near.filter(a=>a.h>=.78*h&&a.h<1.6*h).sort((a,c)=>Math.abs(a.y-b.y)+.25*Math.abs(a.x-b.x)-Math.abs(c.y-b.y)-.25*Math.abs(c.x-b.x))[0]
   // A final stroke below a fraction bar belongs with its numerator.
   const bar=list.find(a=>horizontal(a)&&a.w>.62*h&&b.x>a.l&&b.x<a.r&&b.t>a.y&&b.t-a.y<h*.65&&list.some(u=>u.x>a.l&&u.x<a.r&&u.b<a.y&&a.y-u.b<h*.6))
   const mid=bar?bar.y:anchor.y
   const reach=bar?1.85*h:1.13*h
   const candidates=list.filter(a=>Math.abs(a.y-mid)<=1.18*h&&a.h<3*h)
   // A relation can sit far to the right of a decimal base. Its raised
   // exponent may be the only horizontal connection to the last digit.
   const around=list.filter(a=>Math.abs(a.y-mid)<2.6*h&&Math.abs(a.x-b.x)<42*h)
   if(!bar&&around.length<=320)candidates.push(...exponentClusters(around,{y:mid},h,true))
   let left=b.l,right=b.r,items=new Set([last])
   for(let j=0;j<80;j++){
     let n=items.size
     for(const a of candidates){
       if(a.r<left-reach||a.l>right+reach)continue
       for(const part of a.parts||[])items.add(part.s)
       items.add(a.s);left=Math.min(left,a.l);right=Math.max(right,a.r)
     }
     if(n===items.size)break
   }
   if(items.size<3||items.size>160)return []
   const all=list.map(a=>a.s)
   return withPowers(all,all.filter(s=>items.has(s)))
 }
 // A connected superscript can be wider than its base, and contain a
 // second level (e.g. the square in sin²x). Bridge the gap through the
 // high strokes only if the cluster is anchored to a digit on the line.
 function exponentClusters(list,eq,unit,sloped=false){
   const links=[]
   const raised=list.filter(a=>a.y<eq.y-unit*.36&&a.y>eq.y-2.25*unit&&a.h<unit*1.14).sort((a,b)=>a.l-b.l)
   for(const base of list){
     if(base.h<unit*.62||base.h>unit*1.65||Math.abs(base.y-eq.y)>unit*(sloped?.76:.47)||base.w>unit*1.5)continue
     let right=base.r,parts=[]
     for(const a of raised){
       if(a.l>right+.63*unit)break
       if(a.r<=base.r||a.l<base.r-.34*unit||a.b>base.y+.12*unit||a.y<base.t-1.42*unit)continue
       if(!parts.length&&(a.t<base.t-1.22*unit||a.b<base.t-.52*unit))continue
       if(a.r>base.r+(sloped?7:4.4)*unit)break
       parts.push(a);right=Math.max(right,a.r)
     }
     if(parts.length>=2&&right-base.r>.8*unit)links.push({...base,r:right,parts})
   }
   return links
 }
 function row(all,last){
   const src=all.filter(s=>!s.output&&!s.group)
   if(!src.includes(last))return []
   const end=box([last])
   const list=src.map(s=>({...box([s]),s}))
   const vicinity=list.filter(v=>Math.abs(v.y-end.y)<Math.max(3*end.h,3*end.w,100)&&Math.abs(v.x-end.x)<Math.max(end.h*8,end.w*8,220))
   const eq=bars(vicinity.slice(-200).map(a=>a.s)).sort((a,b)=>cost(a)-cost(b))[0]
   function cost(a){return a.parts.includes(last)?-1:Math.hypot((a.x-end.x)*.34,a.y-end.y)/a.w}
   if(!eq)return openRow(list,last)
   let unit=Math.max(eq.w*1.5,eq.gap*2)
   let near=list.filter(v=>v.x<eq.x-eq.w*.48&&v.r>eq.x-2.6*unit&&v.h>.42*unit&&v.h<4*unit&&Math.abs(v.y-eq.y)<v.h*.68)
     .sort((a,b)=>b.r-a.r)
   if(near.length)unit=Math.max(eq.w*.95,Math.min(unit*2.7,near[0].h))
   if(list.some(v=>horizontal(v)&&v.w>unit*1.35&&Math.abs(v.y-eq.y)<unit*.45&&Math.abs(v.x-eq.x)<4*unit))unit*=1.68
   let candidates=list.filter(a=>a.b>=eq.y-unit*1.12&&a.t<=eq.y+unit*1.12&&a.y>eq.y-unit*1.10&&a.y<eq.y+unit*.97&&a.h<unit*3.1)
   const around=list.filter(v=>Math.abs(v.y-eq.y)<2.4*unit&&Math.abs(v.x-eq.x)<42*unit)
   if(around.length<=320)candidates.push(...exponentClusters(around,eq,unit))
   let left=eq.x-eq.w*.5,right=eq.x+eq.w*.5,items=new Set(eq.parts)
   for(let n=0;n<60;n++){
     let prev=items.size
     for(const a of candidates){
       if((!a.parts&&items.has(a.s))||a.r<left-.93*unit||a.l>right+.93*unit)continue
       if(a.h<unit*.18&&Math.abs(a.y-eq.y)>unit*.80&&a.y>eq.y)continue
       for(const v of a.parts||[])items.add(v.s)
       items.add(a.s);left=Math.min(left,a.l);right=Math.max(right,a.r)
     }
     if(items.size===prev)break
   }
   if(!items.has(last)||items.size<3||items.size>160)return openRow(list,last)
   return withPowers(src,src.filter(s=>items.has(s)))
 }
 function normalize(text){
   let s=text.trim().replace(/\\(?:left|right)/g,'').replace(/\\(?:leqslant|leq|le)|<=|⩽/g,'≤').replace(/\\(?:geqslant|geq|ge)|>=|⩾/g,'≥')
    .replace(/\\(?:lt)\b/g,'<').replace(/\\(?:gt)\b/g,'>').replace(/\\degree/g,'°').replace(/\\(?:left|right|,|!|;|quad|:)/g,'').replace(/\\(?:times|cdot|ast)/g,'*').replace(/\\div/g,'/').replace(/\\pi/g,'pi')
    .replace(/\\(log|sqrt|sin|cos|tan|ln)/g,'$1').replace(/\^\{?\\circ\}?/g,'°')
    .replace(/\\(?:operatorname|mathrm|text)\{(sin|cos|log|ln|tg|lg|g)\}/g,'$1').replace(/\\(?:tg|lg)/g,m=>m.slice(1))
    .replace(/\^\{2\}/g,'^2').replace(/log\^2_\{(\d+)\}/g,'log^2_$1')
    .replace(/\\equiv$/,'=').replace(/\s+/g,'').replace(/log_\{(\d+)\}/g,'log$1 ').replace(/log_(\d)(?![.,/])/g,'log$1 ')
    .replace(/log_\{\\(?:d?frac|tfrac)\{(\d+)\}\{(\d+)\}\}/g,'log_($1/$2)')
    .replace(/log_\{(\d+[.,]\d+)\}/g,'log_($1)')
    .replace(/log_\{?\(?(\d+)\/(\d+)\)?\}?/g,'log_($1/$2)')
    .replace(/log\^2_?(\d+)\s*(?:\(x\)|x)/g,'log$1(x)^2')
    .replace(/log(10|[2-9])(\d+) *(?==|$)/g,'log$1 $2').replace(/(\d)[xX](?=\d)/g,'$1*')
   for(let n=0;n<12;n++){
    let before=s
    s=s.replace(/(sin|cos|tan|tg)(\^2)?\\(?:d?frac|tfrac)\{([^{}]*)\}\{([^{}]*)\}/g,'$1$2(($3)/($4))')
     .replace(/\\(?:d?frac|tfrac)\{([^{}]*)\}\{([^{}]*)\}/g,'(($1)/($2))').replace(/sqrt\{([^{}]*)\}/g,'sqrt($1)').replace(/\^\{(\d+)\}/g,'^$1').replace(/\^\{([^{}]+)\}/g,'^($1)')
    if(before===s)break
   }
   // The model often labels a loop with a low tail as g. Only correct in
   // mathematical number slots, keeping function names and TeX commands intact.
   s=s.replace(/log|tg|lg|\\[a-zA-Z]+|[gG]/g,(m,i,full)=>{
     if(m!=='g'&&m!=='G')return m
     const before=full.slice(0,i),after=full.slice(i+1)
     if(/[a-wyz]$/i.test(before)&&!/(?:sin|cos|tan|log|ln|tg|lg|sqrt|[gG])$/.test(before))return m
     if(/^[a-wyz]/i.test(after)&&!/^(?:[gG]|pi|log|sin|cos|tg|tan|ln)/.test(after))return m
     if(/^\(x\)/.test(after))return m
     return '9'
   })
   return s.replace(/log_\{(\d+)\}/g,'log$1 ').replace(/log_(\d)(?![\d.,])/g,'log$1 ').replace(/log(\d+) \(/g,'log$1(').replace(/(\d)\.(?==|$)/g,'$1')
 }
 function prepare(ss){
   // Correctly retain stroke order. All geometric tests are independent of zoom.
   // Version 0.1 saved auto-completed rows in reverse order.
   if(ss.length>2&&box([ss[0]]).x>box([ss.at(-1)]).x+box(ss).w*.35)ss=ss.slice().sort((a,b)=>box([a]).x-box([b]).x)
   let paths=ss.map(s=>s.p)
   let pairs=bars(ss)
   const b=box(ss)
   const eq=pairs.find(a=>a.x+a.w*.9>=b.r)
   if(eq){
     const parts=ss.filter(s=>{
      const v=box([s])
      return horizontal(v)&&Math.abs(v.y-eq.y)<eq.gap*.75&&Math.abs(v.x-eq.x)<eq.w*.8
     })
     if(parts.length>2){
       paths=ss.filter(s=>!parts.includes(s)).map(s=>s.p)
       for(let sign of [-1,1])paths.push([[-.5,sign],[.5,sign]].map(([x,y])=>[eq.x+x*eq.w,eq.y+y*eq.gap/2]))
     }
   }
   return {paths,terminal:!!eq}
 }
 // Reopen a completed equation when another digit is appended to its right side.
 function continuation(all,stroke){
   const last=box([stroke]),groups=new Map()
   for(const s of all)if(!s.output&&s.group&&(/x/i.test(s.raw)&&/[=<>≤≥].+/.test(s.raw)||/^(sin|cos|tg|tan)/i.test(s.raw)&&!s.raw.endsWith('='))){
     if(!groups.has(s.group))groups.set(s.group,[])
     groups.get(s.group).push(s)
   }
   for(const [id,ss] of [...groups].reverse()){
     const b=box(ss),eq=bars(ss).sort((a,b)=>b.x-a.x)[0]

     const base=ss.map(s=>box([s])).sort((a,b)=>b.r-a.r)[0]
     const h=Math.max(base.h,eq?.w||0,eq?eq.gap*2:0,Math.min(b.h,base.w*2))
     if(last.l>b.r-h*.38&&last.l<b.r+h*.86&&last.r>b.r-h*.15&&Math.abs(last.y-(eq?.y??base.y))<h*.7&&last.h<h*1.9)return id
   }
 }
 function complete(raw){
   if(/[<>≤≥]/.test(raw))return !/[<>≤≥]$/.test(raw.replace(/=$/,''))
   if(raw.endsWith('='))return !raw.includes('x')||raw.indexOf('=')!==raw.length-1
   if(raw.includes('='))return raw.includes('x')
   return /^(sin|cos|tan|tg)/.test(raw)&&/(?:pi|π|°|\)|\d)$/.test(raw)&&!raw.includes('x')
 }
 return {complete,row,normalize,prepare,bars,withPowers,continuation}
})()
if(typeof module!=='undefined')module.exports=InkLines
