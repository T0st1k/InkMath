const assert=require('node:assert/strict')
const {solve}=require('./src/math')
const {read,write}=require('./src/ink')
function eq(raw,expected){assert.equal(solve(raw).answer,expected,raw)}
for(const [f,a] of Object.entries({
'log2 8=':'3','log₂ 8=':'3','log_2(8)':'3','log10 100=':'2','5 - 8 =':'-3','8÷4':'2','0.1+0.2':'3/10','(1/2)+(3/4)':'5/4',
'2^3^2':'512','-2^2':'-4','6(2+3)':'30','sin(30°)':'1/2','cos(0)':'1','√144':'12','2x + 5 = 11':'x = 3','x²-5x+6=0':'x = 2, 3',
'x² + 2x + 1 = 0':'x = -1','x² + 1=0':'∅','x=x':'ℝ','x=x+2':'∅','x²=0':'x = 0','x^2=9':'x = -3, 3','2(x+3)=6':'x = 0'
}))eq(f,a)
for(let f of ['1/0','log1(3)','log2(-8)','x^3=0','<svg>','sqrt(-1)','alert(1)','x/0=1','tan(90°)','log2()',''])assert.throws(()=>solve(f),f)
let seed=647
const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
const sets={'25+17=':'42','100-17=':'83','3*4=':'12','log2 8=':'3','log₂ 8=':'3','log10 100=':'2','2²+3=':'7','x²-5x+6=0':'x = 2, 3','2x=12':'x = 6','3/4+1/2=':'5/4','sin(30°)=':'1/2','√9=':'3','2+2=':'4','7-6=':'1'}
let n=0,passed=0
for(const [f,a] of Object.entries(sets)){
 const ss=write(f,0,0,44)
 eq(read(ss),a)
 for(let i=0;i<16;i++){
   let sh=(rnd()-.5)*.16
   let noisy=ss.map(s=>({...s,p:s.p.map(([x,y])=>[x+y*sh+(rnd()-.5)*2,y+(rnd()-.5)*2])}))
   n++
   try{eq(read(noisy),a);passed++}catch{}
 }
}
const frac=(x,n,d)=>[...write(n,x+10,103,30),{p:[[x,144],[x+44,143]]},...write(d,x+10,154,30)]
const b=[...frac(0,'3','4'),...write('+',70,122,40),...frac(130,'1','2'),...write('=',206,122,40)]
eq(read(b),'5/4')
console.log('Fixed samples passed. Noisy synthetic strokes:',passed,'/',n)
assert(passed/n>.85)
const {ask}=require('./src/ai.cjs')
async function test(){
 const png='iVBORw0KGgo='
 let body
 const original=global.fetch
 try{
  global.fetch=async(url,obj)=>{
    body=JSON.parse(obj.body)
    assert.equal(url,'https://api.deepseek.com/chat/completions')
    assert.equal(obj.headers.Authorization,'Bearer demo-token')
    return {ok:true,json:async()=>({choices:[{message:{content:'Ответ'}}]})}
  }
  assert.equal(await ask({mode:'cloud',model:'unused',formula:'',png},'demo-token',new AbortController().signal),'Ответ')
  assert.equal(body.messages[1].content[1].image_url.url,'data:image/png;base64,'+png)
  assert.equal(body.model,'deepseek-flash')
  await ask({mode:'cloud',model:'unused',formula:'log2(8)',png:''},'demo-token',new AbortController().signal)
  assert.equal(body.messages[1].content,'log2(8)')
  await assert.rejects(ask({mode:'cloud',model:'unused',formula:'',png},'',new AbortController().signal))
  console.log('Mock cloud checks passed')
 }finally{global.fetch=original}
}
test().catch(err=>{console.error(err);process.exitCode=1})
