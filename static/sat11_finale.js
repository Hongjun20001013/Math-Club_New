/* The classroom navigation owns the page. Attach only per-page ornaments
   and dispose their observers, canvases and animation loops on navigation. */
(() => {
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root)return;
  const get=(s,base=root)=>base.querySelector(s);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const el=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
  const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
  const lerp=(a,b,t)=>a+(b-a)*t;
  let stopped=false,exit=()=>{};
  function orbit(host,canvas,seal=false){
    const abort=new AbortController(),signal=abort.signal;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    let jewel;
    try{jewel=window.NPJewel?.(host,seal);}catch{jewel=null;}
    let selected=0,states=[],t=0,turn=0,fx=0,fy=0,dx=0,dy=0,frame=0,last=0,w=0,h=0,z=0;
    const possible=seal?3:window.NPEvidence.coreSkills.length*window.NPEvidence.milestonesText.length;
    let pause=stopped||reduce.matches;
    const move=el('button','np-motion-switch');
    move.type='button';
    get('.folio-tools').prepend(move);
    function icon(){
      move.title=pause?'Play motion':'Pause motion';
      move.setAttribute('aria-label',move.title);
      move.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="${pause?'M7 5 19 12 7 19Z':'M9 5V19M15 5V19'}"/></svg>`;
      host.classList.toggle('npa-still',pause);
    }
    icon();
    let seed=1217;
    const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const stars=Array.from({length:170},()=>[rand(),rand(),rand(),rand()*tau]);
    function size(){
      w=host.clientWidth;h=host.clientHeight;z=Math.min(w,h);
      const d=Math.min(1.9,devicePixelRatio||1);
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      ctx.setTransform(d,0,0,d,0,0);
    }
    function star(x,y,r,alpha,bright){
      const g=ctx;
      g.globalAlpha=alpha;
      const fill=g.createRadialGradient(x,y,0,x,y,r*2.3);
      fill.addColorStop(0,'#fffff4');fill.addColorStop(.11,'#ffdc86');
      fill.addColorStop(.5,'#ffbc5145');fill.addColorStop(1,'#ffcc8200');
      g.fillStyle=fill;g.fillRect(x-r*2.4,y-r*2.4,r*4.8,r*4.8);
      if(!bright)return;
      g.fillStyle='#fff8de';g.beginPath();
      g.moveTo(x,y-r*1.6);g.quadraticCurveTo(x,y,x+r,y);g.quadraticCurveTo(x,y,x,y+r*1.6);
      g.quadraticCurveTo(x,y,x-r,y);g.quadraticCurveTo(x,y,x,y-r*1.6);g.fill();
    }
    function draw(dt=0){
      if(!w||!h)return;
      const g=ctx;
      const a=pause?1:1-Math.exp(-dt*6);
      fx=lerp(fx,dx,a);fy=lerp(fy,dy,a);
      turn=lerp(turn,selected,a);
      const pct=states.reduce((acc,n)=>acc+n,0)/possible;
      jewel?.draw(t,dt,turn*.71,fx,fy,pct,pause);
      g.clearRect(0,0,w,h);
      const cx=w*.50,cy=h*(seal?.50:.49);
      g.save();g.globalCompositeOperation='lighter';
      for(let i=0;i<stars.length;i++){
        const [vx,vy,k,f]=stars[i];
        const x=vx*w+fx*15*k+6*cos(t*.27+f),y=vy*h+fy*17*k+7*sin(t*.31+f);
        if(i%37===0)star(x,y,k*4+2,.57+.31*sin(t+f),true);
        else {g.globalAlpha=.31+.22*sin(t+f);g.fillStyle='#eedcff';g.beginPath();g.arc(x,y,.3+k*.9,0,tau);g.fill();}
      }
      g.translate(cx,cy);
      const color=g.createLinearGradient(-w*.42,-h*.2,w*.42,h*.2);
      color.addColorStop(0,'#b793fa2b');color.addColorStop(.35,'#ffdc9cdd');
      color.addColorStop(.6,'#d498ff87');color.addColorStop(.87,'#e8d7ffdc');color.addColorStop(1,'#ffeca434');
      g.strokeStyle=color;g.lineWidth=.85;
      if(!seal){
        for(const m of [.337,.348,.398,.446]){
          g.globalAlpha=m===.398?.4:.26;
          g.beginPath();g.ellipse(0,0,w*m,h*m*.98,0,0,tau);g.stroke();
        }
        for(let i=0;i<108;i++){
          const a=tau*i/108,r=i%12===0?.31:i%3===0?.323:.331;
          g.globalAlpha=i%3===0?.61:.32;g.beginPath();g.moveTo(cos(a)*w*r,sin(a)*h*r*.98);
          g.lineTo(cos(a)*w*.337,sin(a)*h*.33);g.stroke();
        }
        const az=(turn/(states.length||4)-.25)*tau;
        g.strokeStyle='#ffdb91';g.globalAlpha=.89;g.lineWidth=2;
        g.beginPath();g.ellipse(0,0,w*.348,h*.341,0,az-.205,az+.205);g.stroke();
        star(cos(az)*w*.348,sin(az)*h*.341,7,1,true);
        g.lineWidth=1;g.strokeStyle=color;
      }
      for(let k=0;k<3;k++){
        g.save();
        g.rotate((k-1)*(seal?.16:.57)+sin(t*.34+k)*.09);
        const rx=(seal?.413:.315)*w,ry=(seal?.29:.18)*h*(.94+.14*sin(t*.43+k*2));
        g.globalAlpha=k===1?.65:.38;g.beginPath();g.ellipse(0,0,rx,ry,0,0,tau);g.stroke();
        const angle=t*(.44+k*.22)*(k===1?-1:1)+k*1.47+turn*.72;
        star(rx*cos(angle),ry*sin(angle),k===1?6.8:4.5,.87,true);
        g.restore();
      }
      if(!jewel){
        for(let j=0;j<31;j++){
          g.beginPath();g.lineWidth=1;g.globalAlpha=.86;
          for(let i=0;i<=180;i++){
            const a=tau*i/180,r=(.154+.073*cos(3*a+turn)+j*.0018)*z;
            g.lineTo(r*cos(a*2+t*.25),r*sin(a*2+t*.25));
          }g.stroke();
        }
      }
      g.restore();
    }
    function loop(now){
      if(signal.aborted||!host.isConnected||pause||document.hidden)return;
      frame=requestAnimationFrame(loop);
      if(now-last<32)return;
      const dt=last?Math.min(.065,(now-last)/1000):.035;
      t+=dt;last=now;draw(dt);
    }
    function restart(){
      cancelAnimationFrame(frame);last=0;
      size();draw();
      if(!document.hidden&&!pause)frame=requestAnimationFrame(loop);
    }
    const watch=new ResizeObserver(restart);watch.observe(host);
    document.addEventListener('visibilitychange',restart,{signal});
    reduce.addEventListener('change',e=>{stopped=false;pause=e.matches;icon();restart();},{signal});
    move.onclick=()=>{pause=!pause;stopped=pause;icon();restart();};
    host.addEventListener('pointermove',e=>{
      const rect=host.getBoundingClientRect();
      if(pause||!w||!h)return;
      dx=(e.clientX-rect.left)/w-.5;dy=(e.clientY-rect.top)/h-.5;
      if(!seal)host.style.setProperty('--lens-x',Math.round(51+dx*88)+'%');
    },{signal,passive:true});
    host.addEventListener('pointerleave',()=>{dx=dy=0;},{signal});restart();
    return {change(i,s){selected=i;states=s;if(pause)draw();},
      stop(){abort.abort();watch.disconnect();cancelAnimationFrame(frame);move.remove();jewel?.dispose();}};
  }

  function finish(body){
    const panel=get('.folio-visual .folio-panel',body);
    // On a stacked page, read and tab through the complete exit ticket
    // before the link out of this chapter. Keep the original wide layout.
    const advance=get('.s11-advance',body);
    const column=advance?.parentElement;
    const stacked=matchMedia('(max-width:800px)');
    function placeAdvance(){
      if(!advance)return;
      const destination=stacked.matches?panel.parentElement:column;
      if(advance.parentElement===destination)return;
      const focused=advance===document.activeElement;
      destination.append(advance);
      if(focused)advance.focus({preventScroll:true});
    }
    placeAdvance();
    stacked.addEventListener('change',placeAdvance);
    // Separate hints for confusing a contradiction with a single solution
    // and for treating the equation as an identity. No step is submitted.
    const prediction=get('.s11-predict',body);
    if(prediction){
      const hint=el('details','npf-check');
      hint.hidden=true;
      const show=el('summary','');
      const why=el('div','');
      hint.append(show,why);
      prediction.append(hint);
      const buttons=[...prediction.querySelectorAll('.s11-options button')];
      buttons.forEach((b,i)=>b.addEventListener('click',()=>{
        hint.open=false;
        hint.hidden=b.dataset.result!=='wrong';
        if(hint.hidden)return;
        show.textContent=i===1?'Check the distribution':'Check both sides at zero';
        window.MathJax?.typesetClear?.([why]);
        why.textContent=i===1
          ?String.raw`\(3(2x-1)=6x-3\). Subtract \(4x\) on both sides. Which variable term survives?`
          :String.raw`The left side is \(3(-1)=-3\). The right side is \(9\). A single mismatch rules out “infinitely many” for this linear equation. Try again.`;
        window.MathJax?.typesetPromise?.([why]).catch(()=>{});
      }));
    }
    const art=el('div','npf-seal');
    const canvas=el('canvas','npa-orbit');canvas.setAttribute('aria-hidden','true');art.append(canvas);
    const progress=el('div','npf-path');
    const labels=['One solution','No solution','All real numbers'];
    const stops=labels.map((label,i)=>{
      const stop=el('span','npf-stop');
      stop.append(el('b','',String(i+1)),el('span','',label));progress.append(stop);return stop;
    });
    const result=el('div','npf-win','You built all three outcomes.');
    result.setAttribute('role','status');result.hidden=true;
    const box=get('.s11-write',panel);
    panel.prepend(art,progress,result);
    const effect=orbit(art,canvas,true);
    let solved=0;
    function update(n){
      if(n<=solved)return;
      solved=n;
      for(const [idx,s] of stops.entries())if(idx<n){s.classList.add('won');s.firstChild.textContent='✓';}
      panel.dataset.solved=String(n);
      effect?.change(n*2,[n]);
      if(n===3){
        result.hidden=false;
        window.NPMotion?.pop(result);
        window.NPMotion?.celebrate(result);
      }
    }
    box.addEventListener('np-proof-built',ev=>update(ev.detail));
    const mutation=new MutationObserver(()=>{if(box.classList.contains('s11-solved'))update(1);});
    mutation.observe(box,{attributes:true,attributeFilter:['class']});
    return ()=>{stacked.removeEventListener('change',placeAdvance);mutation.disconnect();effect?.stop();};
  }
  function ruler(body){
    const host=get('.npd-view',body);
    if(!host)return;
    const dial=get('.npd-dial',host),arcs=dial.querySelectorAll('.npd-arc');
    function draw(){
      if(reduce.matches)return;
      arcs.forEach(a=>{
        a.setAttribute('pathLength','1');
        a.animate([{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{duration:680,easing:'ease-out'});
      });
      for(const ball of dial.querySelectorAll('.npd-ball')){
        ball.animate([{transform:'translateY(-31px)',opacity:0},{offset:.58,transform:'none',opacity:1},{offset:.78,transform:'translateY(-9px)'},{transform:'none'}],{duration:620,easing:'ease-out'});
      }
    }
    draw();
    host.addEventListener('np-distance-change',e=>{
      if(reduce.matches)return;
      for(const value of host.querySelectorAll('.npd-sums b'))window.NPMotion?.pop(value,.54);
      if(e.detail.distance===6)draw();
    });
  }
  const T=String.raw;
  const prompts={
    19:[T`When \(x\) increases by 1, how much does the left side increase?`, ['3','12'],0,
        T`Yes. Each group gets 3. How much must the right side increase?`,
        T`The numerator increases by 12. Divide that increase into 4 equal groups. How many units are in one group?`,'∞'],
    21:[T`What is the coefficient of \(x\) on the left?`,[T`\(b\)`,T`\(\dfrac{b}{3}\)`],1,
        T`Exactly. The outside factor multiplies both terms.`,T`The \(b\) is still inside parentheses. Which factor acts on it?`,'⅓'],
    23:[T`If \(b=-3\), what does \(-b\) become?`,['−3','3'],1,T`Right. \(-(-3)=3\). Now compare the constants.`,
        T`Start with \(-3\) and take its opposite on the number line.`,'±'],
    25:[T`How many points are exactly 4 units from 5?`,['Two','One'],0,T`Yes. Both 1 and 9 are 4 units from 5. Now find the distance in this problem.`,
        T`Picture a number line. Can you go left as well as right?`,'|x|'],
    27:['What percentage is left to share?',['60%','40%'],1,'Exactly. Now split the remaining 40% between two people.',
        'The guests ate 60%. Start with the whole batch and subtract what they ate.','%']
  };
  // Only the warm-up drives the model. It never changes a recorded SAT choice.
  function quantityModel(id) {
    const split=id===19, box=el('div','npf-demonstration');
    const fill=k=>'url(#npf-'+k+')';
    const sphere=(k,a,b,c)=>`<radialGradient id="npf-${k}" cx="34%" cy="23%" r="80%">
      <stop stop-color="#fff"/><stop offset=".19" stop-color="${a}"/><stop offset=".76" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
    const scale=Array.from({length:9},(_,i)=>{
      const x=24+i*39;
      return `<path d="M${x} 65v10" stroke="#e0c7fd"/><text x="${x}" y="97">${String(i-4).replace('-','−')}</text>`;
    }).join('');
    const beads=Array.from({length:12},(_,i)=>{
      const from=86+23*i,to=59+23*i+18*Math.floor(i/3);
      return `<circle class="npf-unit" cx="${from}" cy="32" r="10" style="--spread:${to-from}px" fill="${fill('pearl')}" stroke="#e8d7ff" stroke-width=".7"/>`;
    }).join('');
    const trays=Array.from({length:4},(_,i)=>
      `<rect x="${42+87*i}" y="15" width="80" height="34" rx="17" fill="#fff4fe0b" stroke="#ebe0ff99"/>`).join('');
    const content=split?`
      <g class="npf-trays">${trays}</g>${beads}
      <path d="M45 56v5h335v-5" fill="none" stroke="#e8bcffb5" stroke-width="1.3"/>
      <text x="212" y="82" class="npf-start">Numerator +12</text>
      <text x="212" y="82" class="npf-end">12 ÷ 4 = 3</text>`:`
      <path d="M10 69H350M343 64l7 5-7 5" stroke="#e8d7ff" stroke-width="1.4" fill="none"/>${scale}
      <path d="M180 8v66" stroke="#f7d79f" stroke-dasharray="3 4"/>
      <path d="M63 69Q121.5 17.5 180 17.5" fill="none" stroke="#ddbcff66" stroke-width="1.7" stroke-dasharray="2 4"/>
      <path class="npf-trace" pathLength="1" d="M63 69Q180 -34 297 69" stroke-width="2.3" stroke="#ffdd94" fill="none"/>
      <text x="45" y="38" class="npf-symbol">b</text>
      <text x="316" y="38" class="npf-symbol npf-end">−b</text>
      <circle cx="63" cy="69" r="10" fill="${fill('pearl')}" stroke="#f0e3ff"/>
      <circle class="npf-point" cx="63" cy="69" r="10" fill="${fill('gold')}" stroke="#ffefbf"/>`;
    box.innerHTML=`<svg class="npf-model" viewBox="0 0 ${split?'424 90':'360 107'}" aria-hidden="true" text-anchor="middle">
      <defs>${sphere('pearl','#e5ceff','#8654dd','#49238d')}${sphere('gold','#fff1bd','#f7af58','#985127')}</defs>${content}</svg>`;
    const point=get('.npf-point',box);
    box.setAttribute('role','img');
    box.setAttribute('aria-label',split?'The numerator increases by 12 units.':'A point marks negative three on the number line.');
    function play(correct) {
      if(split){
        box.setAttribute('aria-label',correct?'Four equal groups of three units.':'Twelve units split into four equal groups.');
        return;
      }
      box.setAttribute('aria-label',correct?'Negative three reflects across zero to positive three.':'The distance from negative three to zero is three.');
      if(!point)return;
      point.getAnimations().forEach(a=>a.cancel());
      if(reduce.matches||!correct)return;
      // Evaluate the same quadratic as the trace to stay on it at every frame.
      const frames=Array.from({length:41},(_,i)=>{
        const t=i/40;
        return {transform:`translate(${234*t}px,${-206*t*(1-t)}px)`,opacity:1};
      });
      point.animate(frames,{duration:810,easing:'cubic-bezier(.4,0,.24,1)'});
    }
    return {box,play};
  }
  function primer(id,body){
    const [question,options,key,yes,no,symbol]=prompts[id];
    const block=get('.cm-question-interact',body);
    const first=el('section','npf-first s11-personal');
    first.setAttribute('aria-label','Optional warm-up');
    const model=(id===19||id===23)?quantityModel(id):null;
    const media=el('div','npf-medal');
    media.setAttribute('aria-hidden','true');
    const art=Array.from({length:9},(_,k)=>`<i style="--r:${k*13-55}deg;--v:${.67+.04*k}"></i>`).join('');
    media.innerHTML=art+`<b>${symbol}</b>`;
    const label=el('div','npf-small','Quick prediction');
    const title=el('div','npf-cue',question);
    const choices=el('div','npf-answers');
    const reason=el('div','npf-reason');
    reason.setAttribute('role','status');
    options.forEach((opt,i)=>{
      const b=el('button','',opt);
      b.type='button';b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        const correct=key===i;
        for(const e of choices.children)e.setAttribute('aria-pressed',String(e===b));
        first.dataset.state=correct?'yes':'no';
        window.MathJax?.typesetClear?.([reason]);
        reason.textContent=correct?yes:no;
        window.MathJax?.typesetPromise?.([reason]).catch(()=>{});
        window.NPMotion?.pop(reason);
        if(model)model.play(correct);
        else if(!reduce.matches){
          media.animate([{transform:'rotate(0deg)'},{transform:'rotate('+(correct?360:-18)+'deg) scale(1.13)'},{transform:'rotate('+(correct?360:0)+'deg)'}],
            {duration:correct?850:480,easing:'cubic-bezier(.21,.75,.36,1)'});
        }
      };
      choices.append(b);
    });
    if(model){
      first.classList.add(id===19?'npf-divide':'npf-reflect');
      first.append(label,title,model.box,choices,reason);
    }else first.append(media,label,title,choices,reason);
    block.prepend(first);
    if(!reduce.matches&&!document.documentElement.dataset.npCut&&!window.NPTurn?.reduced()){
      block.querySelectorAll('.cm-mcq-choice').forEach((opt,i)=>opt.animate(
        [{opacity:0,clipPath:'inset(0 80% 0 0 round 12px)'},{opacity:1,clipPath:'inset(0 0 0 0 round 12px)'}],
        {delay:120+i*74,duration:510,easing:'cubic-bezier(.21,.84,.28,1)',fill:'backwards'}));
    }
  }
  function enter(n,body){
    exit();exit=()=>{};
    if(n===30)exit=finish(body);
    if(n===26)ruler(body);
    if(prompts[n])primer(n,body);
  }
  window.NPFinale={enter,orbit};
})();
