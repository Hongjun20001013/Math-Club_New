/* Desmos is the calculator. The separate line lab is opened from the lesson. */
(() => {
  'use strict';
  const M=window.NpCalculatorMath;
  window.NpLessonCalculator=function(panel,showDesmos,close) {
    const q=s=>panel.querySelector(s),all=s=>Array.from(panel.querySelectorAll(s));
    const postLines=q('[data-calc-post="lines"]');
    const {printable,decimal,fracText,fracTex}=M;
    let mode='desmos',toastTimer;
    const text=(tag,str)=>{const n=document.createElement(tag);n.textContent=str;return n;};
    const showMessage=message=>{
      const el=q('.ncalc-toast');
      el.textContent=message;el.hidden=false;
      clearTimeout(toastTimer);
      toastTimer=setTimeout(()=>el.hidden=true,3200);
    };
    async function send(latex) {
      if(!window.NpBoard?.appendMath) {showMessage('The board is unavailable.');return;}
      close();
      try {
        if(await window.NpBoard.appendMath(latex)!==false)return;
      } catch {}
      window.NpDesmos.open();
      showMessage('The board needs the math editor to add this expression.');
    }
    const plot=q('.ncalc-plot'),coeff=all('.ncalc-coeff input'),solution=q('.ncalc-solution'),reveal=q('[data-calc-reveal]');
    const pairs=[[2,-5,0,9],[3,2,3,5],[4,2,4,2],[-2,6,1,2]];
    const eq=(m,b)=>m===0?String(b):(m===1?'':m===-1?'-':m)+'x'+(b===0?'':b>0?'+'+b:String(b));
    let shown=false,pairIndex=0,current=null,drag=null,viewport=null;
    function graph([a,b,c,d],model) {
      const w=Math.max(220,plot.clientWidth),h=Math.max(140,plot.clientHeight);
      const x=model.x?M.numeric(model.x):0,y=model.y?M.numeric(model.y):0;
      const radius=drag?.radius??Math.max(Math.abs(x)*1.38,5);
      const height=drag?.height??Math.max(4,Math.abs(b)*1.35,Math.abs(d)*1.35,Math.abs(y)*1.35);
      viewport={radius,height};
      const midX=w*.5,midY=h*.5,px=midX/radius,py=midY/height;
      const X=v=>midX+v*px,Y=v=>midY-v*py;
      let grid='',axes='',labels='';
      for(const axis of ['x','y']){
        const horiz=axis==='x',ext=horiz?radius:height;
        const rough=ext/(horiz?Math.max(2,Math.floor(w/112)):Math.max(1,Math.floor(h/62)));
        const order=10**Math.floor(Math.log10(rough));
        const stride=[1,2,5,10].find(k=>k*order>=rough)*order;
        const steps=Math.floor(ext/stride*2);
        for(let j=-steps;j<=steps;j++) {
          const v=j*stride/2,point=horiz?X(v):Y(v),path=horiz?'M'+point+' 0V'+h:'M0 '+point+'H'+w;
          if(!j)axes+=path;
          else grid+=path;
          if(j%2||!j||Math.abs(v)>ext*.89)continue;
          labels+='<text x="'+(horiz?point:midX-7)+'" y="'+(horiz?midY+16:point+4)+'" text-anchor="'+(horiz?'middle':'end')+'">'+
            printable(Math.abs(v)>=1e5?v.toExponential(0):decimal(v))+'</text>';
        }
      }
      const line=(m,k,color,dashed)=>'<path d="M0 '+Y(k-radius*m)+'L'+w+' '+Y(k+radius*m)+'" stroke="'+color+
        '" stroke-width="3" '+(dashed?'stroke-dasharray="8 6"':'')+'/>';
      let dot='';
      if(shown&&model.x)dot='<g class="ncalc-point" transform="translate('+X(x)+' '+Y(y)+')"><circle r="11" fill="#ffe4a2" opacity=".26"/><circle r="5" fill="#ffd36f" stroke="white" stroke-width="2"/></g>';
      plot.innerHTML='<svg width="100%" height="100%" role="img" aria-label="Line A is solid and line B is dashed." viewBox="0 0 '+w+' '+h+'">'+
        '<path d="'+grid+'" stroke="#ffffff18"/><path d="'+axes+'" stroke="#c2aaf482"/><g fill="#e0d4fa">'+labels+
        '<text x="'+(w-14)+'" y="'+(midY-7)+'">x</text><text x="'+(midX+7)+'" y="15">y</text></g>'+
        line(a,b,'#c19aff',false)+line(c,d,'#ffd387',true)+dot+'</svg>';
    }
    function updateLines() {
      const raw=coeff.map(el=>el.value);
      const values=raw.map(Number);
      try {
        const m=M.lines(raw);
        current={values,m};
        const prompt=q('.ncalc-line-prompt strong');
        const label=printable(eq(values[0],values[1])+' = '+eq(values[2],values[3]));
        prompt.textContent=label.replace(/([0-9x])([+−-])/gu,'$1 $2 ').replaceAll('x','𝑥');
        prompt.title=prompt.textContent;
        graph(values,m);
        reveal.disabled=postLines.disabled=false;
        if(!shown) solution.textContent='Drag a line or edit the numbers. How many solutions do you predict?';
        else {
          const [a,b,c,d]=values;
          const balance=printable(eq(+(a-c).toFixed(4),0)+' = '+(+(d-b).toFixed(4)));
          const copy=m.kind==='all'?['All real numbers','Same slope and intercept. The lines coincide.']:
            m.kind==='none'?['No solution','Same slope, different intercepts. The lines are parallel.']:
            ['One solution   ·   x = '+printable(fracText(m.x)),balance+'   ·   Lines meet at ('+printable(fracText(m.x))+', '+printable(fracText(m.y))+').'];
          solution.replaceChildren(text('strong',copy[0]),text('span',copy[1]));
        }
      } catch(err) {
        current=null;
        q('.ncalc-line-prompt strong').textContent='Check the coefficients';
        plot.replaceChildren();
        solution.textContent=err.message;
        reveal.disabled=postLines.disabled=true;
      }
      reveal.textContent=shown?'Hide solution':'Show solution';
      reveal.setAttribute('aria-pressed',shown);
    }
    // Translate a line by moving its intercept. Keep the coordinate system
    // still while dragging, then fit the new intersection on release.
    plot.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||!current||!viewport)return;
      const rect=plot.getBoundingClientRect();
      const [a,b,c,d]=current.values;
      const sx=rect.width/(2*viewport.radius), sy=rect.height/(2*viewport.height);
      const x=(e.clientX-rect.left-rect.width/2)/sx, y=(rect.height/2-e.clientY+rect.top)/sy;
      const dist=(m,k)=>Math.abs(m*x+k-y)*sy/Math.hypot(1,m*sy/sx);
      const first=dist(a,b),second=dist(c,d);
      if(Math.min(first,second)>22)return;
      const i=first===second?(x<=0?1:3):(first<second?1:3);
      drag={...viewport,id:e.pointerId,i,k:current.values[i],start:e.clientY,sy};
      plot.setPointerCapture(e.pointerId);e.preventDefault();
    };
    plot.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id||Math.abs(e.clientY-drag.start)<1)return;
      const k=drag.k+(drag.start-e.clientY)/drag.sy;
      const step=drag.height>40?1:0.5;
      coeff[drag.i].value=Math.max(-999,Math.min(999,Math.round(k/step)*step));
      updateLines();
    };
    plot.onlostpointercapture=()=>{drag=null;updateLines();};
    coeff.forEach(el=>el.oninput=updateLines);
    reveal.onclick=()=>{shown=!shown;updateLines();};
    function loadPair(values) {
      shown=false;
      coeff.forEach((el,i)=>el.value=values[i]);
      updateLines();
    }
    q('[data-calc-example]').onclick=()=>loadPair(pairs[pairIndex=(pairIndex+1)%pairs.length]);
    postLines.onclick=()=>{
      if(!current)return;
      const {values:[a,b,c,d],m}=current;
      let latex=eq(a,b)+'='+eq(c,d);
      if(shown)latex+='\\quad\\Rightarrow\\quad '+(m.x?'x='+fracTex(m.x):m.kind==='all'?'x\\in\\mathbb{R}':'\\varnothing');
      send(latex);
    };
    if(window.ResizeObserver)new ResizeObserver(()=>{if(current&&mode==='lines'&&plot.clientWidth)graph(current.values,current.m);}).observe(plot);
    const add=q('[data-nd-add]'),remove=q('[data-nd-remove]'),board=q('[data-nd-board]');
    const large=q('[data-nd-project]'),help=q('[data-nd-help]'),bar=q('[data-nd-actions]');
    const ids=['np-lesson-left','np-lesson-right'];
    const mark='np-lesson-intersection',check=q('[data-nd-check]');
    let api=null,loadId=0,savedPair=null;
    function samePair(rows){
      return savedPair && ids.every((id,i)=>rows.some(row=>row.id===id&&row.latex===savedPair.latex[i]));
    }
    function updateControls(){
      if(mode!=='desmos')return;
      const item=window.NpTeach?.equation();
      const rows=api?.getExpressions()||[];
      const hasPair=rows.some(row=>ids.includes(row.id));
      remove.hidden=!hasPair;
      const onSlide=item?.[2];
      const matches=onSlide&&samePair(rows)&&savedPair.values.every((v,i)=>Number(v)===Number(onSlide[i]));
      add.hidden=!onSlide||!!matches;add.disabled=!api;
      const marked=rows.some(r=>r.id===mark);
      check.hidden=!samePair(rows);
      check.setAttribute('aria-pressed',String(marked));
      if(!check.hidden)check.textContent=marked?'Hide point':savedPair.model.x?'Show point':'Compare lines';
      if(check.hidden&&marked)api.removeExpression({id:mark});
      if(!add.hidden)add.textContent=(hasPair?'Replot  ':'Plot  ')+item[0].replace(/^[ABC] · /,'');
      board.disabled=!rows.some(row=>row.latex);
      large.disabled=!api;
      if(api)large.setAttribute('aria-pressed',String(!!api.settings.projectorMode));
    }
    document.addEventListener('np-cm-slide-rendered',()=>{if(api)queueMicrotask(updateControls);});
    document.addEventListener('change',e=>{
      if(api&&e.target.matches('.nt-equation,[data-coeff]'))updateControls();
    });
    function plotPair(values){
      if(!values||!api)return;
      const [a,b,c,d]=values;
      const model=M.lines(values);
      savedPair=null;
      api.removeExpression({id:mark});
      // Own just two rows. Never clear or renumber expressions typed by the teacher.
      api.setExpressions([{id:ids[0],latex:'y='+eq(a,b),color:'#6040cb'},
        {id:ids[1],latex:'y='+eq(c,d),color:'#c66b16',lineStyle:Desmos.Styles.DASHED}]);
      savedPair={model,values:values.slice(),latex:ids.map(id=>api.getExpressions().find(r=>r.id===id)?.latex)};
      const x=model.x?M.numeric(model.x):0,y=model.y?M.numeric(model.y):b;
      const half=Math.max(6,Math.abs(x)*1.2);
      const mid=x*.73,alt=y/2;
      const height=Math.max(5,Math.abs(y)*.76,Math.abs(b-alt)*1.14,Math.abs(d-alt)*1.14);
      api.setMathBounds({left:mid-half,right:mid+half,bottom:alt-height,top:alt+height});
      updateControls();
    }
    add.onclick=()=>plotPair(window.NpTeach?.equation()?.[2]);
    check.onclick=()=>{
      const rows=api.getExpressions();
      if(!samePair(rows))return;
      if(rows.some(r=>r.id===mark)){api.removeExpression({id:mark});updateControls();return;}
      const {x,y,kind}=savedPair.model;
      if(!x){showMessage(kind==='none'?'Parallel lines · No solution':'Coincident lines · All real numbers');return;}
      const label=printable('('+fracText(x)+', '+fracText(y)+')');
      api.setExpression({id:mark,latex:'('+fracTex(x)+','+fracTex(y)+')',
        label,showLabel:true,color:'#5730ba',pointSize:12});
      updateControls();
    };
    remove.onclick=()=>{
      savedPair=null;
      for(const id of [...ids,mark])api.removeExpression({id});
      updateControls();
    };
    large.onclick=()=>{api.updateSettings({projectorMode:!api.settings.projectorMode});updateControls();};
    board.onclick=()=>{
      const row=api?.getExpressions().filter(row=>row.latex).at(-1);
      if(row)send(row.latex);
    };
    q('[data-nd-plot]').onclick=()=>{if(current)window.NpDesmos.openDesmos(current.values);};
    q('[data-nd-retry]').onclick=()=>select('desmos');
    async function select(next,pair){
      const id=++loadId;
      mode=next;
      const lab=mode==='lines';
      panel.dataset.calculator=mode;
      panel.setAttribute('aria-label',lab?'Line lab':'Desmos graphing calculator');
      q('[data-calc-title]').textContent=lab?'Line lab':'Desmos';
      all('[data-calc-screen]').forEach(el=>el.hidden=el.dataset.calcScreen!==mode);
      q('.ncalc-toast').hidden=help.hidden=true;
      bar.hidden=lab;
      if(lab){updateLines();return;}
      updateControls();
      const desmos=await showDesmos();
      if(id!==loadId)return;
      if(!desmos){help.hidden=false;return;}
      if(!api){
        api=desmos;
        api.observeEvent('change.novelprep',updateControls);
      }
      if(pair)plotPair(pair);
      updateControls();
      api.resize();
    }
    panel.addEventListener('keydown',e=>{
      if((e.key==='Escape'&&!e.defaultPrevented)||(e.shiftKey&&e.code==='KeyD'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&window.__NP_DESMOS__?.enableShortcut!==false)){
        e.preventDefault();close();e.stopPropagation();return;
      }
      if(mode==='lines')e.stopPropagation();
    });
    return {select,mode:()=>mode,lines:(a,b,c,d)=>{select('lines');loadPair([a,b,c,d]);}};
  };
})();
