/* Shared salt experiment. The glassware, coordinates, slope, intersection
   and solution interval always use the same trial, in tenths of a liter. */
(()=>{
  'use strict';
  const mint='#87f6d5',gold='#ffcf83',violet='#c9abff',white='#fff9ff',muted='#d7c9ed';
  const headings=['','Salt balance','Salt per liter','Read a point','Where lines meet','At least 15%'];
  const fmt=(v,n=3)=>String(Number(v.toFixed(n)));
  const amount=v=>fmt(v)+' L';
  const percent=v=>fmt(v,2)+'%';
  const S=x=>.30+.25*x, target=x=>.15*(3+x), concentration=x=>100*S(x)/(3+x);
  const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const line=(x,y,a,b,c,w=1,d='')=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${d||'none'}"/>`;
  const text=(x,y,t,c=white,size=18,anchor='middle',attrs='')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}" font-weight="600" ${attrs}>${t}</text>`;
  const dot=(x,y,r,fill,stroke='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const ellipse=(y,w,h,c,stroke='none')=>`<ellipse cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke="${stroke}"/>`;
  const point=(x,y,c)=>dot(x,y,13,c+'40')+dot(x,y,7,c,'#170d30',2)+dot(x-1,y-1,2.5,white);
  const play='<path d="M7 4L20 12L7 20Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>';
  const pause='<path d="M8 5V19M16 5V19" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>';
  const undo='<path d="M4 10a8 8 0 1 1 1 6M4 4V10H10" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
  const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>';
  const mounted=new WeakMap();
  let serial=0;
  function beakers(uid){
    const paint=k=>'url(#'+uid+k+')';
    const gradient=(id,colors,axis='x2="0" y2="1"')=>
      `<linearGradient id="${uid+id}" ${axis}>${colors.map(([y,c])=>`<stop offset="${y}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    const glass='M-55 54V165Q-55 179 -45 182Q0 195 45 182Q55 179 55 165V54';
    const defs='<defs>'+
      gradient('glass',[[0,'#cbe6ff70'],[.08,'#fdfaff12'],[.19,'#ffeefe2f'],[.47,'#ffe9ff09'],[.8,'#eedcff15'],[.95,'#cdc1ff52'],[1,'#efedff46']],'x2="1" y2=".1"')+
      gradient('violet',[[0,'#c894ff'],[.52,'#9552e1'],[1,'#522799']])+
      gradient('orange',[[0,'#ffe393'],[.6,'#e89436'],[1,'#b45a28']])+
      gradient('aqua',[[0,'#7ef9db'],[.53,'#18b6a2'],[1,'#267191']])+
      `<clipPath id="${uid}inside"><path d="M-51 52V170Q-51 184 0 184T51 170V52Z"/></clipPath></defs>`;
    const vessel=(x,id,c,i)=>
      `<g transform="translate(${x} 0)">`+
       ellipse(187,69,10,'#10061f44')+
       `<path d="${glass}" fill="${paint('glass')}" stroke="#fbeeff82" stroke-width="2"/>`+
       `<g clip-path="${paint('inside')}"><g data-us-fluid="${i}">`+
       `<rect x="-52" width="104" height="130" fill="${paint(id)}"/>`+
       ellipse(0,51,7,c,'#ffffffbf')+
       '<path d="M-42 -1Q-24 -6 11 -4" fill="none" stroke="#fff8" stroke-width="2.2" stroke-linecap="round"/>'+
       each(10,j=>dot(-31+((j*31)%69),12+j*10,1.2+j%3,'#ffffff58','#ffffff77'))+'</g></g>'+
       each(6,j=>line(50,177-(j+1)*18,50-(j%2===0?10:17),177-(j+1)*18,'#ffffffbd',1.6))+
       '<path d="M-46 69V164Q-46 175 -36 176M-39 81V126M46 65V80" fill="none" stroke="#f9fbffbd" stroke-width="2.6" stroke-linecap="round"/>'+
       ellipse(54,58,10,'#efe6ff19','#fffafaad')+ellipse(54,53,7,'#1409294d','#fffffe72')+
       '<path d="M-52 50Q-38 44 -12 44" stroke="#ffffffdc" stroke-width="2" fill="none"/>'+
       text(0,31,i===0?'10%':i===1?'25%':'',c,28,'middle',i===2?'data-us-percent=""':'')+
       text(0,217,'',white,24,'middle','data-us-volume="'+i+'"')+
       text(0,247,'',c,20,'middle','data-us-salt="'+i+'"')+'</g>';
    return defs+vessel(85,'violet',violet,0)+vessel(270,'orange',gold,1)+vessel(455,'aqua',mint,2)+
      text(177,134,'+',muted,31)+text(363,134,'=',muted,31)+
      '<g class="us-flow"><path fill="none" stroke="#ffc874bd" stroke-width="7" stroke-linecap="round"/><path fill="none" stroke="#fff2c5" stroke-width="2.3" stroke-dasharray="13 5" stroke-linecap="round"/><ellipse rx="18" ry="3" fill="none" stroke="#fffbd1" stroke-width="1.8" cx="270"/></g>'+
      '<rect class="us-pour-zone" x="207" y="48" width="126" height="145" fill="transparent"/>';
  }

  // The line charts share both axes so the same point stays in place.
  // Only the optional concentration graph uses a different vertical scale.
  const X=x=>58+102*x, Y=(y,curve)=>curve?218-(y-7.5)*17.6:218-160*y;
  const series=(f,c,dash='')=>line(X(0),Y(f(0)),X(3),Y(f(3)),c,3.5,dash);
  function plot(n,curve){
    let a=text(58,21,curve?'Concentration (%)':'Salt (L)',muted,17,'start');
    if(n===2||n===3)a+=text(364,21,'S = 0.30 + 0.25𝑥',violet,17,'end');
    const floor=218;
    if(n===5){
      const start=X(1.5);
      a+=`<rect x="${start}" y="38" width="${X(3)-start}" height="180" fill="${mint}19"/>`+
         line(start,38,start,floor,mint,1.6,'4 6');
      if(!curve)a+=`<path d="M${start} ${Y(S(1.5))}L${X(3)} ${Y(S(3))}V${Y(target(3))}Z" fill="${mint}55"/>`;
    }
    for(const z of curve?[7.5,10,12.5,15,17.5]:[0,.3,.6,.9]){
      const y=Y(z,curve);
      a+=line(58,y,364,y,'#ffffff2d')+text(48,y+6,fmt(z),muted,16,'end');
    }
    for(let j=0;j<=6;j++){
      const x=X(j/2);
      a+=line(x,38,x,floor,'#ffffff25')+text(x,241,fmt(j/2),n===5&&j>=3?mint:muted,16);
    }
    a+=line(58,36,58,floor,'#ecdeff90',1.6)+line(58,floor,364,floor,'#ecdeff90',1.6)+
      text(211,264,'Added solution (L)',muted,17);
    if(n===5)a+=line(X(1.5),floor,X(3),floor,mint,5)+dot(X(1.5),floor,5,mint)+line(359,212,366,218,mint,3)+line(359,224,366,218,mint,3);
    if(curve){
      const path=each(151,j=>(j?' L':'M')+X(j/50)+' '+Y(concentration(j/50),true));
      a+=`<path d="${path}" fill="none" stroke="${violet}" stroke-width="3.7" stroke-linecap="round"/>`+
        line(58,Y(15,true),364,Y(15,true),gold,3,'7 6');
    }else{
      a+=series(S,violet);
      if(n>=4)a+=series(target,gold,'7 6');
    }
    if(n>=4){
      const h=Y(curve?15:.675,curve);
      a+=dot(X(1.5),h,9,'#201236',mint,2)+dot(X(1.5),h,3.8,mint);
    }
    return a+'<g data-us-marker=""></g>';
  }
  function trace(n,x,curve){
    const px=X(x),y=Y(curve?concentration(x):S(x),curve);
    let a=line(px,218,px,y,'#fff9',1.8,'3 5');
    if(n===2){
      // Always measure over one liter, including at the domain edges.
      const u=Math.min(x,2),v=u+1,k=Y(S(u)),h=Y(S(v));
      a+=`<path d="M${X(u)} ${k}H${X(v)}V${h}Z" fill="${gold}25"/>`+
        line(X(u),k,X(v),k,gold,2.8)+line(X(v),k,X(v),h,mint,2.8)+
        dot(X(x===u?v:u),x===u?h:k,4,white);
    }else if(n===3){
      a+=line(58,y,px,y,mint,2,'4 4')+dot(58,y,4,mint)+dot(px,218,4,gold);
    }else if(n>=4&&x!==1.5){
      const yt=Y(curve?15:target(x),curve);
      a+=line(px,y,px,yt,white,2.5);
      if(Math.abs(y-yt)>13)a+=dot(px,yt,5.5,gold,'#281b40',1.7);
    }
    return a+point(px,y,n>=4&&x===1.5?mint:violet);
  }

  function mount(host,lesson){
    const earlier=mounted.get(host);
    let x=earlier?.getValue()??1;
    earlier?.destroy();
    const uid='us'+(++serial)+'-',root=document.createElement('section');
    root.className='us-experiment';
    root.setAttribute('aria-label','Interactive salt experiment');
    root.innerHTML='<header class="us-head"><strong></strong><button type="button" class="us-extra" aria-pressed="false">Curve</button><button type="button" class="us-play"></button><button type="button" class="us-reset" aria-label="Reset to 1 liter" title="Reset to 1 liter">'+icon(undo)+'</button></header>'+
      '<div class="us-body"><svg class="us-figure" role="img"></svg><div class="us-keys"></div></div>'+
      '<div class="us-result" aria-live="polite" aria-atomic="true"></div>'+
      '<label class="us-dial"><span>Add 25% solution</span><input type="range" aria-label="Liters of 25% solution added" min="0" max="3" step="0.1"><output aria-live="off"></output></label>';
    host.replaceChildren(root);
    const q=s=>root.querySelector(s),figure=q('.us-figure'),body=q('.us-body'),keys=q('.us-keys'),readout=q('.us-result'),
      slider=q('input'),output=q('output'),start=q('.us-play'),extra=q('.us-extra'),title=q('strong');
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    const abort=new AbortController(), listen=(el,key,fn)=>el.addEventListener(key,fn,{signal:abort.signal});
    let n,curve=false,frame=0,pointer=null,dead=false,flowTimer;
    function stop(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      start.innerHTML=icon(play)+'<span>Play</span>';
      start.title='Play the experiment';
      start.setAttribute('aria-label',start.title);
      start.setAttribute('aria-pressed','false');
      readout.setAttribute('aria-live','polite');
    }
    const snapshot=()=>({lesson:n,x,salt:+fmt(S(x)),volume:+fmt(3+x),target:+fmt(target(x)),percent:concentration(x)});
    function update(){
      const {salt,volume,target:t,percent:c}=snapshot(),gap=salt-t;
      const compare=x===1.5?'=':x<1.5?'<':'>';
      const caption=[
        '',amount(salt)+' salt '+compare+' '+amount(t)+' needed',
        'Each added liter contributes 0.25 L of salt.',
        'The point is ('+fmt(x)+', '+fmt(salt)+').',
        x===1.5?'Both lines give 0.675 L of salt.':amount(Math.abs(gap))+' of salt '+(gap<0?'below':'above')+' target.',
        percent(c)+(x<1.5?' < 15%':x===1.5?' = 15%':' > 15%')+(x<1.5?'   ·   Below target':'   ·   Meets the goal')
      ][n];
      slider.value=String(x);slider.style.setProperty('--us-fill',(x*100/3)+'%');
      output.value=amount(x);slider.setAttribute('aria-valuetext',amount(x)+' added');
      readout.textContent=caption;
      root.dataset.hit=String(n===5?x>=1.5:x===1.5&&n!==2&&n!==3);
      root.dataset.value=String(x);
      if(n===1){
        const volumes=[3,x,volume],salts=[.3,.25*x,salt];
        for(let i=0;i<3;i++){
          const g=q('[data-us-fluid="'+i+'"]');
          g.style.transform='translateY('+(177-18*volumes[i])+'px)';
          g.style.opacity=volumes[i]?'1':'0';
          q('[data-us-volume="'+i+'"]').textContent=amount(volumes[i]);
          q('[data-us-salt="'+i+'"]').textContent=amount(salts[i])+' salt';
        }
        q('[data-us-percent]').textContent=percent(c);
      }else{
        q('[data-us-marker]').innerHTML=trace(n,x,curve);
        const rows=n===2?[['Salt',amount(salt),violet],['Run','1 L',gold],['Rise','0.25 L',mint]]:
          n===3?[['Added · x',amount(x),gold],['Salt · S',amount(salt),violet],['Total mix',amount(volume),mint]]:
          curve?[['Mixture',percent(c),violet],['Goal','15%',gold],['Added',amount(x),mint]]:
          [['Salt · S',amount(salt),violet],['Target · L',amount(t),gold],['Mixture',percent(c),mint]];
        keys.innerHTML=rows.map(([name,v,color])=>'<div style="--us-key:'+color+'"><small>'+name+'</small><b>'+v+'</b></div>').join('');
      }
      figure.setAttribute('aria-label',headings[n]+'. Added '+amount(x)+'. '+amount(salt)+' salt in '+amount(volume)+' of solution. '+percent(c)+'. '+caption);
    }
    function set(v){
      if(dead||!Number.isFinite(v))return;
      const next=Math.round(10*Math.max(0,Math.min(3,v)))/10;
      if(x===next)return;
      if(n===1){
        const flow=q('.us-flow');
        clearTimeout(flowTimer);
        if(next>x&&!reduce.matches){
          const level=177-next*18;
          for(const p of flow.querySelectorAll('path'))p.setAttribute('d','M270 54Q272 89 270 '+level);
          flow.querySelector('ellipse').setAttribute('cy',level);
          flow.classList.add('us-moving');
          flowTimer=setTimeout(()=>flow.classList.remove('us-moving'),180);
        }else flow.classList.remove('us-moving');
      }
      x=next;update();
      host.dispatchEvent(new CustomEvent('u1-saline-change',{detail:snapshot(),bubbles:true}));
    }
    function layout(){
      stop();
      root.dataset.lesson=String(n);root.dataset.curve=String(curve);
      title.textContent=curve?'Concentration':headings[n];
      extra.hidden=n!==5;extra.textContent=curve?'Lines':'Curve';
      extra.setAttribute('aria-pressed',String(curve));
      extra.title=curve?'Compare salt amounts':'Explore the concentration curve';
      keys.hidden=n===1;
      figure.setAttribute('viewBox',n===1?'0 0 540 262':'0 0 386 274');
      figure.innerHTML=n===1?beakers(uid):plot(n,curve);
      update();
      if(!reduce.matches&&body.animate)body.animate([
        {opacity:.4,transform:'translateY(7px) scale(.987)'},{opacity:1,transform:'none'}
      ],{duration:360,easing:'cubic-bezier(.2,.8,.15,1)'});
    }
    function setLesson(k){
      if(dead)return;
      const value=Number(k);
      if(value===n)return;
      n=Number.isInteger(value)&&value>=1&&value<=5?value:1;
      curve=false;layout();
    }
    function setValue(v){if(!dead){stop();set(Number(v))}}
    function run(){
      if(frame){stop();return}
      const reverse=x===3,from=x,end=reverse?0:3,step=reverse?-1:1;
      const path=[];
      for(let i=Math.round(from*10)+step;reverse?i>=0:i<=30;i+=step){
        path.push(i/10);
        if(i===15)for(let j=0;j<7;j++)path.push(1.5);
      }
      const t0=performance.now();
      start.innerHTML=icon(pause)+'<span>Pause</span>';
      start.title='Pause the experiment';start.setAttribute('aria-label',start.title);
      start.setAttribute('aria-pressed','true');readout.setAttribute('aria-live','off');
      function stepFrame(t){
        if(dead||!root.isConnected||document.hidden||root.closest('[hidden]')){stop();return}
        const j=Math.max(0,Math.floor((t-t0)/130));
        if(j>=path.length){stop();set(end);return}
        set(path[j]);
        if(frame)frame=requestAnimationFrame(stepFrame);
      }
      frame=requestAnimationFrame(stepFrame);
    }
    function drag(e){
      if(pointer!==e.pointerId)return;
      const screen=figure.getScreenCTM();
      if(!screen)return;
      const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(screen.inverse());
      set(n===1?(177-pos.y)/18:(pos.x-58)/102);
    }
    listen(figure,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      const screen=figure.getScreenCTM();
      if(!screen)return;
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(screen.inverse());
      if(n===1?(p.x<207||p.x>333||p.y<48||p.y>193):(p.x<38||p.x>384||p.y<28||p.y>250))return;
      stop();pointer=e.pointerId;figure.setPointerCapture(pointer);drag(e);
    });
    listen(figure,'pointermove',drag);
    listen(figure,'lostpointercapture',()=>{pointer=null});
    listen(slider,'pointerdown',stop);
    listen(slider,'input',()=>setValue(slider.value));
    listen(start,'click',run);
    listen(q('.us-reset'),'click',()=>setValue(1));
    listen(extra,'click',()=>{if(n===5){curve=!curve;layout()}});
    function destroy(){
      if(dead)return;
      dead=true;stop();clearTimeout(flowTimer);abort.abort();root.remove();mounted.delete(host);
    }
    const api={setLesson,setValue,getValue:()=>x,destroy};
    mounted.set(host,api);
    setLesson(lesson);
    return api;
  }
  window.U1Saline={mount};
})();
