const assert=require('node:assert/strict')
const {write}=require('./src/ink')
const {row,normalize,prepare}=require('./src/lines')
const {solve}=require('./src/math')
const load=require('./src/recognizer/net.cjs')
async function check(){
 const predict=await load()
 let tests=['2+2=','2*3=','3*4=','3+3=','7-2=','12+34=','5+6=','8/2=','10/2=','2²=','x²-5x+6=0','3/4+1/2=','√9=','log₂ 8=','log2 8=','log₂ 16=','x+2=5','sin(30°)=','cos(0)=','2x+3=7']
 let prev=[]
 for(const [i,raw] of tests.entries()){
   const ss=write(raw,20,110*i,45)
   const a=row([...prev,...ss],ss.at(-1))
   assert.deepEqual(a,ss,raw)
   const {text}=await predict(prepare(a).paths)
   const actual=solve(normalize(text)).answer
   assert.equal(actual,solve(raw).answer,raw)
   prev=ss
 }
 const frac=(x,n,d)=>[...write(n,x+10,103,30),{p:[[x,144],[x+44,143]]},...write(d,x+10,154,30)]
 const ss=[...frac(0,'3','4'),...write('+',70,122,40),...frac(130,'1','2'),...write('=',206,122,40)]
 assert.equal(solve(normalize((await predict(prepare(row(ss,ss.at(-1))).paths)).text)).answer,'5/4')
 const fixtures=['2x>6','x<9','x≥9','x²-5x+6≤0','x²-7x+12>0','log₂ x>3','log₂(x-1)≤3','log₂(x+1)≥2','sin π/6','sin π/6=','sin(π/6)=','sin 5π/6=','cos π/4=','cos π/3=','sin π=','sin 30°','cos 0','x²-9≤0','x²-9≥0','sin 3π/2=','2x-9<19','log₂ x≤log₂ 9','x≤-2','-2<x<3','9x+1=19','g+g=']
 async function checkInk(ss,expected){
   const line=row(ss,ss.at(-1))
   assert.equal(line.length,ss.length,expected)
   const {text,score}=await predict(prepare(line).paths)
   const normalized=normalize(text)
   assert(require('./src/lines').complete(normalized)&&score>=.61,text)
   assert.equal(solve(normalized).answer,expected,text)
 }
 for(let raw of fixtures)await checkInk(write(raw,10,30,44),solve(raw==='g+g='?'9+9=':raw).answer)
 for(const name of ['sin','cos'])for(const end of ['','='])for(const num of ['π','5π']){
   const paths=[...write(name,0,120,41),...write(num,150,90,35),{p:[[142,136],[221,136]]},...write('6',166,145,35),...write(end,246,116,41)]
   await checkInk(paths,solve(name+'('+num+'/6)').answer)
 }
 const more=['sin x=1/2','2sin²x-3sin x+1=0','2cos² x-1=0','cos2x+cos x=0','sin(2x)=1']
 for(const raw of more)await checkInk(write(raw,0,20,45),solve(raw).answer)
 await checkInk([{p:[[0,43],[10,46],[19,70],[34,10],[163,10]]},...write('x+2',38,20,45),...write('=x',185,25,42)],'{2}')
 await checkInk([...write('4',0,40,44),...write('x',36,10,32),...write('-5*2',75,40,44),...write('x',237,10,32),...write('+4≤0',270,40,44)],'[0; 2]')
 // The final digits can sit below the base, leaving the raised sum
 // as the only connection between the two sides of the comparison.
 for(const drop of [0,30]){
   const line=[...write('0,4',0,100,60),...write('x²+2x+2',145,49,38),...write('≤16',370,100+drop,51)]
   assert.deepEqual(row(line,line.at(-1)),line)
   const {text,score}=await predict(prepare(line).paths)
   assert.equal(normalize(text).replace(',', '.'),'0.4^(x^2+2x+2)≤16')
   assert(score>=.61)
   assert.equal(solve(normalize(text)).answer,'ℝ')
 }
 console.log(21+fixtures.length+8+more.length+4,'synthetic OCR rows passed')
}
check().catch(e=>{console.error(e.message);process.exitCode=1})

// A small, high superscript must stay attached when selecting the whole line.
;(function highExponent(){
 const ss=write('x²-7x+12=0',0,0,50)
 const power=ss[2]
 power.p=power.p.map(([x,y])=>[x,y-32])
 assert.equal(row(ss,ss.at(-1)).length,ss.length)
 assert.deepEqual(solve('x^2-7x+12=0').answer,'x = 3, 4')
 assert(solve('x^2-7x+12=0').equation)
 assert(!solve('7+12=').equation)
})()
