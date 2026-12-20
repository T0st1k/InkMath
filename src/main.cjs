const {app,BrowserWindow,ipcMain,safeStorage,dialog,session}=require('electron')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const api=require('./ai.cjs')
const index=path.join(__dirname,'index.html')
let win,request
app.setName('InkMath')
app.setPath('userData',process.argv.includes('--inkmath-isolated')?fs.mkdtempSync(path.join(app.getPath('temp'),'inkmath-check-')):path.join(app.getPath('appData'),'InkMath'))
const keyfile=path.join(app.getPath('userData'),'deepseek.bin')
function bind(name,fn){ipcMain.handle(name,async(e,arg)=>{
 if(!win||e.sender!==win.webContents||e.senderFrame.url!==pathToFileURL(index).href)throw Error('Недоступно')
 try{return {data:await fn(arg)}}catch(err){return {error:err.name==='TimeoutError'?'Время ожидания истекло':err.message}}
})}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>{win?.restore();win?.focus()})
 app.whenReady().then(()=>{
 session.defaultSession.setPermissionRequestHandler((wc,p,cb)=>cb(false))
 session.defaultSession.setPermissionCheckHandler(()=>false)
 win=new BrowserWindow({icon:path.join(__dirname,'icon.png'),width:1400,height:910,minWidth:860,minHeight:620,backgroundColor:'#141618',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false}})
 win.removeMenu()
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 const ocr=require('./ocr.cjs')
 bind('recognize',ocr.run)
 app.on('before-quit',ocr.close)
 bind('models',api.models)
 bind('hasKey',()=>fs.existsSync(keyfile))
 bind('key',s=>{
   if(s===null){if(fs.existsSync(keyfile))fs.unlinkSync(keyfile);return false}
   if(!safeStorage.isEncryptionAvailable())throw Error('Хранилище ключей недоступно')
   if(typeof s!=='string'||!/^[!-~]{8,500}$/.test(s))throw Error('Проверьте ключ')
   const temp=keyfile+'.tmp'
   try{
     fs.writeFileSync(temp,safeStorage.encryptString(s),{mode:0o600})
     fs.renameSync(temp,keyfile)
   }finally{if(fs.existsSync(temp))fs.unlinkSync(temp)}
   return true
 })
 bind('ask',async q=>{
   if(request)throw Error('Дождитесь окончания предыдущего запроса')
   request=new AbortController()
   try{
    let key=q.mode==='cloud'&&fs.existsSync(keyfile)?safeStorage.decryptString(fs.readFileSync(keyfile)):''
    return await api.ask(q,key,AbortSignal.any([request.signal,AbortSignal.timeout(150000)]))
   }finally{request=null}
 })
 bind('stop',()=>request?.abort())
 bind('save',async({kind,data})=>{
   if(!['pdf','png'].includes(kind)||typeof data!=='string'||data.length>120000000)throw Error('Ошибка экспорта')
   const {filePath,canceled}=await dialog.showSaveDialog(win,{defaultPath:'InkMath.'+kind,filters:[{name:kind.toUpperCase(),extensions:[kind]}]})
   if(canceled)return false
   if(path.extname(filePath).toLowerCase()!=='.'+kind)throw Error('Проверьте расширение файла')
   const bytes=Buffer.from(data,'base64')
   if(kind==='pdf'?!bytes.subarray(0,5).equals(Buffer.from('%PDF-')):bytes.readUInt32BE()!==0x89504e47)throw Error('Повреждён файл')
   await fs.promises.writeFile(filePath,bytes);return true
 })
 win.loadFile(index)
 win.on('closed',()=>{request?.abort();win=null;app.quit()})
 })
}
