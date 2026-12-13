/* A worked substitution for x + (x - 4). Each illustrated puff is a unit
   counter. A five-pound increase in x adds ten to the batch and two to
   each share, so every detent gives whole numbers throughout the model. */
(() => {
  'use strict';
  const pi=Math.PI, tau=2*pi;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const unit=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>unit(t)**2*(3-2*unit(t));
  const seed=n=>{const z=Math.sin(n*156.826+1.21)*11513.876; return z-Math.floor(z);};
  const textures=[];
  // A tiny procedural height field for each buttery popcorn shape. Shading,
  // creases and the amber center are baked once, independent of the frame rate.
  function puff(n) {
    const canvas=document.createElement('canvas'),size=96;
    canvas.width=canvas.height=size;
    const g=canvas.getContext('2d');
    const img=g.createImageData(size,size);
    const lobes=[[0,0,.03,.55]];
    for(let i=0;i<7;i++) {
      const a=tau*(i+.66*seed(n*11+i))/7, r=.30+.29*seed(n*17+i);
      lobes.push([r*Math.cos(a),r*Math.sin(a),.08+.33*seed(n*13+15*i),.26+.18*seed(9*n+i)]);
    }
    for(let i=0;i<3;i++) {
      const a=tau*(i+.3*seed(n+95*i))/3;
      lobes.push([.22*Math.cos(a),.22*Math.sin(a),.37+.16*seed(n*91+i),.23+.1*seed(n*19+i)]);
    }
    const z=new Float32Array(size*size);
    for(let i=0;i<z.length;i++) {
      const x=(i%size-48)/46,y=((i/size|0)-48)/46;
      let h=-1;
      const wave=.012*Math.cos(16*x+3*y+n)*Math.sin(15*y-3*x)+
        .005*Math.cos(33*x-15*y)*Math.cos(27*y+x);
      for(const [u,v,c,r] of lobes) {
        const d=r*r-(x-u)**2-(y-v)**2+wave;
        if(d>0)h=Math.max(h,c+Math.sqrt(d));
      }
      z[i]=h+.004*seed(i);
    }
    for(let i=size+1;i<z.length-size-1;i++) {
      if(z[i]<=0)continue;
      const x=(i%size-48)/46, y=((i/size|0)-48)/46;
      const dx=(z[i+1]-z[i-1])*23, dy=(z[i+size]-z[i-size])*23;
      const lit=Math.max(0,(.4*dx+.63*dy+.66)/Math.sqrt(1+dx*dx+dy*dy));
      const ao=Math.max(0,z[i-5]-z[i],z[i-4*size]-z[i]);
      const center=Math.max(0,1-20*((x-.14)**2+(y+.17)**2));
      const toasted=unit(1-53*((x-.21)**2+(y+.12)**2));
      const shadow=unit(.37*(1-lit)+ao*.89+.35*center*center+.17*y+.34*toasted-.04);
      const j=i*4;
      img.data[j]=255-116*shadow**2;
      img.data[j+1]=251-165*shadow;
      img.data[j+2]=203-223*shadow+29*lit;
      img.data[j+3]=255;
    }
    g.putImageData(img,0,0);
    return canvas;
  }

  function background(g) {
    for(let i=1;i<104;i++){
      const x=seed(2*i)*600,y=seed(4*i+1)*272;
      if(Math.abs(x-300)<27 && Math.abs(y-198)<37)continue;
      g.fillStyle='rgba(243,222,255,'+(.16+.47*seed(7*i))+')';
      g.beginPath();g.arc(x,y,.33+.95*seed(9*i),0,tau);g.fill();
      if(i%11===0)spark(g,x,y,3+seed(i)*4);
    }
    for(let i=0;i<5;i++){
      g.strokeStyle='rgba(226,196,255,'+(.09-.012*i)+')';g.lineWidth=.85;
      g.beginPath();g.ellipse(300,130,345+i*8,104+i*12,-.27,0,tau);g.stroke();
    }
  }
  function spark(g,x,y,r) {
    g.save();g.translate(x,y);g.scale(r,r);
    g.beginPath();g.moveTo(0,-1);g.quadraticCurveTo(.06,-.06,.76,0);
    g.quadraticCurveTo(.06,.06,0,1);g.quadraticCurveTo(-.06,.06,-.76,0);
    g.quadraticCurveTo(-.06,-.06,0,-1);g.fillStyle='#ffeaba';g.fill();
    g.restore();
  }
  function paint(g,colors,w) {
    const grad=g.createLinearGradient(-w,0,w,0);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));return grad;
  }
  const rim=['#884719','#f3cd83','#fffff3','#e8b270','#a06435','#fff2c8','#db9b4f','#6e3a2d','#ffd27f'];
  const shades=[
    ['#6033ac','#8b5ae3','#bc93ff','#9163eb','#7341c8','#6234b6','#41198a','#240950','#622abf'],
    ['#9b4f25','#e5a251','#ffe1a0','#ffce79','#f5bf66','#e9a851','#dc8633','#984119','#fbba5b'],
    ['#5d308b','#8542af','#b480e8','#a04fd7','#813db2','#752aaa','#4e1c8c','#300959','#8232ad']
  ];
  function bucket(g,bin,front) {
    const {x,label,pounds,tint,opacity}=bin;
    if(opacity<.005)return;
    g.save();g.globalAlpha=opacity;
    g.translate(x,128+(1-opacity)*72);g.scale(.84+.16*opacity,.84+.16*opacity);
    const r=tint===2?126:101,depth=22,h=118,b=r*.8;
    function ellipse(y,w,d,fill){
      g.beginPath();g.ellipse(0,y,w,d,0,0,tau);g.fillStyle=fill;g.fill();
    }
    if(!front) {
      g.save();g.translate(0,h+18);g.scale(1,.20);
      const halo=g.createRadialGradient(0,0,0,0,0,r*1.67);
      halo.addColorStop(0,'#040116');halo.addColorStop(.5,'#12042bd9');halo.addColorStop(1,'#17033100');
      ellipse(0,r*1.67,r*1.67,halo);g.restore();
      ellipse(h,b+1,depth+1,paint(g,rim,b));
      ellipse(0,r+2,depth+2,paint(g,rim,r));
      ellipse(0,r-2,depth-2,paint(g,['#261235','#180929','#35163e'],r));
    } else {
      function strip(y,thick,fill){
        const a=lerp(r,b,y/h),end=lerp(r,b,(y+thick)/h);
        g.beginPath();g.ellipse(0,y,a,depth,0,0,pi);
        g.ellipse(0,y+thick,end,depth,0,pi,0,true);
        g.closePath();g.fillStyle=fill;g.fill();
      }
      strip(0,h,paint(g,shades[tint],r));
      // Curved theatre stripes and a soft shadow beneath the rolled lip.
      for(let i=-8;i<=8;i+=2) {
        const t=pi*.5+i*.19;
        g.beginPath();g.ellipse(0,0,r,depth,0,t-.095,t+.095);
        g.ellipse(0,h,b,depth,0,t+.095,t-.095,true);
        g.closePath();g.fillStyle=tint===1?'#fff3c138':'#fff3ff1a';g.fill();
      }
      const shade=g.createLinearGradient(0,17,0,h+depth);
      for(const [t,c] of [[0,'#21051c88'],[.18,'#26063900'],[.7,'#26063900'],[1,'#22093660']])shade.addColorStop(t,c);
      strip(0,h,shade);strip(9,1.6,paint(g,rim,r));strip(h-9,1.5,paint(g,rim,r));
      strip(h-4,5,paint(g,rim,b));
      g.beginPath();g.ellipse(0,0,r,depth,0,0,pi);
      g.strokeStyle=paint(g,rim,r);g.lineWidth=7;g.lineCap='round';g.stroke();
      g.beginPath();g.ellipse(0,-2,r,depth,0,0,pi);
      g.strokeStyle='#fff6d8bf';g.lineWidth=1.4;g.stroke();
      // Lettering stamped on the front of each tub.
      g.textAlign='center';g.textBaseline='alphabetic';
      g.fillStyle=tint===1?'#481e17':'#fff7ef';
      g.shadowBlur=3;g.shadowColor=tint===1?'#ffffef77':'#2a084597';g.shadowOffsetY=1;
      g.font='600 21px "DM Sans",sans-serif';g.fillText(label,0,66);
      g.font='700 37px "DM Sans",sans-serif';g.fillText(typeof pounds==='string'?pounds:pounds+' lb',0,106);
      g.shadowBlur=g.shadowOffsetY=0;
      spark(g,-r*.55,-2+depth*.83,6);
    }
    g.restore();
  }
  function layout(x,phase) {
    const total=2*x-4, share=total/5, kept=share*2, lost=total-kept;
    const bins=['Joey','Matt','Left over'].map((label,i)=>({
      x:[166,434,300][i],tint:i,label,
      opacity:+(phase===1 ? i===2 : i!==2),
      pounds:i===2?kept:phase===0?(i===0?x:x-4):share
    }));
    const pieces=[];
    function row(count,start,bin) {
      const stacks={2:[2],3:[3],4:[3,1],6:[4,2],7:[4,3],8:[4,3,1],12:[5,4,3],
        13:[5,5,3],16:[6,5,3,2],17:[5,5,4,3],18:[5,5,5,3],22:[5,5,5,4,3]};
      const layers=stacks[count], rows=layers.length;
      let k=0;
      for(let j=0;j<rows;j++){
        const n=layers[j];
        const width=Math.min(bin.tint===2?215:174,48*n);
        const size=rows>3?48:rows===3?55:rows===2?64:65;
        for(let col=0;col<n;col++,k++) {
          const id=start+k;
          pieces[id]={x:bin.x+(col-(n-1)/2)*width/n+(seed(id)-.5)*7+(j%2===1?3:-3),
            y:123-j*(rows>3?18:rows>2?27:33)+seed(id+8)*8,
            size,angle:seed(id*13)*tau};
        }
      }
    }
    if(phase===0) {
      row(x,0,bins[0]);row(x-4,x,bins[1]);
      // Send some of both people's contributions into the shared remainder.
      for(let i=0;i<share;i++)[pieces[i+share],pieces[i+x]]=[pieces[i+x],pieces[i+share]];
    }
    else if(phase===1) row(kept,0,bins[2]);
    else {row(share,0,bins[0]);row(share,share,bins[1]);}
    return {bins,pieces,total,kept,share,lost,phase,x};
  }


  function render(g,before,after,time) {
    g.clearRect(0,0,600,300);
    background(g);
    const f=smooth(time), switchBins=(before.phase===1)!==(after.phase===1);
    const bins=after.bins.map((b,i)=>{
      const old=before.bins[i];
      return {...b,pounds:b.opacity?b.pounds:old.pounds,
        opacity:lerp(old.opacity,b.opacity,switchBins?smooth((time-.1)/.54):f)};
    });
    bins.forEach(b=>bucket(g,b,false));
    const spots=[];
    const count=Math.max(before.pieces.length,after.pieces.length);
    for(let i=0;i<count;i++){
      const prev=before.pieces[i], next=after.pieces[i];
      const p=unit((time-seed(i*11)*.24)/.76), t=smooth(p);
      const vanish=!next, appear=!prev;
      const rest=prev||next;
      const escape={...rest,x:rest.x+(rest.x>300?1:-1)*(42+seed(i+33)*36),y:56};
      const start=prev||escape,end=next||escape;
      const h=Math.max(0,Math.min(start.y,end.y)-34);
      // Land once, then rebound a short distance and settle.
      const flight=next?Math.min(1,p/.8):p;
      const rebound=next&&p>.8?7*Math.sin((p-.8)*pi/.2):0;
      const alpha=vanish?1-smooth((p-.23)*1.5):appear?smooth(p*3):1;
      const jump=4*flight*(1-flight)*Math.min(h,38+seed(i+289)*72);
      const x=lerp(start.x,end.x,smooth(flight)),y=lerp(start.y,end.y,flight)-jump-rebound;
      const size=lerp(start.size,end.size,t)*alpha;
      const angle=lerp(start.angle,end.angle,p)+Math.sin(p*pi)*(end.x<start.x?1:-1)*(1+seed(i)*2);
      if(size>1)spots.push({i,x,y,size,angle});
      if(vanish && p>.33 && p<1) {
        for(let j=-1;j<=1;j++)spark(g,x+j*p*20,y+(seed(i+j)-.3)*31,6*Math.sin((p-.33)*pi/.67));
      }
    }
    spots.sort((a,b)=>a.y-b.y);
    for(const {x,y,i,angle,size} of spots){
      g.save();g.translate(x,y);g.rotate(angle);
      g.shadowBlur=6;g.shadowOffsetY=3;g.shadowColor='#50221c9c';
      g.drawImage(textures[i%textures.length],-size/2,-size/2,size,size);g.restore();
    }
    bins.forEach(b=>bucket(g,b,true));
    if(after.phase!==1){
      g.globalAlpha=switchBins?f:1;
      g.fillStyle='#ffe2ab';g.font='500 49px Georgia,serif';g.textAlign='center';
      g.fillText(after.phase===0?'+':'=',300,211);
      g.globalAlpha=1;
    }
  }

  window.NPPopcorn=function NPPopcorn(host) {
    const view=document.createElement('section');
    view.className='npc-view';
    view.setAttribute('aria-label','Popcorn sharing model');
    view.innerHTML=`
      <div class="npc-heading" aria-live="polite" aria-atomic="true"></div>
      <div class="npc-scene"><canvas width="1440" height="720" aria-hidden="true"></canvas></div>
      <div class="npc-console">
        <label class="npc-slider">Joey brings <output>12 lb</output>
          <input aria-label="Pounds Joey brings" type="range" min="7" max="22" step="5" value="12">
        </label>
        <div class="npc-bar">
          <div class="npc-controls" role="group" aria-label="Choose a step">
            <button type="button">Combine</button>
            <button type="button">Eat 60%</button>
            <button type="button">Share</button>
          </div>
          <button type="button" class="npc-replay" aria-label="Replay the popcorn split" title="Replay the popcorn split">
            <svg viewBox="0 0 40 40" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="20" cy="20" r="19" pathLength="100" stroke-dasharray="100"/>
              <path d="M12 18a8.4 8.4 0 1 1 1.8 8M12 12v6h6" stroke-linejoin="round" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>`;
    const get=s=>view.querySelector(s), range=get('input'), title=get('.npc-heading');
    const buttons=[...view.querySelectorAll('.npc-controls button')], ring=get('circle');
    const motion=matchMedia('(prefers-reduced-motion:reduce)');
    const g=get('canvas').getContext('2d');
    if(g){
      if(!textures.length)for(let i=0;i<7;i++)textures.push(puff(i+1));
      g.scale(2.4,2.4);
    }
    let phase=0,frame=0,current,prior,begin=0,start=0,playing=false;
    function display(index,now) {
      phase=index;
      const x=Number(range.value);
      prior=current||{phase:0,pieces:[],bins:layout(x,0).bins};
      current=layout(x,index);
      const {share,total,kept,lost}=current;
      const eq=[`${x} + ${x-4} = <b>${total} lb</b>`,
        `${total} × 40% = <b>${kept} lb</b>`,`${kept} ÷ 2 = <b>${share} lb</b>`];
      const caption=[`Joey brings ${x} lb. Matt brings ${x-4} lb.`,
        `Guests eat ${lost} lb. Only 40% remains.`,
        `Each takes home 0.4(${x}) − 0.8 = ${share} lb.`];
      title.innerHTML=`<div>${eq[index]}</div><span>${caption[index]}</span>`;
      get('output').textContent=x+' lb';
      range.setAttribute('aria-valuetext',x+' pounds');
      range.style.setProperty('--pct',((x-7)/15*100)+'%');
      view.dataset.stage=String(index);
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      begin=now;
      view.dispatchEvent(new CustomEvent('np-popcorn-change',{bubbles:true,detail:{index,x,total,lost,kept,share}}));
    }
    function run(now) {
      if(!view.isConnected){playing=false;return;}
      if(playing) {
        const elapsed=now-start;
        const step=elapsed<1570?0:elapsed<3230?1:2;
        if(step!==phase)display(step,now);
        ring.style.strokeDashoffset=String(Math.max(0,100-elapsed/48));
        if(elapsed>=4800||motion.matches){playing=false;delete view.dataset.playing;}
      }
      const t=motion.matches?1:unit((now-begin)/940);
      if(g)render(g,prior,current,t);
      if(t<1||playing)frame=requestAnimationFrame(run);
    }
    function set(index) {
      if(![-1,0,1,2].includes(index))return;
      cancelAnimationFrame(frame);
      playing=false;delete view.dataset.playing;
      display(index===-1?2:index,performance.now());
      frame=requestAnimationFrame(run);
    }
    function replay(){
      if(motion.matches){set(2);return;}
      current=null;set(0);start=begin;
      playing=true;view.dataset.playing='true';
    }
    range.addEventListener('input',()=>set(phase));
    buttons.forEach((b,i)=>b.addEventListener('click',()=>set(i)));
    get('.npc-replay').addEventListener('click',replay);
    host.replaceChildren(view);
    // The model drives the written steps too. Start at the combined weight
    // and let the learner decide when to split the remainder or play it all.
    const full=document.querySelector('[data-s11="28"]:not(.is-study-on)');
    set(full?2:0);
    return {set,replay};
  };
  // On the question page the tubs label the two expressions, with no solution shown.
  window.NPPopcorn.still=function(host){
    const wrap=document.createElement('div'),canvas=document.createElement('canvas');
    const g=canvas.getContext('2d');if(!g)return;
    wrap.className='npe-bins';wrap.setAttribute('aria-hidden','true');
    if(!textures.length)for(let i=0;i<7;i++)textures.push(puff(i+1));
    canvas.width=1200;canvas.height=600;g.scale(2,2);
    const state=layout(12,0);
    state.bins[0].pounds='𝑥';state.bins[1].pounds='𝑥 − 4';
    render(g,state,state,1);
    wrap.append(canvas);host.prepend(wrap);
  };
})();
