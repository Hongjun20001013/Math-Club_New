/* Systems of equations. Every control changes an illustration only. */
(()=>{
'use strict';
const P='#c5a0ff',G='#ffcf7e',M='#80f4d1',W='#faf7ff',L='#d5cbea';
const num=x=>String(+x.toFixed(5)).replace('-','−');
const signed=x=>(x<0?'− ':'+ ')+num(Math.abs(x));
const base=(a,b,c,d,color,w=2,opacity=1,dash='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" stroke="'+color+'" stroke-width="'+w+'" opacity="'+opacity+'" stroke-linecap="round" stroke-dasharray="'+(dash||'none')+'"/>';
const txt=(x,y,t,c=W,n=21,math=false)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="'+(math?'Georgia,serif':'inherit')+'" font-weight="'+(math?500:600)+'" font-size="'+n+'" fill="'+c+'">'+t+'</text>';
const math=(x,y,t,c=W,n=26)=>txt(x,y,String(t).replace(/&[a-z]+;|[xyrtbmpn]+/g,
 m=>m.startsWith('&')?m:'<tspan font-style="italic">'+m+'</tspan>'),c,n,true);
const box=(x,y,w,h,c=P,a=.09,r=12)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" fill-opacity="'+a+'" stroke="'+c+'" stroke-opacity=".38"/>';
const pin=(x,y,c)=>'<circle cx="'+x+'" cy="'+y+'" r="13" fill="'+c+'" opacity=".16"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+c+'" stroke="white" stroke-width="2"/>';
const arrow=(x,y,c)=>'<path d="M'+(x-7)+' '+y+' l7 7 7 -7" fill="none" stroke="'+c+'" stroke-width="2.3" stroke-linecap="round"/>';
const sum=(t,c=M)=>box(58,215,444,57,c,.11,16)+math(280,252,t,c,27);
const opts=(options,value,draw)=>({options,value,draw});
const range=(label,min,max,step,value,draw)=>({label,min,max,step,value,draw,format:num});
const scene=(svg,note)=>({
 svg,note,
 alt:note+' '+[...svg.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').replace('&gt;','>').replace('&lt;','<')).filter(Boolean).join(', ')
});

// Keep the substitution in one piece. The two rows share the same slot.
function substitution(){
 return opts(['Original','Replace y'],0,i=>{
  const row=(y,a,b,c,d)=>math(83,y,a,W,29)+box(175,y-39,210,62,d,.13)+math(280,y,b,d,30)+math(464,y,c,W,29);
  return scene(row(64,'y  =','3x + 2','',G)+base(280,89,280,115,G,2,1,'4 4')+arrow(280,110,G)+
    row(163,'2x  +',i?'(3x + 2)':'y','=  16',i?G:P)+
    sum(i?'2x + 3x + 2 = 16':'2x + y = 16',i?M:P),
    i?'The entire expression moves into the slot, including the 2.':'Look for y in the second rule. What can replace it?');
 });
}
function eliminate(p){
 const x=p===8,cut=x?0:1,cols=x?[['−x','+x','0'],['+ y','+ 3y','+ 4y'],['−3.5','9.5','6']]:
   [['3x','5x','8x'],['+ 2y','− 2y','+ 0'],['16','4','20']];
 return opts(['Line up','Add'],x?1:0,i=>{
  let s=base(35,178,534,178,L,2,.6)+math(27,140,'+',L,29);
  cols.forEach((values,j)=>{
    const cx=[120,273,461][j],off=j===cut,c=off?G:j===2?P:M;
    s+=box(cx-66,13,132,147,c,off ? .17 : .06);
    values.forEach((v,k)=>{
      if(k===2&&!i)return;
      const cy=[63,139,232][k];
      s+=math(cx,cy,v,c,29);
      if(i&&off&&k!==2)s+=base(cx-38,cy+2,cx+38,cy-22,G,3);
    });
    if(i)s+=txt(cx,264,off?'cancel':j===2?'total':'combine',c,17);
  });
  for(const y of [63,139,...(i?[232]:[])])s+=math(368,y,'=',W,28);
  return scene(s,i?(x?'The x terms disappear. Add the signed decimals on the right.':'The y terms disappear. Both right sides contribute to the sum.'):'Which column contains equal and opposite terms?');
 });
}
function share(p){
 const [n,target,symbol]=p===6?[5,14,'x']:p===7?[8,20,'x']:[4,6,'y'];
 return range('Test '+symbol,0,2*target/n,.1,target/n,v=>{
  const w=464/n,hit=Math.abs(v*n-target)<1e-7,c=hit?M:G;
  let s=txt(280,30,n+' equal shares',L,19);
  for(let k=0;k<n;k++){
   const x=48+k*w, h=118*v*n/(2*target);
   s+=box(x+3,60,w-6,118,P,.09,8);
   if(h>0){
     s+=box(x+3,178-h,w-6,h,c,.25,Math.min(h/2,8));
     s+=base(x+9,178-h,x+w-9,178-h,c,3,.92);
   }
   s+=math(x+w/2,207,num(v),W,21);
  }
  s+=base(26,119,534,119,W,2,.75,'4 6');
  return scene(s+sum(n+' × '+num(v)+(hit?' = ':v*n>target?' &gt; ':' &lt; ')+target,c),
    hit?'Each share reaches the dashed target. The total checks out.':'Adjust each share until the total matches the dashed target.');
 });
}

// A bounded coordinate window with individually clipped traces.
function plot(bounds,rules,point,free='x'){
 const [a,b,c,d]=bounds,X=x=>26+287*(x-a)/(b-a),Y=y=>252-220*(y-c)/(d-c);
 let s=box(12,16,316,250,L,.034,17);
 for(let i=0;i<=8;i++){
   const x=a+(b-a)*i/8,y=c+(d-c)*i/8;
   s+=base(X(x),32,X(x),252,L,1,.12)+base(26,Y(y),313,Y(y),L,1,.12);
 }
 s+=base(X(0),32,X(0),252,L,1.7,.7)+base(26,Y(0),313,Y(0),L,1.7,.7);
 s+=math(325,Y(0)+5,'x',L,18)+math(X(0),24,'y',L,18);
 rules.forEach(([m,t,col],i)=>{
   const lo=Math.max(a,Math.min((c-t)/m,(d-t)/m)),hi=Math.min(b,Math.max((c-t)/m,(d-t)/m));
   if(lo>=hi)return;
   const seg=(w,op,dash)=>base(X(lo),Y(m*lo+t),X(hi),Y(m*hi+t),col,w,op,dash);
   s+=seg(11,.11)+seg(4,1,i?'9 7':'');
 });
 if(point){
   const [x,y]=point,u=X(x),v=Y(y);
   if(x>=a&&x<=b&&y>=c&&y<=d){
     s+=base(u,Y(0),u,v,free==='x'?G:L,2,.9,'4 5')+base(X(0),v,u,v,free==='y'?G:L,2,.9,'4 5')+pin(u,v,M);
   }
 }
 return s;
}
const panel=(title,rows,footer,ink=M)=>{
 let s=txt(441,36,title,L,17);
 rows.forEach(([tag,t,c],i)=>{
  s+=txt(441,79+i*87,tag,c,17)+math(441,111+i*87,t,W,23);
 });
 return s+box(344,221,194,48,ink,.12)+txt(441,252,footer,ink,18);
};
function verify(p){
 const [label,lo,hi,step,v,bounds,rules]={
  6:['x',1,4,.1,2.8,[-.8,5,-1,18],[[3,2,P],[-2,16,G]]],
  7:['x',1,4,.1,2.5,[-1,5,-2,10],[[-1.5,8,P],[2.5,-2,G]]],
  8:['y',0,3,.1,1.5,[-1,9,-1,4],[[1,-3.5,P],[-1/3,9.5/3,G]]]
 }[p];
 return range('Test '+label,lo,hi,step,v,u=>{
   const [x,y]=p===8?[u+3.5,u]:[u,rules[0][0]*u+rules[0][1]];
   const [a,b,t,h]=p===6?[y,2*x+y,'3x + 2','2x + y']:p===7?[3*x+2*y,5*x-2*y,'3x + 2y','5x − 2y']:[-x+y,x+3*y,'−x + y','x + 3y'];
   const hit=Math.abs(u-v)<1e-6;
   return scene(plot(bounds,rules,[x,y],label)+panel('('+num(x)+', '+num(y)+')',[[t,num(a),P],[h,num(b),G]],hit?'Both hold':'First only',hit?M:G),
    hit?'Both rules hold at the marked point. Try moving away.':'This point stays on the solid line but misses the dashed line.');
 });
}

// Compare scaled coefficients column by column, including the constants.
const scales={
 10:[['× 1','× 3','× 5'],[[2,3,7],[6,9,21],[10,15,35]],[10,15,35],'All three scale together. Both equations trace the same line.'],
 15:[['× 1','× −1','× −2'],[['−¼',3,'⅔'],['¼','−3','−⅔'],['½','−6','−4/3']],['½','−p',3],'The x terms match. What must −p equal to match the y terms?'],
 17:[['× 1','÷ 2'],[[4,'−16',2],[2,'−8',1]],[2,'−t','−½'],'The x terms match. Can the two different totals ever agree?'],
 22:[['× 1','× 2'],[[2,'−n',5],[4,'−2n',10]],['m','−6',10],'Now m matches 4 and twice n matches 6.'],
 24:[['× 1','× 2'],[['⅜','¼',1],['¾','½',2]],['b/3','½','¾'],'The y terms now match. Compare b/3 with the first column.'],
 26:[['× 1','÷ 2'],[[6,'−4',12],[3,'−2',6]],[3,'−2',6],'All three values match. These are two names for one line.'],
 28:[['× 1','× 2','× 3'],[[4,1,10],[8,2,20],[12,3,30]],[12,3,30],'Even the constant triples. The two equations are equivalent.'],
 30:[['× 1','× 2','× 4'],[['⅝',28,'4/3'],['5/4',56,'8/3'],['5/2',112,'16/3']],['5/2','m','−4'],'The x terms agree. Which number must m match?']
};
function compare(p){
 const [options,rows,goal,note]=scales[p],k=options.length-1,first=[22,24,26].includes(p)?'Line 2':'Line 1';
 return opts(options,k,i=>{
  let s=txt(66,85,first,P,17)+txt(66,185,options[i],W,19)+txt(66,251,first==='Line 2'?'Line 1':'Line 2',G,17);
  rows[i].forEach((v,j)=>{
    const x=186+141*j,c=v===goal[j]?M:P;
    s+=txt(x,26,['x coefficient','y coefficient','constant'][j],L,17)
      +box(x-60,45,120,60,P,.10)+math(x,84,rows[0][j],P)
      +base(x,106,x,133,c,2,.85)+arrow(x,128,c)
      +box(x-60,145,120,60,c,.13)+math(x,184,v,c)
      +math(x,251,goal[j],v===goal[j]?M:G);
  });
  return scene(s,i===k?note:'Scale every column by the same factor. Which entries match?');
 });
}

const models={
 10:[-2,4,1,[-4,8,-3,5],-2/3,7/3,'y','2x + 3y','10x + 15y',7,35],
 21:[-1,5,2,[-2,6,-4,12],-2,8,'x','2x + y','2t + (8 − 2t)',8,8],
 26:[-1,5,3,[-2,6,-6,6],1.5,-3,'x','3x − 2y','6x − 4y',6,12],
 28:[-1,4,2,[-2,5,-8,16],-4,10,'x','4x + y','12x + 3y',10,30]
};
function trace(p,stage){
 const [min,max,value,bounds,m,b,axis,a1,a2,k,h]=models[p===12?10:p],letter=p===21?'t':'r';
 return range('Choose '+letter,min,max,.5,value,u=>{
   const x=axis==='x'?u:(u-b)/m,y=m*x+b,pair='('+num(x)+', '+num(y)+')';
   if(stage===0){
     const pos=54+(u-min)/(max-min)*452;
     let s=math(280,41,p===21?'2x + y = 8':'x = (7 − 3r) / 2,     y = r',W,27)+base(54,118,506,118,P,3);
     for(let n=min;n<=max;n++){
       const q=54+(n-min)/(max-min)*452;
       s+=base(q,112,q,124,L,2)+math(q,152,num(n),L,20);
     }
     return scene(s+pin(pos,118,G)+math(pos,94,letter+' = '+num(u),G,21)
       +sum(p===21?'( '+num(u)+',  ? )':pair),p===21?'The first coordinate is free. Which height goes with it?':'Try a candidate point. Its second coordinate is always r.');
   }
   if((p===12&&stage===1)||(p!==12&&stage===2&&p!==10)){
     // Start at zero, walk through the two signed terms, end at a fixed sum.
     const a=p===26?3*x:p===28?12*x:2*x,target=p===28?h:k,d=target-a;
     const [lo,hi]=p===28?[-15,51]:p===26?[-5,17]:p===12?[-7,15]:[-4,12];
     const X=t=>64+430*(t-lo)/(hi-lo);
     const step=(y,left,right,c,t)=>{
       const u=X(left),v=X(right),s=Math.sign(v-u);
       return base(u,y,v,y,c,5)+(s?'<path d="M'+(v-10*s)+' '+(y-8)+' l'+10*s+' 8 '+(-10*s)+' 8" fill="none" stroke="'+c+'" stroke-width="3"/>':pin(u,y,c))
        +math((u+v)/2,y-17,t,c,23);
     };
     const aLabel=p===28?'12x':p===26?'3x':'2x',bLabel=p===28?'3y':p===26?'−2y':p===12?'3y':'y';
     const guide=(x,end,c)=>Math.abs(x-(X(a)+X(target))/2)>62
       ?base(x,76,x,end,c,1.8,.73,'4 6')
       :base(x,76,x,104,c,1.8,.73,'4 6')+base(x,137,x,end,c,1.8,.73,'4 6');
     const art=step(74,0,a,P,aLabel+' = '+num(a))+step(147,a,target,G,bLabel+' = '+num(d))+
      guide(X(a),145,L)+guide(X(0),174,P)+
      base(X(target),150,X(target),174,M,2)+base(39,174,521,174,L,2,.45)+pin(X(target),174,M)
      +math(X(0),202,'0',W,20)+math(X(target),202,target,M,20);
     return scene(art+sum(num(a)+' '+signed(d)+' = '+target),'The two signed moves change, but the endpoint stays at '+target+'.');
   }
   const rules=[[m,b,P]];
   if(p!==21)rules.push([m,b,G]);
   const rows=stage===2?[[a1,k,P],[a2,h,G]]:[[axis+' = '+letter,num(u),G],[axis==='x'?'y':'x',num(axis==='x'?y:x),M]];
   return scene(plot(bounds,rules,[x,y],axis)+panel(stage===2?'Shared point':'Free coordinate',rows,pair),
    stage===2?'Both rules hold as the point moves along the shared line.':
      axis==='x'?'Move the input. The line determines the height.':'Choose a height. The line determines the horizontal coordinate.');
 });
}

// Move the same term on both sides before matching scales.
const balance={
 15:[['1.5y − ¼x = ⅔ − 1.5y','+ 1.5y','−¼x + 3y = ⅔','Add the matching y term on both sides.'],
     ['½x + 1.5 = py + 4.5','− 1.5 − py','½x − py = 3','Subtract py and 1.5 from both sides.']],
 17:[['4x − 6y = 10y + 2','− 10y','4x − 16y = 2','The y coefficient becomes −6 − 10. Keep both signs.'],
     ['2x + ½ = ty','− ½ − ty','2x − ty = −½','Swap the two sides first. Then move the terms.']],
 24:[['0.3y + (b/3)x = ¾ − ⅕y','+ ⅕y','(b/3)x + ½y = ¾','Three tenths and two tenths make one half.'],
     ['⅜x + ⅗ = −¼y + 8/5','+ ¼y − ⅗','⅜x + ¼y = 1','Subtract three fifths from eight fifths.']],
 30:[['28y + ⅝x = (5/4)x + 4/3','− ⅝x','28y = ⅝x + 4/3','Ten eighths minus five eighths leaves five eighths.'],
     ['my = ½(5x − 8)','½','my = (5/2)x − 4','Multiply both terms inside the parentheses by one half.']]
};
function collect(p){
 return opts(['Line 1','Line 2'],0,i=>{
  const [start,op,finish,note]=balance[p][i],distribute=p===30&&i;
  let s=math(280,45,start,W,28)+base(70,74,490,74,L,1,.35);
  for (const x of [155,405]){
    s+=base(x,78,x,101,G,2,.75,'4 6')+base(x,166,x,195,G,2,.75,'4 6')+arrow(x,190,G)+box(x-92,103,184,61,G,.19)+math(x,143,distribute?(x===155?'½ × 5x':'½ × (−8)'):op,G,24);
  }
  return scene(s+math(280,140,distribute?'+':'=',W)+sum(finish),note);
 });
}

// The alternatives keep each intersection inside the same graph window.
// A slope match is demonstrated with the intercepts, never by visual guess.
const cases={
 15:[['p = 3','p = 6','p = 12'],[-18,18,-2,2],[1/12,2/9],[[1/6,-1],[1/12,-.5],[1/24,-.25]],'½x − 6y','−4/3','3'],
 17:[['t = 4','t = 8','t = 16'],[-2,2,-.75,.75],[.25,-.125],[[.5,.125],[.25,.0625],[.125,.03125]],'2x − 8y','1','−½'],
 22:[['n = 2','n = 3','n = 4'],[-1,5,-3,2],[2/3,-5/3],[[1,-2.5],[2/3,-5/3],[.5,-1.25]],'m = 4','4x − 6y = 10','2x − 3y = 5'],
 24:[['b = 3/2','b = 9/4','b = 3'],[-6,6,-6,14],[-1.5,4],[[-1,1.5],[-1.5,1.5],[-2,1.5]],'¾x + ½y','2','¾'],
 30:[['m = 56','m = 112','m = 224'],[-8,8,-.24,.3],[5/224,1/21],[[5/112,-1/14],[5/224,-1/28],[5/448,-1/56]],'112y − (5/2)x','16/3','−4']
};
function vary(p){
 const [options,bounds,[m,t],other,title,a,b]=cases[p];
 return opts(options,1,i=>{
   const [n,h]=other[i],parallel=n===m,same=parallel&&h===t;
   const x=parallel?null:(h-t)/(m-n),point=parallel?null:[x,m*x+t];
   const art=plot(bounds,[[m,t,P],[n,h,G]],point);
   const rows=parallel?[[same?'First rule':'Solid line',a,P],[same?'Second rule':'Dashed line',b,G]]:
    [['Solid line',({15:'1/12',17:'1/4',22:'2/3',24:'−3/2',30:'5/224'})[p],P],
     ['Dashed line',({15:['1/6','1/24'],17:['1/2','1/8'],22:['1','1/2'],24:['−1','−2'],30:['5/112','5/448']})[p][i/2],G]];
   return scene(art+panel(parallel?title:'Compare slopes',rows,same?'m / n = 4 / 3':parallel?'No solution':'One solution',parallel&&!same?G:M),
    same?'Double the second rule. Every point on the line satisfies both.':parallel?'The left sides match, but their totals differ. No point works.':
    'Different slopes give one crossing. Look for matching slopes.');
 });
}
function constants(){
 return range('Scale line 2',1,4,1,2,v=>{
   let s='';
   for(let i=0;i<2;i++){
     const k=i?v:2,y=64+92*i,col=i?G:P;
     s+=txt(68,y+6,i?'Line 2':'Line 1',col,18);
     for(let j=0;j<k;j++)s+=box(124+88*j,y-28,83,56,col,.18)+math(165+88*j,y+9,5,col);
     s+=math(508,y+9,k*5,col,27);
   }
   return scene(s+sum('5 × '+v+' = '+5*v,v===2?M:G),v===2?'The totals match. Apply the same multiplier to both variables.':'How many blocks of five fit the first total?');
 });
}
(window.U1Scenes ||= {})['1.4']=(page,stage)=>{
 const p=+page,s=+stage;
 if([6,7,8].includes(p))return !s?p===6?substitution():eliminate(p):s===1?share(p):verify(p);
 if([12,21].includes(p))return trace(p,s);
 if([10,26,28].includes(p))return s?trace(p,s):compare(p);
 if([15,17,22,24,30].includes(p))return !s?p===22?constants():collect(p):s===1?compare(p):vary(p);
};
})();
