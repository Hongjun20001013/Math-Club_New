/* Guided experiments for the mixed set. Each question and its explanation
 * share a scratchpad in memory. Only the separate practice engine records
 * independent answers. No original answer, attempt or badge is touched here. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const pretty=x=>String(x).replace('-','−');
  const tag=(name,c,text)=>{
    const node=document.createElement(name);
    node.className=c;
    if(text)node.textContent=text;
    return node;
  };
  const button=(c,text,fn)=>{
    const node=tag('button',c,text);
    node.type='button';node.onclick=fn;
    return node;
  };
  const live=()=>root.classList.contains('is-classroom-live');
  const still=()=>window.NPTurn?.reduced()||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clear=node=>{window.MathJax?.typesetClear?.([node]);node.replaceChildren();};
  const math=node=>{
    const mj=window.MathJax;
    if(mj?.typesetPromise)Promise.resolve(mj.startup?.promise).then(()=>{
      if (node.isConnected&&dialog.open)return mj.typesetPromise([node]);
    }).catch(()=>{});
  };
  const two=n=>String(n).padStart(2,'0');
  const violet='#d8b6ff',gold='#ffdb92',pale='#efe7ff';
  function defs(){
    return `<defs>
      <radialGradient id="ncx-v" cx=".3" cy=".2" r=".84"><stop stop-color="white"/><stop offset=".3" stop-color="#d4a7ff"/><stop offset=".73" stop-color="#9142ed"/><stop offset="1" stop-color="#38136b"/></radialGradient>
      <radialGradient id="ncx-g" cx=".3" cy=".2" r=".84"><stop stop-color="#fffdeb"/><stop offset=".4" stop-color="#ffe995"/><stop offset=".74" stop-color="#ffb555"/><stop offset="1" stop-color="#993e1b"/></radialGradient>
      <linearGradient id="ncx-rod" x1="0" x2="0" y2="1"><stop stop-color="#f3deff"/><stop offset=".17" stop-color="#d7acff"/><stop offset=".65" stop-color="#a05af8"/><stop offset="1" stop-color="#561aac"/></linearGradient>
      <clipPath id="ncx-plot"><rect x="20" y="8" width="400" height="226" rx="12"/></clipPath>
    </defs>`;
  }
  const line=(x1,y1,x2,y2,color,w=1,dash='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash||'none'}"/>`;
  const label=(x,y,v,color=pale,size=17,where='middle')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${where}">${v}</text>`;
  const bead=(x,y,shade='v',r=10)=>`<circle cx="${x}" cy="${y}" r="${r+5}" opacity=".15" fill="${shade==='v'?violet:gold}"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="url(#ncx-${shade})" stroke="${shade==='v'?violet:gold}" stroke-width=".8"/>`;
  // The axes are linear, and each trace is computed from the same inputs as
  // the readout. Dashes distinguish the moving trace even at coincidence.
  function lines([a,b],probe){
    const X=x=>220+x*(probe?55:64),Y=y=>124-(y-(probe?4:0))*(probe?10:11);
    const m=probe?2:a,c=probe?4:b-a,k=3,d=probe?4:-2;
    let s='<g clip-path="url(#ncx-plot)">';
    for(let x=-4;x<=4;x++)s+=line(X(x),0,X(x),240,x===0?'#ebcfff88':'#ebcfff20');
    for(let y=-12;y<=16;y+=2)s+=line(0,Y(y),440,Y(y),y===0?'#ebcfff88':'#ebcfff20');
    const trace=(m,c,color,w,dash)=>line(X(-5),Y(-5*m+c),X(5),Y(5*m+c),color,w,dash);
    s+=trace(k,d,gold,5)+trace(m,c,violet,3.5,'12 6');
    if(probe){
      const x=X(a),y=Y(m*a+c),z=Y(k*a+d);
      s+=line(x,10,x,238,'#fff9',1.2,'3 4')+line(x,y,x,z,'white',2.2);
      s+=bead(x,z,'g',a===0?13:9)+bead(x,y,'v',a===0?7:9);
    }else{
      s+=bead(X(0),Y(d),'g',12)+bead(X(0),Y(c),'v',8);
    }
    s+='</g>';
    for(let x=-3;x<=3;x++)s+=label(X(x),255,pretty(x),probe&&x===a?gold:'#decdf4',17);
    s+=label(427,254,'x',pale,17);
    return s;
  }
  function rods([a]){
    const width=162*a/4;
    let s=label(41,27,'Four equal parts',violet,18,'start');
    for(let i=0;i<4;i++){
      const y=45+34*i;
      s+=`<rect x="41" y="${y}" width="324" height="23" rx="6" fill="#21113d" stroke="#c69fff55"/>
        <rect x="41" y="${y}" width="${width}" height="23" rx="6" fill="url(#ncx-rod)"/>`;
    }
    s+=line(284,34,284,218,gold,2.5,'4 4')+bead(284,203,'g',7);
    for(let i=0;i<=4;i++){
      s+=line(41+81*i,186,41+81*i,198,pale);
      s+=label(41+81*i,232,i/2,i===3?gold:pale,18);
    }
    return s+label(284,26,'Target',gold,17);
  }
  function axis(lo,hi,y,x){
    let s=line(x(lo),y,x(hi),y,'#fae6ff99',2);
    for(let i=lo;i<=hi;i++){
      s+=line(x(i),y-6,x(i),y+7,i===0?gold:pale,i===0?3:1);
      s+=label(x(i),y+32,pretty(i),i===0?gold:pale,16);
    }
    return s;
  }
  function reflect([b]){
    const X=x=>220+x*31;
    const y=125;
    let s=axis(-6,6,y,X)+line(X(0),34,X(0),b===0?61:121,'#fff8',1,'4 6');
    s+=line(X(-6),172,X(-6),199,gold,1.6,'4 3')+label(X(-6),223,'Target',gold,17);
    if(b!==0)s+=`<path d="M${X(b)},125 Q220,-58 ${X(-b)},125" stroke="#eed9ff" stroke-width="2" stroke-dasharray="5 6" fill="none"/>`;
    s+=bead(X(b),y,'v',b===0?15:11)+bead(X(-b),y,'g',b===0?7:11);
    if(b===0)return s+label(220,86,'b = −b',pale,18);
    return s+label(X(b),96,'b',violet,20)+label(X(-b),96,'−b',gold,20);
  }
  function distance([u,v]){
    const X=x=>220+26*(x-2);
    const span=(x,y,c)=>{
      const w=X(2),z=X(x);
      return line(z,133,z,y,c,1,'4 4')+line(w,y,z,y,c,3)+line(w,y-8,w,y+8,c,2)+line(z,y-8,z,y+8,c,2)+
        label((w+z)/2,y-13,pretty(Math.round(Math.abs(2-x))),c,19);
    };
    let s=axis(-5,9,133,X)+span(u,91,violet)+span(v,50,gold);
    s+=bead(X(u),133,'v',12)+bead(X(v),133,'g',12)+bead(X(2),133,'g',6);
    return s+line(X(2),176,X(2),197,'#fff9')+label(220,222,'Center',pale,16);
  }
  function share([n]){
    // Each row holds one fifth. The first two rows are eaten; the remaining
    // three are the actual shares. Only integral chocolates can be moved.
    let s='';
    for(let row=0;row<5;row++){
      const y=30+row*46+(row>1?13:0),eaten=row<2;
      s+=label(103,y+5,eaten?'Eaten':'Friend '+(row-1),eaten?gold:violet,17,'end');
      for(let col=0;col<9;col++){
        const x=135+col*34;
        s+=`<circle cx="${x}" cy="${y}" r="10" stroke="#ead5ff44" fill="#12082359"/>`;
        if(col<n/5)s+=bead(x,y,eaten?'g':'v',11);
      }
      if(eaten)s+=line(117,y,133+34*(n/5-1)+16,y,'#190c2fc9',2.5);
    }
    return s+line(42,105,419,105,'#fff4',1,'3 5');
  }

  // [control label, minimum, maximum, increment, initial value]. A trial
  // must satisfy the exact condition first, then pass a conceptual follow-up.
  const tex=String.raw;
  const labs=[
    {
      skill:6, name:'Break the claim',formula:tex`2x+4=3x+4`,controls:[['x',-3,3,1,0]],
      prompt:'“Both sides agree at zero, so every input works.” Find one input that disproves this claim.',
      draw:v=>lines(v,true),read:([x])=>['Left  '+pretty(2*x+4),'Right  '+pretty(3*x+4)],
      hint:([x])=>2*x+4===3*x+4?'Zero supports the claim. Try a different input and compare the two heights.':'',
      ask:'Why is a single counterexample enough?',
      choices:[
        ['One failed input rules out “every input.”'],
        ['It proves that no input works.','The two lines meet at zero. Does that input still work?'],
        ['It proves that the lines are parallel.','Check the crossing. Parallel lines would never meet.']
      ],
      why:([x])=>tex`At \(x=${x}\), the two sides are \(${2*x+4}\) and \(${3*x+4}\). One failure disproves “every.” Zero still works.`
    },
    {
      skill:19,name:'Make the lines coincide',formula:tex`m(x-1)+b=3x-2`,
      controls:[['m',1,4,1,2],['b',-3,3,1,0]],
      prompt:'Adjust the two numbers until the equation is true for every real number.',
      draw:v=>lines(v,false),read:([m,b])=>['Dashed  '+(m===1?'':m)+'x'+(b===m?'':(b<m?' − ':' + ')+Math.abs(b-m)),'Solid  3x − 2'],
      hint:([m,b])=>m!==3?'Compare the tilt first. Which control changes how fast the dashed line rises?':
        b-m!==-2?'The lines rise together. Set x to zero and compare where each line crosses the vertical axis.':'',
      ask:'Why do these settings work for every input?',
      choices:[
        ['Both expressions have a constant.','Two constants may have different values. What else must agree?'],
        ['Both expressions agree at zero.','A crossing at zero alone could be the only crossing. Compare how fast each line rises.'],
        ['The starting values and rates of change match.']
      ],
      why:()=>tex`With \(m=3\) and \(b=1\), the left side becomes \(3x-3+1=3x-2\). Every input works.`
    },
    {
      skill:21,name:'Keep the lines apart',formula:tex`\frac{ax+8}{4}=\frac32 x+1`,
      controls:[['a',1,8,1,4]],
      prompt:tex`Give the equation no solution. Each bar shows one fourth of \(a\). The gold line marks the coefficient on the right.`,
      draw:rods,read:([a])=>['One bar  '+a/4,'Target  1.5'],
      hint:([a])=>a/4!==1.5?'Different rates create one crossing. How much do four equal bars need in total if each is 1.5?':'',
      ask:'Keep your setting. If the 8 in the numerator changed to 4, how many solutions would there be?',
      choices:[
        ['None','The constants used to differ. Compare 4 divided by 4 with the constant on the right.'],
        ['Infinitely many'],
        ['One','Changing a constant leaves the rates unchanged. Can parallel lines cross exactly once?']
      ],
      why:()=>tex`With \(a=6\), both rates are \(\frac32\). The constants originally differ. Changing 8 to 4 makes both constants 1, so every input works.`
    },
    {
      skill:23,name:'Reverse the sign',formula:tex`4x-b=2(2x-3)`,
      controls:[['b',-6,6,1,-6]],
      prompt:'Move the purple point until every input works. The gold point shows the constant on the left.',
      draw:reflect,read:([b])=>['b = '+pretty(b),'−b = '+pretty(-b)],
      hint:([b])=>b===-6?'You moved b to the target. Which point represents the constant after subtraction?':
        b!==6?'Expand the right side. Its constant must equal the opposite of b.':'',
      ask:tex`Keep your setting but change the left side to \(5x-b\). Which inputs now work?`,
      choices:[
        ['Every real number','The constants still match. Try x = 1 to check whether the coefficients agree.'],
        ['No real number','Set x to zero. What remains when the constants match?'],
        ['Only zero']
      ],
      why:()=>tex`The original constant is \(-b=-6\), so \(b=6\). After the change, \(5x-6=4x-6\) reduces to \(x=0\).`
    },
    {
      skill:25,name:'Locate both solutions',formula:tex`\lvert x-2\rvert=5`,
      controls:[['Left',-5,1,1,0],['Right',3,9,1,4]],
      prompt:'Place one point on each side of 2. Both must satisfy the equation. Watch the distance above each point.',
      draw:distance,read:([u,v])=>['Left  '+pretty(u),'Right  '+pretty(v)],
      hint:([u,v])=>2-u!==5?'The left point is '+(2-u)+' units from 2. Move it until that distance is 5.':
        v-2!==5?'The left point works. Measure the same distance to the right of 2.':'',
      ask:tex`Now add the condition \(x<0\). Which value remains?`,
      choices:[
        ['−5','Five is the distance from 2. Measure the distance from −5 back to 2.'],
        ['−3'],
        ['7','The point at 7 satisfies the equation. Is it also to the left of zero?']
      ],
      why:()=>tex`The solutions are \(2-5=-3\) and \(2+5=7\). Both have distance 5 from 2. Only \(-3\) satisfies \(x<0\).`
    },
    {
      skill:27,name:'Recover the total',formula:tex`40\%\ \text{eaten}\quad 3\ \text{friends}`,
      controls:[['Total',10,45,5,20]],
      prompt:'Three friends eat 40% of a box of chocolates and split the rest equally. Each takes home 6. How many were in the box?',
      draw:share,read:([n])=>['Each  '+n/5,'Eaten  '+2*n/5],
      hint:([n])=>n/5<6?'Each person gets fewer than 6. How many chocolates must remain for all three friends?':
        n/5>6?'Each person gets more than 6. Reduce the total while keeping the same five equal rows.':'',
      ask:tex`If the original number is \(n\), which expression represents one person’s share?`,
      choices:[
        [tex`\(\dfrac{0.60n}{3}\)`],
        [tex`\(\dfrac{0.40n}{3}\)`,'The gold rows were eaten. What fraction is left to divide?'],
        [tex`\(0.60n\)`,'This gives all three purple rows. How many rows go to one person?']
      ],
      why:()=>tex`Three friends keep \(3\cdot6=18\) chocolates. That is 60% of the box, so the original total is \(18\div0.60=30\).`
    }
  ];

  const dialog=tag('dialog','ncx-dialog');
  const scratch=new Map();
  let stop=()=>{};
  dialog.setAttribute('aria-labelledby','ncx-title');
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{if(!dialog.open){stop();clear(dialog);}});
  root.append(dialog);
  new MutationObserver(()=>{
    if(live()){
      if(dialog.open)dialog.close();
      scratch.clear();
    }
  }).observe(root,{attributes:true,attributeFilter:['class']});

  function open(index,trigger){
    if(live()||dialog.open)return;
    stop();clear(dialog);
    const spec=labs[index];
    const state=scratch.get(index)||{v:spec.controls.map(c=>c[4]),step:0};
    scratch.set(index,state);
    const card=tag('div','ncx-card');
    const left=tag('section','ncx-display');
    const head=tag('div','ncx-label','Challenge '+two(index+1)+'  /  06');
    const equation=tag('div','ncx-equation','\\(\\displaystyle '+spec.formula+'\\)');
    const art=tag('div','ncx-art');
    art.setAttribute('aria-hidden','true');
    art.innerHTML=`<svg width="440" height="265" viewBox="0 0 440 265" focusable="false">${defs()}<g></g></svg>`;
    const stage=art.querySelector('svg>g');
    const legend=tag('div','ncx-read');
    legend.setAttribute('role','status');
    left.append(head,equation,art,legend);
    const right=tag('div','ncx-work');
    const exit=button('ncx-exit','×',()=>dialog.close());
    exit.setAttribute('aria-label','Close challenge');
    const title=tag('h2','ncx-title',spec.name);
    title.id='ncx-title';
    const phase=tag('div','ncx-phase');
    const step=tag('div','ncx-step');
    step.tabIndex=-1;
    right.append(phase,title,step);
    const dismiss=tag('div','ncx-dismiss');
    dismiss.append(exit);
    card.append(left,right);dialog.append(dismiss,card);
    let frame,from=state.v.slice();
    stop=()=>cancelAnimationFrame(frame);
    function render(){
      stop();
      const [u,v]=spec.read(state.v);
      legend.replaceChildren(...[u,v].map(text=>{
        const row=tag('span','');
        const value=tag('span','ncx-expression');
        for(const token of text.split(/([xb])/))value.append(/^[xb]$/.test(token)?tag('i','',token):token);
        row.append(value);
        return row;
      }));
      const start=from.slice();
      const instant=still()||index===5||start.every((v,i)=>v===state.v[i]);
      const t=performance.now();
      function tick(time){
        if(!dialog.open||!art.isConnected)return;
        const p=instant?1:Math.min(1,Math.max(0,(time-t)/250));
        from=start.map((v,i)=>v+(state.v[i]-v)*(1-(1-p)**3));
        // Discrete labels always describe the chosen point, never the tween.
        stage.innerHTML=spec.draw(p===1?state.v:from);
        if(p<1)frame=requestAnimationFrame(tick);
      }
      tick(t);
      if(index===5&&!still()){
        stage.animate([{opacity:.55},{opacity:1}],{duration:175});
      }
    }
    function show(focus=true){
      clear(step);
      const n=state.step;
      phase.textContent=['Build','Explain','Takeaway'][n]+'   ·   Ungraded';
      const prompt=tag('p','ncx-prompt',n===0?spec.prompt:n===1?spec.ask:spec.why(state.v));
      const note=tag('div','ncx-note');
      note.setAttribute('role','status');
      const say=message=>{
        note.textContent=message;
        if(message)note.scrollIntoView({block:'nearest'});
      };
      const advance=()=>{
        state.step++;show();
        if(state.step===2){
          trigger.dataset.complete='yes';
          if(!still())window.NPMotion?.pop(title);
        }
      };
      step.append(prompt);
      const actions=tag('div','ncx-actions');
      const change=button('ncx-link','Adjust model',()=>{state.step=0;show();});
      if(n===0){
        const knobs=tag('div','ncx-knobs');
        spec.controls.forEach(([label,lo,hi,increment],i)=>{
          const row=tag('div','ncx-control');
          const value=tag('span','ncx-value');
          const range=tag('input','ncx-range');
          range.type='range';range.min=lo;range.max=hi;range.step=increment;range.value=state.v[i];
          range.setAttribute('aria-label',label);
          const less=button('ncx-adjust','−',()=>{range.stepDown();update();});
          const more=button('ncx-adjust','+',()=>{range.stepUp();update();});
          less.setAttribute('aria-label','Decrease '+label);
          more.setAttribute('aria-label','Increase '+label);
          const update=()=>{
            state.v[i]=range.valueAsNumber;
            less.disabled=state.v[i]===lo;
            more.disabled=state.v[i]===hi;
            range.style.setProperty('--at',((state.v[i]-lo)*100/(hi-lo))+'%');
            value.textContent=label+' = '+pretty(state.v[i]);
            say('');render();
          };
          range.oninput=update;
          row.append(value,less,range,more);knobs.append(row);
          update();
        });
        const check=button('ncx-primary','Check my model  →',()=>{
          const clue=spec.hint(state.v);
          if(clue)say(clue);else advance();
        });
        step.append(knobs,note);actions.append(check);
      }else if(n===1){
        const choices=tag('div','ncx-choices');
        spec.choices.forEach(([text,clue])=>{
          const pick=button('ncx-option',text,()=>{
            if(!clue){advance();return;}
            for(const btn of choices.children)btn.setAttribute('aria-pressed',String(btn===pick));
            say(clue);
          });
          choices.append(pick);
        });
        step.append(choices,note);actions.append(change);
      }else{
        const plan=window.NPPath?.task(spec.skill);
        const action=plan?.label==='Resume'?'Resume practice':plan?.waiting?'Try a warm-up':'Try a new problem';
        const practice=button('ncx-primary',action+'  →',()=>{
          dialog.close();
          if(live())return;
          if(window.NPPath)window.NPPath.run(window.NPPath.task(spec.skill));
          else window.NPAtlas.practice(spec.skill);
        });
        const back=button('ncx-link','Return to lesson',()=>dialog.close());
        step.append(tag('p','ncx-caption','Practice tracks this skill separately from your classroom score.'));
        actions.append(practice,back);
      }
      step.append(actions);
      math(step);
      if(focus){
        if(!still())window.NPMotion?.pop(step);
        step.focus({preventScroll:true});
        requestAnimationFrame(()=>{if(dialog.open)step.scrollIntoView({block:'nearest'});});
      }
    }
    dialog.showModal();
    show(false);render();math(equation);dialog.scrollTop=0;
    exit.focus({preventScroll:true});
  }

  function enter(n,body){
    if(dialog.open)dialog.close();
    if(n<18||n>28)return;
    const phase=body.querySelector('.folio-kicker .npc-phase');
    if(!phase)return;
    const i=Math.ceil((n-18)/2);
    const t=button('ncx-start s11-personal','',()=>open(i,t));
    t.setAttribute('aria-haspopup','dialog');
    t.title='Challenge '+two(i+1)+' · '+labs[i].name+' (ungraded)';
    t.setAttribute('aria-label',t.title);
    t.append(tag('span','ncx-long','Challenge '),tag('span','ncx-short','Lab '),two(i+1));
    if(scratch.get(i)?.step===2)t.dataset.complete='yes';
    phase.after(t);
  }
  window.NPChallenge={enter};
})();
