/* SAT 1.1 · the browser displays practice evidence. The server alone awards it. */
(() => {
  'use strict';
  const meta=document.getElementById('cm-lesson-meta-json')?.dataset;
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root||!meta?.evidence)return;
  const skills=[
    [9,'No solution','Match the coefficients, then show why the constants must differ.','No solution','Ask which constant would give an identity and why it is excluded.'],
    [11,'Counterexamples','Find one case that disproves a claim.','Logic','Ask for a counterexample and the claim it disproves.'],
    [14,'Elapsed time','Decide when the clock starts.','Time','Mark the start and the reading on the same timeline.'],
    [16,'Successive discounts','Find the amount each discount acts on.','Price','Have the student identify the base of the second discount.'],
    [19,'Identities','Make both sides match for every input.','Identities','Compare the change per unit, then check the value at zero.'],
    [21,'Fractional coefficients','Track the multiplier outside the parentheses.','Fractions','Ask which terms share the denominator.'],
    [23,'Signs and constants','Substitute a negative number and check the sign.','Signs','Have the student point to a number and its opposite.'],
    [25,'Absolute value','Check every location against the sign condition.','Distance','Ask for both locations before keeping the positive one.'],
    [27,'Equal shares','Find one share. Can you work back to the original amount?','Shares','Have the student draw the amount left and split it.']
  ];
  const foundations=[
    [5,'Keeping balance','Undo one operation on both sides, then substitute.','Balance','Ask which move keeps the two sides equal.'],
    [6,'Solution count','Decide whether the two sides agree once, never or always.','Solutions','Ask the student to change just the constant.']
  ];
  const allSkills=[...foundations,...skills];
  // Keep historical slide IDs and the API's two arrays intact. The course
  // groups are a view of existing evidence, never a migration of that evidence.
  const domains=[
    {name:'Solve',topic:'equations',ids:[5,21]},
    {name:'Understand',topic:'solutions',ids:[6,19]},
    {name:'Analyze',topic:'conditions',ids:[9,11,23]},
    {name:'Model',topic:'situations',ids:[14,27]}
  ];
  const coreSkills=domains.flatMap(d=>d.ids.map(id=>allSkills.find(s=>s[0]===id)));
  const extensions=allSkills.filter(s=>!coreSkills.includes(s));
  const ordered=[...coreSkills,...extensions];
  const code=id=>{
    const i=ordered.findIndex(s=>s[0]===id);
    return i<coreSkills.length?String(i+1).padStart(2,'0'):'E'+(i+1-coreSkills.length);
  };
  const aloud={
    5:'Why must both sides change together? Check one example by substitution.',
    6:'What happens if the variable terms cancel but the constants disagree?',
    9:'Which value would make both sides identical? Why is that value excluded?',
    11:'Which part of the claim fails in your example? Which original conditions still hold?',
    14:'Point to the two times you used. What does their difference measure?',
    16:'What price is the second percentage based on? Explain why that matters.',
    19:'How could you convince someone your equation works for every input?',
    21:'Which terms are affected by the denominator? Show how you know.',
    23:'Choose a negative number. Show what happens when you subtract it.',
    25:'Where is the center? How do you find the point on the other side?',
    27:'Describe what remains before you calculate one share.'
  };
  const el=(tag,cls,txt='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;return e;};
  function btn(cls,label,act){const b=el('button',cls,label);b.type='button';b.onclick=act;return b;}
  let state={skills:{},context:{},recent:[],revision:-1},tick=0,timer,offline=false;
  const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('np-sat11:'+meta.learningKey):null;
  const now=()=>state.now+(performance.now()-tick)/1000;
  const date=t=>new Date(t*1000).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  const empty={level:0,hints:0,errors:0,guided:0,due:0,seconds:[],attempts:0,flag:false};
  const read=(id,p=state)=>p.skills[id]||empty;
  const stage=['Solve','Transfer','Day 1','Week 1'];
  const phase=(s,t=now())=>s.level===4?'kept':s.level>=2?(t>=s.due?'due':'wait'):s.helped||s.flag?'revisit':'practice';
  const milestones=['concept','solve','trap','transfer','recall'];
  const milestonesText=['Understand','Solve','Spot errors','Apply','Recall'];
  const marks=s=>milestones.map(k=>!!s.journey?.passed[k]);
  const describe=(s,t=now())=>{
    const p=phase(s,t);
    if(p!=='due'&&s.journey?.continuing?.length)return 'Resume your check';
    if(p!=='due'&&s.journey?.target==='trap')return 'Find and correct an error';
    if(p!=='due'&&(!s.journey||s.journey.target==='concept'))return 'Check your understanding';
    if(p==='wait')return (s.flag?'Recheck':'Next check')+' · '+date(s.due);
    if(p==='due')return s.level===2?'One-day check ready':'One-week check ready';
    if(s.helped)return 'Guided practice in progress';
    if(p==='kept')return s.proof?'Teach-back verified':'Week check passed · teach it aloud';
    if(s.needsReason)return 'Explain your answer';
    if(s.flag)return 'Check again with fresh numbers';
    return s.level?'Next up · explain a new situation':s.inFlight?'Resume your question':'Ready for a first try';
  };
  function notify(){window.dispatchEvent(new CustomEvent('np-evidence'));}
  function sync(p){
    if(!p||p.revision<state.revision)return;
    if(!p.original)p.original=state.original||{};
    state=p;tick=performance.now();offline=false;
    clearTimeout(timer);
    const due=Math.min(...Object.values(p.skills).map(s=>s.due).filter(t=>t>p.now));
    if(isFinite(due))timer=setTimeout(load,Math.max(1000,(due-p.now)*1000+80));
    notify();
  }
  async function request(url,data){
    const resp=await fetch(url,{method:data?'POST':'GET',cache:'no-store',credentials:'same-origin',
      headers:{'X-CSRF-Token':document.querySelector('meta[name="csrf-token"]').content,'Content-Type':'application/json'},
      body:data?JSON.stringify(data):undefined});
    const result=await resp.json().catch(()=>null);
    if(!result?.ok)throw Object.assign(new Error(result?.error||'Practice is unavailable. Check your connection and retry.'),{status:resp.status});
    return result;
  }
  async function load(){
    try{sync((await request(meta.evidence)).profile);}catch{offline=true;notify();}
  }
  async function send(data){
    const d=await request(meta.evidence,data);
    sync(d.profile);channel?.postMessage(d.profile.revision);return d;
  }
  channel?.addEventListener('message',e=>{if(e.data>state.revision)load();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)load();});
  window.addEventListener('online',load);
  function context(n){
    const id=n<=5||n===30?5:n<=8?6:skills.find(([i])=>i===n||i+1===n)?.[0];
    const s=read(id),c=state.context[n]||{};
    return {errors:(c.errors||0)+s.errors,hints:(c.hints||0)+s.hints,lastTopic:(c.unresolved&&c.stepTopic)||c.lastTopic||''};
  }
  let signalQueue=Promise.resolve();
  function log(slide,tag,topic){
    if(!root.classList.contains('is-classroom-live'))signalQueue=signalQueue.then(()=>
      send({action:'signal',slide:Number(slide),tag,topic})).catch(()=>{offline=true;notify();});
  }
  const labels={repair_start:'Guided retry',repair_miss:'Step to revisit',repair_done:'Corrected with help',miss:'Try again',hint:'Hint used',guided:'Correct with help',worked:'Solution viewed',independent:'First try correct',reason_error:'Reason needs work',
    step_error:'Step to revisit',step_success:'Equivalent step',step_solved:'Equation solved',coach:'Coach follow-up',warmup:'Warm-up',explained:'Explained aloud',revisit:'Review requested'};
  const topics={'unequal-change':'Change both sides equally','one-side':'Operate on both sides',coefficient:'Check the coefficient',identity:'All inputs work',
    'changed-solution':'Check equivalence',balance:'Maintain balance',negative:'Subtract a negative',inequality:'Inequality direction',base:'Which price?',time:'Total or extra time?',split:'Share or total?',distance:'Two possible positions'};
  const overview=el('dialog','npl-board');
  overview.setAttribute('aria-labelledby','npl-title');
  overview.addEventListener('keydown',e=>e.stopPropagation());
  document.body.append(overview);
  const expanded=new Set();
  let team=false,selected=0,roster=[],demo=false,loop,serial=0;
  const content=el('div','npl-scroll');
  const menu=root.querySelector('.folio-pop');
  const panel=btn('npl-open','My learning record',()=>open(false));
  menu.prepend(panel);
  if(meta.team)menu.insertBefore(btn('npl-staff','Teacher view',()=>open(true)),panel.nextSibling);
  const close=btn('npl-close','×',()=>overview.close());
  close.setAttribute('aria-label','Close learning record');
  const hdr=el('header','npl-head'),intro=el('div','npl-intro');
  const kicker=el('div','npl-kicker'),title=el('h2','');title.id='npl-title';
  intro.append(kicker,title);
  const switcher=el('select','npl-students');
  switcher.setAttribute('aria-label','Select student');
  switcher.onchange=()=>{selected=Number(switcher.value);expanded.clear();render();};
  hdr.append(intro,switcher,close);
  const foot=el('footer','npl-foot');
  overview.append(hdr,content,foot);
  overview.addEventListener('click',e=>{
    if(e.target!==overview)return;
    const b=overview.getBoundingClientRect();
    if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)overview.close();
  });
  overview.onclose=()=>{serial++;clearInterval(loop);};
  function drawTeam(){
    const current=roster.find(s=>s.id===selected)||roster[0];
    if(!current)return null;
    selected=current.id;
    const stamp=roster.map(x=>x.id+x.name).join('/');
    if(switcher.dataset.list!==stamp){
      switcher.replaceChildren();
      for(const user of roster){
        const op=el('option','',user.name);op.value=user.id;switcher.append(op);
      }
      switcher.dataset.list=stamp;
    }
    switcher.value=selected;switcher.hidden=false;return current.profile;
  }
  function jump(n){
    overview.close();
    const dest=root.querySelector('[data-cm-index="'+n+'"]');
    if(dest)dest.click();
  }
  function problem(n){overview.close();window.NPPath.open(n);}
  const score=(p,n)=>{
    const s=read(n,p),ph=phase(s,p.now);
    if(ph==='due')return 0;
    if(s.flag&&(team||ph!=='wait'))return 1;
    if(team&&s.level>=2&&!s.proof)return 1.5;
    if(s.journey?.continuing?.length)return 2;
    if(['trap','concept'].includes(s.journey?.target)&&marks(s).some(Boolean))return 3;
    if(ph==='wait')return 7;
    if(s.inFlight)return 2;
    if(s.level===1)return 3;
    if(s.level===4)return 8;
    if(p.original?.[n]===false)return p.context[n]?.corrected?3.6:3.5;
    return p.context[n]?.hints?3.8:4;
  };
  function render(){
    const p=team?drawTeam():state;
    if(!p){switcher.hidden=true;foot.textContent='';content.replaceChildren(el('p','npl-empty','Student records appear after the first practice activity.'));return;}
    const prev=content.scrollTop,focus=document.activeElement?.dataset?.row;
    const list=coreSkills.map(([n])=>read(n,p)),summary=el('section','npl-summary');
    const totals=[1,2,3,4].map(j=>list.filter(s=>s.level>=j).length);
    const counts=[...totals,list.filter(s=>s.proof).length];
    ['Solved','Transferred','Day 1','Week 1','Taught aloud'].forEach((v,i)=>{
      const stat=el('div','npl-stat'),bar=el('div','npl-bar');
      bar.style.setProperty('--earned',counts[i]/list.length*100+'%');
      stat.append(el('span','',v),el('b','',counts[i]+' / '+list.length),bar);summary.append(stat);
    });
    const recommend=team?[...coreSkills].sort(([a],[b])=>score(p,a)-score(p,b))[0]:coreSkills.find(([n])=>n===window.NPPath.recommend());
    const [id,name,,short,help]=recommend,s=read(id,p);
    const line=el('div','npl-task');
    const call=el('div','');
    const priority=score(p,id);
    const latest=priority>0&&Object.entries(p.context).filter(([n,c])=>!extensions.some(([id])=>id===+n||id+1===+n)&&(c.unresolved??c.last==='step_error')).sort((a,b)=>b[1].at-a[1].at)[0];
    const allWaiting=priority>=7;
    let label=name,copy=team?help:window.NPPath.task(id).why,action=team?'Open lesson ↗':'Practise →';
    if(latest){
      label='Revisit slide '+latest[0]+' · '+(topics[latest[1].stepTopic||latest[1].lastTopic]||'Check both sides');
      copy=team?'Ask which operation preserves the original solution.':'Which operation keeps the solution unchanged?';
      action='Open lesson ↗';
    }else if(priority===0){
      label=name+' · '+(s.level===2?'Day 1':'Week 1');
      copy=team?'Let the learner try the delayed problem without a hint first.':'Try a new problem from memory. You can ask for help after your attempt.';
      if(!team)action='Test recall →';
    }else if(priority===1.5){
      label=name+' · Teach-back';
      copy=aloud[id];
    }else if(allWaiting){
      label='Independent checks complete for now';
      copy='Explain one method aloud. Review dates appear below.';
      if(!team)action='Warm up →';
    }
    call.append(el('small','',team?'Teaching suggestion':'Your next step'),el('strong','',label),el('span','',copy));
    line.append(call,btn('npl-go',action,()=>latest||team?jump(latest?Number(latest[0]):id):problem(id)));
    const table=el('div','npl-grid');
    table.append(el('h3','','Four abilities · Nine core skills'));
    const head=el('div','npl-row npl-labels');
    for(const label of ['Skill','Evidence','Next step','Errors / hints','Last time',team?'Observed':''])head.append(el('span','',label));
    table.append(head);
    for(const [i,[n,name,goal,ab,tip]] of ordered.entries()){
      const domain=domains.find(d=>d.ids[0]===n);
      if(domain)table.append(el('h4','npl-area',domain.name+' '+domain.topic));
      if(i===coreSkills.length)table.append(el('h3','','Optional extensions · Tracked separately'));
      const row=el('div','npl-row'),sk=read(n,p),status=el('div','npl-progress');
      const note=el('div','npl-state',describe(sk,p.now));
      const course=p.original?.[n];
      if(p.context[n]?.corrected)note.append(el('small','npl-course','Corrected with help · first try kept'));
      else if(typeof course==='boolean')note.append(el('small','npl-course',course?'Original problem correct':'Original problem missed'));
      if(sk.flag)note.classList.add('npl-flag');
      if(sk.guided)note.append(el('small','','Guided attempts · '+sk.guided));
      if(sk.reasonErrors)note.append(el('small','',sk.reasonErrors+' reasoning '+(sk.reasonErrors===1?'miss':'misses')));
      if(team&&sk.flag)note.append(el('small','',tip));
      else if(sk.level>=2&&!sk.proof){
        const ask=el('details','npl-say');
        ask.open=expanded.has(n);
        ask.ontoggle=()=>{if(ask.isConnected){if(ask.open)expanded.add(n);else expanded.delete(n);}};
        ask.append(el('summary','',team?'Ask aloud':'Teach it back'),el('span','',aloud[n]));
        note.append(ask);
      }
      const topic=el('div','npl-name',name);
      const mark=el('span','',code(n));
      topic.prepend(mark);
      const progress=marks(sk);
      progress.forEach((done,j)=>{
        const dot=el('i',done?'npl-done':'',done?'✓':String(j+1));
        dot.title=milestonesText[j];status.append(dot);
      });
      status.setAttribute('aria-label',progress.filter(Boolean).length+' of 5 verified checks');
      if(sk.level>=2)note.append(el('small','npl-checks','Day 1 '+(sk.level>=3?'✓':'pending')+'   ·   Week 1 '+(sk.level>=4?'✓':'pending')));
      const qty=el('span','npl-qty',sk.errors+' / '+sk.hints);
      const coaching=p.context[n]?.hints||0;
      if(coaching)qty.append(el('small','','Coach help × '+coaching));
      const secs=sk.seconds.at(-1);
      const time=el('span','npl-time',secs==null?'—':secs>=3600?'1h+':secs>=60?Math.floor(secs/60)+'m '+secs%60+'s':secs+'s');
      const link=btn('npl-link',team?(sk.proof?'Verified ✓':demo?'Review ↗':'Verify'):'Open →',async()=>{
        if(!team)return problem(n);
        if(demo)return jump(n);
        link.disabled=true;
        try{await request(meta.team,{skill:n,student:selected,verified:!sk.proof,revision:p.revision});await poll();}
        catch(e){foot.textContent=e.message;link.disabled=false;}
      });
      link.dataset.row=n;
      if(team&&!demo){link.disabled=sk.level<2;link.title=sk.proof?'Remove verification':'Confirm only after hearing an explanation';}
      row.append(topic,status,note,qty,time,link);table.append(row);
    }
    const history=el('div','npl-log');history.append(el('h3','','Recent activity'));
    if(!p.recent.length)history.append(el('p','','No practice attempts yet. Start with a skill above.'));
    for(const r of p.recent.slice(0,8)){
      const entry=el('div','npl-entry'),skill=allSkills.find(([n])=>n===r.slide);
      entry.append(el('span','',date(r.at)),el('b','',skill?.[1]||'Slide '+r.slide),
        el('span','',labels[r.tag]||'Review'),el('span','',topics[r.topic]||stage[r.stage]||({4:'Concept',5:'Spot the error'})[r.stage]||''));history.append(entry);
    }
    const caption=el('div','npl-caption','The five dots track understanding, solving, spotting errors, applying and recalling. Recall requires two delayed checks. Times include pauses and never decide a score.');
    const blocks=[summary,line,table,caption,history];
    if(team&&roster.length>1){
      const classList=el('div','npl-group');
      const heading=el('h3','','Who needs a check-in?');
      classList.append(heading);
      for(const [n,name] of coreSkills){
        const group=roster.filter(r=>{
          const sk=read(n,r.profile);
          return sk.flag||phase(sk,r.profile.now)==='due'||(sk.level===0&&r.profile.original?.[n]===false);
        });
        if(!group.length)continue;
        const row=el('div','npl-group-row');
        row.append(el('strong','',name));
        for(const entry of group){
          const overdue=phase(read(n,entry.profile),entry.profile.now)==='due';
          const focus=btn('npl-person',entry.name+(overdue?' · recall':' · review'),()=>{
            selected=entry.id;expanded.clear();render();
            const control=content.querySelector('[data-row="'+n+'"]');
            control?.closest('.npl-row')?.scrollIntoView({block:'center'});
          });
          row.append(focus);
        }
        classList.append(row);
      }
      if(classList.childElementCount>1)blocks.splice(4,0,classList);
    }
    content.replaceChildren(...blocks);
    foot.textContent=team?(demo?'Local preview · One demo learner. Only staff can confirm a spoken explanation.':'Refreshes every 10 seconds. Verify after hearing the learner explain the method.'):
      'Practice is separate from SAT marks. Your teacher can confirm a spoken explanation.';
    content.scrollTop=prev;
    if(focus)content.querySelector('[data-row="'+focus+'"]')?.focus({preventScroll:true});
  }
  async function poll(){
    const token=++serial;
    await signalQueue;
    if(token!==serial||!overview.open)return;
    try{
      if(team){
        const data=await request(meta.team);
        if(token!==serial||!overview.open)return;
        roster=data.students;demo=data.preview;
      }else await load();
      if(token===serial&&overview.open){
        if(!team&&offline)throw Error('Reconnect to see your latest practice.');
        render();
      }
    }catch(e){if(token===serial)foot.textContent=e.message;}
  }
  function open(staff=false){
    if(root.classList.contains('is-classroom-live')&&!staff)return;
    team=staff;switcher.hidden=true;
    kicker.textContent='NOVEL PREP    /    SAT MATH    /    1.1';
    title.textContent=team?'Teaching notes':'My learning record';
    content.replaceChildren(el('div','npl-empty','Loading your record…'));foot.textContent='';
    if(!overview.open)overview.showModal();
    content.scrollTop=0;poll();clearInterval(loop);
    if(team)loop=setInterval(()=>{if(!document.hidden)poll();},10000);
  }
  window.NPEvidence={domains,coreSkills,extensions,code,milestones,marks,milestonesText,allSkills,foundations,get profile(){return state;},read,context,phase,describe,date,skills,stage,aloud,send,load,log,open,
    get ready(){return state.revision>=0&&!offline;},get offline(){return offline;},
    live(active){panel.disabled=active;if(active&&!team&&overview.open)overview.close();}};
  const requested=new URL(location.href).searchParams.get('panel');
  if(requested==='record'||(requested==='teacher'&&meta.team)){
    window.addEventListener('load',()=>open(requested==='teacher'),{once:true});
  }
  load();
})();
