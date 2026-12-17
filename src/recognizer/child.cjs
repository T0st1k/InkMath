const start=require('./net.cjs')
const ready=start()
let queue=Promise.resolve()
process.parentPort.on('message',({data:{id,paths}})=>{
 queue=queue.then(async()=>{
   try{
    let predict=await ready
    let result=await predict(paths)
    process.parentPort.postMessage({id,result})
   }catch(e){process.parentPort.postMessage({id,error:String(e.message).slice(0,200)})}
 })
})
