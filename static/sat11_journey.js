/* Four miniature instruments for the chapter index. The navigation buttons
   and their text still belong to the classroom. No extra focus targets. */
(() => {
  'use strict';
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const gradient=(id,stops,attrs='',type='linear')=>{
    const tag=type+'Gradient';
    return `<${tag} id="${id}" ${attrs}>${stops.map((color,i)=>
      `<stop offset="${i/(stops.length-1)}" stop-color="${color}"/>`).join('')}</${tag}>`;
  };
  const flat=(x,y,w,h,r,id,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id})" ${extra}/>`;
  const gleam=(x,y,s)=>`<path transform="translate(${x} ${y})scale(${s})" fill="#fffbea"
    d="M0 -11 Q.8 -1 8 0 Q.8 .9 0 11 Q-.8 .9 -8 0 Q-.8 -1 0 -11"/>`;
  function materials(){
    const diag='x2="80%" y2="100%"',vertical='x2="0" y2="100%"';
    return [
      gradient('njGold',['#985126','#ffcc78','#fff9da','#d99342','#ffdf92','#8c4725']),
      gradient('njEdge',['#fdf8ff','#b684f9','#ebd6ff','#8359d6','#50318d','#db9aff','#fff9dd'],diag),
      gradient('njGlass',['#fbfaff','#ad84f5','#5836c9','#3f1a8e','#824df2','#cea9ff'],diag),
      gradient('njBeam',['#fff1ba','#e8ac4f','#8f552f','#ffd98e'],vertical),
      gradient('njOrb',['#fff','#fff2c3','#ffd278','#dc873f','#8d4223','#ebae5d','#ffffcd'],'cx="42%" cy="29%" r="73%"','radial'),
      gradient('njLens',['#bcaaff','#9269ff','#5631bb','#261264','#5c2dba'],'cx="26%" cy="0%" r="115%"','radial'),
      gradient('njLilac',['#55339d','#9d7afa','#f8edff','#a78aff','#553296','#2c1460','#ad86f8']),
      gradient('njShadow',['#06021f','#06021f00'],'','radial')
    ].join('');
  }
  function scale(){
    const cube=x=>`<g transform="translate(${x} 78)">
      <path d="M0 7 11 0H41L31 7Z" fill="#e7d7ff" stroke="#fbf6ff"/>
      <path d="M31 7 41 0V31L31 38Z" fill="url(#njLilac)" stroke="#cbb1ff"/>
      ${flat(0,7,31,31,2,'njGlass','stroke="#e3c7ff" stroke-width="1.4"')}
      <path d="M3 35V10H28V35Z" stroke="#bc9cff" opacity=".7" fill="none"/>
      <path d="M1 9H30L1 28Z" fill="#fff" opacity=".19"/></g>`;
    return `<path d="M130 122 95 174H165Z" fill="url(#njGlass)" stroke="url(#njGold)" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M130 122 165 174 175 167 141 122Z" fill="url(#njEdge)"/>
      ${flat(120,150,20,3,1,'njBeam')}${flat(120,157,20,3,1,'njBeam')}
      <g class="nj-scale">${flat(24,116,212,10,3,'njBeam')}
      ${repeat(35,i=>`<path d="M${28+6*i} 117v${i%5===0?6:3}" stroke="#6e3c27"/>`)}
      ${cube(35)}${cube(70)}
      <circle cx="190" cy="87" r="29" fill="url(#njOrb)"/>
      <ellipse cx="181" cy="72" rx="14" ry="5" transform="rotate(-29 181 72)" fill="#fff" opacity=".6"/>
      ${gleam(42,85,.91)}${gleam(202,64,.7)}</g>`;
  }
  function crossing(){
    // Two line segments (55,162)—(205,36) and (55,66)—(205,132).
    // Their unique intersection at t = 1/2 projects down to the x-axis.
    return `<g transform="translate(0 -2)">
      ${flat(52,36,156,134,10,'njLilac')}
      ${flat(52,32,156,134,10,'njLens','stroke="url(#njEdge)" stroke-width="2.5"')}
      <path fill="none" stroke="#eadcff" stroke-width=".7" opacity=".34"
        d="${repeat(7,i=>`M${70+20*i} 33V165 M53 ${39+20*i}H207`)}"/>
      <path d="M57 139H203m-6 -4 6 4 -6 4 M90 162V36m-4 6 4 -6 4 6" stroke="#ecddff" stroke-width="1.5" fill="none"/>
      <path d="M130 99V139H90" stroke="#ffefb3" stroke-width="2" stroke-dasharray="3 4" fill="none"/>
      <g fill="none" stroke-linecap="round" class="nj-cross">
        <path d="M55 162 205 36" stroke="#351971" stroke-width="8"/>
        <path d="M55 162 205 36" stroke="#eadeff" stroke-width="5"/>
        <path d="M55 66 205 132" stroke="#492d6f" stroke-width="8"/>
        <path d="M55 66 205 132" stroke="url(#njGold)" stroke-width="5"/>
      </g>
      <circle cx="130" cy="99" r="15" fill="#ffdc91" opacity=".22"/>
      <circle cx="130" cy="99" r="8" fill="url(#njOrb)" stroke="#ffebc5"/>
      ${gleam(128,96,1.15)}${gleam(197,31,.81)}</g>`;
  }
  function hourglass(){
    const dome='M78 43 C81 83 108 82 126 103 H134 C152 82 179 83 182 43Z';
    return `<g fill="url(#njGold)">${[73,179].map(x=>flat(x,44,8,116,4,'njGold')).join('')}</g>
      <g fill="url(#njLilac)" fill-opacity=".54" stroke="url(#njEdge)" stroke-width="2">
        <path d="${dome}"/><path d="${dome}" transform="translate(0 206) scale(1 -1)"/>
      </g>
      <path d="M91 69Q135 79 169 69C162 81 137 91 132 103H128C123 91 98 81 91 69Z" fill="url(#njOrb)"/>
      <ellipse cx="130" cy="69" rx="39" ry="4" fill="#fff0ab"/>
      <path d="M130 102V142" class="nj-sand" stroke="#ffd581" stroke-width="3" stroke-dasharray="3 4"/>
      <path d="M84 159Q120 143 130 136Q142 144 176 159Z" fill="url(#njOrb)"/>
      <path d="M90 47Q93 70 113 80 M90 157Q93 134 113 124" stroke="#fff9ef" opacity=".78" stroke-width="3" stroke-linecap="round" fill="none"/>
      ${[32,153].map(y=>`<g transform="translate(0 ${y})">
        ${flat(62,0,136,18,8,'njGold')}<ellipse cx="130" cy="2" rx="68" ry="8" fill="url(#njGlass)" stroke="url(#njEdge)" stroke-width="2"/>
        <path d="M69 13H190" stroke="#7f441d" opacity=".7"/></g>`).join('')}
      ${gleam(83,35,.92)}${gleam(169,148,.75)}`;
  }
  function lens(){
    return `<g class="nj-lens">
      <g transform="rotate(-45 107 86)">
        ${flat(100,134,14,53,4,'njGold')}${flat(94,161,26,67,11,'njLilac')}
        ${flat(92,156,30,13,4,'njGold')}${flat(94,212,26,10,4,'njGold')}
      </g>
      <circle cx="111" cy="91" r="64" fill="url(#njEdge)"/>
      <circle cx="107" cy="86" r="64" fill="url(#njGold)" stroke="#ffe2a8"/>
      <circle cx="107" cy="86" r="57" fill="url(#njLens)" stroke="#482075" stroke-width="3"/>
      <circle cx="107" cy="86" r="53" stroke="#dbc4ff" stroke-width="1" fill="none"/>
      <g fill="url(#njBeam)" stroke="#ffdf86" stroke-width=".7">
       ${flat(77,72,60,9,3,'njBeam')}${flat(77,93,60,9,3,'njBeam')}
       ${flat(103,48,8,78,3,'njGold','transform="rotate(30 107 87)"')}
      </g>
      <path d="M56 86A51 51 0 0 1 150 58Q100 53 56 108Z" fill="#fff" opacity=".14"/>
      <path d="M65 64Q74 43 100 41" fill="none" stroke="white" stroke-opacity=".69" stroke-width="4" stroke-linecap="round"/>
      ${gleam(61,43,1.07)}${gleam(158,115,.64)}</g>`;
  }
  function jewel(){
    return `<g class="nj-crystal">
      <ellipse cx="129" cy="99" rx="105" ry="48" transform="rotate(-25 129 99)" stroke="url(#njGold)" stroke-width="2" fill="none"/>
      <polygon points="130 24 178 53 202 109 170 157 117 173 65 136 56 71 96 36" fill="url(#njGlass)" stroke="url(#njEdge)" stroke-width="2"/>
      <path d="M56 71 89 92 96 36 130 24 120 57 89 92 65 136Z" fill="url(#njLilac)"/>
      <path d="M130 24 178 53 165 81 120 57Z" fill="#e6d6ff" opacity=".82"/>
      <path d="M56 71 96 36 120 57 89 92Z" fill="#d296ff" opacity=".57"/>
      <path d="M165 81 178 53 202 109 170 157 157 130Z" fill="url(#njGlass)"/>
      <path d="M65 136 89 92 103 136 157 130 170 157 117 173Z" fill="url(#njLens)"/>
      <path d="M103 136 117 173 157 130 124 123Z" fill="url(#njEdge)" opacity=".8"/>
      <path d="M89 92 120 57 165 81 157 130 103 136Z" fill="url(#njLens)" stroke="#cf9bff"/>
      <path d="M56 71 89 92 65 136 103 136 117 173 157 130 170 157 M178 53 165 81 202 109 157 130 M130 24 120 57 96 36 89 92" fill="none" stroke="#f8dfff" opacity=".71"/>
      <path d="M24 99A105 48 0 0 0 234 99" transform="rotate(-25 129 99)" stroke="url(#njGold)" stroke-width="2.4" fill="none"/>
      <circle cx="218" cy="56" r="8" fill="url(#njOrb)"/>
      <g class="nj-ray">${gleam(127,98,2.86)}</g>${gleam(96,39,.94)}${gleam(178,53,.86)}
    </g>`;
  }
  const instruments=[scale,crossing,hourglass,lens,jewel];
  let serial=0;
  // Standalone instances carry their own gradients so several can coexist.
  function instrument(index){
    if(!Number.isInteger(index)||!instruments[index])return '';
    const id='njM'+(++serial)+'-';
    return ('<svg class="nj-object" viewBox="0 0 260 208" aria-hidden="true" focusable="false">'+
      '<defs>'+materials()+'</defs><g class="nj-instrument">'+instruments[index]()+'</g></svg>')
      .replace(/(id="|url\(#)nj/g,'$1'+id);
  }
  function exhibit(button,i){
    const scene=document.createElement('span');
    scene.className='nj-scene';scene.setAttribute('aria-hidden','true');
    scene.innerHTML=`<svg viewBox="0 0 260 208" focusable="false">
      ${i===0?'<defs>'+materials()+'</defs>':''}
      <g fill="none" stroke="#fedb9a" opacity=".36">
        <ellipse cx="130" cy="102" rx="99" ry="82" transform="rotate(-38 130 102)" stroke-width=".75"/>
        <circle cx="130" cy="102" r="88" stroke-dasharray=".8 5.4" stroke-width="1.6"/>
      </g>
      <ellipse cx="130" cy="182" rx="114" ry="17" fill="url(#njShadow)"/>
      <ellipse cx="130" cy="182" rx="97" ry="10" stroke="#cdb3ff" stroke-opacity=".35" fill="none"/>
      <ellipse cx="130" cy="181" rx="73" ry="6" stroke="#ebbaf5" stroke-opacity=".28" fill="none"/>
      <g class="nj-instrument">${instruments[i]()}</g>
    </svg>`;
    const num=button.querySelector('.s11-num');
    num.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M5 19 19 5M6 5H19V18"/></svg>');
    button.prepend(scene);
    button.style.setProperty('--nj-index',i);
  }
  window.NPJourney=body=>{
    const layout=body.querySelector('.folio-layout');
    const stops=layout.querySelectorAll('.s11-stop');
    if(stops.length!==4||layout.classList.contains('nj-map'))return;
    layout.classList.add('nj-map');
    // A cinematic wipe already supplies the entrance animation.
    if(!window.NPTurn?.reduced() && !document.documentElement.hasAttribute('data-np-cut') &&
       !body.closest('.is-classroom-live')) layout.classList.add('nj-intro');
    layout.querySelector('.folio-title').innerHTML='What will you <em>learn?</em>';
    layout.querySelector('.folio-copy').textContent='Start with the balance or pick a question.';
    stops.forEach(exhibit);
  };
  window.NPJourney.instrument=instrument;
})();
