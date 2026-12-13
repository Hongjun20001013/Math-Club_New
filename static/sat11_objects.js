/* Interactive manipulatives for SAT 1.1. Each SVG has its own paint namespace. */
(() => {
  'use strict';
  let instance = 0;
  const button = (action, text, label = '') =>
    `<button type="button" data-action="${action}"${label ? ` title="${label}" aria-label="${label}"` : ''}>${text}</button>`;
  const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const restart = icon('M4 10a8 8 0 1 1 1.4 7M4 4v6h6');
  const undo = icon('M8 5 3 10l5 5M4 10h10a6 6 0 0 1 6 6v3');
  const number = x => Math.abs(x).toLocaleString('en-US');
  const xTerm = '<i>x</i>';
  const value = x => (x < 0 ? '−' : '') + (Number.isInteger(x) ? number(x) :
    `<span class="npo-frac" role="math" aria-label="${number(x * 2)} over 2"><span>${number(x * 2)}</span><span>2</span></span>`);
  const grad = (id, colors, dx = 1, dy = 0) => `<linearGradient id="_id${id}" x2="${dx}" y2="${dy}">${colors.split(' ').map((c, i, all) => {
    const [hex, a] = c.split(':');
    return `<stop offset="${i/(all.length - 1)}" stop-color="#${hex}" stop-opacity="${a || 1}"/>`;
  }).join('')}</linearGradient>`;
  function art(body,defs,view) {
    const id = 'npobj'+(++instance)+'-';
    return `<svg class="npo-art" data-paint="_id" viewBox="${view}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        ${grad('steel','746f7d bcb9c4 ffffff eeecf2 ddd9e1 aca7b4 756e7f 9690a2 e4e0ec')}
        ${grad('satin','928d9c d6d2dc fefeff f6f5f8 e6e3ec cfccd5 c5c1ca aaa3b2 b4afbd')}
        ${grad('dark','1f182e 453b56 736d81 40384e 241b33 1d142c 352947')}
        ${grad('beam','ebe7f0 9c96a9 443b56 332944 211637 120e1c 5e536f',0,1)}
        ${grad('amethyst','8660e7 6942cf 5026a6',0.15,1)}
        ${grad('champagne','f2d09a e1b774 cf9a53 c58e48 ac7335',0.15,1)}
        ${grad('amethystShine','6740c8 b89df9 9270f0')}
        ${grad('champagneShine','d1a054 f6daa5 fff1d0 e5ba78 c08c46')}
        ${grad('shadow','000000:0 000000:0 000000:.08 000000:.35',0,1)}
        <filter id="_idblur" x="-70%" y="-180%" width="250%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
        <filter id="_idsoft" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="2.4"/></filter>
        ${defs}
      </defs>${body}
    </svg>`.replaceAll('_id',id);
  }
  function shadow(cx,cy,rx,ry,opacity=.2,blur='blur') {
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2e1b4d" opacity="${opacity}" filter="url(#_id${blur})"/>`;
  }
  function balance(root) {
    const pan = (side, paint, x) => `
      <g transform="translate(${x} 59)">
        <g class="npo-pan" data-side="${side}">
          <path d="M-96 148 0 0 96 148" fill="none" stroke="#746c81" stroke-width="2.4"/>
          <path d="M-95 148 1 0 97 148" fill="none" stroke="#ded9e9" stroke-width="1.2"/>
          <circle cy="0" r="10" fill="url(#_iddark)"/>
          <circle cy="-1" r="6" fill="url(#_idsteel)"/>
          <path d="M-104 148q0 30 104 30t104-30" fill="url(#_idsteel)"/>
          <path d="M-104 148q0 30 104 30t104-30" fill="url(#_idshadow)"/>
          <ellipse cy="148" rx="104" ry="19" fill="url(#_idplate)" stroke="#fff" stroke-width="1.3"/>
          ${shadow(0,151,75,10,.34,'soft')}
          <path d="M-71 93q0-3 3-5l9-9q3-3 8-3h102q5 0 8 3l9 9q3 2 3 5v7h-142z" fill="url(#_id${paint}Shine)"/>
          <rect x="-71" y="90" width="142" height="68" rx="6" fill="url(#_id${paint})"/>
          <path d="M-69 93q1-3 6-3H63q5 0 6 3" fill="none" stroke="#fff" opacity=".46" stroke-width="1.1"/>
          <path d="M-69 93v59q0 4 5 5" fill="none" stroke="white" opacity=".12"/>
          <foreignObject x="-73" y="89" width="146" height="70">
            <div xmlns="http://www.w3.org/1999/xhtml" class="npo-equation" data-${side}></div>
          </foreignObject>
        </g>
      </g>`;
    const image = art(`
      ${shadow(152,281,104,8,.11)}
      ${shadow(478,281,104,8,.11)}
      ${shadow(326,284,117,11,.19)}
      ${shadow(305,283,88,8,.32,'soft')}
      <path d="M211 269v7a89 14 0 0 0 178 0v-7" fill="url(#_iddark)"/>
      <ellipse cx="300" cy="269" rx="89" ry="14" fill="#483e58"/>
      <path d="M212 268q6-26 88-26t88 26q-2 12-88 12t-88-12" fill="url(#_idsatin)"/>
      ${shadow(307,265,48,8,.34,'soft')}
      <path d="M267 262 280 56h40l13 206a33 6 0 0 1-66 0" fill="url(#_idsteel)"/>
      <path d="M266 260v-10a34 6 0 0 0 68 0v10a34 7 0 0 1-68 0" fill="url(#_iddark)"/>
      <path d="M280 57h40l4 50h-48z" fill="url(#_idfade)"/>
      <g class="npo-beam">
        <path d="M129 52Q208 52 285 42h30q77 10 156 10a7 7 0 0 1 0 14q-79 0-156 9h-30q-77-9-156-9a7 7 0 0 1 0-14" fill="url(#_idbeam)"/>
        ${pan('lhs','amethyst',129)}
        ${pan('rhs','champagne',471)}
      </g>
      <circle cx="300" cy="60" r="32" fill="#291f38"/>
      <circle cx="300" cy="57" r="31" fill="url(#_idsatin)"/>
      <circle cx="300" cy="57" r="27" fill="url(#_idbeam)"/>
      <circle cx="300" cy="56" r="24" fill="url(#_idamethyst)"/>
      <path d="M291 52h18m-18 8h18" stroke="white" stroke-width="3.5" stroke-linecap="round" class="npo-equal"/>
      <path d="M291 52h18m-18 8h18m-14 6 10-20" stroke="white" stroke-width="3" stroke-linecap="round" class="npo-unequal"/>
    `, grad('plate','cac5d0 fdfcff d2cdd9 f3f1f6 b9b2c3')+grad('fade','080b18:.55 080b18:0',0,1),'0 0 600 303');
    root.setAttribute('aria-label','Balance an equation');
    root.innerHTML = `
      <div class="npo-scene">${image}</div>
      <div class="npo-console">
        <div class="npo-row">
          <div class="npo-sides" role="group" aria-label="Apply the operation to">
            ${button('left','Left')}${button('both','Both')}${button('right','Right')}
          </div>
          <div class="npo-utils">${button('undo',undo,'Undo')}${button('reset',restart,'Reset')}</div>
        </div>
        <div class="npo-ops" role="group" aria-label="Choose an operation">
          ${button('add','+ 5')}${button('subtract','− 5')}${button('scale','÷ 2')}
        </div>
        <div class="npo-note" role="status"></div>
      </div>`;
    const el = selector => root.querySelector(selector);
    const control = action => el('[data-action="'+action+'"]');
    const choiceButtons = ['add','subtract','scale'].map(control);
    const note = el('.npo-note'), status = el('.npo-sides');
    const sideLabel = document.createElement('span');
    sideLabel.className='npo-task';
    status.after(sideLabel);
    const sides = ['left','both','right'];
    const isolated = state => state.a===1 && !state.b && !state.pending;
    const first = {a:2,b:-5,c:9};
    const original = (first.c-first.b)/first.a;
    const history = [first];
    const leftAtRoot = state=>state.a*original+state.b;
    const read = () => history[history.length-1];
    const plain = n=>String(n).replace('-','−');
    let selected='left', checked=false, attempt=null;
    const targetOf = s=>s.pending ? (s.pending.side==='left'?'right':'left') : selected;
    const mark = e=>e.dataset.action;
    const choices = ({a,b})=>{
      const unit=Math.abs(b)||5;
      return [
        {name:'add',label:'+ '+value(unit),k:1,delta:unit},
        {name:'subtract',label:'− '+value(unit),k:1,delta:-unit},
        {name:'scale',label:a===2?'÷ 2':'× 2',k:a===2 ? .5 : 2,delta:0}
      ];
    };
    // A move acts on an entire side, including both terms on the left.
    // The comparison is always made at the root of the original equation.
    function apply(s,side,op){
      const {k,delta}=op;
      return {a:side==='right'?s.a:s.a*k,
              b:side==='right'?s.b:s.b*k+delta,
              c:side==='left'?s.c:s.c*k+delta};
    }
    function render(){
      const s=read(),{a,b,c,pending}=s;
      const solved=isolated(s);
      const target=targetOf(s);
      const difference=leftAtRoot(s)-s.c;
      const tilt = -Math.sign(difference)*Math.min(10,5+Math.sqrt(Math.abs(difference))*2);
      const lhs = (a===2?'2':'')+xTerm+(b?(b>0?' + ':' − ')+value(Math.abs(b)):'');
      el('[data-lhs]').innerHTML=lhs;
      el('[data-rhs]').innerHTML=value(c);
      const phrase=(a===2?'two x':'x')+(b?(b>0?' plus ':' minus ')+Math.abs(b):'');
      const relation=difference>0?' is greater than ':difference<0?' is less than ':' equals ';
      root.setAttribute('aria-label','At the original solution, '+phrase+relation+c+'.');
      el('.npo-art').style.setProperty('--npo-tilt',tilt+'deg');
      root.dataset.state=pending?'error':solved?'done':'active';
      root.dataset.target=target;
      root.dataset.verified=String(checked);
      status.hidden=!!pending||solved;
      sideLabel.hidden=!status.hidden;
      sideLabel.innerHTML=pending?'Restore the '+target+' side':solved?checked?'Verified by substitution':'Check 2(7) − 5':'';
      for(const side of sides){
        control(side).setAttribute('aria-pressed',String(target===side));
        control(side).disabled=!!pending||solved;
      }
      control('undo').disabled=history.length===1;
      const operations=choices(pending?.before||s);
      choiceButtons.forEach((btn,i)=>{
        const op=operations[i];
        const same=pending && op.name===pending.op.name;
        btn.disabled=checked;
        btn.dataset.action=solved?'verify-'+i:same?'fix':op.name;
        btn.innerHTML=solved?String([14,9,4][i]):op.label;
        const spoken=op.k===.5?'Divide by 2':op.k===2?'Multiply by 2':
          (op.delta>0?'Add ':'Subtract ')+Math.abs(op.delta);
        btn.setAttribute('aria-label',solved?'Check '+btn.textContent:
          spoken+' on '+(target==='both'?'both sides':'the '+target+' side'));
        btn.classList.toggle('npo-missed',attempt?.index===i);
        btn.classList.toggle('npo-verified',checked&&i===1);
      });
      if(attempt)note.textContent=attempt.message;
      else if(pending){
        const high=difference>0?'Left':'Right';
        note.textContent=high+' is '+plain(Math.abs(difference))+' higher. Which move restores balance?';
      }else if(checked)note.textContent='Yes. Both sides equal 9 when x is 7.';
      else if(solved)note.textContent='Substitute 7 into the original left side. What do you get?';
      else if(history.length===1)note.textContent='Tap a move or drag it to a pan. The center changes both.';
      else if(target!=='both')note.textContent='Only the '+target+' side will change. Which pan will drop?';
      else if(!b)note.textContent='Which move leaves one copy of x?';
      else note.textContent='Still balanced. What cancels '+plain(b)+' on the left?';
      root.dispatchEvent(new CustomEvent('np-scale-update',{
        bubbles:true,detail:{...s,moves:history.length-1,target,difference,attempt,checked}
      }));
    }
    function enact(i,side,origin){
      const s=read(),prior=s.pending?.before||s;
      const op=choices(prior)[i];
      const next=apply(s,side,op);
      attempt=null;
      if(Math.abs(next.b)>90||Math.abs(next.c)>99){
        note.textContent='The numbers are getting large. Try canceling the constant.';
        return;
      }
      if(s.pending&&leftAtRoot(next)!==next.c){
        const changed=side==='right'?next.c:leftAtRoot(next),wanted=side==='right'?leftAtRoot(s):s.c;
        attempt={index:i,op,side,changed,wanted,
          message:'That gives '+plain(changed)+'. Start again at '+plain(prior.c)+' and aim for '+plain(wanted)+'.'};
        render();
        return;
      }
      next.op=op;
      next.from={a:prior.a,b:prior.b,c:prior.c};
      next.side=side;
      if(!s.pending&&side!=='both'&&leftAtRoot(next)!==next.c){
        next.pending={side,op,before:next.from};
      }else{
        // A one-sided scaling of zero is harmless. Keep its true relation.
        next.balancedSide=side==='both'||s.pending?'both':side;
        selected='both';
      }
      history.push(next);
      render();
      root.dispatchEvent(new CustomEvent('np-scale-move',{detail:{side,op,origin}}));
    }
    function activate(btn,drop,origin){
      if(!btn||btn.disabled||btn.hidden)return;
      const s=read(),action=mark(btn),i=choiceButtons.indexOf(btn);
      if(sides.includes(action)){
        selected=action;attempt=null;render();
      }else if(action==='reset'||action==='undo'){
        checked=false;attempt=null;
        history.length=action==='reset'?1:Math.max(1,history.length-1);
        selected=history.length===1?'left':'both';
        render();
      }else if(isolated(s)){
        checked=i===1;
        attempt=checked?null:{index:i,message:i===0?'That is twice 7. What still needs to be subtracted?':'Double 7 first, then subtract 5.'};
        render();
      }else if(i>=0){
        const side=drop||targetOf(s);
        if(s.pending&&side!==targetOf(s)){
          note.textContent='The '+s.pending.side+' side has changed. Drop a move on the '+targetOf(s)+' pan.';
          return;
        }
        enact(i,side,origin||btn.getBoundingClientRect());
      }
      if(btn.disabled||btn.hidden||btn.closest('[hidden]')){
        (checked?control('reset'):choiceButtons[0]).focus({preventScroll:true});
      }
    }
    root.addEventListener('click',e=>activate(e.target.closest('button')));
    root.addEventListener('np-scale-drop',({detail:{button,side,origin}})=>activate(button,side,origin));
    render();
  }

  function corn(root) {
    // A different set of readings keeps the next SAT problem unseen.
    const {initial,rate,goal,base}=window.NPObjects.bin;
    // Volumes are measured at the front of the elliptical bin.
    const level = amount => 274-174*amount/initial;
    const marker = level(goal);
    const image=art(`
      ${shadow(321,293,115,10,.19)}
      ${shadow(307,291,97,9,.21,'soft')}
      <path d="M199 264v10a101 23 0 0 0 202 0v-10" fill="url(#_iddark)"/>
      <path d="M196 249v17a104 24 0 0 0 208 0v-17" fill="url(#_idsatin)"/>
      <ellipse cx="300" cy="249" rx="104" ry="24" fill="#d4cfd8"/>
      <path d="M201 70v180a99 23 0 0 0 198 0V70Z" fill="url(#_idglass)"/>
      <g data-grain></g>
      <path d="M201 70v180a99 23 0 0 0 198 0V70" fill="url(#_idreflection)" stroke="#9589a0" stroke-opacity=".45"/>
      <path d="M221 88v172" stroke="white" stroke-width="11" stroke-opacity=".23"/>
      <path d="M233 90v174" stroke="white" stroke-width="3" stroke-opacity=".39"/>
      <path d="M370 87v176" stroke="white" stroke-width="6" stroke-opacity=".21"/>
      ${Array.from({length:11},(_,i)=>`<path d="M382 ${92+17.4*i}h${i%5 ? 6 : 12}" stroke="#2b2939" stroke-opacity=".47" stroke-width="1.5"/>`).join('')}
      <path d="M196 64v13a104 24 0 0 0 208 0V64Z" fill="url(#_idsteel)"/>
      <path d="M196 65 276 20h48l80 45A104 23 0 0 1 196 65" fill="url(#_idroof)"/>
      <g stroke="#fff" stroke-width="1.6" stroke-opacity=".25" fill="none">
        <path d="M211 76 283 21M251 85 291 21M300 88V21M349 85 309 21M389 76 317 21"/>
      </g>
      <path d="M277 13v9a23 6 0 0 0 46 0v-9" fill="url(#_iddark)"/>
      <ellipse cx="300" cy="13" rx="23" ry="6" fill="#605470"/>
      <path d="M301 ${marker}H407" stroke="#fff" stroke-width="4" opacity=".66"/>
      <path d="M301 ${marker}H409" stroke="#4d259d" stroke-width="2.4" stroke-dasharray="5 4"/>
      <path d="M407 ${marker}h39" stroke="#5930b5" stroke-width="1.6"/>
      <circle cx="301" cy="${marker}" r="5.5" fill="#5930b5" stroke="white" stroke-width="2"/>
      <g transform="translate(456 ${marker})" fill="#5930b5">
        <text font-size="16" y="-10" font-weight="550">Target</text>
        <text font-size="30" y="22" font-weight="650" letter-spacing="-1.1">${number(goal)}</text>
      </g>
      <g data-marker fill="#211637">
        <path d="M157 0h67" stroke="#392d4c" stroke-width="1.4"/>
        <circle cx="224" r="5" stroke="white" stroke-width="2" fill="#211637"/>
        <text x="147" y="-8" font-size="35" text-anchor="end" font-weight="650" letter-spacing="-1.4" data-remaining></text>
        <text x="147" y="15" font-size="16" text-anchor="end" font-weight="500">bushels left</text>
      </g>`,
      grad('glass','a39cae cac3d2 fdfcff eae7ef dedae6 d8d5e1 d0cbd8 9f99a8')+
      grad('reflection','4b315f:.18 ffffff:.2 ffffff:.10 ffffff:0 674524:.07 291435:.2 ffffff:.18')+
      grad('corn','aa671b e1a343 f8c365 f0b64c dea039 d3922b c38123 ae6a1b e7a846')+
      grad('roof','4c229e 7b50dd b294f8 8d62ef 6b42d0 5429a6 452196 381a79 6333c0')+
      grad('top','d69739 ffdb86 f2bd54',.24,1)+
      `<pattern id="_idgrain" patternUnits="userSpaceOnUse" width="14" height="10">
        <path d="m1 1 1 1m4 5 1-1m5-4 1-1M1 8h.5M6 2v.2" stroke="#ffefbe" opacity=".65" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M4 4h1m5 4v1M10 4h.6" stroke="#915214" opacity=".55" stroke-width="1.7" stroke-linecap="round"/>
      </pattern>`,'0 0 600 314');
    root.setAttribute('aria-label','Find how long after hour '+base+' the bin reaches '+number(goal)+' bushels');
    root.innerHTML=`
      <div class="npo-scene">${image}</div>
      <div class="npo-console">
        <div class="npo-row">
          <div class="npo-clock">Elapsed time <strong data-hours></strong></div>
          <div class="npo-utils">
            ${button('back',icon('M5 12h14'),'One hour earlier')}${button('next',icon('M5 12h14M12 5v14'),'One hour later')}${button('reset',restart,'Reset to hour 5')}
          </div>
        </div>
        <div class="npo-track">
          <input type="range" min="0" max="18" value="5" aria-label="Total hours since the auger started">
          <span class="npo-tick">0 h</span><span class="npo-tick">5 h</span><span class="npo-tick">18 h</span>
        </div>
        <div class="npo-note" role="status"></div>
      </div>`;
    const el = selector => root.querySelector(selector);
    const slider = el('input');
    function render() {
      const t = Number(slider.value), amount = initial - t*rate, delta=t-base;
      root.dispatchEvent(new CustomEvent('np-time-update',{bubbles:true,detail:{t,initial,rate,goal,base}}));
      const h = level(amount)-23;
      el('[data-hours]').textContent = t + ' h';
      el('[data-remaining]').textContent = number(amount);
      el('[data-marker]').setAttribute('transform','translate(0 '+(h+14)+')');
      // SVG paint ids here point to the gradients of this unique instance.
      const id = el('.npo-art').dataset.paint;
      const body = `M202 ${h}V250a98 23 0 0 0 196 0V${h}Z`;
      el('[data-grain]').innerHTML=`
        <path d="${body}" fill="url(#${id}corn)"/>
        <path d="${body}" fill="url(#${id}grain)" opacity=".56"/>
        <ellipse cx="300" cy="${h}" rx="98" ry="23" fill="url(#${id}top)"/>
        <ellipse cx="300" cy="${h}" rx="98" ry="23" fill="url(#${id}grain)" stroke="#ffebba"/>`;
      slider.setAttribute('aria-valuetext',`${t} hours, ${number(amount)} bushels remaining`);
      slider.style.setProperty('--npo-progress', (100*t/18)+'%');
      el('[data-action=back]').disabled = t === 0;
      el('[data-action=next]').disabled = t === 18;
      root.dataset.state = amount===goal ? 'done' : 'active';
      el('.npo-note').textContent = amount===goal ? t+' hours in total. Only '+delta+' hours after the first reading.' :
        delta<0 ? 'The first reading is at hour 5. Move forward in time.' :
          delta===0 ? 'Move the slider until the corn reaches the target.' :
          `${delta} extra hour${delta===1 ? '' : 's'}. ${number(Math.abs(amount-goal))} bushels ${amount>goal ? 'above' : 'below'} target.`;
    }
    slider.addEventListener('input',render);
    root.addEventListener('click',event=>{
      const b = event.target.closest('button');
      if (!b || b.disabled) return;
      const op = b.dataset.action;
      slider.value = op==='reset' ? base : Number(slider.value)+(op==='next'?1:-1);
      render();
    });
    render();
  }

  window.NPObjects = (host,index) => {
    const build = Number(index)===3 ? balance : Number(index)===13 ? corn : null;
    if (!host || !build) return;
    const panel=document.createElement('section');
    panel.className='npo';
    panel.dataset.lab=String(index);
    panel.setAttribute('role','group');
    host.replaceChildren(panel);
    build(panel);
  };
  window.NPObjects.bin=Object.freeze({initial:20000,rate:800,goal:13600,base:5});
})();
