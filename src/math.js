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
 function solve(raw){
   if(!raw||raw.length>240)fail('Выделите один пример')
   let s=raw.toLowerCase().replace(/[−–—]/g,'-').replace(/[×·⋅∙:÷]/g,m=>'÷:'.includes(m)?'/':'*')
      .replace(/х/g,'x').replace(/,/g,'.').replace(/²/g,'^2').replace(/³/g,'^3')
      .replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/°/g,'deg').replace(/[₀-₉]/g,n=>n.charCodeAt(0)-8320)
      .replace(/\\(sin|cos|tan|ln|log|sqrt)/g,'$1').replace(/log_?\{?(\d+)\}?\s*(?=\()/g,'log$1')
      .replace(/log_?(\d+)\s+(?=[0-9])/g,'log$1 ').replace(/\s*=\s*$/,'').trim()
   const t=s.match(/log\d*|sqrt|sin|cos|tan|tg|ln|deg|pi|\d+\.?\d*|\.\d+|[^\s]/g)||[]
   let i=0,steps=[]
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
       const x=val(expr(4)),base=a==='ln'?Math.E:a==='log'?10:+a.slice(3)
       if(a.startsWith('log')||a==='ln'){
         if(x<=0||base<=0||base===1)fail('Проверьте основание и аргумент логарифма')
         p=scalar(Math.log(x)/Math.log(base))
         step('Ищем показатель степени', (a==='ln'?'e':base)+'^{y}='+fmt(x))
         step('Проверяем степень',(a==='ln'?'e':base)+'^{'+pretty(p[0])+'} \\approx '+fmt(x))
       }else{
         if(a==='sqrt'&&x<0)fail('Корень из отрицательного числа не является действительным')
         if((a==='tan'||a==='tg')&&Math.abs(Math.cos(x))<1e-13)fail('Тангенс не определён')
         p=scalar(Math[a==='tg'?'tan':a](x))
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
   let p=expr(),eq=t[i]==='='
   if(eq){i++;p=add(p,scale(expr(),-1))}
   if(i!==t.length)fail()
   let [c,b,a]=p.map(clean),answer
   if(!eq&&!a&&!b)answer=pretty(c)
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
   return {answer,steps,source:raw,equation:eq}
 }
 return {solve}
})();
if(typeof module!=='undefined')module.exports=MathInk
