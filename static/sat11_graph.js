/* A single coordinate transform for the grid, both functions and the locator.
 * Fractions are reduced from the integer coefficients before formatting. */
(() => {
  const number=n=>String(n).replace('-','−');
  function fraction(n,d=1) {
    const gcd=(a,b)=>b?gcd(b,a%b):a;
    const g=gcd(Math.abs(n),Math.abs(d));
    const sign=n*d<0?'−':'';
    n=Math.abs(n/g);d=Math.abs(d/g);
    return sign+(d===1?String(n):`<span class="fg-frac" aria-label="${n} over ${d}"><span>${n}</span><span>${d}</span></span>`);
  }
  function term(m){return !m?'':(m===1?'':m===-1?'−':number(m))+'<i>x</i>';}
  const range=(title,sym,min,max,initial)=>`<label class="fg-range">
    <span>${title}<span class="fg-help" aria-hidden="true">${sym==='m'?'Drag ring to tilt':'Drag line to shift'}</span></span><span class="fg-value"><i>${sym}</i> = <output data-num="${sym}"></output></span>
    <input aria-label="${title}" type="range" data-coeff="${sym}" min="${min}" max="${max}" value="${initial}" step="1"></label>`;
  window.NPGraph=(left,right)=>{
    const tools=document.createElement('div');
    tools.className='fg-tools';
    tools.innerHTML=`<div class="fg-selector" role="group" aria-label="Try a pair of lines">
      ${['Cross','Parallel','Overlap'].map((n,j)=>`<button type="button" data-action="${n.toLowerCase()}">
        <svg viewBox="0 0 26 24" aria-hidden="true"><path d="M4 20 20 4" stroke="var(--fg-fixed)"/><path d="${['M4 4 20 20','M12 20 24 8','M4 20 20 4'][j]}" stroke="var(--fg-moving)" ${j===2?'stroke-dasharray="3,5"':''}/></svg>${n}</button>`).join('')}
    </div>
    ${range('Slope','m',-2,4,-1)}
    ${range('Intercept','b',1,5,1)}`;
    left.append(tools);
    right.classList.add('fg-panel');
    right.innerHTML=`<div class="fg-plot">
      <div class="fg-legend"><span><i>y</i> = 2<i>x</i> + 3</span><span data-equation></span></div>
      <svg class="fg-graph" viewBox="0 0 580 390" role="img" preserveAspectRatio="xMidYMid meet">
        <g data-grid></g>
        <g data-guide></g>
        <path data-fixed fill="none" stroke="var(--fg-fixed)" stroke-width="4.6"/>
        <path data-moving fill="none" stroke="var(--fg-moving)" stroke-width="4.6"/>
        <g data-pen="fixed" color="var(--fg-fixed)"></g>
        <g data-pen="moving" color="var(--fg-moving)"></g>
        <g data-intersection></g>
        <g data-locus></g>
        <path data-line-hit stroke="transparent" stroke-width="36" fill="none"/>
        <g data-handle>
          <circle r="22" fill="transparent"/>
          <circle r="13" fill="white" class="fg-rim"/>
          <circle r="9" fill="#fffaf0" stroke="var(--fg-moving)" stroke-width="4"/>
          <circle r="2.4" fill="var(--fg-moving)"/>
        </g>
      </svg>
      <div class="fg-coordinate" aria-hidden="true"></div>
    </div><div class="fg-proof" role="status"></div>`;
    const find=s=>right.querySelector(s);
    const slope=tools.querySelector('[data-coeff=m]'),intercept=tools.querySelector('[data-coeff=b]');
    const graph=find('.fg-graph'),plot=find('.fg-plot'),buttons=tools.querySelectorAll('button');
    const fixed=find('[data-fixed]'),moving=find('[data-moving]'),hit=find('[data-line-hit]');
    const handle=find('[data-handle]'),arc=find('[data-guide]'),dot=find('[data-intersection]');
    const point=find('[data-locus]'),bubble=find('.fg-coordinate'),proof=find('.fg-proof');
    const pens=Array.from(graph.querySelectorAll('[data-pen]'));
    for(const pen of pens) pen.innerHTML='<circle r="14" fill="currentColor" opacity=".12"/><circle r="8.5" fill="currentColor" opacity=".26"/><circle r="4.2" stroke="currentColor" stroke-width="2.6" fill="white"/>';
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
    const mix=(a,b,t)=>a+(b-a)*t;
    let w,h,k,ox,oy,frame=0,rendered,drag,started=false,entering=false;
    const X=x=>ox+x*k, Y=y=>oy-y*k;
    function axes() {
      w=plot.clientWidth;h=plot.clientHeight;
      k=Math.min((h-20)/10.5,w/10.6);
      ox=w/2;oy=h/2+3*k;
      graph.setAttribute('viewBox',`0 0 ${w} ${h}`);
      let lines='',ticks='';
      for(let x=-Math.floor(ox/k);x<=Math.floor(ox/k);x++) {
        lines+=`M${X(x)} 0V${h}`;
        if(x && x%2===0 && X(x)>18&&X(x)<w-18)ticks+=`<text x="${X(x)}" y="${oy+21}" text-anchor="middle">${number(x)}</text>`;
      }
      for(let y=-2;y<=9;y++) {
        lines+=`M0 ${Y(y)}H${w}`;
        if(y && y%2===0 && Y(y)<h-8&&Y(y)>14)ticks+=`<text x="${ox-12}" y="${Y(y)+4}" text-anchor="end">${number(y)}</text>`;
      }
      find('[data-grid]').innerHTML=`<path d="${lines}" fill="none" stroke="#e4deed"/>
        <path d="M0 ${oy}H${w-7}m-5 -4 5 4 -5 4 M${ox} ${h}V7l-4 5m4 -5 4 5" fill="none" stroke="#857b98" stroke-width="1.35"/>
        <g fill="#726683" font-size="12" font-weight="500">${ticks}</g>
        <g font-family="Georgia,serif" font-style="italic" fill="#51446a" font-size="17">
        <text x="${w-24}" y="${oy-9}">x</text><text x="${ox+10}" y="22">y</text></g>`;
    }

    // Clip against the actual viewport before tracing. A near-vertical line
    // should take the same amount of time to draw as a horizontal one.
    function segment(m,b,t=1,pen=null) {
      const v=Y(b),pad=6;
      let l=-pad,r=w+pad;
      if(m) {
        const e=ox+(v+pad)/m, f=ox+(v-h-pad)/m;
        l=Math.max(l,Math.min(e,f)); r=Math.min(r,Math.max(e,f));
      }
      const end=mix(l,r,t);
      if(pen){
        pen.style.opacity=String(clamp(9*Math.min(t,1-t),0,1));
        pen.setAttribute('transform',`translate(${end} ${v-m*(end-ox)})`);
      }
      return `M${l} ${v-m*(l-ox)}L${end} ${v-m*(end-ox)}`;
    }
    function state() {
      const m=Number(slope.value),b=Number(intercept.value);
      const a=2-m,c=b-3,kind=a?'cross':c?'parallel':'overlap';
      const angle=Math.atan(m);
      // The handle rotates on a circle centred at the y-intercept. Move
      // it radially if it would cover the point being taught.
      let radius=3.08;
      if(a && Math.abs((c/a)*Math.hypot(1,m)-radius)<1) radius=m>1?4.27:1.72;
      return {m,b,a,c,kind,angle,radius:radius*k};
    }
    function write(s) {
      const {m,b,a,c,kind}=s;
      for(const input of [slope,intercept]) {
        tools.querySelector('[data-num='+input.dataset.coeff+']').textContent=number(input.value);
        input.style.setProperty('--fill', ((input.value-input.min)/(input.max-input.min)*100)+'%');
      }
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.action===kind)));
      find('[data-equation]').innerHTML='<i>y</i> = '+(m?term(m)+' + ':'')+b;
      let title,solution;
      if (a) {
        bubble.innerHTML=`<span>(</span>${fraction(c,a)}<span>,</span> ${fraction(2*c+3*a,a)}<span>)</span>`;
        title='One solution';
        solution=term(a)+' = '+number(c)+'<span class="fg-implies">→</span><i>x</i> = '+fraction(c,a);
        graph.setAttribute('aria-label','The two lines intersect at x equal to '+c*Math.sign(a)+' divided by '+Math.abs(a)+'.');
      } else {
        title=c?'No solution':'Infinitely many solutions';
        solution=c?'3 ≠ '+b:'3 = 3';
        graph.setAttribute('aria-label',c?'The lines are parallel.':'The two lines coincide.');
      }
      proof.innerHTML=`<strong>${title}</strong><div>${solution}</div>`;
      if (!motion.matches && !drag) proof.animate([{opacity:.4},{opacity:1}],{duration:230});
    }
    function draw(s,t=1) {
      rendered=s;
      const x=ox+s.radius*Math.cos(s.angle),y=Y(s.b)-s.radius*Math.sin(s.angle);
      const d=segment(s.m,s.b,t,pens[1]);
      moving.setAttribute('d',d);
      hit.setAttribute('d',segment(s.m,s.b));
      handle.setAttribute('transform',`translate(${x} ${y})`);
      if(drag?.tilt) arc.setAttribute('transform',`translate(${ox} ${Y(s.b)})`);
    }

    // Pick an open quadrant, keeping the exact fractional label away from
    // both lines, the movable handle and the legend on narrow screens.
    function label(s,x,y) {
      bubble.hidden=false;
      const bw=bubble.offsetWidth,bh=bubble.offsetHeight;
      const side=x<ox?-1:1;
      const goldX=ox+s.radius*Math.cos(s.angle),goldY=Y(s.b)-s.radius*Math.sin(s.angle);
      const legend=find('.fg-legend');
      const lw=legend.offsetLeft+legend.offsetWidth,lh=legend.offsetTop+legend.offsetHeight;
      let best=Infinity;
      for(const [dx,dy] of [[side,0],[-side,0],[0,-1],[0,1],[side,1],[side,-1],[-side,1],[-side,-1]]) {
        const u=clamp(x+dx*(bw/2+18),bw/2+6,w-bw/2-6);
        const v=clamp(y+dy*(bh/2+18),bh/2+5,h-bh/2-5);
        const near=(px,py,r)=>Math.abs(px-u)<bw/2+r && Math.abs(py-v)<bh/2+r;
        const cut=m=>Math.abs(v-y+m*(u-x))<bh/2+Math.abs(m)*bw/2+4;
        const cost=(near(x,y,10)?500:0)+(near(goldX,goldY,13)?200:0)+
          (u-bw/2<lw+4&&v-bh/2<lh+4?100:0)+(near(x,oy,4)?16:0)+
          (cut(2)?10:0)+(cut(s.m)?8:0)+(Math.abs(u-ox)<bw/2?2:0)+
          (Math.abs(v-oy)<bh/2?3:0)+Math.hypot(x-u,y-v)/100;
        if(cost<best) {
          best=cost;
          bubble.style.left=(u-bw/2)+'px';bubble.style.top=(v-bh/2)+'px';
        }
      }
    }
    function mark(s,animate) {
      const {a,b,c,kind}=s;
      plot.dataset.kind=kind;
      handle.style.opacity='1';
      if (a) {
        const px=X(c/a),py=Y(2*c/a+3);
        const scale=k<30?.83:1;
        dot.innerHTML=`<path d="M${px} ${py}V${oy}" fill="none" stroke="#6138a1" stroke-width="1.6" stroke-dasharray="3 4"/>
          <circle cx="${px}" cy="${py}" r="${14*scale}" fill="#6938c6" opacity=".14"/>
          <circle class="fg-ripple" cx="${px}" cy="${py}" r="7" fill="none" stroke="#7849dc" stroke-width="1.3"/>
          ${Math.abs(py-oy)>10?`<circle cx="${px}" cy="${oy}" r="3.8" fill="#6938c6" stroke="white" stroke-width="1.5"/>`:''}
          <circle cx="${px}" cy="${py}" r="${7.6*scale}" fill="#291648" stroke="white" stroke-width="2.8"/>`;
        label(s,px,py);
        if(animate){
          dot.querySelector('.fg-ripple').animate([{r:'7px',opacity:.95},{r:'27px',opacity:0}],{duration:780,easing:'ease-out'});
          bubble.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'});
        }
      } else if (kind==='parallel') {
        // Aligned chevrons have the same orientation at the same height.
        point.innerHTML=[3,b].map((p,i)=>`<path d="M-6 -5L0 0 -6 5" transform="translate(${X((5.8-p)/2)} ${Y(5.8)}) rotate(-63.435)" fill="none" stroke="var(${i?'--fg-moving':'--fg-fixed'})" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
      } else {
        moving.setAttribute('stroke-dasharray','10 10');
        // A sequence of shared points spans the *same* line.
        point.innerHTML=[-2,-1,0,1,2].map(n=>`<circle cx="${X(n)}" cy="${Y(2*n+3)}" r="5.3" fill="white" stroke="#6035bd" stroke-width="2.6"/>`).join('');
      }
      if(animate) highlightLocus();
    }
    function highlightLocus() {
      if(motion.matches || !point.children.length)return;
      const overlap=plot.dataset.kind==='overlap';
      if(overlap) {
        // Travel by a whole number of dash periods so the strip settles
        // with no displacement when the animation ends.
        moving.animate([{strokeDashoffset:'0'},{strokeDashoffset:'-60'}],
          {duration:790,easing:'cubic-bezier(.22,.76,.21,1)'});
      }
      Array.from(point.children).forEach((el,i)=>el.animate(
        overlap?[{r:'4px',opacity:.55},{r:'8px',opacity:1},{r:'5.3px',opacity:1}]:
          [{opacity:0},{opacity:1}],
        {duration:overlap?410:180,delay:82*i,fill:'backwards'}));
    }

    function update(mode) {
      if(!right.isConnected || !plot.clientWidth || !plot.clientHeight)return;
      cancelAnimationFrame(frame);
      const resize=plot.clientWidth!==w || plot.clientHeight!==h;
      if(resize) axes();
      // Plot height can settle again once the fractional proof is typeset.
      const intro=!started || (entering && mode==='resize');
      entering=intro;started=true;
      const s=state(),prior=rendered||s;
      const duration=motion.matches||drag||mode==='direct'?0:intro?940:resize?0:mode==='preset'?480:155;
      write(s);
      dot.replaceChildren();point.replaceChildren();bubble.hidden=true;
      moving.getAnimations().forEach(a=>a.cancel());
      moving.removeAttribute('stroke-dasharray');plot.dataset.kind='moving';
      fixed.setAttribute('d',segment(2,3));
      pens[0].style.opacity='0';
      // Hide only ticks that would be obscured by the handle or crossing.
      const rx=ox+s.radius*Math.cos(s.angle),ry=Y(s.b)-s.radius*Math.sin(s.angle);
      const sx=s.a?X(s.c/s.a):0,sy=s.a?Y(2*s.c/s.a+3):0;
      for(const tick of graph.querySelectorAll('[data-grid] g:first-of-type text')){
        const tx=Number(tick.getAttribute('x'))-(tick.getAttribute('text-anchor')==='end'?4:0);
        const ty=Number(tick.getAttribute('y'))-4;
        const hidden=Math.hypot(tx-rx,ty-ry)<20 || (s.a && Math.hypot(tx-sx,ty-sy)<15);
        tick.setAttribute('opacity',hidden?'0':'1');
      }
      const finish=()=>{
        entering=false;
        fixed.setAttribute('d',segment(2,3,1,pens[0]));draw(s);mark(s,!!duration);frame=0;
      };
      if(!duration){finish();return;}
      const start=performance.now();
      const ease=t=>1-Math.pow(1-clamp(t,0,1),3);
      function tick(now) {
        if(!right.isConnected)return;
        const f=(now-start)/duration;
        if(f>=1){finish();return;}
        if(intro) {
          const trace=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
          fixed.setAttribute('d',segment(2,3,trace(f*1.36),pens[0]));
          draw(s,trace((f-.19)/.81));
          handle.style.opacity=String(clamp((f-.76)*5.5,0,1));
        } else {
          handle.style.opacity='1';
          const t=ease(f);
          const angle=mix(prior.angle,s.angle,t);
          draw({angle,m:Math.tan(angle),b:mix(prior.b,s.b,t),radius:mix(prior.radius,s.radius,t)});
        }
        frame=requestAnimationFrame(tick);
      }
      tick(start);
    }

    // The line translates vertically. The ring turns around (0,b).
    // Follow the original grip even when the student starts on its edge.
    function position(e) {
      return new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.getScreenCTM().inverse());
    }
    function grab(e) {
      if(!e.isPrimary||e.button!==0||drag||!started)return;
      e.preventDefault();
      const tilt=handle.contains(e.target),p=position(e),s=state();
      drag={id:e.pointerId,tilt,p,s};
      graph.setPointerCapture(e.pointerId);
      plot.dataset.drag=tilt?'tilt':'shift';
      tools.dataset.drag=tilt?'tilt':'shift';
      if(tilt) {
        const r=3.08*k;
        const at=m=>`${r*Math.cos(Math.atan(m))} ${-r*Math.sin(Math.atan(m))}`;
        arc.innerHTML=`<path d="M${at(-2)} A${r} ${r} 0 0 0 ${at(4)}" fill="none" stroke="#b28443" stroke-width="1.5" stroke-dasharray="2 3"/>
          ${[-2,-1,0,1,2,3,4].map(m=>`<circle transform="translate(${at(m)})" r="3.5" stroke="#aa6821" fill="white"/>`).join('')}`;
      } else {
        arc.innerHTML=[1,2,3,4,5].map(n=>`<circle cx="${ox}" cy="${Y(n)}" r="4" fill="white" stroke="#b27f3b"/>`).join('');
      }
      update('direct');
    }
    function move(e) {
      if(!drag || e.pointerId!==drag.id)return;
      const p=position(e),{s,tilt}=drag;
      const dx=p.x-drag.p.x,dy=p.y-drag.p.y;
      if(tilt) {
        const x=s.radius*Math.cos(s.angle)+dx,y=s.radius*Math.sin(s.angle)-dy;
        const desired=clamp(Math.round(y/Math.max(1,x)),-2,4);
        if(Number(slope.value)===desired)return;
        slope.value=desired;
      } else {
        const desired=clamp(s.b+Math.round(-dy/k),1,5);
        if(Number(intercept.value)===desired)return;
        intercept.value=desired;
      }
      update('direct');
    }
    function release(e) {
      if(!drag||drag.id!==e.pointerId)return;
      drag=null;
      delete plot.dataset.drag;delete tools.dataset.drag;
      arc.replaceChildren();arc.removeAttribute('transform');
      if(graph.hasPointerCapture(e.pointerId))graph.releasePointerCapture(e.pointerId);
      if(e.type==='pointerup')highlightLocus();
    }
    handle.addEventListener('pointerdown',grab);
    hit.addEventListener('pointerdown',grab);
    graph.addEventListener('pointermove',move);
    for(const ev of ['lostpointercapture','pointerup','pointercancel'])graph.addEventListener(ev,release);

    const presets={cross:[-1,1],parallel:[2,1],overlap:[2,3]};
    buttons.forEach(btn=>btn.onclick=()=>{
      [slope.value,intercept.value]=presets[btn.dataset.action];update('preset');
    });
    tools.addEventListener('input',()=>update('slider'));
    function checkSize(){
      if(plot.clientWidth!==w||plot.clientHeight!==h)update('resize');
    }
    const watcher=new ResizeObserver(checkSize);
    watcher.observe(plot);
    document.addEventListener('np-cm-slide-rendered',function off(){
      if(right.isConnected)return;
      cancelAnimationFrame(frame);watcher.disconnect();
      document.removeEventListener('np-cm-slide-rendered',off);
    });
    requestAnimationFrame(checkSize);
  };
})();
