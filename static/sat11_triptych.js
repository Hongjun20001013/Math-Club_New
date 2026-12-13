/* Three predictions become a graphical comparison on the way to the graph lab. */
(() => {
  'use strict';
  const examples=[
    {eq:'2x+3=7', answer:1, proof:'2x=4\\;\\Rightarrow\\;x=2',
      why:'Subtract 3, then divide by 2.', alt:'The lines meet once, at (2, 7).',
      name:'One solution', turn:-24,
      hints:['At x = 2, does the left side reach 7?',null,
        'At x = 0, would 3 = 7 be true? Now solve 2x = 4.']},
    {eq:'3x+2=3x+5', answer:0, proof:'2=5',
      why:'Cancel 3x. The statement is false.', alt:'The two lines are parallel.',
      name:'No solution', turn:16,
      hints:[null,'Subtract 3x on both sides. Can any choice of x change what remains?',
        'Both sides grow by 3, but one starts 3 higher. Can the gap ever close?']},
    {eq:'4x+2=2(2x+1)', answer:2, proof:'2=2',
      why:'Expand, then cancel 4x. Always true.', alt:'The two lines coincide.',
      name:'All real numbers', turn:-14,
      hints:['Test x = 0. Both sides give 2. What happens at x = 1?',
        'Both 0 and 1 work. Distribute the 2. Which parts differ?',null]}
  ];
  const answers=['None','One','Infinitely many'];
  function medallion(i,example) {
    const id='np-tri-'+i+'-';
    const ref=s=>'url(#'+id+s+')';
    // Plot the two sides on the same axes, clipping to a circular window.
    // A has x = 2, y = 7 at (136, 82). B and C have equal slopes.
    const [ox,oy,ux,uy,m,b,n,c]=[
      [103,138,16.5,8,2,3,0,7],[110,135,16,9,3,2,3,5],[110,128,16,9,4,2,4,2]
    ][i];
    const line=(m,b)=>`M20 ${oy-(m*(20-ox)/ux+b)*uy} L200 ${oy-(m*(200-ox)/ux+b)*uy}`;
    let grid='',ticks='';
    for(let j=-12;j<=12;j++){
      const x=ox+ux*j,y=oy+2*uy*j;
      grid+=`M${x} 20v180 M20 ${y}h180`;
    }
    for(let j=0;j<72;j++){
      ticks+=`<path transform="rotate(${j*5} 110 110)" d="M110 15v${j%6?3:8}" stroke-opacity="${j%6?.42:.95}"/>`;
    }
    return `<svg class="npt-medal" viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${id}orb" cx=".38" cy=".22" r=".82">
          <stop stop-color="#e0cfff"/><stop offset=".22" stop-color="#9554fb"/><stop offset=".5" stop-color="#723cce"/>
          <stop offset=".79" stop-color="#28115e"/><stop offset=".94" stop-color="#5b27ab"/><stop offset="1" stop-color="#c093ff"/>
        </radialGradient>
        <linearGradient id="${id}metal" x1="0" x2=".9" y1="0" y2="1">
          <stop stop-color="#ffd28e"/><stop offset=".21" stop-color="#fffaed"/><stop offset=".46" stop-color="#d89552"/>
          <stop offset=".61" stop-color="#fff5c5"/><stop offset="1" stop-color="#924723"/>
        </linearGradient>
        <linearGradient id="${id}glass" x2=".3" y2="1">
          <stop stop-color="#fffcff" stop-opacity=".74"/><stop offset=".67" stop-color="#ffd9fe" stop-opacity=".08"/>
          <stop offset="1" stop-color="#fdeaff" stop-opacity=".3"/>
        </linearGradient>
        <radialGradient id="${id}bead" cx=".31" cy=".27" r=".77">
          <stop stop-color="#ffffec"/><stop offset=".36" stop-color="#ffdfa3"/>
          <stop offset=".84" stop-color="#b96331"/><stop offset="1" stop-color="#f6c77a"/>
        </radialGradient>
        <clipPath id="${id}dial"><circle cx="110" cy="110" r="81"/></clipPath>
      </defs>
      <circle cx="110" cy="110" r="97" stroke="#e0caff" stroke-opacity=".33" stroke-width=".7" fill="none"/>
      <g stroke="#eac3ff" stroke-width="1.25" class="npt-ticks">${ticks}</g>
      <circle cx="110" cy="110" r="83" fill="#170935" fill-opacity=".38" stroke="#ebd5ff" stroke-opacity=".4"/>
      <g class="npt-cover">
        <ellipse transform="rotate(${example.turn} 110 110)" cx="110" cy="110" rx="105" ry="45" fill="none" stroke="#dbb5fc" stroke-opacity=".82" stroke-width="1.1"/>
        <circle cx="110" cy="110" r="65" fill="${ref('orb')}" stroke="#ffe9ff" stroke-opacity=".7" stroke-width="1.3"/>
        <path d="M49 104A61 61 0 0 1 167 86Q95 73 49 142Q43 123 49 104Z" fill="${ref('glass')}" opacity=".75"/>
        <path d="M60 146Q92 177 139 157" fill="none" stroke="#cb90ff" stroke-opacity=".62" stroke-width="1.2"/>
        <path d="M60 82Q73 54 104 50" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none" stroke-linecap="round"/>
        <text x="109" y="135" text-anchor="middle" font-size="77" font-style="italic" style="font-family:var(--s11-serif)" font-weight="550" fill="#fff8ec">${'ABC'[i]}</text>
        <g transform="rotate(${example.turn} 110 110)">
          <path d="M5 110a105 45 0 0 0 210 0" fill="none" stroke="${ref('metal')}" stroke-width="2.2"/>
          <circle cx="193" cy="137.5" r="8.3" fill="${ref('bead')}"/>
        </g>
      </g>
      <g class="npt-plot" clip-path="${ref('dial')}">
        <path d="${grid}" fill="none" stroke="#d3b7fd" stroke-opacity=".13" stroke-width=".8"/>
        <path d="M${ox} 20v180 M20 ${oy}h180" fill="none" stroke="#d2befc" stroke-opacity=".55" stroke-width="1.25"/>
        <g class="npt-axes" font-family="Georgia,serif" font-style="italic" font-size="16" fill="#ebdfff">
          <text x="${ox-12}" y="52">y</text>
          <text x="169" y="${oy-7}">x</text>
        </g>
        <path class="npt-ray" d="${line(m,b)}" stroke="#ba8bff" stroke-width="${i===2?9:4}" pathLength="1"/>
        <path class="npt-ray" d="${line(n,c)}" stroke="#ffdc95" stroke-width="4" pathLength="1"/>
        ${i===0?'<circle cx="136" cy="82" r="6.4" fill="#fff9ee" stroke="#7c548f" stroke-width="1.5"/>':''}
      </g>
    </svg>`;
  }
  function silk(){
    let paths='';
    for(let i=0;i<108;i++){
      const x=1000*((i*.381966)%1),y=200*((i*.43293)%1)+10;
      paths+='<circle cx="'+x+'" cy="'+y+'" r="'+(i%15===2?1.45:.64)+'" fill="'+(i%3?'#e8cbff':'#ffdc95')+'" opacity="'+(.3+.07*(i%8))+'"/>';
    }
    for(let j=0;j<21;j++){
      const k=(j-10)/10;
      paths+=`<path d="M-25 ${140+k*56} C100 ${180+k*95} 272 ${53-k*72} 430 ${101-k*21} S647 ${172+k*62} 775 ${108-k*8} S951 ${84-k*78} 1024 ${103-k*84}" stroke="${j===10?'#ffd89c':'#d5b0ff'}" stroke-width="${j===10?.95:.65}" opacity="${j===10?.6:.24}"/>`;
    }
    return `<svg aria-hidden="true" viewBox="0 0 1000 220" class="npt-silk" preserveAspectRatio="none" fill="none">${paths}</svg>`;
  }
  window.NPTriptych=body=>{
    const layout=body.querySelector('.folio-layout');
    const copy=layout?.querySelector('.folio-text'),scene=layout?.querySelector('.folio-visual');
    if(!copy||!scene||layout.classList.contains('npt'))return;
    layout.classList.add('npt');
    copy.querySelector('br')?.replaceWith(' ');
    copy.querySelector('.s11-lead').textContent='How many solutions does each equation have? Predict, then compare the graphs.';
    scene.innerHTML=silk();
    const solved=new Set();
    const footer=document.createElement('div');
    footer.className='npt-foot';
    const label=document.createElement('span');
    label.textContent='What happens when you subtract the same term from both sides?';
    const reset=document.createElement('button');
    reset.type='button';reset.textContent='Reset all';reset.disabled=true;
    label.setAttribute('role','status');
    footer.append(label,reset);
    const panels=examples.map((ex,i)=>{
      const letter='ABC'[i];
      const [lhs,rhs]=ex.eq.split('=');
      const slot=document.createElement('section');
      slot.setAttribute('aria-label','Equation '+letter);
      slot.className='npt-slot';
      slot.innerHTML=`<div class="npt-instrument">${medallion(i,ex)}</div>
        <div class="npt-eq"><span>\\(${lhs}\\)</span> \\(=\\) <span>\\(${rhs}\\)</span></div>
        <div class="npt-try">
          <div class="npt-pick" role="group" aria-label="Number of solutions for ${letter}">
            ${answers.map(a=>`<button type="button">${a}</button>`).join('')}
          </div>
          <div class="npt-hint" role="status"></div>
        </div>
        <div class="npt-proof" hidden tabindex="-1">
          <div class="npt-result"><span class="npt-mark"></span>${letter} · ${ex.name}</div>
          <div>\\(${ex.proof}\\)</div>
          <div class="npt-why">${ex.why.replace(/([34]x)/, '\\($1\\)')}</div>
        </div>`;
      const pick=slot.querySelector('.npt-pick'), proof=slot.querySelector('.npt-proof');
      const hint=slot.querySelector('.npt-hint');
      const mark=slot.querySelector('.npt-mark');
      proof.setAttribute('role','group');
      [...pick.children].forEach((button,j)=>{
        button.onclick=()=>{
          if(solved.has(i))return;
          reset.disabled=false;
          if(j!==ex.answer){
            // Let students revise this prediction without resetting other cases.
            for(const b of pick.children)b.classList.toggle('npt-miss',b===button);
            hint.textContent='Try again. '+ex.hints[j];
            hint.scrollIntoView({block:'nearest'});
            return;
          }
          solved.add(i);
          const revised=!!hint.textContent;
          mark.textContent=revised?'Revised':'✓';
          proof.setAttribute('aria-label',(revised?'Correct after a hint. ':'Correct. ')+ex.name+'. '+ex.alt);
          slot.dataset.found='yes';
          pick.parentElement.hidden=true;proof.hidden=false;
          proof.focus({preventScroll:true});
          label.textContent=solved.size===3?'Why is B always false while C is always true?':
            ex.alt+' Purple shows the left side. Gold shows the right.';
        };
      });
      scene.append(slot);
      return {slot,pick,proof};
    });
    const original=label.textContent;
    reset.onclick=()=>{
      solved.clear();
      for(const {slot,pick,proof} of panels){
        delete slot.dataset.found;
        pick.parentElement.hidden=false;proof.hidden=true;
        slot.querySelector('.npt-hint').textContent='';
        for(const b of pick.children)b.classList.remove('npt-miss');
      }
      label.textContent=original;reset.disabled=true;
      panels[0].pick.children[0].focus();
    };
    layout.append(footer);
  };
})();
