/* The chapter opener has its own scene. A slide change disposes the
   WebGL world, the ambient canvas and every listener attached to them. */
(() => {
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root) return;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const get=(s,node=root)=>node.querySelector(s);
  const make=(name,cls,text)=>{
    const e=document.createElement(name);e.className=cls;
    if(text)e.textContent=text;
    return e;
  };
  const xml=(d)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="${d}"/></svg>`;
  const play='M7 5 19 12 7 19Z',pause='M9 5V19M15 5V19';
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  let calm=reduced.matches, last=0,cleanup=()=>{};
  // The OS setting can change while the opener is not mounted.
  reduced.addEventListener('change',e=>{calm=e.matches;});
  const active=()=>!reduced.matches && !calm;
  const pop=(e,rate=1)=>{
    if(active() && e?.animate) e.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
      {duration:370*rate,easing:'cubic-bezier(.2,.8,.2,1)'});
  };

  function sky(host,focus,signal) {
    const canvas=make('canvas','np-atmosphere');
    host.append(canvas);
    const g=canvas.getContext('2d',{alpha:true});
    if(!g)return ()=>{};
    let seed=1027;
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const dust=Array.from({length:360},()=>[random(),random(),random(),random()*6.28]);
    let w=0,h=0,cx=0,cy=0,r=0,time=0,dx=0,dy=0,x=0,y=0,frame=0,lastT=-1;
    const pi=Math.PI, tau=pi*2, cos=Math.cos,sin=Math.sin;
    const until={signal,passive:true};
    root.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch')return;
      dx=clamp(e.clientX/w-.5,-.5,.5);dy=clamp(e.clientY/h-.5,-.5,.5);
    },until);
    root.addEventListener('pointerleave',()=>{dx=dy=0;},until);
    function star(u,v,size,glow,lit) {
      const gg=g.createRadialGradient(u,v,0,u,v,size);
      gg.addColorStop(0,'#fffefb');
      gg.addColorStop(.12,lit?'#fff1c1':'#e9d2ff');
      gg.addColorStop(.33,lit?'#ffc26999':'#b67bff9c');
      gg.addColorStop(1,lit?'#ffc97c00':'#b67bff00');
      g.globalAlpha=glow;g.fillStyle=gg;g.fillRect(u-size,v-size,2*size,2*size);
      g.fillStyle=lit?'#fff3bb':'#fff9ff';
      g.beginPath();
      g.moveTo(u,v-size*1.18);g.quadraticCurveTo(u+.52,v-.56,u+size*.8,v);
      g.quadraticCurveTo(u+.52,v+.56,u,v+size*1.18);g.quadraticCurveTo(u-.52,v+.56,u-size*.80,v);
      g.quadraticCurveTo(u-.52,v-.56,u,v-size*1.18);g.fill();
    }
    // Silk streamlines trail across the lower edge, then rise behind the beam.
    function silk(t) {
      const small=w<=800;
      const base=small?cy+r*.66:h*.84;
      const lift=small?r*.98:h*.56;
      const ribbon=g.createLinearGradient(0,0,w,0);
      for(const [p,c] of [[0,'#9163e759'],[.27,'#b799ff18'],[.46,'#9569e670'],[.70,'#cf9cffc2'],[.82,'#aa66ffac'],[1,'#c894ffdf']])ribbon.addColorStop(p,c);
      const path=s=>{
        g.beginPath();
        g.moveTo(-.05*w,base-h*.065+.07*h*s);
        const jy=base-h*.014-.09*lift*s+.045*lift*sin(t*.69+s*4);
        const slope=lift*(.10+.25*s+.12*cos(t*.46+s*4.2));
        g.bezierCurveTo(w*.19,base+h*(.13+.045*cos(t*.4+s)+s*.10),
          w*.40,jy+slope,w*.57,jy);
        g.bezierCurveTo(w*.74,jy-slope,
          w*.82,base-lift*(.3+.72*s+.14*sin(t*.4+s*2)),
          w*1.08,base-lift*(.19+s*1.20)-lift*.19*sin(t*.4+s));
      };
      g.strokeStyle=ribbon;
      for(let i=0;i<=49;i++) {
        const s=i/49;
        path(s);
        g.lineWidth=i%16===0?1.2:.62;
        g.globalAlpha=.17+.28*Math.pow(.5+.5*cos(7*s+t*.48),4);
        g.stroke();
      }
      path(.49+.32*sin(.52*t));
      g.strokeStyle='#c694ff';g.globalAlpha=.25;g.lineWidth=1.12;
      g.setLineDash([2,9]);g.lineDashOffset=-15*t;g.stroke();g.setLineDash([]);
    }
    function instrument(t) {
      g.save();g.translate(cx+x*10,cy+y*10);
      if(w<=800)g.scale(1,.73);
      // Calibrated arcs of an angle scale, behind the moving sculpture.
      const radius=r*.89;
      g.rotate(-.25);g.lineWidth=.8;
      const tint=g.createLinearGradient(-r,-r,r,r);
      tint.addColorStop(0,'#cfbaff23');tint.addColorStop(.4,'#ead4ffbd');
      tint.addColorStop(.66,'#b37efd36');tint.addColorStop(1,'#f2c986da');
      g.strokeStyle=tint;
      for(const [scale,a,b] of [[1.02,-2.84,-.07],[1,-3.4,.46],[1,.69,2.7],[.84,-2.9,-.30]]){
        g.globalAlpha=scale===1?.56:.23;
        g.beginPath();g.arc(0,0,radius*scale,a,b);g.stroke();
      }
      for(let i=-49;i<=49;i++){
        const a=i*pi/120-pi/2+.25;
        const major=i%10===0;const length=major?.042:.014;
        g.globalAlpha=major?.78:.39;g.strokeStyle=major?'#f7d9a7':'#e4c5ff';
        g.beginPath();g.moveTo(cos(a)*radius,sin(a)*radius);
        g.lineTo(cos(a)*(1-length)*radius,sin(a)*(1-length)*radius);g.stroke();
      }
      const a=-1.4+.82*sin(.34*t);
      star(cos(a)*radius,sin(a)*radius,9,.93,true);
      g.restore();
      for(let k=0;k<2;k++){
        g.save();g.translate(cx+x*15,cy+y*14);
        g.rotate((k?1:-1)*(.48+.055*sin(.33*t+k)));
        const dx=r*(k?1.1:1.25),dy=r*(k?.64:.46);
        g.strokeStyle=tint;g.lineWidth=.9;g.globalAlpha=k?.36:.71;
        g.beginPath();g.ellipse(0,0,dx,dy,0,0,tau);g.stroke();
        const a=t*(k?-.24:.31)+(k?2.18:5.98);
        star(cos(a)*dx,sin(a)*dy,k?7:11,.95,!k);
        g.restore();
      }
    }
    function paint(){
      if(!w||!h)return;
      g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';
      x+=(dx-x)*.072;y+=(dy-y)*.072;
      const t=time;
      silk(t);instrument(t);
      for(let i=0;i<dust.length;i++){
        const [a,b,k,phi]=dust[i];
        const px=(a*w+14*sin(phi+t*.32)+x*k*25+w)%w;
        const py=(b*h+10*cos(phi+t*.4)+y*k*18+h)%h;
        const dist=Math.min(1,Math.hypot(px-cx,py-cy)/r);
        const soft=(w>800 ? Math.min(1,Math.max(.18,(a-.31)*3)) : Math.max(.16,1-Math.abs(py-cy)/(r*1.15)));
        const alpha=(.43+.23*sin(t*1.22+phi))*soft*(.62+.38*dist);
        if(i%34===0)star(px,py,4+k*8,alpha*.93,i%2===0);
        else {
          g.fillStyle=i%7===0?'#f9ce8d':'#dac5ff';
          g.globalAlpha=alpha;g.beginPath();g.arc(px,py,.36+k*k*1.05,0,tau);g.fill();
        }
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
    }
    const resize=()=>{
      if(!host.isConnected || !focus.isConnected)return;
      const rect=host.getBoundingClientRect(),f=focus.getBoundingClientRect();
      w=rect.width;h=rect.height;cx=f.x-rect.x+f.width*.5;cy=f.y-rect.y+f.height*.47;
      r=Math.max(1,Math.min(f.width*.463,h*.42));
      const dpr=Math.min(devicePixelRatio||1,1.45,2240/w);
      if(w<=0 || h<=0)return;
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      g.setTransform(dpr,0,0,dpr,0,0);
      host.style.setProperty('--origin-x',cx+'px');host.style.setProperty('--origin-y',cy+'px');
      host.style.setProperty('--orbit',r+'px');paint();
    };
    function loop(now){
      if(signal.aborted||calm||document.hidden||!host.isConnected)return;
      frame=requestAnimationFrame(loop);
      if(now-lastT<33)return;
      time+=lastT<=0?0:Math.min(.065,(now-lastT)/1000);lastT=now;
      paint();
    }
    const update=()=>{
      cancelAnimationFrame(frame);lastT=-1;resize();
      if(!calm&&!document.hidden)frame=requestAnimationFrame(loop);
    };
    const watch=new ResizeObserver(resize);watch.observe(host);watch.observe(focus);watch.observe(get('.folio-layout'));
    document.addEventListener('visibilitychange',update,until);
    signal.addEventListener('abort',()=>{watch.disconnect();cancelAnimationFrame(frame);});
    const stage=get('.np-cm-slide-stage');
    stage.addEventListener('scroll',resize,until);
    update();return update;
  }


  function hero(layout,controller) {
    const {signal}=controller;
    const art=get('.folio-art',layout);
    art.removeAttribute('role');art.removeAttribute('aria-label');
    const field=make('div','np-heavens');
    field.setAttribute('aria-hidden','true');root.prepend(field);
    const holder=make('div','np-kepler');
    holder.setAttribute('role','img');
    holder.setAttribute('aria-label','Two purple glass blocks balance a gold sphere on the opposite side of a pivot.');
    const instruction=make('div','np-touch');
    instruction.innerHTML=xml('M3 12h18M7 8l-4 4 4 4m10-8 4 4-4 4')+'<span>Drag to tilt</span>';
    art.append(holder,instruction);
    const switcher=make('button','np-motion-switch');
    switcher.type='button';
    const nav=get('.folio-tools');
    nav.prepend(switcher);
    let scene;
    try { scene=window.NPKinetic?.(holder); }catch { scene=false; }
    const fallback=()=>{holder.classList.add('np-static');instruction.hidden=true;};
    holder.addEventListener('np-no-render',fallback,{signal});
    if(!scene)fallback();
    const skyState=sky(field,holder,signal);
    function setCalm(value) {
      calm=!!value;
      switcher.innerHTML=xml(calm ? play : pause);
      switcher.title=calm ? 'Play motion' : 'Pause motion';
      switcher.setAttribute('aria-label',switcher.title);
      root.classList.toggle('np-quiet',calm);scene?.pause?.(calm);skyState();
    }
    setCalm(calm);
    switcher.onclick=()=>setCalm(!calm);
    reduced.addEventListener('change',e=>setCalm(e.matches),{signal});
    signal.addEventListener('abort',()=>{
      switcher.remove();field.remove();scene?.dispose?.();
      root.classList.remove('np-quiet');
    });
    // Use counterexamples when the first prediction fails. If it succeeds,
    // expand in place and make the two identical expressions line up.
    const choices=get('.s11-options',layout);
    const eq=get('.s11-equation',layout);
    const math=make('span','np-original-eq');
    while(eq.firstChild)math.append(eq.firstChild);
    const echo=make('span','np-echo');
    echo.setAttribute('aria-hidden','true');
    eq.append(math,echo);
    let timer=0;
    const frames=[
      ['<i>x</i> = 0','6','6'],['<i>x</i> = 1','8','8'],
      ['','2<i>x</i> + 6','2<i>x</i> + 6']
    ];
    function highlight(k) {
      const [base,l,r]=frames[k];
      echo.innerHTML=`<span class="np-substitute">${base}</span><span>${l}</span><b>=</b><span>${r}</span>`;
      echo.classList.toggle('identity',k===2);
      eq.classList.add('np-lit');
      if(active())Array.from(echo.children).forEach((n,i)=>n.animate(
        [{opacity:.1,transform:'translateY(-.4em)'},{opacity:1,transform:'none'}],
        {duration:330,delay:65*i,fill:'backwards',easing:'ease-out'}));
    }
    choices.addEventListener('click',e=>{
      const i=[...choices.children].indexOf(e.target.closest('button'));
      if(i<0)return;
      clearTimeout(timer);
      eq.classList.remove('np-lit');
      if(i===2){
        highlight(2);
        if(active() && scene) {
          for(const offset of [0,210]){
            const wave=make('span','np-resonance');
            holder.append(wave);
            const ring=wave.animate([
              {transform:'translate(-50%,-50%) scale(.24)',opacity:0},
              {opacity:.9,offset:.16},
              {transform:'translate(-50%,-50%) scale(3.5)',opacity:0}
            ],{duration:1380,delay:offset,easing:'cubic-bezier(.23,.63,.39,1)',fill:'both'});
            ring.onfinish=()=>wave.remove();
          }
        }
      }
      else if(active()) {
        highlight(0);
        if(i===0)timer=setTimeout(()=>{highlight(1);timer=setTimeout(()=>eq.classList.remove('np-lit'),1530);},1320);
        else timer=setTimeout(()=>eq.classList.remove('np-lit'),2000);
      }
      const verdict=get('.s11-verdict',layout);
      pop(verdict);
      // A short phone can fit the poll, but adding feedback may push the
      // last lines beneath the navigation rail. Move only the lesson stage.
      const stage=get('.np-cm-slide-stage');
      requestAnimationFrame(()=>{
        if(signal.aborted||!verdict.isConnected)return;
        const delta=verdict.getBoundingClientRect().bottom+12-stage.getBoundingClientRect().bottom;
        if(delta>0)stage.scrollBy({top:delta,behavior:active()?'smooth':'instant'});
      });
    });
    signal.addEventListener('abort',()=>clearTimeout(timer));
  }

  function modelProof(layout,n){
    const a=get('.folio-text',layout),b=get('.folio-visual',layout);
    const ledger=make('div','np-live-formula');
    const why=make('div','np-delta-copy');
    const calc=make('div','np-live-calc');
    ledger.setAttribute('aria-live','polite');
    ledger.append(why,calc);
    const anchor=get('.folio-feature',a);
    anchor.after(ledger);
    const tip=get('.folio-tip',a);
    const number=x=>x.toLocaleString('en-US');
    const half=x=>Number.isInteger(x)?String(x):`<span class="np-half"><span>${x*2}</span><span>2</span></span>`;
    let token='';
    const put=(line,sub,state,fx=true)=>{
      why.textContent=line;ledger.dataset.state=state;
      if(sub!==token) {
        token=sub;calc.innerHTML=sub;
        if(fx)pop(calc,.82);
      }
      ledger.hidden=!line;
    };
    if(n===3) {
      ledger.hidden=true;
      const prompt=get('.folio-copy',a),initial=prompt.textContent;
      const signed=x=>(x<0?'−':'')+half(Math.abs(x));
      const lhs=({a,b})=>(a===2?'2':'')+'<i>x</i>'+(b?(b>0?' + ':' − ')+half(Math.abs(b)):'');
      const expr=(v,op)=>{
        if(op.k===.5)return '<span class="np-half"><span>'+v+'</span><b>2</b></span>';
        if(op.k===2)return '<b>2</b>('+v+')';
        return v+' <b>'+(op.delta>0?'+ ':'− ')+half(Math.abs(op.delta))+'</b>';
      };
      const compare=(a,b)=>a>b?'&gt;':a<b?'&lt;':'=';
      b.addEventListener('np-scale-update',({detail:d})=>{
        if(!d.moves){
          prompt.textContent=d.target==='left'?initial:d.target==='both'?
            'Try the same move on both sides. What stays the same?':'Try one move on the right. Can you undo the tilt?';
          tip.hidden=false;put('','','');return;
        }
        prompt.textContent=d.checked?'You checked the solution. Can you find a different path?':
          d.pending?'Only the '+d.pending.side+' changed. What would make both sides equal again?':
          d.a===1&&!d.b?'Is that value a solution? Check it in the starting equation.':
          d.b?'Both sides still match. Which move removes the constant?':'The constant is gone. How can you isolate the variable?';
        tip.hidden=true;
        if(d.checked){
          put('Substitution checks the original equation','2(<b>7</b>) − 5 = 14 − 5 = <b>9</b>','done');
          return;
        }
        const {pending,attempt,op,from}=d;
        if(pending){
          // Compare values at the original root, without revealing that root.
          const value0=pending.before.c;
          const changed=value0*op.k+op.delta;
          const left=pending.side==='left';
          const p=attempt?attempt.changed:value0;
          const a=left?changed:p,c=left?p:changed;
          const l=left?expr(signed(value0),op):attempt?expr(signed(value0),attempt.op):signed(value0);
          const r=!left?expr(signed(value0),op):attempt?expr(signed(value0),attempt.op):signed(value0);
          const line=attempt?'Test that move at the original solution':'At the original solution';
          put(line,l+' <b>'+compare(a,c)+'</b> '+r,'error');
          return;
        }
        const valid=d.balancedSide==='both',done=d.a===1&&!d.b;
        const instruction=valid?(op.k===.5?'Divide both sides by 2':op.k===2?'Double both sides':
          (op.delta>0?'Add ':'Subtract ')+Math.abs(op.delta)+(op.delta>0?' on both sides':' from both sides')):'Scaling zero leaves it unchanged';
        const proposed=valid?'<span class="np-operation">'+expr(lhs(from),op)+' = '+expr(signed(from.c),op)+'</span>':'';
        put(instruction,proposed+'<span class="np-result">'+lhs(d)+' <b>=</b> '+signed(d.c)+'</span>',done?'done':'valid');
      });
    } else {
      const {initial, rate, goal, base}=window.NPObjects.bin;
      const tick=t=>{
        const y=initial-rate*t,done=y===goal;
        put(done?'Target reached · '+(t-base)+' more hours':'After '+t+(t===1?' hour':' hours'),
          number(initial)+' − '+number(rate)+'(<b>'+t+'</b>) = <b>'+number(y)+'</b>',done?'done':'valid',false);
      };
      b.addEventListener('np-time-update',e=>tick(e.detail.t));tick(base);
    }
  }

  // Make the invalid inference tangible. The original MathJax equation
  // stays in the accessibility tree and reappears when the claim closes.
  function cancellation(layout) {
    const eq=get('.s11-math',layout),details=get('details',layout);
    if(!eq||!details)return;
    const proof=make('span','np-eliminate');
    proof.setAttribute('aria-hidden','true');
    proof.innerHTML='<span><em>4<i>x</i></em> + </span>6 <b>=</b> <span><em>4<i>x</i></em> + </span>8';
    proof.hidden=true;
    eq.append(proof);
    details.addEventListener('toggle',()=>{
      proof.hidden=!details.open;
      eq.classList.toggle('np-comparing',details.open);
      proof.classList.toggle('np-immediate',!active());
    });
  }

  // Preview slide titles without opening the contents drawer.
  const track=get('.folio-ticks');
  const label=make('div','np-preview');
  label.hidden=true;label.setAttribute('aria-hidden','true');track.append(label);
  function preview(e) {
    const tick=e.target.closest('[data-page]');
    if(!tick||e.pointerType==='touch')return;
    if(!tick.dataset.name){tick.dataset.name=tick.title;tick.removeAttribute('title');}
    label.textContent=tick.dataset.name;label.hidden=false;
    const target=tick.getBoundingClientRect(),rect=track.getBoundingClientRect();
    label.style.left=clamp(target.left-rect.left+target.width/2,label.offsetWidth/2,rect.width-label.offsetWidth/2)+'px';
  }
  track.addEventListener('pointerover',preview);
  track.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))preview(e);});
  for(const event of ['pointerleave','focusout','click'])track.addEventListener(event,()=>{label.hidden=true;});
  function enter(n,body) {
    cleanup();
    const binder=new AbortController();
    cleanup=()=>binder.abort();
    const layout=get('.folio-layout',body);
    if(!layout)return;
    root.dataset.flow=last===0?'enter':last>n?'back':'next';
    const movement=active() && last!==n;
    last=n;
    if(n===1)hero(layout,binder);
    if(n===3||n===13)modelProof(layout,n);
    if(n===18)cancellation(layout);
    const flip=get('[data-cm-next]');
    if(n===1)get('span',flip).textContent='Start lesson';
    if(!movement || window.NPTurn?.reduced())return;
    // A transition captures the finished content, not its initial faded state.
    if(document.documentElement.dataset.npCut)return;
    const dir=root.dataset.flow==='back'?-1:1;
    const pieces=[get('.folio-kicker',layout), get('.folio-title',layout),...layout.querySelectorAll('.folio-text > :not(.folio-head)')];
    const motion={duration:n===1?760:440,easing:'cubic-bezier(.16,.85,.22,1)',fill:'backwards'};
    pieces.forEach((e,i)=>{
      if(!e?.animate)return;
      e.animate([{opacity:0,transform:`translate3d(${n===1?0:dir*12}px,${n===1?24:8}px,0)`},{opacity:1,transform:'none'}],{
        ...motion,delay:Math.min(i,5)*(n===1?82:34)});
    });
    const visual=get('.folio-visual',layout);
    if(n!==1 && visual?.animate)visual.animate([{opacity:0,transform:`translateX(${dir*28}px) scale(.975)`},
      {opacity:1,transform:'none'}],{...motion,delay:45,duration:490});
    const tick=get('.folio-ticks [aria-current="step"]');
    if(tick?.animate)tick.animate([{transform:'scale(.82)'},{transform:'scale(1.33)'},{transform:'scale(1)'}],{duration:450});
  }
  function celebrate(element) {
    if(!active()||!element||!element.isConnected)return;
    const r=element.getBoundingClientRect();
    const spark=make('div','np-spark');
    spark.setAttribute('aria-hidden','true');element.closest('dialog,.np-cm-viewer')?.append(spark);
    spark.style.left=r.left+Math.min(r.width/2,88)+'px';spark.style.top=r.top+r.height*.45+'px';
    for(let i=0;i<13;i++){
      const d=make('i','');spark.append(d);
      const a=Math.PI*2*i/13, v=38+11*(i%4);
      d.animate([{transform:'scale(.4)',opacity:0},{offset:.2,opacity:1},{transform:`translate(${v*Math.cos(a)}px,${v*Math.sin(a)}px) rotate(145deg) scale(.35)`,opacity:0}],{duration:540+34*i,fill:'both'});
    }
    setTimeout(()=>spark.remove(),1100);
  }
  window.NPMotion={enter,pop,celebrate};
})();
