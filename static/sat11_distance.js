/* A calibrated line for |5 − x|. The two markers share a single distance. */
(() => {
  'use strict';
  let serial = 0;
  const center = 5;
  const origin = 300;
  const unit = 30;
  const signed = n => n < 0 ? '−' + (-n) : String(n);

  function ruler() {
    let scale = '';
    for (let i = -40; i<=40; i++) {
      const isUnit = i % 5 === 0;
      const x = origin + i * (unit / 5);
      const n = center + i / 5;
      scale += '<path d="M'+x+' 141v'+(isUnit ? 21 : 10)+'" stroke="'+(isUnit?'#dfceff':'#9170bd')+
        '" stroke-width="'+(isUnit?'1.7':'1')+'" stroke-linecap="round"/>';
      if (isUnit) scale += '<text x="'+x+'" y="185" class="npd-number" data-n="'+n+'">'+signed(n)+'</text>';
    }
    const cap = x => `
      <rect x="${x-7}" y="129" width="14" height="70" fill="url(#_idcap)" rx="4"/>
      <path d="M${x-4} 132v62" stroke="#ffe9b9" opacity=".6"/>
      <circle cx="${x}" cy="165" r="5.7" fill="#462650" stroke="#f8d3a2" stroke-width=".9"/>
      <circle cx="${x}" cy="165" r="3.5" fill="url(#_idknob)"/>`;
    return `
      <rect x="45" y="184" width="510" height="30" rx="12" fill="#0d0324" opacity=".75" filter="url(#_idhaze)"/>
      <rect x="23" y="128" width="554" height="73" rx="9" fill="url(#_idedge)" stroke="#e6bb8b" stroke-width=".9"/>
      <rect x="25" y="130" width="550" height="68" rx="6" fill="url(#_idivory)"/>
      <rect x="25" y="130" width="550" height="68" rx="6" fill="url(#_idsweep)"/>
      <rect x="27" y="128" width="546" height="7" rx="3" fill="url(#_idtop)"/>
      <path d="M33 196h534" stroke="#d7b5ff" stroke-width=".85" opacity=".7"/>
      ${cap(32)}${cap(568)}
      ${scale}
      <rect x="288" y="164" width="24" height="27" rx="5" fill="#e7d9ff"/>
      <text x="300" y="184.5" class="npd-five">5</text>
      <path d="M291 116h18l-9 13z" fill="#fffaee"/>
      <path d="M300 136v26" stroke="#ffffff" stroke-width="2.4"/>
      <path class="npd-span" fill="none" stroke="#ffd78a" stroke-width="3.4" stroke-linecap="round"/>
      <path class="npd-span" fill="none" stroke="#dcacff" stroke-width="3.4" stroke-linecap="round"/>`;
  }

  function marker(side,material) {
    const accent=side<0?'#ffd78a':'#dcacff';
    return `
      <g class="npd-marker" data-side="${side}">
        <ellipse cx="0" cy="131" rx="30" ry="3.5" fill="${accent}" opacity=".68" filter="url(#_idsoft)"/>
        <ellipse cy="129.3" rx="15" ry="2.5" fill="#150722" opacity=".6"/>
        <g class="npd-ball">
          <circle r="23" cy="103" fill="${accent}" opacity=".78" filter="url(#_idbloom)"/>
          <circle r="26.5" cy="103" fill="url(#_id${material})" stroke="${accent}" stroke-width=".75"/>
          <circle r="26.5" cy="103" fill="url(#_idrim)"/>
          <path d="M-24 99Q-11 87 20 93Q9 72 -10 80Q-22 84 -24 99Z" fill="#ffffff" opacity=".14"/>
          <ellipse cx="-10" cy="85" rx="9" ry="3.2" transform="rotate(-29 -10 85)" fill="#fff" opacity=".8" filter="url(#_idgloss)"/>
          <ellipse cx="-11" cy="84" rx="5" ry="1.8" transform="rotate(-29 -11 84)" fill="#fff" opacity=".82"/>
          <path d="M-18 119Q-8 129 8 125M18 88Q24 95 24 101" fill="none" stroke="white" stroke-width="1.4" stroke-linecap="round" opacity=".47"/>
          <text class="npd-end" x="0" y="111"></text>
          <circle class="npd-grab" r="29" cy="103" fill="transparent"/>
        </g>
        <path d="M-5 135h10L0 141z" fill="${accent}"/>
      </g>`;
  }

  function backdrop(){
    const stars=Array.from({length:54},(_,j)=>
      `<circle cx="${(j*263+14)%600}" cy="${(j*151+18)%470}" r="${.6+.32*(j%4)}" opacity="${.16+.095*(j%6)}"/>`).join('');
    const rings=Array.from({length:9},(_,i)=>
      `<path d="M-24 ${177+17*i} C143 ${396+7*i} 330 ${359-4*i} 640 ${90+16*i}"/>`).join('');
    return `<svg class="npd-sky" viewBox="0 0 600 470" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#e7d6ff">${stars}</g>
      <g fill="none" stroke="#dabfff" stroke-width=".75" opacity=".12">${rings}</g>
    </svg>`;
  }

  function instrument() {
    const id = 'npd'+(++serial)+'-';
    return `
    <svg class="npd-dial" viewBox="0 0 600 230" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="_idtop" x2="0" y2="1">
          <stop stop-color="#d8c8f7"/><stop offset=".35" stop-color="#8466bc"/><stop offset="1" stop-color="#412269"/>
        </linearGradient>
        <linearGradient id="_idivory" x2=".02" y2="1">
          <stop stop-color="#3b2169"/><stop offset=".43" stop-color="#24173f"/>
          <stop offset=".88" stop-color="#1a102d"/><stop offset="1" stop-color="#3a1d68"/>
        </linearGradient>
        <linearGradient id="_idsweep">
          <stop stop-color="#7f4f8a" stop-opacity=".23"/><stop offset=".17" stop-color="white" stop-opacity=".075"/>
          <stop offset=".5" stop-color="#512599" stop-opacity=".02"/><stop offset=".82" stop-color="#c49dfd" stop-opacity=".14"/>
          <stop offset="1" stop-color="#4f1d80" stop-opacity=".23"/>
        </linearGradient>
        <linearGradient id="_idedge" x2="1" y2=".4">
          <stop stop-color="#a97936"/><stop offset=".3" stop-color="#f8e4b9"/>
          <stop offset=".6" stop-color="#ae763b"/><stop offset=".81" stop-color="#fff1c8"/><stop offset="1" stop-color="#9a5a2d"/>
        </linearGradient>
        <linearGradient id="_idcap">
          <stop stop-color="#955423"/><stop offset=".27" stop-color="#d89645"/><stop offset=".56" stop-color="#ffe8a5"/>
          <stop offset=".87" stop-color="#ae6c36"/><stop offset="1" stop-color="#8f5325"/>
        </linearGradient>
        <linearGradient id="_idknob" x2="1" y2="1">
          <stop stop-color="#ffedbd"/><stop offset=".62" stop-color="#d8995a"/><stop offset="1" stop-color="#5d3317"/>
        </linearGradient>
        <radialGradient id="_idamethyst" cx=".34" cy=".16" r=".88">
          <stop stop-color="#ecceff"/><stop offset=".27" stop-color="#ae6fff"/><stop offset=".48" stop-color="#7934de"/>
          <stop offset=".74" stop-color="#491795"/><stop offset=".86" stop-color="#6025ac"/><stop offset="1" stop-color="#bd85ff"/>
        </radialGradient>
        <radialGradient id="_idchampagne" cx=".32" cy=".16" r=".9">
          <stop stop-color="#fff8d8"/><stop offset=".27" stop-color="#ffdf9c"/><stop offset=".55" stop-color="#f6bf63"/>
          <stop offset=".77" stop-color="#ab5d1b"/><stop offset=".85" stop-color="#d69141"/><stop offset="1" stop-color="#ffefb7"/>
        </radialGradient>
        <radialGradient id="_idrim">
          <stop offset=".75" stop-color="white" stop-opacity="0"/><stop offset=".96" stop-color="white" stop-opacity=".29"/>
          <stop offset="1" stop-color="#fbdda9" stop-opacity=".25"/>
        </radialGradient>
        <filter id="_idbloom" x="-90%" y="-90%" width="280%" height="280%"><feGaussianBlur stdDeviation="11"/></filter>
        <filter id="_idhaze" x="-30%" y="-150%" width="160%" height="400%"><feGaussianBlur stdDeviation="9"/></filter>
        <filter id="_idsoft" x="-40%" y="-180%" width="180%" height="460%"><feGaussianBlur stdDeviation="3.2"/></filter>
        <filter id="_idgloss" x="-70%" y="-180%" width="240%" height="460%"><feGaussianBlur stdDeviation="1.7"/></filter>
        <marker id="_idtoLeft" markerWidth="10" markerHeight="10" viewBox="0 0 10 10" orient="auto" refX="8" refY="5" markerUnits="userSpaceOnUse">
          <path d="M1 1L8 5L1 9" fill="none" stroke="#ffdb98" stroke-width="2" stroke-linecap="round"/>
        </marker>
        <marker id="_idtoRight" markerWidth="10" markerHeight="10" viewBox="0 0 10 10" orient="auto" refX="8" refY="5" markerUnits="userSpaceOnUse">
          <path d="M1 1L8 5L1 9" fill="none" stroke="#dabaff" stroke-width="2" stroke-linecap="round"/>
        </marker>
      </defs>
      ${ruler()}
      <g fill="none" stroke-width="2.25" stroke-linecap="round">
        <path class="npd-arc" stroke="#ffdb98" marker-end="url(#_idtoLeft)"/>
        <path class="npd-arc" stroke="#dabaff" marker-end="url(#_idtoRight)"/>
      </g>
      <text class="npd-delta" fill="#ffdb98" y="33"></text>
      <text class="npd-delta" fill="#dabaff" y="33"></text>
      ${marker(-1,'champagne')}${marker(1,'amethyst')}
    </svg>`.replaceAll('_id',id);
  }

  window.NPDistance = function NPDistance(host) {
    const root = document.createElement('section');
    root.className = 'npd-view';
    root.setAttribute('aria-label','Points at equal distances from 5');
    root.innerHTML = `
      ${backdrop()}
      <div class="npd-formula">|5 − <i>x</i>| = <span data-npd-distance></span></div>
      <div class="npd-art">${instrument()}</div>
      <div class="npd-sums" aria-hidden="true">
        <span>5 − <span data-npd-distance></span> = <b></b></span>
        <span>5 + <span data-npd-distance></span> = <b></b></span>
      </div>
      <div class="npd-note" role="status" aria-live="polite"></div>
      <div class="npd-tools">
        <label>Distance <span data-npd-distance></span>
          <input type="range" aria-label="Distance from 5" min="1" max="8" step="1" value="3"/>
        </label>
        <button type="button" title="Reset the distance" aria-label="Reset the distance">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.4 7M4 4v6h6"/></svg>
          <span>Reset</span>
        </button>
      </div>`;
    const dial = root.querySelector('.npd-dial');
    const slider = root.querySelector('input');
    const note = root.querySelector('.npd-note');
    const marks = root.querySelectorAll('.npd-marker');
    const spans = root.querySelectorAll('.npd-span');
    const arcs = root.querySelectorAll('.npd-arc');
    const moving = root.querySelectorAll('.npd-arc, .npd-ball');
    const deltas = root.querySelectorAll('.npd-delta');
    const results = root.querySelectorAll('.npd-sums b');
    const ticks = root.querySelectorAll('.npd-number');
    // Introduce the symbol, find its value, then apply the sign condition.
    // An independent exploration of the ruler never advances the written proof.
    let distance = 0, step = 1, schematic = false;
    function set(d,overview=false,force=false) {
      if (!Number.isInteger(d) || d<1 || d>8 || (!force && d===distance && schematic===overview)) return;
      schematic=overview;
      const masked=overview || (step<3 && d===6);
      const label=overview?'u':d;
      root.dataset.distanceStep=String(step);
      root.classList.toggle('npd-schematic',overview);
      // Scrubbing can cross 6 before the entry animation has finished.
      // Don't carry a partial stroke (or bounce) to a different distance.
      if (distance) moving.forEach(el=>{
        for (const a of el.getAnimations?.() || []) {
          if (!('transitionProperty' in a)) a.cancel();
        }
      });
      distance = d;
      slider.value = d;
      slider.style.setProperty('--npd-percent', (d-1)*100/7+'%');
      root.querySelectorAll('[data-npd-distance]').forEach(el=>el.textContent=label);
      ticks.forEach(tick=> {
        const n = Number(tick.dataset.n);
        tick.classList.toggle('npd-left',!masked && n===center-d);
        tick.classList.toggle('npd-right',!masked && n===center+d);
      });
      marks.forEach((mark,i)=>{
        const sign = i===0 ? -1 : 1;
        const x = origin+sign*unit*d;
        const end = masked?'?':signed(center+sign*d);
        mark.setAttribute('transform','translate('+x+' 0)');
        mark.querySelector('.npd-end').textContent = end;
        results[i].textContent = end;
        spans[i].setAttribute('d','M300 131H'+x);
        const u = origin + sign*unit*d*.22;
        const v = origin + sign*unit*d*.84;
        arcs[i].setAttribute('d',`M${origin+sign*4} 109C${u} 28 ${v} 26 ${x} 67`);
        deltas[i].setAttribute('x',origin+sign*Math.max(35,unit*d*.60));
        deltas[i].textContent = (sign<0?'−':'+')+label;
      });
      slider.setAttribute('aria-valuetext',overview?'Unknown distance u. Move the slider to test a value.':
        d+(d===1?' unit':' units')+' from 5.'+(masked?' Find the two positions.':' Positions '+(center-d)+' and '+(center+d)));
      note.textContent = overview?'Move the slider to test a distance on both sides of 5.':
        step===1?'Try a distance. Which part of the equation does it replace?':
        masked?'Count 6 units in each direction. Which point is positive?':
        d<5 ? 'Both points are positive. Try a greater distance.' :
        d===5 ? 'Zero is neither positive nor negative. Only 10 is positive.' :
        d===6 ? 'Only 11 is positive.' : 'Only '+(center+d)+' is positive. Return to 6 for the original problem.';
      root.dispatchEvent(new CustomEvent('np-distance-change',{bubbles:true,detail:{distance:d,left:center-d,right:center+d}}));
    }
    let pointer = null;
    const localX = e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(dial.getScreenCTM().inverse()).x;
    function drag(e) {
      if (pointer!==e.pointerId) return;
      set(Math.max(1,Math.min(8,Math.round(Math.abs(localX(e)-origin)/unit))));
    }
    dial.addEventListener('pointerdown',e=>{
      if (pointer!==null || e.button!==0 || !e.isPrimary) return;
      pointer = e.pointerId;
      dial.setPointerCapture(e.pointerId);
      dial.classList.add('npd-drag');
      const mark = e.target.closest('.npd-marker');
      if (!mark) drag(e);
    });
    dial.addEventListener('pointermove',drag);
    dial.addEventListener('lostpointercapture',()=>{
      pointer = null;
      dial.classList.remove('npd-drag');
    });
    slider.addEventListener('input',()=>set(Number(slider.value)));
    const reset=()=>set(step===1?3:6,step===1,true);
    root.querySelector('button').addEventListener('click',reset);
    root.addEventListener('np-distance-step',e=>{
      if(![1,2,3].includes(e.detail))return;
      step=e.detail;reset();
    });
    reset();
    host.replaceChildren(root);
    return {set};
  };
})();
