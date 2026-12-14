/* A single index drives the map, chapter bar, contents, local path and exits.
   Page numbers remain the original deck's public IDs, including in live class. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const one=(s,p=root)=>p.querySelector(s);
  const all=(s,p=root)=>Array.from(p.querySelectorAll(s));
  const el=(tag,cls,txt)=>{
    const out=document.createElement(tag);
    if(cls) out.className=cls;
    if(txt) out.textContent=txt;
    return out;
  };
  const button=(cls,txt,fn)=>{
    const b=el('button',cls,txt);
    b.type='button';
    b.onclick=fn;
    return b;
  };
  const pad=i=>String(i).padStart(2,'0');
  const units=[
    ['Start','Lesson overview',[[1,'Predict'],[2,'Explore the map']]],
    ['Solve','Solve an equation',[[3,'Balance'],[4,'Test a value'],[5,'Undo each step']]],
    ['Solutions','Count the solutions',[[6,'Three cases'],[7,'Graph both sides'],[9,'No solution'],[11,'Test a claim']]],
    ['Model','Build a model',[[13,'Set the clock'],[14,'Elapsed time'],[15,'Check the model']]],
    ['Practice','Mixed practice',[[18,'Find the error'],[19,'Compare both sides'],[23,'Check signs'],[27,'Work backward']]],
    ['Review','Mastery check',[[29,'Review skills'],[30,'Exit ticket']]]
  ].map(([short,title,parts],i,rows)=>({
    i,short,title,parts,start:parts[0][0],end:(rows[i+1]?.[2][0][0]||31)-1
  }));
  // Learning action, next action, concise contents label.
  const pages=[null,
    ['Predict','Lesson map','Linear equations in one variable'],
    ['Lesson map','Start solving','Four questions to explore'],
    ['Explore','Test a value','Balance both sides'],
    ['Check','Solve it','Check by substitution'],
    ['Apply','Count solutions','Undo operations in reverse'],
    ['Predict','Graph it','One, none or infinitely many'],
    ['Explore','Try it','Read the intersections'],
    ['Experiment','Find the value','Make the lines parallel'],
    ['Try it','See why','Find the missing coefficient'],
    ['Explain','Test a claim','Why the constants must differ'],
    ['Try it','See why','Which claims must be true?'],
    ['Explain','Build a model','Find a counterexample'],
    ['Explore','Try it','Choose a starting time'],
    ['Try it','See why','Measure the total time'],
    ['Explain','Mixed practice','Distinguish total and extra time'],
    ['Try it','See why','Find the price before two discounts'],
    ['Explain','Mixed practice','Work backward from the sale price'],
    ['Diagnose','Try an identity','Find the flaw in a proof'],
    ['Try it','See why','Match an identity'],
    ['Explain','Try a fraction','Match coefficients and constants'],
    ['Try it','See why','Distribute the fraction'],
    ['Explain','Test the signs','Compare the remaining constants'],
    ['Try it','See why','Choose the pair with no solution'],
    ['Explain','Share a total','Check the sign after distribution'],
    ['Try it','See why','Pick the positive solution'],
    ['Explain','Share a total','Read distance in both directions'],
    ['Try it','See why','How much does each person keep?'],
    ['Explain','Review skills','Separate the total from each share'],
    ['Choose a skill','Exit ticket','Four core abilities'],
    ['Exit ticket','Review','Change the number of solutions']
  ];
  let go,page=1;
  const section=n=>units.find(u=>n<=u.end);
  const range=u=>u.i===3?'13–15':u.i===4?'18–24, 27–28':pad(u.start)+'–'+pad(u.end);
  const symbol=u=>{
    const span=el('span','npc-glyph');
    span.setAttribute('aria-hidden','true');
    if(u.i) span.innerHTML=window.NPJourney.instrument(u.i-1);
    else span.textContent='1.1';
    return span;
  };
  const header=one('.folio-header');
  const nav=el('nav','np-units');
  nav.setAttribute('aria-label','Lesson chapters');
  const map=button('npc-map','1.1',()=>go(2));
  map.title='SAT Math 1.1 · Lesson map';
  map.setAttribute('aria-label',map.title);
  map.insertAdjacentHTML('beforeend','<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="currentColor"><path d="M0 0h5v5H0zm7 0h5v5H7zM0 7h5v5H0zm7 0h5v5H7z"/></svg>');
  one('.folio-heading').append(map);
  const links=units.slice(1).map(u=>{
    const b=button('np-unit-link','',()=>{
      // Replaying a chapter opener should not reset the current exercise.
      if(page===u.start&&window.NPTurn?.replay)return window.NPTurn.replay(page);
      go(u.start);
    });
    b.dataset.to=u.start;
    b.title=u.title+' · '+range(u);
    b.setAttribute('aria-label',b.title);
    b.append(symbol(u),el('span','',u.short));
    nav.append(b);
    return b;
  });
  header.insertBefore(nav,one('.folio-tools'));
  const path=el('nav','npc-path');
  path.setAttribute('aria-label','In this chapter');
  header.after(path);
  const rail=one('.folio-rail');
  const left=el('div','npc-left');
  const check=button('npc-check s11-personal','Quick check',()=>quiz(page));
  check.setAttribute('aria-haspopup','dialog');
  left.append(one('.folio-contents'),check);
  rail.prepend(left);
  all('.folio-ticks [data-page]').forEach(b=>{
    const k=Number(b.dataset.page),u=section(k);
    b.dataset.unit=u.i;
    if(k===u.start)b.dataset.start='';
    b.title=pad(k)+' · '+pages[k][2];
    b.setAttribute('aria-label',b.title);
  });
  const panel=one('[data-cm-outline-panel]');
  const list=one('[data-cm-outline]');
  const metrics=one('[data-cm-knowledge]');
  if(metrics){
    const box=el('details','npc-metrics');
    box.append(el('summary','','Lesson progress'));
    metrics.before(box);
    box.append(metrics);
  }
  const headers=units.map(u=>{
    const h=el('div','npc-group');
    h.append(symbol(u),el('strong','',u.title),el('small','',range(u)));
    return h;
  });
  const items=all('[data-cm-index]',list).filter(b=>pages[Number(b.dataset.cmIndex)]);
  items.forEach(b=>{
    const k=Number(b.dataset.cmIndex);
    one('.np-cm-outline-title',b).textContent=pages[k][2];
    if(pages[k][0]==='Explain')b.classList.add('npc-follow');
  });
  function regroup(scroll){
    headers.forEach(h=>h.remove());
    const displayed=items.filter(b=>!b.closest('.is-filtered-out'));
    for(const u of units){
      const first=displayed.find(b=>section(Number(b.dataset.cmIndex))===u);
      if(first)first.before(headers[u.i]);
    }
    if(scroll)requestAnimationFrame(()=>{
      const current=displayed.find(b=>Number(b.dataset.cmIndex)===page);
      if(!current){list.scrollTop=0;return;}
      const r=current.getBoundingClientRect(),v=list.getBoundingClientRect();
      if(r.bottom>v.bottom-25||r.top<v.top+46)list.scrollTop+=r.top-v.top-v.height*.35;
    });
  }
  panel.addEventListener('click',e=>{
    if(e.target.closest('[data-cm-filter]')) queueMicrotask(()=>regroup(true));
  });
  function sync(){
    const locked=root.matches('.is-classroom-live:not(.is-classroom-controller)');
    for(const b of [map,...links,...all('button',path)])b.disabled=locked;
    if(root.classList.contains('is-classroom-live')&&modal.open)modal.close();
    if(root.classList.contains('is-path-open'))regroup(true);
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
  function location(n,u,body){
    const phase=pages[n][0];
    root.dataset.section=u.i;
    root.dataset.phase=phase;
    map.setAttribute('aria-current',u.i?'false':'location');
    links.forEach((b,i)=>b.setAttribute('aria-current',u.i===i+1?'location':'false'));
    if(path.dataset.unit!==String(u.i)||path.dataset.extra){
      delete path.dataset.extra;
      path.dataset.unit=u.i;
      path.hidden=u.i===0;
      path.replaceChildren();
      if(u.i)for(const [target,name] of u.parts){
        const compact={4:'Substitute',5:'Isolate',6:'Cases',7:'Graphs',11:'Claims',13:'Start',15:'Check',18:'Errors',19:'Compare',23:'Signs',27:'Shares'};
        const b=button('npc-part','',()=>go(target));
        b.append(el('span','npc-full',name),el('span','npc-mini',compact[target]||name));
        b.dataset.to=target;
        b.title='Slide '+target+' · '+name;
        path.append(b);
      }
    }
    const current=u.parts.filter(([t])=>t<=n).at(-1)[0];
    all('button',path).forEach(b=>b.setAttribute('aria-current',Number(b.dataset.to)===current?'step':'false'));
    check.hidden=!bridges[n];
    const next=one('[data-cm-next]');
    one('span',next).textContent=pages[n][1];
    if(n<30){
      next.setAttribute('aria-label',pages[n][1]+', next slide');
      next.title=pages[n][1]+' (→)';
    }
    if(n===2){
      all('.nj-map .s11-stop .s11-num',body).forEach((num,i)=>{
        num.insertBefore(el('span','npc-range','Slides '+range(units[i+1])),one('svg',num));
      });
      one('.nj-map .folio-copy',body).textContent='Choose a chapter or start with the balance.';
    }
    const kicker=one('.folio-kicker',body);
    if(kicker && u.i){
      kicker.replaceChildren();
      if(u.i<=4)kicker.append(el('b','npc-numeral',pad(u.i)));
      kicker.append(el('span','npc-name',u.title),el('i','npc-divider'),el('span','npc-phase',phase));
    }
    sync();
  }
  function support(body,n){
    const fold=(child,label,cls)=>{
      const details=el('details','npc-fold '+cls);
      const title=el('summary','',label);
      details.append(title);
      child.before(details);
      details.append(child);
      details.ontoggle=()=>{
        if(details.open && details.isConnected){
          window.MathJax?.typesetPromise?.([child]).catch(()=>{});
          requestAnimationFrame(()=>details.scrollIntoView({block:'nearest'}));
        }
      };
    };
    const hint=one('.cm-grid-in-hint',body);
    if(hint&&[9,21].includes(n))hint.textContent='Enter an exact fraction or round to four decimal places.';
    if([19,21,23].includes(n))one('.cm-question-stem .s11-math',body)?.classList.add('npc-equation');
    const warm=one('.npf-first',body);
    if(warm){
      const label={19:'How does the fraction change?',21:'Which terms get divided?',23:'What happens to the sign?',25:'What does distance mean?',27:'How much is left?'};
      fold(warm,label[n],'npc-warm s11-personal');
    }
    const band=one('.folio-question .npa-strip',body);
    if(band)fold(band,'More practice','npc-more s11-personal');
    const revisit=one('.s11-revisit',body);
    if(revisit&&!revisit.matches('details'))fold(revisit,'Revisit missed problems','npc-revisit s11-personal');
  }
  // Each bridge has its own numbers. It is optional, ungraded, and does not
  // change the original attempt or the delayed, independent recall record.
  const bridges={
    5:[
      ['3x+4=19','Which move removes the constant term?',['Subtract 4 on both sides','Divide both sides by 3'],0,
       'Dividing would leave a constant of \\(\\frac{4}{3}\\). Which operation undoes addition?',
       'Subtracting 4 leaves \\(3x=15\\).'],
      ['3x=15','Which value makes the original equation true?',['x=11','x=5'],1,
       'The 3 multiplies the unknown. Try splitting 15 into three equal groups.',
       'Check it. \\(3(5)+4=19\\). What changes when the variable cancels on both sides?']
    ],
    12:[
      ['4(x+1)=4x+7','How many values work?',['One','None','Infinitely many'],1,
       'Expand the left side, then subtract \\(4x\\) on both sides. Can a choice of x change what remains?',
       'You get \\(4=7\\), which is always false.'],
      ['4(x+1)=4x+b','Which value makes every real number work?',['b=4','b=7'],0,
       'The coefficients already match. Compare the constant terms after expanding.',
       'Both sides equal \\(4x+4\\) for every x. Next, choose what the variable measures.']
    ],
    17:[
      ['0.80p=60','A jacket costs $60 after a final 20% discount. What was its price just before that discount?',['$72','$75'],1,
       'Adding 20% of $60 uses the final price as the base. Instead, $60 represents 80% of the earlier price.',
       'Divide by 0.80 to get $75. That was the price after the first discount.'],
      ['0.75c=75','The first discount was 25%. What was the original price?',['$100','$93.75'],0,
       'The $75 is only three quarters of the original price. Find the value of one quarter first.',
       'Check forward. $100 becomes $75, then $60. In mixed practice, look for the quantity each number describes.']
    ],
    28:[
      ['2(3x-1)=6x+2','What is left after distributing and canceling the variable terms?',['-2=2','-1=2'],0,
       'The 2 outside the parentheses multiplies both terms, including the negative one.',
       'The statement \\(-2=2\\) is false, so there is no solution.'],
      ['2(3x-1)=6x+b','Which constant changes the result to infinitely many solutions?',['b=2','b=-2'],1,
       'Both sides already have the same coefficient. Which constant is on the left after distribution?',
       'Both sides now equal \\(6x-2\\). Choose a skill to revisit, then try changing an equation yourself.']
    ]
  };
  const modal=el('dialog','npc-modal');
  modal.setAttribute('aria-labelledby','npc-question');
  modal.addEventListener('keydown',e=>e.stopPropagation());
  modal.addEventListener('click',e=>{if(e.target===modal) modal.close();});
  modal.addEventListener('close',()=>window.MathJax?.typesetClear?.([modal]));
  root.append(modal);
  const typeset=node=>window.MathJax?.typesetPromise?.([node]).catch(()=>{});
  function quiz(n,index=0){
    if(root.classList.contains('is-classroom-live')||!bridges[n])return;
    const u=section(n),[formula,prompt,options,correct,hint,why]=bridges[n][index];
    window.MathJax?.typesetClear?.([modal]);
    const card=el('article','npc-card'),scene=el('div','npc-scene');
    scene.append(symbol(u),el('span','',u.title));
    const box=el('div','npc-box'),title=el('h2','',prompt);
    title.id='npc-question';
    const eq=el('div','npc-math','\\('+formula+'\\)');
    const group=el('div','npc-options'),note=el('p','npc-hint');
    note.setAttribute('role','status');
    const next=button('npc-continue',index?pages[n][1]+'  →':'Try the second question  →',()=>{
      if(!index){quiz(n,1);return;}
      modal.close();
      if(!window.NPRoute?.move(n,1))go(n+1);
    });
    next.hidden=true;
    options.forEach((text,i)=>{
      const b=button('npc-answer',text.includes('=')?'\\('+text+'\\)':text,()=>{
        const ok=i===correct;
        for(const item of group.children){
          item.setAttribute('aria-pressed',String(b===item));
          if(ok)item.disabled=true;
        }
        box.dataset.state=ok?'yes':'retry';
        window.MathJax?.typesetClear?.([note]);
        note.textContent=ok?why:hint;
        typeset(note);
        next.hidden=!ok;
        if(ok)next.focus({preventScroll:true});
        note.scrollIntoView({block:'nearest'});
      });
      group.append(b);
    });
    const close=button('npc-quiz-close','×',()=>modal.close());
    close.setAttribute('aria-label','Return to lesson');
    box.append(close,el('span','npc-eyebrow','Quick check  ·  '+(1+index)+' of 2  ·  Ungraded'),eq,title,group,note,next);
    card.append(scene,box);
    modal.replaceChildren(card);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    close.focus({preventScroll:true});
    typeset(card);
    window.NPMotion?.pop(eq);
  }
  window.NPChapters={enter(n,body,navigate){
    if(modal.open)modal.close();
    go=navigate;page=n;
    location(n,section(n),body);
    support(body,n);
    window.NPRoute?.enter(n,body,navigate);
  }};
})();
