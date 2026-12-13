/* Different reading rhythms for a worked proof, a decision and a word
 * problem. Keep the original lesson widgets, scoring and slide numbers. */
(()=>{
  'use strict';
  const el=(tag,c,text)=>{
    const x=document.createElement(tag);x.className=c;
    if(text)x.textContent=text;
    return x;
  };
  const get=(p,s)=>p.querySelector(s);
  const animate=node=>{
    if(!window.NPTurn?.reduced())window.NPMotion?.pop(node,.75);
  };
  const palette=()=>`<defs>
    <linearGradient id="npe-a" x1="0" x2="0.8" y1="0" y2="1"><stop stop-color="#f7e4ff"/><stop offset=".33" stop-color="#bf90ff"/><stop offset=".71" stop-color="#6935d0"/><stop offset="1" stop-color="#d6bcff"/></linearGradient>
    <linearGradient id="npe-b" x1="0" x2="0.88" y1="0" y2=".75"><stop stop-color="#d69655"/><stop offset=".24" stop-color="#fff1b9"/><stop offset=".45" stop-color="#ffe19a"/><stop offset=".8" stop-color="#ffb565"/><stop offset="1" stop-color="#fffac5"/></linearGradient>
    <radialGradient id="npe-v"><stop stop-color="#be8aff" stop-opacity=".7"/><stop offset="1" stop-color="#a775ff" stop-opacity="0"/></radialGradient>
   </defs>`;
  // A fan of continuous curves frames the equation, leaving its center clear.
  function engraving(target){
    const layer=el('div','npe-etch');
    layer.setAttribute('aria-hidden','true');
    const pen=Array.from({length:29},(_,i)=>{
      const y=50-2.3*i;
      return `<path d="M-5 ${277-4*i}C105 ${135+i*4.8} 162 ${y} 337 ${6*i-135}"
        stroke="${i===8?'#ffd48e':i%5?'#c39af8':'#f5dafe'}" stroke-width="${i===8?1.8:.84}" opacity="${i===8?.86:.23+i*.013}"/>`;
    }).join('');
    layer.innerHTML=`<svg width="100%" height="100%" viewBox="0 0 1000 260" preserveAspectRatio="none">
      <g fill="none">${pen}<g transform="translate(1000 260) rotate(180)">${pen}</g></g></svg>`;
    target.prepend(layer);
  }
  function inlineTitle(head){
    const br=get(head,'br');
    if(br)br.replaceWith(document.createTextNode(' '));
    head.classList.add('npe-head');
  }
  function spotlight(layout,n){
    const text=get(layout,'.folio-text'),head=get(text,'.folio-head');
    const math=get(text,'.s11-math');
    if(!math)return;
    inlineTitle(head);
    const line=el('div','npe-axis');
    const stage=el('div','npe-front');
    line.append(math);
    stage.append(head,line);
    layout.prepend(stage);
    layout.classList.add('npe-spot');
    engraving(line);
    if(n===25){
      const dial=el('div','npe-dial');
      dial.setAttribute('aria-hidden','true');
      for(let i=0;i<25;i++){
        const mark=el('i','');if(i===12)mark.append(el('span','','5'));dial.append(mark);
      }
      line.append(dial);
    }
  }
  function claim(layout){
    const panel=get(layout,'.folio-text'),head=get(layout,'.folio-head'),proof=get(panel,'details'),
      model=get(layout,'.folio-visual'),equation=get(panel,'.s11-math'),quote=get(panel,'.s11-lead');
    if(!proof||!quote)return;
    inlineTitle(head);
    layout.classList.add('npe-claim');
    const stage=el('div','npe-challenge');
    const response=el('div','npe-verdict');
    response.setAttribute('role','status');
    const choices=el('div','npe-ballot');
    const caption=el('span','npe-caption','A student says');
    const trial=el('div','npe-trial');
    trial.hidden=true;
    trial.setAttribute('role','group');
    trial.setAttribute('aria-label','Test values of x');
    const test=el('div','npe-switch');
    const values=el('output','npe-compare');
    const label=el('span','', 'Try');
    test.append(label);
    const display=n=>String(n).replace('-','−');
    function check(x){
      for(const b of test.querySelectorAll('button'))b.setAttribute('aria-pressed',String(+b.value===x));
      values.textContent=display(4*x+6)+' ≠ '+display(4*x+8);
      animate(values);
    }
    for(const x of [0,1,-2]){
      const b=el('button','');
      b.append(el('i','','x'),' = '+display(x));
      b.type='button';b.value=x;b.setAttribute('aria-label','Test x = '+display(x));
      b.onclick=()=>check(x);
      test.append(b);
    }
    trial.append(test,values);
    ['I agree','I disagree'].forEach((label,i)=>{
      const b=el('button','',label);
      b.type='button';b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        for(const opt of choices.children)opt.setAttribute('aria-pressed',String(opt===b));
        response.textContent=i?'Try another input. Why does the right side stay 2 higher?':'At zero the two sides differ. Try another input. Can the gap close?';
        trial.hidden=false;check(0);
        choices.dataset.vote=String(i);
        animate(response);
      };
      choices.append(b);
    });
    const work=el('div','npe-proof');
    work.append(model,proof);
    stage.append(caption,quote,equation,choices,response,trial);
    engraving(stage);
    layout.replaceChildren(head,stage,work);
    proof.addEventListener('toggle',()=>{
      if(proof.open)animate(model);
    });
  }
  function timeline(parent,worked){
    const fig=el('div','npe-time');
    fig.setAttribute('role','img');
    fig.setAttribute('aria-label','From the full bin at 0 hours, through hour 5, to the target of 12,840 bushels.');
    const x=worked?230.5:258;
    fig.innerHTML=`<svg viewBox="0 0 540 154" aria-hidden="true" role="presentation">${palette()}
      <path d="M53 80H479" stroke="#dcc9f5" stroke-opacity=".45" stroke-width="2" stroke-dasharray="3,5"/>
      <g class="npe-interval"><path d="M53 80H${x}" stroke="url(#npe-b)" stroke-width="5"/>
      <path d="M${x} 80H479" stroke="url(#npe-a)" stroke-width="5"/></g>
      ${[53,x,479].map((u,i)=>`<g transform="translate(${u} 80)">
        <circle r="22" fill="url(#npe-v)"/><circle r="10" fill="#25114d" stroke="${i===1?'#ffd384':'#c795ff'}" stroke-width="2"/>
        <circle r="5" fill="${i===1?'url(#npe-b)':'url(#npe-a)'}"/>
        <text text-anchor="middle" y="-30" fill="#fff8ff" font-size="22" font-weight="600">${['24,000','19,350','12,840'][i]}</text>
        <text text-anchor="middle" y="43" fill="${i===1?'#ffdf9d':'#e3d6ff'}" font-size="20">${['0 h','5 h','t h'][i]}</text></g>`).join('')}
      </svg>`;
    parent.append(fig);
    return fig;
  }
  function proofPage(layout,n){
    layout.classList.add('npe-work');
    const a=get(layout,'.folio-text'),b=get(layout,'.folio-visual'),head=get(a,'.folio-head'),
      blurb=get(a,'.folio-copy'),select=get(a,'.folio-step-select'),steps=get(b,'.folio-steps');
    inlineTitle(head);
    const headRow=el('div','npe-work-title');
    headRow.append(head,blurb);
    const stage=el('div','npe-example');
    const sample=el('div','npe-idea');
    const form=el('div','npe-drawing');
    const prompt=el('span','npe-insight');
    const keys=el('div','npe-switch');
    sample.append(form,prompt,keys);
    stage.append(sample,b);
    layout.replaceChildren(headRow,select,stage);
    const view=get(b,'.folio-panel');
    const heading=get(b,'.folio-current');
    const statuses={
      10:['Which terms get multiplied by 2?','For no solution, how must these coefficients compare?','Can the constants match under the given condition?'],
      12:['Change b from 1 to 2. What changes?','If b = 5, what is the constant on the right?','Does b = 1 also disprove statement II?'],
      15:['How many bushels leave in two hours?','If the clock starts at hour 5, how much corn is in the bin?','Starting at hour 3, how many more hours are needed?']
    };
    prompt.setAttribute('role','status');
    const cue=el('div','npe-caption');
    sample.prepend(cue);
    const latex=String.raw;
    const artwork={
      10:[latex`\(2(kx-n)\)`,latex`\(2k\quad\text{and}\quad-\dfrac{28}{15}\)`,latex`\(-2n\quad\text{and}\quad-\dfrac{36}{19}\)`],
      12:[latex`\(9(x+b)\)`,latex`\(9(x+5)\)`,latex`\(9x+5=9(x+1)\)`]
    };
    const render=()=>{
      const all=steps.classList.contains('is-all');
      const k=Math.max(0,[...steps.children].findIndex(t=>!t.hidden));
      layout.classList.toggle('npe-expanded',all);
      if(all)return;
      window.MathJax?.typesetClear?.([form,keys,cue]);
      cue.textContent=n===12?'Test the case \\(a=9\\)':['Look closer','Compare','Check'][k];
      prompt.textContent=statuses[n][k];
      keys.replaceChildren();form.replaceChildren();delete keys.dataset.good;
      function offer(labels,correct,messages){
        labels.forEach((label,j)=>{
          const btn=el('button','',label);
          btn.type='button';btn.setAttribute('aria-pressed','false');
          btn.onclick=()=>{
            for(const opt of keys.children)opt.setAttribute('aria-pressed',String(opt===btn));
            keys.dataset.good=String(j===correct);
            prompt.textContent=messages[j];animate(prompt);
          };
          keys.append(btn);
        });
      }
      if(n===15){
        const fig=timeline(form,true),last=get(fig,'g:last-child text:last-child');
        if(k===2)last.textContent='12 h';
        if(!k)offer(['1,860','930'],0,['Right. Two hours at 930 bushels per hour gives 1,860.','930 is for one hour. Count that amount twice.']);
        if(k===1)offer(['24,000','19,350'],1,['That is the amount at hour 0. Follow the line to hour 5.','Yes. Start the new model with 19,350 bushels.']);
        if(k===2)offer(['7 hours','9 hours'],1,['Seven hours remain at hour 5. This clock starts earlier.','Exactly. Subtract the first three hours from twelve.']);
      }else{
        form.textContent=artwork[n][k];
        if(!k){
          form.classList.add('npe-factors');
          const arcs=el('div','npe-hops');
          arcs.innerHTML=`<svg viewBox="0 0 200 56" aria-hidden="true"><path d="M29 54 C26 18 68 13 78 48 M29 54 C31 -11 151 -11 166 46" fill="none" stroke="#ffd890" stroke-width="2"/><path d="M71 45L79 51L81 41M159 42L167 50L169 39" stroke="#ffd890" stroke-width="2" fill="none"/></svg>`;
          form.prepend(arcs);
          if(n===12)offer(['Slope','Constant'],1,['The coefficient of x stays 9. Which term involves b?','Right. The constant changes from 9 to 18.']);
          else offer(['First term','Both terms'],1,['Look at the parentheses. Is the second term inside too?','Yes. The outside factor multiplies both terms.']);
        }else{
          form.classList.remove('npe-factors');
          if(n===10&&k===1)offer(['Match','Differ'],0,['Yes. Matching coefficients removes the variable.','Different coefficients would give exactly one solution.']);
          if(n===10&&k===2)offer(['Yes','No'],1,['Check the direction of the inequality after multiplying by −2.','Right. The constants are on opposite sides of −2.']);
          if(n===12&&k===1)offer(['5','45'],1,['That is the value inside the parentheses. Multiply it by 9.','Yes. The constants are 5 and 45, so the two lines are parallel.']);
          if(n===12&&k===2)offer(['Yes','No'],0,['Right. Canceling leaves 5 = 9, yet b is not 5.','Test b = 1. Does 5 equal 9 after you cancel the x terms?']);
        }
        if(sample.isConnected)window.MathJax?.typesetPromise?.([form,keys,cue]).catch(()=>{});
      }
      if(layout.isConnected)animate(form);
    };
    render();
    // Observe only the local step header. The listener is released with the slide.
    new MutationObserver(render).observe(heading,{childList:true});
    if(view) view.setAttribute('aria-label','Worked solution');
  }
  function claims(layout){
    const list=get(layout,'.s11-statements');
    if(!list)return;
    const lead=el('div','npe-pencil','Mark the statements you think must hold.');
    list.before(lead);
    list.querySelectorAll('li').forEach((li,i)=>{
      const b=el('button','npe-mark');
      b.type='button';b.setAttribute('aria-pressed','false');
      const num=el('span','npe-roman',['I','II','III'][i]);
      b.append(num,...li.childNodes);li.append(b);
      b.onclick=()=>{
        b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));
        const picked=[...list.querySelectorAll('[aria-pressed="true"] .npe-roman')].map(node=>node.textContent);
        lead.textContent=picked.length?'Your prediction: '+picked.join(' and ')+'. Compare with the choices.':'Mark the statements you think must hold.';
        animate(num);
      };
    });
  }
  function readPrice(layout){
    const table=get(layout,'table.s11-property');
    if(!table)return;
    const field=el('section','npe-price');
    const status=el('div','npe-read','Which number gives the price paid?');
    status.setAttribute('role','status');
    const data=[...table.querySelectorAll('tbody tr')];
    for(const row of data){
      const name=row.cells[0].textContent;
      for(let col=1;col<3;col++){
        const cell=row.cells[col],value=cell.textContent;
        const b=el('button','npe-number',value);
        b.setAttribute('aria-label',name+', '+table.rows[0].cells[col].textContent+' '+value);
        b.type='button';
        b.setAttribute('aria-pressed','false');
        b.onclick=()=>{
          table.querySelectorAll('.npe-number').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
          const right=name==='Glenview Street'&&col===1;
          status.textContent=name!=='Glenview Street'?'Find the row for Glenview Street.':col===2?'That is the monthly rent. Look for the purchase price.':'Yes. $140,000 is the amount after both discounts.';
          field.dataset.hit=String(right);animate(status);
        };
        cell.replaceChildren(b);
      }
    }
    field.append(status);
    table.parentElement.before(field);
  }

  // The check uses new numbers. Its hints and worked line belong only to
  // this view and never submit a response or change the learning record.
  function recallItem(n,again){
    const t=String.raw;
    // Each pair contains a choice and a diagnostic prompt. The answer has
    // no prompt. Keep the proof out of the DOM until the learner gets there.
    if(n===10){
      const [a,b]=again?[4,2]:[2,3],p=a*b;
      return ['Inequality',t`If \(n>${a}\), where must \(-${b}n\) lie?`,[
        ['Above −'+p,'Start just above '+a+'. Multiplying by a negative reverses the order.'],
        ['At −'+p,'Equality would require n = '+a+'. Does the strict inequality allow that?'],
        ['Below −'+p]
      ],t`Multiply by \(-${b}\) and reverse the sign. Now \(-${b}n < -${p}\).`];
    }
    if(n===12){
      const [a,b,c,d]=again?[4,3,1,2]:[5,2,3,1];
      return ['Counterexample',t`A student claims that if \(${a}x+${a*b}=${a}(x+b)\) has no solution, then \(b=${c}\). Which value of \(b\) disproves the claim?`,[
        [String(d)],
        [String(b),'Both constants would equal '+a*b+'. We need a contradiction.'],
        [String(c),'That agrees with the claim. Find a different value that still makes the equation impossible.']
      ],t`With \(b=${d}\), cancel \(${a}x\) to get \(${a*b}=${a*d}\), which is false. We have no solution even though \(b\ne ${c}\).`];
    }
    if(n===15){
      const [h,amount,rate,goal]=again?[3,48,6,12]:[4,60,5,20];
      const extra=(amount-goal)/rate;
      return ['Elapsed time',t`At hour ${h}, a tank holds ${amount} L. It drains ${rate} L per hour. At which hour will ${goal} L remain?`,[
        [String(extra),'That is how many more hours it takes. Where did the clock start?'],
        [String(h+extra)],
        [String(h+amount/rate),'That is when the tank is empty. Stop when '+goal+' L remain.']
      ],t`It takes \((${amount}-${goal})\div ${rate}=${extra}\) more hours. The clock reads \(${h}+${extra}=${h+extra}\).`];
    }
    if(n===20){
      const [m,b,d]=again?[3,8,2]:[2,5,3],q=b+2*m;
      return ['Identity',t`For which \(s\) is \(${m}x+${b}-\frac{s}{${d}}=${m}(x-2)\) true for every \(x\)?`,[
        [String(q),t`You found \(\frac{s}{${d}}\). What operation isolates \(s\)?`],
        [String((b-2*m)*d),'Check the sign. Multiplying −2 by '+m+' gives −'+2*m+'.'],
        [String(q*d)]
      ],t`The slopes already match. Matching constants gives \(${b}-\frac{s}{${d}}=-${2*m}\), so \(s=${d}(${q})=${d*q}\).`];
    }
    if(n===22){
      const [d,c,p,q]=again?[3,9,2,7]:[4,8,3,5];
      return ['Coefficient',t`Which \(b\) gives no solution to \(\frac{1}{${d}}(bx+${c})=\frac{${p}}{${q}}x+1\)?`,[
        [t`\(\dfrac{${p*d}}{${q}}\)`],
        [t`\(\dfrac{${p}}{${q}}\)`,t`The outside factor acts on \(b\) too. The left slope is \(\frac{b}{${d}}\).`],
        [t`\(\dfrac{${p}}{${q*d}}\)`,'Dividing again shrinks the coefficient. How do you undo division by '+d+'?']
      ],t`Match slopes using \(\frac{b}{${d}}=\frac{${p}}{${q}}\). Then \(b=\frac{${p*d}}{${q}}\). The constants differ because \(${c/d}\ne 1\).`];
    }
    if(n===24){
      const [m,k]=again?[3,-4]:[2,5],v=m*k;
      const signed=x=>String(x).replace('-','−');
      return ['Signs',t`Make \(${2*m}x-b=${m}(2x${k>0?'+':''}${k})\) true for every \(x\). What is \(b\)?`,[
        [signed(v),t`The left constant is \(-b\). Which number has the opposite sign?`],
        [signed(-v)],
        [signed(-k),'Multiply the constant inside the parentheses by '+m+' first.']
      ],t`The right side expands to \(${2*m}x${v>0?'+':''}${v}\). Matching constants gives \(-b=${v}\), so \(b=${-v}\).`];
    }
    if(n===26){
      const [a,d]=again?[4,6]:[3,7];
      return ['Distance',t`Which negative value of \(x\) satisfies \(\lvert x-${a}\rvert=${d}\)?`,[
        [String(a+d),'That is the point on the right. Which direction gives a negative value?'],
        ['−'+d,'The center is '+a+'. Move '+d+' units left from '+a+'.'],
        ['−'+(d-a)]
      ],t`The two positions are \(${a}\pm ${d}\). Only \(${a}-${d}=${a-d}\) is negative.`];
    }
    const [total,used]=again?[30,20]:[24,25],left=total-6;
    return ['Equal shares',t`A class uses ${used}% of ${total} sheets. Three teams split the rest equally. How many sheets does each team get?`,[
      [String(left),'That is what all three teams share. What is one team’s share?'],
      [String(left/3)],
      ['2','You split the sheets already used. Find the unused portion first.']
    ],t`The class uses 6 sheets. Split the rest to get \((${total}-6)\div 3=${left/3}\) sheets per team.`];
  }
  function recall(layout,n){
    const root=layout.closest('[data-lesson-slug="1-1-linear-equations"]');
    const controls=get(layout,'.folio-controls');
    if(!root||!controls||root.classList.contains('is-classroom-live'))return;
    const box=el('details','npe-recall s11-personal');
    const summary=el('summary','');
    const subject=recallItem(n,false)[0];
    const name=el('span','npe-subject',subject);
    const mark=el('span','npe-target');
    mark.setAttribute('aria-hidden','true');
    summary.append(mark,el('span','','Check yourself'),name);
    const fold=el('div','npe-review');
    const stem=el('div','npe-question');
    stem.tabIndex=-1;
    const choices=el('div','npe-choices');
    choices.setAttribute('role','group');choices.setAttribute('aria-label','Ungraded practice');
    const status=el('div','npe-reason');
    status.setAttribute('role','status');
    const retry=el('button','npe-again','Try new numbers');
    retry.type='button';retry.hidden=true;
    fold.append(stem,choices,status,retry);
    box.append(summary,fold);
    controls.after(box);
    let round=0;
    const valid=()=>box.isConnected&&box.open&&!root.classList.contains('is-classroom-live');
    const typeset=async target=>{
      if(!valid())return;
      await window.MathJax?.typesetPromise?.([target]).catch(()=>{});
      if(valid())box.scrollIntoView({block:'nearest',behavior:'instant'});
    };
    function draw(){
      const [,ask,options,proof]=recallItem(n,round%2);
      let helped=false;
      window.MathJax?.typesetClear?.([fold]);
      choices.replaceChildren();status.replaceChildren();retry.hidden=true;
      retry.textContent=round%2?'Revisit the first question':'Try new numbers';
      delete choices.dataset.outcome;
      stem.textContent=ask;
      if(round%2)options.push(options.shift());
      for(const [label,hint] of options){
        const button=el('button','',label);
        button.type='button';button.setAttribute('aria-pressed','false');
        button.onclick=()=>{
          if(!valid()||!retry.hidden)return;
          for(const b of choices.children){
            b.setAttribute('aria-pressed',String(button===b));
            if(!hint)b.setAttribute('aria-disabled','true');
          }
          window.MathJax?.typesetClear?.([status]);
          status.dataset.outcome=choices.dataset.outcome=hint?'miss':'pass';
          status.replaceChildren(el('strong','',hint?'Try again. ':helped?'You fixed it. ':'Correct. '),hint||proof);
          if(hint)helped=true;else retry.hidden=false;
          typeset(status);animate(status);
        };
        choices.append(button);
      }
      typeset(fold);
    }
    retry.onclick=()=>{if(valid()){round++;draw();stem.focus({preventScroll:true});}};
    box.ontoggle=()=>{
      name.textContent=box.open?'Ungraded':subject;
      if(!valid())return;
      // A replay can otherwise change the worked step and move the target
      // while the student is choosing. Hold the model on its current step.
      if(n===28)get(layout,'[data-playing] .npc-controls button[aria-pressed=true]')?.click();
      if(!choices.childElementCount)draw();
      else box.scrollIntoView({block:'nearest'});
    };
  }

  // Retain the equation or data from the preceding question while working.
  // These reminders are intentionally independent of any recorded answer.
  const raw=String.raw;
  const reminders={
    10:[raw`\(2(kx-n)=-\frac{28}{15}x-\frac{36}{19}\)`,raw`Find \(k\) for no solution when \(n>1\).`],
    12:[raw`\(9x+5=a(x+b)\)`,raw`No solution. Which must hold?`,raw`I · \(a=9\)　 II · \(b=5\)　 III · \(b\ne\frac59\)`],
    15:['24,000 bushels at the start, 19,350 after 5 hours.','At a constant rate, when will 12,840 remain?'],
    17:['Glenview sold for $140,000.','Find the price before 40% off, then 20% off the reduced price.'],
    20:[raw`\(\frac{12x+28}{4}-\frac{s}{13}=r(x-8)\)`,raw`Find \(s>0\) if every \(x\) works.`],
    22:[raw`\(\frac13(bx+c)=\frac{14}{27}x+\frac49\)`,raw`Find \(b\) for no solution when \(c>3\).`],
    24:[raw`\(ax-b=3(2x+1)\)`,raw`Which pair \((a,b)\) gives no solution?`],
    26:[raw`\(3\lvert5-x\rvert=42-4\lvert5-x\rvert\)`,raw`Find the positive value of \(x\).`]
  };
  function worked(layout,n){
    const prompt=get(layout,'.folio-copy'),panel=get(layout,'.folio-panel');
    const header=get(panel,'.folio-current'),group=get(panel,'.folio-steps');
    layout.classList.add('npw-worked');
    const parts=reminders[n];
    if(parts){
      window.MathJax?.typesetClear?.([prompt]);
      prompt.classList.add('npw-given');
      prompt.replaceChildren(...parts.map((text,i)=>el('span',['npw-source','npw-task','npw-claims'][i],text)));
      if(n===15||n===17)prompt.classList.add('npw-story');
    }
    if(n===28){
      prompt.classList.add('npw-given','npw-story');
      const amounts=el('span','npw-source','Joey has \\(x\\) lb. Matt has \\(x-4\\) lb.');
      const question=el('span','npw-task','Guests eat 60%. How much does each take home if they split the rest equally?');
      const setPrompt=()=>{if(!prompt.contains(amounts))prompt.replaceChildren(amounts,question);};
      setPrompt();
      layout.addEventListener('np-popcorn-change',setPrompt);
    }
    if(n===20){
      const short=el('details','npw-shortcut');
      const tip=el('summary','',raw`A shorter check with \(x=8\)`);
      const why=el('div','',raw`Every input works. At \(x=8\), the right side is zero, so \(31-\frac{s}{13}=0\). This gives \(s=403\) directly.`);
      short.append(tip,why);
      group.lastElementChild.append(short);
      short.ontoggle=()=>{if(short.open)short.scrollIntoView({block:'nearest'});};
    }
    const items=[...group.children];
    const tabs=[...layout.querySelectorAll('.folio-tab')];
    tabs.forEach((tab,j)=>{
      const label='Step '+(j+1)+'. '+get(tab,'.folio-tab-title').textContent;
      tab.title=label;tab.setAttribute('aria-label',label);
    });
    header.setAttribute('aria-live','polite');
    const paint=()=>{
      const all=group.classList.contains('is-all');
      const index=all?3:Math.max(1,items.findIndex(item=>!item.hidden)+1);
      layout.dataset.workStep=all?'all':String(index);
      if(n===26)get(layout,'.npd-view')?.dispatchEvent(new CustomEvent('np-distance-step',{detail:index}));
      // A single step is easier to read on a phone when its controls stay
      // together. Never move the page for a slider or an automatic replay.
      if(!all && innerWidth<=800 && document.activeElement?.matches('.folio-controls button[data-cm-next-step]')){
        const current=items[index-1];
        const stage=layout.closest('.np-cm-slide-stage');
        if(current&&stage&&current.getBoundingClientRect().top<stage.getBoundingClientRect().top)
          current.scrollIntoView({block:'nearest'});
      }
    };
    paint();
    new MutationObserver(paint).observe(header,{childList:true});
  }
  window.NPSpreads=(body,n)=>{
    const layout=get(body,'.folio-layout');if(!layout)return;
    if(n===18)claim(layout);
    if(n===9||n===25)spotlight(layout,n);
    if(n===14){
      get(layout,'.folio-kicker').textContent='Guided practice   /   Elapsed time';
      timeline(get(layout,'.folio-text'),false);
    }
    if(n===11)claims(layout);
    if(n===16)readPrice(layout);
    if([10,12,15].includes(n))proofPage(layout,n);
    if([10,12,15,20,22,24,26,28].includes(n))recall(layout,n);
    if([10,12,15,17,20,22,24,26,28].includes(n))worked(layout,n);
    if([21,25,27].includes(n)){
      const text=get(layout,'.folio-text'),first=get(layout,'.npf-first');
      if(!first)return;
      layout.classList.add('npe-split');
      const left=el('div','npa-paper npe-prep');
      left.append(first);text.append(left);
      if(n===27)window.NPPopcorn?.still?.(get(layout,'.folio-visual'));
    }
  };
})();
