/* SAT Algebra reader. Original question nodes stay attached to their classroom
   grading listeners. Only independent workshop forms earn skill milestones. */
(()=>{
 'use strict';
 const root=document.querySelector('[data-cm-viewer][data-u1]');
 if(!root)return;
 const q=(s,p=root)=>p.querySelector(s), all=(s,p=root)=>Array.from(p.querySelectorAll(s));
 const sec=root.dataset.section, L=window.UnitLessons[sec], units=L.units;
 const slides=JSON.parse(document.getElementById('cm-slides-json').textContent);
 const last=slides.length, pad=n=>('0'+n).slice(-2);
 const topic=n=>n<3?-1:n===last?units.length:Math.max(0,units.reduce((j,g)=>n>=g.start?g.i:j,-1));
 const icon=i=>window.UnitLab.icon(sec,(units[i]||units[0]).kind);
 const live=()=>root.matches('.is-classroom-live'), follower=()=>live()&&!root.matches('.is-classroom-controller');
 const shared=()=>live()||root.matches('.is-focus-mode');
 const el=(tag,cls,txt)=>{const a=document.createElement(tag);a.className=cls;if(txt!=null)a.textContent=txt;return a};
 const div=(cls,txt)=>el('div',cls,txt);
 const html=(cls,s)=>{const a=div(cls);a.innerHTML=s;return a};
 const btn=(cls,t,fn)=>{const b=el('button',cls,t);b.type='button';b.onclick=fn;return b};
 const tex=s=>s.replaceAll('@','\\');
 const rich=s=>tex(s).replace(/~(.*?)~/g,'\\($1\\)').replace(/\*(.*?)\*/g,'<em>$1</em>');
 function title(s){const a=el('h1','ua-title');a.innerHTML=rich(s);return a}
 const kicker=t=>div('ua-label',t);
 const tick=all('[data-page]'), prev=q('[data-cm-prev]'),next=q('[data-cm-next]'),hdr=q('.folio-header');
 const nav=el('nav','np-units'),sub=el('nav','npc-path');
 nav.setAttribute('aria-label','Lesson chapters');sub.setAttribute('aria-label','Chapter pages');
 const info=JSON.parse(document.getElementById('cm-lesson-meta-json').textContent);
 let go,now=0,activeGroup=-2;
 function jump(n){if(!follower()&&go)go(n)}
 function launch(mode,skill){if(!follower())window.UnitCoach?.open(mode,now,skill)}
 const map=btn('npc-map',sec,()=>jump(2));
 map.title='Lesson map';map.insertAdjacentHTML('beforeend','<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M0 0h5v5H0zM7 0h5v5H7zM0 7h5v5H0zM7 7h5v5H7z"/></svg>');
 q('.folio-heading').append(map);
 const links=units.map((g,i)=>{
   g.from=i?g.start:3;g.end=(units[i+1]?.start||last)-1;
   const b=btn('np-unit-link','',()=>now===g.start?window.NPTurn.replay(g.start):jump(g.start));
   b.dataset.to=g.start;b.title=g.label+' · '+g.from+'–'+g.end;
   const symbol=el('span','npc-glyph');symbol.innerHTML=icon(i);
   b.append(symbol,el('span','',g.short));nav.append(b);return b;
 });
 hdr.insertBefore(nav,q('.folio-tools'));hdr.after(sub);
 const plan=btn('ua-plan','My plan',()=>launch('plan'));q('.folio-contents').after(plan);
 const tutor=q('#s11-tutor');tutor.onclick=()=>launch('coach');
 const menu=q('.folio-pop');menu.prepend(btn('ua-open-plan','My learning plan',()=>launch('plan')),btn('ua-open-practice','Practice workshop',()=>launch('practice')));
 const idButton=n=>tick[n-1];
 tick.forEach((b,i)=>b.onclick=()=>jump(i+1));
 const contentTitles=slides.map(s=>{
   let label=L.pages[s.index]?.title.replaceAll('*','')||s.title;
   if(s.index===1)label=L.title.replaceAll('*','');
   if(s.index===2)label='Lesson map';
   if(s.index===last)label='Review skills';
   if(s.kind==='answer')label='Explain · '+label;
   if(s.kind==='question')label='Try · '+label;
   const a=q('[data-cm-index="'+s.index+'"] .np-cm-outline-title');if(a)a.textContent=label;
   const b=idButton(s.index);b.title=s.index+' · '+label;b.setAttribute('aria-label',b.title);return label;
 });
 function locationRow(i){
   if(activeGroup===i)return;
   activeGroup=i;sub.replaceChildren();
   const group=units[i];sub.hidden=!group;
   if(!group)return;
   const labels={
     '1.2':{4:'Constant',5:'Substitute',8:'Rise / run',9:'Negative slope',15:'Intervals',16:'Compare',32:'Rate and total'},
     '1.3':{3:'Point test',4:'Forms',5:'Standard',8:'Axes',9:'Intercepts',12:'Slope',13:'Point-slope',15:'Plot',16:'Reflect',20:'Right angle',26:'Budget',40:'Recap'},
     '1.4':{4:'Test',5:'Intersection',6:'Substitute',7:'Eliminate',14:'Cancellation',20:'Subtract'},
     '1.5':{4:'Boundary',5:'Reverse',6:'Endpoints',8:'Test point',9:'Shade',11:'Overlap',17:'Capacity'}
   }[sec];
   // Cluster paired question and answer pages under the same subject.
   const list=slides.slice(group.from-1,group.end).filter(s=>s.kind!=='answer');
   for(const s of list){
     const n=s.index,txt=s.kind==='section'?'Start':s.kind==='question'?'Q'+pad(slides.slice(0,n).filter(m=>m.kind==='question').length):contentTitles[n-1];
     const b=btn('npc-part',labels[n]||txt,()=>jump(n));
     b.title=contentTitles[n-1];b.dataset.to=n;sub.append(b);
   }
 }
 function refresh(){
   const silent=shared(),summary=window.UnitCoach?.summary?.();
   for(const b of all('.ua-count'))b.textContent=(!silent&&summary?.ready)?summary.complete+' / '+summary.total+' skills complete':'Independent practice';
   if(!silent&&summary?.ready)all('.ua-star').forEach((b,i)=>{
     const state=summary.skills?.[i+1];
     b.classList.toggle('ua-earned',!!state?.journey?.complete);
   });
   else all('.ua-earned').forEach(b=>b.classList.remove('ua-earned'));
 }
 window.addEventListener('u1-progress',refresh);
 function sync(){
   const locked=follower();
   for(const b of [map,...links,...tick,...all('.npc-part,.ua-tile,.ua-return,.ua-go,.ua-inline,.ua-first')])b.disabled=locked;
   for(const b of [tutor,plan,...all('.ua-help,.ua-more,.ua-open-plan,.ua-connect')])b.disabled=live();
   for(const b of all('.ua-star,.ua-open-practice,.ua-work button'))b.disabled=locked;
   for(const b of all('[data-cm-open-checkpoint],.ua-recap'))b.disabled=live();
   prev.disabled=locked||now<=1;next.disabled=locked||(now===last&&live());
   refresh();
 }
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
 next.addEventListener('click',e=>{
   if(now!==last)return;
   e.stopImmediatePropagation();if(!live())launch('plan');
 });
 function mount(s,body,records,navigate){
   go=navigate;now=s.index;const i=topic(now),g=units[i];
   root.dataset.s11=now;root.dataset.u1Kind=s.kind;
   root.classList.toggle('u1-night',now===1||now===last);
   if(!live()){
     const url=new URL(location.href);
     if(url.searchParams.get('slide')!==String(now)){
        url.searchParams.set('slide',now);history.replaceState(history.state,'',url);
     }
   }
   tick.forEach((b,j)=>{b.classList.toggle('done',j+1<now);b.setAttribute('aria-current',j+1===now?'step':'false')});
   links.forEach((b,j)=>b.setAttribute('aria-current',j===i?'location':'false'));
   locationRow(i);
   all('.npc-part',sub).forEach(b=>b.setAttribute('aria-current',+b.dataset.to===(s.question_index||now)?'step':'false'));
   const here=q('[aria-current="step"]',sub);
   if(here&&sub.scrollWidth>sub.clientWidth)sub.scrollLeft=here.offsetLeft-(sub.clientWidth-here.offsetWidth)/2;
   const following=slides[now];
   const label=now===last?'My plan':now===1?'Lesson map':now===2?'Start lesson':now===last-1?'Review skills':
        following.kind==='answer'?(s.kind==='answer'?'Another way':'See why'):following.kind==='section'?units[topic(now)].short==='Practice'?'Review':units[topic(now+1)].label:following.kind==='question'?'Try it':'Next';
   q('span',next).textContent=label;next.title=label+' (→)';next.setAttribute('aria-label',label);
   const panel=div('ua-page');
   if(now===1)cover(panel);
   else if(now===2)overview(panel);
   else if(now===last)finale(panel);
   else if(s.kind==='question')question(panel,s,body);
   else if(s.kind==='answer')worked(panel,s);
   else learn(panel,s,g);
   body.replaceChildren(panel);
   const graph=q('.ua-lab',panel);
   if(graph)window.UnitLab.mount(graph,sec,graph.dataset.kind);
   q('.np-cm-slide-stage').scrollTop=0;
   window.NPLens?.update(now);sync();
 }
 function lessonHeading(label){
   const row=div('ua-lesson-heading');
   const connect=btn('ua-text ua-connect','Connect lessons',()=>{
     if(!live())window.U1Path.open(+sec.slice(-1));
   });
   connect.setAttribute('aria-haspopup','dialog');
   row.append(kicker(label),connect);return row;
 }
 function cover(p){
   p.classList.add('ua-cover');p.dataset.cmIntroOverview='1';
   const content=div('ua-intro');
   const recall=prediction(L.recall,'ua-recall');
   recall.prepend(el('div','ua-recall-label','Recall   /   1.'+(+sec.slice(-1)-1)),html('ua-copy',rich(L.hook)));
   content.append(lessonHeading('SAT Math   /   '+sec),title(L.title),recall);
   const buttons=div('ua-act');
   buttons.append(btn('ua-action ua-first','Explore the lesson  →',()=>jump(2)),btn('ua-text ua-more','Start a skill check',()=>launch('practice')));
   content.append(buttons);
   const hero=html('ua-hero',icon(sec==='1.2'?1:sec==='1.5'?2:0));
   hero.setAttribute('aria-hidden','true');p.append(content,hero);
 }
 function overview(p){
   p.classList.add('ua-overview','nj-map');
   const header=div('ua-overhead'),intro=div('ua-block');
   intro.append(kicker('Lesson overview     /     '+sec),title('What will you *learn?*'));
   header.append(intro,div('ua-aside',L.title.replaceAll('*','').replace(/\.$/,'')+' · '+last+' slides'));p.append(header);
   const grid=div('ua-grid');grid.style.setProperty('--tiles',units.length);
   for(const g of units){
     const b=btn('ua-tile','',()=>jump(g.start));b.dataset.cmJumpSection=g.start;
     const art=html('nj-scene',icon(g.i));art.setAttribute('aria-hidden','true');
     const stamp=div('ua-stamp');stamp.append(el('b','',pad(g.i+1)),el('span','','Slides '+pad(g.from)+'–'+pad(g.end)+'   ↗'));
     const cap=div('ua-cap');cap.append(stamp,el('strong','',g.label),el('span','ua-goal',g.goal));
     b.append(art,cap);grid.append(b);
   }
   p.append(grid);const rail=div('ua-work npr-band');
   rail.append(btn('ua-start','Skill workshop  ↗',()=>launch('practice')));
   L.review.forEach((name,i)=>{const b=btn('npr-level','',()=>launch('practice',i));b.append(el('i','',i+1),el('span','',name));rail.append(b)});
   p.append(rail);
 }
 // Warm-ups and bridges share the page prediction's ungraded feedback.
 function prediction(d,cls='ua-predict'){
   const check=div(cls),choices=div('ua-choices'),answer=div('ua-response');
   answer.setAttribute('role','status');
   check.append(html('ua-ask',rich(d.q)),choices,answer);
   let missed=0;
   choices.setAttribute('role','group');
   choices.setAttribute('aria-label',tex(d.q).replaceAll('~',''));
   d.choices.forEach((c,j)=>{
     const b=btn('ua-choice',c,()=>{
       const ok=j===d.answer;
       for(const x of choices.children){x.removeAttribute('data-mark');x.setAttribute('aria-pressed',String(x===b))}
       b.dataset.mark=ok?'yes':'no';
       answer.textContent=ok?d.why:d.prompt;answer.dataset.mark=b.dataset.mark;
       if(!ok&&++missed>=2){
         const explain=btn('ua-text','Show why',()=>{answer.textContent=d.why});
         answer.append(' ',explain);
       }
     });
     // Typeset compact expressions while leaving words and units in the UI font.
     if(/^[0-9absxyt½+\u2212/(),<>=≤≥ .]+$/.test(c)){
       const formula=c.replaceAll('−','-').replaceAll('≤','@le ').replaceAll('≥','@ge ')
         .replaceAll('½','@frac{1}{2}').replace(/(\d+)\/(\d+)/g,'@frac{$1}{$2}');
       b.textContent='\\('+tex(formula)+'\\)';
     }
     b.setAttribute('aria-pressed','false');choices.append(b);
   });
   return check;
 }
 function learn(p,s,g){
   const d=L.pages[now];
   if(!d)throw Error('Missing teaching frame '+sec+' / '+now);
   p.classList.add('ua-learn');
   const left=div('ua-explain'),phase=s.kind==='section'?'Explore':s.kind==='example'?'Example':'Learn';
   left.append(kicker(pad(g.i+1)+'   '+g.label+'   /   '+phase),title(d.title),
     div('ua-math','\\('+tex(d.math)+'\\)'),html('ua-copy',rich(d.idea)));
   const check=prediction(d);
   if(d.bridge){
     // Keep both answers when switching. Only one question occupies the panel.
     const bridge=el('details','ua-bridge'),tab=el('summary','',d.bridge.label);
     const mini=prediction(d.bridge,'ua-mini');
     bridge.ontoggle=()=>{
       tab.textContent=bridge.open?'Back to the first check':d.bridge.label;
       if(bridge.open)window.MathJax?.typesetPromise?.([mini]).catch(()=>{});
     };
     bridge.append(tab,mini);check.append(bridge);
   }
   left.append(check);p.append(left);
   if(d.steps){
     const visual=window.U1Visual?.create(sec,now);
     p.append(proof(d.steps.map(([label,math,text])=>({title:label,html:'<p>'+text+'</p>\\['+tex(math)+'\\]'})),visual,true));
   }else{
     const graph=div('ua-lab');graph.dataset.kind=d.kind;p.append(graph);
   }
 }
 function proof(steps,visual,embedded=false,trial=null){
   const panel=div('ua-proof'),track=div('ua-track'),list=div('ua-sequence'),actions=div('ua-act');
   let pos=0,expanded=false,trying=false,trialCard;
   function tryIt(){
      const [v,prompt,options,answer,hint,reason]=trial;
      visual.render(steps.length-1,true);
      trying=true;
      trialCard=div('uv-trial');
      const title=el('h2','uv-prompt',prompt),row=div('uv-guesses'),feedback=div('uv-feedback');
      title.tabIndex=-1;
      feedback.setAttribute('role','status');
      feedback.textContent='Choose a prediction to test it on the model.';
      const choices=options.map((name,i)=>btn('uv-guess',name,()=>{
         const good=i===answer;
         const counterexample=visual.node.dataset.problem==='1.3-27'&&!good;
         // For the mixture, reconstruct the volumes that WOULD produce the
         // learner's chosen concentration. Keep the new answer undisclosed.
         const amount=counterexample?(i===2?3:1.5):v;
         visual.test(amount);
         choices.forEach((choice,j)=>{
            choice.setAttribute('aria-pressed',String(j===i));
            choice.dataset.result=i===j?(good?'correct':'retry'):'';
            if(good&&j!==i)choice.disabled=true;
         });
         feedback.textContent=good?'Correct. '+reason:counterexample?
           (i===2?'17.5% needs equal volumes, 3 L of each.':'15% needs 1.5 L from the gold beaker.')+' With only 0.6 L, should the result be higher or lower?':
           'Try again. '+hint;
         feedback.dataset.result=good?'correct':'retry';
      }));
      row.append(...choices);
      trialCard.append(kicker('Predict & test   /   Guided practice'),title,row,feedback);
      list.append(trialCard);
      pages.forEach(card=>card.hidden=true);
      for(const b of track.children)b.setAttribute('aria-pressed','false');
      back.hidden=true;more.textContent='Back to solution';
      title.focus({preventScroll:true});
   }
   const pages=steps.map((step,n)=>{
      const card=div('ua-line');
      card.append(kicker('Step '+pad(n+1)+'  /  '+pad(steps.length)),el('h2','ua-line-title',step.title),html('ua-calculation',step.html));
      list.append(card);
      const tab=btn('ua-tab','',()=>{expanded=false;pos=n;paint()});tab.setAttribute('aria-label','Step '+(n+1)+' · '+step.title);track.append(tab);
      return card;
   });
   const show=btn('ua-text','Show all',()=>{expanded=!expanded;paint()});
   const back=btn('ua-back','←',()=>{pos--;paint()});back.setAttribute('aria-label','Previous step');
   const more=btn('ua-action','Next step  →',()=>{
      if(trying)paint();
      else if(pos+1<pages.length){pos++;paint()}
      else if(trial)tryIt();
      else{expanded=true;paint()}
   });
   function paint(){
      pages.forEach((card,j)=>{card.hidden=!expanded&&j!==pos;track.children[j].setAttribute('aria-pressed',String(expanded||pos===j))});
      const shown=expanded?pages.length-1:pos;
      if(visual&&(trying||visual.node.dataset.stage!==String(shown)))visual.render(shown);
      if(trying){trialCard.remove();trying=false}
      panel.dataset.stage=shown;
      list.classList.toggle('ua-full',expanded);back.disabled=pos===0;back.hidden=more.hidden=expanded;
      show.textContent=expanded?'One step at a time':'Show all';more.textContent=pos===pages.length-1?(trial?'Predict & test  →':'See all steps'):'Next step  →';
      // The slide has already typeset all three cards, including the hidden ones.
   }
   actions.append(show,back,more);
   if(visual&&embedded){panel.classList.add('uv-example');panel.append(visual.node)}
   panel.append(track,list,actions);paint();return panel;
 }
 function question(p,s,body){
   p.classList.add('ua-question');
   const left=div('ua-left'),right=div('ua-right'),stem=q('.cm-question-stem',body),interact=q('.cm-question-interact',body);
   const num=slides.slice(0,now).filter(a=>a.kind==='question').length;
   left.append(kicker(sec+'   /   Question '+pad(num)),title(s.title),stem);
   for(const b of all('.cm-mcq-skip,.cm-reveal-btn,[data-cm-go-answer],[data-u1-inline]',interact))b.remove();
   const header=div('ua-yourturn');header.append(kicker('Your turn'),el('span','ua-record','First answer saved when checked'));
   const hint=el('details','ua-tip');
   hint.append(el('summary','','Need a starting point?'),div('ua-guide',s.u1_prompt));
   const reveal=btn('ua-text ua-inline','Worked solution  →',()=>{
     if(s.answer_index){jump(s.answer_index);return}
     // The first 1.2 question has no separate solution slide. Keep its live
     // widgets mounted so an exploration never clears the student's work.
     const workedPage=div('ua-page ua-solution');
     const close=()=>{
       window.MathJax?.typesetClear?.([workedPage]);workedPage.remove();p.hidden=false;
       q('.np-cm-slide-stage').scrollTop=0;reveal.focus({preventScroll:true});
     };
     worked(workedPage,{...s,question_index:s.index},close);
     p.hidden=true;p.after(workedPage);sync();
     q('.np-cm-slide-stage').scrollTop=0;
     window.MathJax?.typesetPromise?.([workedPage]).catch(()=>{});
   });
   const row=div('ua-act');row.append(btn('ua-text ua-help','Ask for a hint',()=>launch('coach')),reveal);
   right.append(header,interact,hint,row);p.append(left,right);
 }
 function worked(p,s,onBack){
   const src=slides[s.question_index-1],temp=document.createElement('template');temp.innerHTML=src.html;
   const stem=q('.cm-question-stem',temp.content),key=(sec==='1.4'&&s.index===12)?12:src.index;
   const visual=window.U1Visual?.create(sec,key);
   p.classList.add('ua-solution');
   const banner=div('uv-banner'),caption=div('uv-heading'),a=div('ua-act uv-actions');
   const repeat=btn('ua-text ua-return','←  Question',onBack||(()=>jump(src.index)));
   a.append(repeat,btn('ua-text ua-more','New practice  ↗',()=>launch('practice')));
   caption.append(kicker(sec+'   /   Worked solution'),title(s.title));
   banner.append(caption,a);p.append(banner);
   if(!visual){p.append(stem,proof(s.u1_steps));return}
   p.classList.add('uv-solution');
   const ref=el('details','uv-original');
   ref.append(el('summary','','Read the question'),stem);
   const col=div('uv-explanation');
   let steps=s.u1_steps;
   // Keep the multi-line calculations legible in the split-screen layout.
   if(sec==='1.5'&&key===14||sec==='1.2'&&key===30){
     const table=sec==='1.5',i=table?0:2;
     const math=table?'\\begin{aligned}6(3)+2&=20\\\\6(5)+2&=32\\\\6(7)+2&=44\\end{aligned}':
       ' \\begin{aligned}p(w)&=750-200(w-3)\\\\&=1{,}350-200w\\end{aligned}';
     steps=steps.map((step,k)=>i!==k?step:{...step,html:step.html.split('\\[')[0]+'\\['+math+'\\]'});
   }
   if(sec==='1.3'&&key===27){
     const connect=btn('up-starter ua-connect','See all five models  ↗',()=>window.U1Path.open(1,+visual.node.dataset.value));
     connect.setAttribute('aria-haspopup','dialog');
     col.append(connect);
     steps=[
       {title:'Track the salt',html:'<p>Start with 3 L at 10%. Add \\(x\\) liters at 25%. The salt from both portions must equal 15% of the combined volume.</p>\\[0.30+0.25x=0.15(3+x)\\]'},
       {title:'Close the gap',html:'<p>The original 3 L is short by \\(3(0.15-0.10)=0.15\\) L of salt. Each liter added supplies \\(0.25-0.15=0.10\\) L above target.</p>\\[0.10x=0.15\\]'},
       {title:'Check the whole mixture',html:'<p>Add \\(x=0.15/0.10=1.5\\) L. Divide the total salt by <strong>all 4.5 liters</strong> of solution.</p>\\[\\frac{0.30+0.375}{3+1.5}=\\frac{0.675}{4.5}=15\\%\\]'}
     ];
   }
   col.append(ref,proof(steps,visual,false,window.U1Trials?.[sec]?.[key]));p.append(visual.node,col);
 }
 function onAnswer(widget,row){
   queueMicrotask(()=>{
     if(!widget.isConnected||!widget.closest('.ua-right'))return;
     const box=widget.closest('.ua-right'),s=slides[now-1],ok=!!row.is_correct;
     const first=q('.ua-record',box);first.textContent='First answer saved';
     if(q('.ua-feedback',box))return;
     const legacy=(sec==='1.2'&&now===26&&row.correct==='D')||
       (sec==='1.5'&&now===31&&row.edition!=='algebra-1'&&['B','C'].includes(row.selected));
     if(legacy){
       for(const b of all('.cm-mcq-choice',widget))b.classList.remove('is-selected','is-correct','is-incorrect');
       widget.classList.remove('is-wrong-answer','is-correct-answer');
       const note=div('ua-feedback','This question has been revised. Your original record is unchanged.');
       note.setAttribute('role','status');q('.ua-tip',box).replaceWith(note);
       if(!live())retry(widget,note);
       return;
     }
     const msg=div('ua-feedback');msg.dataset.mark=ok?'yes':'no';msg.setAttribute('role','status');
     msg.append(el('strong','',ok?'Correct. Explain why.':'Check your reasoning.'),div('ua-guide',ok?s.u1_prompt:s.u1_hint));
     q('.ua-tip',box).replaceWith(msg);
     const more=q('.ua-help',box);more.textContent=ok?'Independent practice':'Work with coach';
     more.onclick=()=>launch(ok?'practice':'coach');
     if(!ok&&!live())retry(widget,msg);
     window.MathJax?.typesetPromise?.([msg]).catch(()=>{});
   });
 }
 function retry(widget,msg){
   const buttons=all('.cm-mcq-choice',widget);
   const offer=btn('ua-text','Retry with guidance',()=>{
     const result=el('span','ua-retry-result','Your first answer stays saved.');result.setAttribute('role','status');
     const row=div('ua-choices'),answer=hit=>{result.textContent=hit?'Guided check correct. Try a fresh problem next.':'Compare your work with the hint, then try again.'};
     if(buttons.length){
       for(const b of buttons)row.append(btn('ua-choice',b.dataset.choice,()=>answer(b.dataset.choice===widget.dataset.cmCorrect)));
     }else{
       const input=el('input','ua-guided');input.placeholder='New answer';input.setAttribute('aria-label','Guided answer');input.maxLength=48;
       const check=()=>answer(matches(input.value,JSON.parse(widget.dataset.cmAccept||'[]')));
       row.append(input,btn('ua-choice','Check',check));input.onkeydown=e=>{if(e.key==='Enter')check()};
     }
     offer.replaceWith(row,result);
   });msg.append(offer);
 }
 function matches(value,keys){
   const read=v=>{
    const z=String(v).replaceAll('−','-').replace(/\s/g,'').match(/^([+-]?(?:\d{1,12}(?:\.\d*)?|\.\d+))(?:\/([+-]?\d{1,12}))?$/);
    if(z&&Number(z[2]||1)!==0)return Number(z[1])/Number(z[2]||1);
    return NaN;
   };
   const normalize=v=>String(v).toLowerCase().replace(/\s/g,"").replaceAll("−","-");
   return keys.some(k=>normalize(value)===normalize(k)||Math.abs(read(k)-read(value))<1e-9);
 }
 function finale(p){
   p.classList.add('ua-finale');
   const left=div('ua-intro'),ring=div('ua-ring');
   left.append(lessonHeading('Skill review   /   '+sec),title('Can you *do it alone?*'),div('ua-count','Independent practice'),div('ua-copy','Choose a skill to try a fresh problem. Hints count as guided practice. Come back tomorrow and a week later to check what stuck.'));
   const actions=div('ua-act');
   actions.append(btn('ua-action ua-more','My learning plan  →',()=>launch('plan')),btn('ua-text ua-recap','Lesson review',()=>q('[data-cm-open-checkpoint]')?.click()));
   const more=div('ua-act ua-links'),link=el('a','ua-text','Practice bank  ↗');link.href='/practice/algebra/'+sec.replace('.','_')+'/0';more.append(link);
   const n=info.next_lesson_slug;
   if(n&&sec!=='1.5'){const a=el('a','ua-text','Next lesson  →');a.href='/practice/materials/'+n+'?slide=1';more.append(a)}
   else more.append(btn('ua-text','Review Unit 1  →',()=>window.AlgebraMap.open()));
   left.append(actions,more);
   ring.append(html('ua-knot',icon(units.length-1)));
   L.review.forEach((name,j)=>{const b=btn('ua-star',name,()=>launch('practice',j));b.dataset.orbit=j;ring.append(b)});
   p.append(left,ring);
 }
 window.Sat11Studio={mount,onAnswer,matches,sync};
 window.Sat11Edition={render:mount};
 window.UnitReader={topic,icon,pairs:slides.filter(s=>s.answer_index===s.index+1).map(s=>s.index),
   entries:[...units.map((g,i)=>{
      const bits=g.label.split(' '),end=bits.pop();return [g.start,[i,pad(i+1),bits.join(' '),end]]
   }),[last,[units.length,'','Skill','review']]]};
})();
