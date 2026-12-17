const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desktop',Object.fromEntries(['recognize','models','key','hasKey','ask','stop','save'].map(name=>[name,async(arg)=>{
 const out=await ipcRenderer.invoke(name,arg)
 if(out.error)throw Error(out.error)
 return out.data
}])))
