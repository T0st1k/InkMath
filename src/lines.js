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
 function row(all,last){
   const src=all.filter(s=>!s.output&&!s.group)
   if(!src.includes(last))return []
   const end=box([last])
   const list=src.map(s=>({...box([s]),s}))
   const vicinity=list.filter(v=>Math.abs(v.y-end.y)<Math.max(3*end.h,3*end.w,100)&&Math.abs(v.x-end.x)<Math.max(end.h*8,end.w*8,220))
   const eq=bars(vicinity.slice(-200).map(a=>a.s)).sort((a,b)=>cost(a)-cost(b))[0]
   function cost(a){return a.parts.includes(last)?-1:Math.hypot((a.x-end.x)*.34,a.y-end.y)/a.w}
   if(!eq)return []
   let unit=Math.max(eq.w*1.5,eq.gap*2)
   let near=list.filter(v=>v.x<eq.x-eq.w*.48&&v.r>eq.x-2.6*unit&&v.h>.42*unit&&v.h<4*unit&&Math.abs(v.y-eq.y)<v.h*.68)
     .sort((a,b)=>b.r-a.r)
   if(near.length)unit=Math.max(eq.w*.95,Math.min(unit*2.7,near[0].h))
   let candidates=list.filter(a=>a.b>=eq.y-unit*1.12&&a.t<=eq.y+unit*1.12&&a.y>eq.y-unit*1.10&&a.y<eq.y+unit*.97&&a.h<unit*3.1)
   let left=eq.x-eq.w*.5,right=eq.x+eq.w*.5,items=new Set(eq.parts)
   for(let n=0;n<60;n++){
     let prev=items.size
     for(const a of candidates){
       if(items.has(a.s)||a.r<left-.93*unit||a.l>right+.93*unit)continue
       if(a.h<unit*.18&&Math.abs(a.y-eq.y)>unit*.80&&a.y>eq.y)continue
       items.add(a.s);left=Math.min(left,a.l);right=Math.max(right,a.r)
     }
     if(items.size===prev)break
   }
   if(!items.has(last)||items.size<3||items.size>160)return []
   return withPowers(src,src.filter(s=>items.has(s)))
 }
 function normalize(text){
   let s=text.trim().replace(/\\(?:left|right|,|!|;|quad|:)/g,'').replace(/\\(?:times|cdot|ast)/g,'*').replace(/\\div/g,'/').replace(/\\pi/g,'pi')
    .replace(/\\(log|sqrt|sin|cos|tan|ln)/g,'$1').replace(/\^\{?\\circ\}?/g,'°')
    .replace(/\\equiv$/,'=').replace(/\s+/g,'').replace(/log_\{(\d+)\}/g,'log$1 ').replace(/log_(\d)/g,'log$1 ')
    .replace(/log(10|[2-9])(\d+) *(?==|$)/g,'log$1 $2').replace(/(\d)[xX](?=\d)/g,'$1*')
   for(let n=0;n<12;n++){
    let before=s
    s=s.replace(/\\(?:d?frac|tfrac)\{([^{}]*)\}\{([^{}]*)\}/g,'($1)/($2)').replace(/sqrt\{([^{}]*)\}/g,'sqrt($1)').replace(/\^\{(\d+)\}/g,'^$1').replace(/\^\{([^{}]+)\}/g,'^($1)')
    if(before===s)break
   }
   return s.replace(/log(\d+) \(/g,'log$1(').replace(/(\d)\.(?==|$)/g,'$1')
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
   for(const s of all)if(!s.output&&s.group&&/x/i.test(s.raw)&&/=.+/.test(s.raw)){
     if(!groups.has(s.group))groups.set(s.group,[])
     groups.get(s.group).push(s)
   }
   for(const [id,ss] of [...groups].reverse()){
     const b=box(ss),eq=bars(ss).sort((a,b)=>b.x-a.x)[0]
     if(!eq)continue
     const base=ss.map(s=>box([s])).sort((a,b)=>b.r-a.r)[0]
     const h=Math.max(base.h,eq.w,eq.gap*2)
     if(last.l>b.r-h*.38&&last.l<b.r+h*.86&&last.r>b.r-h*.15&&Math.abs(last.y-eq.y)<h*.7&&last.h<h*1.9)return id
   }
 }
 return {row,normalize,prepare,bars,withPowers,continuation}
})()
if(typeof module!=='undefined')module.exports=InkLines
