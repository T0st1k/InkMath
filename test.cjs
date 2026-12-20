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
    return Response.json({choices:[{message:{content:'Ответ'}}]})
  }
  assert.equal(await ask({mode:'cloud',model:'unused',formula:'',png},'demo-token',new AbortController().signal),'Ответ')
  assert.equal(body.messages[1].content[1].image_url.url,'data:image/png;base64,'+png)
  assert.equal(body.model,'deepseek-flash')
  await ask({mode:'cloud',model:'unused',formula:'log2(8)',png:''},'demo-token',new AbortController().signal)
  assert.equal(body.messages[1].content,'log2(8)')
  await assert.rejects(ask({mode:'cloud',model:'unused',formula:'',png},'',new AbortController().signal))
  global.fetch=async()=>new Response(' '.repeat(2*1024*1024+1))
  await assert.rejects(ask({mode:'cloud',model:'unused',formula:'1+2',png:''},'demo-token',new AbortController().signal),/слишком большой/)
  global.fetch=async()=>Response.json({models:[{name:'remote',size:3e9,remote_host:'cloud'}]})
  await assert.rejects(ask({mode:'local',model:'remote',formula:'1+2',png:''},'',new AbortController().signal),/локальную модель/)
  console.log('Mock cloud checks passed')
 }finally{global.fetch=original}
}
test().catch(err=>{console.error(err);process.exitCode=1})

const {normalize,complete}=require('./src/lines')
const examples={
 'sin π/6':'1/2','sin пи/6':'1/2','cos π/3=':'1/2','cos π/4':'√2/2','sin π/3':'√3/2',
 'sin 7π/6':'-1/2','cos(-π/6)':'√3/2','sin²π/4 + cos²π/4':'1','cos 270°':'0',
 'sin(π)/6':'0','sin 3π/2':'-1','sin(-5π/6)':'-1/2','tan(π/3)':'√3',
 'log_{2}(8)':'3','log_2(x-1)≤3':'(1; 9]','log₂ x > 3':'(8; +∞)',
 'log_(1/2)(x-1)>2':'(1; 5/4)','log_{1/2}(x)<=-2':'[4; +∞)',
 'log0,5(x)<2':'(1/4; +∞)','2<log2 x<=3':'(4; 8]','ln(x)≤0':'(0; 1]',
 'log2(x-2)≤log2(x+2)':'(2; +∞)','log2(x)+log2(x-2)≤3':'(2; 4]',
 'log2(x)-log2(x-2)≤3':'[16/7; +∞)','log2(x²-1)>0':'(-∞; -√2) ∪ (√2; +∞)',
 'log2(2-x)>log2(x+1)':'(-1; 1/2)','log2(-x²-2)<1':'∅',
 'x²-7x+12>0':'(-∞; 3) ∪ (4; +∞)','x²-9≥0':'(-∞; -3] ∪ [3; +∞)',
 '(x-1)²<=0':'{1}','(x-1)²>0':'(-∞; 1) ∪ (1; +∞)','-2x+6<0':'(3; +∞)',
 'x²+1>0':'ℝ','x²+1<0':'∅','x²-2≤0':'[-√2; √2]','-1<x<=2':'(-1; 2]',
 '(x+1)/(x-1)≤0':'[-1; 1)','(x-1)/(x-1)>=1':'(-∞; 1) ∪ (1; +∞)',
 '1/x<0':'(-∞; 0)','x>1= ' :'(1; +∞)','x²-7x+12=0':'x = 3, 4'
}
for(let [f,a] of Object.entries(examples))eq(f,a)
for(let f of ['x>','x<>3','log1(x)<1','log0(x)>2','log2(x)+log3(x)>0','x^3>0','log2(x)>x','x/0<1','log2(x)-log3(x)>1'])assert.throws(()=>solve(f),f)
for(let [raw,a] of [
 ['\\sin\\frac{\\pi}{6}','1/2'],['\\cos\\left(\\frac{\\pi}{3}\\right)','1/2'],
 ['\\log_{\\frac{1}{2}}(x)\\geq2','(0; 1/4]'],['\\log_{2}g=','3.1699250014'],
 ['g+g=','18'],['1g+2=','21'],['\\sqrt{g}=','3'],['x^{2}-g\\leq 0','[-3; 3]'],
 ['\\log_{g}81=','2'],['g x=18','x = 2'],['sin30\\degree','1/2']
])eq(normalize(raw),a)
assert.equal(normalize('g(x)'),'g(x)')
assert.equal(normalize('tg(0)'),'tg(0)')
assert.equal(normalize('lg(100)'),'lg(100)')
assert(!complete('x>')&&!complete('x=')&&complete('x≤1')&&complete('sinpi/6'))
console.log(Object.keys(examples).length,'math cases and OCR corrections passed')
eq('log2(x)^2-3log2(x)+2≤0','[2; 4]')
eq('log_(1/2)(x)^2-3log_(1/2)(x)+2<0','(1/4; 1/2)')
eq('log2(x)^2≥0','(0; +∞)')
eq('log2(x)^2<0','∅')
eq('log2(x)^2=4','{1/4} ∪ {4}')
eq('2log2(x)≥6','[8; +∞)')
eq(normalize('\\log_{\\frac{1}{2}}x>3'),'(0; 1/8)')
eq(normalize('\\log_{2}x^2>2'),'(-∞; -2) ∪ (2; +∞)')
eq(normalize('\\log^2_{2}(x)-3\\log_{2}(x)+2<0'),'(2; 4)')
eq(normalize('\\sin^{2}\\frac{\\pi}{6}'),'1/4')
eq('log₂8=','3')
eq('cos 15°','(√6+√2)/4')
eq('sin π/12','(√6-√2)/4')
// Compare solver membership against direct evaluation at roots and on both sides.
let evaluated=0
for(const [op,test] of [['<',n=>n<0],['>',n=>n>0],['≤',n=>n<=0],['≥',n=>n>=0]]){
 for(let a=-4;a<=4;a++)for(let b=-3;b<=3;b++){
   const {points,nodes}=solve('(x-('+a+'))*(x-('+b+'))'+op+'0').axis
   const bounds=points.map(Number)
   for(let x=-5;x<=5;x+=.5){
     const idx=bounds.findIndex(y=>y>=x)
     const token=idx<0?nodes.length-1:idx*2+Number(bounds[idx]===x)
     assert.equal(nodes[token],test((x-a)*(x-b)))
     evaluated++
   }
 }
}
console.log(evaluated,'quadratic sign checks passed')

