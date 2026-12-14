/* The five views are linked by one physical quantity. A rehearsal lives only
   in this dialog. The independent stream is graded on the server. */
(()=>{
 'use strict';
 const viewer=document.querySelector('[data-algebra][data-cm-viewer]');
 if(!viewer)return;
 const current=Number(viewer.dataset.algebra.slice(-1));
 const live=()=>viewer.matches('.is-classroom-live');
 const shared=()=>viewer.matches('.is-focus-mode,.is-classroom-live');
 const el=(tag,cls,txt)=>{
   const e=document.createElement(tag);if(cls)e.className='up-'+cls;
   if(txt!=null)e.textContent=txt;return e;
 };
 const div=(cls,txt)=>el('div',cls,txt);
 const button=(cls,txt,fn)=>{const a=el('button',cls,txt);a.type='button';a.onclick=fn;return a};
 const dial=el('dialog','path');
 dial.setAttribute('aria-label','Unit 1 connections');
 document.body.append(dial);
 const clear=()=>{window.MathJax?.typesetClear?.([dial]);dial.replaceChildren()};
 const typeset=node=>window.MathJax?.typesetPromise?.([node]).catch(()=>{});
 const close=()=>dial.close();
 let lab,turn=0,chapter=current,progress=null,loading=false,mode;
 function cleanup(){
   turn++;loading=false;lab?.destroy();lab=null;clear();
 }
 function frame(label,name,kind){
   cleanup();mode=kind;dial.dataset.mode=kind;
   const header=el('header','top'),group=div('heading');
   group.append(div('brand',label),el('h2','name',name));
   const exit=button('close','×',close);exit.setAttribute('aria-label','Close and return to the lesson');
   header.append(group,exit);dial.append(header);
   if(!dial.open)dial.showModal();
   dial.scrollTop=0;
 }
 dial.addEventListener('close',()=>{if(!dial.open)cleanup()});
 dial.addEventListener('click',e=>{if(e.target===dial){
   const r=dial.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 }});
 dial.addEventListener('keydown',e=>e.stopPropagation());
 new MutationObserver(()=>{
   if(shared())progress=null;
   if(dial.open&&(live()||shared()&&mode==='check'))close();
   if(shared())dial.querySelectorAll('.up-evidence,.up-mixed').forEach(e=>e.hidden=true);
 }).observe(viewer,{attributeFilter:['class']});

 // Miniatures for prerequisites from the first lesson. The original problem,
 // learner's draft and coach conversation remain mounted under this dialog.
 const older={
  '1-4':['balance','Keep both sides equal','Start with 2x + 3 = 11. Subtract 3 from the left side. What keeps it balanced?'],
  '1-5':['sign','Take the sign with you','Isolate x in −3x = 12. Choose the divisor that turns the coefficient into +1.'],
  '1-7':['cases','How many solutions?','Compare the slopes and intercepts. What happens to the common points when the gap closes?'],
  '1-13':['bin','Track the total','A full bin holds 20,000 bushels. Each hour removes 800. Start the clock at the full bin, then find 13,600.'],
  '2-5':['function','Replace the input','Move the input to −3. Keep the negative sign inside parentheses before multiplying.'],
  '2-8':['slope','Rise over run','Start with a run of 4 and a rise of 3. Make the rise negative. Which direction does the line go?'],
  '2-14':['intercept','Find the fixed part','Slide the line without changing its slope. What is left when x is zero?'],
  '2-21':['fee','What changes each month?','Pay $15 once and $4 per month. Which amount changes as you add a month?'],
  '3-3':['forms','Same point, different form','Try (3, 0) in the standard equation. Change forms. Why does this point stay on the line?'],
  '3-19':['cases','Parallel or identical?','Choose Parallel, then Coincide. Both have matching slopes. Which number decides whether the gap disappears?'],
  '3-25':['cost','Name the units','Set production to zero. Now add one item. Which part of the bill stays fixed?'],
  '4-4':['solve','One input, two rules','Move the test value until both lines predict the same height. That one point must satisfy both equations.'],
  '4-19':['tickets','Two receipts','The ticket prices must work for both groups. Find the adult price that gives the same student price on both receipts.']
 };
 function miniature(host,kind){
   const bin=kind==='bin',fee=kind==='fee',sign=kind==='sign';
   const board=div('mini'),read=div('read'),bars=div('bars'),caption=div('caption'),row=div('controls');
   const bar1=div('bar'),bar2=div('bar');bars.append(bar1,bar2);
   board.append(read,bars,caption,row);host.append(board);caption.setAttribute('aria-live','polite');
   if(kind==='replace'){
     const x=el('input');x.type='range';x.min=-2;x.max=3;x.value=0;x.setAttribute('aria-label','Input x');
     const out=el('output');row.append(x,out);
     x.oninput=()=>{
       const v=Number(x.value),y=2*v+3;
       out.textContent='x = '+v;read.textContent='2('+v+') + 3 = '+y;
       bar1.style.width=Math.abs(y)/10*100+'%';bar1.textContent=y;bar2.textContent='7';bar2.style.width='70%';
       bar1.style.marginLeft=y<0?'0':'10%';bar2.style.marginLeft='10%';
       caption.textContent=y===7?'Both sides equal 7. The input works.':'The output must match 7. Test another input.';
     };x.oninput();return;
   }
   if(bin||fee){
     const inp=el('input');inp.type='range';inp.min=0;inp.max=fee?10:15;inp.value=fee?0:5;
     inp.setAttribute('aria-label',fee?'Months':'Hours since the bin was full');
     const out=el('output');row.append(inp,out);
     inp.oninput=()=>{
       const x=+inp.value,y=fee?15+4*x:20000-800*x;
       out.textContent=x+(fee?' mo':' h');
       read.textContent=fee?'15 + 4 × '+x+' = $'+y:'20,000 − 800 × '+x+' = '+y.toLocaleString('en-US');
       bar1.style.width=(fee?15/55:y/20000)*100+'%';
       bar2.style.width=(fee?4*x/55:.68)*100+'%';
       caption.textContent=fee?'Setup $15   ·   Monthly charges $'+4*x:
        y===13600?'At the target. Which hours did you count?':y>13600?'Above the gold target. Slide forward.':'Past the target. Slide back.';
     };inp.oninput();return;
   }
   function draw(i){
     const formula=sign?['−3x = 12','−x = 4','x = −4']:['2x + 3 = 11','2x ≠ 11  at x = 4','2x = 8  at x = 4'];
     const notes=sign?['Keep the sign of the coefficient.','Dividing by +3 still leaves −x.','Both sides divided by −3. Check (−3)(−4) = 12.']:
       ['At x = 4 both sides equal 11.','The left lost 3. The right stayed at 11.','Both sides lost 3. The same x still works.'];
     read.textContent=formula[i];caption.textContent=notes[i];
     if(sign){
       bar1.textContent=bar2.textContent=i===0?'12':i===1?'4':'−4';
       bar1.style.width=bar2.style.width=i===0?'75%':'25%';
       bar1.style.marginLeft=bar2.style.marginLeft=i===2?'0':'25%';
       bars.classList.toggle('negative',i===2);
     }else{
       bar1.style.width=i===0?'100%':'73%';bar1.textContent=i===0?'11':'8';
       bar2.style.width=i===2?'73%':'100%';bar2.textContent=i===2?'8':'11';
     }
     Array.from(row.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
   }
   (sign?['Start','÷ 3','÷ (−3)']:['Start','Left only','Both sides']).forEach((v,i)=>row.append(button('mini-btn',v,()=>draw(i))));
   draw(0);
 }
 const reviewZH={
   balance:['保持等式平衡','从 2x + 3 = 11 开始。左边减去 3 后，右边该怎样做才能保持平衡？'],
   replace:['把整个数代进去','把 x 先调到 2，再调到 −2。哪个数能让 2x + 3 等于 7？'],
   sign:['别丢掉负号','要解 −3x = 12，等式两边同时除以哪个数，才能让 x 的系数变成 1？'],
   bin:['从起点计算','粮仓原有 20,000 蒲式耳，每小时移走 800。拖动时间轴，找到剩下 13,600 的时刻。'],
   function:['代入负数','把输入调到 −3。先保留负号做乘法，再减 9。'],
   slope:['竖直变化量除以水平变化量','把横向变化量 Run 调到 4，纵向变化量 Rise 调到 3。再把 3 改为 −3，直线的方向怎么变了？'],
   intercept:['寻找起点','沿竖直方向移动直线。斜率不变，当 x 等于 0 时，函数值由什么决定？'],
   fee:['每月改变的是哪一项？','开户费只收一次，每月收费 4 美元。多用一个月，账单中哪一项发生了变化？'],
   forms:['换写法，同一个点','把 (3, 0) 代入标准式，再切换斜截式和点斜式。为什么这个点仍然在线上？'],
   cases:['用交点看解的个数','依次切换相交、平行和重合。斜率相同时，哪一个数决定两条直线是否重合？'],
   cost:['固定费与单价','先把产量调为零，再加一件。哪一部分费用不随产量改变？'],
   solve:['同一个输入，两条规则','拖动 x，直到两条线给出同一个高度。交点为什么能同时满足两个方程？'],
   tickets:['两张收据，同一组票价','调节成人票价，看看哪一个价格能让两张收据算出相同的学生票价。']
 };
 function revisit(n,pg,topic,zh=false){
   const info=topic==='replace'?['replace','Replace the entire variable','Try x = 2, then x = −2. Which value makes 2x + 3 equal 7?']:older[n+'-'+pg];if(!info||live())return false;
   const kind=info[0], [title,text]=zh?reviewZH[kind]:info.slice(1);
   frame(zh?'知识回顾   /   1.'+n+'   ·   第 '+pg+' 页':'Quick review   /   1.'+n+'   ·   Slide '+pg,title,'review');
   const row=div('body'),left=div('words'),host=div('model');
   left.append(div('text',text),div('note',zh?'在这里试一试，原题的作答会保留。':'Try it here. Your original work stays in place.'),
       button('primary',zh?'返回私教  ↩':'Return to coach  ↩',close));
   row.append(left,host);dial.append(row);
   if(['balance','sign','bin','fee','replace'].includes(kind))miniature(host,kind);
   else window.UnitLab.mount(host,'1.'+n,kind);
 }
 window.U1Path={open,revisit};

 const chapters=[
  ['Equation','How much is missing?',
   'Start with 3 L at 10%. Add \\(x\\) liters at 25%. For a 15% mixture, the salt we have must match the salt we need.',
   '0.30+0.25x = 0.15(3+x)',
   'Why does the target use 3 + x?',['All the liquid counts','Only the salt counts'],0,
   'The target concentration applies to the entire mixture. Move x until the amounts balance.',
   'The original 3 L stays in the beaker. What else is poured in?'],
  ['Function','Let the amount vary.',
   'Keep those same 3 L. Instead of solving for one input, follow the salt amount S for every x you try.',
   'S(x)=0.30+0.25x',
   'What does the 0.25 measure?',['Initial salt','Salt per liter added'],1,
   'Each extra liter brings 0.25 L of salt. The original salt is the starting height, 0.30 L.',
   'Set x to zero. Which term survives? Then add one liter.'],
  ['Line','Where is that mixture?',
   'Use the output from the function as the height y. Every point on this line is a possible trial for x ≥ 0.',
   'y=0.30+0.25x',
   'At x = 2, what does the height 0.80 mean?',['Liters of mixture','Liters of salt'],1,
   'The point (2, 0.80) means 2 L added and 0.80 L of salt in 5 L of mixture.',
   'The horizontal axis counts the addition. Which quantity did S measure in 1.2?'],
  ['System','When do both rules agree?',
   'Bring back the target from 1.1 as a second line. At the crossing, the salt we have matches the salt we need.',
   '\\begin{aligned}y&=0.30+0.25x\\\\y&=0.15(3+x)\\end{aligned}',
   'Which coordinate tells us how much to pour?',['x, the input','y, the height'],0,
   'The point (1.5, 0.675) means add 1.5 L. It contains 0.675 L of salt in total.',
   'Check the horizontal axis. The two heights compare amounts of salt.'],
  ['Inequality','What if 15% is a minimum?',
   'Use the same crossing. Keep every x where the actual salt reaches or exceeds the target.',
   '0.30+0.25x\\ge 0.15(3+x)',
   'What values work, including beyond this graph?',['x > 1.5','x ≥ 1.5','x ≤ 1.5'],1,
   'Equality counts and the actual salt grows faster. Switch to Curve to see why the concentration itself is nonlinear.',
   'At x = 1.5 the amounts tie. Does “at least” allow a tie? Now try x = 2.']
 ];
 const url='/practice/materials/api/u1/connections?lesson='+encodeURIComponent(viewer.dataset.lessonSlug);
 async function request(data){
   const opt={cache:'no-store',credentials:'same-origin'};
   if(data)Object.assign(opt,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name="csrf-token"]')?.content||''},body:JSON.stringify(data)});
   const response=await fetch(url,opt);
   if(!response.headers.get('content-type')?.includes('json'))throw Error('Sign in again to save your progress.');
   const result=await response.json();
   if(!result.ok)throw Error(result.error||'Reopen to resume your check.');
   return result;
 }
 const stageNames=['Solve','Transfer','Day 1','Week 1'];
 function status(){
   if(!progress)return 'Mixed check';
   if(progress.pending)return 'Resume check';
   if(progress.due>progress.now)return 'Review schedule';
   return ['Mixed check','Apply it','Day 1 review','Week 1 review','Practice again'][progress.level];
 }
 function open(n=current,amount){
   if(live())return;
   chapter=Math.min(5,Math.max(1,Number(n)||current));
   frame('Unit 1   /   Guided exploration','One mixture, five ways to see it.','map');
   const nav=el('nav','nav'),main=div('body'),copy=div('words'),host=div('model');
   nav.setAttribute('aria-label','The five lessons');nav.style.setProperty('--step',chapter-1);
   const bar=div('bottom'),foot=div('footer');
   const mixed=button('mixed',status(),()=>check(lab.getValue()));
   const next=button('primary','',()=>select(chapter===5?1:chapter+1));
   const note=div('note','Explore freely. Only fresh checks count toward your record.');
   const steps=chapters.map(([label],i)=>{
     const a=button('node','',()=>select(i+1));a.append(el('b','number','1.'+(i+1)),el('span','short',label));nav.append(a);return a;
   });
   main.append(copy,host);foot.append(next,mixed);bar.append(note,foot);
   dial.append(nav,main,bar);
   lab=window.U1Saline.mount(host,chapter);if(amount!=null)lab.setValue(amount);
   function record(){
     mixed.hidden=shared();
     if(shared()){
       note.textContent='Class demonstration. No personal progress is shown.';
       return;
     }
     const score=progress?.lessons[chapter-1];
     if(!score)return;
     mixed.textContent=status();
     note.textContent='1.'+chapter+'   ·   '+'Independent transfer '+score.transfer+'/'+score.total+'   ·   Both reviews '+score.recalled+'/'+score.total+(score.due?'   ·   '+score.due+' due':'');
     note.title='Your lesson workshop results. Guided predictions do not earn credit.';
     steps.forEach((a,i)=>{
       const v=progress.lessons[i];
       a.dataset.due=String(v.due>0);
       a.title=v.transfer+' of '+v.total+' transferred, '+v.recalled+' passed both reviews'+(v.due?', '+v.due+' due':'');
       a.setAttribute('aria-label','1.'+(i+1)+' '+chapters[i][0]+'. '+a.title);
     });
   }
   function select(i){
     const [label,title,text,math,prompt,options,answer,why,hint]=chapters[i-1];
     if(chapter!==i)lab.setLesson(i);
     chapter=i;nav.style.setProperty('--step',i-1);
     steps.forEach((b,k)=>b.setAttribute('aria-current',k===i-1?'step':'false'));
     window.MathJax?.typesetClear?.([copy]);
     const kicker=div('kicker','1.'+i+'   /   '+label),headline=el('h3','title',title);
     const description=div('copy',text),eq=div('math','\\('+math+'\\)');
     const ask=div('ask',prompt),choices=div('options'),feedback=div('feedback');feedback.setAttribute('role','status');
     const buttons=options.map((o,k)=>button('choice',o,()=>{
       const yes=k===answer;
       feedback.textContent=yes?why:hint;
       buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
       feedback.dataset.good=String(yes);
       if(yes)lab.setValue([0,1.5,1,2,1.5,1.5][i]);
     }));
     choices.append(...buttons);
     copy.replaceChildren(kicker,headline,description,eq,ask,choices,feedback);
     next.textContent=i===5?'↺  Back to 1.1':'1.'+(i+1)+'   '+chapters[i][0]+'  →';
     record();typeset(copy);
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)copy.animate([{opacity:.25,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
     dial.scrollTop=0;
   }
   select(chapter);
   const ticket=turn;
   if(!shared())request().then(r=>{
     if(ticket!==turn||!dial.open||shared())return;
     if(r.live){mixed.hidden=true;return}
     progress=r.summary;record();
   }).catch(()=>{if(ticket===turn)note.textContent='Progress unavailable. The models still work.'});
 }
 function check(amount){
   if(shared())return;
   frame('Unit 1   /   Independent practice','Try a new situation.','check');
   const ticket=turn;
   const back=button('plain','←  Return to the model',()=>open(chapter,amount));
   const steps=div('milestones'),stage=div('exercise'),bottom=div('bottom'),notice=div('notice');
   notice.setAttribute('role','status');bottom.append(back,notice);dial.append(steps,stage,bottom);
   function update(){
     steps.replaceChildren(...stageNames.map((s,i)=>{
       const mark=div('milestone',(i<progress.level?'✓  ':'')+s);mark.dataset.won=String(i<progress.level);return mark;
     }));
   }
   function proceed(){
     update();
     if(progress.due>progress.now&&!progress.pending){
       const when=new Date(progress.due*1000).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
       stage.replaceChildren(el('h3','title','Next check · '+when),div('copy','Come back for a different problem. Practice now is a warm-up and will not advance the review date.'),
         button('primary','Try a warm-up',()=>send('start')));
     }else send('start');
   }
   async function send(action,token,value){
     if(loading||ticket!==turn||shared())return;
     loading=true;notice.textContent='Checking…';stage.inert=true;
     try{
       const r=await request({action,token,value});
       if(ticket!==turn||!dial.open||shared())return;
       progress=r.summary;notice.textContent='';update();stage.inert=false;
       window.MathJax?.typesetClear?.([stage]);stage.replaceChildren();
       if(r.done){
         const earned=r.tag==='independent';
         stage.append(div('kicker',earned?'Independent check passed':r.tag==='warmup'?'Warm-up completed':'Guided practice · no independent credit'),
           el('h3','title',earned?(progress.level===4?'Both delayed reviews passed.':'You solved a new problem.'):'Look at the reasoning.'),
           div('copy',[r.why,r.explanation].filter(Boolean).join(' ')),
           button('primary',progress.due>progress.now?'View schedule':earned&&progress.level===1?'Try a different context':'Try another',proceed));
       }else{
         const c=r.card;
         stage.append(div('kicker',c.extra?'Warm-up':c.helped?'Guided practice':stageNames[c.stage]+'   /   Independent'));
         if(c.reason)stage.append(div('note',c.stem));
         stage.append(el('h3','question',c.q));
         if(c.choices){
           const options=div('reasons');stage.append(options);
           c.choices.forEach((s,i)=>{
             const pick=button('choice',s,()=>send('check',c.token,i));
             pick.disabled=c.misses.includes(i);options.append(pick);
           });
         }else{
           const form=el('form','form'),input=el('input','answer');
           input.setAttribute('aria-label','Numerical answer');input.placeholder='Your answer';input.maxLength=40;
           input.required=true;input.inputMode='decimal';input.autocomplete='off';
           const submit=button('primary','Check answer');submit.type='submit';
           form.onsubmit=e=>{e.preventDefault();send('check',c.token,input.value)};
           form.append(input,submit);stage.append(form);
         }
         const row=div('options');stage.append(row);
         row.append(button('plain','Get a hint',()=>send('hint',c.token)));
         if(c.tries>=2)row.append(button('plain','Show reasoning',()=>send('reveal',c.token)));
         stage.append(div('note',r.feedback||(c.reason?'Explain your choice to finish.':'A hint or missed attempt makes this guided practice.')));
       }
       typeset(stage);
     }catch(e){
       if(ticket!==turn)return;
       notice.textContent=e.message;
       if(!stage.children.length)stage.append(button('plain','Resume',()=>send('start')));
     }finally{if(ticket===turn){stage.inert=false;loading=false}}
   }
   if(progress)proceed();else send('start');
 }
 const entry=button('entry','Connect lessons  ↗',()=>{document.querySelector('dialog.au-index')?.close();open()});
 entry.setAttribute('aria-haspopup','dialog');
 document.querySelector('.au-book .au-all')?.before(entry);
 window.addEventListener('DOMContentLoaded',()=>{
   const params=new URL(location.href).searchParams;
   if(params.get('connect')==='1'&&!live()){
     if(!document.querySelector('dialog[open]'))open(current);
     const u=new URL(location.href);u.searchParams.delete('connect');history.replaceState(history.state,'',u);
   }
 });
})();
