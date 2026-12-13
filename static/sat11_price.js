/* An isometric dollar model. One tile always represents $1 of the same $100. */
(() => {
  'use strict';
  let serial = 0;
  const materials = {
    purple: ['#a17cf8','#6942cf','#7044d1','#48229e','#5029b0','#321370','#321761'],
    gray:   ['#ffffff','#e6e1ee','#e5dfef','#c2b9d2','#c9c1d8','#9d94ad','#9b8eaf'],
    gold:   ['#ffe7b9','#d19a4e','#edc58a','#b87f3d','#cb954e','#935e27','#845220']
  };

  const px = (x,y) => [26 * (0.81915*x - 0.57358*y),26 * (0.30396*x + 0.43412*y)];
  const plus = (a,b) => [a[0]+b[0],a[1]+b[1]];
  const coords = a => a.map(v=>v.toFixed(2)).join(',');
  const polygon = points => points.map(coords).join(' ');
  function fillet(points,r) {
    const inset = (v,p) => {
      const t = r/Math.hypot(v[0]-p[0], v[1]-p[1]);
      return coords([v[0]+(p[0]-v[0])*t, v[1]+(p[1]-v[1])*t]);
    };
    return points.map((v,i) => (i===0?'M':'L')+inset(v,points[(i+points.length-1)%points.length])+
      'Q'+coords(v)+' '+inset(v,points[(i+1)%points.length])).join('')+'Z';
  }

  const a = [0,0], b = px(.948,0), c = px(.948,.948), d = px(0,.948);
  const drop = [0,20.86];
  const B = plus(b,drop), C = plus(c,drop), D = plus(d,drop);

  function block(id,material) {
    const [t1,t2,l1,l2,r1,r2,under] = materials[material];
    const key = id + material;
    function gradient(face,from,to,x2,y2) {
      return '<linearGradient id="'+key+face+'" x2="'+x2+'" y2="'+y2+'">'+
        '<stop stop-color="'+from+'"/><stop offset="1" stop-color="'+to+'"/></linearGradient>';
    }
    return gradient('t',t1,t2,'.84','1')+gradient('l',l1,l2,'.18','1')+gradient('r',r1,r2,'.3','1')+
      '<g id="'+key+'">'+
        '<path d="'+fillet([a,b,B,C,D,d],1.8)+'" fill="'+under+'"/>'+
        '<path d="'+fillet([d,c,C,D],1.45)+'" fill="url(#'+key+'l)"/>'+
        '<path d="'+fillet([b,c,C,B],1.4)+'" fill="url(#'+key+'r)"/>'+
        '<path d="'+fillet([a,b,c,d],1.7)+'" fill="url(#'+key+'t)" stroke="white" stroke-opacity=".26" stroke-width=".6"/>'+
        '<path d="M'+coords(plus(d,[.4,.14]))+'L'+coords(c)+'L'+coords(plus(b,[-.55,.45]))+'" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width=".72" stroke-linejoin="round"/>'+
        '<path d="M'+coords(plus(c,[0,1.2]))+'v18.4" stroke="white" stroke-opacity=".27" stroke-width=".6"/>'+
      '</g>';
  }

  function tileGroup(id,kind,nx,ny,x0,y0) {
    const corners = [[0,0],[nx,0],[nx,ny],[0,ny]].map(p=>plus(px(...p),drop));
    const translate = 'translate('+coords(px(x0,y0))+')';
    const group = '<g transform="'+translate+'"><g class="npp-part npp-'+kind+'">';
    const shade = (name,dy,col,opacity) =>
      '<polygon filter="url(#'+id+name+')" fill="'+col+'" opacity="'+opacity+'" transform="translate(0 '+dy+')" points="'+polygon(corners)+'"/>';
    const shadow = group+'<g class="npp-shade">'+
      shade('soft',10,'#392653',.23)+shade('mid',5,'#28193e',.22)+shade('contact',1,'#231632',.25)+'</g></g></g>';

    // Each row travels independently. Reverse the wave on the gold side so the
    // front pairs clear the next ones as they slide away from the center.
    let solid = group;
    for(let y=0;y<ny;y++) {
      const rank = kind==='gold' ? ny-y-1 : y;
      const lag = kind==='gold' ? 69 : 94;
      const row = (material) => Array.from({length:nx},(_,x)=>{
        const [u,v]=px(x,y);
        return '<use href="#'+id+material+'" x="'+u.toFixed(2)+'" y="'+v.toFixed(2)+'"/>';
      }).join('');
      solid += '<g class="npp-row" style="--start:'+rank*lag+'ms;--back:'+(ny-rank-1)*32+'ms">'+
        '<g class="npp-lift">'+row('purple')+
        (kind==='purple'?'':'<g class="npp-cut">'+row(kind)+'</g>')+'</g></g>';
    }
    solid+='</g></g>';
    return {shadow,solid};
  }

  function model(id) {
    const blur = (name,std) => '<filter id="'+id+name+'" x="-45%" y="-60%" width="190%" height="240%"><feGaussianBlur stdDeviation="'+std+'"/></filter>';
    const parts = [tileGroup(id,'gray',10,4,0,0),tileGroup(id,'purple',8,6,0,4),tileGroup(id,'gold',2,6,8,4)];
    const tag = (key,path,x,y,label,amount) =>
      '<g class="npp-label npp-tag-'+key+'">'+
        '<polyline points="'+path+'" fill="none" stroke="#564866" stroke-width="1.1" stroke-linejoin="round"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="3.5" stroke="white" stroke-width="1.6" fill="#211637"/>'+
        '<text x="'+label[0]+'" y="'+label[1]+'" class="npp-small">'+label[2]+'</text>'+
        '<text x="'+label[0]+'" y="'+(label[1]+24)+'" class="npp-big">'+amount+'</text>'+
      '</g>';
    return '<svg class="npp-model" viewBox="0 0 560 324" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+
      '<defs>'+Object.keys(materials).map(k=>block(id,k)).join('')+blur('soft',12)+blur('mid',5)+blur('contact',1.7)+'</defs>'+
      '<g transform="translate(230 53)">'+parts.map(p=>p.shadow).join('')+parts.map(p=>p.solid).join('')+'</g>'+
      tag('paid','95,72 127,72 167,129',167,129,[24,68,'You pay'],'$48')+
      tag('gray','447,48 409,48 359,99',359,99,[458,44,'First cut'],'−$40')+
      tag('gold','430,244 390,244 343,206',343,206,[441,240,'Extra cut'],'−$12')+
      '</svg>';
  }

  window.NPPrice = function NPPrice(host) {
    const view = document.createElement('section');
    const id = 'npp'+(++serial)+'-';
    const amounts = [100,60,48];
    const steps = ['Original','−40%','−20% more'];
    const accessible = ['100 dollars, represented by 100 purple tiles.',
      '40 dollars removed, leaving 60 purple tiles.',
      'The second discount removes 12 dollars, 20 percent of 60 dollars. 48 purple tiles remain.'];
    const calculations = ['100 tiles at $1 each','First discount    40% × $100 = $40','Second discount    20% × $60 = $12'];
    const labels = ['Original price','After 40% off','After a further 20% off'];
    view.className = 'npp-view';
    view.setAttribute('aria-label','How two discounts change a $100 price');
    view.innerHTML = '<div class="npp-header" aria-hidden="true"><div class="npp-flow">'+amounts.map((value,i)=>
      (i?'<svg class="npp-arrow" viewBox="0 0 28 18"><path d="M1 9H26 M19 2L26 9L19 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"/></svg>':'')+
      '<span class="npp-price">$'+value+'</span>').join('')+'</div><div class="npp-calc"></div></div>'+
      '<div class="npp-art">'+model(id)+'</div>'+
      '<div class="npp-footer"><div class="npp-controls" role="group" aria-label="Show price after each discount">'+steps.map((s,i)=>
      '<button type="button" aria-label="'+labels[i]+'">'+s+'</button>').join('')+'</div>'+
      '<button type="button" class="npp-replay" title="Replay both discounts" aria-label="Replay both discounts">'+
      '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none">'+
      '<path d="M3.6 10a8.5 8.5 0 1 1 2.3 8.1M3.6 4.8V10h5.2"/></svg>'+
      '<svg class="npp-ring" viewBox="0 0 44 44" fill="none" aria-hidden="true"><circle cx="22" cy="22" r="21" pathLength="100" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="100"/></svg>'+
      '</button></div><span class="npp-live" role="status" aria-live="polite"></span>';
    const buttons = Array.from(view.querySelectorAll('.npp-controls button'));
    const prices = Array.from(view.querySelectorAll('.npp-price'));
    const calculation = view.querySelector('.npp-calc');
    const paid = view.querySelector('.npp-tag-paid .npp-big');
    const live = view.querySelector('.npp-live');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ring = view.querySelector('.npp-ring circle');
    let active = -1, frame = 0;
    function show(index) {
      if (active===index) return;
      active = index;
      view.dataset.stage = String(index);
      paid.textContent = '$'+amounts[index];
      const summary = document.createElement('span');
      summary.textContent = calculations[index];
      calculation.replaceChildren(summary);
      live.textContent = accessible[index];
      buttons.forEach((button,i) => {
        button.setAttribute('aria-pressed',String(index===i));
        prices[i].textContent=i>index?'?':'$'+amounts[i];
        prices[i].classList.toggle('npp-current',index===i);
      });
      view.dispatchEvent(new CustomEvent('np-price-change',{bubbles:true,detail:{index,paid:amounts[index]}}));
    }
    function cancel() {
      cancelAnimationFrame(frame);
      frame = 0;
      delete view.dataset.playing;
    }
    function set(index) {
      if (!Number.isInteger(index) || index<0 || index>2) return;
      // Even an explicit choice of the current step should stop the film.
      cancel();
      show(index);
    }
    function replay() {
      cancel();
      if(reduce.matches) { show(2); return; }
      const start = performance.now();
      view.dataset.playing = 'true';
      ring.style.strokeDashoffset = '100';
      function tick(now) {
        if(!view.isConnected) { cancel(); return; }
        if(reduce.matches) { set(2); return; }
        const t = Math.max(0,now-start);
        ring.style.strokeDashoffset = String(Math.max(0,100-t/34));
        if(t>=3400) { set(2); return; }
        frame = requestAnimationFrame(tick);
        show(t<720 ? 0 : t<2150 ? 1 : 2);
      }
      frame = requestAnimationFrame(tick);
      show(0);
    }
    buttons.forEach((button,index)=>button.addEventListener('click',()=>set(index)));
    view.querySelector('.npp-replay').addEventListener('click',replay);
    host.replaceChildren(view);
    // Hold the first reduction until the second base is identified. Replay
    // is still available explicitly through the circular arrow.
    const full=document.querySelector('[data-s11="17"]:not(.is-study-on)');
    set(full?2:1);
    return {set,replay:()=>set(1)};
  };
})();
