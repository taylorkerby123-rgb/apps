/* Common Core math worksheet engine.
   Each generator returns {q: question HTML, a: answer text, t: answer type}.
   Answer types: num, frac, text, rem, pair, roots, expr, factor */
(function(){
  /* ---------- random + math helpers ---------- */
  function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  let R=Math.random;
  const ri=(a,b)=>Math.floor(R()*(b-a+1))+a;
  const pick=arr=>arr[Math.floor(R()*arr.length)];
  const nz=(a,b)=>{let v=0;while(v===0)v=ri(a,b);return v;};
  const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b];}return a||1;};
  const lcm=(a,b)=>Math.abs(a*b)/gcd(a,b);
  const M='−'; // display minus
  const n=x=>x<0?M+Math.abs(x):String(x);
  const p=x=>x<0?'('+M+Math.abs(x)+')':String(x);
  const fmt=x=>Number(x).toLocaleString('en-US',{maximumFractionDigits:6});
  const fr=(a,b)=>`<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  function simp(a,b){if(b<0){a=-a;b=-b;}const g=gcd(a,b);return [a/g,b/g];}
  const fstr=(a,b)=>{[a,b]=simp(a,b);return b===1?String(a):a+'/'+b;};
  const round=(x,d)=>Math.round(x*10**d)/10**d;
  const blank='<span class="blank"></span>';
  const term=(c,v,first)=>{ if(c===0) return ''; const s=c<0?(first?M:' '+M+' '):(first?'':' + '); const a=Math.abs(c); return s+(a===1&&v?'':a)+v; };
  const poly=(cs,vs)=>{let out='',first=true;cs.forEach((c,i)=>{const t=term(c,vs[i],first);if(t){out+=t;first=false;}});return out||'0';};

  /* ---------- standards ---------- */
  const S=[];
  const add=(code,grade,title,dir,gen,cols=3)=>S.push({code,grade,title,dir,gen,cols});

  // Kindergarten
  add('K.CC.C.7','K','Compare two numbers between 1 and 10','Write the greater number.',()=>{const a=ri(1,10);let b=ri(1,10);while(b===a)b=ri(1,10);return{q:`Which is greater: ${a} or ${b}? ${blank}`,a:String(Math.max(a,b)),t:'num'};},3);
  add('K.OA.A.4','K','Make 10','Find the number that makes 10.',()=>{const a=ri(1,9);return{q:`${a} + ${blank} = 10`,a:String(10-a),t:'num'};},4);
  add('K.OA.A.5','K','Add and subtract within 5','Solve.',()=>{if(R()<.5){const a=ri(0,5),b=ri(0,5-a);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(1,5),b=ri(0,a);return{q:`${a} ${M} ${b} = ${blank}`,a:String(a-b),t:'num'};},4);
  // Grade 1
  add('1.OA.C.6','1','Add and subtract within 20','Solve.',()=>{if(R()<.5){const a=ri(2,12),b=ri(1,20-a);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(6,20),b=ri(1,a);return{q:`${a} ${M} ${b} = ${blank}`,a:String(a-b),t:'num'};},4);
  add('1.OA.D.8','1','Find the unknown number','Find the missing number.',()=>{const a=ri(1,10),b=ri(1,10),c=a+b,k=ri(0,3);const qs=[`${a} + ${blank} = ${c}`,`${blank} + ${b} = ${c}`,`${c} ${M} ${blank} = ${b}`,`${blank} ${M} ${a} = ${b}`];const as=[b,a,a,c];return{q:qs[k],a:String(as[k]),t:'num'};},3);
  add('1.NBT.C.4','1','Add within 100','Add.',()=>{if(R()<.5){const a=ri(10,89),b=ri(1,9);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(10,89),b=ri(1,Math.floor((99-a)/10))*10;return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};},3);
  add('1.NBT.C.5','1','10 more and 10 less','Find 10 more or 10 less.',()=>{const a=ri(11,89);return R()<.5?{q:`10 more than ${a} is ${blank}`,a:String(a+10),t:'num'}:{q:`10 less than ${a} is ${blank}`,a:String(a-10),t:'num'};},2);
  // Grade 2
  add('2.OA.B.2','2','Fluently add and subtract within 20','Solve as fast as you can.',()=>{const a=ri(3,10),b=ri(2,10);return R()<.5?{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'}:{q:`${a+b} ${M} ${b} = ${blank}`,a:String(a),t:'num'};},4);
  add('2.NBT.A.1','2','Place value to 1,000','Write the number.',()=>{const h=ri(1,9),t=ri(0,9),o=ri(0,9);return R()<.5?{q:`${h} hundreds, ${t} tens, ${o} ones = ${blank}`,a:String(h*100+t*10+o),t:'num'}:{q:`What digit is in the tens place of ${h}${t}${o}? ${blank}`,a:String(t),t:'num'};},2);
  add('2.NBT.B.5','2','Add and subtract within 100','Solve.',()=>{if(R()<.5){const a=ri(15,70),b=ri(10,99-a);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(30,99),b=ri(11,a-5);return{q:`${a} ${M} ${b} = ${blank}`,a:String(a-b),t:'num'};},3);
  add('2.NBT.B.7','2','Add and subtract within 1,000','Solve.',()=>{if(R()<.5){const a=ri(100,700),b=ri(100,999-a);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(300,999),b=ri(100,a-50);return{q:`${a} ${M} ${b} = ${blank}`,a:String(a-b),t:'num'};},3);
  add('2.MD.C.8','2','Count money','How many cents?',()=>{const q=ri(0,3),d=ri(0,4),k=ri(0,3),pn=ri(0,4);const parts=[];if(q)parts.push(q+' quarter'+(q>1?'s':''));if(d)parts.push(d+' dime'+(d>1?'s':''));if(k)parts.push(k+' nickel'+(k>1?'s':''));parts.push(pn+' penn'+(pn===1?'y':'ies'));return{q:`${parts.join(', ')} = ${blank} ¢`,a:String(q*25+d*10+k*5+pn),t:'num'};},2);
  // Grade 3
  add('3.OA.C.7','3','Multiply and divide within 100','Solve.',()=>{const a=ri(2,10),b=ri(2,10);return R()<.6?{q:`${a} × ${b} = ${blank}`,a:String(a*b),t:'num'}:{q:`${a*b} ÷ ${a} = ${blank}`,a:String(b),t:'num'};},4);
  add('3.OA.A.4','3','Unknown in multiplication and division','Find the missing number.',()=>{const a=ri(2,10),b=ri(2,10),k=ri(0,2);const qs=[`${a} × ${blank} = ${a*b}`,`${blank} × ${b} = ${a*b}`,`${a*b} ÷ ${blank} = ${b}`];const as=[b,a,a];return{q:qs[k],a:String(as[k]),t:'num'};},3);
  add('3.NBT.A.1','3','Round to the nearest 10 or 100','Round each number.',()=>{const x=ri(101,989);return R()<.5?{q:`Round ${x} to the nearest 10: ${blank}`,a:String(Math.round(x/10)*10),t:'num'}:{q:`Round ${x} to the nearest 100: ${blank}`,a:String(Math.round(x/100)*100),t:'num'};},2);
  add('3.NBT.A.2','3','Add and subtract within 1,000 (regrouping)','Solve.',()=>{if(R()<.5){const a=ri(158,689),b=ri(147,999-a);return{q:`${a} + ${b} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(402,999),b=ri(158,a-30);return{q:`${a} ${M} ${b} = ${blank}`,a:String(a-b),t:'num'};},3);
  add('3.NBT.A.3','3','Multiply by multiples of 10','Multiply.',()=>{const a=ri(2,9),b=ri(2,9)*10;return{q:`${a} × ${b} = ${blank}`,a:String(a*b),t:'num'};},4);
  add('3.NF.A.3d','3','Compare fractions (same numerator or denominator)','Write &lt;, &gt;, or =.',()=>{let a,b,c,d;if(R()<.5){d=b=ri(3,12);a=ri(1,b-1);c=ri(1,b-1);}else{a=c=ri(1,4);b=ri(a+1,12);d=ri(a+1,12);}const v=a/b-c/d;return{q:`${fr(a,b)} ${blank} ${fr(c,d)}`,a:v>0?'>':v<0?'<':'=',t:'text'};},4);
  add('3.MD.C.7','3','Area of rectangles','Find the area.',()=>{const a=ri(2,12),b=ri(2,12);return{q:`A rectangle is ${a} units long and ${b} units wide. Area = ${blank} square units`,a:String(a*b),t:'num'};},2);
  add('3.MD.D.8','3','Perimeter of rectangles','Find the perimeter.',()=>{const a=ri(2,20),b=ri(2,20);return{q:`A rectangle has sides of ${a} cm and ${b} cm. Perimeter = ${blank} cm`,a:String(2*(a+b)),t:'num'};},2);
  // Grade 4
  add('4.OA.B.4','4','Prime or composite','Write prime or composite.',()=>{const x=ri(2,99);let pr=x>1;for(let i=2;i*i<=x;i++)if(x%i===0)pr=false;return{q:`${x} is ${blank}`,a:pr?'prime':'composite',t:'text'};},3);
  add('4.NBT.A.3','4','Round multi-digit numbers','Round each number.',()=>{const x=ri(1000,99999);const pl=pick([[10,'ten'],[100,'hundred'],[1000,'thousand']]);return{q:`Round ${fmt(x)} to the nearest ${pl[1]}: ${blank}`,a:String(Math.round(x/pl[0])*pl[0]),t:'num'};},2);
  add('4.NBT.B.4','4','Add and subtract multi-digit numbers','Solve.',()=>{if(R()<.5){const a=ri(1000,59999),b=ri(1000,39999);return{q:`${fmt(a)} + ${fmt(b)} = ${blank}`,a:String(a+b),t:'num'};}const a=ri(5000,99999),b=ri(1000,a-100);return{q:`${fmt(a)} ${M} ${fmt(b)} = ${blank}`,a:String(a-b),t:'num'};},2);
  add('4.NBT.B.5','4','Multiply (4-digit by 1-digit, 2-digit by 2-digit)','Multiply.',()=>{if(R()<.5){const a=ri(1000,9999),b=ri(2,9);return{q:`${fmt(a)} × ${b} = ${blank}`,a:String(a*b),t:'num'};}const a=ri(11,99),b=ri(11,99);return{q:`${a} × ${b} = ${blank}`,a:String(a*b),t:'num'};},3);
  add('4.NBT.B.6','4','Divide with remainders','Divide. Write remainders as R (example: 12 R 3).',()=>{const b=ri(2,9),q=ri(12,999),r=ri(0,b-1);const a=b*q+r;return{q:`${fmt(a)} ÷ ${b} = ${blank}`,a:r?`${q} R ${r}`:String(q),t:'rem'};},3);
  add('4.NF.A.1','4','Equivalent fractions','Find the missing number.',()=>{const b=ri(2,9),a=ri(1,b-1),k=ri(2,6);return R()<.5?{q:`${fr(a,b)} = ${fr('?',b*k)} &nbsp; ? = ${blank}`,a:String(a*k),t:'num'}:{q:`${fr(a*k,b*k)} = ${fr(a,'?')} &nbsp; ? = ${blank}`,a:String(b),t:'num'};},3);
  add('4.NF.A.2','4','Compare fractions with different denominators','Write &lt;, &gt;, or =.',()=>{const b=pick([2,3,4,5,6,8,10,12]),d=pick([2,3,4,5,6,8,10,12]);const a=ri(1,b-1),c=ri(1,d-1);const v=a*d-c*b;return{q:`${fr(a,b)} ${blank} ${fr(c,d)}`,a:v>0?'>':v<0?'<':'=',t:'text'};},4);
  add('4.NF.B.3','4','Add and subtract fractions (like denominators)','Solve. Simplify if you can.',()=>{const d=ri(3,12);if(R()<.5){const a=ri(1,d-1),b=ri(1,d-1);return{q:`${fr(a,d)} + ${fr(b,d)} = ${blank}`,a:fstr(a+b,d),t:'frac'};}const a=ri(2,d),b=ri(1,a-1);return{q:`${fr(a,d)} ${M} ${fr(b,d)} = ${blank}`,a:fstr(a-b,d),t:'frac'};},3);
  add('4.NF.B.4','4','Multiply a fraction by a whole number','Multiply. Simplify if you can.',()=>{const d=ri(2,12),a=ri(1,d-1),w=ri(2,9);return{q:`${w} × ${fr(a,d)} = ${blank}`,a:fstr(w*a,d),t:'frac'};},3);
  add('4.NF.C.6','4','Decimal notation for fractions','Write each fraction as a decimal.',()=>R()<.5?(()=>{const a=ri(1,9);return{q:`${fr(a,10)} = ${blank}`,a:String(a/10),t:'num'};})():(()=>{const a=ri(1,99);return{q:`${fr(a,100)} = ${blank}`,a:String(round(a/100,2)),t:'num'};})(),4);
  // Grade 5
  add('5.OA.A.1','5','Expressions with parentheses and brackets','Evaluate.',()=>{const a=ri(2,9),b=ri(2,9),c=ri(2,9),d=ri(1,5);const k=ri(0,2);if(k===0)return{q:`(${a} + ${b}) × ${c} = ${blank}`,a:String((a+b)*c),t:'num'};if(k===1)return{q:`${a} × (${b+c} ${M} ${c}) + ${d} = ${blank}`,a:String(a*b+d),t:'num'};return{q:`[${a} + (${b} × ${c})] ${M} ${d} = ${blank}`,a:String(a+b*c-d),t:'num'};},2);
  add('5.NBT.B.5','5','Multiply multi-digit whole numbers','Multiply.',()=>{const a=ri(100,9999),b=ri(12,99);return{q:`${fmt(a)} × ${b} = ${blank}`,a:String(a*b),t:'num'};},3);
  add('5.NBT.B.6','5','Divide by 2-digit divisors','Divide.',()=>{const b=ri(11,99),q=ri(12,99);return{q:`${fmt(b*q)} ÷ ${b} = ${blank}`,a:String(q),t:'num'};},3);
  add('5.NBT.B.7','5','Add, subtract, multiply, divide decimals','Solve.',()=>{const k=ri(0,3);const a=ri(100,9999)/100,b=ri(10,999)/100;if(k===0)return{q:`${a} + ${b} = ${blank}`,a:String(round(a+b,2)),t:'num'};if(k===1){const x=Math.max(a,b),y=Math.min(a,b);return{q:`${x} ${M} ${y} = ${blank}`,a:String(round(x-y,2)),t:'num'};}if(k===2){const x=ri(11,99)/10,y=ri(2,9);return{q:`${x} × ${y} = ${blank}`,a:String(round(x*y,2)),t:'num'};}const y=ri(2,9),q=ri(11,99)/10;return{q:`${round(q*y,2)} ÷ ${y} = ${blank}`,a:String(q),t:'num'};},3);
  add('5.NF.A.1','5','Add and subtract fractions (unlike denominators)','Solve. Simplify your answer.',()=>{const b=pick([2,3,4,5,6,8,10,12]);let d=pick([2,3,4,5,6,8,10,12]);while(d===b)d=pick([2,3,4,6,8,10,12]);const a=ri(1,b-1),c=ri(1,d-1);if(R()<.5||a*d<c*b)return{q:`${fr(a,b)} + ${fr(c,d)} = ${blank}`,a:fstr(a*d+c*b,b*d),t:'frac'};return{q:`${fr(a,b)} ${M} ${fr(c,d)} = ${blank}`,a:fstr(a*d-c*b,b*d),t:'frac'};},3);
  add('5.NF.B.4','5','Multiply fractions','Multiply. Simplify your answer.',()=>{const b=ri(2,10),d=ri(2,10),a=ri(1,b-1),c=ri(1,d-1);return{q:`${fr(a,b)} × ${fr(c,d)} = ${blank}`,a:fstr(a*c,b*d),t:'frac'};},3);
  add('5.NF.B.7','5','Divide unit fractions and whole numbers','Divide. Simplify your answer.',()=>{const d=ri(2,10),w=ri(2,9);return R()<.5?{q:`${fr(1,d)} ÷ ${w} = ${blank}`,a:fstr(1,d*w),t:'frac'}:{q:`${w} ÷ ${fr(1,d)} = ${blank}`,a:String(w*d),t:'frac'};},3);
  add('5.MD.C.5','5','Volume of rectangular prisms','Find the volume.',()=>{const a=ri(2,12),b=ri(2,12),c=ri(2,12);return{q:`A box is ${a} in. long, ${b} in. wide, and ${c} in. tall. Volume = ${blank} cubic inches`,a:String(a*b*c),t:'num'};},2);
  // Grade 6
  add('6.NS.A.1','6','Divide fractions by fractions','Divide. Simplify your answer.',()=>{const b=ri(2,10),d=ri(2,10),a=ri(1,9),c=ri(1,d-1);return{q:`${fr(a,b)} ÷ ${fr(c,d)} = ${blank}`,a:fstr(a*d,b*c),t:'frac'};},3);
  add('6.NS.B.2','6','Divide multi-digit numbers','Divide.',()=>{const b=ri(12,99),q=ri(101,999);return{q:`${fmt(b*q)} ÷ ${b} = ${blank}`,a:String(q),t:'num'};},3);
  add('6.NS.B.3','6','Operations with multi-digit decimals','Solve.',()=>{const k=ri(0,3);const a=ri(1000,99999)/1000,b=ri(100,9999)/1000;if(k===0)return{q:`${a} + ${b} = ${blank}`,a:String(round(a+b,3)),t:'num'};if(k===1){const x=Math.max(a,b),y=Math.min(a,b);return{q:`${x} ${M} ${y} = ${blank}`,a:String(round(x-y,3)),t:'num'};}if(k===2){const x=ri(11,999)/100,y=ri(11,99)/10;return{q:`${x} × ${y} = ${blank}`,a:String(round(x*y,3)),t:'num'};}const y=ri(2,25)/10,q=ri(11,99)/10;return{q:`${round(q*y,2)} ÷ ${y} = ${blank}`,a:String(q),t:'num'};},3);
  add('6.NS.B.4','6','Greatest common factor and least common multiple','Find the GCF or LCM.',()=>{if(R()<.5){const g=ri(2,12),a=g*ri(1,9),b=g*ri(1,9);return{q:`GCF of ${a} and ${b} = ${blank}`,a:String(gcd(a,b)),t:'num'};}const a=ri(2,12),b=ri(2,12);return{q:`LCM of ${a} and ${b} = ${blank}`,a:String(lcm(a,b)),t:'num'};},2);
  add('6.NS.C.7','6','Absolute value and ordering integers','Solve.',()=>{if(R()<.5){const a=nz(-50,50);return{q:`|${n(a)}| = ${blank}`,a:String(Math.abs(a)),t:'num'};}const a=ri(-20,20);let b=ri(-20,20);while(b===a)b=ri(-20,20);return{q:`${n(a)} ${blank} ${n(b)} &nbsp;(write &lt; or &gt;)`,a:a>b?'>':'<',t:'text'};},3);
  add('6.EE.A.1','6','Whole-number exponents','Evaluate.',()=>{const b=ri(2,10),e=b>5?2:ri(2,4);return{q:`${b}<sup>${e}</sup> = ${blank}`,a:String(b**e),t:'num'};},4);
  add('6.EE.A.2c','6','Evaluate expressions','Evaluate each expression.',()=>{const x=ri(1,9),a=ri(2,9),b=ri(1,20);const k=ri(0,2);if(k===0)return{q:`${a}x + ${b} when x = ${x}: ${blank}`,a:String(a*x+b),t:'num'};if(k===1)return{q:`x<sup>2</sup> ${M} ${b%x||1} when x = ${x}: ${blank}`,a:String(x*x-(b%x||1)),t:'num'};return{q:`${a}(x + ${b}) when x = ${x}: ${blank}`,a:String(a*(x+b)),t:'num'};},2);
  add('6.EE.B.7','6','Solve one-step equations','Solve for x.',()=>{const x=ri(1,20),a=ri(2,12),k=ri(0,3);if(k===0)return{q:`x + ${a} = ${x+a}`,a:String(x),t:'num'};if(k===1)return{q:`x ${M} ${a} = ${x}`,a:String(x+a),t:'num'};if(k===2)return{q:`${a}x = ${a*x}`,a:String(x),t:'num'};return{q:`${fr('x',a)} = ${x}`,a:String(x*a),t:'num'};},3);
  add('6.RP.A.3b','6','Unit rates','Find the unit rate.',()=>{const u=ri(2,15),k=ri(2,9);const ctx=pick([[`${u*k} miles in ${k} hours`,'miles per hour'],[`$${u*k} for ${k} tickets`,'dollars per ticket'],[`${u*k} pages in ${k} days`,'pages per day'],[`${u*k} words in ${k} minutes`,'words per minute']]);return{q:`${ctx[0]} = ${blank} ${ctx[1]}`,a:String(u),t:'num'};},2);
  add('6.RP.A.3c','6','Percent of a number','Find the percent.',()=>{const pc=pick([5,10,15,20,25,30,40,50,60,75,80]),x=ri(2,40)*(pc%10?4:5);return{q:`${pc}% of ${x} = ${blank}`,a:String(round(pc*x/100,2)),t:'num'};},3);
  // Grade 7
  add('7.NS.A.1','7','Add and subtract integers','Solve.',()=>{const a=nz(-20,20),b=nz(-20,20);return R()<.5?{q:`${n(a)} + ${p(b)} = ${blank}`,a:String(a+b),t:'num'}:{q:`${n(a)} ${M} ${p(b)} = ${blank}`,a:String(a-b),t:'num'};},3);
  add('7.NS.A.2','7','Multiply and divide integers','Solve.',()=>{const a=nz(-12,12),b=nz(-12,12);return R()<.5?{q:`${n(a)} × ${p(b)} = ${blank}`,a:String(a*b),t:'num'}:{q:`${n(a*b)} ÷ ${p(b)} = ${blank}`,a:String(a),t:'num'};},3);
  add('7.EE.A.1','7','Simplify linear expressions','Simplify. Example answer: 5x + 3',()=>{const k=ri(0,1);if(k===0){const a=nz(-9,9),b=nz(-9,9),c=nz(-9,9),d=nz(-9,9);return{q:`${poly([a,c],['x',''])} + ${p(b)}x + ${p(d)}`,a:poly([a+b,c+d],['x','']).replace(/−/g,'-'),t:'expr'};}const m=nz(-6,6),a=nz(-9,9),b=nz(-9,9),c=nz(-5,5);return{q:`${n(m)}(${poly([a,b],['x',''])}) + ${p(c)}x`,a:poly([m*a+c,m*b],['x','']).replace(/−/g,'-'),t:'expr'};},2);
  add('7.EE.B.4a','7','Solve two-step equations','Solve for x.',()=>{const x=nz(-12,12),a=nz(-9,9),b=nz(-20,20);return{q:`${poly([a,b],['x',''])} = ${n(a*x+b)}`,a:String(x),t:'num'};},3);
  add('7.RP.A.3','7','Percent problems (tax, tip, discount, change)','Solve. Round to the nearest cent.',()=>{const k=ri(0,3),pr=ri(10,200)+pick([0,.5,.99,.25]);if(k===0){const t=pick([6,7,8,8.5,9]);return{q:`A $${pr.toFixed(2)} item with ${t}% sales tax costs $${blank}`,a:(Math.round(pr*(1+t/100)*100)/100).toFixed(2),t:'num'};}if(k===1){const t=pick([15,18,20,25]);return{q:`A ${t}% tip on a $${pr.toFixed(2)} bill is $${blank}`,a:(Math.round(pr*t)/100).toFixed(2),t:'num'};}if(k===2){const t=pick([10,15,20,25,30,40]);return{q:`A $${pr.toFixed(2)} jacket is ${t}% off. Sale price: $${blank}`,a:(Math.round(pr*(100-t))/100).toFixed(2),t:'num'};}const a=ri(2,40)*5,c=pick([10,20,25,40,50,-10,-20,-25]);return{q:`A value changes from ${a} to ${round(a*(1+c/100),2)}. Percent change: ${blank}%`,a:String(c),t:'num'};},2);
  add('7.G.B.4','7','Area and circumference of circles','Use π ≈ 3.14. Round to the nearest hundredth.',()=>{const r=ri(1,15);return R()<.5?{q:`Circle with radius ${r} cm. Area = ${blank} cm²`,a:String(round(3.14*r*r,2)),t:'num'}:{q:`Circle with diameter ${2*r} in. Circumference = ${blank} in.`,a:String(round(3.14*2*r,2)),t:'num'};},2);
  // Grade 8
  add('8.EE.A.1','8','Properties of integer exponents','Write the missing exponent.',()=>{const b=ri(2,9),m=ri(2,9),k=ri(2,8),c=ri(0,2);if(c===0)return{q:`${b}<sup>${m}</sup> · ${b}<sup>${k}</sup> = ${b}<sup>?</sup> &nbsp; ? = ${blank}`,a:String(m+k),t:'num'};if(c===1){const hi=m+k;return{q:`${b}<sup>${hi}</sup> ÷ ${b}<sup>${k}</sup> = ${b}<sup>?</sup> &nbsp; ? = ${blank}`,a:String(m),t:'num'};}return{q:`(${b}<sup>${m}</sup>)<sup>${k}</sup> = ${b}<sup>?</sup> &nbsp; ? = ${blank}`,a:String(m*k),t:'num'};},2);
  add('8.EE.A.2','8','Square roots and cube roots','Evaluate.',()=>R()<.6?(()=>{const x=ri(1,15);return{q:`√${x*x} = ${blank}`,a:String(x),t:'num'};})():(()=>{const x=ri(1,10);return{q:`∛${x**3} = ${blank}`,a:String(x),t:'num'};})(),4);
  add('8.EE.C.7','8','Multi-step equations (variables on both sides)','Solve for x.',()=>{const x=nz(-10,10);let a=nz(-9,9),c=nz(-9,9);while(a===c)c=nz(-9,9);const b=ri(-20,20),d=a*x+b-c*x;return{q:`${poly([a,b],['x',''])} = ${poly([c,d],['x',''])}`,a:String(x),t:'num'};},2);
  add('8.EE.C.8','8','Systems of two linear equations','Solve. Write the answer as (x, y).',()=>{const x=ri(-8,8),y=ri(-8,8);let a=nz(-5,5),b=nz(-5,5),c=nz(-5,5),d=nz(-5,5);while(a*d-b*c===0)d=nz(-5,5);return{q:`${poly([a,b],['x','y'])} = ${n(a*x+b*y)}<br>${poly([c,d],['x','y'])} = ${n(c*x+d*y)}`,a:`(${x}, ${y})`,t:'pair'};},2);
  add('8.F.B.4','8','Slope from two points','Find the slope. Simplify fractions.',()=>{const x1=ri(-9,9),y1=ri(-9,9);let x2=ri(-9,9);while(x2===x1)x2=ri(-9,9);const y2=ri(-9,9);return{q:`(${n(x1)}, ${n(y1)}) and (${n(x2)}, ${n(y2)}): slope = ${blank}`,a:fstr(y2-y1,x2-x1),t:'frac'};},2);
  add('8.G.B.7','8','Pythagorean theorem','Find the missing side.',()=>{const t=pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25],[6,8,10],[9,12,15],[12,16,20],[20,21,29],[9,40,41]]);return R()<.5?{q:`Legs ${t[0]} and ${t[1]}. Hypotenuse = ${blank}`,a:String(t[2]),t:'num'}:{q:`Leg ${t[0]}, hypotenuse ${t[2]}. Other leg = ${blank}`,a:String(t[1]),t:'num'};},2);
  // High school
  add('HSA.APR.A.1','HS','Add, subtract, and multiply polynomials','Simplify. Example answer: 2x^2 - 3x + 1',()=>{const k=ri(0,2);const a=nz(-6,6),b=nz(-9,9),c=nz(-9,9),d=nz(-6,6),e=nz(-9,9),f=nz(-9,9);if(k===0)return{q:`(${poly([a,b,c],['x²','x',''])}) + (${poly([d,e,f],['x²','x',''])})`,a:poly([a+d,b+e,c+f],['x^2','x','']).replace(/−/g,'-'),t:'expr'};if(k===1)return{q:`(${poly([a,b,c],['x²','x',''])}) ${M} (${poly([d,e,f],['x²','x',''])})`,a:poly([a-d,b-e,c-f],['x^2','x','']).replace(/−/g,'-'),t:'expr'};const p1=nz(-4,4),q1=nz(-9,9),p2=nz(-4,4),q2=nz(-9,9);return{q:`(${poly([p1,q1],['x',''])})(${poly([p2,q2],['x',''])})`,a:poly([p1*p2,p1*q2+q1*p2,q1*q2],['x^2','x','']).replace(/−/g,'-'),t:'expr'};},2);
  add('HSA.SSE.A.2','HS','Factor quadratic trinomials','Factor completely. Example answer: (x + 2)(x - 5)',()=>{const r=nz(-9,9),s=nz(-9,9);const b=r+s,c=r*s;const f=v=>v<0?`(x - ${-v})`:`(x + ${v})`;return{q:poly([1,b,c],['x²','x','']),a:f(r)+f(s),t:'factor'};},2);
  add('HSA.REI.B.4b','HS','Solve quadratics by factoring','Solve. Write both solutions separated by a comma.',()=>{const r=ri(-9,9),s=ri(-9,9);return{q:`${poly([1,-(r+s),r*s],['x²','x',''])} = 0`,a:r===s?String(r):`${Math.min(r,s)}, ${Math.max(r,s)}`,t:'roots'};},2);
  add('HSF.IF.A.2','HS','Evaluate functions','Evaluate.',()=>{const a=nz(-4,4),b=ri(-9,9),c=ri(-9,9),x=ri(-5,5);return{q:`f(x) = ${poly([a,b,c],['x²','x',''])}. f(${n(x)}) = ${blank}`,a:String(a*x*x+b*x+c),t:'num'};},2);

  const GRADES=['K','1','2','3','4','5','6','7','8','HS'];
  const GRADE_NAMES={K:'Kindergarten','1':'Grade 1','2':'Grade 2','3':'Grade 3','4':'Grade 4','5':'Grade 5','6':'Grade 6','7':'Grade 7','8':'Grade 8',HS:'High School Algebra'};
  const byCode=c=>S.find(s=>s.code===c);

  /* ---------- build ---------- */
  function build({codes,count=20,seed,title,mix=true}){
    seed = seed || Math.floor(Math.random()*1e9);
    R = rng(seed);
    const stds=codes.map(byCode).filter(Boolean);
    if(!stds.length) return null;
    const problems=[]; const seen=new Set(); let guard=0;
    const orgs=stds.filter(x=>x.prompts), gens=stds.filter(x=>!x.prompts);
    orgs.forEach(o=>o.prompts.forEach(t=>problems.push({q:t,a:'',t:'open',std:o.code})));
    while(gens.length && problems.length<count+(orgs.reduce((n,o)=>n+o.prompts.length,0)) && guard<count*40){
      guard++;
      const s=gens[problems.length%gens.length];
      const pr=s.gen();
      if(seen.has(pr.q)&&guard<count*30) continue;
      seen.add(pr.q); problems.push({...pr,std:s.code});
    }
    if(mix && gens.length>1 && !orgs.length){for(let i=problems.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[problems[i],problems[j]]=[problems[j],problems[i]];}}
    R=Math.random;
    const dirs=[...new Set(stds.map(s=>s.dir))];
    const subject=stds[0].subject||'math';
    return {seed,subject,title:title||stds.map(s=>s.title).join(' + '),codes:stds.map(s=>s.code),grade:stds[0].grade,directions:stds.length===1?dirs[0]:(subject==='math'?'Solve each problem. Show your work.':'Answer each question.'),cols:Math.min(...stds.map(s=>s.cols)),problems};
  }

  /* Pictures sent from Kneebone, Calcupix, or Be Sharp (saved as SVG with numbered blank labels). */
  const figs=ws=>(ws.visuals||[]).map(v=>`<figure class="ws-fig">${v.svg}</figure>`).join('');
  /* Turn a picture's numbered labels into fill-in problems, placed first */
  function addVisuals(ws,vis){
    if(!ws||!vis||!vis.length) return ws;
    const many=vis.length>1, extra=[];
    vis.forEach((v,vi)=>(v.key||[]).forEach((lab,j)=>{const kl=(v.keyLabel&&v.keyLabel[j])||('Label '+(j+1));const m=kl.match(/^(\D+?)\s*(\d+)$/);extra.push({q:`${many?`Picture ${vi+1}, `:''}${m?`${many?m[1].toLowerCase():m[1]} <b>${m[2]}</b>`:UI.esc(kl)}: <span class="blank"></span>`,a:lab,t:'words',std:'picture'})}));
    ws.visuals=vis.map(v=>({svg:v.svg,title:v.title||'',app:v.app||''}));
    ws.problems=[...extra,...ws.problems];
    return ws;
  }
  /* teacher-written headings and text, shown before problem i (or at the end) */
  const nl2br=t=>UI.esc(t).replace(/\n/g,'<br>');
  function blocks(ws,i,edit){return (ws.blocks||[]).filter(b=>b.at===i).map(b=>`<div class="ws-blk ws-blk-${b.kind}${edit?' ws-own':''}"${edit?` data-cid="${b._cid}"`:''} style="grid-column:1/-1">${edit?`<span class="ws-cb no-print"><button data-cedit="${b._cid}">Edit</button><button data-cdel="${b._cid}">Remove</button></span>`:''}${b.kind==='heading'?`<h3>${UI.esc(b.text)}</h3>`:b.kind==='diagram'?`<figure class="ws-fig">${b.svg||''}</figure>${b.text?`<p class="ws-cap">${nl2br(b.text)}</p>`:''}`:`<p>${nl2br(b.text)}</p>`}</div>`).join('')}
  /* Insert the teacher's own questions, text, and headings. Each item is anchored before base problem k
     (picture and generated problems), or at the end. Questions become regular problems so they print,
     assign, and grade like the rest; text and headings sit between problems without a number. */
  function applyCustom(ws,items){
    if(!ws) return ws; const base=ws.problems.map((p,k)=>Object.assign({},p,{_base:k})); const out=[],blk=[];
    const at=k=>(items||[]).filter(c=>(k<base.length?c.at===k:(c.at==null||c.at>=base.length)));
    for(let k=0;k<=base.length;k++){
      at(k).forEach(c=>{
        const ownQ=(text,answer,alt,id)=>{const ans=String(answer||'').trim(),all=[ans,...String(alt||'').split(',').map(x=>x.trim()).filter(Boolean)].filter(Boolean).join('|');const num=ans&&/^-?\d+(\.\d+)?(\/\d+)?°?$|^-?\d+\s+\d+\/\d+$/.test(ans);
          return {q:nl2br(text)+(all?' <span class="blank"></span>':''),a:all,t:all?(num?'num':'words'):'open',wide:true,std:'custom',_cid:id};};
        if(c.kind==='diagram'){ if(!c.vis) return; blk.push({at:out.length,kind:'diagram',svg:c.vis.svg,text:c.caption||'',_cid:c.id});
          if(c.labels!==false)(c.vis.key||[]).forEach((lab,j)=>{const kl=(c.vis.keyLabel&&c.vis.keyLabel[j])||('Label '+(j+1));const m=kl.match(/^(\D+?)\s*(\d+)$/);out.push({q:`${m?`${m[1]} <b>${m[2]}</b>`:UI.esc(kl)}: <span class="blank"></span>`,a:lab,t:'words',std:'picture',_cid:c.id})});
          (c.qs||[]).filter(x=>x.text&&x.text.trim()).forEach(x=>out.push(ownQ(x.text,x.answer,x.alt,c.id)));
          return; }
        if(c.kind==='q'){const ans=String(c.answer||'').trim(),alt=String(c.alt||'').split(',').map(x=>x.trim()).filter(Boolean);const all=[ans,...alt].filter(Boolean).join('|');
          const num=ans&&/^-?\d+(\.\d+)?(\/\d+)?$|^-?\d+\s+\d+\/\d+$/.test(ans);
          out.push({q:nl2br(c.text)+(all?' <span class="blank"></span>':''),a:all,t:all?(num?'num':'words'):'open',wide:true,std:'custom',_cid:c.id});}
        else blk.push({at:out.length,kind:c.kind,text:c.text,_cid:c.id}); });
      if(k<base.length) out.push(base[k]);
    }
    ws.problems=out; ws.blocks=blk; return ws;
  }
  function render(ws,{key=false,name=true,cols,showStd=true,work=false,edit=false}={}){
    if(!ws) return '';
    const c=cols||ws.cols;
    const ed=(pr)=>edit?(pr._cid?`<span class="ws-cb no-print"><button data-cedit="${pr._cid}">Edit</button><button data-cdel="${pr._cid}">Remove</button></span>`:(pr._base!=null?`<button class="ws-ins no-print" data-ins="${pr._base}" title="Add a question, text, or diagram before this one">+ Add here</button>`:'')):'';
    const da=pr=>edit?(pr._cid?` data-cid="${pr._cid}"`:` data-base="${pr._base}"`):'';
    const probs=ws.problems.map((pr,i)=>blocks(ws,i,edit)+(pr.t==='open'?`<div class="prob${pr._cid?' ws-own':''}"${da(pr)} style="grid-column:1/-1">${ed(pr)}<span class="num">${i+1}.</span><div class="q"><b>${pr.q}</b><div class="lines"><span></span><span></span><span></span></div></div></div>`:`<div class="prob${pr._cid?' ws-own':''}"${da(pr)}${pr.wide?' style="grid-column:1/-1"':''}>${ed(pr)}<span class="num">${i+1}.</span><div class="q">${pr.q}${work?'<div class="work"></div>':''}</div></div>`)).join('')+blocks(ws,ws.problems.length,edit)
      +(edit?`<div class="ws-insend no-print" style="grid-column:1/-1"><button class="ws-ins on" data-ins="end">+ Add a question, text, or diagram at the end</button></div>`:'');
    return `<div class="sheet">
      <h2>${UI.esc(ws.title)}</h2>
      ${name?`<div class="nl"><span>Name:</span><span style="flex:.5">Date:</span><span style="flex:.4">Score:</span></div>`:''}
      ${showStd&&ws.codes.length?`<div class="std">Common Core: ${ws.codes.join(', ')} · ${GRADE_NAMES[ws.grade]||''}</div>`:''}
      <div class="dir">${ws.directions}</div>
      ${figs(ws)}
      <div class="probs" style="grid-template-columns:repeat(${c},1fr)">${probs}</div>
      ${key&&ws.problems.some(p=>p.t!=='open')?`<div class="akey"><h3>Answer key</h3><ol>${ws.problems.map(pr=>`<li>${pr.t==='open'?'(teacher scored)':UI.esc(pr.a.split('|')[0])}</li>`).join('')}</ol></div>`:''}
      <div class="tiny" style="margin-top:22px;color:#888">ateyourhomework.com · Worksheet #${ws.seed}</div>
    </div>`;
  }

  /* Digital workbook page: the printed sheet with typing boxes in place of the blanks.
     opts: answers {i:value}, results {i:true/false}, locked, name, showKey */
  function renderDigital(ws,{answers={},results=null,locked=false,name='',showKey=false}={}){
    const box=(i)=>{const v=answers[i]!=null?UI.esc(answers[i]):'';const r=results?results[i]:null;
      return `<input class="wb-in ${r===true?'ok':r===false?'bad':''}" data-p="${i}" value="${v}" ${locked?'disabled':''} autocomplete="off" spellcheck="false" aria-label="Answer ${i+1}">`;};
    const probs=ws.problems.map((pr,i)=>blocks(ws,i,false)+(()=>{
      if(pr.t==='open'){const v=answers[i]!=null?UI.esc(answers[i]):'';return `<div class="prob wb-prob" style="grid-column:1/-1"><span class="num">${i+1}.</span><div class="q"><b>${pr.q}</b><textarea class="wb-in wb-open" data-p="${i}" ${locked?'disabled':''} aria-label="Answer ${i+1}">${v}</textarea></div></div>`;}
      let q=pr.q; const hasBlank=q.includes('<span class="blank"></span>');
      q=hasBlank?q.replace('<span class="blank"></span>',box(i)):q+`<div class="wb-ans">Answer: ${box(i)}</div>`;
      const r=results?results[i]:null;
      return `<div class="prob wb-prob"${pr.wide?' style="grid-column:1/-1"':''}><span class="num">${i+1}.</span><div class="q">${q}${r===false&&showKey?`<div class="wb-key">Answer: ${UI.esc(pr.a)}</div>`:''}</div>${r===true?'<span class="wb-mark ok">✓</span>':r===false?'<span class="wb-mark bad">✗</span>':''}</div>`;
    })()).join('')+blocks(ws,ws.problems.length,false);
    return `<div class="sheet wb">
      <h2>${UI.esc(ws.title)}</h2>
      <div class="nl"><span>Name: <b>${UI.esc(name)}</b></span><span style="flex:.5">Date: <b>${new Date().toLocaleDateString()}</b></span></div>
      ${ws.codes.length?`<div class="std">Common Core: ${ws.codes.join(', ')} · ${GRADE_NAMES[ws.grade]||('Grade '+ws.grade)}</div>`:''}
      <div class="dir">${ws.directions} ${(ws.subject||'math')==='math'?'<span class="wb-tip">Type fractions like 3/4 or 1 3/4, and remainders like 12 R 3.</span>':''}</div>
      ${figs(ws)}
      <div class="probs" style="grid-template-columns:repeat(${Math.min(ws.cols,2)},1fr)">${probs}</div>
    </div>`;
  }
  const readDigital=el=>{const a={};el.querySelectorAll('.wb-in').forEach(i=>{if(i.value.trim())a[i.dataset.p]=i.value.trim();});return a;};

  /* ---------- answer checking ---------- */
  const clean=s=>String(s||'').trim().toLowerCase().replace(/[−–—]/g,'-').replace(/[$,%¢°]/g,'').replace(/\s+/g,' ');
  function parseFrac(s){
    s=clean(s).replace(/\s*\/\s*/g,'/');
    let m=s.match(/^(-?\d+)\s+(\d+)\/(\d+)$/); if(m){const w=+m[1],a=+m[2],b=+m[3];return w<0?w-a/b:w+a/b;}
    m=s.match(/^(-?\d+)\/(-?\d+)$/); if(m) return +m[2]===0?NaN:+m[1]/+m[2];
    if(/^-?\d*\.?\d+$/.test(s)) return parseFloat(s);
    return NaN;
  }
  function evalExpr(s,x){
    s=clean(s).replace(/·|×/g,'*').replace(/\s/g,'').replace(/²/g,'^2');
    if(!/^[0-9x+\-*/^().]+$/.test(s)) return NaN;
    s=s.replace(/(x|\d+(?:\.\d+)?)\^(\d+)/g,'($1**$2)');
    if(s.includes('^')) return NaN;
    s=s.replace(/(\d|x|\))(?=x|\()/g,'$1*');
    try{ /* whitelisted characters only */ return Function('x','return ('+s+')')(x);}catch(e){return NaN;}
  }
  const nums=s=>(String(s||'').replace(/[−–—]/g,'-').replace(/,/g,' ').match(/-?\d*\.?\d+/g)||[]).map(Number);
  function check(given,ans,t){
    const g=clean(given); if(!g) return false;
    const norm=x=>String(x||'').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').trim().replace(/\s+/g,' ');
    switch(t){
      case 'open': return null;
      case 'words': {const g2=norm(given).toLowerCase().replace(/[.!]+$/,'');return String(ans).split('|').some(x=>norm(x).toLowerCase()===g2);}
      case 'exact': return String(ans).split('|').some(x=>norm(x)===norm(given));
      case 'num': {const a=parseFrac(ans),b=parseFrac(g); return !isNaN(b)&&Math.abs(a-b)<1e-6+Math.abs(a)*1e-9 || (Math.abs(a-b)<0.006 && String(ans).includes('.'));}
      case 'frac': {const a=parseFrac(ans),b=parseFrac(g); return !isNaN(b)&&Math.abs(a-b)<1e-9;}
      case 'text': return g.replace(/\s/g,'')===clean(ans).replace(/\s/g,'');
      case 'rem': return g.replace(/\s|remainder/g,'r').replace(/r+/g,'r')===clean(ans).replace(/\s/g,'').replace(/r+/g,'r') || g.replace(/\s/g,'')===clean(ans).replace(/\s/g,'');
      case 'pair': {const a=nums(ans),b=nums(given);return b.length===2&&a[0]===b[0]&&a[1]===b[1];}
      case 'roots': {const a=[...new Set(nums(ans))].sort((x,y)=>x-y),b=[...new Set(nums(given))].sort((x,y)=>x-y);return a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);}
      case 'expr': case 'factor': {
        if(t==='factor'&&!/\)\s*\(/.test(g)) return false;
        return [-2,0.5,1,3,7].every(x=>{const a=evalExpr(ans,x),b=evalExpr(g,x);return isFinite(a)&&isFinite(b)&&Math.abs(a-b)<1e-6;});
      }
    }
    return g===clean(ans);
  }

  window.Worksheets={_rand:()=>R(),STANDARDS:S,GRADES,GRADE_NAMES,byCode,build,render,renderDigital,readDigital,check,addVisuals,applyCustom};
})();
