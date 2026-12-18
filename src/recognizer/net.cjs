const fs=require('node:fs'),path=require('node:path')
const vocab=require('./vocab.json').tokens
async function start(){
 const ort=await import('./ort.wasm.bundle.min.mjs'),{features}=await import('./features.mjs')
 ort.env.wasm.numThreads=1
 const bytes=file=>new Uint8Array(fs.readFileSync(path.join(__dirname,file)))
 ort.env.wasm.wasmBinary=bytes('ort-wasm-simd-threaded.wasm')
 const load=file=>ort.InferenceSession.create(bytes(file),{executionProviders:['wasm']})
 const enc=await load('encoder.onnx'),dec=await load('decoder.onnx')
 return async (paths,beam=3)=>{
  const rows=features(paths),n=rows.length
  if(!n)return {text:"",score:0}
  const points=new ort.Tensor('float32',Float32Array.from(rows.flat()),[1,n,8])
  const point_mask=new ort.Tensor('bool',new Uint8Array(n).fill(1),[1,n])
  const mem=await enc.run({points,point_mask})
  let active=[{ids:[1n],text:'',logp:0}],best=null
  try{
   for(let j=0;j<90&&active.length;j++){
    const choices=[]
    for(const {ids,text,logp} of active){
     const prev=new ort.Tensor('int64',BigInt64Array.from(ids),[1,ids.length])
     const {logits}=await dec.run({previous_tokens:prev,...mem})
     let data=logits.data,top=[]
     for(let i=2;i<data.length;i++){
      if(top.length===beam&&data[i]<=data[top.at(-1)])continue
      top.push(i);top.sort((a,b)=>data[b]-data[a]);if(top.length>beam)top.pop()
     }
     let sum=0
     for(let i=2;i<data.length;i++)sum+=Math.exp(data[i]-data[top[0]])
     for(const k of top){
      if(data[k]<data[top[0]]-3.4)break
      const value=logp+data[k]-data[top[0]]-Math.log(sum)
      if(k===2){
       if(!best||value>best.logp)best={text,logp:value,score:Math.exp(value/ids.length)}
      }else{
       const sep=/\\[a-zA-Z]+$/.test(text)&&/^[a-zA-Z]/.test(vocab[k])?' ':''
       choices.push({ids:[...ids,BigInt(k)],text:text+sep+vocab[k],logp:value})
      }
     }
     prev.dispose();logits.dispose()
    }
    active=choices.sort((a,b)=>b.logp-a.logp).slice(0,beam).filter(c=>!best||c.logp>best.logp)
   }
   return best||{text:'',score:0}
  }finally{points.dispose();point_mask.dispose();Object.values(mem).forEach(t=>t.dispose())}
 }
}
module.exports=start
