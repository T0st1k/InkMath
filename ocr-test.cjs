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
 console.log('21 synthetic rows: passed')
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
