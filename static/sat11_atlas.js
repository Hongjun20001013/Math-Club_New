/* Five milestones, with two spaced recall checks. A hint, a miss or a reveal retires
 * the form for independent credit, including on a second browser. */
(() => {
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const evidence=window.NPEvidence;
  const {coreSkills:skills,domains,extensions}=evidence;
  const byId=new Map([...skills,...extensions].map(([id,name,goal,short],i)=>[id,{id,name,goal,short,optional:i>=skills.length}]));
  const item=(tag,cls,txt='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el;};
  const button=(cls,txt,fn)=>{
    const el=item('button',cls,txt);el.type='button';el.onclick=fn;return el;
  };
  const q=(s,from=root)=>from.querySelector(s);
  const off=()=>root.classList.contains('is-classroom-live');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const math=node=>{
    const math=window.MathJax;
    if(math?.typesetPromise)Promise.resolve(math.startup?.promise).then(()=>{
      if(node.isConnected)return math.typesetPromise([node]);
    }).catch(()=>{});
  };
  const clear=node=>{window.MathJax?.typesetClear?.([node]);node.replaceChildren();};
  const num=evidence.code;
  let chosen=0,refresh=()=>{},go=()=>{},page=0,answers={};
  const dialog=item('dialog','npa-dialog');
  dialog.setAttribute('aria-labelledby','npa-question');
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{if(!dialog.open){clear(dialog);refresh();}});
  document.body.append(dialog);
  const {read,phase}=evidence;
  const status=s=>evidence.offline?'Reconnect to check your record':evidence.describe(s);
  function diamonds(s){
    const d=item('span','npa-gems');
    d.setAttribute('aria-label',status(s));
    evidence.marks(s).forEach((done,i)=>{
      const mark=item('i',done?'lit':i===4&&phase(s)==='due'?'due':'');
      mark.title=evidence.milestonesText[i];d.append(mark);
    });
    return d;
  }
  const stages=['First try','Transfer','Day 1 recall','Week 1 application','Concept check','Spot the error'];
  let generation=0;
  function session(id,gate=null){
    if(off()||!byId.has(id))return;
    if(!byId.get(id).optional)chosen=id;
    dialog.dataset.skill=id;
    const current=++generation;
    clear(dialog);
    const wrap=item('div','npa-wrap'),head=item('div','npa-modal-head');
    const close=button('npa-close','×',()=>dialog.close());close.setAttribute('aria-label','Close practice');
    const title=item('h2','',byId.get(id).name);title.id='npa-question';title.tabIndex=-1;
    const skillLabel=(byId.get(id).optional?'Extension ':'Skill ')+num(id);
    const label=item('div','npa-small',skillLabel);
    head.append(label,title,diamonds(read(id)),close);
    const form=item('form','npa-form'),prompt=item('div','npa-stem','Preparing your question…');
    const prior=item('div','npa-prior'),fields=item('div','npa-fields');
    const msg=item('div','npa-message');msg.setAttribute('role','status');
    const aid=item("div","npa-aid");
    const line=item('div','npa-actions'),note=item('div','npa-fine');
    form.append(prior,prompt,fields,msg,aid,note,line);
    wrap.append(head,form);dialog.append(wrap);window.NPPath.attach(wrap,id);
    if(!dialog.open)dialog.showModal();
    title.focus({preventScroll:true});dialog.scrollTop=0;
    let a,busy=false,selected=null,input,submit,done=false;
    const notify=(header,copy,tone)=>{
      clear(msg);msg.dataset.result=tone;
      msg.append(item('strong','',header),item('div','',copy));math(msg);
      requestAnimationFrame(()=>{if(dialog.open&&current===generation)msg.scrollIntoView({block:'nearest'});});
    };
    function renderCard(card){
      const fresh=!a||a.reason!==card.reason;
      a=card;selected=null;window.NPPath.paint(wrap,id,a);
      label.textContent=skillLabel+'   /   '+(a.extra?'Warm-up':stages[a.stage])+(a.reason?'   /   Explain':'');
      if(fresh){
        clear(msg);clear(aid);clear(prompt);clear(prior);clear(fields);
        prior.textContent=a.stem;prompt.textContent=a.q;
        fields.className='npa-fields'+(a.choices?' npa-multiple':'');
        if(a.choices){
          a.choices.forEach((v,j)=>{
            const opt=button('npa-option','',()=>{
              if(busy||done)return;
              selected=j;submit.disabled=false;
              for(const o of fields.children)o.setAttribute('aria-pressed',String(o===opt));
            });
            opt.append(item('b','',String.fromCharCode(65+j)),item('span','',v));
            fields.append(opt);
          });
        }else{
          input=item('input','npa-input');input.type='text';input.maxLength=32;input.autocomplete='off';input.spellcheck=false;
          input.placeholder='Integer, fraction or decimal';input.setAttribute('aria-label','Your answer');
          input.oninput=()=>{submit.disabled=busy||!input.value.trim();};fields.append(input);
        }
        math(prompt);math(prior);math(fields);
        if(!reduced.matches)form.animate([{opacity:.32,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:340});
        title.focus({preventScroll:true});dialog.scrollTop=0;
      }
      if(a.choices)Array.from(fields.children).forEach((o,j)=>{
        o.setAttribute('aria-pressed','false');
        if(a.misses.includes(j)){o.disabled=true;o.dataset.miss='true';}
      });
      if(a.helped&&!aid.childElementCount&&window.Sat11Studio?.miniCoach){
        aid.append(window.Sat11Studio.miniCoach(id,form,()=>{
          (fields.querySelector('input,button:not(:disabled)')||title).focus({preventScroll:true});
          prompt.scrollIntoView({block:'start'});
        }));
      }
      const reveal=a.tries>=2;
      const help=button('npa-text',reveal?'See the reasoning':a.hintUsed?'Show hint again':'Get a hint',()=>act(reveal?'reveal':'hint'));
      submit=item('button','npa-primary',a.reason?'Check my reasoning':'Check answer');
      submit.type='submit';submit.disabled=true;
      line.replaceChildren(help,submit);
      note.textContent=a.extra?'Extra practice. This cannot unlock a check early.':
        a.helped?'Guided practice. Finish here, then try a different problem without help.':
        a.reason?'Your calculation works. Choose the reason before earning credit.':
        'Only a correct first try without a hint counts. You can always ask for help.';
    }
    function finish(d){
      done=true;clear(aid);
      for(const node of fields.children)node.disabled=true;
      const s=read(id),wait=phase(s)==='wait',kept=phase(s)==='kept';
      const success=d.tag==='independent';
      const verdict={independent:['Solved independently','Transfer verified','Day 1 check passed','Week 1 check passed','Concept verified','Error corrected independently'][d.stage],
        worked:'Worked example',guided:'Correct with help',warmup:'Warm-up correct'};
      notify(verdict[d.tag],[d.why,d.explanation].filter(Boolean).join(' '),success||d.tag==='warmup'?'correct':'hint');
      head.querySelector('.npa-gems').replaceWith(diamonds(s));window.NPPath.paint(wrap,id);
      if(success&&[1,3].includes(d.stage)){
        const aloud=item('div','npa-say');
        aloud.append(item('strong','','Explain it aloud'),item('div','',evidence.aloud[id]));
        aid.append(aloud);math(aloud);
      }
      if(success&&!reduced.matches)window.NPMotion?.celebrate(title);
      line.replaceChildren(button('npa-text',byId.get(id).optional?'My plan':'Skill map',()=>{dialog.close();if(byId.get(id).optional)window.NPPath.open(id);else if(page!==29)go(29);else refresh();}));
      if((wait||kept)&&!gate)line.append(button('npa-text','Warm up',()=>session(id)));
      const plan=window.NPPath.next(id);
      const step=window.NPPath.workshop?.(id);
      if(!success&&step&&d.tag!=='warmup'&&step.rank<4){
        const support=button('npa-text','Review · '+step.name,()=>{
          if(off())return;
          dialog.close();window.NPWorkshop?.open(step.level);
        });
        line.append(support);
      }
      note.textContent=!success&&d.tag!=='warmup'?'This attempt stays guided. Try a fresh question without help.':plan.why;
      const action=button('npa-primary',plan.label+'  →',()=>{dialog.close();window.NPPath.run(plan);});
      line.append(action);action.focus({preventScroll:true});
    }
    async function act(action){
      if(busy||done||off()||!dialog.open||current!==generation)return;
      busy=true;form.setAttribute('aria-busy','true');
      const payload={action,skill:id,token:a?.token,gate};
      if(action==='check')payload.value=a.choices?selected:input.value;
      try{
        const data=await evidence.send(payload);
        if(current!==generation||!dialog.open||off())return;
        if(data.done){finish(data);return;}
        renderCard(data.card);
        if(data.feedback)notify(data.tag==='hint'?'One clue':data.tag==='reason_error'?'Think about the reason':'Try once more',data.feedback,'hint');
        if(!a.choices&&action!=='start'){
          if(action==='hint')submit.disabled=!input.value.trim();
          else{input.focus({preventScroll:true});input.select();}
        }
      }catch(e){
        if(current!==generation||!dialog.open)return;
        if(e.status===400&&input){
          notify('Check the format',e.message,'hint');input.select();
        }else{
          done=true;clear(aid);prompt.textContent='Practice paused';clear(prior);clear(fields);
          notify('Resume safely',e.message||'Please reconnect to continue.','hint');
          note.textContent='Only attempts confirmed by the server change your record.';
          line.replaceChildren(button('npa-primary','Resume',()=>session(id,gate)));
        }
      }finally{busy=false;form.removeAttribute('aria-busy');}
    }
    form.onsubmit=e=>{e.preventDefault();if(submit&&!submit.disabled)act('check');};
    act('start');
  }

  // Show a different prompt based on the student's original choice. Keep all
  // official attempt controls and their locking behavior intact.
  function answered(widget,id,row){
    if(!byId.has(id)||q('.npa-reason',widget)||!row)return;
    const tip=window.sat11Practice?.reason?.(id,row);
    if(!tip)return;
    const box=item('div','npa-reason s11-personal',tip);
    const before=q('.s11-repair',widget);
    if(before)before.before(box);else widget.append(box);
    math(box);
    if(row.is_correct&&Date.now()-Number(row.at)<1300&&!off())window.NPMotion?.celebrate(box);
  }
  function strip(id){
    const band=item('div','npa-strip s11-personal');
    const optional=byId.get(id).optional;
    const map=button('npa-map-link','',()=>{
      if(optional){window.NPPath.open(id);return;}
      chosen=id;go(29);
    });
    const act=button('npa-train','',()=>startRecommended(id));
    const led=item('span','npa-caption');
    map.setAttribute('aria-label',(optional?'Open optional practice for ':'Open skill map for ')+byId.get(id).name);
    const dots=item('span','npa-mark','✦');
    map.append(dots,item('span','',optional?'Extension '+num(id):'Skill '+num(id)+'  /  09'));
    band.append(map,led,act);
    refresh=()=>{
      const s=read(id);
      led.replaceChildren(diamonds(s));led.title=status(s);
      act.textContent=window.NPPath.task(id).label+'  →';
      act.setAttribute('aria-label',act.textContent+' '+byId.get(id).name);
    };
    refresh();return band;
  }
  function mapPage(body){
    const left=q('.folio-text',body),right=q('.folio-visual',body);
    const details=item('details','npa-rules');
    details.append(item('summary','','When can I divide?'));
    for(const el of [q('.s11-lead',left),q('.s11-math',left),q('.stem-table-wrap',right)])if(el)details.append(el);
    const revisit=q('.s11-revisit',right);
    const graph=item('div','npa-sky');
    graph.setAttribute('role','group');
    graph.setAttribute('aria-label','Choose one of four abilities');
    const canvas=item('canvas','npa-orbit');
    canvas.setAttribute('aria-hidden','true');graph.append(canvas);
    let liveSelection=0,rendered=-1,wasLive=off();
    const current=()=>off()?(liveSelection||5):chosen||window.NPPath.recommend();
    const heading=q('.folio-title',body);
    const total=item('div','npa-total');
    const info=item('section','npa-info');
    const choices=item('div','npa-choices');
    choices.setAttribute('role','group');
    const name=item('h2','npa-name');
    const goal=item('div','npa-goal');
    const path=item('div','npa-ledger');
    const state=item('div','npa-status');
    const actions=item('div','npa-act');
    const play=button('npa-primary s11-personal','',()=>startRecommended(current()));
    const source=button('npa-text s11-personal','See lesson  ↗',()=>go(current()));
    const support=button('npa-log s11-personal','',()=>{
      const step=window.NPPath.workshop?.(current());
      if(step&&!off())window.NPWorkshop?.open(step.level);
    });
    const tools=item('div','npa-resources');
    const logs=button('npa-log s11-personal','My plan  ↗',()=>window.NPPath.open(current()));
    actions.append(play,source);
    info.append(choices,name,goal,path,state,actions,support);
    info.setAttribute('aria-live','polite');
    tools.append(logs,details);
    left.append(total,info,tools);
    if(revisit)left.append(revisit);
    const moveTo=id=>{
      chosen=id;refresh();
      if(!reduced.matches&&!graph.classList.contains('npa-still'))window.NPMotion?.pop(info);
    };
    function select(id){
      if(off()){
        liveSelection=id;
        refresh();
      }else moveTo(id);
    }
    const pins=domains.map((domain,i)=>{
      const pin=button('npa-pin','',()=>{
        if(!domain.ids.includes(current())){
          select(off()?domain.ids[0]:window.NPPath.recommend(undefined,domain.ids));
        }
        if(innerWidth<=800)info.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
      });
      pin.dataset.ability=domain.name;
      const a=(-90+i*360/domains.length)*Math.PI/180;
      pin.style.setProperty('--px',(50+35.3*Math.cos(a))+'%');
      pin.style.setProperty('--py',(49+37*Math.sin(a))+'%');
      pin.style.setProperty('--delay',i*94+'ms');
      pin.append(item('strong','',domain.name),item('small',''));
      graph.append(pin);return pin;
    });
    right.append(graph);
    const visual=window.NPFinale?.orbit?.(graph,canvas);
    refresh=()=>{
      const live=off();
      if(live!==wasLive){liveSelection=0;wasLive=live;}
      const id=current(),skill=byId.get(id);
      const i=domains.findIndex(d=>d.ids.includes(id));
      const domain=domains[i];
      if(rendered!==i){
        heading.replaceChildren(document.createTextNode(domain.name),item('br',''),item('em','',domain.topic+'.'));
        choices.setAttribute('aria-label',domain.name+' skills');
        choices.replaceChildren(...domain.ids.map(n=>{
          const s=byId.get(n);
          const choice=button('npa-choose',s.short,()=>select(n));
          choice.dataset.star=n;choice.setAttribute('aria-label',s.name);
          return choice;
        }));
        rendered=i;
      }
      const ready=!live&&evidence.ready;
      let achieved=0,due=0;
      const data=domains.map(({ids,name},j)=>{
        const node=pins[j];
        const complete=ready?ids.filter(n=>read(n).journey?.complete).length:0;
        const waiting=ready?ids.filter(n=>read(n).journey?.due).length:0;
        achieved+=complete;due+=waiting;
        const caption=ready?complete+' / '+ids.length+' done':ids.length+' skills';
        node.lastChild.textContent=caption;
        node.setAttribute('aria-pressed',String(i===j));
        node.setAttribute('aria-label',name+', '+caption+(waiting?', '+waiting+' due':''));
        node.classList.toggle('npa-due',!!waiting);
        node.classList.toggle('npa-done',complete===ids.length);
        return ready?ids.reduce((sum,n)=>sum+evidence.marks(read(n)).filter(Boolean).length,0):0;
      });
      for(const el of choices.children){
        const n=+el.dataset.star;
        el.setAttribute('aria-pressed',String(id===n));
        const done=ready&&read(n).journey?.complete;
        el.classList.toggle('npa-done',!!done);
        el.classList.toggle('npa-due',ready&&!!read(n).journey?.due);
        el.title=byId.get(n).name+(ready?' · '+status(read(n)):'');
      }
      total.textContent=live?'Four abilities  ·  Nine core skills':!ready?(evidence.offline?'Reconnect to see progress':'Loading your record…'):
        achieved+' of '+skills.length+' core skills complete'+(due?'   ·   '+due+' due for recall':'');
      name.textContent=skill.name;goal.textContent=skill.goal;
      path.replaceChildren();path.hidden=!ready;
      play.disabled=!ready;
      state.textContent=live?'Independent checks resume after class.':'';
      support.hidden=true;support.textContent='';
      if(!live){
        const step=window.NPPath.workshop?.(id);
        if(step&&!step.complete){
          support.hidden=false;support.textContent=step.action+' · '+step.name+'  ↗';
        }
        const s=read(id);
        const values=evidence.marks(s);
        if(ready)for(const [j,title] of evidence.milestonesText.entries()){
          const m=item('span',values[j]?'is-earned':'');
          m.append(item('i','',values[j]?'✓':''),item('span','',title));
          if(!values[j]&&evidence.milestones[j]===(s.journey?.target||'concept'))m.setAttribute('aria-current','step');
          m.setAttribute('aria-label',title+(values[j]?' passed':' pending'));
          path.append(m);
        }
        if(ready){
          state.textContent=s.journey?.waiting||s.journey?.due?status(s):
            s.journey?.complete?(s.proof?'All five passed · explanation verified':'Both recall checks passed · teach it back'):
            s.last==='guided'||s.last==='worked'?'Your guided attempt is saved. Try a fresh question.':
            s.needsReason?'Explain your answer to finish this check.':
            (s.inFlight||s.journey?.continuing?.length)?'Your previous question is saved.':
            s.level>=2?'Recall checks on day one and week one.':'Independent work earns each check.';
        }
        play.textContent=window.NPPath.task(id).label+'  →';
      }
      visual?.change(i,data);
    };
    window.addEventListener('np-workshop',refresh);
    refresh();
    const repaint=refresh;
    return ()=>{window.removeEventListener('np-workshop',repaint);visual?.stop();};
  }
  let release;
  function enter(n,body,navigate){
    release?.();release=null;
    refresh=()=>{};
    if(dialog.open)dialog.close();
    go=navigate;page=n;
    if(n===29){release=mapPage(body);return;}
    if(n<9)return;
    const id=byId.has(n)?n:n-1;
    if(!byId.has(id))return;
    const left=q('.folio-text',body);
    if(n===id){
      const kicker=q('.folio-kicker',left);
      kicker.textContent=(byId.get(id).optional?'Extension':'Practice')+'   /   '+byId.get(id).name;
      const block=q('.cm-question-interact',body);
      if(n>=19)block.classList.add('npa-paper');
      block.append(strip(id));
      const widget=q('.is-checked',block);
      if(widget&&answers[id])answered(widget,id,answers[id]);
    }else{
      const holder=q('.folio-text > .folio-panel',left)||q('.folio-worked > .folio-panel',body);
      if(holder)holder.append(strip(id));
    }
  }
  function sync(active){evidence.live(active);if(active&&dialog.open)dialog.close();queueMicrotask(()=>refresh());}
  window.addEventListener('np-evidence',()=>refresh());
  function startRecommended(id){window.NPPath.run(window.NPPath.task(id));}
  function practice(n){const id=Number(n);startRecommended(byId.has(id)?id:byId.has(id-1)?id-1:window.NPPath.recommend());}
  window.NPAtlas={session,enter,sync,answered,practice,records:value=>{answers=value||{};}};
})();
