/* SAT 1.1 • interactive proofs for the three parameter questions.
   Each view stays inside its own host. Only the lesson controls change steps. */
(() => {
  'use strict';
  let serial=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const range=n=>Array.from({length:n},(_,i)=>i);
  const signed=n=>n<0?'−'+Math.abs(n):String(n);
  const frac=(a,b)=>`<span class="nmx-f" role="math" aria-label="${String(a).replace(/<\/?i>/g,'')} over ${b}"><span>${a}</span><span>${b}</span></span>`;
  const span=(x,tone)=>`<span class="nmx-${tone}">${x}</span>`;
  const v=x=>span(x,'lilac'), g=x=>span(x,'sun');
  function pulse(node) {
    if(reduced.matches || !node.isConnected)return;
    node.getAnimations().forEach(a=>a.cancel());
    node.animate([{opacity:.24,transform:'translateY(5px)'},{opacity:1,transform:'none'}],
      {duration:330,easing:'cubic-bezier(.22,.7,.2,1)'});
  }
  function choose(action,val,label,content){
    return `<button type="button" data-nmx="${action}" data-nmx-value="${val}" aria-label="${label}" aria-pressed="false">${content}</button>`;
  }
  function setup(host,n){
    const id='nmx'+(++serial)+'-';
    const main=document.createElement('div');
    main.className='nmx-lab';
    main.dataset.problem=n;
    const stars=range(37).map(j=>`<circle cx="${(307*j+1)%640}" cy="${(131*j+54)%500}" r="${.6+j%4*.28}" opacity="${.18+j%6*.08}"/>`).join('');
    main.innerHTML=`
      <svg class="nmx-sky" aria-hidden="true" viewBox="0 0 640 500" preserveAspectRatio="none">
        <g fill="#ecdfff">${stars}</g>
        <g fill="none" stroke="#dbbefc" stroke-width=".7">
          ${range(10).map(j=>`<path opacity="${.04+.01*j}" d="M-8 ${359+5*j} Q300 ${495+j*9} 685 ${154-13*j}"/>`).join('')}
        </g>
      </svg>
      <div class="nmx-eq"></div>
      <div class="nmx-art"></div>
      <div class="nmx-feedback" role="status" aria-atomic="true"></div>
      <div class="nmx-actions"></div>`;
    host.replaceChildren(main);
    const find=selector=>main.querySelector(selector);
    const art=find('.nmx-art'),eq=find('.nmx-eq'),feedback=find('.nmx-feedback'),actions=find('.nmx-actions');
    const write=(expression,line,success=false)=>{
      eq.innerHTML=expression;feedback.innerHTML=line;
      main.dataset.success=String(success);
      pulse(eq);pulse(feedback);
    };
    const controls=(html,onChoice)=>{
      actions.innerHTML=html;
      actions.addEventListener('click',evt=>{
        const button=evt.target.closest('[data-nmx]');
        if(button)onChoice(button.dataset.nmx,Number(button.dataset.nmxValue));
      });
    };
    const select=(key,value)=>{
      for(const b of actions.querySelectorAll('[data-nmx="'+key+'"]')){
        b.setAttribute('aria-pressed',String(Number(b.dataset.nmxValue)===value));
      }
    };
    return {id,main,art,find,write,controls,select};
  }

  // 20. Coefficients are compared independently of the intercepts.
  function paired({id,art,write,controls,select}){
    let r,q;
    const glass=(i,label)=>{
      const key=id+i;
      return `<div class="nmx-dial">
        <svg aria-hidden="true" viewBox="0 0 250 250">
          <defs>
            <linearGradient id="${key}edge" x1=".12" y1=".1" x2=".88" y2=".9">
              <stop stop-color="#fff9eb"/><stop offset=".22" stop-color="#b370fa"/>
              <stop offset=".42" stop-color="#442170"/><stop offset=".68" stop-color="#f3deff"/>
              <stop offset=".81" stop-color="#9154df"/><stop offset="1" stop-color="#f0c8ff"/>
            </linearGradient>
            <radialGradient id="${key}face" cx=".52" cy=".47" r=".53">
              <stop stop-color="#382056"/><stop offset=".65" stop-color="#230f44"/>
              <stop offset=".81" stop-color="#411a78"/><stop offset=".94" stop-color="#7949b9"/>
              <stop offset="1" stop-color="#331061"/>
            </radialGradient>
            <linearGradient id="${key}glass" x1="0" y1=".2" x2=".43" y2=".9">
              <stop stop-color="#f3dcff" stop-opacity=".25"/><stop offset=".58" stop-color="#9586de" stop-opacity=".03"/>
              <stop offset="1" stop-color="#a377fe" stop-opacity=".42"/>
            </linearGradient>
          </defs>
          <circle cx="125" cy="125" r="119" stroke="#d4b2ff" fill="none" opacity=".27"/>
          <circle cx="125" cy="125" r="111" fill="url(#${key}face)" stroke="url(#${key}edge)" stroke-width="4"/>
          <circle cx="125" cy="125" r="93" fill="none" stroke="#dfc3fc" stroke-width=".85" opacity=".36"/>
          <path d="M21 121A104 104 0 0 1 224 92Q145 170 27 165Z" fill="url(#${key}glass)"/>
          <g class="nmx-ticks">${range(72).map(j=>`<path d="M125 20v${j%6===0?10:4}" transform="rotate(${j*5} 125 125)" stroke="${j%6===0?'#ffda97':'#cfabff'}" stroke-width="${j%6===0?2:1}"/>`).join('')}</g>
          <g class="nmx-halo">
            <circle cx="125" cy="125" r="111" fill="none" stroke="#fddb98" stroke-width="4" pathLength="100" stroke-dasharray="100"/>
            <path d="M125 0L128 11L139 14L128 17L125 28L122 17L111 14L122 11Z" fill="#fff7df"/>
          </g>
        </svg>
        <div class="nmx-face"><div class="nmx-caption">${label}</div><div class="nmx-reading"></div></div>
      </div>`;
    };
    art.innerHTML=glass(0,'Coefficient')+glass(1,'Constant');
    const dials=[...art.children];
    const dial=(i,A,B,matched,known=true)=>{
      const e=dials[i],read=e.querySelector('.nmx-reading');
      const old=read.innerHTML;
      const test=known?(matched?'=':'≠'):'<span class="nmx-check" role="img" aria-label="equals?">=</span>';
      const expression=v(A)+'<span>'+test+'</span>'+g(B);
      e.dataset.match=String(matched);
      read.innerHTML=expression;
      if(old!==read.innerHTML){
        pulse(read);
        if(!reduced.matches && e.isConnected){
          const ticks=e.querySelector('.nmx-ticks');
          ticks.getAnimations().forEach(a=>a.cancel());
          ticks.animate([{transform:'rotate(-45deg)'},{transform:'rotate(0)'}],{duration:650,easing:'ease-out'});
        }
      }
    };
    function render(){
      const coeff=r===3;
      const constant=q!=null&&r!=null&&7-q===-8*r;
      const unknown=frac('<i>s</i>',13);
      const expression=v(q==null?'3<i>x</i> + 7 − '+unknown:'3<i>x</i> − '+(q-7))+' = '+
        g(r==null?'<i>r</i><i>x</i> − 8<i>r</i>':r+'<i>x</i> − '+8*r);
      dial(0,3,r??'<i>r</i>',coeff,r!=null);
      dial(1,q==null?'7 − '+unknown:signed(7-q),r==null?'−8<i>r</i>':signed(-8*r),constant,r!=null&&q!=null);
      let note;
      if(r==null) note='Which value of <i>r</i> matches the coefficients?';
      else if(!coeff) note=(constant?'Only the constants match.':'Different rates give one solution.')+' Try another <i>r</i>.';
      else if(q==null) note='Rates match. What makes 7 − '+unknown+' equal −24?';
      else if(!constant) note='Same rate, different constants. No solution.';
      else note='Identity for all <i>x</i>. &nbsp; <i>s</i> = 13 × 31 = 403';
      write(expression,note,coeff&&constant);
      select('rate',r);select('part',q);
    }
    const group=(key,symbol,spoken,choices)=>`<div class="nmx-options"><span class="nmx-param">${symbol} =</span>${choices.map(k=>choose(key,k,spoken+' equals '+k,k)).join('')}</div>`;
    controls(group('rate','<i>r</i>','r',[2,3,4])+group('part',frac('<i>s</i>',13),'s divided by 13',[23,31,39]),
      (action,k)=>{if(action==='rate')r=k;else q=k; render();});
    return j=>{r=j===0?null:3;q=j===0||j===1?null:31;render();};
  }


  // 22. The glass arrays each contain 27 equal units. Every copy
  // contributes 14 lit units. Switch to ninths for the constant check.
  function fractions({id,art,write,controls,select}){
    function model(){
      const tile=c=>`<g id="${id}${c}">
        <path d="M0 2L6 -4H32V21L26 27H0Z" fill="${c==='off'?'#8873b366':c==='purple'?'#e1c0ff':'#fff7d5'}"/>
        <path d="M26 2L32 -4V21L26 27Z" fill="${c==='off'?'#493362':c==='purple'?'#6025b5':'#b87230'}"/>
        <rect y="2" width="26" height="25" rx="2" fill="url(#${id}${c}g)" stroke="${c==='off'?'#8b7cb3':'#ffefec'}" stroke-width=".8"/>
        <path d="M1 5Q2 2 5 3H25L1 17Z" fill="white" opacity="${c==='off'?'.06':'.2'}"/>
      </g>`;
      const use=(color,x,y,j)=>`<use href="#${id}${color}" x="${x}" y="${y}" style="--wait:${j*18}ms"/>`;
      const gradient=(c,a,b)=>`<linearGradient id="${id}${c}g" x2=".6" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
      return `<svg class="nmx-gems" viewBox="0 0 600 312" aria-hidden="true">
        <defs>${gradient('off','#432864','#301851')+gradient('gold','#fff5b8','#e18b36')+gradient('purple','#d4a3ff','#7030ed')}
        ${tile('off')+tile('gold')+tile('purple')}</defs>
        <g class="nmx-copies">
          ${[0,1,2].map(i=>`<g transform="translate(${101+166*i} 11) skewX(-7)">
            <g class="nmx-array">
              ${range(27).map(j=>use(j<14?'gold':'off',j%3*36,Math.floor((26-j)/3)*32,j)).join('')}
            </g>
          </g>`).join('')}
        </g>
        <g class="nmx-bounds">
          <g transform="translate(80,84)">
            ${range(9).map(j=>use('purple',j*45,0,j)).join('')}
            <path d="M406 14h45l-14 -12m14 12l-14 12" fill="none" stroke="#d6b1ff" stroke-width="4"/>
          </g>
          <g transform="translate(80,213)">
            ${range(9).map(j=>use(j<4?'gold':'off',j*45,0,j)).join('')}
          </g>
          <g text-anchor="middle" font-family="Georgia, serif" font-size="34">
            <text x="300" y="55" fill="#e5cdff"><tspan font-style="italic">c</tspan> ÷ 3 &gt; 1</text>
            <text x="300" y="186" fill="#ffdb99">4 ÷ 9 &lt; 1</text>
          </g>
        </g>
      </svg>`;
    }
    art.innerHTML=model();
    const arrays=art.querySelectorAll('.nmx-array');
    function show(k){
      select('copy',k);
      art.dataset.bound=String(!k);
      arrays.forEach((a,j)=>{a.classList.toggle('nmx-on',j<k);});
      const lhs=[frac('<i>c</i>',3),frac('<i>b</i>',3),frac('2<i>b</i>',3),'<i>b</i>'][k];
      const rhs=k?frac(14*k,27):frac(4,9);
      const expression=v(lhs)+(k?' = ':' &gt; 1 &gt; ')+g(rhs)+(k===3?' = '+g(frac(14,9)):'');
      const note=['Same rate, different constants. No solution.',
        '14 of 27 parts. What factor isolates <i>b</i>?',
        '28 lit parts. Is <i>b</i> alone yet?',
        '42 lit parts. Divide 42 and 27 by 3.'][k];
      write(expression,note,k===0||k===3);
    }
    controls('<div class="nmx-options">'+[1,2,3,0].map(k=>choose('copy',k,k?'Multiply both coefficients by '+k:'Check the constants',k?'× '+k:'Constants')).join('')+'</div>',(_,k)=>show(k));
    arrays.forEach((a,i)=>a.addEventListener('click',()=>show(i+1)));
    return j=>show(j===0?1:j===1?3:0);
  }


  // 24. Test actual choices A–D, using the original sign of b. Plot
  // y = ax − b and y = 6x + 3 on x ∈ [−3,3] and y ∈ [−9,9].
  function signs({id,art,write,controls,select,find}){
    const candidates=[[2,-3],[2,3],[6,-3],[6,3]];
    const X=x=>300+x*85, Y=y=>157-y*15;
    const path=(a,b)=>`M45 ${Y(-3*a-b)}L555 ${Y(3*a-b)}`;
    const grid=range(7).map(i=>`<path d="M${X(i-3)} 22v270 M45 ${Y(i*3-9)}h510"/>`).join('');
    art.innerHTML=`<svg class="nmx-plot" viewBox="0 0 600 314" aria-hidden="true">
      <defs>
        <clipPath id="${id}crop"><rect x="45" y="22" width="510" height="270"/></clipPath>
        <radialGradient id="${id}flare"><stop stop-color="#fff"/><stop offset=".24" stop-color="#ffcf73"/><stop offset="1" stop-color="#ffa14a" stop-opacity="0"/></radialGradient>
      </defs>
      <g stroke="#cdb0ec" stroke-opacity=".2" fill="none">${grid}</g>
      <g stroke="#dfcff7" stroke-opacity=".66" fill="none" stroke-width="1.6"><path d="M300 302V10l-6 9m6-9l6 9M35 157H570l-9 6m9-6l-9-6"/></g>
      <g font-size="22" font-family="Georgia,serif" fill="#e4d8ff">
        <text x="575" y="163" font-style="italic" font-size="25">x</text>
        <text x="316" y="22" font-style="italic" font-size="25">y</text>
        <text x="321" y="119">3</text>
        <text x="346" y="209">−3</text>
        <text x="130" y="144" text-anchor="middle">−2</text>
        <text x="470" y="181" text-anchor="middle">2</text>
      </g>
      <g clip-path="url(#${id}crop)" fill="none">
        <path d="${path(6,-3)}" stroke="#fdd490" stroke-width="4" class="nmx-gold-line"/>
        <path class="nmx-jump" stroke="#cba2ff" stroke-width="4.7"/>
        <path class="nmx-grab" stroke="transparent" stroke-width="30"/>
      </g>
      <g class="nmx-mark"></g>
    </svg>`;
    const plot=find('.nmx-plot'),line=find('.nmx-jump'),mark=find('.nmx-mark'),grip=find('.nmx-grab');
    const halo=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="22" fill="url(#${id}flare)"/><circle r="7" fill="#ffedb6" stroke="white" stroke-width="2"/><circle class="nmx-ripple" r="13" fill="none" stroke="white" stroke-width="2"/></g>`;
    let m=2,k=-3,frame,current=0,drag=null;
    function show(i){
      current=i;
      const [a,b]=candidates[i];
      select('pair',i);
      const sign=b===3?'−3':'−(−3) = +3';
      let note;
      if(a!==6) note='One solution at <i>x</i> = '+signed((3+b)/(a-6))+'.';
      else note=i===2?'The lines coincide. Every <i>x</i> works.':'Parallel lines. No solution.';
      write(v(a+'<i>x</i> '+(b<0?'+':'−')+' 3')+' = '+g('6<i>x</i> + 3'),
        `<span>−<i>b</i> = ${sign}</span><span class="nmx-rule"></span>${note}`,i===3);
      const m0=m,k0=k,t0=performance.now();
      cancelAnimationFrame(frame);
      plot.dataset.mode='';
      mark.replaceChildren();
      function draw(p){
        m=m0+(a-m0)*p;
        k=k0+(b-k0)*p;
        line.setAttribute('d',path(m,k));
        grip.setAttribute('d',path(m,k));
        if(p!==1)return;
        plot.dataset.mode=i===2?'coincide':i===3?'parallel':'cross';
        if(a!==6){
          const x=(3+b)/(a-6),y=6*x+3;
          mark.innerHTML=`<path d="M${X(x)} ${Y(0)}V${Y(y)}H300" stroke="#ebd8ff" stroke-dasharray="4 5" stroke-width="2" fill="none"/>`+halo(X(x),Y(y));
        }else if(i===2){
          // Sweep the shared graph instead of singling out a finite set of solutions.
          mark.innerHTML='<path class="nmx-comet" d="M130 292L385 22" stroke="#fff6d2" stroke-width="5" stroke-linecap="round" pathLength="100"/>';
        }else{
          mark.innerHTML=halo(X(0),Y(-3))+halo(X(0),Y(3))+
            '<path class="nmx-comet" d="M130 292L385 22 M215 292L470 22" stroke="#fffaef" stroke-width="4.5" stroke-linecap="round" pathLength="200"/>';
        }
      }
      function animate(now){
        if(!plot.isConnected)return;
        const t=Math.min(1,Math.max(0,(now-t0)/540));
        draw(1-(1-t)**3);
        if(t<1)frame=requestAnimationFrame(animate);
      }
      if(reduced.matches || (m===a&&k===b))draw(1);
      else frame=requestAnimationFrame(animate);
    }
    // Drag the violet graph to try the other sign of b at the same slope.
    // Near the starting position the original pair is restored.
    grip.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0)return;
      grip.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,y:e.clientY,start:current};
    });
    grip.addEventListener('pointermove',e=>{
      if(!drag || e.pointerId!==drag.id)return;
      const dy=e.clientY-drag.y;
      const next=drag.start-(drag.start%2)+(Math.abs(dy)<14?drag.start%2:Number(dy>0));
      if(next!==current)show(next);
    });
    grip.addEventListener('lostpointercapture',()=>{drag=null;});
    controls('<div class="nmx-options">'+candidates.map(([a,b],i)=>{
      const letter='ABCD'[i];
      return choose('pair',i,letter+', a equals '+a+', b equals '+b,
        `<strong>${letter}</strong><span>(${a}, ${signed(b)})</span>`);
    }).join('')+'</div>',(_,i)=>show(i));
    return j=>show(j===0?0:j===1?2:3);
  }

  window.NPMatch=(host,n)=>{
    const factory={20:paired,22:fractions,24:signs}[n];
    const set=factory(setup(host,n));
    set(0);
    return {set};
  };
})();
