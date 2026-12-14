/* One travelling optical highlight. The lens sits behind the active link;
   text, math, hit targets, diagrams, and teacher ink never pass through it. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"],[data-cm-viewer][data-u1]');
  const nav=root?.querySelector('.np-units');
  if(!nav)return;
  const html=document.documentElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const clear=matchMedia('(prefers-reduced-transparency: reduce)');
  const key='np.sat11.glass';
  let enabled=true,raf=0,hover=null;
  try { enabled=localStorage.getItem(key)!=='off'; } catch{}
  const controls=root.querySelector('.folio-pop');
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='npg-switch';
  controls.append(toggle);
  const lens=document.createElement('span');lens.className='npg-lens';lens.setAttribute('aria-hidden','true');
  nav.prepend(lens);
  // A rounded optical field. RG encodes the two components of the surface
  // normal. Its centre stays still and its rim displaces the blurred backdrop.
  function field(){
    const c=document.createElement('canvas'),w=192,h=72;
    c.width=w;c.height=h;
    const ctx=c.getContext('2d');
    if(!ctx)return;
    const a=ctx.createImageData(w,h),r=h/2;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x<r?x-r:x>w-r?x-w+r:0,dy=y-r,d=Math.hypot(dx,dy)||1;
      const p=Math.max(0,Math.min(1,(r-d)/15));
      const f=105*Math.sin(p*Math.PI)/d,j=(y*w+x)*4;
      a.data[j]=128-dx*f;a.data[j+1]=128-dy*f;a.data[j+2]=128;a.data[j+3]=255;
    }
    ctx.putImageData(a,0,0);
    const ns='http://www.w3.org/2000/svg',s=document.createElementNS(ns,'svg');
    s.setAttribute('width',0);s.setAttribute('height',0);s.style.position='absolute';s.style.pointerEvents='none';s.setAttribute('aria-hidden','true');
    s.innerHTML='<defs><filter id="npg-refract" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage width="100%" height="100%" preserveAspectRatio="none" result="normal"/><feDisplacementMap in="SourceGraphic" in2="normal" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter></defs>';
    s.querySelector('feImage').setAttribute('href',c.toDataURL());root.append(s);
  }
  if(CSS.supports('backdrop-filter','url("#npg-refract")')&&!clear.matches)field();
  function size(){
    const selected=nav.querySelector('[aria-current=location]');
    if(!selected||!nav.clientWidth){lens.hidden=true;return;}
    const a=selected.getBoundingClientRect(),b=nav.getBoundingClientRect();
    if(!a.width||!a.height){lens.hidden=true;return;}
    lens.style.width=(a.width+2)+'px';
    lens.style.transform='translate3d('+(a.left-b.left-2)+'px,0,0)';
    lens.hidden=false;
  }
  function update(){
    cancelAnimationFrame(raf);raf=requestAnimationFrame(size);
  }
  function paint(){
    const on=enabled&&!clear.matches;
    root.dataset.optics=on?'glass':'plain';
    toggle.textContent='Liquid glass  ·  '+(on?'On':'Off');
    toggle.disabled=clear.matches;
    toggle.setAttribute('aria-pressed',String(on));
    update();
  }
  toggle.onclick=()=>{
    enabled=!enabled;
    try{localStorage.setItem(key,enabled?'on':'off');}catch{}
    paint();
  };
  clear.addEventListener?.('change',paint);
  if(window.ResizeObserver){
    const resize=new ResizeObserver(update);resize.observe(nav);
    for(const btn of nav.querySelectorAll('button'))resize.observe(btn);
  }
  let sheen=0,x=0,y=0;
  root.addEventListener('pointermove',e=>{
    if(motion.matches||!enabled||clear.matches||e.pointerType!=='mouse'||e.buttons)return;
    const next=e.target.closest('.np-units,.nt-actions,.npr-band,.npr-item,.npr-reverse,.s11-stop,.folio-flip [data-cm-next],.np-cm-ink-rail,.npa-sky');
    if(hover!==next){hover?.style.removeProperty('--shine-x');hover?.style.removeProperty('--shine-y');hover=next;}
    if(!next)return;
    x=e.clientX;y=e.clientY;
    if(!sheen)sheen=requestAnimationFrame(()=>{
      sheen=0;if(!hover?.isConnected)return;
      const r=hover.getBoundingClientRect();
      hover.style.setProperty('--shine-x',Math.round(x-r.x)+'px');
      hover.style.setProperty('--shine-y',Math.round(y-r.y)+'px');
    });
  },{passive:true});
  root.addEventListener('click',e=>{
    if(!enabled||motion.matches||clear.matches||e.detail===0)return;
    const b=e.target.closest('.np-unit-link,.npr-level,.npr-open,.nt-actions button,.npr-start,.npr-branch,.npc-part');
    if(b)b.animate([{scale:'1'},{scale:'.94 1.04',offset:.32},{scale:'1.03 .99',offset:.66},{scale:'1'}],{duration:310,easing:'ease-out'});
  });
  window.addEventListener('resize',update,{passive:true});
  document.fonts?.ready.then(update);
  window.NPLens={update};paint();
})();