const {inSegment}=require('./src/math')
eq('x²-x+3√(x²-x-2)-12<0','(-2; -1] ∪ [2; 3)')
eq('x²-x+3√(x²-x-2)-12≤0','[-2; -1] ∪ [2; 3]')
eq('x²-x+3√(x²-x-2)-12=0','{-2} ∪ {3}')
eq('sqrt(x+2)=x','{2}')
eq('sqrt(x²-1)>x','(-∞; -1]')
eq('sqrt(x²-1)≤x','[1; +∞)')
eq('sqrt(x-1)<2','[1; 5)')
eq('sqrt(x²+1)<0','∅')
eq('2^(sin² x)+5*2^(cos² x)=7','x = π/2 + πk, k∈ℤ')
eq('2^(sin² x)+5*2^(cos² x)=11','x = πk, k∈ℤ')
eq('2^(sin² x)+5*2^(cos² x)=6','∅')
eq('2^x=8','{3}')
eq('4^x-5*2^x+4≤0','[0; 2]')
eq('0.5^x>2','(-∞; -1)')
eq('2^x>0','ℝ')
eq('2^x<-1','∅')
eq('sin²x+cos²x=1','ℝ')
eq('cos x=2','∅')
for(const [f,a,b,expected] of [
 ['sin x=1/2','0','2π',['π/6','5π/6']],
 ['cos x=1','-2π','2π',['-2π','0','2π']],
 ['2sin²x-3sin x+1=0','0','2π',['π/6','π/2','5π/6']],
 ['cos(2x)+cos x=0','0','2π',['π/3','π','5π/3']],
 ['sin(2x)=1','0','2π',['π/4','5π/4']],
 ['2^(sin²x)+5·2^(cos²x)=7','-π','2π',['-π/2','π/2','3π/2']]
])assert.deepEqual(inSegment(solve(f),a,b),expected,f)
assert.throws(()=>inSegment(solve('sin x=1'),'π','0'))
assert.throws(()=>solve('sin x^2=1'))
console.log('Radical, trig, exponential and closed interval checks passed')

for(const [raw,answer] of Object.entries({
 '0,4^(x²+2x+2)≤16':'ℝ','0.4^(x^2+2x+2)<=16':'ℝ','16 >= (2/5)^(x^2+2x+2)':'ℝ',
 '0.4^(x²+2x+2)≥16':'∅','0.4^(x²+2x+2)≥0.4':'{-1}',
 '0.4^(x²+2x+2)<0.4':'(-∞; -1) ∪ (-1; +∞)',
 '0.5^(x^2-2x)≤1/8':'(-∞; -1] ∪ [3; +∞)',
 '2^(x²-5x+6)≤1':'[2; 3]','2^(x²)≤2^x':'[0; 1]',
 '2^(3x-2)=16':'{2}','2^(-x²)≥1':'{0}','2^(x²-1)<0':'∅',
 '0.5^(x²)>0':'ℝ','1^(x²)=1':'ℝ','1^(2x)<1':'∅'
}))eq(raw,answer)
eq(normalize('0,4^{x^{2}+2x+2}\\le16'),'ℝ')
console.log('Polynomial exponent cases passed')
eq('0.4^(x²+2)≤0.16','ℝ')
eq('0.4^(x²+2)≥0.16','{0}')
eq('0.4^(x²+2)=0.16','{0}')
eq('0.4^(x²+2)>0.16','∅')
eq('0.4^(-x²+2)≤0.16','{0}')
eq('0.4^(-x²+2)≥0.16','ℝ')
eq('0.4^(-x²+2)=0.16','{0}')

// A recognized fraction is a single operand, including after division.
for(const [raw,expected] of [
 [String.raw`\frac{1}{2}\div\frac{3}{4}=`,'2/3'],
 [String.raw`\frac{2}{3}^{2}=`,'4/9'],
 [String.raw`\frac{x+1}{x-1}>0`,'(-∞; -1) ∪ (1; +∞)'],
 [String.raw`\log_{0,5}8=`,'-3'],
 [String.raw`\log_{\frac{1}{2}}8=`,'-3']
])eq(normalize(raw),expected)
