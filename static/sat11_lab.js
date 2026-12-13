/* Use the same input in the expression and the diagram. These two scenes
   are experiments, independent of the graded response and step checker. */
(() => {
  'use strict';
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    return node;
  };
  const line=(x1,y1,x2,y2,style)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+style+'/>';
  const text=(x,y,content,style='')=>'<text x="'+x+'" y="'+y+'" '+style+'>'+content+'</text>';
  const frac=(n,d)=>'<span class="npl-frac"><span>'+n+'</span><span>'+d+'</span></span>';
  const svgOpen=(box='0 0 520 230')=>'<svg viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">';
  const purple='#d7bcff',gold='#ffda91';

  function choose(view,variable,values,initial,update){
    const controls=el('div','npl-options');
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label','Try a value of '+variable);
    controls.innerHTML='<span class="npl-letter"><i>'+variable+'</i> =</span>';
    const entries=values.map(v=>{
      const b=el('button');
      b.type='button';
      const rational=variable==='k';
      b.innerHTML=rational?frac(v,17):String(v);
      b.setAttribute('aria-label',variable+' = '+v+(rational?'/17':''));
      b.onclick=()=>apply(v);
      controls.append(b);
      return b;
    });
    function apply(value){
      entries.forEach((b,i)=>b.setAttribute('aria-pressed',String(values[i]===value)));
      update(value);
    }
    view.append(controls);
    apply(initial);
    return apply;
  }
  function test(view,diagram,caption){
    const row=el('div','npl-eq');
    row.setAttribute('role','img');
    view.prepend(row);
    const cells=(n,y,color,section)=>Array.from({length:16},(_,i)=>{
      const style=section && i>=n-4?'lilac':color;
      const px=31+29*i;
      return '<g transform="translate('+px+' '+y+')">'+
        '<rect x="0" y="0" width="25" height="40" rx="6" fill="#130e28" stroke="#cbb8ff40"/>'+
        (i<n?'<g class="npl-bar" style="--lag:'+i*15+'ms"><rect width="25" height="40" rx="6" fill="url(#npl-'+style+')" stroke="'+(style==='gold'?'#ffda9a':'#d6baff')+'" stroke-opacity=".8"/>'+
        '<path d="M4 12Q4 4 12 4H21" fill="none" stroke="white" stroke-opacity=".65" stroke-width="2" stroke-linecap="round"/></g>':'')+'</g>';
    }).join('');
    const materials='<defs>'+[
      ['gold','#fff4ce','#ffc465','#c67d2d'],['violet','#d4bdff','#9966ff','#6132b3'],['lilac','#faf4ff','#e2ceff','#a896eb']
    ].map(([name,light,mid,dark])=>'<linearGradient id="npl-'+name+'" x2=".25" y2="1"><stop stop-color="'+light+'"/><stop offset=".43" stop-color="'+mid+'"/><stop offset=".88" stop-color="'+dark+'"/><stop offset="1" stop-color="'+mid+'"/></linearGradient>').join('')+'</defs>';
    choose(view,'x',[1,2,3,4],2,x=>{
      const n=3*x+4;
      const width=29*x;
      const top=Array.from({length:4},(_,i)=>{
        const a=31+i*width,b=a+(i===3?116:width)-4;
        return '<path d="M'+a+' 40v-6H'+b+'v6" fill="none" stroke="#e3caff" stroke-width="1.6"/>'+
          text((a+b)/2,25,i===3?4:x,'text-anchor="middle" fill="'+(i===3?'#fff5ff':purple)+'"');
      }).join('');
      const boundary=29*13+29;
      const comparison=n===13?'=':n>13?'&gt;':'&lt;';
      const total=n===13?'':' = <b>'+n+'</b>';
      // Bracket the difference in groups of three. One more unit of x
      // contributes one tile to each of the three variable groups.
      const gap=Array.from({length:n>13?3:(13-n)/3},(_,i)=>{
        const left=29+29*(n>13?(i+1)*x-1:n+3*i);
        return '<rect x="'+left+'" y="50" width="'+(n>13?29:86)+'" height="48" rx="8" fill="#ffd5871c" stroke="#ffde9e" stroke-width="2" stroke-dasharray="5 3"/>';
      }).join('');
      row.innerHTML='<span>3('+x+') + 4'+total+'</span><span class="npl-sign">'+comparison+'</span><b class="npl-fixed">13</b>';
      row.setAttribute('aria-label','At x = '+x+', the left side is '+n+' and the right side is 13.');
      diagram.innerHTML=svgOpen()+materials+top+cells(n,54,'violet',true)+gap+cells(13,135,'gold',false)+
        line(boundary,101,boundary,129,'stroke="'+gold+'" stroke-width="2" stroke-dasharray="4 3"')+
        '<path d="M31 189v7H'+(boundary-2)+'v-7" fill="none" stroke="'+gold+'" stroke-width="1.6"/>'+
        text((31+boundary)/2,223,13,'text-anchor="middle" fill="'+gold+'"')+'</svg>';
      view.dataset.hit=String(n===13);
      caption.textContent={
        1:'6 short. Each step up adds 3 tiles. How many steps do you need?',
        2:'The top row is 3 short. Should each group gain a tile or lose one?',
        3:'Both rows have 13. Why would raising x again overshoot?',
        4:'The top row has 3 extra. Which groups could each lose one tile?'
      }[x];
    });
  }
  function slopes(view,diagram,caption){
    const legend=el('div','npl-legend');
    legend.setAttribute('role','img');
    view.prepend(legend);
    // Window −3 ≤ x ≤ 3, 26 ≤ y ≤ 50. The slopes are 3m/17 and
    // 48/17. Their crossing is x = 17/(16−m) unless m = 16.
    const X=x=>260+x*76;
    const Y=y=>112-(y-38)*8.5;
    const plot=(slope,offset,color)=>{
      const lo=Math.max(-3,(26-offset)/slope),hi=Math.min(3,(50-offset)/slope);
      return line(X(lo),Y(offset+slope*lo),X(hi),Y(offset+slope*hi),
        'class="npl-stroke" pathLength="1" stroke="'+color+'" stroke-width="4" stroke-linecap="round"');
    };
    let grid='';
    for(let i=-3;i<=3;i++){
      grid+=line(X(i),10,X(i),214,'stroke="#dbbfff" opacity="'+(i===0 ? .5 : .16)+'"');
      grid+=text(X(i),239,i<0?'−'+Math.abs(i):i,'text-anchor="middle"');
    }
    for(let j=26;j<=50;j+=4){
      grid+=line(X(-3),Y(j),X(3),Y(j),'stroke="#eddfff" opacity=".14"');
      grid+=text(24,Y(j)+5,j,'text-anchor="end"');
    }
    grid+=text(518,239,'x','text-anchor="end" font-style="italic"')+text(12,-8,'y','font-style="italic"');
    return choose(view,'k',[8,16,24,48],8,m=>{
      const same=m===16;
      legend.innerHTML='<span>'+frac(3*m,17)+'<i>x</i> + 39</span><span>'+frac(48,17)+'<i>x</i> + 36</span>';
      legend.setAttribute('aria-label','Purple line, y = ('+3*m+'/17)x + 39. Gold line, y = (48/17)x + 36.');
      let mark;
      if(same){
        mark=line(X(0),Y(39),X(0),Y(36),'stroke="#fff" stroke-width="2" stroke-dasharray="3 2"')+
          '<circle cx="260" cy="'+Y(39)+'" r="5" fill="'+purple+'"/><circle cx="260" cy="'+Y(36)+'" r="5" fill="'+gold+'"/>'+
          text(260,Y(39)-13,39,'text-anchor="middle" fill="'+purple+'"')+text(260,Y(36)+25,36,'text-anchor="middle" fill="'+gold+'"');
      }else{
        const u=17/(16-m),v=48/17*u+36;
        mark='<g class="npl-meet" transform="translate('+X(u)+' '+Y(v)+')"><circle r="18" fill="#fff" opacity=".17"/><circle r="9" fill="#fffce7" stroke="#6645bb" stroke-width="2"/></g>';
      }
      diagram.innerHTML=svgOpen('-4 -28 528 275')+grid+plot(48/17,36,gold)+plot(3*m/17,39,purple)+mark+'</svg>';
      view.dataset.hit=String(same);
      const feedback={
        8:'The purple slope is half the gold slope. How could you double it?',
        16:'Equal slopes, but 39 ≠ 36. The lines stay 3 units apart vertically.',
        24:'3 × 24 = 72. The purple slope is too steep. Which numerator gives 48?',
        48:'The slope is 3k. With 48 on top you get 3 × 48 = 144. Try a smaller numerator.'
      };
      caption.textContent=feedback[m];
    });
  }
  window.NPLab=(body,n)=>{
    const panel=body.querySelector('.folio-visual .folio-panel');
    if(!panel||panel.querySelector('.npl-stage')||![4,8].includes(n))return;
    const view=el('section','npl-stage npl-'+n);
    view.setAttribute('aria-label',n===4?'Substitution experiment':'Compare slopes');
    const diagram=el('div','npl-figure');
    const caption=el('div','npl-hint');
    caption.setAttribute('role','status');
    view.append(diagram,caption);
    if(n===4){
      test(view,diagram,caption);
      panel.querySelectorAll('.s11-step').forEach(s=>s.remove());
    }else{
      const setNumerator=slopes(view,diagram,caption);
      const solution=panel.querySelector('.cm-solution-panel');
      if(solution){
        const left=body.querySelector('.folio-text');
        left.append(solution);
        if(!solution.classList.contains('cm-is-collapsed'))setNumerator(16);
        const reveal=panel.querySelector('[data-cm-reveal-solution]');
        reveal?.addEventListener('click',()=>{
          setNumerator(16);
          requestAnimationFrame(()=>{
            if(!solution.isConnected || innerWidth>800)return;
            solution.scrollIntoView({block:'nearest'});
          });
        });
      }
    }
    panel.classList.add('npl-panel');
    panel.prepend(view);
  };
})();
