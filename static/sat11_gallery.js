/* Enhancement layer for the SAT reader. All learning state, submission and
   accessibility controls remain with the original lesson widgets. */
(() => {
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  const body=root?.querySelector('[data-cm-body]');
  if(!body || body.dataset.npgReady)return;
  body.dataset.npgReady='1';
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const canMove=()=>!calm.matches && !window.NPTurn?.reduced() && !document.hidden;
  const node=(name,style,content='')=>{
    const n=document.createElement(name);
    n.className=style;n.textContent=content;
    return n;
  };
  const animate=(target,keyframes,duration)=>{
    if(canMove() && target?.animate)return target.animate(keyframes,{duration,easing:'cubic-bezier(.22,.66,.28,1)'});
  };

  // A reversible chain. Teachers can demonstrate the path by dragging any
  // proposed operation onto a dial. A click or keyboard activation is equivalent.
  function reverse(view) {
    const track=view.querySelector('.nme-track'),controls=view.querySelector('.nme-controls');
    const dials=[...view.querySelectorAll('.nme-dial')];
    const guide=node('div','npg-guide');
    const order=node('span','npg-order'),tip=node('span','npg-invite');
    guide.append(order,tip);
    track.before(guide);
    const rail=node('span','npg-ray');
    rail.setAttribute('aria-hidden','true');
    track.append(rail);

    function update(){
      const n=Number(view.dataset.stage);
      // Mirror the exact operation on the two sides. Leave the final value
      // unknown until the learner submits it to the equation checker.
      order.innerHTML=[
        'Undo the last operation',
        '2<i>x</i> − 5 <b>+ 5</b> = 9 <b>+ 5</b>',
        '2<i>x</i> <b>÷ 2</b> = 14 <b>÷ 2</b>',
        '2(7) − 5 = 14 − 5 = <b>9</b>'
      ][n];
      tip.textContent=['Tap a choice or drag it to the gold ring.','Add 5 to both sides.','Divide both sides. Now write your result.','Substitution confirms the balance.'][n];
      if(n===1||n===2)for(const op of order.querySelectorAll('b'))
        animate(op,[{background:'#ffdf97',color:'#351561'},{background:'#f6df9f20',color:'#ffe5a6'}],640);
      rail.getAnimations().forEach(a=>a.cancel());
      const arrows=[...track.querySelectorAll('.nme-arrow')];
      const route=n===0?[]:n===1?[3,2]:n===2?[1,0]:[0,1,2,3];
      for(const i of route){
        const link=arrows[i];
        if(!canMove())continue;
        // Reveal the stem and arrowhead together, in the link's own direction.
        const line=link.querySelector('svg');
        line.getAnimations().forEach(a=>a.cancel());
        line.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
          {duration:330,delay:route.indexOf(i)*170,fill:'backwards',easing:'ease-out'});
      }
      if(n===0 || !canMove())return;
      // Actual arrow tips are measured from the instrument, so the glow stays
      // aligned in split view, on phones and on projection screens.
      const box=track.getBoundingClientRect();
      const from=arrows[route[0]].getBoundingClientRect(),to=arrows[route.at(-1)].getBoundingClientRect();
      const x=(n===3?from.left:from.right)-box.left;
      const end=(n===3?to.right:to.left)-box.left;
      const y=from.top+from.height/2-box.top;
      const mark=(left,opacity)=>({transform:'translate('+left+'px,'+y+'px)',opacity});
      rail.animate([mark(x,0),{...mark(x,1),offset:.07},{...mark(end,1),offset:.94},mark(end,0)],
        {duration:route.length*190+155,easing:'ease-in-out'});
      if(n!==3)animate(dials[2-n].querySelector('.nme-face'),[
        {transform:'rotateY(-60deg)'},{transform:'rotateY(0)'}],440);
    }
    update();
    new MutationObserver(update).observe(view,{attributes:true,attributeFilter:['data-stage']});

    let drag=null;
    function clear(){
      drag?.ghost?.remove();
      drag=null;
      view.classList.remove('npg-drag','npg-drop');
    }
    function move(e){
      if(!drag || e.pointerId!==drag.id)return;
      const x=e.clientX,y=e.clientY;
      if(!drag.ghost && Math.hypot(x-drag.x,y-drag.y)<7)return;
      if(!drag.ghost){
        drag.ghost=node('span','npg-ghost',drag.button.textContent);
        drag.ghost.setAttribute('aria-hidden','true');
        view.append(drag.ghost);view.classList.add('npg-drag');
      }
      const frame=view.getBoundingClientRect(),target=drag.target.getBoundingClientRect();
      drag.inside=Math.hypot(target.left+target.width/2-x,target.top+target.height/2-y)<=target.width/2+14;
      view.classList.toggle('npg-drop',drag.inside);
      drag.ghost.style.transform='translate('+ (x-frame.left)+'px,'+(y-frame.top)+'px) translate(-50%,-50%)';
    }
    controls.addEventListener('pointerdown',e=>{
      const b=e.target.closest('.nme-pick'),target=track.querySelector('.nme-target');
      if(!b || !target || drag || e.button!==0 || !e.isPrimary || b.getAttribute('aria-disabled')==='true' || window.NpInk?.isOpen?.())return;
      b.setPointerCapture(e.pointerId);
      drag={button:b,target,x:e.clientX,y:e.clientY,id:e.pointerId};
    });
    controls.addEventListener('pointermove',move);
    controls.addEventListener('pointerup',e=>{
      if(!drag || e.pointerId!==drag.id)return;
      move(e);
      const {button,ghost,inside,target}=drag;
      clear();
      if(!ghost)return;
      // Suppress the native post-drag click, including a cancelled drop.
      // A synthetic activation uses the very same validated button handler.
      const skip=evt=>{if(evt.isTrusted && evt.detail>0)evt.stopImmediatePropagation();};
      button.addEventListener('click',skip,true);
      const release=()=>{button.removeEventListener('click',skip,true);button.removeEventListener('pointerdown',release)};
      button.addEventListener('pointerdown',release);
      setTimeout(release,390);
      if(inside && button.isConnected && target.classList.contains('nme-target'))button.click();
    });
    for(const evt of ['pointercancel','lostpointercapture'])controls.addEventListener(evt,e=>{if(e.pointerId===drag?.id)clear();});
  }

  // Make the two warm-up quantities visible only after the student's prediction.
  function distance(layout,first){
    const original=layout.querySelector('.npe-dial');
    if(!original || original.children.length!==25)return;
    // Keep the ±4 warm-up off the original ±6 problem's scale.
    const ruler=original.cloneNode(true);
    first.querySelector('.npf-reason').before(ruler);
    const center=ruler.children[12];
    const positions=[ruler.children[8],ruler.children[16]];
    first.addEventListener('click',e=>{
      if(!e.target.closest('.npf-answers button'))return;
      const solved=first.dataset.state==='yes';
      ruler.dataset.npgDistance=solved?'both':'right';
      positions.forEach((mark,i)=>{
        mark.replaceChildren();
        if(!i && !solved)return;
        const label=node('span','npg-position',i?'9':'1');
        mark.append(label);
        const x=center.offsetLeft+center.offsetWidth/2-(mark.offsetLeft+mark.offsetWidth/2);
        animate(label,[{transform:'translateX(calc(-50% + '+x+'px))',opacity:.1},
          {transform:'translateX(-50%)',opacity:1}],530);
      });
    });
  }

  // The warm-up shows 10 equal portions. Leave the final split to the learner.
  function shares(first){
    const medal=first.querySelector('.npf-medal');
    if(!medal)return;
    const arcs=Array.from({length:10},(_,i)=>
      '<circle cx="60" cy="60" r="46" pathLength="100" transform="rotate('+(-88+i*36)+' 60 60)" stroke-dasharray="9 91" style="--part:'+i+'"/>').join('');
    const badge=node('div','npg-parts');
    badge.setAttribute('aria-hidden','true');
    badge.innerHTML='<svg viewBox="0 0 120 120" fill="none" stroke-width="10">'+arcs+'</svg>';
    const value=node('span','','100%');badge.append(value);
    medal.replaceWith(badge);
    first.addEventListener('click',e=>{
      if(!e.target.closest('.npf-answers button'))return;
      value.textContent=first.dataset.state==='yes'?'40%':'?';
      animate(value,[{opacity:.2,scale:'.8'},{opacity:1,scale:'1'}],350);
    });
  }

  // On a small screen, the picture remains available on demand while the
  // numerical choices can be compared without scrolling past a full illustration.
  function tuck(layout){
    const bins=layout.querySelector('.npe-bins');
    if(!bins)return;
    const toggle=node('button','npg-picture','Show both tubs');
    toggle.type='button';toggle.setAttribute('aria-expanded','false');
    bins.before(toggle);
    toggle.onclick=()=>{
      const show=toggle.getAttribute('aria-expanded')==='false';
      toggle.setAttribute('aria-expanded',String(show));
      toggle.textContent=show?'Hide the illustration':'Show both tubs';
    };
  }
  const seen=new WeakSet();
  function balance(view){
    const art=view.querySelector('.npo-art'),plate=view.querySelector('.npo-ops');
    const note=view.querySelector('.npo-note');
    const places={left:[129,173],right:[471,173],both:[300,58]};
    const spots={};
    const project=(x,y)=>new DOMPoint(x,y).matrixTransform(art.getScreenCTM());
    const localPoint=(x,y)=>new DOMPoint(x,y).matrixTransform(art.getScreenCTM().inverse());
    for(const [name,[x,y]] of Object.entries(places)){
      const spot=node('span','npo-zone',name);
      spot.setAttribute('aria-hidden','true');
      spot.dataset.place=name;
      view.append(spot);
      spots[name]=spot;
    }
    function position(){
      const box=view.getBoundingClientRect();
      for(const [name,[x,y]] of Object.entries(places)){
        const pos=project(x,y),spot=spots[name];
        spot.style.left=pos.x-box.left+'px';
        spot.style.top=pos.y-box.top+'px';
        spot.style.width=project(x+(name==='both'?112:188),0).x-pos.x+'px';
        spot.style.height=project(0,y+(name==='both'?107:138)).y-pos.y+'px';
      }
    }
    function token(html){
      const bead=node('span','npo-bead');
      bead.setAttribute('aria-hidden','true');
      bead.innerHTML=html;
      view.append(bead);
      return bead;
    }
    let drag=null;
    plate.addEventListener('pointerdown',e=>{
      const button=e.target.closest('button');
      if(!button||button.disabled||drag||e.button!==0||!e.isPrimary||view.dataset.state==='done'||window.NpInk?.isOpen?.())return;
      button.setPointerCapture(e.pointerId);
      drag={button,id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    function track(e){
      if(e.pointerId!==drag?.id)return;
      const {clientX:x,clientY:y}=e;
      if(!drag.bead&&Math.hypot(drag.x-x,drag.y-y)<7)return;
      if(!drag.bead){
        drag.bead=token(drag.button.innerHTML);
        position();
        view.classList.add('npo-dragging');
      }
      const rect=view.getBoundingClientRect(),p=localPoint(x,y);
      const inside=p.y>=-8&&p.y<=295&&p.x>=-12&&p.x<=612;
      drag.side=inside?p.x<226?'left':p.x>374?'right':'both':null;
      view.dataset.over=drag.side||'';
      drag.bead.style.left=x-rect.left+'px';
      drag.bead.style.top=y-rect.top+'px';
    }
    function clear(){
      drag?.bead?.remove();
      drag=null;
      view.classList.remove('npo-dragging');
      delete view.dataset.over;
    }
    plate.addEventListener('pointermove',track);
    plate.addEventListener('pointerup',e=>{
      if(e.pointerId!==drag?.id)return;
      track(e);
      const {button,bead,side}=drag;
      const origin=bead?.getBoundingClientRect();
      clear();
      if(!bead)return;
      // A drag also synthesizes a trusted click. Cancel that click even when
      // the token was deliberately released outside all valid destinations.
      const skip=event=>{if(event.isTrusted&&event.detail>0)event.stopImmediatePropagation();};
      const done=()=>{button.removeEventListener('click',skip,true);button.removeEventListener('pointerdown',done);};
      button.addEventListener('click',skip,true);
      button.addEventListener('pointerdown',done);
      setTimeout(done,400);
      if(side&&button.isConnected)view.dispatchEvent(new CustomEvent('np-scale-drop',{detail:{button,origin,side}}));
    });
    for(const evt of ['pointercancel','lostpointercapture'])plate.addEventListener(evt,e=>{if(e.pointerId===drag?.id)clear();});
    view.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){clear();e.stopPropagation();}});
    view.addEventListener('np-scale-update',({detail:d})=>{
      view.toggleAttribute('data-calm',!canMove());
      if(d.moves && innerWidth<=800)requestAnimationFrame(()=>{
        if(!plate.isConnected)return;
        const stage=view.closest('.np-cm-slide-stage');
        if(!stage)return;
        const gap=plate.getBoundingClientRect().bottom+12-stage.getBoundingClientRect().bottom;
        if(gap>0)stage.scrollBy({top:gap,behavior:'instant'});
      });
      if(d.attempt)animate(note,[{opacity:.3},{opacity:1}],280);
    });
    view.toggleAttribute('data-calm',!canMove());
    view.addEventListener('np-scale-move',({detail:{op,side,origin}})=>{
      if(!canMove())return;
      const rect=view.getBoundingClientRect();
      const x0=origin.left+origin.width/2-rect.left,y0=origin.top+origin.height/2-rect.top;
      for(const name of side==='both'?['left','right']:[side]){
        const bead=token(op.label);
        bead.classList.add('npo-inflight');
        const target=project(places[name][0],109);
        const dx=target.x-rect.left-x0,dy=target.y-rect.top-y0;
        bead.style.left=x0+'px';
        bead.style.top=y0+'px';
        const frame=(x,y,k,opacity)=>({transform:'translate(-50%, -50%) translate('+x+'px,'+y+'px) scale('+k+')',opacity});
        const animation=animate(bead,[frame(0,0,.72,.1),{...frame(.65*dx,.65*dy-22,1,1),offset:.35},
          {...frame(dx,dy,1,1),offset:.64},frame(dx,dy-7,.72,0)],770);
        if(animation)animation.onfinish=animation.oncancel=()=>bead.remove();else bead.remove();
      }
    });
  }
  function clock(view){
    const note=view.querySelector('.npo-note');
    view.addEventListener('np-time-update',({detail:{t,initial,rate,goal,base}})=>{
      const target=(initial-goal)/rate;
      queueMicrotask(()=>{
        if(t>base && t<=target)note.textContent=t+' total hours. '+t+' − '+base+' = '+(t-base)+' more hour'+(t-base===1?'':'s')+' since the first check.';
        if(t>target)note.textContent=((t-target)*rate).toLocaleString('en-US')+' bushels below target. Move back an hour to restore '+rate+'.';
      });
    });
  }
  function intersections(layout){
    const plot=layout.querySelector('.fg-plot'),copy=layout.querySelector('.folio-copy');
    const m=layout.querySelector('[data-coeff="m"]'),b=layout.querySelector('[data-coeff="b"]');
    if(!plot||!copy||!m||!b)return;
    let last=m.value+':'+b.value;
    new MutationObserver(()=>{
      const next=m.value+':'+b.value;
      if(next===last || plot.dataset.kind==='moving')return;
      last=next;
      const gap=Math.abs(+b.value-3);
      window.MathJax?.typesetClear?.([copy]);
      copy.textContent=+m.value===2
        ? gap?'Equal slopes. The vertical gap stays '+gap+' unit'+(gap===1?'':'s')+'. Which intercept closes it?'
          :'The slopes and intercepts match. Every point on one line is on the other.'
        : gap?'Different slopes give one crossing. Read the first coordinate to find x.'
          :'Both start at (0, 3) but tilt differently. What is the first coordinate?';
    }).observe(plot,{attributes:true,attributeFilter:['data-kind']});
  }
  function discounts(layout){
    const panel=layout.querySelector('.folio-text .folio-panel');
    if(!panel||!layout.querySelector('.npp-view'))return;
    const trial=node('details','npg-discount');
    const title=node('summary','','Try the same discounts on $50');
    const q=node('div','npg-base');
    q.append(node('span','','How much does the second discount take off?'));
    const why=node('div','npg-discount-note');
    why.setAttribute('role','status');
    for(const amount of [10,6]){
      const button=node('button','','$'+amount);
      button.type='button';button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        for(const item of q.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===button));
        why.textContent=amount===10?'$10 is 20% of the original $50. After 40% off, the new price is $30. Try 20% of $30.':
          'Exactly. 20% of $30 is $6. That leaves $24, half the final price in the model.';
        why.scrollIntoView({block:'nearest'});
      };
      q.append(button);
    }
    trial.append(title,q,why);
    trial.ontoggle=()=>{if(trial.open)trial.scrollIntoView({block:'nearest'});};
    const strip=panel.querySelector('.npa-strip');
    if(strip)strip.before(trial);else panel.append(trial);
  }
  function decorate(){
    const layout=body.querySelector('.folio-layout');
    if(!layout || seen.has(layout))return;
    seen.add(layout);
    const n=Number(root.dataset.s11),first=layout.querySelector('.npf-first');
    const machine=layout.querySelector('.nme-instrument');
    if(machine)reverse(machine);
    const model=layout.querySelector('.npo');
    if(model&&n===3)balance(model);
    if(model&&n===13)clock(model);
    if(n===7)intersections(layout);
    if(n===17)discounts(layout);
    if(first && n===25)distance(layout,first);
    if(n===27){if(first)shares(first);tuck(layout);}
    if([3,11,13,14,16,23].includes(n)){
      // Preserve the author's original space when replacing a manual title break.
      const br=layout.querySelector('.folio-title br');
      if(br)br.before(document.createTextNode(' '));
    }
  }
  new MutationObserver(decorate).observe(body,{childList:true});
  decorate();
})();
