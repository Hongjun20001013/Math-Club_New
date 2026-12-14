/* A path through the original public slide IDs. Extension pairs stay addressable
   from the map, the outline and saved URLs. Sequential navigation skips them. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const q=(s,p=root)=>p.querySelector(s),all=(s,p=root)=>[...p.querySelectorAll(s)];
  const optional=n=>[16,17,25,26].includes(Number(n));
  const workshop=()=>window.NPWorkshop;
  const follower=()=>root.matches('.is-classroom-live:not(.is-classroom-controller)');
  const live=()=>root.classList.contains('is-classroom-live');
  const node=(name,cls,txt)=>{
    const el=document.createElement(name);el.className=cls;
    if(txt)el.textContent=txt;return el;
  };
  function button(cls,label,action){
    const b=node('button',cls,label);b.type='button';
    b.addEventListener('click',()=>{if(!follower())action();});
    return b;
  }
  const svg=(path)=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg>';
  const diamond=svg('M12 2 3 10l9 12 9-12ZM3 10h18M9 10l3-8 3 8-3 12Z');
  const arrow=svg('M4 12h16m-6-6 6 6-6 6');
  const ladder=svg('M2 19h6v-5h5V9h5V4h4');
  const levels=['One step','Two steps','Both sides','Distribute','Fractions'];
  const ext=[[16,'Successive discounts','Find the original price after two price cuts.'],[25,'Absolute value','Find both positions, then test the sign.']];
  const menu=q('.folio-menu .folio-pop');
  const more=node('dialog','npr-extras');
  more.setAttribute('aria-labelledby','npr-title');
  more.innerHTML='<div class="npr-inner"><span class="npr-label">Beyond 1.1</span><h2 id="npr-title">Two optional challenges</h2><p>Try either after the main lesson. Neither counts toward core mastery.</p></div>';
  const inner=q('.npr-inner',more);
  let page=1,go,returnTo=null,prompted=false;
  const openMore=()=>{if(!follower()&&!more.open)more.showModal()};
  const close=button('npr-close','×',()=>more.close());
  close.setAttribute('aria-label','Close extensions');inner.prepend(close);
  more.addEventListener('click',e=>{if(e.target===more)more.close()});
  for(const [n,title,desc] of ext){
    const item=button('npr-item','',()=>{more.close();if(!optional(page))returnTo=page;go(n)});
    item.dataset.openExtra=n;
    item.innerHTML='<span class="npr-emblem">'+window.NPJourney.instrument(n===16?2:3)+'</span>'+
       '<span><small>Slides '+n+'–'+(n+1)+'</small><strong>'+title+'</strong>'+desc+'</span>'+arrow;
    inner.append(item);
  }
  root.append(more);
  const startLevel=()=>Math.min(5,Math.max(1,Number(workshop()?.status()?.next)||1));
  function play(level){
    if(follower()||!workshop())return;
    if(page===5&&level!==6||page===28&&level===6)prompted=true;
    setNext();workshop().open(level);
  }
  const extraButton=button('npr-menu','Optional challenges',openMore);
  const practiceButton=button('npr-menu','Solve workshop',()=>play(startLevel()));
  menu.append(practiceButton,extraButton);
  const nextButton=q('[data-cm-next]');
  function setNext(){
    const ask=!prompted&&!live()&&!!workshop();
    const text=({5:ask?'Practice steps':'Count solutions',15:'Mixed practice',17:returnTo?'Return to lesson':'Mixed practice',24:'Share a total',26:returnTo?'Return to lesson':'Share a total',28:ask?'Solve backward':'Review skills'})[page];
    if(!text)return;
    const label=q('span',nextButton);
    if(label.textContent!==text)label.textContent=text;
    nextButton.title=text+' (→)';nextButton.setAttribute('aria-label',text);
  }
  function syncControls(){
    const locked=follower();
    for(const b of [practiceButton,extraButton,...all('.npr-start,.npr-open,.npr-level,.npr-branch,.npr-reverse,.npr-part')])b.disabled=locked;
    if(locked&&more.open)more.close();
    setNext();refresh();
  }
  new MutationObserver(syncControls).observe(root,{attributes:true,attributeFilter:['class']});
  function steps(){
    const bar=node('div','npr-steps');
    bar.setAttribute('role','group');bar.setAttribute('aria-label','Five equation skills');
    for(const [i,name] of levels.entries()){
      const b=button('npr-level','',()=>play(i+1));b.dataset.skill=i+1;
      b.append(node('i','',String(i+1)),node('span','',name));bar.append(b);
    }
    return bar;
  }
  function refresh(){
    const s=workshop()?.status();
    for(const b of all('.npr-level')){
      const k=+b.dataset.skill,d=s?.levels?.[k];
      const earned=!live()&&(d?.level||0)>=2;
      const label=earned?'Independent transfer passed':!live()&&d?.level===1?'Try a new problem':'Practice';
      b.classList.toggle('npr-complete',earned);
      b.title=levels[k-1]+' · '+label;b.setAttribute('aria-label',b.title);
      q('i',b).textContent=earned?'✓':String(k);
    }
  }
  window.addEventListener('np-workshop',refresh);
  window.addEventListener('np-workshop-continue',e=>{
    if(follower())return;
    if(e.detail?.level===5)go(6);
    if(e.detail?.level===6)go(29);
  });
  function strip(n,layout){
    const band=node('div','npr-band');
    const heading=button('npr-start','',()=>play(startLevel()));
    heading.innerHTML=ladder+'<span>Solve workshop</span>';
    band.append(heading,steps());
    if(n===2){
      const moreBtn=button('npr-open','',openMore);
      moreBtn.innerHTML=diamond+'<span>Extensions</span>'+arrow;
      band.append(moreBtn);
    }else {
      const jump=button('npr-open','',()=>go(6));
      jump.innerHTML='<span>Go to solutions</span>'+arrow;band.append(jump);
    }
    layout.append(band);refresh();
  }
  function decorate(n,body){
    const layout=q('.folio-layout',body);
    if(!layout)return;
    const path=q('.npc-path');
    all('.npr-part',path).forEach(el=>el.remove());
    if(n===2||n===5)strip(n,layout);
    if(n>=3&&n<=5){
      const b=button('npc-part npr-part','Workshop',()=>play(startLevel()));
      b.title='Practice five equation skills';path.append(b);
    }
    if(n===2)q('.folio-copy',layout).textContent='Start with the balance or build your skills one step at a time.';
    if(n===28){
      const rev=button('npr-reverse','',()=>play(6));
      rev.innerHTML='<span><small>Work backward</small><strong>Each gets 4 lb. How much did Joey bring?</strong></span>'+arrow;
      q('.folio-text',layout).append(rev);
    }
    if(n===15||n===24){
      const [target,title]=ext[n===15?0:1];
      const b=button('npr-part npc-part npr-side','',()=>{returnTo=n;go(target)});
      b.title='Optional · '+title; b.textContent=n===15?'＋ Discounts':'＋ Distance';path.append(b);
    }
    if(optional(n)){
      path.dataset.extra='true';
      const k=n<=17?16:25;
      const back=button('npc-part npr-part','Back to lesson',()=>go(returnTo||k-1));
      const question=button('npc-part npr-part','Question',()=>go(k));
      const answer=button('npc-part npr-part','Explanation',()=>go(k+1));
      (n===k?question:answer).setAttribute('aria-current','step');
      path.replaceChildren(back,question,answer);
      const label=q('.folio-kicker',layout);
      if(label)label.replaceChildren(node('span','npc-name','Beyond 1.1'),node('i','npc-divider'),node('span','npc-phase',n===k?'Optional challenge':'Worked solution'));
    }
  }
  for(const b of all('.folio-ticks button,[data-cm-index]')){
    const n=Number(b.dataset.page||b.dataset.cmIndex);
    if(!optional(n))continue;
    b.dataset.extension='true';
    const label=q('.np-cm-outline-title',b);
    if(label)label.textContent='Optional · '+label.textContent;
    if(b.dataset.page){b.title='Optional · '+b.title;b.setAttribute('aria-label',b.title);}
  }
  function enter(n,body,nav){
    if(more.open)more.close();
    if(page!==n){prompted=false;if(!optional(n))returnTo=null;if(workshop()?.active())workshop().close();}
    page=n;go=nav;
    root.dataset.track=optional(n)?'extension':'core';
    decorate(n,body);syncControls();
    window.NPLens?.update(n);
  }
  function move(n,d){
    if(d===1&&!live()&&!prompted&&workshop()&&(n===5||n===28)){
      play(n===5?startLevel():6);return true;
    }
    const target=d===1?({15:18,17:returnTo||18,24:27,26:returnTo||27})[n]:
        d===-1?({18:15,27:24,16:returnTo||15,25:returnTo||24})[n]:null;
    if(!target)return false;
    go(target);return true;
  }
  // These are low-stakes checks. Only server-graded independent work and
  // delayed retrieval count in the skill profile. A retry rotates all values.
  const math=s=>'\\('+s+'\\)';
  let run=Math.floor(Math.random()*11);
  function review(){
    const k=run++%11+3;
    function question(id,section,title,stem,options,explanation){
      const letters='ABCD';
      const entries=options.map((o,i)=>({text:o,ok:i===0}));
      for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[entries[i],entries[j]]=[entries[j],entries[i]];}
      return {slide_index:id,section,title,stem_html:'<p>'+stem+'</p>',
        choices:entries.map((o,i)=>({text:o.text,letter:letters[i]})),
        correct:letters[entries.findIndex(x=>x.ok)],feedback:explanation};
    }
    const r=k+2,a=2*k+3;
    return [
      question(5,'Solve','Undo the fraction', 'Solve '+math('\\dfrac{2x+3}{5}='+a)+'.',
        [5*k+6,5*k+9,5*k+3,k].map(x=>math('x='+x)),
        'Multiply both sides by 5. The whole numerator equals '+math(5*a)+'. Subtract 3, then divide by 2.'),
      question(6,'Understand','Count the solutions','How many solutions does '+math('3(x+'+k+')=3x+'+(3*k+(k%2)))+' have?',
        [...(k%2?['None','Infinitely many']:['Infinitely many','None']),'Exactly one','Exactly two'],
        'Subtract '+math('3x')+' from both sides. The remaining statement '+math((3*k)+'='+(3*k+k%2))+
        (k%2?' is false for every input.':' is true for every input.')),
      question(23,'Analyze','Change one coefficient','For which value of '+math('b')+' does '+math('bx+'+k+'='+r+'(x+1)')+' have no solution?',
        [r,k,-r,1].map(x=>math('b='+x)),
        'The right side expands to '+math(r+'x+'+r)+'. The coefficients must match, while the constants '+k+' and '+r+' already differ.'),
      question(14,'Model','Read the starting amount','A tank starts with '+(10*k+4)+' liters. It loses 5 liters each minute. Which equation gives the time '+math('t')+' when 4 liters remain?',
        [(10*k+4)+'-5t=4',(10*k+4)+'+5t=4','5t=4','5('+ (10*k+4)+'-t)=4'].map(math),
        'Start with '+(10*k+4)+' liters and subtract '+math('5t')+' liters. The amount left is 4 liters, so '+math('t='+2*k)+' minutes.'),
      question(27,'Model','Find the original amount','Sam brings '+math('x')+' lb of fruit. Lee brings 2 lb less. After 4 lb are eaten, each takes home '+k+' lb. How many pounds did Sam bring?',
        [k+3,k+1,k+2,2*k+6].map(x=>x+' lb'),
        'The amount shared is '+math('x+(x-2)-4=2('+k+')')+'. Add 6 to both sides and divide by 2 to get '+math('x='+(k+3))+'.')
    ];
  }
  function feedback(body,item,selected,ok){
    const note=node('div','npr-hint');
    note.setAttribute('role','status');note.append(node('strong','',ok?'Correct.':'Check the key step.'),node('span','',item.feedback));
    body.append(note);
  }
  window.NPRoute={move,enter,review,feedback,optional};
})();
