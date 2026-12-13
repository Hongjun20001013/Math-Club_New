/* Reverse the operations used in 2x − 5. The existing equation checker
   independently evaluates what the student writes, including other paths. */
(() => {
  'use strict';
  const create=(tag,cls,text='')=>{
    const node=document.createElement(tag);
    node.className=cls;
    node.textContent=text;
    return node;
  };
  const arrow='<svg viewBox="0 0 80 32" width="80" height="32" preserveAspectRatio="none" aria-hidden="true"><path d="M0 16H76M64 7 76 16 64 25" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>';
  const tracks=[
    ['<i>x</i>','× 2','2<i>x</i>','− 5','9'],
    ['<i>x</i>','× 2','14','+ 5','9'],
    ['<i>x</i>','÷ 2','14','+ 5','9'],
    ['7','× 2','14','− 5','9']
  ];
  const description=[
    'Start with x. Multiply by 2 to get 2x. Subtract 5 to get 9.',
    'Starting at 9, add 5 to get 14. Twice x equals 14.',
    'Reading right to left, add 5 to 9 to get 14, then divide 14 by 2 to get x.',
    'Check left to right. Twice seven equals fourteen. Fourteen minus five equals nine.'
  ];
  const questions=[
    'Start at 9. What undoes subtracting 5?',
    'Now 2<i>x</i> = 14. What undoes multiplying by 2?',
    'You’ve reversed both steps. What is <i>x</i>?',
    'It checks out. 2(7) − 5 = 9.'
  ];
  const options=[
    [['÷ 2','Dividing both sides is valid, but it leaves a fraction. What directly cancels −5?'],['+ 5'],['− 5','9 − 5 = 4. That repeats the subtraction. Which move reverses it?']],
    [['× 2','That gives four copies of x. How can you split 14 into two equal groups?'],['− 2','2x means two copies of x. Subtracting 2 would undo addition.'],['÷ 2']]
  ];
  window.NPMachine=body=>{
    const layout=body.querySelector('.folio-layout');
    if(!layout||layout.classList.contains('nme-layout'))return;
    const get=s=>layout.querySelector(s);
    const head=get('.folio-text'),panel=get('.folio-panel'),math=get('.s11-math');
    const writer=get('.s11-write'),field=get('#s11-equation');
    if(!head||!panel||!math||!writer||!field)return;
    layout.classList.add('nme-layout');
    get('.folio-title').innerHTML='Work <em>backward.</em>';
    const lead=get('.s11-lead');
    if(lead)get('.folio-head').append(lead);
    const view=create('section','nme-instrument');
    view.setAttribute('aria-label','Equation machine');
    const track=create('div','nme-track');
    track.setAttribute('role','img');
    const steps=[],links=[];
    for(let i=0;i<5;i++){
      if(i>0){
        const link=create('span','nme-arrow');
        link.innerHTML=arrow;
        track.append(link);
        links.push(link);
      }
      const shell=create('span',i%2?'nme-station nme-dial':'nme-station nme-pearl');
      const face=create('span','nme-face');
      shell.append(face);
      track.append(shell);
      steps.push(shell);
    }
    const lower=create('div','nme-controls');
    const line=create('div','nme-question');
    line.setAttribute('role','status');
    const choices=create('div','nme-buttons');
    const moves=create('div','nme-moves');
    const reset=create('button','nme-reset');
    reset.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10A8.2 8.2 0 1 1 5.6 17M4 4v6h6"/></svg>';
    reset.type='button';
    reset.title='Reset the machine';
    reset.setAttribute('aria-label',reset.title);
    moves.append(choices,reset);
    lower.append(line,moves);
    view.append(track,lower);
    head.after(view);
    const tip=get('.cm-try-banner-copy span');
    if(tip)tip.textContent='Can you explain why each operation keeps the equation balanced?';
    function pulse(node,delay=0){
      if(window.NPTurn?.reduced()||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
      node.animate([
        {transform:'scale(1)'},{transform:'scale(1.13)',offset:.35},{transform:'scale(1)'}
      ],{duration:465,delay,easing:'cubic-bezier(.28,.69,.26,.99)'});
    }
    function draw(n,fromChoice=false){
      delete view.dataset.try;
      view.dataset.stage=String(n);
      track.setAttribute('aria-label',description[n]);
      for(let i=0;i<5;i++){
        steps[i].firstChild.innerHTML=tracks[n][i];
        steps[i].classList.toggle('nme-lit',n===3||i>=4-2*n);
        steps[i].classList.toggle('nme-target',i===3-2*n);
      }
      links.forEach((node,i)=>node.classList.toggle('nme-back',n!==3&&i>=4-2*n));
      if(n)for(let j=0;j<(n===3?5:3);j++)pulse(steps[n===3?j:6-2*n-j],j*135);
      line.innerHTML=questions[n];
      choices.replaceChildren();
      if(n<2){
        for(const [label,why] of options[n]){
          const pick=create('button','nme-pick',label);
          pick.type='button';
          pick.onclick=()=>{
            if(pick.getAttribute('aria-disabled')==='true')return;
            if(!why){draw(n+1,true);return;}
            view.dataset.try=label;
            line.textContent=why;
            pick.setAttribute('aria-disabled','true');
            pulse(steps[n===0?3:1]);
          };
          choices.append(pick);
        }
      }else{
        const next=create('button','nme-go',n===3?'Replay':'Write my equation');
        next.type='button';
        next.onclick=()=>{
          if(n===3)draw(0,true);
          else field.focus();
        };
        if(n!==3)next.classList.add('s11-personal');
        choices.append(next);
      }
      reset.hidden=n===3;
      if(fromChoice){
        const target=choices.firstElementChild;
        (target.getClientRects().length?target:reset).focus({preventScroll:true});
      }
    }
    reset.onclick=()=>draw(0);
    draw(0);
    // Observe the validated success state only. A guess in the machine does
    // not fill, submit, clear or grade the learner’s independent response.
    new MutationObserver(()=>{
      if(writer.isConnected&&writer.classList.contains('s11-solved'))draw(3);
    }).observe(writer,{attributes:true,attributeFilter:['class']});
  };
})();
