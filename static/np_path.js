/* UI for any lesson using the server-owned Novel Prep practice protocol.
   The course supplies labels, the student record and its navigation adapter. */
(()=>{
  'use strict';
  const phases=['concept','solve','trap','transfer','recall'];
  const names=['Understand','Solve','Spot errors','Apply','Recall'];
  const tags=['Concept check','Solve independently','Spot the error','Try transfer','Test recall'];
  const el=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
  const btn=(cls,text,click)=>{const e=el('button',cls,text);e.type='button';e.onclick=click;return e;};
  const fmt=n=>String(n).padStart(2,'0');
  function gem(values){
    const mark=el('div','nppath-art');
    const n=values.filter(Boolean).length;
    mark.setAttribute('aria-hidden','true');
    let lines='';
    for(let i=0;i<5;i++){
      const light=values[i];
      lines+='<g transform="rotate('+i*72+' 160 116)"><path d="M160 116 124 65 160 15 196 65Z" fill="'+(light?'url(#pathAmber)':'url(#pathViolet)')+'" stroke="'+(light?'#ffe2ac':'#d5c8ff')+'" stroke-width="1.25"/><path d="M124 65 160 15 145 66 160 116Z" fill="#ffffff5b"/><path d="M196 65 160 15 174 66 160 116Z" fill="#13084461"/><path d="M160 15 174 66 145 66Z" fill="#fff4ff38"/><path d="M160 116 145 66 174 66Z" fill="#18052f50"/><path d="M124 65 145 66H174L196 65" fill="none" stroke="#fff8" stroke-width=".9"/></g>';
    }
    mark.innerHTML='<svg viewBox="0 0 320 238"><defs><linearGradient id="pathViolet" x2=".85" y2="1"><stop stop-color="#faf4ff"/><stop offset=".27" stop-color="#aa81ff"/><stop offset=".6" stop-color="#7849e3"/><stop offset="1" stop-color="#2b1168"/></linearGradient><linearGradient id="pathAmber" x2="1" y2="1"><stop stop-color="#fff8de"/><stop offset=".42" stop-color="#ffcf6b"/><stop offset="1" stop-color="#a44e10"/></linearGradient></defs><g stroke="#f9dda955" fill="none"><ellipse cx="160" cy="116" rx="154" ry="48" transform="rotate(-28 160 116)"/><circle cx="160" cy="116" r="111" stroke-dasharray="1 5" stroke-width="2"/></g>'+lines+'<circle cx="160" cy="116" r="33" fill="#241141" stroke="#f0d4a6"/><text x="160" y="124" fill="#fff4de" font-family="Georgia" font-size="24" text-anchor="middle">'+n+' / 5</text></svg>';
    return mark;
  }
  window.NPCreatePath=({record,skills,launch,live,lesson,group,root,code=(_,i)=>fmt(i+1)})=>{
    const panel=el('dialog','nppath');
    panel.setAttribute('aria-labelledby','nppath-heading');
    document.body.append(panel);
    const get=id=>record.read(id);
    const route=id=>get(id).journey||{passed:{},target:'concept',continuing:[]};
    const byId=id=>skills.find(s=>s[0]===id);
    const values=id=>phases.map(k=>!!route(id).passed[k]);
    const task=(id)=>{
      const j=route(id), s=get(id);
      const level=phases.indexOf(j.target);
      const checkpoint=j.target==='concept'||j.target==='trap'?j.target:null;
      const waiting=j.waiting||j.complete;
      const reason= j.complete?'All five checks passed, including both delayed questions.':
        j.due?'A new question is ready. See what you can recall without help.':
        j.continuing?.length?'Continue where you stopped. Your earlier work is saved.':
        j.waiting?'Next recall opens '+record.date(s.due)+'. Extra practice does not unlock it early.':
        s.needsReason?'You have the calculation. Explain why it works.':
        s.inFlight?'Finish your open question before starting another.':
        s.flag||s.last==='guided'||s.last==='worked'?'Your previous try was guided. Use fresh numbers without a hint.':
        level===0&&record.profile.context[id]?.corrected?'You corrected the original with help. Try the idea on your own.':
        level===0&&record.profile.original?.[id]===false?'Your first answer showed a gap. Check the underlying idea.':
        [byId(id)[2],'Find the answer to a new problem on your own.','Correct a tempting mistake in someone else’s solution.',
          'Change the situation. Solve the new problem and justify your reasoning.','Recall it in a fresh setting.'][level];
      return {id,gate:checkpoint,why:reason,label:waiting?'Warm up':j.continuing?.length||s.inFlight&&!j.due&&!checkpoint?'Resume':tags[level],waiting};
    };
    const domains=record.domains||[];
    const core=record.coreSkills||skills,extras=record.extensions||[];
    const training=[
      {level:1,owner:5,name:'One step'}, {level:2,owner:5,name:'Two steps'},
      {level:3,owner:5,name:'Both sides'}, {level:4,owner:21,name:'Distribute'},
      {level:5,owner:21,name:'Fractions'}, {level:6,owner:27,name:'Equal shares'}
    ];
    // The workshop has its own evidence. It can direct attention to a weak
    // prerequisite but cannot grant an application or a recall milestone.
    function workshop(id){
      if(!domains.length||!window.NPWorkshop||live())return null;
      const state=window.NPWorkshop.status();
      const direct=training.filter(step=>id===undefined||step.owner===id);
      if(!direct.length)return null;
      return direct.map(step=>{
        const log=state.ready&&state.levels[step.level];
        const complete=!!log&&log.level===4;
        const due=!!log&&log.level>=2&&log.level<4&&log.due<=state.now;
        const needs=!!log&&log.level<2&&(log.flag||log.helped||(!log.level&&(log.guided||log.errors)));
        const action=due?'Recall due':needs?'Review a step':log?.level===1?'Try a new case':'Workshop';
        const rank=due?0:needs?1:log?.level===1?2:!log?.level?3:complete?5:4;
        return {...step,rank,complete,due,needs,action};
      }).sort((a,b)=>a.rank-b.rank||Number(state.next===b.level)-Number(state.next===a.level))[0];
    }
    function priority(id){
      const s=get(id),j=route(id),p=record.profile;
      if(j.due)return 0;
      if(j.complete)return 10;
      if(j.waiting)return 9;
      if(s.inFlight||j.continuing?.length)return 1;
      if(s.flag||s.last==='guided'||s.last==='worked'||p.context[id]?.unresolved)return 2;
      const entry=workshop(id);
      if(entry?.needs||entry?.due)return 2.5;
      if(p.original?.[id]===false&&!s.level)return 3;
      if(values(id).some(Boolean))return 4;
      return p.context[id]?.hints?5:6;
    }
    function recommend(exclude,pool=core.map(([id])=>id)){
      return pool.filter(id=>id!==exclude).sort((a,b)=>priority(a)-priority(b)||((get(a).due||0)-(get(b).due||0)))[0];
    }
    function next(id){
      const plan=task(id);
      if(!plan.waiting)return plan;
      const other=recommend(id);
      if(other===undefined||priority(other)>=9)return {...plan,overview:true,label:'Review my plan'};
      return {...task(other),why:plan.why,label:'Next · '+byId(other)[3]};
    }
    function run(plan){
      if(live())return;
      if(panel.open)panel.close();
      if(plan.overview){open();return;}
      launch(plan.id,plan.gate);
    }
    function meter(id,current){
      const track=el('ol','nppath-stages');
      const checked=values(id);
      phases.forEach((name,i)=>{
        const step=el('li',checked[i]?'is-good':'');
        if(name===current)step.setAttribute('aria-current','step');
        step.append(el('b','',checked[i]?'✓':i+1),el('span','',names[i]));
        if(checked[i])step.setAttribute('aria-label',names[i]+' passed');
        track.append(step);
      });
      return track;
    }
    let selected,focus,rows,primary,heading,rec,track,tabs,assist,extension,extraRows;
    function setDomain(id){
      if(!domains.length)return;
      const index=domains.findIndex(d=>d.ids.includes(id));
      for(const [i,button] of Array.from(tabs.children).entries()){
        button.setAttribute('aria-pressed',String(index===i));
      }
      for(const row of rows.children){
        row.hidden=!domains[index]?.ids.includes(+row.dataset.skill);
      }
      rows.hidden=index<0;
      if(index<0)extension.open=true;
      else if(extension.dataset.active==='extra')extension.open=false;
      extension.dataset.active=index<0?'extra':'core';
    }
    function groups(){
      if(!domains.length)return;
      for(const [i,domain] of domains.entries()){
        const button=tabs.children[i];
        const complete=domain.ids.filter(id=>route(id).complete).length;
        const due=domain.ids.filter(id=>route(id).due).length;
        button.lastChild.textContent=record.ready?complete+' / '+domain.ids.length:domain.ids.length+' skills';
        button.classList.toggle('is-due',!!due);
        button.setAttribute('aria-label',domain.name+(record.ready?', '+complete+' of '+domain.ids.length+' complete':'')+(due?', '+due+' due for recall':''));
      }
      const state=window.NPWorkshop?.status();
      assist.hidden=!state;
      if(state){
        const best=workshop();
        if(!best)return;
        assist.querySelector('small').textContent=state.ready?state.count+' / 5 transfer checks passed':'Step-by-step practice';
        for(const step of training.slice(0,5)){
          const log=state.ready&&state.levels[step.level];
          const chip=assist.querySelector('[data-level="'+step.level+'"]');
          const due=!!log&&log.level>=2&&log.level<4&&log.due<=state.now;
          const achieved=log?.level>=2;
          chip.classList.toggle('is-due',due);
          chip.classList.toggle('is-earned',achieved);
          chip.classList.toggle('is-next',!best.complete&&step.level===best.level);
          chip.firstChild.textContent=due?'↻':achieved?'✓':step.level;
          const note=due?'Recall due':log?.level===4?'Both recall checks passed':achieved?'Transfer passed':log?.level===1?'Transfer next':log?.flag?'Try again after help':'New';
          chip.setAttribute('aria-label',step.name+' · '+note);
          chip.title=step.name+' · '+note;
        }
      }
    }
    function createGroups(){
      tabs=el('div','nppath-domains');
      tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Choose an ability');
      for(const d of domains){
        const b=btn('nppath-domain','',()=>show(recommend(undefined,d.ids),true));
        b.append(el('strong','',d.name),el('small',''));tabs.append(b);
      }
      extension=el('details','nppath-extra');
      extraRows=el('div','nppath-rows');
      extension.append(el('summary','','Optional extensions'),extraRows);
      extension.addEventListener('toggle',event=>{
        // A folded extra section should never leave the skill list empty.
        if(event.target===extension&&!extension.open&&rows.hidden&&panel.open)show(rec,true);
      });
      assist=el('div','nppath-support');
      const lead=el('div','nppath-support-title');
      lead.append(el('b','','Solve workshop'),el('small',''));
      const steps=el('div','nppath-steps');
      for(const step of training.slice(0,5)){
        const go=btn('nppath-step','',()=>{if(!live()){panel.close();window.NPWorkshop.open(step.level);}});
        go.dataset.level=step.level;
        go.append(el('i','',step.level),el('span','',step.name));steps.append(go);
      }
      assist.append(lead,steps);
    }

    function show(id,reset=false){
      selected=id;setDomain(id);
      const current=task(id),s=get(id),j=route(id),v=values(id);
      const selectedItem=byId(id);
      const stage=phases.indexOf(j.target);
      const status=j.complete?'Five checks passed':j.due?'Review due':j.waiting?'Recall scheduled':
        stage===0?'Understand the idea':names[stage];
      const optional=extras.some(([n])=>n===id);
      const badge=el('div','nppath-kicker',(optional?'Optional · ':'')+status);
      const name=el('h3','',selectedItem[1]);
      const copy=el('p','',current.why);
      const controls=el('div','nppath-do');
      const start=btn('nppath-begin',current.label+'   →',()=>run(current));
      const lessonLink=btn('nppath-lesson','See lesson',()=>{panel.close();lesson(id);});
      controls.append(start,lessonLink);
      const step=workshop(id);
      if(step&&(step.needs||step.due||id===27)){
        const practice=btn('nppath-scaffold',id===27?'Reverse the problem  ↗':step.action+' · '+step.name+'  ↗',()=>{
          if(!live()){panel.close();window.NPWorkshop.open(step.level);}
        });
        controls.append(practice);
      }
      const reminders=el('div','nppath-reminders');
      reminders.append(el('span','',s.level>=3?'✓ Day 1':'○ Day 1'),el('span','',s.level>=4?'✓ Week 1':'○ Week 1'));
      const notes=el('div','nppath-guide',s.level>=2?'Recall uses two new problems.':'Pass transfer to schedule recall.');
      if(s.level<2&&s.guided>0)notes.textContent='Guided attempts · '+s.guided+'. Pass transfer to schedule recall.';
      if(s.level>=2)notes.textContent=s.proof?'Teacher confirmed your explanation.':'Explain it aloud. '+record.aloud[id];
      focus.replaceChildren(gem(v),badge,name,copy,controls,reminders,notes);
      if(!record.ready){
        start.disabled=true;copy.textContent=record.offline?'Your record is unavailable. Reconnect to resume.':'Loading your record…';
      }
      for(const row of panel.querySelectorAll('.nppath-row'))row.setAttribute('aria-pressed',String(Number(row.dataset.skill)===id));
      track.replaceChildren(meter(id,j.target));
      const currentRow=rows.querySelector('[aria-pressed=true]');
      if(reset&&currentRow)rows.scrollTop=Math.max(0,currentRow.offsetTop-rows.clientHeight/2);
      const activated=rec===id;
      primary.textContent=activated?(priority(rec)>=9?'All caught up':'Recommended now'):'Show recommendation ↗';
      primary.disabled=activated;
    }
    function update(reset=false){
      if(!panel.open)return;
      rec=recommend();
      rows.replaceChildren();
      extraRows?.replaceChildren();
      groups();
      let last;
      [...core,...extras].forEach(([id,name],i)=>{
        const topic=domains.length?domains.findIndex(d=>d.ids.includes(id)):group(id);
        const row=btn('nppath-row','',()=>{
          show(id);
          if(innerWidth<=690)focus.scrollIntoView({block:'nearest'});
        });
        if(topic!==last){row.classList.add('is-start');last=topic;}
        row.dataset.skill=id;
        const facts=route(id),s=get(id);
        let text=facts.due?'Recall due':facts.complete?'Complete':facts.waiting?'Scheduled':
          s.inFlight||facts.continuing?.length?'In progress':s.flag?'Try again':values(id).some(Boolean)?names[phases.indexOf(facts.target)]:'';
        if(!record.ready)text='';
        const dots=el('span','nppath-dots');
        const v=values(id);
        for(const [j,passed] of v.entries()){
          const dot=el('i',passed?'is-checked':'');
          dot.title=names[j]+(passed?' passed':' pending');
          dots.append(dot);
        }
        dots.setAttribute('aria-label',v.filter(Boolean).length+' of 5 checks');
        row.append(el('small','',record.code?.(id)||code(id,i)),el('span','nppath-skill',name),el('small','nppath-result',text),dots);
        (i>=core.length?extraRows:rows).append(row);
      });
      heading.textContent=record.ready?core.filter(([n])=>route(n).complete).length+' of '+core.length+(domains.length?' core':'')+' skills through all five checks':'Your practice record';
      show(selected??rec,reset);
    }
    function open(id){
      if(live())return;
      selected=byId(id)?id:null;
      if(!panel.open){
        const head=el('header','nppath-heading');
        const text=el('div','');
        const title=el('h2','','My learning plan');title.id='nppath-heading';
        heading=el('p','');
        text.append(title,heading);
        const close=btn('nppath-x','×',()=>panel.close());
        close.setAttribute('aria-label','Close learning plan');
        head.append(text,close);
        focus=el('section','nppath-focus');
        focus.setAttribute('aria-live','polite');
        const pane=el('div','nppath-side');
        rows=el('div','nppath-rows');
        const footer=el('footer','nppath-footer');
        primary=btn('nppath-rec','',()=>show(rec,true));
        const details=btn('nppath-history','Learning record  ↗',()=>{panel.close();record.open();});
        footer.append(primary,details);
        track=el('div','nppath-track');
        if(domains.length){
          panel.classList.add('nppath-grouped');
          createGroups();
          pane.append(head,tabs,rows,track,assist,extension,footer);
        }else pane.append(head,track,rows,footer);
        const inside=el('div','nppath-inside');
        inside.append(focus,pane);panel.replaceChildren(inside);
        panel.showModal();
        close.focus({preventScroll:true});
      }
      update(true);panel.scrollTop=0;
      record.load();
    }
    panel.onkeydown=e=>e.stopPropagation();
    panel.onclick=e=>{if(e.target===panel)panel.close();};
    window.addEventListener('np-evidence',()=>update());
    if(domains.length)window.addEventListener('np-workshop',()=>{if(panel.open)update();});
    new MutationObserver(()=>{if(live()&&panel.open)panel.close();}).observe(root,{attributes:true,attributeFilter:['class']});
    function attach(wrap,id){
      const track=el('div','nppath-inline');
      wrap.querySelector('form').before(track);
      const openPlan=btn('nppath-link','My plan ↗',()=>{wrap.closest('dialog').close();open(id);});
      wrap.querySelector('header,.npa-modal-head').insertBefore(openPlan,wrap.querySelector('.npa-close'));
    }
    function paint(wrap,id,card){
      const current=card?.gate||(!card||card.extra?null:['solve','transfer','recall','recall'][card.stage]);
      wrap.querySelector('.nppath-inline').replaceChildren(meter(id,current));
    }
    return {open,task,next,run,attach,paint,recommend,workshop};
  };
})();
