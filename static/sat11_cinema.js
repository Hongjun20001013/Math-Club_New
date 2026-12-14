/* Motion for the SAT reader. The lesson controller remains the only owner
   of navigation, state, grading and sync. The snapshot holds no live inputs. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"],[data-cm-viewer][data-u1]');
  if(!root)return;
  const html=document.documentElement;
  const q=(s,p=root)=>p.querySelector(s);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const key='np.sat11.transition';
  const modes=['Cinema','Soft','Off'];
  let mode=0,flight=null,token=0,stamp=-Infinity;
  try{mode=Math.max(0,modes.indexOf(localStorage.getItem(key)));}catch{}
  const star=q('[data-page="29"]');
  if(star&&!window.UnitReader){
    star.title='29 · Mastery check';
    star.setAttribute('aria-label','Slide 29, Mastery check');
    const old=q('[data-cm-index="29"]');
    if(old){
      const texts=document.createTreeWalker(old,NodeFilter.SHOW_TEXT);
      for(let t=texts.nextNode();t;t=texts.nextNode())t.nodeValue=t.nodeValue.replace('Before you divide','Mastery check');
    }
  }
  const menu=document.createElement('button');
  menu.type='button';
  const preference=()=>{
    menu.disabled=reduce.matches;
    menu.textContent='Slide motion  ·  '+(reduce.matches?'Off':modes[mode]);
    menu.title=reduce.matches?'Motion reduced by system settings':'Switch to '+modes[(mode+1)%3];
  };
  menu.onclick=()=>{
    mode=(mode+1)%3;
    try{localStorage.setItem(key,modes[mode]);}catch{}
    preference();
  };
  preference();
  q('.folio-pop').append(menu);
  reduce.addEventListener('change',()=>{preference();flight?.skipTransition?.();if(flight?.local)clear();});
  const reduced=()=>reduce.matches||mode===2;
  const teaching=()=>root.matches('.is-classroom-live,.is-focus-mode')||window.NpInk?.isOpen?.();
  const seams=new Map();
  // The edge of each sheet follows the same cubic curve as the page mask.
  // Static vector light paths ride on a single composited surface.
  function glass(style){
    if(seams.has(style))return seams.get(style);
    const deep=style==='chapter';
    const span=deep?1:.38;
    const sheet=(a,b,c,d)=>'M'+(570+a*span)+' -8 C'+(560+b*span)+' 330 '+(440+c*span)+' 310 '+(430+d*span)+' 648';
    const reverse=(a,b,c,d)=>'L'+(430+d*span)+' 648 C'+(440+c*span)+' 310 '+(560+b*span)+' 330 '+(570+a*span)+' -8 Z';
    const band=(a,b,fill,opacity=1)=>`<path d="${sheet(...a)+reverse(...b)}" fill="url(#npc-${fill})" opacity="${opacity}"/>`;
    const line=(p,color,w,opacity)=>`<path d="${sheet(...p)}" stroke="${color}" stroke-width="${w}" fill="none" opacity="${opacity}"/>`;
    let paths='';
    for(let i=0;i<31;i++){
      const t=i/30;
      paths+=line([-215+236*t,158-150*t,-47+38*t,-138+161*t],i%5?'#cab4ff':'#ffe0ac',i%5?.48:1.1,.08+.5*t*t);
      paths+=line([195-158*t,-182+184*t,182-164*t,85-101*t],i%6?'#fff3ff':'#f8c972',i%6?.52:1,.08+.36*t);
    }
    let flares='';
    for(let i=0;i<37;i++){
      const t=(i*.6180339)%1, u=1-t,y=-8*u**3+990*u*u*t+930*u*t*t+648*t**3;
      const x=570*u**3+1680*u*u*t+1320*u*t*t+430*t**3+span*(i%10===3?0:Math.sin(i*7.19)*121);
      flares+=`<g transform="translate(${x} ${y}) scale(${i%10===3?.9:.048+(i%6)*.025})"><circle r="27" fill="url(#npc-star)"/><path d="M-15 0Q-1 -1 0 -17Q1 -1 15 0Q1 1 0 17Q-1 1 -15 0" fill="white"/></g>`;
    }
    const svg=`<svg viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true" width="100%" height="100%">
     <defs>
      <linearGradient id="npc-orchid" x1="0" x2=".87" y1="0" y2="1">
        <stop stop-color="#241048"/><stop offset=".24" stop-color="#8052ea"/><stop offset=".43" stop-color="#e4baff"/>
        <stop offset=".5" stop-color="#a677ff"/><stop offset=".62" stop-color="#5130bd"/><stop offset=".8" stop-color="#35165e"/><stop offset="1" stop-color="#ba8dff"/>
      </linearGradient>
      <linearGradient id="npc-ink" x1=".25" x2=".8" y1="1" y2="0">
        <stop stop-color="#311958"/><stop offset=".38" stop-color="#4a248a"/><stop offset=".63" stop-color="#170632"/><stop offset="1" stop-color="#582d9c"/>
      </linearGradient>
      <linearGradient id="npc-gold" x1="0" x2=".95" y1=".89" y2="0">
        <stop stop-color="#fefffb"/><stop offset=".18" stop-color="#efa057"/><stop offset=".44" stop-color="#fff4c3"/>
        <stop offset=".63" stop-color="#fca256"/><stop offset=".81" stop-color="#fffce0"/><stop offset="1" stop-color="#ffb65a"/>
      </linearGradient>
      <radialGradient id="npc-star"><stop stop-color="white"/><stop offset=".15" stop-color="#ffdd98" stop-opacity=".72"/><stop offset="1" stop-color="#f9b76b" stop-opacity="0"/></radialGradient>
     </defs>
     ${band([-136,87,-178,-141],[90,-84,146,164],'orchid',.22)}
     ${band([-102,76,-92,-75],[127,-96,82,83],'orchid',.69)}
     ${band([-92,50,-115,-15],[73,-40,88,89],'ink')}
     ${band([-70,109,-115,-112],[31,-36,84,82],'orchid',.86)}
     ${band([-56,115,-137,-35],[15,-66,89,41],'ink',.92)}
     ${paths}
     ${band([-3,-10,-8,0],[1,1,1,1],'gold')}
     ${line([0,0,0,0],'#fff9db',1.2,1)}
     ${line([-93,50,-115,-15],'#e6d1ff',.9,.86)}
     ${line([77,-40,88,89],'#ffe6ba',.9,.73)}
     ${flares}
    </svg>`;
    seams.set(style,svg);return svg;
  }
  const seamsAt=(x,back)=>{
    const pts=[back?'100% 0':'0 0'];
    for(let i=0;i<=32;i++){
      const t=i/32,u=1-t;
      const left=57*u**3+168*u*u*t+132*u*t*t+43*t**3+x;
      const y=(-8*u**3+990*u*u*t+930*u*t*t+648*t**3)/6.4;
      pts.push(`${(back?100-left:left).toFixed(3)}% ${y.toFixed(3)}%`);
    }
    pts.push(back?'100% 100%':'0 100%');
    return 'polygon('+pts.join(',')+')';
  };
  for(const [name,offset] of [['in',71],['out',-71]]){
    for(const back of [false,true])html.style.setProperty('--np-'+name+(back?'-back':''),seamsAt(offset,back));
  }
  const chapter=n=>window.UnitReader ? window.UnitReader.topic(n) : n<3?0:n<6?1:n<13?2:n<18?3:n<29?4:5;
  const paired=new Set(window.UnitReader?.pairs || [9,11,14,16,19,21,23,25,27]);
  function clear(){
    delete html.dataset.npCut;delete html.dataset.npDir;
    root.querySelector('.np-silk')?.remove();
    q('.np-shared')?.classList.remove('np-shared');
    flight=null;
  }
  function pickMath(){
    const node=q('.npe-axis .s11-math,.ua-question .cm-question-stem,.uv-explanation .ua-line:not([hidden]) .ua-calculation,.cm-question-stem .s11-math,.folio-steps .s11-step:not([hidden]) .s11-math');
    const element=node?.querySelector('mjx-container mjx-math')||node;
    if(element && element.getBoundingClientRect().top<innerHeight*.84)element.classList.add('np-shared');
  }
  const entries=new Map(window.UnitReader?.entries || [
    [3, [0,'01','Solve an','equation']],
    [6, [1,'02','Count the','solutions']],
    [13,[2,'03','Build a','model']],
    [18,[3,'04','Mixed','practice']],
    [29,[4,'','Mastery','check']]
  ]);
  // The clock face is cut from continuous strokes. The rim turns separately
  // from the instrument, so inscriptions and the equal sign remain readable.
  const dial=`<svg class="npc-dial" viewBox="-150 -150 300 300" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="npc-foil" x1=".08" y1=".92" x2=".83" y2=".12">
        <stop stop-color="#9c75de" stop-opacity=".36"/><stop offset=".25" stop-color="#fbc16e"/>
        <stop offset=".48" stop-color="#fff1c2"/><stop offset=".66" stop-color="#faacf4"/>
        <stop offset=".87" stop-color="#875bd6"/><stop offset="1" stop-color="#e5bcff"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#npc-foil)" stroke-width=".52">
      <circle r="114" opacity=".54"/><circle r="106" opacity=".42"/>
      <circle r="133" opacity=".29"/><circle r="136" opacity=".23"/>
      <g class="npc-guides">
        <circle r="126" opacity=".36" stroke-width="7" pathLength="720" stroke-dasharray=".56 5.44"/>
        <circle r="125" opacity=".82" stroke-width="13" pathLength="720" stroke-dasharray=".72 29.28"/>
      </g>
      <g class="npc-sweep">
        <circle r="114" stroke-width="1.3" pathLength="360" stroke-dasharray="65 115"/>
        <path d="M-5-114L0-119L5-114L0-109Z M-5 114L0 119L5 114L0 109Z" fill="#ffe3a6" stroke="none"/>
      </g>
      <g class="npc-orbit" opacity=".7">
        <ellipse rx="147" ry="50" transform="rotate(33)" opacity=".6"/>
        <ellipse rx="147" ry="50" transform="rotate(-33)"/>
      </g>
    </g>
  </svg>`;
  let tapped=null;
  root.addEventListener('click',event=>{
    const link=event.target.closest('.np-unit-link[data-to]');
    if(!link)return;
    const icon=link.querySelector('.nj-object')||link;
    tapped={page:Number(link.dataset.to),rect:icon.getBoundingClientRect()};
    setTimeout(()=>{tapped=null;},0);
  },true);
  function interlude(n,draw,id,prev){
    const [i,number,headline,emphasis]=entries.get(n);
    const graphic=window.UnitReader?.icon(i)||window.NPJourney?.instrument?.(i);
    if(!graphic)return draw();
    const header=tapped?.page===n?tapped.rect:null;
    const map=!header && prev===2?q('.nj-map'):null;
    const origin=map && q(`[data-cm-jump-section="${n}"] .nj-scene svg`,map);
    const from=origin?.getBoundingClientRect();
    const mapRect=map?.getBoundingClientRect();
    const stage=q('.np-cm-slide-stage');
    const anchor=stage?.getBoundingClientRect();
    const take=from?.width>0 && from.top<anchor?.bottom && from.bottom>anchor?.top;
    if(!anchor?.width||anchor.height<95)return draw();
    // The following section may switch to a compact header and slide padding.
    const oldPadding=take && getComputedStyle(map).padding;
    html.dataset.npCut='instrument';
    const pending=draw();
    if(id!==token)return pending;
    const area=stage.getBoundingClientRect();
    if(!area.width||!area.height){clear();return pending;}
    const layer=document.createElement('div');
    layer.className='npc-interlude';
    layer.setAttribute('aria-hidden','true');layer.inert=true;layer.dataset.model=i;
    const duration=teaching()?960:1050;
    const w=area.width,h=area.height;
    const size=Math.min(w*.77,h*.66,548);
    const y=h*(w<h*.8 ? .391 : .366);
    const source=take?from:header;
    const x0=source?source.left+source.width/2-area.left:w*.5;
    const y0=source?source.top+source.height/2-area.top:h*.48;
    const scale=source?Math.min(source.width,source.height*1.25)/size:.54;
    const set=(k,v)=>layer.style.setProperty('--npc-'+k,String(v));
    layer.style.cssText=`left:${area.x}px;top:${area.y}px;width:${w}px;height:${h}px`;
    set('d',duration+'ms');set('w',size+'px');set('y',y+'px');
    set('ox',x0+'px');set('oy',y0+'px');set('dx',x0-.5*w+'px');set('dy',y0-y+'px');
    set('scale',scale);
    layer.innerHTML=`<div class="npc-cloth"><div class="npc-wash"></div>${dial}</div>
      <div class="npc-model">${graphic}</div>
      <div class="npc-title"><div class="npc-chapter">${number?'Chapter '+number:'Unit '+(root.dataset.algebra||'1.1')}</div>
        <div class="npc-headline">${headline} <em>${emphasis}</em></div></div>`;
    if(n===6&&!window.UnitReader){
      const cross=q('.nj-cross',layer);
      if(cross){
        for(const line of Array.from(cross.children).filter((_,idx)=>idx%2===1)){
          const trace=line.cloneNode(false);
          trace.setAttribute('class','npc-trace');cross.append(trace);
        }
        cross.parentNode.querySelectorAll('circle').forEach(c=>c.classList.add('npc-meet'));
      }
    }
    if(take){
      // The detached map contains no student work. Keep it behind the opening
      // iris for only the first 240 ms. Never keep a second interactive screen.
      const radius=Math.hypot(Math.max(x0,w-x0),Math.max(y0,h-y0))+1;
      // Cap the source texture even on HiDPI projectors. Only its transform
      // expands as far as the most distant corner of the stage.
      const rim=Math.min(radius,960);
      set('radius',radius+'px');set('rim',rim+'px');set('zoom',2*radius/rim);
      const echo=document.createElement('div');
      echo.className='npc-echo';echo.dataset.s11='2';
      echo.style.cssText=`top:${mapRect.top-area.top}px;left:${mapRect.left-area.left}px;width:${mapRect.width}px`;
      origin.querySelector('.nj-instrument')?.setAttribute('visibility','hidden');
      map.classList.remove('nj-intro');
      map.style.padding=oldPadding;
      map.querySelectorAll('[data-cm-jump-section]').forEach(b=>b.removeAttribute('data-cm-jump-section'));
      echo.append(map);layer.prepend(echo);layer.classList.add('npc-shared');
      q('.npc-cloth',layer).insertAdjacentHTML('afterend','<div class="npc-iris"></div>');
    }
    playLayer(layer,id,duration,'npc-finish');
    return pending;
  }
  function playLayer(layer,id,duration,finish){
    root.append(layer);
    const end=()=>{
      if(id!==token)return;
      flight?.skipTransition();clear();
    };
    // Navigation is never held for the animation. A second input discards
    // it before the event reaches any of the normal classroom controls.
    const abort=new AbortController(),opts={capture:true,passive:true,signal:abort.signal};
    const timeout=setTimeout(end,duration+60);
    flight={local:true,instrument:finish==='npc-finish',skipTransition(){
      clearTimeout(timeout);abort.abort();layer.remove();
    }};
    for(const name of ['pointerdown','wheel','keydown','resize','pagehide'])window.addEventListener(name,end,opts);
    document.addEventListener('visibilitychange',end,opts);
    layer.addEventListener('animationend',event=>{
      if(event.animationName===finish)end();
      if(event.animationName==='npc-echo')event.target.remove();
    },opts);
  }
  // Draw immediately for sync and ink. A clipped sheet of light carries
  // the turn without moving the canvas or copying student work.
  function stageTurn(effect,id){
    const area=q('.np-cm-slide-stage')?.getBoundingClientRect();
    if(!area?.width||!area.height){clear();return;}
    const layer=document.createElement('div');
    layer.className='np-local-turn';
    layer.inert=true;
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText=`left:${area.x}px;top:${area.y}px;width:${area.width}px;height:${area.height}px`;
    if(effect!=='soft'){
      const seam=document.createElement('div');
      seam.className='np-silk np-local';
      seam.innerHTML=glass(effect);
      layer.append(seam);
    }
    playLayer(layer,id,900,'np-sheet-finish');
  }
  function replay(n){
    if(mode!==0||reduced()||document.hidden||!entries.has(n)||Number(root.dataset.s11)!==n)return;
    if(flight){flight.skipTransition?.();clear();}
    interlude(n,()=>{},++token,n);
  }
  function route(n,draw){
    const prev=Number(root.dataset.s11);
    // A second sync timestamp for the current page is a refresh, not a turn.
    if(n===prev&&flight?.local)return draw();
    const id=++token;
    const now=performance.now(),rush=now-stamp<(flight?.instrument?400:235);
    if(flight){flight.skipTransition?.();clear();}
    if(n===prev||reduced()||document.hidden)return draw();
    // A link to a chapter opener should have the same entrance as the map.
    if(!prev&&(mode!==0||!entries.has(n)))return draw();
    stamp=now;
    if(!rush && mode===0 && entries.has(n))return interlude(n,draw,id,prev);
    const dir=n<prev?'back':'next';
    const pair=paired.has(Math.min(prev,n))&&Math.abs(n-prev)===1;
    const boundary=chapter(n)!==chapter(prev)||Math.abs(n-prev)>1||prev===1||n===1;
    const effect=rush?'skip':mode===1?'soft':boundary?'chapter':pair?'proof':'turn';
    if(effect==='skip'){html.dataset.npCut='skip';try{return draw();}finally{clear();}}
    html.dataset.npCut=effect;
    html.dataset.npDir=dir;
    if(teaching()||typeof document.startViewTransition!=='function'){
      const pending=draw();
      if(id===token)stageTurn(effect,id);
      return pending;
    }
    const paint=()=>{
      if(id!==token)return;
      const pending=draw();
      if(pair)return Promise.resolve(pending).then(()=>{if(id===token)pickMath();});
      if(effect!=='soft' && effect!=='proof'){
        const overlay=document.createElement('div');
        overlay.className='np-silk';overlay.setAttribute('aria-hidden','true');
        overlay.innerHTML=glass(effect);
        root.append(overlay);
      }
      return pending;
    };
    if(pair)pickMath();
    let rendered=false;
    try{
      const t=document.startViewTransition(()=>{
        if(id!==token)return;
        rendered=true;
        // Bound the wait for MathJax. No network or grading request holds the page.
        const pending=paint();
        if(pending)return Promise.race([pending,new Promise(r=>setTimeout(r,95))]);
      });
      flight=t;
      t.ready.catch(()=>{});
      t.finished.catch(()=>{}).finally(()=>{
        if(id!==token)return;
        clear();
        if(!rendered)draw();
      });
    }catch{
      clear();
      if(!rendered)draw();
    }
  }
  window.NPTurn={route,reduced,replay};
})();
