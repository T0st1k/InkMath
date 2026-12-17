import {copyFileSync as copy,mkdirSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync as run} from 'node:child_process'
const dest='src/recognizer/'
mkdirSync('src/assets/fonts',{recursive:true})
mkdirSync('.cache',{recursive:true})
await import('./icons.cjs')
for(const lang of ['latin','cyrillic']){
 for(const [pkg,name] of [['@fontsource-variable/inter','inter-'+lang+'-wght-normal.woff2'],['@fontsource/caveat','caveat-'+lang+'-500-normal.woff2']])
  copy('node_modules/'+pkg+'/files/'+name,'src/assets/'+name)
}
for(const f of ['katex.min.css','katex.min.js',...readdirSync('node_modules/katex/dist/fonts').filter(x=>x.endsWith('.woff2')).map(x=>'fonts/'+x)])
 copy('node_modules/katex/dist/'+f,'src/assets/'+f)
for(const f of ['ort-wasm-simd-threaded.wasm','ort.wasm.bundle.min.mjs'])
 copy('node_modules/onnxruntime-web/dist/'+f,dest+f)
const zip='.cache/r3.zip'
if(!existsSync(zip))run('curl',['-fLsS','--proto','=https','--retry','2','-o',zip,'https://github.com/aburousan/ink2latex/releases/download/v1.0/r3-onnx.zip'])
if(createHash('sha256').update(readFileSync(zip)).digest('hex')!=='341e1d6c4681cd1a156a0ce32eaa3f136374a551bc1bc548b61329859e57bfa6')throw Error('R3 archive checksum mismatch')
if(process.platform==='win32')run('powershell.exe',['-NoProfile','-NonInteractive','-Command','Expand-Archive -LiteralPath .cache/r3.zip -DestinationPath .cache -Force'])
else run('unzip',['-oq',zip,'-d','.cache'])
for(const f of ['encoder.onnx','decoder.onnx','vocab.json'])copy('.cache/r3-onnx/'+f,dest+f)
