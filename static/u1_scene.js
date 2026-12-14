/* Shared visual explanations. A scene explores one worked example. It never
   changes the original problem, submits answers, or awards skill credit. */
(()=>{
 'use strict';
 const svgNS='http://www.w3.org/2000/svg';
 const el=(tag,cls,text)=>{
   const node=document.createElement(tag);node.className='uv-'+cls;
   if(text!=null)node.textContent=text;return node;
 };
 function button(cls,text,fn){
   const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;
 }
 const gradients=[['purple','#e0c5ff','#9c63fc','#6035b7'],['gold','#fff2bc','#ffbd62','#db762f'],['mint','#c9fff6','#5cddc9','#219496']];
 const defs='<defs>'+gradients.map(([name,top,mid,base])=>'<linearGradient id="uv-'+name+'" x1="0" x2=".28" y1="0" y2="1"><stop stop-color="'+top+'"/><stop offset=".53" stop-color="'+mid+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient>').join('')+'</defs>';
 const reduce=window.matchMedia('(prefers-reduced-motion:reduce)');
 function create(section,page){
   const build=window.U1Scenes?.[section];if(!build)return null;
   const saline=section==='1.3'&&page===27;
   const parent=el('section','scene'),head=el('div','head'),slot=el('div','slot');
   parent.dataset.problem=section+'-'+page;
   const title=el('span','cap',saline?'Target 15%':'Visual model');
   const toolbar=el('div','toolbar');
   const count=el('span','num');
   const reset=button('reset','↺ Reset',()=>render(stage,inTrial));
   const play=button('play','',run);
   head.append(title,count,toolbar);toolbar.append(play,reset);
   const graph=document.createElementNS(svgNS,'svg');
   graph.setAttribute('viewBox','0 0 560 284');graph.setAttribute('role','img');
   graph.classList.add('uv-svg');
   const line=el('div','note'),controls=el('div','tools');
   slot.append(graph);parent.append(head,slot,line,controls);
   const extras=el('div','presets');
   if(saline)parent.append(extras);
   let stage=0,inTrial=false,config,frame=0,value,active,slider,display,choices;
   function stop(){
      if(frame)cancelAnimationFrame(frame);frame=0;
      play.textContent=saline&&stage===0?'▶ Pour':'▶ Play';play.setAttribute('aria-pressed','false');
   }
   function set(v){
     value=v;
     const out=config.draw(v);
     graph.innerHTML=defs+out.svg;
     graph.setAttribute('aria-label',out.alt||out.note);
     title.textContent=inTrial?'Test your idea':saline?'Target 15%':v===config.value?'Visual model':'Explore';
     line.textContent=saline&&inTrial?
       (v===3?'Equal volumes make the arithmetic mean work.':v===.6?'The original 3 L outweighs the 0.6 L addition.':'Watch how the two volumes change the salt fraction.'):out.note;
     parent.dataset.value=String(v);
     if(slider){
       slider.value=String(v);
       slider.style.setProperty('--pct',100*(v-config.min)/(config.max-config.min)+'%');
       display.textContent=config.format?config.format(v):String(v).replace('-','−');
       slider.setAttribute('aria-valuetext',display.textContent);
     }
     for(const [index,b] of (choices||[]).entries())b.setAttribute('aria-pressed',String(index===v));
     for(const b of extras.children)b.setAttribute('aria-pressed',String(+b.dataset.set===v));
   }
   function animate(stops,ms){
     stop();
     if(reduce.matches){set(stops.at(-1));return}
     const started=performance.now();play.textContent='Ⅱ Pause';play.setAttribute('aria-pressed','true');
     function tick(t){
       if(!parent.isConnected||parent.closest('[hidden]'))return stop();
       const u=Math.max(0,(t-started)/ms);
       if(u>=1){set(stops.at(-1));stop();return}
       const a=u*(stops.length-1),idx=Math.floor(a),k=.5-.5*Math.cos(Math.PI*(a-idx));
       const raw=stops[idx]+(stops[idx+1]-stops[idx])*k;
       const inc=config.options?1:config.step||1,base=config.options?0:config.min;
       const next=Number((base+inc*Math.round((raw-base)/inc)).toFixed(6));
       if(next!==value)set(next);
       frame=requestAnimationFrame(tick);
     }
     frame=requestAnimationFrame(tick);
   }
   parent.addEventListener('focusin',ev=>{if(ev.target!==play&&frame)stop()});
   function run(){
     if(frame)return stop();
     const c=config;
     if(c.options){
       const order=c.options.map((_,i)=>i);order.push(c.value);
       animate(order,Math.max(2700,950*c.options.length));
     }else animate(c.play||[c.min,c.max,c.value],saline?3700:4200);
   }
   function render(s,trial=false){
     inTrial=trial;
     const carry=saline&&stage===0&&s===1?value:undefined;
     stage=s;stop();parent.dataset.stage=s;
     config=build(page,s);
     if(!config){parent.hidden=true;return}
     parent.hidden=false;
     count.textContent=trial?'':('0'+(s+1)+' / 03');
     parent.setAttribute('aria-label',(saline?'Saline mixture':'Visual explanation')+', step '+(s+1));
     controls.replaceChildren();extras.replaceChildren();
     active=config;slider=null;choices=null;display=null;
     play.hidden=reduce.matches;
     if(active.options){
        const group=el('div','options');group.setAttribute('role','group');
        group.setAttribute('aria-label',active.label||'Compare cases');
        choices=active.options.map((o,i)=>button('option',o,()=>{stop();set(i)}));
        group.append(...choices);controls.append(group);
     }else{
        const wrap=el('label','range');
        slider=el('input','slider');slider.type='range';slider.min=active.min;slider.max=active.max;slider.step=active.step||1;
        slider.setAttribute('aria-label',active.label);display=el('output','out');
        slider.oninput=()=>{stop();set(Number(slider.value))};slider.onpointerdown=stop;
        wrap.append(el('span','name',active.label),slider,display);controls.append(wrap);
     }
     for(const [v,name] of config.presets||[]){
       const b=button('preset',name,()=>animate([value,v],790));
       b.dataset.set=v;extras.append(b);
     }
     set(carry??config.value);
     if(!reduce.matches&&slot.isConnected)slot.animate([{opacity:.46,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:315,easing:'ease-out'});
   }
   function test(v){
     stop();
     if(config.options||value===v)set(v);
     else animate([value,v],760);
   }
   return {node:parent,render,stop,test};
 }
 window.U1Visual={create};
})();
