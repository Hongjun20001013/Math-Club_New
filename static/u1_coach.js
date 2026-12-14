/* Unit 1.2–1.5. Independent checks are graded on the server. Demonstrations
   are isolated from saved evidence, including when a class starts mid-check. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-cm-viewer][data-u1]');
  if(!root)return;
  const slug=root.dataset.lessonSlug,section=root.dataset.section;
  if(!/^1\.[2345]$/.test(section))return;
  const url='/practice/materials/api/u1/'+encodeURIComponent(slug)+'/coach';
  const provider=document.querySelector('#s11-tutor')?.dataset.provider;
  const el=(tag,cls,copy)=>{
    const x=document.createElement(tag);
    if(cls)x.className='uc-'+cls;
    if(copy!=null)x.textContent=copy;
    return x;
  };
  const btn=(cls,label,action)=>{
    const b=el('button',cls,label);
    b.type='button'; b.onclick=action;
    return b;
  };
  const dialog=el('dialog','dialog');
  dialog.setAttribute('aria-labelledby','uc-title');document.body.append(dialog);
  const stages=['Understand|理解','Solve|独立解题','Find errors|辨错','Apply|迁移','Recall|复测'];
  const goals=['concept','solve','trap','transfer','recall'];
  const labels=['Solve|独立解题','Apply|迁移','Day 1|隔天复测','Week 1|一周复测','Understand|理解','Spot the error|辨错'];
  let zh=false,profile,topics,cues,names,clock=0,timer;
  let page=1,skill=1,mode='plan',busy=false,version=0,state=null,chat=null,draft='',err='',depth=0,sessionDemo=false;
  let foundations={},routes=[],pageRoutes={},drill=null,showMore=false,unavailable=false;
  const live=()=>root.matches('.is-classroom-live,.is-focus-mode');
  const tr=s=>{const a=(s||'').split('|');return zh&&a.length>1?a[1]:a[0]};
  const now=()=>profile?profile.now+((performance.now()-clock)/1000):0;
  const entry=i=>profile?.skills?.[i];
  const due=i=>!!entry(i)?.due&&entry(i).due<=now();
  const summary=()=>{
    const ready=!!profile&&!live();
    const rows=[1,2,3,4].map(i=>({id:i,name:tr(names?.[i-1]),...(ready?entry(i):{}),dueNow:ready&&due(i)}));
    return {ready,total:4,complete:rows.filter(s=>s.journey?.complete).length,due:rows.filter(s=>s.dueNow).length,skills:Object.fromEntries(rows.map(s=>[s.id,s]))};
  };
  function sync(r){
    if(r.names){names=r.names;topics=r.topics;cues=r.cues;foundations=r.foundations||{};routes=r.routes||[];pageRoutes=r.pages||{}}
    if(live()||r.live){profile=null}
    else if(r.profile&&(!profile||r.profile.revision>=profile.revision)){
      profile=r.profile;clock=performance.now();
    }
    if(!r.names&&!r.profile)return;
    clearTimeout(timer);
    const times=[1,2,3,4].map(i=>entry(i)?.due-now()).filter(d=>d>0);
    if(times.length)timer=setTimeout(()=>{load();},Math.min(...times)*1000+250);
    window.dispatchEvent(new CustomEvent('u1-progress',{detail:summary()}));
  }
  async function api(body){
    const res=await fetch(url,{credentials:'same-origin',cache:'no-store',
      method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name="csrf-token"]')?.content||''},
      body:body?JSON.stringify({...body,page,skill}):undefined});
    if(!res.headers.get('Content-Type')?.includes('application/json'))throw Error(tr('Sign in again, then reopen your plan.|请重新登录后打开学习计划。'));
    const r=await res.json();
    if(!r.ok)throw Error(r.error);
    return r;
  }
  async function load(){
    try{sync(await api());if(mode==='plan'&&dialog.open&&!busy)paint()}catch{}
  }
  function target(i){
    const j=entry(i)?.journey;
    if(due(i))return 'recall';
    return j?.target||'concept';
  }
  function caption(i){
    const s=entry(i);
    if(!s)return tr('Start here|开始');
    if(s.journey.complete)return tr('All five checks passed|五项检查已通过');
    if(due(i))return tr('Recall due now|现在复测');
    if(s.journey.waiting){
      const when=new Date(s.due*1000).toLocaleString(zh?'zh-CN':'en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      return tr(s.level===2?'Day 1|隔天复测':'Week 1|一周复测')+' · '+when;
    }
    return tr(stages[goals.indexOf(target(i))]);
  }
  const hasGate=g=>g==='concept'||g==='trap';
  async function begin(guided=false,fresh=false){
    const goal=target(skill);
    const gate=guided?'concept':!sessionDemo&&hasGate(goal)?goal:undefined;
    draft='';state=null;drill=null;mode='practice';
    await turn({action:'start',gate,guided,demo:sessionDemo,fresh});
  }
  async function turn(req){
    if(busy)return;
    const token=++version;
    busy=true;err='';paint();
    try{
      const r=await api(req);
      if(token!==version||!dialog.open)return;
      sync(r);
      if(req.action==='ask'){
        if(r.skill!==skill)depth=0;
        skill=r.skill;chat={...r,prompt:r.question,question:req.text};
        depth=Math.min(2,depth+1);
        if(r.scaffold)depth=2;
        if(r.probe&&!sessionDemo&&!live())showProbe(r.probe);
      }else if(req.action==='probe'){
        if(!sessionDemo&&!live())showProbe(r);
      }else state=r;
      draft='';
    }catch(e){if(token===version)err=e.message}
    finally{if(token===version){busy=false;paint()}}
  }
  function reset(i){
    skill=i;chat=null;state=null;drill=null;showMore=false;unavailable=false;depth=0;draft='';err='';
  }
  function select(i){
    if(busy)return;
    reset(i);
    if(mode==='coach'&&!sessionDemo)paint();else begin();
  }
  function openPlan(){if(busy)return;mode='plan';reset(skill);paint()}
  function rail(grid){
    const aside=el('aside','rail'),logo=el('div','brand');
    logo.append(el('span','sigil','✦'),el('span','cap','SAT  '+section+'   /   ALGEBRA'));
    aside.append(logo,el('p','name',tr(sessionDemo?'Class practice|课堂练习':'My skills|我的技能')));
    const nav=el('nav','tabs');nav.setAttribute('aria-label',tr('Choose a skill|选择技能'));
    names.forEach((name,j)=>{
      const done=!sessionDemo&&entry(j+1)?.journey?.complete;
      const b=btn('tab',null,()=>select(j+1));
      b.append(el('span','number',done?'✓':'0'+(j+1)),el('span','skill',tr(name)));
      b.setAttribute('aria-pressed',String(mode!=='plan'&&skill===j+1));
      nav.append(b);
    });
    aside.append(nav);
    const s=summary();
    aside.append(el('p','tally',sessionDemo?tr('Demonstration · No credit|课堂演示 · 不计分'):
      s.complete+'/4 '+tr('skills complete|项技能完成')+(s.due?'  ·  '+s.due+' '+tr('due|待复测'):'')));
    grid.append(aside);
  }
  function dots(i){
    const s=entry(i), box=el('div','dots');
    stages.forEach((label,j)=>{
      const mark=el('span','mark',tr(label)),passed=s?.journey?.passed?.[goals[j]];
      if(passed)mark.dataset.passed='1';
      else if(target(i)===goals[j])mark.dataset.current='1';
      mark.setAttribute('aria-label',tr(label)+(passed?tr(', passed|，已通过'):tr(', pending|，待完成')));
      box.append(mark);
    });return box;
  }
  function plan(area){
    area.append(el('p','lead',tr('A hint makes this round guided. Pass a new example on your own, then return after one day and one week.|使用提示后，只记录为引导练习。独立完成新题并通过迁移后，隔天和一周再来复测。')));
    for(let i=1;i<=4;i++){
      const row=btn('row',null,()=>select(i)),s=entry(i);
      const title=el('div','rowtitle');
      title.append(el('strong','',tr(names[i-1])),el('span','next',caption(i)+'  →'));
      row.append(title,dots(i));
      if(s?.guided||s?.errors)row.append(el('small','history',tr('Guided|引导完成')+' '+s.guided+'   ·   '+tr('Errors|错误')+' '+s.errors));
      area.append(row);
    }
  }
  // Review is a reversible view over the current dialog. A probe never
  // submits a lesson answer or edits an active workshop card.
  function showProbe(data){
    drill=data;showMore=false;unavailable=false;dialog.scrollTop=0;
  }
  function diagnose(topic,round=0,value){
    if(live()||sessionDemo||busy)return;
    const fallback=(mode==='coach'&&skill===topics[page-1]&&pageRoutes[page])||routes[skill-1];
    return turn({action:'probe',topic:topic||fallback,round,value});
  }
  function reviewButton(){
    const b=btn('quiet',tr('Find the missing step|找出卡点'),()=>{
      if(chat?.probe&&mode==='coach'){showProbe(chat.probe);paint()}
      else diagnose();
    });
    b.classList.add('uc-diagnose');return b;
  }
  function revisit(){
    if(live()||sessionDemo||!drill)return;
    const failed=()=>{if(dialog.open&&drill&&!live()){unavailable=true;paint()}};
    try{
      if(!window.U1Path?.revisit)return failed();
      const result=window.U1Path.revisit(drill.lesson,drill.slide,drill.topic,zh);
      if(result===false)return failed();
      if(result?.catch)result.catch(failed);
    }catch{failed()}
  }
  function returnToSlide(){
    if(live()||sessionDemo)return;
    dialog.close();
    // Keep the locked answer intact, including on the alternate solution page.
    if(+root.dataset.s11===page)root.querySelector('.ua-solution:not([hidden]) .ua-return')?.click();
  }
  function review(area){
    const d=drill,answered=typeof d.checked==='boolean',tag='1.'+d.lesson;
    const key=section==='1.4'?['balance','slope','intersection','model']:routes;
    const main=[...new Set([d.topic,...key])],other=Object.keys(foundations).filter(k=>!main.includes(k));
    const topicsRow=el('div','routes');topicsRow.setAttribute('aria-label',tr('Choose the difficult step|选择你卡住的步骤'));
    for(const k of showMore?[...main,...other]:main){
      if(!foundations[k])continue;
      const b=btn('route',tr(foundations[k]),()=>{if(k!==d.topic)diagnose(k)});
      b.dataset.topic=k;b.setAttribute('aria-pressed',String(k===d.topic));topicsRow.append(b);
    }
    if(other.length){
      const more=btn('route',tr(showMore?'Less −|收起 −':'More +|更多 +'),()=>{showMore=!showMore;paint()});
      more.setAttribute('aria-expanded',String(showMore));topicsRow.append(more);
    }
    area.append(topicsRow);
    const card=el('div','probe');card.dataset.topic=d.topic;card.dataset.round=d.round;
    const badge=tr(d.round?'New example|换个例子':chat?.probe===d&&['cloud','device'].includes(chat.source)?
      'AI selected · Quick check|AI 选题 · 小测':'Quick check|小测');
    card.append(el('span','cap',tag+'   /   '+badge),el('p','question',tr(d.q)));
    if(!answered){
      const options=el('div','probe-options');
      d.options.forEach((option,j)=>{
        const b=btn('option',tr(option),()=>diagnose(d.topic,d.round,j));b.dataset.index=j;options.append(b);
      });
      card.append(options);area.append(card);
      area.append(el('p','note',tr('Pick another topic above if this feels easy. These examples never count toward mastery.|如果这里很熟悉，可切换到别的卡点。这些小题不计入掌握进度。')));
    }else{
      card.dataset.correct=String(d.checked);
      const result=el('div','probe-result');
      result.setAttribute('role','status');
      const choice=el('strong','',tr('You picked |你选了 ')+tr(d.chosen));
      result.append(choice,el('span','',tr(d.feedback)));
      card.append(result,el('div','proof',d.why));
      area.append(card);
      const mini=el('div','minute'),row=el('div','rowtitle');
      row.append(el('span','cap',tr('1-minute review|一分钟回顾')),
        btn('model',tr('Explore |打开 ')+tag+' · '+d.slide+'  ↗',revisit));
      mini.append(row,el('p','lead',tr(d.review)));
      if(d.follow&&foundations[d.follow]){
        const extra=btn('model',tr('Check one more idea · |再检查一步 · ')+tr(foundations[d.follow])+' →',()=>diagnose(d.follow));
        extra.classList.add('uc-follow');mini.append(extra);
      }
      if(unavailable)mini.append(el('p','note',tr('The model is unavailable. Use the example above or retry later.|互动图暂时无法打开。可先参考上面的例题，稍后再试。')));
      area.append(mini);
      if(d.checked)area.append(el('p','lead',tr(state?.feedback||chat?.focus||cues[page-1])));
    }
    const actions=el('div','actions');
    if(!answered){
      if(mode==='coach')actions.append(btn('quiet',tr('Try a smaller step|拆成小步'),()=>begin(true)));
      actions.append(btn('model',tr('Explore |打开 ')+tag+' · '+d.slide+'  ↗',revisit));
      if(unavailable)area.append(el('p','note',tr('Model unavailable. Choose an answer for a worked example.|模型暂不可用，选择一个答案即可查看讲解。')));
    }else{
      const j=entry(skill)?.journey;
      const wait=(j?.waiting&&!due(skill))||j?.complete||(!state?.guided&&state?.card?.helped&&[2,3].includes(state.card.stage));
      if(!d.round)actions.append(btn(d.checked?'quiet':'go',tr('Check another example|换个例子再试'),()=>diagnose(d.topic,1)));
      actions.append(btn(d.checked?'go':'quiet',tr(wait?'New warm-up →|新热身题 →':'Try independently →|换题独立做 →'),()=>begin(false,true)));
      if(wait)area.append(el('p','note',tr('A warm-up leaves your scheduled recall in place.|热身练习不会提前解锁复测。')));
    }
    actions.append(btn('return',tr('Back to original|回到原题'),returnToSlide));
    area.append(actions);
  }
  function coach(area){
    const original=skill===topics[page-1];
    if(chat?.question)area.append(el('p','me',chat.question));
    if(chat||original){
      const cue=el('div','cue');
      if(chat?.prompt)cue.append(el('p','lead',tr(chat.prompt)));
      cue.append(el('span','cap',chat?.source==='cloud'||chat?.source==='device'?tr('AI selected · Reviewed prompt|AI 选问 · 教研提示'):tr('Think it through|先想一想')),
        el('p','question',tr(chat?.reply||cues[page-1])));
      area.append(cue);
    }else area.append(el('p','lead',tr('What feels unclear? Try a small example or ask about this skill.|哪一步不清楚？试一道简化题或说说你的困惑。')));
    const chips=el('div','actions');
    if(depth<2)chips.append(btn('quiet',tr('Another hint|换个提示'),()=>turn({action:'ask',text:'',depth:depth||1})));
    chips.append(btn('quiet',tr('Try a smaller step|拆成小步'),()=>begin(true)),btn('go',tr('Practice alone →|独立练习 →'),()=>begin()));
    if(!sessionDemo&&routes.length)chips.prepend(reviewButton());
    area.append(chips);
    const form=el('form','ask'),box=el('textarea','input');
    box.rows=2;box.maxLength=360;box.required=true;box.value=draft;
    box.placeholder=tr(chat?.scaffold?'Enter a number for this mini-check or ask for help…|输入这道小题的数值答案，或继续提问…':'Ask about the method in English or Chinese…|写下你卡住的地方，中文或英文均可…');
    box.setAttribute('aria-label',box.placeholder);box.oninput=()=>draft=box.value;
    const ask=el('button','go',tr('Ask →|提问 →'));
    ask.type='submit';form.append(box,ask);
    form.onsubmit=e=>{
      e.preventDefault();if(!draft.trim())return;
      if(/[\u3400-\u9fff]/.test(draft))zh=true;
      turn({action:'ask',text:draft.trim(),depth});
    };
    area.append(form,el('p','note',tr(provider==='cloud'?'AI may process your question to select a reviewed hint. Do not enter personal information.|提问可能由云端 AI 选配提示，请勿输入个人信息。':'Hints support practice. Only independent checks count toward progress.|提示用于引导练习，只有独立完成的检查才计入进度。')));
  }
  function practice(area){
    const c=state?.card;
    if(!state)return;
    if(!sessionDemo&&!state.guided)area.append(dots(skill));
    if(state.done){
      const independent=state.tag==='independent'&&!state.guided;
      const label=independent?tr('Independent check passed|本次独立通过'):state.tag==='warmup'?tr('Warm-up complete|热身完成'):tr('Worked together|引导练习');
      area.append(el('p','result',label),el('div','proof',state.why));
      if(state.explanation)area.append(el('p','lead',tr(state.explanation)));
      if(!sessionDemo){
        const next=caption(skill);
        area.append(el('p','lead',!independent?tr('Try a fresh problem without help. Your independent record is separate.|换一道新题独立完成。引导练习和独立结果分别记录。'):next));
      }
      const actions=el('div','actions');
      const ready=entry(skill)?.journey?.waiting||entry(skill)?.journey?.complete;
      actions.append(btn('go',sessionDemo?tr('Another demo →|再演示 →'):ready?tr('Warm up →|热身练习 →'):independent?tr('Continue →|继续 →'):tr('Fresh problem →|换题独立做 →'),()=>begin()));
      if(!sessionDemo)actions.append(btn('quiet',tr('Review skills|查看进度'),openPlan));
      area.append(actions);return;
    }
    if(!c)return;
    const send=(action,value)=>turn({action,value,gate:c.gate,token:c.token,demo:sessionDemo,guided:state.guided===true&&!sessionDemo});
    const stage=state.guided||c.helped?tr('Guided|引导练习'):c.extra?tr('Warm-up|热身练习'):tr('Independent|独立挑战');
    area.append(el('p','stage',stage+'  ·  '+tr(c.reason?'Explain why|解释原因':labels[c.stage])));
    if(c.stem){
      const [s,ans]=c.stem.split('   ✓ ');
      area.append(el('p','stem',tr(s)+'   ✓ '+ans));
    }
    area.append(el('div','question',tr(c.q)));
    if(state.feedback){
      const help=el('p','help',tr(state.feedback));
      help.setAttribute('role','status');area.append(help);
    }
    if(c.choices){
      const choices=el('div','choices');
      c.choices.forEach((option,i)=>{
        const b=btn('option',String.fromCharCode(65+i)+'   '+tr(option),()=>send('check',i));b.disabled=c.misses.includes(i);choices.append(b);
      });
      area.append(choices);
    }else{
      const form=el('form','answer'),field=el('input','input');
      field.type='text';field.autocomplete='off';field.required=true;field.maxLength=40;
      field.placeholder=tr('Number or fraction|数字或分数');field.value=draft;
      field.setAttribute('aria-label',field.placeholder);
      field.oninput=()=>draft=field.value;
      const b=el('button','go',tr('Check →|检查 →'));b.type='submit';
      form.append(field,b);form.onsubmit=e=>{e.preventDefault();send('check',draft.trim())};
      area.append(form);
    }
    const actions=el('div','actions');
    if(!sessionDemo&&routes.length&&(c.helped||state.guided))actions.append(reviewButton());
    if(!c.hintUsed)actions.append(btn('quiet',tr('Hint|提示'),()=>send('hint')));
    if(c.tries>=2)actions.append(btn('quiet',tr('See the method|看解法'),()=>send('reveal')));
    area.append(actions);
    area.append(el('p','note',tr(sessionDemo?'Class demo · no saved attempts|课堂演示 · 不记录作答':
      state.guided||c.helped?'Guided work is separate. Try the next new problem on your own.|引导作答单独记录。下一道新题请独立完成。':
      c.extra?'Your recall check stays locked until its due date.|本次热身不提前解锁复测。':'A hint or a retry makes this a guided attempt.|使用提示或重试后，本次只计为引导练习。')));
  }
  function paint(){
    if(!dialog.open)return;
    window.MathJax?.typesetClear?.([dialog]);
    const grid=el('div','layout'),area=el('div','body');
    if(names)rail(grid);
    const top=el('div','top');
    if(!sessionDemo&&names){
      if(drill){
        top.append(btn('quiet',tr(mode==='practice'?'← Practice|← 练习':'← Coach|← 辅导'),()=>{drill=null;paint()}));
      }else top.append(btn('quiet',mode==='plan'?tr('← Coach|← 辅导'):tr('My plan|学习计划'),()=>{
        if(mode==='plan'){mode='coach';reset(topics[page-1]);paint()}else openPlan();
      }));
    }
    const lang=btn('quiet',zh?'English':'中文',()=>{zh=!zh;paint()});
    const close=btn('close','×',()=>dialog.close());
    close.setAttribute('aria-label',tr('Close|关闭'));top.append(lang,close);
    area.append(top,el('span','cap',(drill?tr('Guided · no credit|引导 · 不计分'):sessionDemo?tr('Class demo|课堂演示'):tr(mode==='plan'?'Skill review|学习进度':mode==='coach'?'Private coaching|私人辅导':'Practice studio|练习室'))+'  /  '+section+'  ·  '+String(page).padStart(2,'0')));
    const heading=el('h2','title',drill?tr(drill.title):mode==='plan'?tr('My learning plan|我的学习计划'):tr(names?.[skill-1])||'…');heading.id='uc-title';area.append(heading);
    if(err){
      const note=el('p','help',err);note.setAttribute('role','alert');
      area.append(note,btn('quiet',tr('Reload|重新加载'),()=>open(mode,page,skill-1)));
    }
    if(names){if(drill)review(area);else if(mode==='plan')plan(area);else if(mode==='coach')coach(area);else practice(area)}
    if(busy){
      area.setAttribute('aria-busy','true');
      area.append(el('p','note',tr('Checking…|核验中…')));
      for(const node of [...grid.querySelectorAll('button'),...area.querySelectorAll('button,input,textarea')])if(node!==close)node.disabled=true;
    }
    grid.append(area);dialog.replaceChildren(grid);
    if(window.MathJax?.typesetPromise)window.MathJax.typesetPromise([grid]).catch(()=>{});
    if(!busy)area.querySelector('.uc-answer input')?.focus({preventScroll:true});
  }
  async function open(which='coach',index=1,topic){
    const token=++version;
    dialog.scrollTop=0;
    mode=which;page=Number(index)||1;sessionDemo=live();
    reset(1);busy=true;
    if(!dialog.open)dialog.showModal();
    paint();
    try{
      const r=await api();if(token!==version||!dialog.open)return;
      sync(r);sessionDemo=live()||r.live;
      const hinted=Number.isInteger(topic)&&topic>=0&&topic<4?topic+1:null;
      reset(which==='coach'?topics[page-1]:(hinted||topics[page-1]||1));
      busy=false;
      if(sessionDemo||which==='practice')return begin();
      if(which==='coach'&&routes.length&&+root.dataset.s11===page&&
        Array.from(root.querySelectorAll('.ua-feedback[data-mark=no],.ua-response[data-mark=no],.uv-feedback[data-result=retry]'))
          .some(node=>node.getClientRects().length&&!node.closest('.ua-mini')&&!node.closest('.ua-predict')?.querySelector('.ua-bridge[open]'))){
        return diagnose();
      }
      paint();
    }catch(e){if(token===version){busy=false;err=e.message;paint()}}
  }
  dialog.addEventListener('close',()=>{if(!dialog.open){version++;busy=false;reset(1);dialog.replaceChildren()}});
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  root.addEventListener('click',e=>{
    if(live()||e.target.closest('.ua-mini')||!e.target.closest('.ua-choice[data-mark=no],.uv-guess[data-result=retry]'))return;
    const response=e.target.closest('.ua-choices,.uv-guesses')?.nextElementSibling;
    if(!response?.matches('.ua-response,.uv-feedback')||response.querySelector('.uc-inline'))return;
    const jump=btn('inline',tr('Find the missing step →|找出卡点 →'),()=>{if(!live())open('coach',+root.dataset.s11)});
    response.append(' ',jump);
  });
  let teaching=live();
  new MutationObserver(()=>{
    if(teaching!==live()){
      teaching=live();profile=null;if(dialog.open)dialog.close();
      window.dispatchEvent(new CustomEvent('u1-progress',{detail:summary()}));
      if(!teaching)load();
    }
  }).observe(root,{attributes:true,attributeFilter:['class']});
  window.UnitCoach={open,summary,active:()=>dialog.open,close:()=>dialog.close()};
  load();
})();
