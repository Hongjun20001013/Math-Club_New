/* The course header and annotation rail share actions. They do not own
   grading or write to either student's or teacher's answer records. */
(() => {
  'use strict';
  const icons={
    cursor:'M4 3l6 18 2.8-7.7L21 10 4 3Z',
    pen:'M15.2 5.8 18 3a2 2 0 0 1 3 3L8 19l-5 2 2-5 10.2-10.2Zm-1 1 3 3M5 16l3 3',
    highlighter:'m4 14 10-11 7 6-10 11-7-6Zm0 0-2 5 5 2 3-2m-1-10 7 6M14 22h8',
    laser:'m3 21 11-11m-3 0 3 3M17 2v3m2.5 1.5L22 4M19 10h3M13 4l-2-2M18 13l2 2',
    smart:'M3 8 8 2l5 6H3Zm0 4h9v9H3zM21 15a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
    math:'M2 12h3l3 8 5-17h9m-9 9 7 7m0-7-7 7',
    eraser:'m3 13 10-10a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3L11 21H8l-5-5a2 2 0 0 1 0-3ZM8 8l8 8m-5 5h10',
    undo:'M9 5 3 11l6 6M4 11h11a6 6 0 0 1 6 6v2',
    redo:'m15 5 6 6-6 6m5-6H9a6 6 0 0 0-6 6v2',
    board:'M3 4h18v13H3zM8 21l4-4 4 4M7 12l3-3 3 3 4-4',
    calc:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Zm2 4h8v2H8zM8 12h.1M12 12h.1M16 12h.1M8 15h.1M12 15h.1M16 15v3M8 18h.1M12 18h.1',
    close:'M6 6l12 12M6 18 18 6',
    line:'M4 20 20 4',arrow:'M4 20 20 4M8 4h12v12',
    rect:'M3 5h18v14H3z',ellipse:'M21 12a9 7 0 1 1-18 0 9 7 0 1 1 18 0Z',
    auto:'M9 3q0 8 8 8-8 0-8 9 0-9-7-9 7 0 7-8ZM19 2v6m-3-3h6m-3 11v5m-2.5-2.5h5',
    graph:'M4 3v17h17M2 12h19M12 2v20M5 18 20 4'
  };
  const svg=name=>'<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>';
  const make=(name,label,title=label)=>{
    const b=document.createElement('button');
    b.type='button';b.title=title;b.setAttribute('aria-label',label);
    b.innerHTML=svg(name)+'<span>'+label+'</span>';
    return b;
  };
  const tools=[
    ['cursor','Interact','V'],['pen','Pen','P'],['highlighter','Highlight','H'],
    ['laser','Laser','L'],['smart','Shapes','M'],['math','Math','G'],['eraser','Eraser','E']
  ];
  const root=document.querySelector('[data-cm-viewer]');
  let header,dock,mathPane,shapePane,formula,graph,board,placement,items=[],slide;
  const pressed=(b,on)=>b?.setAttribute('aria-pressed',String(on));
  function linkBoard(){
    const panel=document.querySelector('#np-board-panel');
    if(!window.NpInk.available()||!panel?.querySelector('.npb-footer'))return;
    const pin=make('pen','To slide','Place a visible formula on this slide');
    pin.className='nt-pin';pin.hidden=true;
    panel.querySelector('.npb-paper-tools').after(pin);
    function value(){
      const fields=[...panel.querySelectorAll('.np-board-line:not(.npb-covered) math-field')];
      const usable=fields.filter(f=>f.getValue?.('latex')?.trim());
      return (usable.find(f=>f.closest('.np-board-line.is-active'))||usable.at(-1))?.getValue('latex')?.trim();
    }
    const update=()=>{
      const latex=value();
      pin.hidden=!latex||panel.classList.contains('is-draw-mode');
      pin.disabled=!!latex&&latex.length>500;
      pin.title=pin.disabled?'Use a shorter formula (500 characters or fewer)':'Place this formula on the slide · '+(latex||'');
    };
    new MutationObserver(update).observe(panel,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
    panel.addEventListener('input',update);
    panel.addEventListener('focusin',update);
    pin.onclick=()=>{
      const latex=value();
      if(latex&&window.NpInk.placeFormula(latex))window.NpBoard.close();
    };
  }
  function mount(view){
    linkBoard();
    const target=view.querySelector('.folio-tools');
    if(!target)return;
    header=document.createElement('div');header.className='nt-actions';
    header.setAttribute('role','group'); header.setAttribute('aria-label','Lesson workspace');
    const pen=make('pen','Pen','Annotate this slide (Shift+P)');
    const board=make('board','Board','Teaching board (Shift+B)');
    const calc=make('calc','Desmos','Desmos graphing calculator (Shift+D)');
    if(window.NpInk.available()){
      pen.dataset.ntPen='';pen.onclick=()=>window.NpInk.toggle();
      header.append(pen);
    }
    board.dataset.ntBoard='';calc.dataset.ntCalc='';
    board.onclick=()=>{window.NpDesmos.close();window.NpBoard.toggle();};
    calc.onclick=()=>window.NpDesmos.toggle();
    header.append(board,calc);target.prepend(header);
    const reflect=()=>{
      pressed(pen,window.NpInk.isExpanded());
      pressed(board,!!window.NpBoard?.isOpen());
      pressed(calc,!!window.NpDesmos?.isGraphing?.());
    };
    const observer=new MutationObserver(reflect);
    for(const panel of document.querySelectorAll('#np-desmos-panel,#np-board-panel')){
      observer.observe(panel,{attributes:true,attributeFilter:['class','aria-hidden','data-calculator']});
    }
    reflect();
  }

  // Carry only the problem, never its answer, into another tool.
  function currentExamples(){
    if(root.dataset.lessonSlug!=='1-1-linear-equations')return [];
    const n=Number(root.dataset.s11);
    if(n===3||n===5)return [['2x − 5 = 9','2x-5=9',[2,-5,0,9]]];
    if(n===4)return [['3x + 4 = 13','3x+4=13',[3,4,0,13]]];
    if(n===6)return [
      ['A · 2x + 3 = 7','2x+3=7',[2,3,0,7]],
      ['B · 3x + 2 = 3x + 5','3x+2=3x+5',[3,2,3,5]],
      ['C · 4x + 2 = 2(2x + 1)','4x+2=2(2x+1)',[4,2,4,2]]
    ];
    if(n===7){
      const m=Number(root.querySelector('[data-coeff=m]')?.value);
      const b=Number(root.querySelector('[data-coeff=b]')?.value);
      if(!Number.isFinite(m)||!Number.isFinite(b))return [];
      const rhs=m?(m===1?'':m===-1?'-':m)+'x'+(b>0?'+'+b:b<0?b:''):String(b);
      return [['2x + 3 = '+rhs.replaceAll('-','−'),'2x+3='+rhs,[2,3,m,b]]];
    }
    return [];
  }
  function updateMath(){
    const next=currentExamples();
    if(!next.length){
      // MathJax stores original TeX on its math items. Only import visible
      // expressions inside this slide, excluding unopened solution steps.
      for(const m of window.MathJax?.startup?.document?.math||[]){
        if(!m.typesetRoot?.closest('.np-cm-slide-body')||!m.typesetRoot.getClientRects().length)continue;
        if(!m.math||m.math.length>140||!/[=<>]/.test(m.math)||m.math.includes('\\begin'))continue;
        const text=m.typesetRoot.querySelector('mjx-math')?.getAttribute('aria-label')||m.math;
        if(!next.some(item=>item[1]===m.math))next.push([text,m.math]);
        if(next.length===5)break;
      }
    }
    const key=JSON.stringify(next);
    graph.hidden=!next[0]?.[2]||!window.NpDesmos?.openLines;
    if(key===slide)return;
    slide=key;items=next;
    formula.replaceChildren(...items.map((item,i)=>new Option(item[0],String(i))));
    formula.hidden=board.hidden=!items.length;

  }
  function prepare(host,actions){
    dock=host;host.classList.add('nt-ink');
    const $=s=>host.querySelector(s);
    const bar=$('.np-cm-ink-rail');
    bar.setAttribute('role','group');
    bar.setAttribute('aria-label','Slide annotation');
    const group=$('.np-cm-ink-rail-group--tools');
    for(const [tool,label,key] of tools){
      const btn=$('[data-ink-tool="'+tool+'"]')||make(tool,label);
      btn.className='np-cm-ink-chip';btn.dataset.inkTool=tool;
      btn.title=label+' ('+key+')';
      btn.setAttribute('aria-label',label);
      btn.innerHTML=svg(tool)+'<span>'+label+'</span>';
      group.append(btn);
    }
    const colors=$('.np-cm-ink-rail-group--colors');
    for(const [color,name] of [['#f3ad23','Amber'],['#ffffff','White']]){
      const b=document.createElement('button');
      b.type='button';b.dataset.inkColor=color;b.className='np-cm-ink-swatch';
      b.setAttribute('aria-label',name);colors.append(b);
    }
    for(const b of colors.children){
      b.style.setProperty('--swatch',b.dataset.inkColor);
      b.title=b.getAttribute('aria-label');
    }
    for(const b of host.querySelectorAll('[data-ink-size]'))b.setAttribute('aria-label',b.title);
    const undo=$('[data-ink-undo]');
    undo.innerHTML=svg('undo');undo.setAttribute('aria-label','Undo');
    const redo=make('redo','Redo','Redo (Ctrl or ⌘ + Shift + Z)');
    redo.dataset.inkRedo='';redo.className='np-cm-ink-chip';redo.onclick=actions.redo;
    undo.after(redo);
    $('[data-ink-collapse]').innerHTML=svg('close');
    shapePane=document.createElement('div');shapePane.className='nt-shapes';shapePane.hidden=true;
    for(const [type,label] of [['auto','Auto'],['line','Line'],['arrow','Arrow'],['rect','Box'],['ellipse','Oval']]){
      const b=make(type,label);b.dataset.ntShape=type;b.onclick=()=>actions.shape(type);
      shapePane.append(b);
    }
    const hint=document.createElement('span');
    hint.textContent='Hold Shift to constrain';shapePane.append(hint);
    bar.after(shapePane);
    mathPane=$('[data-ink-math-row]');
    placement=document.createElement('button');placement.type='button';
    placement.className='nt-place';placement.hidden=true;
    placement.onclick=()=>$('[data-ink-tool=math]').click();
    mathPane.before(placement);
    const symbols=document.createElement('div');symbols.className='nt-stamps';
    symbols.append(...mathPane.querySelectorAll('[data-ink-stamp]'));
    const fx=$('[data-ink-formula-open]');fx.textContent='ƒx  Formula';
    formula=document.createElement('select');
    formula.setAttribute('aria-label','Equation on this slide');formula.className='nt-equation';
    board=make('board','To board','Copy the equation to your private board');
    graph=make('graph','Graph','Compare the two sides as lines');
    board.dataset.ntCopy='';graph.dataset.ntGraph='';
    board.onclick=async()=>{
      const item=items[formula.selectedIndex];
      if(!item||board.disabled)return;
      board.disabled=true;
      try{
        window.NpDesmos.close();
        const added=await window.NpBoard?.appendMath?.(item[1]);
        if(!added)throw Error();
        board.querySelector('span').textContent='Added';
      }catch{
        board.querySelector('span').textContent='Try again';
      }finally{
        board.disabled=false;
        setTimeout(()=>{board.querySelector('span').textContent='To board';},1400);
      }
    };
    graph.onclick=()=>{
      const lines=items[formula.selectedIndex]?.[2];
      if(lines){
        if(window.NpBoard.isOpen())window.NpBoard.close();
        window.NpDesmos.openLines(...lines);
      }
    };
    mathPane.replaceChildren(formula,board,graph,fx,symbols);
    document.addEventListener('np-cm-slide-rendered',()=>{
      if(!mathPane.hidden)queueMicrotask(updateMath);
    });
  }
  function sync(host,state){
    if(!dock||host!==dock)return;
    host.dataset.ntMode=state.tool;
    pressed(header?.querySelector('[data-nt-pen]'),state.open);
    shapePane.hidden=state.tool!=='smart';
    placement.hidden=!state.placement;
    if(state.placement){
      placement.textContent=(state.live?'Tap to share on this slide':'Tap the slide to place')+'   ·   Cancel ×';
      placement.title=state.placement;
    }
    for(const b of host.querySelectorAll('[data-nt-shape]'))pressed(b,b.dataset.ntShape===state.shape);
    for(const b of host.querySelectorAll('[data-ink-tool],[data-ink-size],[data-ink-color]'))pressed(b,b.classList.contains('is-active'));
    if(state.tool==='math')updateMath();
  }
  function equation(){
    const list=currentExamples();
    return list[formula?.selectedIndex]||list[0];
  }
  window.NpTeach={mount,prepare,sync,equation};
})();
