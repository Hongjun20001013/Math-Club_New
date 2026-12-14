/* The lesson viewer owns grading, study mode, navigation and live sync. This
 * module arranges the existing controls and math into the chapter layout. */
(() => {
  'use strict';
  const root = document.querySelector('[data-lesson-slug="1-1-linear-equations"],[data-cm-viewer][data-u1]');
  if (!root) return;
  const one = (s,p=root) => p.querySelector(s);
  const all = (s,p=root) => [...p.querySelectorAll(s)];
  const el = (cls, text, tag='div') => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  // MathLive resolves relative assets against the CDN's +esm path.
  // Use the board's versioned stylesheet directory to avoid double slashes.
  const boardSheet=window.__NP_BOARD__?.mathliveCss;
  if(boardSheet && window.customElements) {
    customElements.whenDefined('math-field').then(Field=>{
      Field.fontsDirectory=new URL('fonts',boardSheet).href;
      Field.soundsDirectory=new URL('sounds',boardSheet).href;
    });
  }
  const menu = one('.folio-menu');
  const list = one('.folio-pop');
  const expand = one('.folio-expand');
  const outline = one('[data-cm-outline-panel]');
  const contents = one('.folio-contents');
  const ticks = all('.folio-ticks button');
  const chapter = JSON.parse(document.getElementById('cm-slides-json').textContent);
  const escapeMenu = () => {menu.open=false;};
  all('.np-cm-hero-actions > *:not([data-cm-focus-toggle])').forEach(button => list.append(button));
  const theme = document.querySelector('.np-nav-theme-toggle');
  if (theme) list.append(theme);
  const links = document.querySelector('.navbar .nav-links');
  if (links) all('a',links).forEach(a=>list.append(a));
  list.addEventListener('click',e=>{if (e.target.closest('button,a')) escapeMenu();});
  document.addEventListener('click',e=>{if(!menu.contains(e.target)) escapeMenu();});
  document.addEventListener('keydown',e=>{
    if (e.key !== 'Escape') return;
    if (menu.open) {e.stopPropagation();escapeMenu();menu.querySelector('summary').focus();}
    if (root.classList.contains('is-path-open')) {e.stopPropagation();contents.click();contents.focus();}
  },true);
  document.addEventListener('np-cm-focus-mode', e=>{
    expand.setAttribute('aria-label',e.detail.on ? 'Exit projector' : 'Projector');
    expand.title=e.detail.on ? 'Exit projector (Esc)' : 'Projector (F)';
  });
  outline.addEventListener('click',e=>{
    if (e.target.closest('[data-cm-index],[data-cm-goto-section]')) {
      queueMicrotask(()=>{if (root.classList.contains('is-path-open')) contents.click();});
    }
  });
  // The same reader shell serves the other four algebra lessons.
  if(root.hasAttribute('data-u1'))return;
  const headline = {
    1:'Linear equations<br>in <em>one variable.</em>',
    2:'What will you learn?',
    3:'Keep both sides<br><em>in balance.</em>',
    4:'Which value<br><em>balances it?</em>',
    5:'Solve it<br><em>step by step.</em>',
    6:'What if <em>x</em><br>disappears?',
    7:'Where do the<br>lines <em>meet?</em>',
    8:'Can you make it<br><em>impossible?</em>',
    9:'Find the missing<br><em>coefficient.</em>',
    10:'Why does the<br>inequality <em>matter?</em>',
    11:'What <em>must</em><br>be true?',
    12:'One example<br>can <em>disprove it.</em>',
    13:'When does the<br>clock <em>start?</em>',
    14:'How long<br><em>in total?</em>',
    15:'Count from<br><em>the start.</em>',
    16:'Find the<br><em>original price.</em>',
    17:'Two discounts. <br><em>One price.</em>',
    18:'Can you spot<br><em>the mistake?</em>',
    19:'What makes an<br><em>identity?</em>',
    20:'Match <em>both</em> parts.',
    21:'Where does the<br><em>third</em> go?',
    22:'Compare the <br><em>constants.</em>',
    23:'Which pair gives<br><em>no solution?</em>',
    24:'A sign changes <br><em>everything.</em>',
    25:'Which solution<br>is <em>positive?</em>',
    26:'One distance. <br><em>Two directions.</em>',
    27:'How much does<br><em>each</em> take home?',
    28:'Find one <br><em>person’s share.</em>',
    29:'Before you<br><em>divide.</em>',
    30:'Can you change<br><em>the outcome?</em>'
  };
  const label = {
    1:'SAT Math   /   Algebra   /   1.1',2:'Lesson overview',3:'Balance lab',4:'Key idea',
    5:'Guided practice',6:'Make a prediction',7:'Graph lab',8:'Guided practice',
    13:'Modeling lab',17:'Worked example',18:'Error analysis',29:'Chapter review',30:'Exit ticket'
  };
  function heading(slide) {
    const h=el('folio-head');
    const i=slide.index;
    const eyebrow=label[i] || (slide.kind==='question' ? 'Practice   /   '+slide.section : 'Solution   /   '+slide.section);
    const kicker=el('folio-kicker',eyebrow);
    const title=el('folio-title',null,'h1');
    title.innerHTML=headline[i] || '';
    h.append(kicker,title);
    return h;
  }
  function copy(text,cls='folio-copy') {return el(cls,text,'p');}
  function panel(text) {
    const d=el('folio-panel');
    if(text) d.setAttribute('aria-label',text);
    return d;
  }
  function move(host, ...nodes) {nodes.filter(Boolean).forEach(n=>host.append(n));}
  function worked(body,a,b,slide) {
    const i=slide.index;
    const steps=all('.cm-step-block',body);
    const toolbar=one('[data-cm-steps-toolbar]',body);
    const next=one('[data-cm-next-step]',toolbar);
    const show=one('[data-cm-show-all-steps]',toolbar);
    const selection=el('folio-step-select');
    const group=el('folio-steps');
    const controls=el('folio-controls');
    const leads={
      10:'The variable must cancel, but the constants must stay different.',
      12:'Test whether each statement holds every time the equation has no solution.',
      15:'The clock started when the bin was full. The five hours are already part of the total.',
      17:'Start with $100. Take 40% off, then take another 20% off the new price.',
      20:'For every input to work, match the coefficients first and then the constants.',
      22:'The variable terms must cancel. What do the remaining constants tell you?',
      24:'Expand the right side, then compare the signs of the constants.',
      26:'Absolute value measures distance. A point can lie on either side of the center.',
      28:'Joey brings 12 lb. Matt brings 8 lb. How much does each take home?'
    };
    const prompt=copy(leads[i]);
    a.append(prompt);
    steps.forEach((s,j) => {
      const h=one('strong',s);
      const title=h.textContent.replace(/^\d+\.\s*/,'');
      h.textContent=title;
      const tab=el('folio-tab',null,'button');
      tab.type='button';
      tab.append(el('folio-num',String(j+1).padStart(2,'0'),'span'),el('folio-tab-title',title,'span'));
      tab.onclick=()=>paint(j);
      selection.append(tab);
      group.append(s);
    });
    const display=panel();
    const model=i===17 ? window.NPPrice : i===26 ? window.NPDistance :
      i===28 ? window.NPPopcorn : [20,22,24].includes(i) ? window.NPMatch : null;
    let instrument;
    if (model) {
      b.classList.add('folio-object');
      instrument=model(b,i);
      a.append(display);
    } else {
      a.append(selection);
      b.append(display);
      b.classList.add('folio-worked');
    }
    const stepTop=el('folio-solution-line');
    const counter=el('folio-current');
    stepTop.append(counter);
    if (model) {
      [...selection.children].forEach((t,j)=>t.setAttribute('aria-label', 'Step '+(j+1)));
      stepTop.append(selection);
    }
    controls.append(show,next);
    display.append(stepTop,group,controls);
    const study=root.classList.contains('is-study-on');
    let current=0;
    if (i===28) {
      // The model can also be driven from the slider, replay or stage buttons.
      const note=one('.s11-note',steps[2]);
      let lastX;
      b.addEventListener('np-popcorn-change',({detail:{index,x,total,kept,share}})=>{
        if(x!==lastX){
          prompt.textContent=`Joey brings ${x} lb. Matt brings ${x-4} lb. How much does each take home?`;
          window.MathJax?.typesetClear?.([note]);
          note.replaceChildren(el('', 'B. ', 'strong'),`They bring ${total} lb, have ${kept} lb left and take ${share} lb each.`);
          lastX=x;
        }
        if(current>=0 && current!==index) paint(index,true);
      });
    }
    function paint(j,fromModel=false) {
      const wasExpanded=current<0;
      current=j;
      const together=j<0;
      group.classList.toggle('is-all',together);
      counter.textContent=together ? 'Full solution' : 'Step '+(j+1)+' of '+steps.length;
      steps.forEach((s,k)=>{
        s.classList.remove('cm-step--hidden','cm-step--revealing');
        s.hidden=!together && j!==k;
        selection.children[k].setAttribute('aria-pressed',String(k===j));
      });
      next.disabled=false;
      next.textContent=together||j===steps.length-1 ? 'Start over' : 'Next step';
      show.textContent=together ? 'One step at a time' : 'Show all';
      if (display.isConnected) {
        window.NPMotion?.pop(together?group:steps[j]);
        if (i===17) {
          if(j===0) instrument?.replay?.();
          else instrument?.set(2);
        }
        if (i===26 && j!==0) instrument?.set(6);
        if (!fromModel && [20,22,24,28].includes(i)) instrument?.set(j);
      }
      if (display.isConnected && window.MathJax?.typesetPromise) {
        window.MathJax.typesetPromise([display]).catch(()=>{});
      }
      if (display.isConnected && (together || wasExpanded)) {
        if(matchMedia('(min-width:801px)').matches) one('.np-cm-slide-stage').scrollTop=0;
        else if(together) display.scrollIntoView({block:'nearest'});
      }
    }
    next.onclick=()=>paint((current+1)%steps.length);
    show.onclick=()=>paint(current<0?0:-1);
    paint(study?0:-1);
  }
  function arrange(slide,body,go) {
    const n=slide.index;
    const layout=el('folio-layout');
    const a=el('folio-text');
    const b=el('folio-visual');
    a.append(heading(slide));
    layout.append(a,b);
    const get=sel=>one(sel,body);

    const lead=get('.s11-lead');
    function connect(){
      const open=el('up-starter','Connect lessons  ↗','button');
      open.type='button';open.setAttribute('aria-haspopup','dialog');
      open.onclick=()=>window.U1Path.open(1);
      return open;
    }
    if (n===1) {
      a.append(copy('How many values of \\(x\\) make this equation true?'));
      const card=get('.s11-predict');
      one('.s11-eyebrow',card).remove();
      [...one('.s11-options',card).children].forEach((e,i)=>e.textContent=['One','None','Infinitely many'][i]);
      move(a,card,copy('Jack Zeng   /   Novel Prep','folio-byline'));
      a.append(connect());
      b.classList.add('folio-object','folio-art');
      b.setAttribute('role','img');
      b.setAttribute('aria-label','Two purple blocks balance a single gold sphere.');
    } else if(n===2) {
      a.append(copy('Choose a section to jump straight in, or work through the lesson in order.'));
      move(b,get('.s11-path'));
    } else if(n===3||n===13) {
      const balance=n===3;
      const {initial,rate,goal,base}=window.NPObjects.bin;
      const qty=v=>v.toLocaleString('en-US');
      const math=v=>qty(v).replaceAll(',','{,}');
      a.append(copy(balance ? 'Add 5 to the left side only. Which side will move down?' :
        'A bin holds '+qty(initial)+' bushels. A machine removes '+rate+' each hour. You first check the bin at hour '+base+'.'));
      a.append(copy(balance ? '\\(2x-5=9\\)' : '\\('+math(initial)+'-'+rate+'t='+math(goal)+'\\)', 'folio-feature'));
      a.append(copy(balance ? 'Restore the balance, then isolate the variable.' : 'Slide to '+qty(goal)+' bushels. How much more time passes after your first check?', 'folio-tip'));
      b.classList.add('folio-object');
      if(window.NPObjects) window.NPObjects(b,n);
    } else if(n===7) {
      a.append(copy('Graph each side as a line. The \\(x\\)-coordinate of a crossing gives you a solution.'));
      window.NPGraph(a,b);
    } else if (n===6 || n===18 || n===29) {
      move(a,lead);
      if (n===29) {
        move(a,get('.s11-math'));
        move(b,get('.stem-table-wrap'),get('.s11-revisit'));
      } else {
        const d=panel();
        if(n===18) {
          const art=el('folio-mistake');
          art.setAttribute('role','img');
          art.setAttribute('aria-label','Six purple blocks cannot equal eight gold ones.');
          move(a,get('.s11-math'),get('details'));
          b.append(art);
        } else move(d,get('.s11-math'),get('details'));
        if(n!==18) b.append(d);
      }
    } else if(n===4 || n===5 || n===8) {
      move(a,lead,get('.s11-math'));
      if(n===4) move(a,get('.s11-note'));
      const pane=panel();
      if(n===4) all('.s11-step',body).forEach(x=>pane.append(x));
      move(pane,get('.s11-write'),get('.cm-try-banner'),get('.cm-solution-panel'));
      b.append(pane);
    } else if(slide.kind==='question') {
      const stem=get('.cm-question-stem');
      if(n===16) {
        const t=one('.stem-table-wrap',stem);
        b.append(t);
      }
      move(a,stem);
      move(b,get('.cm-question-interact'));
      layout.classList.add('folio-question');
    } else if(n===30) {
      move(a,lead,get('.s11-predict'),get('.s11-revisit'));
      a.append(connect());
      const next=one('.np-cm-lesson-nav-link--next');
      if(next) {
        const adv=el('s11-advance','Next lesson  ·  '+next.textContent.trim().replace(/\s+/g,' '),'a');
        adv.href=next.href;
        a.append(adv);
      }
      const d=panel();
      move(d,get('.s11-write'));
      b.append(d);
    } else if(get('[data-cm-steps-toolbar]')) {
      worked(body,a,b,slide);
    } else return;
    body.replaceChildren(layout);

    if (n===1) layout.setAttribute('data-cm-intro-overview','1');
  }
  function render(slide,body,go) {
    const n=slide.index;
    if (!root.classList.contains('is-classroom-live')) {
      const url=new URL(location.href);
      if(url.searchParams.get('slide')!==String(n)) {
        url.searchParams.set('slide',n);
        history.replaceState(history.state,'',url);
      }
    }
    ticks.forEach((b,i)=>{
      b.classList.toggle('done',i+1<n);
      b.setAttribute('aria-current', i+1===n?'step':'false');
      b.onclick=()=>go(i+1);
    });
    one('[data-cm-prev]').disabled=n===1;
    const next=one('[data-cm-next]');
    const last=n===chapter.length;
    next.disabled=last && root.classList.contains('is-classroom-live');
    one('span',next).textContent=last?'Review':'Next';
    next.setAttribute('aria-label',last?'Open lesson check':'Next slide');
    next.title=last?'Open lesson check':'Next slide (→)';
    one('.folio-lesson b').textContent='1.1';
    arrange(slide,body,go);
    if(n===2)window.NPJourney?.(body);
    if(n===5)window.NPMachine?.(body);
    if(n===6)window.NPTriptych?.(body);
    if(n===4||n===8)window.NPLab?.(body,n);
    const stage=one('.np-cm-slide-stage');
    if(stage) stage.scrollTop=0;
    window.NPMotion?.enter(n,body);
    window.NPFinale?.enter(n,body);
    window.NPAtlas?.enter(n,body,go);
    window.NPSpreads?.(body,n);
    window.NPChapters?.enter(n,body,go);
    window.NPChallenge?.enter(n,body,go);
  }
  one('[data-cm-next]').addEventListener('click',e=>{
    if (Number(root.dataset.s11)!==chapter.length) return;
    e.stopImmediatePropagation();
    const check=one('[data-cm-open-checkpoint]');
    if (check && !root.classList.contains('is-classroom-live')) check.click();
  });
  window.Sat11Edition={render};
})();
