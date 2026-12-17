const {utilityProcess}=require('electron')
const path=require('node:path')
let worker,id=0
let pending=new Map()
function close(){
 if(worker)worker.kill()
 worker=null
 for(const op of pending.values()){clearTimeout(op.timer);op.reject(Error('Распознавание прервано'))}
 pending.clear()
}
function run(paths){
 if(!Array.isArray(paths)||!paths.length||paths.length>160||!paths.every(p=>Array.isArray(p)&&p.length&&p.length<=8000&&p.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))||paths.reduce((sum,p)=>sum+p.length,0)>30000)throw Error('Выделите одну строку')
 if(!worker){
   const w=worker=utilityProcess.fork(path.join(__dirname,'recognizer/child.cjs'),[],{serviceName:'InkMath • Распознавание'})
   w.on('exit',()=>{if(worker===w){worker=null;close()}})
   w.on('message',({id,result,error})=>{
    const op=pending.get(id);if(!op)return
    clearTimeout(op.timer);pending.delete(id)
    if(error)op.reject(Error(error));else op.resolve(result)
   })
 }
 if(pending.size>3)throw Error('Дождитесь распознавания')
 const serial=++id
 return new Promise((resolve,reject)=>{
  pending.set(serial,{resolve,reject,timer:setTimeout(close,18000)})
  worker.postMessage({id:serial,paths})
 })
}
module.exports={run,close}
