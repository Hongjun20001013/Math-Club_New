/* One table of contents shared by the five SAT Algebra lessons. */
(()=>{
 'use strict';
 const root=document.querySelector('[data-cm-viewer][data-algebra]');
 if(!root)return;
 const units=[
   ['linear-equations','Linear equations in one variable',30,13],
   ['linear-functions','Linear functions',33,15],
   ['linear-equations-two-variables','Linear equations in two variables',41,22],
   ['systems-of-equations','Systems of linear equations',32,20],
   ['inequalities','Linear inequalities',33,16]
 ];
 const q=sel=>root.querySelector(sel),rail=q('.folio-rail');
 if(!rail)return;
 let left=q('.npc-left');
 if(!left){
   left=document.createElement('div');left.className='npc-left';rail.prepend(left);
   left.append(q('.folio-contents'));
   const plan=q('.ua-plan');if(plan)left.append(plan);
 }
 const dialog=document.createElement('dialog');
 dialog.className='au-index';
 dialog.setAttribute('aria-labelledby','au-title');
 const total=k=>units.reduce((s,u)=>s+u[k],0);
 const art=Array.from({length:21},(_,j)=>'<ellipse cx="190" cy="150" rx="156" ry="'+(36+j*2.5)+'" transform="rotate('+(-78+4.8*j)+' 190 150)" stroke="url(#au-edge)" stroke-width="'+(j%5===0?1.8:0.8)+'"/>').join('');
 dialog.innerHTML='<div class="au-book"><aside><small>SAT MATH　 /　 UNIT 1</small><h2 id="au-title">Algebra</h2><p>5 lessons　·　'+total(2)+' slides</p>'+
 '<svg viewBox="0 0 380 300" fill="none" aria-hidden="true"><defs><linearGradient id="au-edge" x2=".65" y2=".98"><stop stop-color="#7e4bd4"/><stop offset=".46" stop-color="#efddff"/><stop offset="1" stop-color="#9c58fa" stop-opacity=".48"/></linearGradient><radialGradient id="au-pearl" cx=".28" cy=".23" r=".89"><stop stop-color="white"/><stop offset=".3" stop-color="#ffdea1"/><stop offset=".82" stop-color="#bc6134"/><stop offset="1" stop-color="#fff3bd"/></radialGradient></defs><g>'+art+'</g><circle cx="190" cy="150" r="26" fill="url(#au-pearl)"/></svg>'+
 '<a class="au-all" href="/practice/algebra/unit_1_all/0">Practice all '+total(3)+' questions <span>↗</span></a></aside>'+
 '<section><header><strong>Choose a lesson</strong><button type="button" aria-label="Close Unit 1" autofocus>×</button></header>'+
 units.map(([name,title,pages,count],k)=>{
   const n=k+1, here=root.dataset.algebra==='1.'+n;
   return '<div class="au-pair"><a class="au-jump" href="/practice/materials/1-'+n+'-'+name+'?slide=1"'+(here?' aria-current="page"':'')+'><b>1.'+n+'</b><span>'+title+'<small>'+pages+' slides'+(here?'　·　Current lesson':'')+'</small></span></a><a class="au-bank" aria-label="Practice 1.'+n+', '+count+' questions" href="/practice/algebra/1_'+n+'/0">'+count+' Q ↗</a></div>';
 }).join('')+'</section></div>';
 document.body.append(dialog);
 const locked=()=>root.matches('.is-classroom-live');
 function open(){if(locked()||dialog.open)return;q('.folio-menu').open=false;dialog.showModal()}
 function action(text,klass){
   const b=document.createElement('button');b.type='button';b.className=klass;b.textContent=text;
   b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label','Unit 1 · Algebra lessons and practice');b.onclick=open;return b;
 }
 left.prepend(action('Unit 1','au-button'));q('.folio-pop').prepend(action('Unit 1 · Algebra','au-menu'));
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 new MutationObserver(()=>{if(locked()&&dialog.open)dialog.close()}).observe(root,{attributes:true,attributeFilter:['class']});
 window.AlgebraMap={open};
 const url=new URL(location.href);
 if(url.searchParams.get('unit')==='1'){
   url.searchParams.delete('unit');history.replaceState(history.state,'',url);
   window.addEventListener('DOMContentLoaded',open,{once:true});
 }
})();
