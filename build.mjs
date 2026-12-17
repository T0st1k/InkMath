import {downloadArtifact} from '@electron/get'
import {createPackage} from '@electron/asar'
import {execFileSync} from 'node:child_process'
import {mkdirSync,renameSync,copyFileSync,readdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const target=resolve('dist/InkMath')
if(existsSync(target))throw Error('Move the existing dist/InkMath directory first')
const input=await downloadArtifact({version:'45.8.1',artifactName:'electron',platform:'win32',arch:'x64'})
mkdirSync(target,{recursive:true})
if(process.platform==='win32'){
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','Expand-Archive -LiteralPath $env:INK_ZIP -DestinationPath $env:INK_DIR'],{env:{...process.env,INK_ZIP:input,INK_DIR:target}})
}else execFileSync('unzip',['-q',input,'-d',target])
renameSync(join(target,'electron.exe'),join(target,'InkMath.exe'))
renameSync(join(target,'resources/default_app.asar'),resolve('dist/default_app.asar'))
await createPackage(resolve('src'),join(target,'resources/app.asar'))
copyFileSync('README.txt',join(target,'README.txt'))
mkdirSync(join(target,'licenses'))
for(const f of readdirSync('src/assets').filter(f=>f.endsWith('-license.txt')))copyFileSync(join('src/assets',f),join(target,'licenses',f))
console.log('Ready:',target)
for(const f of readdirSync('src/recognizer').filter(f=>/\.(txt|md)$/.test(f)||f==='LICENSE-MIT'))copyFileSync(join('src/recognizer',f),join(target,'licenses',f))
