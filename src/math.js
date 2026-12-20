'use strict';
// Polynomial coefficients are stored in ascending powers of x. Never evaluate input as code.
const MathInk = (() => {
 const fail=(m='Проверьте знаки и скобки в формуле')=>{throw Error(m)}
 const num=x=>{if(!Number.isFinite(x)||Math.abs(x)>1e14)fail('Число вне допустимого диапазона');return x}
 const clean=n=>Math.abs(n)<1e-14?0:n
 const fmt=n=>String(+num(clean(n)).toPrecision(11))
 function pretty(n){
   if(Math.abs(n)<1e7)for(let d=1;d<=1000;d++){
     const a=Math.round(n*d)
     if((a!==0||n===0)&&Math.abs(n*d-a)<1e-10)return d===1?String(a):a+'/'+d
   }
   return fmt(n)
 }
 const scale=(p,c)=>p.map(n=>num(n*c))
 const add=(a,b)=>a.map((n,i)=>num(n+b[i]))
 function mul(a,b){
   if(a[2]*b[2]||a[2]*b[1]+a[1]*b[2])fail('Степени выше второй доступны в разборе с ИИ')
   return [a[0]*b[0],a[1]*b[0]+a[0]*b[1],a[2]*b[0]+a[1]*b[1]+a[0]*b[2]].map(num)
 }
 const val=a=>a[1]||a[2]?fail('Для такой функции с x выберите разбор с ИИ'):a[0]
 const scalar=n=>[num(n),0,0]
 const trigName=/^(sin|cos|tan|tg)$/
 const exact=n=>{
   for(const [v,label] of [[(Math.sqrt(6)-Math.sqrt(2))/4,'(√6-√2)/4'],[(Math.sqrt(6)+Math.sqrt(2))/4,'(√6+√2)/4'],[Math.SQRT1_2,'√2/2'],[Math.sqrt(3)/2,'√3/2'],[Math.sqrt(3),'√3'],[1/Math.sqrt(3),'√3/3']]){
     if(Math.abs(Math.abs(n)-v)<1e-13)return (n<0?'-':'')+label
   }
   return pretty(clean(n))
 }
 function texNumber(s){
   let a=s.split('/')
   const root=v=>v.replace(/√(\d+)/g,'\\sqrt{$1}')
   return a.length===2?(s.startsWith('-')?'-':'')+'\\frac{'+root(a[0].replace(/^-/,''))+'}{'+a[1]+'}':root(s)
 }
 function normalize(raw){
   return raw.toLowerCase().replace(/[−–—]/g,'-').replace(/[×·⋅∙:÷]/g,m=>'÷:'.includes(m)?'/':'*')
      .replace(/х/g,'x').replace(/,/g,'.').replace(/²/g,'^2').replace(/³/g,'^3')
      .replace(/√/g,'sqrt').replace(/\\?π|\\pi|пи/g,'pi').replace(/°/g,'deg').replace(/([₀-₉])(?=\d)/g,'$1 ').replace(/[₀-₉]/g,n=>n.charCodeAt(0)-8320)
      .replace(/\\(sin|cos|tan|ln|log|sqrt)/g,'$1').replace(/lg/g,'log10')
      .replace(/log_?\{(\d+)\}/g,'log$1 ').replace(/log_?\{([\d./]+)\}/g,'log_($1)').replace(/log_?(\d+)(?![\d.])/g,'log$1')
      .replace(/log\^2_?(\d+)\s*(?:\(x\)|x)/g,'log$1(x)^2')
      .replace(/<\s*=/g,'≤').replace(/>\s*=/g,'≥').replace(/\s*=\s*$/,'').trim()
      .replace(/(sin|cos|tan|tg)\s*(\^2)?\s*([+-]?\s*(?:\d+(?:\.\d+)?\s*\*?\s*)?pi(?:\s*\/\s*[+-]?\d+(?:\.\d+)?)?)(?![\d.])/g,'$1$2($3)')
 }
 function parse(s,steps=[]){
   const t=s.match(/log\d*|sqrt|sin|cos|tan|tg|ln|deg|pi|\d+\.?\d*|\.\d+|[^\s]/g)||[]
   let i=0
   function step(title,formula){if(steps.length<16)steps.push([title,formula])}
   function expr(min=0){
     let a=t[i++],p
     if(a==='('){p=expr();if(t[i++]!==')')fail()}
     else if(a==='-'||a==='+')p=scale(expr(3),a==='-'?-1:1)
     else if(a==='x')p=[0,1,0]
     else if(a==='pi')p=scalar(Math.PI)
     else if(a==='e')p=scalar(Math.E)
     else if(a&&Number.isFinite(+a))p=scalar(+a)
     else if(a&&/^(log\d*|sqrt|ln|sin|cos|tg|tan)$/.test(a)){
       const squared=trigName.test(a)&&t[i]==='^'&&t[i+1]==='2'
       if(squared)i+=2
       const priorSteps=steps.length
       let base=a==='ln'?Math.E:a==='log'?10:+a.slice(3)
       if(a==='log'&&t[i]==='_'&&t[i+1]==='('){
         i++
         base=val(expr(5))
       }
       const x=val(expr(trigName.test(a)?5:4))
       if(a.startsWith('log')||a==='ln'){
         if(x<=0||base<=0||base===1)fail('Проверьте основание и аргумент логарифма')
         p=scalar(Math.log(x)/Math.log(base))
         step('Ищем показатель степени', (a==='ln'?'e':base)+'^{y}='+fmt(x))
         step('Проверяем степень',(a==='ln'?'e':base)+'^{'+pretty(p[0])+'} \\approx '+fmt(x))
       }else{
         if(a==='sqrt'&&x<0)fail('Корень из отрицательного числа не является действительным')
         if((a==='tan'||a==='tg')&&Math.abs(Math.cos(x))<1e-13)fail('Тангенс не определён')
         p=scalar(Math[a==='tg'?'tan':a](x))
         if(trigName.test(a)){
           const n=Math.round(12*x/Math.PI)
           if(Math.abs(x-n*Math.PI/12)<1e-12&&(a==='sin'||a==='cos'||n%2===0||n%3===0)){
             steps.length=priorSteps
             const f=pretty(n/12).split('/'),m=f[0],pi=m==='0'?'0':(m==='1'?'':m==='-1'?'-':m)+'\\pi'
             const angle=f[1]?'\\frac{'+pi+'}{'+f[1]+'}':pi
             step('Берём табличное значение','\\'+(a==='tg'?'tan':a)+'\\left('+angle+'\\right)='+texNumber(exact(p[0])))
           }else step('Вычисляем функцию','\\'+(a==='tg'?'tan':a)+'('+fmt(x)+') \\approx '+texNumber(exact(p[0])))
           if(squared){p=mul(p,p);step('Возводим значение в квадрат',texNumber(exact(p[0])))}
         }else
         step(a==='sqrt'?'Извлекаем корень':'Вычисляем функцию','\\'+(a==='tg'?'tan':a)+'{('+fmt(x)+')} \\approx '+pretty(p[0]))
       }
     }else fail()
     while(i<t.length){
       let op=t[i]
       if(op==='deg'||op==='%'){p=scale(p,op==='deg'?Math.PI/180:0.01);i++;continue}
       const impl=/^(x|pi|e|\(|sqrt|ln|sin|cos|tan|tg|log\d*)$/.test(op)
       let prec=impl?2:({'+':1,'-':1,'*':2,'/':2,'^':4})[op]
       if(!prec||prec<min)break
       if(impl)op='*';else i++
       const q=expr(op==='^'?prec:prec+1),left=p
       if(op==='+')p=add(p,q)
       if(op==='-')p=add(p,scale(q,-1))
       if(op==='*')p=mul(p,q)
       if(op==='/'){if(!val(q))fail('Деление на ноль');p=scale(p,1/q[0])}
       if(op==='^'){
         const k=val(q)
         if(!p[1]&&!p[2])p=scalar(p[0]**k)
         else if(k===2)p=mul(p,p)
         else if(k===0)p=scalar(1)
         else if(k!==1)fail('Выберите разбор с ИИ для этой степени')
       }
       if(!left[1]&&!left[2]&&!q[1]&&!q[2]){
         const x=fmt(left[0]),y=fmt(q[0]),label={'+':'Складываем','-':'Вычитаем','*':'Умножаем','/':'Делим','^':'Возводим в степень'}[op]
         step(label,(op==='^'?'('+x+')^{'+y+'}':op==='/'?'\\frac{'+x+'}{'+y+'}':x+(op==='*'?' \\cdot ':op)+(q[0]<0?'('+y+')':y))+' = '+pretty(p[0]))
       }
     }
     return p
   }
   let p=expr()
   if(i!==t.length)fail()
   return p
 }
 // A constraint holds where numerator/denominator has the required sign.
 // All real zeros, poles and domain boundaries partition the line.
 const flip={'<':'>','>':'<','≤':'≥','≥':'≤','=':'='}
 const accepts=(op,n)=>({'<':n<0,'>':n>0,'≤':n<=0,'≥':n>=0,'=':n===0})[op]
 const minus=(a,b)=>add(a,scale(b,-1))
 function splitOuter(s,chars){
   let depth=0,start=0,out=[]
   for(let i=0;i<s.length;i++){
     if(s[i]==='(')depth++
     if(s[i]===')'&&--depth<0)fail()
     if(!depth&&chars.includes(s[i])&&i>start&&!'+-*/^'.includes(s[i-1])){
       out.push(s.slice(start,i),s[i]);start=i+1
     }
   }
   if(depth)fail()
   return [...out,s.slice(start)]
 }
 function unwrap(s){
   while(s.startsWith('(')&&s.endsWith(')')){
     let n=0,whole=true
     for(let i=0;i<s.length-1;i++){
       if(s[i]==='(')n++
       if(s[i]===')'&&--n===0){whole=false;break}
     }
     if(!whole)break
     s=s.slice(1,-1)
   }
   return s
 }
 function polynomial(p){
   let out=''
   for(let j=2;j>=0;j--){
     const n=p[j]
     if(!n)continue
     out+=(n<0?'-':out?'+':'')+(j&&Math.abs(n)===1?'':pretty(Math.abs(n)))+['','x','x^2'][j]
   }
   return out||'0'
 }
 function fraction(s){
   s=unwrap(s.trim())
   try{return [parse(s),scalar(1)]}catch(err){
     const parts=splitOuter(s,'/')
     if(parts.length!==3||splitOuter(s,'+-').length>1||splitOuter(parts[2],'*').length>1)throw err
     const bottom=parts[2].trim()
     if(!/^(?:x(?:\^2)?|\(.+\))$/.test(bottom)||unwrap(bottom)===bottom&&bottom.startsWith('('))throw err
     const den=parse(bottom)
     if(!den.some(Boolean))fail('Деление на ноль')
     return [parse(parts[0]),den]
   }
 }
 function logarithm(s){
   const match=/^(ln|log)(?:_?\((\d+(?:\.\d+)?(?:\/\d+)?)\)(?=\s*[(x])|_?(\d+(?:\.\d+)?))?\s*(.+)$/.exec(s)
   if(!match||match[1]==='ln'&&(match[2]||match[3]))fail('Укажите аргумент логарифма в скобках')
   const base=match[1]==='ln'?Math.E:val(parse(match[2]||match[3]||'10'))
   if(!(base>0)||base===1)fail('Основание логарифма должно быть положительным и отличаться от 1')
   const arg=match[4].trim()
   if(!/^(x(?:\^2)?|\d+(\.\d+)?|\(.+\))$/.test(arg)||arg.startsWith('(')&&unwrap(arg)===arg)fail('Запишите аргумент логарифма в скобках')
   return {base,arg:parse(arg)}
 }
 function boundary(p){
   const [c,b,a]=p
   if(!a)return !b?[]:[{x:num(-c/b),label:pretty(-c/b)}]
   const d=num(b*b-4*a*c)
   if(d<0)return []
   if(d===0)return [{x:-b/(2*a),label:pretty(-b/(2*a)),double:true}]
   const m=-.5*(b+Math.sign(b||1)*Math.sqrt(d))
   const roots=[num(m/a),num(c/m)].sort((x,y)=>x-y)
   return roots.map((x,i)=>{
     let label=pretty(x)
     if(!Number.isInteger(Math.sqrt(d))&&p.every(Number.isInteger)){
       let k=1,n=d
       for(let j=2;j*j<=n&&j<=10000;j++)while(n%(j*j)===0){n/=j*j;k*=j}
       const gcd=(a,b)=>b?gcd(b,a%b):a
       let h=gcd(gcd(2*Math.abs(a),Math.abs(b)),k),den=2*Math.abs(a)/h
       let top=(b?String(-b*Math.sign(a)/h):'')+(i?(b?'+':''):'-')+(k===h?'':k/h)+'√'+n
       label=den===1?top:(b?'('+top+')':top)+'/'+den
     }
     return {x,label}
   })
 }
 function intervals(conditions,combine){
   const bounds=[]
   function factor(p){
     const roots=boundary(p)
     bounds.push(...roots)
     return x=>{
       let sign=Math.sign(p[2]||p[1]||p[0])
       for(let b of roots){
         if(x===b.x)return 0
         if(x<b.x&&!b.double)sign=-sign
       }
       return sign
     }
   }
   const tests=conditions.map(({p,q,op})=>{
     const top=factor(p),bottom=factor(q)
     return combine?top:x=>bottom(x)!==0&&accepts(op,top(x)*bottom(x))
   })
   const points=bounds.sort((a,b)=>a.x-b.x).filter((b,i,a)=>!i||a[i-1].x!==b.x)
   for(let i=1;i<points.length;i++){
     if(points[i].label===points[i-1].label)fail('Границы слишком близки. Проверьте запись.')
   }
   const ok=x=>combine?combine(tests.map(test=>test(x))):tests.every(test=>test(x))
   const nodes=[]
   for(let i=0;i<=points.length;i++){
     const x=i===0?-Infinity:i===points.length?Infinity:(points[i-1].x+points[i].x)/2
     nodes.push(ok(x))
     if(i<points.length)nodes.push(ok(points[i].x))
   }
   return formatSet(points,nodes)
 }
 function formatSet(points,nodes){
   const pieces=[]
   for(let i=0;i<nodes.length;i++){
     if(!nodes[i])continue
     let j=i
     while(nodes[j+1])j++
     let l=points[Math.floor((i-1)/2)]?.label||'-∞',r=points[Math.floor(j/2)]?.label||'+∞'
     if(i===0&&j===nodes.length-1)pieces.push('ℝ')
     else if(i===j&&i%2)pieces.push('{'+l+'}')
     else pieces.push((i%2?'[':'(')+l+'; '+r+(j%2?']':')'))
     i=j
   }
   return {set:pieces.join(' ∪ ')||'∅',points,nodes}
 }
 const setTex=s=>s.replace(/(^| ∪ |\\;\\cap\\;)\{([^{}]*)\}/g,'$1\\{$2\\}').replace(/∞/g,'\\infty ').replace(/∪/g,'\\cup ').replace(/∅/g,'\\varnothing').replace(/ℝ/g,'\\mathbb R').replace(/√(\d+)/g,'\\sqrt{$1}').replace(/([≤≥])/g,c=>c==='≤'?'\\le ':'\\ge ')
 function resultSet(raw,steps,{set,points,nodes}){
   return {answer:set,axis:{points:points.map(p=>p.label),nodes},tex:setTex(set),source:raw,equation:true,inequality:true,steps}
 }
 // Change variables only when every x belongs to the same explicit log(x).
 function logSubstitution(s,raw){
   const log=/log(?:_?\(\d+\/\d+\)|_?\d+(?:\.\d+)?)?\s*\(x\)/g
   const names=s.match(log)
   if(!names||/x|log|ln/.test(s.replace(log,'')))return
   if(names.length===1&&!/\(x\)\s*\^2|[0-9*]log|\)\s*\/|\)\s*\*/.test(s))return
   const {base}=logarithm(names[0])
   if(!names.every(n=>logarithm(n).base===base))return
   const [left,op,right,...rest]=s.replace(log,'x').split(/([<>≤≥=])/)
   if(rest.length||!right)return
   const p=minus(parse(left),parse(right))
   const t=intervals([{p,q:scalar(1),op}])
   const steps=[
    ['Учитываем ОДЗ','x>0'],
    ['Вводим замену','t=\\log_{'+pretty(base)+'}x'],
    ['Переносим всё влево',setTex(polynomial(p).replace(/x/g,'t')+op+'0')],
    ['Решаем относительно t','t\\in '+setTex(t.set)],
    [base<1?'Возвращаемся к x. Основание меньше 1, порядок границ меняется':'Возвращаемся к x','x=('+pretty(base)+')^t']
   ]
   const points=t.points.map(b=>{
     const x=num(base**b.x)
     if(!x)fail('Граница вне допустимого диапазона')
     return {x,label:pretty(x)}
   })
   const nodes=t.nodes.slice()
   if(base<1){points.reverse();nodes.reverse()}
   points.unshift({x:0,label:'0'});nodes.unshift(false,false)
   return resultSet(raw,steps,formatSet(points,nodes))
 }
 function compare(s,raw){
   const substitution=logSubstitution(s,raw)
   if(substitution)return substitution
   const parts=s.split(/([<>≤≥=])/).map(a=>a.trim())
   if(parts.length>9||parts.some(a=>!a)||parts.length>3&&parts.includes('='))fail()
   const steps=[],conditions=[]
   const put=(title,body)=>steps.push([title,setTex(body)])
   const requireSign=(p,op,q=scalar(1))=>conditions.push({p,op,q})
   for(let i=0;i+2<parts.length;i+=2){
     let [left,op,right]=parts.slice(i,i+3)
     if(!/^(log|ln)/.test(left)&&/^(log|ln)/.test(right)){[left,right]=[right,left];op=flip[op]}
     if(/^(log|ln)/.test(left)){
       const terms=splitOuter(left,'+-'),lhs=logarithm(terms[0])
       let {base,arg}=lhs
       const domain=p=>{
         if(!p[1]&&!p[2]){
           if(p[0]<=0)fail('Аргумент логарифма должен быть положительным')
           return
         }
         requireSign(p,'>');put('Учитываем ОДЗ',polynomial(p)+'>0')
       }
       domain(arg)
       let target
       if(/^(log|ln)/.test(right)){
         if(terms.length!==1)fail()
         const rhs=logarithm(right)
         if(rhs.base!==base)fail('Приведите логарифмы к одному основанию')
         domain(rhs.arg);target=rhs.arg
       }else{
         const value=val(parse(right))
         const power=num(base**value)
         if(!power)fail('Значение вне допустимого диапазона')
         target=scalar(power)
         put('Переходим к степени','('+pretty(base)+')^{'+pretty(value)+'}='+pretty(power))
         if(terms.length!==1){
           if(terms.length!==3)fail()
           if(/^(log|ln)/.test(terms[2])){
             const second=logarithm(terms[2])
             if(second.base!==base)fail('Приведите логарифмы к одному основанию')
             domain(second.arg)
             if(terms[1]==='+')arg=mul(arg,second.arg)
             else target=mul(target,second.arg)
             put(terms[1]==='+'?'Сумма логарифмов даёт логарифм произведения':'Делим аргументы и учитываем положительность знаменателя',polynomial(second.arg)+'>0')
           }else{
             const shift=val(parse(terms[2]))
             const adjusted=value+(terms[1]==='+'?-shift:shift)
             target=scalar(base**adjusted)
             if(!target[0])fail('Значение вне допустимого диапазона')
             steps.pop();put('Переносим число и переходим к степени','('+pretty(base)+')^{'+pretty(adjusted)+'}='+pretty(target[0]))
           }
         }
       }
       if(base<1)op=flip[op]
       put(op==='='?'Приравниваем аргументы':base<1?'Основание меньше 1. Меняем знак':'Основание больше 1. Сохраняем знак',polynomial(arg)+op+polynomial(target))
       requireSign(minus(arg,target),op)
     }else{
       const [p,q]=fraction(left),[r,d]=fraction(right)
       const den=mul(q,d),top=minus(mul(p,d),mul(r,q))
       requireSign(top,op,den)
       if(den[2]||den[1]){
         put('Исключаем нули знаменателя',polynomial(den)+'\\ne 0')
         put('Приводим к общей дроби','\\frac{'+polynomial(top)+'}{'+polynomial(den)+'}'+op+'0')
       }else put('Переносим всё влево',polynomial(top)+op+'0')
       if(!top[2]&&top[1]&&!den[2]&&!den[1]){
         put(top[1]<0?'Делим на отрицательное число и меняем знак':'Делим на коэффициент при x','x'+(top[1]<0?flip[op]:op)+pretty(-top[0]/top[1]))
       }
     }
   }
   for(const {p} of conditions){
     const [c,b,a]=p
     if(!a)continue
     const d=num(b*b-4*a*c)
     put('Находим дискриминант',polynomial(p)+'=0,\\quad D='+pretty(d))
     if(d>=0)put('Находим нули трёхчлена','x=\\frac{'+pretty(-b)+'\\pm\\sqrt{'+pretty(d)+'}}{'+pretty(2*a)+'}')
   }
   const {set,points,nodes}=intervals(conditions)
   if(points.length)put('Отмечаем границы на прямой',points.map(v=>v.label).join(';\\quad '))
   if(conditions.length>1)put('Пересекаем допустимые промежутки',conditions.map(c=>intervals([c]).set).join('\\;\\cap\\;'))
   else put('Проверяем знаки и включение границ',set)
   return resultSet(raw,steps,{set,points,nodes})
 }

 // Split only at the outer comparison. Unsupported functions never fall
 // through as constants, and every substitution retains its original domain.
 const nearly=(a,b)=>Math.abs(a-b)<1e-10
 function radical(s,raw){
   const parts=s.split(/([<>≤≥=])/)
   if(parts.length!==3)return
   let [left,op,right]=parts
   if(right.includes('sqrt')){[left,right]=[right,left];op=flip[op]}
   const terms=splitOuter(left,'+-')
   let coefficient=0,rad,rest='0'
   for(let i=0;i<terms.length;i+=2){
     const sign=i===0?'+':terms[i-1],term=terms[i]
     if(!term.includes('sqrt')){rest+=sign+term;continue}
     const m=/^([+-]?(?:\d+(?:\.\d+)?\*?)?)sqrt(\(.+\)|x)$/.exec(term)
     if(!m||rad||m[2].startsWith('(')&&unwrap(m[2])===m[2])return
     rad=parse(m[2])
     if(!rad[1]&&!rad[2])return
     coefficient=(sign==='-'?-1:1)*Number(m[1].replace('*','')+(m[1].match(/\d/)?'':'1'))
   }
   if(!rad||!coefficient)return
   const other=minus(parse(rest),parse(right))
   const ratio=rad[2]?other[2]/rad[2]:other[1]/rad[1]
   const residual=minus(other,scale(rad,ratio))
   const f=polynomial(rad),allowed=intervals([{p:rad,q:scalar(1),op:'≥'}])
   const steps=[['Учитываем ОДЗ',f+'\\ge 0'],['Допустимые значения x',setTex(allowed.set)]]
   let solution
   if(!residual[1]&&!residual[2]){
     const poly=[residual[0],coefficient,ratio].map(num)
     const roots=boundary(poly),valid=roots.filter(v=>v.x>=0)
     const domain=intervals([{p:poly,q:scalar(1),op},{p:[0,1,0],q:scalar(1),op:'≥'}])
     steps.push(['Вводим неотрицательную переменную','t=\\sqrt{'+f+'},\\quad t\\ge0'],
       ['Подставляем выражение через t',setTex(polynomial(poly).replace(/x/g,'t')+op+'0')])
     if(roots.length)steps.push(['Находим границы по t',setTex(roots.map(v=>v.label).join(';\\quad '))])
     steps.push(['Учитываем ограничение на t','t\\in '+setTex(domain.set)])
     // For t >= 0, sign(t-r) = sign(radicand-r²) for every nonnegative r.
     const cuts=valid.map(v=>minus(rad,scalar(v.x*v.x)))
     solution=intervals([rad,...cuts].map(p=>({p,q:scalar(1),op:'≥'})),values=>{
       let sign=Math.sign(ratio||coefficient)
       valid.forEach((v,i)=>{sign*=v.double?values[i+1]**2:values[i+1]})
       return values[0]>=0&&accepts(op,sign)
     })
     for(let i=0;i<cuts.length;i++){
       const xs=boundary(cuts[i]).map(v=>v.label)
       steps.push(['Возвращаемся к x',setTex('t='+valid[i].label+'\\iff '+polynomial(cuts[i])+'=0')])
       if(xs.length)steps.push(['Отмечаем границы',setTex('x='+xs.join(',\\quad x='))])
     }
   }else if(!other[2]){
     // sqrt(P) compared with linear Q. Squaring is valid only on Q >= 0.
     const q=scale(other,-1/coefficient)
     if(coefficient<0)op=flip[op]
     const diff=minus(rad,mul(q,q))
     steps.push(['Оставляем корень слева',setTex('\\sqrt{'+f+'}'+op+polynomial(q))],
       ['При отрицательной правой части корень всегда больше',polynomial(q)+'<0'],
       ['В остальных случаях сравниваем квадраты',setTex(polynomial(diff)+op+'0')])
     solution=intervals([rad,q,diff].map(p=>({p,q:scalar(1),op:'≥'})),([a,b,d])=>a>=0&&accepts(op,b<0?1:d))
   }else return
   steps.push(['Пересекаем с ОДЗ',setTex(solution.set)])
   return resultSet(raw,steps,solution)
 }
 // Store special angles as multiples of π/12. Deduplicate equivalent
 // branches and recover the shortest period before writing the answer.
 function angle(n){
   if(!n)return '0'
   const [a,b]=pretty(n/12).split('/')
   return (a==='1'?'':a==='-1'?'-':a)+'π'+(b?'/'+b:'')
 }
 const angleTex=a=>a.replace(/π/g,'\\pi ')
 function periodic(phases,steps,raw,divisor=1){
   const unique=[...new Set(phases)].sort((a,b)=>a-b)
   if(!unique.length)return {answer:'∅',tex:'\\varnothing',steps,source:raw,equation:true}
   if(unique.length===24)return {answer:'ℝ',tex:'\\mathbb R',steps,source:raw,equation:true}
   const repeating=[1,2,3,4,6,8,12,24].find(p=>unique.every(v=>unique.includes((v+p)%24)))
   const period=repeating/divisor,offsets=unique.filter(v=>v<repeating).map(v=>v/divisor)
   const lines=offsets.map(v=>(v?angle(v)+' + ':'')+(period<12?'('+angle(period)+')':angle(period))+'k')
   const tex=lines.length===1?'x='+angleTex(lines[0])+',\\quad k\\in\\mathbb Z':'\\begin{aligned}'+lines.map(a=>'x&='+angleTex(a)).join('\\\\')+'\\\\ k&\\in\\mathbb Z\\end{aligned}'
   steps.push(['Учитываем периодичность','T='+angleTex(angle(period))])
   return {answer:'x = '+lines.join('; ') + ', k∈ℤ',tex,steps,source:raw,equation:true,period,offsets}
 }
 function anglesFor(fn,value,square=false){
   const phases=[]
   for(let i=0;i<24;i++){
     const v=Math[fn](Math.PI*i/12)
     if(nearly(square?v*v:v,value))phases.push(i)
   }
   if(!phases.length&&value>=Number(square)-1&&value<=1)fail('Нужен нетабличный угол. Выберите разбор с ИИ')
   return phases
 }
 function trigEquation(s,raw){
   if(s.split('=').length!==2)return
   let [left,right]=s.split('=')
   if(!/(?:sin|cos).*x/.test(left))[left,right]=[right,left]
   const token=/(\d+(?:\.\d+)?)\^\((sin|cos)\^2x\)/g
   const exponents=[...left.matchAll(token)]
   if(exponents.length===2){
     const [a,b]=exponents,base=Number(a[1]),fn=a[2]
     if(base!==Number(b[1])||fn===b[2]||base<=0||base===1)return
     const pattern=left.replace(token,(_,n,name)=>name===fn?'A':'B')
     const m=/^([+-]?(?:\d+(?:\.\d+)?\*?)?)A([+-](?:\d+(?:\.\d+)?\*?)?)B$/.exec(pattern)
     if(!m)return
     const coeff=v=>Number(v.replace('*','')+(/\d/.test(v)?'':'1'))
     const p=[num(coeff(m[2])*base),-val(parse(right)),num(coeff(m[1]))]
     if(!p[2])return
     const roots=boundary(p),valid=roots.filter(v=>v.x>=Math.min(base,1)-1e-12&&v.x<=Math.max(base,1)+1e-12)
     const steps=[
      ['Используем основное тождество','\\sin^2 x+\\cos^2 x=1'],
      ['Вводим замену','t='+base+'^{\\'+fn+'^2 x},\\quad '+Math.min(base,1)+'\\le t\\le '+Math.max(base,1)],
      ['Выражаем вторую степень',base+'^{\\'+b[2]+'^2 x}=\\frac{'+base+'}{t}'],
      ['Умножаем на положительное t',polynomial(p).replace(/x/g,'t')+'=0'],
      ['Находим корни',roots.length?'t='+roots.map(v=>v.label).join(',\\quad t='):'D<0'],
      ['Проверяем допустимый диапазон',valid.length?'t='+valid.map(v=>v.label).join(',\\quad t='):'\\varnothing']
     ]
     const phases=[]
     for(const v of valid){
       const y=Math.log(v.x)/Math.log(base)
       steps.push(['Возвращаемся к углу','\\'+fn+'^2 x='+pretty(clean(y))])
       phases.push(...anglesFor(fn,y,true))
     }
     return periodic(phases,steps,raw)
   }
   // Reduce polynomial expressions in one trig function, using sin²+cos²=1.
   const single=/^(sin|cos)(?:\(2x\)|2x)$/.exec(left)
   if(single&&!right.includes('x')){
     const v=val(parse(right))
     const steps=[['Заменяем аргумент','t=2x'],['Решаем относительно t','\\'+single[1]+' t='+texNumber(exact(v))],['Делим углы и период на два','x=t/2']]
     return periodic(anglesFor(single[1],v),steps,raw,2)
   }
   if(/(?:sin|cos)x\^/.test(s))fail('Для квадрата функции напишите sin² x или cos² x')
   const fn=s.match(/(sin|cos)x/)?.[1]||s.match(/(sin|cos)\^2x/)?.[1]
   if(!fn)return
   const double=v=>v.replace(/cos(?:\(2x\)|2x)/g,fn==='sin'?'(1-2sin^2x)':'(2cos^2x-1)')
   const sub=v=>double(v).replace(/(sin|cos)(\^2)?x/g,(_,name,sq)=>name===fn?'(x)'+(sq||''):sq?'(1-x^2)':'?')
   if(/[x]/.test(double(s).replace(/(sin|cos)(\^2)?x/g,'')))return
   const p=minus(parse(sub(left)),parse(sub(right)))
   const steps=[['Вводим замену','t=\\'+fn+' x,\\quad -1\\le t\\le1'],['Решаем уравнение',polynomial(p).replace(/x/g,'t')+'=0']]
   if(double(s)!==s)steps.unshift(['Применяем формулу двойного угла',fn==='sin'?'\\cos 2x=1-2\\sin^2 x':'\\cos 2x=2\\cos^2 x-1'])
   if(!p.some(Boolean))return periodic(Array.from({length:24},(_,i)=>i),steps,raw)
   const roots=boundary(p).filter(v=>Math.abs(v.x)<=1+1e-12)
   steps.push(['Проверяем диапазон значений',roots.length?'t='+roots.map(v=>texNumber(exact(v.x))).join(',\\quad t='):'\\varnothing'])
   return periodic(roots.flatMap(v=>anglesFor(fn,v.x)),steps,raw)
 }
 // Isolate a single positive-base power before taking logarithms. A
 // parenthesised exponent must end at the closing parenthesis of the side.
 function powerSide(text){
   const m=/^(\d+(?:\.\d+)?|\(\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?\))\^(.+)$/.exec(unwrap(text))
   if(!m||!m[2].includes('x'))return
   let exp=m[2]
   if(exp.startsWith('{')&&exp.endsWith('}'))exp='('+exp.slice(1,-1)+')'
   if(!/^x(?:\^2)?$/.test(exp)&&unwrap(exp)===exp)return
   const base=val(parse(m[1]))
   if(!(base>0))fail('Для переменной степени нужно положительное основание')
   return {base,p:parse(exp)}
 }
 function powerComparison(s,raw){
   const parts=s.split(/([<>≤≥=])/)
   if(parts.length!==3)return
   let [left,op,right]=parts
   if(!left.includes('x')){[left,right]=[right,left];op=flip[op]}
   const a=powerSide(left)
   if(!a)return
   const b=powerSide(right),base=a.base
   if(right.includes('x')&&(!b||b.base!==base))return
   const limit=b?null:val(parse(right))
   const steps=[]
   const constant=(msg,proof,diff)=>{
     steps.push([msg,proof])
     return resultSet(raw,steps,formatSet([],[accepts(op,diff)]))
   }
   if(base===1)return constant('Единица в любой степени равна единице',setTex('1'+op+(b?'1':pretty(limit))),b?0:1-limit)
   if(!b&&limit<=0)return constant('Степень положительного числа всегда положительна',fmt(base)+'^t>0',1)
   // Decimal literals and exponentiation may differ by a few binary ulps
   // (0.4² and 0.16). Keep a tangent boundary a single point.
   const samePower=(v,n)=>Number.isFinite(v)&&Math.abs(v-limit)<=Math.max(v,limit)*Number.EPSILON*Math.min(64,Math.max(4,Math.abs(n)*2))
   const [c,d,k]=a.p
   if(k&&!b){
     const shift=d/(2*k),vertex=c-d*d/(4*k)
     const term=shift?'(x'+(shift>0?'+':'')+pretty(shift)+')':'x'
     const expanded=(k===1?'':k===-1?'-':pretty(k))+term+'^2'+(vertex?(vertex>0?'+':'')+pretty(vertex):'')
     const max=(base<1)===(k>0)
     steps.push(['Выделяем полный квадрат',polynomial(a.p)+'='+expanded],
       [k>0?'Находим минимум показателя':'Находим максимум показателя',setTex(expanded+(k>0?'≥':'≤')+pretty(vertex))])
     if(Number.isSafeInteger(vertex)&&Math.abs(vertex)<=64){
       const computed=base**vertex,extreme=samePower(computed,vertex)?limit:computed
       if(extreme>0&&extreme<1e14){
         const relation=max?'≤':'≥'
         steps.push([base<1?'Основание между 0 и 1. Функция убывает':'Основание больше 1. Функция возрастает',
           setTex('('+fmt(base)+')^{'+polynomial(a.p)+'}'+relation+'('+fmt(base)+')^{'+pretty(vertex)+'}='+fmt(extreme))])
         const meets=accepts(op,extreme-limit)
         const always=max?op==='≤'||op==='<':op==='≥'||op==='>'
         if(op!=='='&&always===meets)
           return constant(meets?'Ограничение выполнено при любом x':'Подходящих значений x нет',setTex(fmt(extreme)+(extreme===limit?'=':extreme<limit?'<':'>')+fmt(limit)),extreme-limit)
       }
     }
   }
   const reverse=base<1?flip[op]:op
   let q
   if(b)q=b.p
   else{
     const log=num(Math.log(limit)/Math.log(base)),n=Math.round(log)
     const exactPower=samePower(base**n,n)
     q=scalar(exactPower?n:log)
     steps.push(['Вычисляем логарифм правой части','\\log_{'+fmt(base)+'}'+fmt(limit)+(exactPower?'=':'\\approx ')+pretty(q[0])])
   }
   const delta=minus(a.p,q)
   steps.push([op==='='?'Приравниваем показатели':base<1?'Функция убывает. Меняем знак':'Функция возрастает. Сохраняем знак',
      setTex(polynomial(a.p)+reverse+polynomial(q))],
     ['Переносим всё влево',setTex(polynomial(delta)+reverse+'0')])
   const result=intervals([{p:delta,q:scalar(1),op:reverse}])
   if(result.points.length)steps.push(['Отмечаем границы',setTex(result.points.map(v=>v.label).join(';\\quad '))])
   return resultSet(raw,steps,result)
 }
 function exponential(s,raw){
   const token=/(\d+(?:\.\d+)?)\^(?:x|\(x\))/g
   const bases=[...s.matchAll(token)].map(m=>Number(m[1]))
   if(!bases.length||/x/.test(s.replace(token,''))||bases.some(v=>!v||v===1))return
   const b=bases.find(n=>bases.every(v=>v===n||Math.abs(v-n*n)<=Number.EPSILON*v*4))
   if(!b)return
   if(/\^x\^/.test(s))return
   const [l,op,r,...rest]=s.replace(token,(_,n)=>Number(n)===b?'(x)':'(x^2)').split(/([<>≤≥=])/)
   if(!op||!r||rest.length)return
   const p=minus(parse(l),parse(r))
   const t=intervals([{p,q:scalar(1),op},{p:[0,1,0],q:scalar(1),op:'>'}])
   const points=t.points.filter(v=>v.x>0).map(v=>{
     const x=num(Math.log(v.x)/Math.log(b))
     return {x,label:pretty(x)}
   })
   const nodes=t.nodes.slice(-2*points.length-1)
   if(b<1){points.reverse();nodes.reverse()}
   const steps=[['Вводим положительную переменную','t='+b+'^x>0'],
    ['Переносим всё влево',setTex(polynomial(p).replace(/x/g,'t')+op+'0')],
    ['Оставляем положительные значения','t\\in '+setTex(t.set)],
    [b<1?'Возвращаемся к x и меняем порядок границ':'Возвращаемся к x','x=\\log_{'+b+'} t']]
   return resultSet(raw,steps,formatSet(points,nodes))
 }
 function solve(raw){
   if(!raw||raw.length>240)fail('Выделите один пример')
   const s=normalize(raw)
   if(s.includes('x')&&/[=<>≤≥]/.test(s)){
     const compact=s.replace(/\s+/g,'').replace(/(sin|cos)(\^2)?\(x\)/g,'$1$2x')
       .replace(/\((sin|cos)x\)\^2/g,'$1^2x').replace(/\^\{((?:sin|cos)\^2x)\}/g,'^($1)')
     let result
     if(compact.includes('sqrt'))result=radical(compact,raw)
     if(!result&&/(sin|cos)(?:\^2x|x|2x|\(2x\))/.test(compact))result=trigEquation(compact,raw)
     if(!result&&compact.includes('^'))result=powerComparison(compact,raw)
     if(!result&&/\^\(?x/.test(compact))result=exponential(compact,raw)
     if(result)return result
   }
   if(/[<>≤≥]/.test(s)&&!s.includes('x'))fail('Для неравенства укажите переменную x')
   if(/[<>≤≥]/.test(s)||(/=/.test(s)&&/log|ln/.test(s)&&/x/.test(s)))return compare(s,raw)
   const sides=s.split('='),eq=sides.length===2
   if(sides.length>2)fail()
   let steps=[],p=parse(sides[0],steps)
   if(eq)p=add(p,scale(parse(sides[1],steps),-1))
   function step(title,formula){steps.push([title,formula])}
   let [c,b,a]=p.map(clean),answer
   if(!eq&&!a&&!b)answer=/sin|cos|tan|tg/.test(s)?exact(c):pretty(c)
   else if(!eq)fail('Допишите правую часть уравнения')
   else if(!a&&!b)answer=c?'∅':'ℝ'
   else if(!a){
     answer='x = '+pretty(-c/b)
     step('Переносим свободный член',fmt(b)+'x='+fmt(-c))
     step('Делим на коэффициент при x','x='+pretty(-c/b))
   }else{
     steps=[]
     let d=clean(b*b-4*a*c)
     step('Определяем коэффициенты','a='+fmt(a)+',\\quad b='+fmt(b)+',\\quad c='+fmt(c))
     step('Считаем дискриминант','D=b^2-4ac='+fmt(d))
     if(d<0){answer='∅';step('Действительных корней нет','D<0')}
     else{
       let m=-0.5*(b+(b<0?-1:1)*Math.sqrt(d))
       let roots=d===0?[-b/(2*a)]:[m/a,c/m].sort((a,b)=>a-b)
       answer='x = '+roots.map(pretty).join(', ')
       step('Находим корни','x=\\frac{'+fmt(-b)+'\\pm \\sqrt{'+fmt(d)+'}}{'+fmt(2*a)+'}')
       step('Записываем ответ',roots.map((x,j)=>'x_{'+(j+1)+'}='+pretty(x)).join(',\\quad '))
     }
   }
   return {answer,steps,source:raw,equation:eq,tex:!eq?texNumber(answer):null}
 }
 function inSegment({period,offsets},left,right){
   if(!period||!offsets||!left.trim()||!right.trim()||left.length>60||right.length>60)fail('Укажите границы отрезка')
   const a=val(parse(normalize(left)))*12/Math.PI,b=val(parse(normalize(right)))*12/Math.PI
   if(a>b)fail('Левая граница больше правой')
   if(b-a>240||Math.max(Math.abs(a),Math.abs(b))>1e6)fail('Выберите отрезок длиной до 20π вблизи начала координат')
   const roots=[]
   for(const start of offsets){
     const first=Math.ceil((a-start)/period-1e-11),last=Math.floor((b-start)/period+1e-11)
     for(let k=first;k<=last;k++)roots.push(start+period*k)
   }
   return roots.sort((a,b)=>a-b).map(angle)
 }
 return {solve,inSegment}
})();
if(typeof module!=='undefined')module.exports=MathInk
