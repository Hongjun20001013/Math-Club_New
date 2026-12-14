/* Remediation has its own attempt stream. No original SAT question is marked here. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const endpoint='/practice/materials/api/sat11/workshop';
  const names=[['One step','一步方程'],['Two steps','两步方程'],['Both sides','两边都有 x'],
    ['Distribute','分配律'],['Fractions','清分母'],['Equal shares','反推原量']];
  const tasks=[['Find the missing value.','找出未知数。'],['Undo two operations.','分两步还原。'],
    ['Collect the x-terms.','合并含 x 的项。'],['Expand the group.','展开括号。'],
    ['Clear the denominator.','消去分母。'],['Work back from one share.','从每人分到的量反推。']];
  const stages=[['Solve','独立解题'],['Transfer','迁移'],['Day 1','隔天'],['Week 1','一周']];
  const blank=()=>({level:0,attempts:0,guided:0,flag:false,due:0});
  let profile={levels:{},revision:-1,now:0},tick=0,dueTimer=0,skill=1,revision=0;
  let zh=false,busy=false,data=null,draft='',notice='',demo=false,mathQueue=Promise.resolve();
  const tr=(en,cn)=>zh?cn:en;
  const pick=a=>Array.isArray(a)?a[+zh]:a;
  const pupil=document.getElementById('cm-lesson-meta-json')?.dataset.learningKey;
  const channel=pupil&&typeof BroadcastChannel!=='undefined'?new BroadcastChannel('np-workshop:'+pupil):null;
  function status(){
    const now=profile.now+(performance.now()-tick)/1000;
    const list=names.map((_,j)=>({...blank(),...profile.levels[j+1]}));
    const levels=Object.fromEntries(list.map((s,j)=>[j+1,s]));
    const basics=list.slice(0,5);
    const due=list.findIndex(s=>s.due&&s.due<=now);
    const next=due>=0?due+1:basics.findIndex(s=>s.level<2)+1||6;
    return {ready:profile.revision>=0,levels,next,count:basics.filter(s=>s.level>=2).length,now};
  }
  function sync(next){
    if(!next||next.revision<profile.revision)return;
    profile=next;tick=performance.now();clearTimeout(dueTimer);
    const remain=Object.values(next.levels).map(s=>s.due-next.now).filter(t=>t>0);
    if(remain.length)dueTimer=setTimeout(load,Math.min(...remain)*1000+100);
    window.dispatchEvent(new CustomEvent('np-workshop',{detail:status()}));
  }
  async function request(payload){
    const response=await fetch(endpoint+(payload&&demo?'?demo=1':''),{
      method:payload?'POST':'GET',credentials:'same-origin',cache:'no-store',
      headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name="csrf-token"]')?.content||''},
      body:payload?JSON.stringify(payload):undefined
    });
    const result=await response.json().catch(()=>null);
    if(!result?.ok)throw Object.assign(new Error(result?.error||tr('Reconnect and try again.','请重新连接后再试。')),{status:response.status});
    return result;
  }
  async function load(){try{sync((await request()).profile);}catch{/* Practice shows a retry action when opened. */}}
  channel?.addEventListener('message',e=>{if(e.data>profile.revision)load();});
  window.addEventListener('online',load);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
  function el(tag,c,t){
    const n=document.createElement(tag);
    if(c)n.className='npw-'+c;
    if(t!=null)n.textContent=t;
    return n;
  }
  function btn(c,t,fn){
    const n=el('button',c,t);n.type='button';
    n.onclick=fn;return n;
  }
  const d=el('dialog','dialog');
  d.setAttribute('aria-labelledby','npw-title');
  d.addEventListener('keydown',e=>e.stopPropagation());
  d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
  d.addEventListener('close',()=>{if(!d.open){revision++;busy=false;data=null;clear();}});
  document.body.append(d);
  const quiet=matchMedia('(prefers-reduced-motion:reduce)');
  const translucent=matchMedia('(prefers-reduced-transparency:reduce)');
  const optics=()=>{d.dataset.optics=translucent.matches?'plain':root.dataset.optics||'plain';};
  new MutationObserver(optics).observe(root,{attributes:true,attributeFilter:['data-optics']});
  translucent.addEventListener?.('change',optics);
  d.addEventListener('pointermove',e=>{
    if(quiet.matches||d.dataset.optics!=='glass'||e.pointerType==='touch')return;
    const b=e.target.closest('.npw-level,.npw-cta');
    if(!b)return;
    const r=b.getBoundingClientRect();
    b.style.setProperty('--spot-x',(e.clientX-r.left)+'px');
    b.style.setProperty('--spot-y',(e.clientY-r.top)+'px');
  },{passive:true});
  function clear(){
    window.MathJax?.typesetClear?.([d]);
    d.replaceChildren();
  }
  function typeset(){
    const target=d.firstElementChild;
    mathQueue=mathQueue.then(async()=>{
      const math=window.MathJax;
      if(!math?.typesetPromise)return;
      await math.startup?.promise;
      if(target?.isConnected)await math.typesetPromise([target]);
    }).catch(()=>{});
  }
  function close(){if(d.open)d.close();}
  function open(n=1){
    if(!Number.isInteger(n)||n<1||n>6)n=1;
    skill=n;data=null;draft='';notice='';busy=false;
    demo=root.classList.contains('is-classroom-live');
    optics();
    if(!d.open)d.showModal();
    d.scrollTop=0;
    act('start');
  }
  function resume(){
    close();
    window.dispatchEvent(new CustomEvent('np-workshop-continue',{detail:{level:skill}}));
  }
  async function act(action,value){
    if(busy)return;
    const rev=++revision;busy=true;notice='';
    try{
      if(!data)draw();
      d.setAttribute('aria-busy','true');
      const result=await request({skill,action,token:data?.card?.token,value});
      if(result.profile){sync(result.profile);channel?.postMessage(result.profile.revision);}
      if(rev!==revision||!d.open)return;
      data=result;
      if(action!=='hint')draft='';
    }catch(e){
      if(rev!==revision||!d.open)return;
      notice=e.message;
      if([403,409].includes(e.status)||!e.status||e.status>=500)data=null;
    }
    if(rev!==revision||!d.open)return;
    busy=false;d.removeAttribute('aria-busy');draw();
    const field=d.querySelector('.npw-micro input')||d.querySelector('.npw-field');
    if(field&&matchMedia('(pointer:fine)').matches)field.focus({preventScroll:true});
    if(!field)d.querySelector('.npw-option:not(:disabled),.npw-cta,.npw-retry')?.focus({preventScroll:true});
    if(data?.done)d.scrollTop=0;
  }
  function sidebar(){
    const rail=el('aside','rail'),head=el('div','rail-head');
    const seal=el('span','seal','=');
    seal.setAttribute('aria-hidden','true');
    const description=el('div','wordmark');
    description.append(el('span','unit',tr('SAT 1.1   /   ALGEBRA','SAT 1.1   /   代数')),el('strong','','Solve workshop'));
    head.append(seal,description);rail.append(head);
    const nav=el('nav','route');nav.setAttribute('aria-label',tr('Practice levels','选择练习'));
    const st=status();
    names.forEach((label,i)=>{
      const n=i+1;
      if(n===6&&skill!==6)return;
      const s=st.levels[n];
      const b=btn('level','',()=>open(n));
      const sign=el('span','dot',!demo&&s.level>=2?'✓':String(n).padStart(2,'0'));
      b.append(sign,el('span','name',pick(label)));
      b.setAttribute('aria-label',n+' · '+pick(label));
      if(n===skill)b.setAttribute('aria-current','step');
      if(n===6)b.dataset.model='';
      if(!demo){
        if(s.due&&s.due<=st.now)b.append(el('span','alert',tr('Due','复习')));
        else if(s.helped||s.flag)b.append(el('span','alert',tr('Retry','重练')));
        else if(s.level>=2)b.dataset.passed='';
        else if(s.level===1)b.append(el('span','alert',tr('Apply','迁移')));
      }
      nav.append(b);
    });
    rail.append(nav);
    rail.append(el('p','tally',demo?tr('Class demo  ·  No personal score','课堂演示  ·  不计个人成绩'):
      tr(st.count+' of 5 foundations applied',st.count+' / 5 个基础已独立迁移')));
    return rail;
  }
  function meter(s){
    const box=el('div','meter');
    if(demo){box.append(el('span','demo',tr('Projection demo · Personal practice is paused.','课堂演示 · 个人练习暂停。')));return box;}
    const steps=el('ol','progress');
    stages.forEach((name,j)=>{
      const step=el('li','stage',pick(name));
      if(j<s.level)step.dataset.done='';
      if(j===s.level)step.setAttribute('aria-current','step');
      steps.append(step);
    });
    box.append(steps);
    if(s.due){
      const due=new Date(s.due*1000).toLocaleString(zh?'zh-CN':'en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      box.append(el('p','due',tr('Recall check · ','复测 · ')+due));
    }
    return box;
  }
  function response(panel,c){
    if(c.reason){
      const opts=el('div','options');
      c.choices.forEach((label,i)=>{
        const b=btn('option',pick(label),()=>act('check',i));
        b.disabled=c.misses.includes(i);opts.append(b);
      });
      panel.append(opts);return;
    }
    const box=el('form','form'),row=el('div','entry'),field=el('input','field');
    field.required=true;field.autocomplete='off';field.maxLength=40;field.spellcheck=false;field.value=draft;
    field.placeholder=tr('Your answer','输入答案');
    field.setAttribute('aria-label',tr('Value of x','x 的值'));
    field.oninput=()=>{draft=field.value;};
    const submit=el('button','cta',tr('Check  →','检查  →'));submit.type='submit';
    row.append(el('span','variable','𝑥 ='),field);
    if(skill===6)row.append(el('span','lbs',tr('lb','磅')));
    box.append(row,submit);
    box.onsubmit=e=>{e.preventDefault();act('check',field.value.trim().replace(/^[xX]\s*=\s*/,''));};
    panel.append(box);
  }
  function cardBody(panel,c){
    if(c.context)panel.append(el('p','context',pick(c.context)));
    const formula=el('div','equation',c.equation);
    if(c.reason)formula.append(el('span','value','𝑥 = '+c.stem.split('✓ ').at(-1)));
    panel.append(formula);
    if(c.helped||data.feedback){
      const note=el('div','tip');note.setAttribute('role','status');
      note.append(el('strong','',tr('Coach','教练')));
      const message=pick(data.feedback)||tr('You have seen these numbers before. Solve a fresh problem next for independent credit.',
        '这题用于练习。接下来用一道不同的题目检验能否独立完成。');
      note.append(el('div','message',message));
      if(data.scaffold&&pick(data.scaffold)!==message)note.lastChild.append(el('div','step',pick(data.scaffold)));
      if(c.micro){
        const form=el('form','micro'),ask=el('label','micro-label',pick(c.micro));
        const part=el('input','part'),submit=el('button','verify',tr('Check step','检查这步'));
        part.type='text';part.autocomplete='off';part.maxLength=40;part.required=true;part.id='npw-part';
        part.placeholder='?';ask.htmlFor=part.id;submit.type='submit';
        form.onsubmit=e=>{e.preventDefault();act('repair',part.value.trim());};
        form.append(ask,part,submit);note.append(form);
      }
      panel.append(note);
    }
    if(notice)panel.append(el('p','error',notice));
    response(panel,c);
    const help=el('div','help');
    if(c.nudges<2&&!data.scaffold){
      const tip=btn('link',c.nudges||c.tries?tr('Show the next move','提示下一步'):tr('Give me a hint','给我一点提示'),()=>act('hint'));
      help.append(tip);
    }
    if(c.tries>=2)help.append(btn('link',tr('Walk through it','逐步讲解'),()=>act('reveal')));
    else if(!c.helped&&!demo)help.append(el('span','explain',tr('A hint changes this to guided practice.','使用提示后，这题记为引导练习。')));
    panel.append(help);
  }
  function resultBody(panel,s){
    const strip=el('div','working');
    strip.append(el('div','line',data.q));
    for(const tex of data.lines)strip.append(el('div','line','\\('+tex+'\\)'));
    panel.append(strip,el('p','why',pick(data.why)));
    const actions=el('div','actions');
    const guided=['guided','worked'].includes(data.tag);
    if(!demo&&(guided||s.level===1&&!s.due)){
      actions.append(btn('cta',guided?tr('Try fresh numbers  →','换一道题  →'):tr('Test transfer  →','迁移检验  →'),()=>open(skill)));
    }
    if(demo||s.level>=2||!actions.childNodes.length){
      actions.append(btn('cta',skill<5?tr('Next level  →','下一关  →'):skill===5?tr('Count solutions  →','判断解的个数  →'):tr('Review skills  →','复习技能  →'),
        skill<5?()=>open(skill+1):resume));
    }
    panel.append(actions);
    if(!demo&&guided)panel.append(el('p','foot',tr('Guided work is saved separately.','引导练习单独记录。')));
  }
  function draw(){
    clear();
    const view=el('div','shell'),main=el('section','main'),top=el('div','top'),body=el('div','body');
    view.lang=zh?'zh-CN':'en';
    top.append(btn('link',tr('←  Back to lesson','←  返回课程'),close),
      btn('lang',zh?'English':'中文',()=>{zh=!zh;draw();}));
    const s=status().levels[skill],c=data?.card;
    const label=demo?tr('Class demo','课堂演示'):!data?'':data.extra||c?.extra?tr('Extra practice','额外练习'):
      c?.helped||['guided','worked'].includes(data.tag)?tr('Guided practice','引导练习'):pick(stages[c?.stage??data.stage]);
    const statusLine=el('div','status',pick(names[skill-1])+(label?'   /   '+label:''));
    const title=el('h2','title',!data?pick(tasks[skill-1]):data.done?
        data.tag==='worked'?tr('Trace each change.','逐步检查每一步。'):
        demo?tr('Check the result.','代入检验。'):
        data.tag==='guided'?tr('Now try it solo.','现在独立试试。'):
        data.extra?tr('Practice complete.','练习完成。'):
        s.level===1?tr('Try a new version.','用新题验证。'):
        s.level===2?tr('Transfer confirmed.','迁移成功。'):
        s.level===3?tr('Day check passed.','隔天复测通过。'):tr('Week check passed.','一周复测通过。'):
        c.reason?(skill===6?tr(c.q,'为什么剩下的量要除以二？'):tr('Which principle applies?','关键原理是什么？')):pick(tasks[skill-1]));
    title.id='npw-title';body.append(statusLine,title);
    if(!data){
      if(notice){body.append(el('p','error',notice),btn('retry',tr('Try again','重新连接'),()=>open(skill)));}
      else body.append(el('p','loading',tr('Preparing your exercise…','正在准备你的练习…')));
    }else if(c)cardBody(body,c);else resultBody(body,s);
    main.append(top,body,meter(s));view.append(sidebar(),main);d.append(view);typeset();
  }
  window.NPWorkshop={open,close,status,active:()=>d.open};
  new MutationObserver(()=>{
    if(d.open&&demo!==root.classList.contains('is-classroom-live'))close();
  }).observe(root,{attributes:true,attributeFilter:['class']});
  load();
})();
