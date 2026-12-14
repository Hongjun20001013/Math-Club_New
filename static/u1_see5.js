/* The illustrations run in the reader's SVG. All input changes are local
   experiments. They never write answers, awards, or assessment records. */
(()=>{
  'use strict';
  const lilac='#c5a0ff', mint='#80f4d1', gold='#ffcf7e', white='#faf5ff',
    faint='#c4b9da', dim='#63547e', rose='#ff9ba9', ink='#241637';
  const fmt=v=>String(+v.toFixed(2)).replace('-','−');
  const txt=(x,y,value,color=white,size=20,anchor='middle',weight=550)=>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}">${String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`;
  const line=(x,y,u,v,color=dim,w=1,dash='')=>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${dash||'none'}"/>`;
  const box=(x,y,w,h,fill,r=9,a=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}" opacity="${a}"/>`;
  const dot=(x,y,c,r=5,open=false)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="2" fill="${open?ink:c}"/>`;
  const poly=(points,c,a)=>`<polygon points="${points.join(' ')}" fill="${c}" opacity="${a}"/>`;
  const row=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('');
  const range=(label,min,max,value,draw)=>({label,min,max,value,step:1,format:fmt,draw});
  const ABCD=['A','B','C','D'];
  const choose=(value,draw)=>({options:ABCD.slice(),value,draw});
  const glint=(x,y,color)=>dot(x,y,ink,9)+dot(x,y,color,6)+dot(x,y,white,1.5);

  // A constraint is [slope, intercept, "greater than", "inclusive"].
  // Clip both the solution polygon and each boundary to the plotted window.
  const systems={
    12:{bounds:[[-2,-1,true,true],[1,7,false,true]],points:[[-14,0],[0,-14],[0,14],[14,0]],
      frame:[-20,20,-40,40,10,20],start:[1,3]},
    24:{bounds:[[2,3,false,true],[-1,1,true,false]],frame:[-4,4,-4,6,2,2]},
    25:{bounds:[[7,-19,true,false]],points:[[-1,-32],[0,-20],[2,-3],[4,-14]],
      frame:[-2,6,-40,20,2,10],start:[2,2]},
    27:{bounds:[[1,2,true,false],[-4,-1,false,false]],points:[[1,4],[-1,1],[-2,2],[-3,-3]],
      frame:[-5,3,-6,8,2,2],start:[1,2]},
    31:{bounds:[[-2,1,true,false],[.5,3,false,true]],points:[[-3,2],[2,5],[4,-7],[0,2]],
      frame:[-6,6,-10,10,3,5],start:[2,3]}
  };
  const height=([m,b],x)=>m*x+b;
  const passes=(rule,x,y)=>{const z=height(rule,x);return y===z?rule[3]:rule[2]?y>z:y<z};
  function clip(corners,rule){
    const result=[];
    const d=([x,y])=>(y-height(rule,x))*(rule[2]?1:-1);
    corners.forEach((p,i)=>{
      const q=corners[(i+1)%corners.length],a=d(p),b=d(q);
      if(a>=0)result.push(p);
      if((a>=0)!==(b>=0))result.push(p.map((v,k)=>v+(q[k]-v)*a/(a-b)));
    });
    return result;
  }
  function region(page,stage){
    const {points,bounds,frame,start}=systems[page];
    const [l,r,b,t,dx,dy]=frame;
    const rules=page===24&&!stage?bounds.slice(0,1):bounds;
    const X=x=>52+251*(x-l)/(r-l),Y=y=>232-211*(y-b)/(t-b);
    const plot=([x,y])=>[X(x),Y(y)];
    let area=[[l,b],[r,b],[r,t],[l,t]];
    let grid=box(52,21,251,211,'#261b42',0),edges='';
    for(let x=l;x<=r;x++)if(x%dx===0){
      grid+=line(X(x),21,X(x),232,x?dim:faint,x?.65:1.4)+txt(X(x),266,fmt(x),faint,16);
    }
    for(let y=b;y<=t;y++)if(y%dy===0){
      grid+=line(52,Y(y),303,Y(y),y?dim:faint,y?.65:1.4)+txt(42,Y(y)+6,fmt(y),faint,16,'end');
    }
    grid+=txt(318,Y(0)+6,'𝑥',white,18)+txt(X(0)+9,19,'𝑦',white,17);
    rules.forEach((rule,j)=>{
      const [m,k]=rule;
      const xs=[(b-k)/m,(t-k)/m].sort((a,b)=>a-b);
      const a=Math.max(l,xs[0]),c=Math.min(r,xs[1]);
      edges+=line(X(a),Y(height(rule,a)),X(c),Y(height(rule,c)),j?gold:lilac,3.5,rule[3]?'':'8 7');
      area=clip(area,rule);
    });
    grid+=poly(area.map(plot),mint,.23)+edges;
    const draw=(x,y,tag)=>{
      const test=y!==null, ok=rules.every(q=>passes(q,x,y)), win=ok?mint:rose;
      const vals=rules.map(q=>height(q,x));
      let svg=grid+line(X(x),21,X(x),232,white,1.5,'3 6');
      const low=rules.find(q=>q[2]),high=rules.find(q=>!q[2]);
      const floor=low?height(low,x):b,ceil=high?height(high,x):t;
      if(floor<ceil)svg+=line(X(x),Y(Math.max(floor,b)),X(x),Y(Math.min(t,ceil)),mint,5);
      svg+=txt(442,37,tag,white,21);
      rules.forEach((q,i)=>{
        const color=i?gold:lilac,y0=vals[i],top=rules.length===1?81:58+i*67;
        if(y0>=b&&y0<=t)svg+=dot(X(x),Y(y0),color,page===25&&test?2.5:5,!q[3]);
        const sign=q[2]?(q[3]?'≥':'>'):(q[3]?'≤':'<');
        svg+=box(337,top,210,59,color,12,.095)+txt(350,top+20,q[2]?'Lower limit':'Upper limit',color,16,'start')+
          txt(350,top+49,(test?fmt(y):'𝑦')+' '+sign+' '+fmt(y0),white,20,'start');
        if(test)svg+=txt(528,top+40,passes(q,x,y)?'✓':'×',passes(q,x,y)?mint:rose,23);
      });
      const collision=test&&vals.includes(y);
      if(test){
        if(page===25){
          // At this scale one vertical unit is only 3.5 px. Offset a
          // pointer beside the point so the open endpoint is still visible.
          svg+=dot(X(x),Y(y),win,1.4)+line(X(x)+2,Y(y),X(x)+18,Y(y),win,2.5)+dot(X(x)+18,Y(y),win,4);
          if(stage===2){
            points.forEach(([a,z],j)=>{
              if(x===a)return;
              const color=passes(rules[0],a,z)?mint:rose;
              svg+=dot(X(a),Y(z),color,3)+txt(X(a)+15,Y(z)+4,ABCD[j],color,16);
            });
          }
        }else svg+=collision?dot(X(x),Y(y),win,10,true)+dot(X(x),Y(y),win,3):glint(X(x),Y(y),win);
      }
      const note=!test?floor>ceil?'The lower limit exceeds the upper limit. No height fits.':
        page===25?'The dashed edge is excluded. Follow the vertical slice upward.':'The mint segment shows the allowed heights at this input.':
        collision&& !ok?'Touching a dashed edge fails that strict comparison.':
        collision?'A solid edge permits equality in its own rule.':
        ok?(page===25?(stage===2?'Only C lies above the line. The other three points lie below.':'This point sits 2 units above the line.'):rules.length===1?'The first rule holds. Check the second rule next.':'The same point passes both comparisons.'):
        page===25?'The point is '+fmt(vals[0]-y)+' below the line.':'One failed comparison rules out the whole point.';
      const output=page===24&&!stage?(ok?'Passes rule 1':'Fails rule 1'):
        test?(ok?rules.length===1?'Passes':'Both pass':'Outside'):floor>ceil?'No overlap':'Allowed heights';
      const accent=test?win:floor>ceil?rose:mint;
      svg+=txt(442,230,output,accent,21)+line(362,248,522,248,accent,2);
      const desc=rules.map((q,i)=>(q[2]?'minimum ':'maximum ')+fmt(vals[i])+(q[3]?' inclusive':' exclusive')).join(', ');
      return {svg,note,alt:tag+'. '+desc+'. '+note};
    };
    if(page===24)return range('Test y',-2,5,stage===2?2:1,y=>draw(0,y,'(0, '+fmt(y)+')'));
    if(!stage)return range('Test x',Math.max(l+1,-4),Math.min(r-1,4),0,x=>draw(x,null,'𝑥 = '+fmt(x)));
    return choose(start[stage-1],i=>{
      const [x,y]=points[i];
      return draw(x,y,ABCD[i]+'   ('+fmt(x)+', '+fmt(y)+')');
    });
  }

  function table(stage){
    const data=[[20,16,16,24],[32,36,28,36],[44,40,40,48]];
    const draw=i=>{
      const active=stage?i:-1;
      let svg=txt(280,34,'𝑦  <  6𝑥 + 2',white,23)+line(32,92,526,92);
      const centers=[64,168,264,339,414,489];
      if(!stage)svg+=box(29,99+51*i,500,45,lilac,10,.17);
      else svg+=box(centers[i+2]-32,51,64,199,lilac,10,.16);
      svg+=['𝑥','Limit',...ABCD].map((v,j)=>txt(centers[j],78,v,j===1?gold:j===active+2?white:faint,19)).join('');
      data.forEach((values,j)=>{
        const y=129+51*j,limit=20+12*j;
        svg+=txt(64,y,3+2*j)+txt(168,y,limit,gold,22);
        values.forEach((v,k)=>{
          const mark=stage===2||stage===1&&active===k;
          const failed=v>=limit;
          svg+=txt(centers[k+2],y,v,mark?failed?rose:mint:white,21);
          if(mark&&failed)svg+=line(centers[k+2]-20,y,centers[k+2]+20,y-15,rose,2.6);
        });
      });
      svg+=line(222,55,222,247);
      const bad=data.findIndex((a,j)=>a[i]>=20+12*j);
      const note=!stage?'At x = '+(3+2*i)+', each height must be below '+(20+12*i)+'.':
        bad<0?'All three values are four below their row limits.':
        ABCD[i]+' fails at x = '+(3+2*bad)+'. '+data[bad][i]+' is '+(data[bad][i]===20+12*bad?'equal to':'above')+' its limit.';
      const selected=stage?'Column '+ABCD[i]+'. Values '+data.map(r=>r[i]).join(', ')+'. Limits 20, 32, 44. ':
        'Row x = '+(3+2*i)+'. Values '+data[i].join(', ')+'. ';
      return {svg,note,alt:selected+note};
    };
    return stage?choose(stage===1?0:2,draw):{options:['x = 3','x = 5','x = 7'],value:0,draw};
  }

  function shipment(stage){
    return range('Detergent count',0,stage?6:42,[38,1,2][stage],d=>{
      const w=(735*d+620)/100;
      let svg=txt(26,33,'Detergent',lilac,19,'start')+txt(290,33,d+' × 7.35 lb',white,20,'end')+
        txt(442,33,'Softener',gold,19)+line(331,17,331,178);
      const crate=(x,y,s,color)=>`<g transform="translate(${x} ${y}) scale(${s})">`+
        `<path d="M0 7L10 2L23 6L13 12Z" fill="${color}"/><path d="M0 7L13 12V25L0 20Z" fill="${color}" opacity=".75"/><path d="M13 12L23 6V19L13 25Z" fill="${color}" opacity=".48"/>`+
        line(5,5,18,9,white,1.4)+'</g>';
      if(!stage){
        svg+=row(42,j=>j<d?crate(19+22*(j%14),143-36*Math.floor(j/14),.89,lilac):dot(29+22*(j%14),156-36*Math.floor(j/14),dim,2));
      }else{
        svg+=row(6,j=>j<d?crate(51+82*(j%3),111-60*Math.floor(j/3),2.25,lilac):
          box(51+82*(j%3),119-60*Math.floor(j/3),51,45,j<2?gold:dim,9,.18));
        svg+=line(50,174,186,174,gold,2);
      }
      svg+=crate(405,47,3.15,gold)+txt(442,161,'1 × 6.2 lb',white,19);
      if(stage===1)svg+=txt(280,227,d+' detergent   '+(d>=2?'≥':'<')+'   2 required',d>=2?mint:rose,22);
      else{
        const x=v=>27+v/325*506;
        svg+=txt(27,212,fmt(w)+' lb',w<=300?mint:rose,22,'start')+txt(x(300),212,'300 lb',gold,18)+
          box(27,230,506,14,dim,7,.49)+box(27,230,x(w)-27,14,w<=300?mint:rose,6)+line(x(300),221,x(300),256,gold,3);
      }
      const note=!stage?(w>300?'The shipment is too heavy. Try removing a crate.':'The scale counts pounds. Try adding one more crate.'):
        d<2?'One softener needs at least two detergent containers.':
        stage===1?'The first pair meets the minimum. Extra detergent is allowed.':'The count and weight conditions both hold.';
      return {svg,note,alt:'Detergent count '+d+'. One softener. Total '+fmt(w)+' lb. '+note};
    });
  }
  function survey(stage){
    return range(stage?'Second group':'Total votes',0,stage?150:300,[60,24,25][stage],v=>{
      const n=stage?v+36:v,pass=n>60;
      let svg=txt(280,32,n+' of 300 votes',white,22);
      for(let g=0;g<2;g++){
        const count=stage?(g?v:36):Math.min(150,Math.max(0,n-g*150));
        const color=g&&stage?gold:lilac;
        const x0=stage?(g?311:39):(g?288:63);
        svg+=row(150,j=>{
          const x=x0+15*(j%15),y=55+11*Math.floor(j/15);
          return dot(x,y,j<count?color:dim,j<count?3.5:2.1);
        })+txt(x0+105,185,stage?(g?'Group 2  ·  ':'Group 1  ·  ')+count:'',color,18);
      }
      const x=v=>25+510*v/300;
      svg+=box(25,201,510,12,dim,6,.5);
      if(n)svg+=box(25,201,x(n)-25,12,pass?mint:lilac,5);
      svg+=line(x(60),194,x(60),225,gold,3)+txt(x(60),252,'20% = 60',gold,19)+
        txt(530,252,pass?'Above 20%':n===60?'Exactly 20%':'Below 20%',pass?mint:rose,20,'end');
      const note=n===60?'Equality is not enough. One more vote crosses the threshold.':
        !stage?'Each dot stands for one of the 300 participants.':
        '36 + '+v+' = '+n+' votes. '+(pass?'The threshold is exceeded.':'The threshold has not been exceeded.');
      return {svg,note,alt:n+' of 300 votes. The 20% mark is 60 votes. '+note};
    });
  }

  function triangle(stage){
    return range('Third side',stage===0?8:6,stage===1?16:18,[17,7,12][stage],x=>{
      // Hinge a 6-unit arm at the left endpoint of a fixed 12-unit base.
      const foot=(180-x*x)/24,h=Math.sqrt(Math.max(0,36-foot*foot));
      const u=216,v=162,s=15.8,end=u+s*12,a=u+s*foot,b=v-s*h;
      const flat=h===0,large=x===18;
      let svg=txt(280,28,flat?'A straight segment':'A triangle with positive height',flat?gold:mint,20);
      if(!flat){
        svg+=poly([[u,v],[end,v],[a,b]],lilac,.19)+line(a,b,a,v,dim,1.5,'3 5');
      }
      svg+=line(u,v,end,v,lilac,4)+line(u,v,a,b,gold,4);
      const k=flat?v-22:0;
      if(flat){
        svg+=line(a,v,a,k,mint,1.5)+line(end,v,end,k,mint,1.5)+line(a,k,end,k,mint,3);
      }else svg+=line(a,b,end,v,mint,4);
      svg+=txt(u+s*6,193,'12',lilac,22)+txt((u+a)/2-(flat?0:27*h/6),(v+b)/2+(flat?(large?31:-34):5-27*foot/6),'6',gold,22)+
        txt((a+end)/2+(flat?0:28),flat?k-13:(b+v)/2-11,'𝑥 = '+x,mint,20);
      for(const [cx,cy] of [[u,v],[end,v],[a,b]])svg+=glint(cx,cy,white);
      const bottom=stage===0?'𝑥  <  6 + 12':stage===1?'6 + 𝑥  >  12':'6  <  𝑥  <  18';
      svg+=box(154,218,252,49,flat?rose:lilac,22,.13)+txt(280,250,bottom,flat?rose:white,22);
      const note=flat?'The height is zero. Equality cannot form a triangle.':
        !stage?'Lengthen the mint side until the three vertices line up.':
        stage===1?'Shorten the mint side. Can the two short sides still bend?':
        'Between the endpoints the triangle has positive height.';
      return {svg,note,alt:'Side lengths 6, 12 and '+x+'. '+note};
    });
  }

  function calories(stage){
    return range('Calories per mile',115,140,[126,120,135][stage],v=>{
      const total=14*v,good=v>=120&&v<=135;
      let svg=txt(280,33,'14 miles',white,22);
      const step=36;
      for(let i=0;i<14;i++){
        const x=31+i*step;
        svg+=box(x,49,29,81,dim,7,.4)+box(x,130-81*v/140,29,81*v/140,i===0?gold:lilac,6,i===0?1:.65);
      }
      svg+=txt(280,165,total+' ÷ 14 = '+v+' calories per mile',white,21);
      if(!stage)svg+=line(46,138,46,195,gold,1.6,'4 5')+
        txt(46,222,'1 mile',gold,17)+txt(316,225,'Each bar holds the same share.',faint,19);
      else{
        const X=x=>35+(x-115)*19.6;
        svg+=line(X(115),207,X(140),207,dim,3)+line(X(120),207,X(135),207,mint,7)+
          dot(X(120),207,mint)+dot(X(135),207,mint)+glint(X(v),207,good?white:rose);
        for(const end of [120,135])svg+=txt(X(end),245,stage===1?end:14*end,mint,22);
        svg+=txt(280,245,stage===1?'cal / mile':'total calories',faint,17);
      }
      const note=!stage?'Divide total calories by 14 to recover the rate per mile.':
        !good?'The average rate falls outside the given limits.':
        stage===1?'The rate can equal either endpoint. Both are included.':
        'At '+v+' calories per mile, 14 miles burn '+total+' calories.';
      return {svg,note,alt:total+' calories divided by 14 miles gives '+v+' per mile. '+note};
    });
  }

  // Pause near equality during playback. Sliders still cover the range.
  const play={
    18:[[38,39,40,39,38],[1,2,4,1],[1,2,3,2]],
    20:[[45,60,60,75,60],[20,24,25,24],[24,24,25,26,25]],
    22:[[12,18,18,17],[12,6,6,7],[12,6,6,12,18,18,12]],
    24:[[1,3,4,1],[1,1,2,1],[1,2,3,4,2]],
    29:[[120,135,126],[115,120,135,140,120],[115,120,135,140,135]]
  };
  (window.U1Scenes ||= {})['1.5']=(page,stage)=>{
    const c=systems[page]?region(Number(page),stage):({14:table,18:shipment,20:survey,22:triangle,29:calories})[page]?.(stage);
    if(c&&play[page])c.play=play[page][stage];
    return c;
  };
})();
