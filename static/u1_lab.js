/* Unit 1 interactive diagrams. All choices are demonstrations, never graded attempts. */
(function unitLab(){
  'use strict';
  let serial=0;
  const lilac='#cbb3ff', gold='#ffd584', mint='#66f1d6', rose='#ffadb8', white='#fffaf7';
  const num=n=>String(Math.round(n*1000)/1000).replace('-','−');
  const pair=(x,y)=>`(${num(x)}, ${num(y)})`;
  const offset=b=>b?(b<0?' − ':' + ')+Math.abs(b):'';
  const frac=(n,d)=>`<span class="ulb-frac"><span>${typeof n==='number'?num(n):n}</span><span>${typeof d==='number'?num(d):d}</span></span>`;
  const xvar='<i>x</i>', yvar='<i>y</i>';
  const eq=(m,b)=>yvar+' = '+(m===0?num(b):(m===1?'':m===-1?'−':num(m))+xvar+offset(b));
  const point=(x,y)=>`<b>${pair(x,y)}</b>`;
  const path=(d,color,width=1,dash=false,extra='')=>`<path d="${d}" stroke="${color}" fill="none" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${dash?'stroke-dasharray="7 7"':''} ${extra}/>`;
  const circle=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
  const note=(x,y,str,fill=white,size=14,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" fill="${fill}" paint-order="stroke" stroke="#251044" stroke-width="3" stroke-linejoin="round">${str}</text>`;
  const dot=(x,y,color,open=false)=>circle(x,y,15,color,'opacity=".13"')+circle(x,y,9,color,'opacity=".35"')+circle(x,y,5.8,open?'#251345':white,`stroke="${color}" stroke-width="3"`);
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const range=(label,min,max,value,step=1)=>({label,min,max,value,step});
  const choice=(label,options,value=0)=>({label,options,value});
  const result=(a,b,summary,detail)=>({a,b,summary,detail});
  // The same affine transform drives the curves, lattice, markers and inverse pointer map.
  function plane(W,H,id,bounds,predict){
    let [xmin,xmax,ymin,ymax,dx=1,dy=1,xname='x',yname='y',square=false]=bounds;
    const l=12,r=W-16,t=14,b=H-18;
    let kx=(r-l)/(xmax-xmin),ky=(b-t)/(ymax-ymin);
    if(square){
      const k=Math.min(kx,ky),h=(b-t)/k,w=(r-l)/k;
      xmin-=(w-(xmax-xmin))/2;xmax=xmin+w;
      ymin-=(h-(ymax-ymin))/2;ymax=ymin+h;
      kx=ky=k;
    }
    const X=x=>l+(x-xmin)*kx,Y=y=>b-(y-ymin)*ky;
    const ox=X(0),oy=Y(0),tick='#d2c5f0',axis='#d3beeeaa',size=W<390?12:13;
    const toXY=(px,py)=>[(px-ox)/kx,(oy-py)/ky];
    const px=(x,y)=>`${X(x)},${Y(y)}`;
    let grid='',lines='',points='';
    const labels=[],busy=[];
    const tickText=(x,y,str,anchor='middle')=>labels.push([x,y,str,anchor]);
    const stepX=Math.max(1,Math.ceil((xmax>=100?38:29)/(kx*dx))),stepY=Math.max(1,Math.ceil(20/(ky*dy)));
    for(let i=Math.ceil(xmin/dx);i<=xmax/dx;i++){
      const x=X(i*dx);
      if(!i)continue;
      grid+=`M${x} ${t}V${b}`;
      if(i%stepX===0&&x>l+4&&x<r-18&&(xmin<-2*dx||x>ox))tickText(x,oy+16,num(i*dx));
    }
    for(let i=Math.ceil(ymin/dy);i<=ymax/dy;i++){
      const y=Y(i*dy);
      if(!i)continue;
      grid+=`M${l} ${y}H${r}`;
      if(i%stepY===0&&y>t+14&&y<b+2&&!(y>oy&&y<oy+29)&&(ymin<-2*dy||y<oy))tickText(ox-10,y+4,num(i*dy),'end');
    }
    const axes=path(`M${l} ${oy}H${r}m-6 -3 6 3-6 3M${ox} ${b}V${t}m-3 6 3 -6 3 6`,axis,1.4);
    tickText(ox-9,oy+16,'0','end');
    const annotate=()=>labels.filter(([x,y,str,anchor])=>{
      const rw=str.length*size*.32;
      return !busy.some(([a,b,w,h])=>Math.abs(x-(anchor==='end'?rw:0)-a)<rw+w&&Math.abs(y-4-b)<h+7);
    }).map(([x,y,str,anchor])=>note(x,y,str,tick,size,anchor)).join('')+
      note(r+1,oy-9,xname,white,15,'end')+note(ox+10,t+6,yname,white,15,'start');
    const clip=`<clipPath id="${id}"><rect x="${l}" y="${t}" width="${r-l}" height="${b-t}"/></clipPath>`;
    const plot={
      X,Y,toXY,predict,
      line(m,c,color=lilac,dash=false,weight=3.4){
        lines+=path(`M${px(xmin,m*xmin+c)}L${px(xmax,m*xmax+c)}`,color,weight,dash);
      },
      segment(x1,y1,x2,y2,color=gold,width=3,dash=false){
        lines+=path(`M${px(x1,y1)}L${px(x2,y2)}`,color,width,dash);
      },
      shade(coords,color=mint,opacity=.2){
        gridFill+=`<polygon points="${coords.map(([x,y])=>px(x,y)).join(' ')}" fill="${color}" opacity="${opacity}"/>`;
      },
      // Intersect visible graph with any number of linear half-planes, expressed as f(x,y) ≥ 0.
      region(tests,color,opacity){
        let verts=[[xmin,ymin],[xmax,ymin],[xmax,ymax],[xmin,ymax]];
        for(const f of tests){
          const out=[];
          verts.forEach((a,i)=>{
            const b=verts[(i+1)%verts.length],u=f(...a),v=f(...b);
            if(u>=0)out.push(a);
            if((u>=0)!==(v>=0))out.push(a.map((z,j)=>z+(b[j]-z)*u/(u-v)));
          });
          verts=out;
        }
        if(verts.length)this.shade(verts,color,opacity);
      },
      guide(x,y,color=gold){
        if(x&&y)lines+=path(`M${px(0,y)}H${X(x)}V${oy}`,color,1.5,true,'opacity=".76"');
      },
      tag(x,y,msg,color=white,up=true){
        if(predict)return;
        const half=msg.length*4.25+6;
        const px=X(x),py=Y(y);
        let ty=py+(up?-20:20);
        if(ty<t+11||ty>b-6)ty=py+(up?20:-20);
        let tx=px;
        if(Math.abs(px-ox)<half+4||Math.abs(py-oy)<7)tx+=px<ox&&px>l+2*half+10?-half-8:half+8;
        tx=clamp(tx,l+half,r-half);
        if(ty<t+20&&Math.abs(tx-ox)<half+34)ty=py+21;
        if(ty>b-5)ty=py-21;
        busy.push([tx,ty,half,10]);
        ty+=5;
        points+=note(tx,ty,msg,color,14);
      },
      pin(x,y,color=gold,open=false){busy.push([X(x),Y(y),10,8]);points+=dot(X(x),Y(y),color,open)},
      raw(s){points+=s},
      html(){return `<defs>${clip}</defs>${path(grid,'#dbccff25')}${axes}<g clip-path="url(#${id})">${gridFill}${lines}</g>${annotate()}${points}`;}
    };
    let gridFill='';
    return plot;
  }

  const labs={
    function:{
      ask:'Move the input. Where does a negative value land?',
      bounds:[-5.5,6,-31,17,1,4,'x','h(x)'],
      controls:[range('Input x',-4,5,1)],drag:([x])=>[x],
      draw(g,[x]){
        const h=4*x-9;
        g.line(4,-9);
        g.guide(x,h); g.pin(x,h);g.tag(x,h,pair(x,h),gold);
        return result('<i>h</i>(<i>x</i>) = 4<i>x</i> − 9','',`4(${num(x)}) − 9 = <b>${num(h)}</b>`,`For every +1 in x, the output rises by 4.`);
      }
    },
    slope:{
      ask:'Drag the gold point. How can you make a negative slope?',
      bounds:[-1.8,6.6,-4.7,4.7,1,1,'x','y',true],
      controls:[range('Run',0,6,4),range('Rise',-4,4,3)],drag:([x,y])=>[x,y],
      draw(g,[x,y]){
        if(x===0){
          if(y)g.segment(0,-10,0,10,lilac,3.4);
          g.pin(0,0,lilac);g.pin(0,y);g.tag(0,y,pair(0,y),gold,y>=0);
          return result(`<i>m</i> = ${frac('rise','run')}`,'',y?'Undefined':'Same point',y?'A vertical line has zero run. You cannot divide by zero.':'One point cannot specify a unique line.');
        }
        const m=y/x;
        if(y)g.shade([[0,0],[x,0],[x,y]],lilac,.19);
        g.line(m,0);g.segment(0,0,x,0,mint,2.5,true);
        if(y)g.segment(x,0,x,y,gold,2.5,true);
        g.pin(0,0,lilac);g.pin(x,y);g.tag(x,y,pair(x,y),gold,y>=0);
        const slope=Number.isInteger(m)?num(m):frac(y,x);
        return result(`<i>m</i> = ${frac('rise','run')}`,'',`<i>m</i> = ${slope}`,y===0?'Zero rise gives a horizontal line.':`Right ${x} and ${y>0?'up':'down'} ${Math.abs(y)}. The line ${y>0?'rises':'falls'} to the right.`);
      }
    },
    intercept:{
      ask:'Slide the intercept. Does the slope change?',
      bounds:[-6,6,-5.5,5.5,1,1,'x','y',true],
      controls:[range('Intercept b',-4,4,1)],drag:([,y])=>[y],
      draw(g,[b]){
        if(b)g.line(2,0,'#d9c8fa88',true,2);
        g.line(2,b);g.pin(0,b);g.tag(0,b,pair(0,b),gold);
        return result(eq(2,b),'',`Intercept ${point(0,b)}`,'The slope stays at 2. Only the height changes.');
      }
    },
    piecewise:{
      ask:'Which time interval has the greatest rate of rainfall?',
      bounds:[-1.05,11.2,-.5,3.85,1,.5,'h','cm'],
      controls:[choice('Hours',['0–2 h','2–4 h','4–10 h'])],
      draw(g,[i]){
        const data=[[0,0],[2,2],[4,2],[10,3]];
        const [a,b]=data[i],[x,y]=data[i+1];
        if(y!==b){
          g.shade([[a,b],[x,b],[x,y]],gold,.22);
          g.segment(a,b,x,b,mint,1.7,true);g.segment(x,b,x,y,gold,1.7,true);
        }
        for(let j=0;j<3;j++)g.segment(...data[j],...data[j+1],j===i?gold:lilac,j===i?4.6:2.6);
        data.forEach(([x,y],j)=>g.pin(x,y,j===i||j===i+1?gold:lilac));
        return result('Rainfall over time','',`${frac(y-b,x-a)} = <b>${i===2?frac(1,6):i===1?'0':'1'} cm/h</b>`,['The total grows by 2 cm in 2 hours.','The total stays at 2 cm. No new rain falls.','Only 1 cm falls in these 6 hours.'][i]);
      }
    },
    forms:{
      ask:'Switch the equation. Which points move?',
      bounds:[-3,6,-3.3,5,1,1,'x','y',true],
      controls:[choice('Equation form',['Standard','Slope','Point'])],
      draw(g,[i]){
        const slope='−'+frac(2,3);
        g.line(-2/3,2);g.pin(3,0,i===1?lilac:gold);g.pin(0,2,i===2?lilac:gold);
        g.tag(3,0,'(3, 0)',gold);g.tag(0,2,'(0, 2)',gold);
        return result(['2<i>x</i> + 3<i>y</i> = 6',`<i>y</i> = ${slope}<i>x</i> + 2`,`<i>y</i> − 0 = ${slope}(<i>x</i> − 3)`][i],'','Same line',['Try both intercepts in the equation.','The line falls 2 units for every 3 units to the right.','The point (3, 0) anchors this form.'][i]);
      }
    },
    intercepts:{
      ask:'Which variable vanishes at each axis?',
      bounds:[-3,6,-4.6,4,1,1,'x','y',true],
      controls:[choice('Find an intercept',['x-intercept','y-intercept'])],
      draw(g,[i]){
        g.line(1.5,-3);const [x,y]=i?[0,-3]:[2,0];g.pin(x,y);g.tag(x,y,pair(x,y),gold);
        return result('3<i>x</i> − 2<i>y</i> = 6','',i?'−2<i>y</i> = 6':'3<i>x</i> = 6',i?'Set x to 0 on the vertical axis.':'Set y to 0 on the horizontal axis.');
      }
    },
    shift:{
      ask:'How does each change move the point (0, 1)?',
      bounds:[-4,5,-5.9,6,1,1,'x','y',true],
      controls:[choice('Transform',['Up 3','Right 2','Flip over y','Flip over x','Steepen'])],
      draw(g,[i]){
        const [m,b,x,y]=[[2,4,0,4],[2,-3,2,1],[-2,1,0,1],[-2,-1,0,-1],[4,1,0,1]][i];
        g.line(2,1,lilac,true);g.line(m,b,gold);
        g.segment(0,1,x,y,mint,2,true);
        g.pin(0,1,lilac);g.pin(x,y);g.tag(x,y,pair(x,y),gold);
        return result(eq(2,1),i===1?'𝑦 = 2(𝑥 − 2) + 1':eq(m,b),point(x,y),['Adding 3 lifts every output by 3.','The old output at 0 now occurs at 2.','Reflecting across the y-axis negates the input.','Reflecting across the x-axis negates the entire output.','The slope doubles. The y-intercept stays fixed.'][i]);
      }
    },
    special:{
      ask:'Which slopes would create a right angle?',
      bounds:[-4,4,-6.4,6.6,1,1,'x','y',true],
      controls:[choice('Line pair',['Parallel','Perpendicular','Axis pair'])],
      draw(g,[i]){
        if(i===0){
          g.line(2,3);g.line(2,-5,gold);g.pin(0,3,lilac);g.pin(0,-5);
          return result(eq(2,3),eq(2,-5),'Equal slopes','Different y-intercepts keep the two lines apart.');
        }
        if(i===1){
          const x=-36/25,y=-2/25;
          g.line(.75,1);g.line(-4/3,-2,gold);
          g.raw(path(`M${g.X(x-.8)} ${g.Y(y-.6)}L${g.X(x-.2)} ${g.Y(y-1.4)}L${g.X(x+.6)} ${g.Y(y-.8)}`,mint,2.2));
          g.pin(x,y,mint);
          return result(`<i>y</i> = ${frac(3,4)}<i>x</i> + 1`,`<i>y</i> = −${frac(4,3)}<i>x</i> − 2`,'90°','The slopes are negative reciprocals. Their product is −1.');
        }
        g.line(0,2);g.segment(2,-9,2,9,gold,3.4);g.pin(2,2,mint);
        return result('𝑦 = 2','𝑥 = 2','90°','Horizontal slope is zero. Vertical slope is undefined.');
      }
    },
    cost:{
      ask:'How much does the business spend before making anything?',
      bounds:[-1.4,11.2,-90,825,1,100,'x','C ($)'],
      controls:[range('Items',0,10,4)],drag:([x])=>[x],
      draw(g,[x]){
        const cost=50*x+200;
        for(let i=0;i<=10;i++)g.raw(circle(g.X(i),g.Y(50*i+200),4,lilac));
        g.guide(x,cost);g.pin(x,cost);g.tag(x,cost,pair(x,cost),gold);
        return result('<i>C</i> = 50<i>x</i> + 200','',`<b>$${cost}</b>`,`$200 fixed cost plus $${50*x} for production.`);
      }
    }
  };

  const flight=([x,y])=>[x,y];
  const pointControls=()=>[range('Test x',-5,5,0),range('Test y',-4,4,0)];
  const testPlane=[-6.5,6.5,-5.5,5.8,1,1,'x','y',true];
  const otherCases=['Cross','Parallel','Coincide'];
  Object.assign(labs,{
    solve:{
      ask:'Move x until the outputs agree. What do both equations predict?',
      bounds:[-4.5,6.5,-2.7,8.4,1,1,'x','y',true],
      controls:[range('Test x',-1,3,0)],drag:([x])=>[x],
      draw(g,[x]){
        const a=2*x+1,b=4-x;
        g.line(2,1);g.line(-1,4,gold);g.segment(x,-2.6,x,8.4,mint,1.5,true);
        if(a===b){
          g.pin(x,a,mint);g.tag(x,a,pair(x,a),mint);
        }else{
          g.pin(x,a,lilac);g.pin(x,b,gold);
          g.tag(x,a,pair(x,a),lilac,a>b);g.tag(x,b,pair(x,b),gold,b>a);
        }
        return result(eq(2,1),eq(-1,4),a===b?'Both give 3':`<em>${num(a)}</em> ≠ <b>${num(b)}</b>`,a===b?'The same point satisfies both equations.':`At x = ${num(x)}, the outputs differ by ${Math.abs(b-a)}.`);
      }
    },
    cases:{
      ask:'Can one change make the two lines coincide?',
      bounds:[-5,5,-4,7.2,1,1,'x','y',true],
      controls:[choice('Line relationship',otherCases)],
      draw(g,[i]){
        const m=i===0?-1:2,b=i===2?1:4;
        g.line(2,1,lilac,false,i===2?6:3.5);
        g.line(m,b,gold,i===2,3.2);
        if(i===0){g.pin(1,3,mint);g.tag(1,3,'(1, 3)',mint);}
        if(i===1){g.pin(0,1,lilac);g.pin(0,4,gold);}
        if(i===2)for(let x=-2;x<=2;x++)g.pin(x,2*x+1,mint);
        return result(eq(2,1),i===2?'2<i>y</i> = 4<i>x</i> + 2':eq(m,b),
          ['One solution','No solution','Infinite solutions'][i],
          ['Different slopes guarantee a single intersection.','Same slope, different y-intercepts.','Every point on the first line is also on the second.'][i]);
      }
    },
    tickets:{
      ask:'When do both orders give the same price for a student ticket?',
      bounds:[-3.1,23,-3.3,31.5,2,4,'x','y'],
      controls:[range('Adult $',6,18,6)],drag:([x])=>[x],
      draw(g,[x]){
        const a=(54-2*x)/3,b=(56-3*x)/2;
        g.line(-2/3,18);g.line(-3/2,28,gold);
        g.segment(x,0,x,30,mint,1.7,true);
        if(a===b){g.pin(x,a,mint);g.tag(x,a,pair(x,a),mint);}
        else{g.pin(x,a,lilac);g.pin(x,b,gold);}
        const price=(n,den)=>Number.isInteger(n)?'$'+n:'$'+frac(Math.round(n*den),den);
        return result('2<i>x</i> + 3<i>y</i> = 54','3<i>x</i> + 2<i>y</i> = 56',a===b?'$12 and $10':`<em>${price(a,3)}</em> ≠ <b>${price(b,2)}</b>`,a===b?'Both receipts agree on adult and student prices.':'The two receipts predict different student prices.');
      }
    },
    one:{
      ask:'Divide by −3. Which direction must the shaded ray point?',
      bounds:[-6,6,-3,3],
      controls:[choice('Comparison',['≤','<','≥','>']),range('Test x',-5,5,-2)],drag:([x])=>[null,x],
      draw(g,[i,x],W,H,simple=false){
        if(simple)i=[1,0,3,2][i];
        const boundary=simple?2:-2;
        const strict=i%2===1,greater=i>=2,sign=['≤','&lt;','≥','&gt;'][i],flip=['≥','&gt;','≤','&lt;'][i];
        const v=-3*x+2,ok=[v<=8,v<8,v>=8,v>8][i];
        const rail=H*.51,base=g.X(boundary),a=12,b=W-16,end=greater?a:b,d=greater?-1:1;
        let bar=path(`M${a} ${rail}H${b}`,'#e5cdffa6',2)+path(`M${a+8} ${rail-5}l-8 5 8 5M${b-8} ${rail-5}l8 5-8 5`,lilac,2);
        for(let n=-5;n<=5;n++){
          const tx=g.X(n);
          bar+=path(`M${tx} ${rail-6}v12`,lilac,1.5)+note(tx,rail+26,num(n),n===boundary?gold:white,14);
        }
        if(!g.predict)bar+=path(`M${base} ${rail}H${end}m${-d*11} -6l${d*11} 6 ${-d*11} 6`,gold,4);
        bar+=dot(base,rail,gold,strict);
        if(g.predict){
          bar+=note(base,rail-32,'←   ?   →',gold,22)+note(W/2,rail+58,'Which direction?',white,15);
          g.html=()=>bar;
          return result('−3<i>x</i> + 2 ≤ 8','','','');
        }
        const tx=g.X(x),color=ok?mint:rose;
        bar+=path(`M${tx} ${rail-42}v22m-5 -5 5 6 5 -6`,color,2.5)+note(tx,rail-50,`x = ${num(x)}`,color,15);
        bar+=note(W/2,rail+59,(strict?'Open circle':'Closed circle')+'   ·   '+(greater?'Left ray':'Right ray'),'#e5d8ff',14);
        g.html=()=>bar;
        if(simple)return result(`<i>x</i> ${flip} 2`,'',`${num(x)} ${flip} 2`,[x>=2,x>2,x<=2,x<2][i]?`True. ${num(x)} is included.`:`False. ${num(x)} is outside the solution set.`);
        return result(`−3<i>x</i> + 2 ${sign} 8`,`<i>x</i> ${flip} −2`,`${num(v)} ${sign} 8`,ok?`True. ${num(x)} is included.`:`False. ${num(x)} is outside the solution set.`);
      }
    },
    two:{
      ask:'Move the point onto the boundary. Does the edge count?',
      bounds:testPlane,
      controls:[choice('Comparison',['Below &lt;','At or below ≤','Above &gt;','At or above ≥']), ...pointControls()],
      drag:([x,y])=>[null,x,y],
      draw(g,[i,x,y]){
        const below=i<2,strict=i%2===0,sign=['&lt;','≤','&gt;','≥'][i];
        const test=(x,y)=>(2*x+1-y)*(below?1:-1);
        const ok=strict?test(x,y)>0:test(x,y)>=0;
        g.region([test],lilac,.27);g.line(2,1,lilac,strict);
        g.pin(x,y,ok?mint:rose);g.tag(x,y,pair(x,y),ok?mint:rose);
        return result(`<i>y</i> ${sign} 2<i>x</i> + 1`,'',`${num(y)} ${sign} ${num(2*x+1)} <span class="ulb-${ok?'yes':'no'}">${ok?'✓':'✕'}</span>`,
          `${ok?'Inside.':'Outside.'} The ${strict?'dashed':'solid'} edge is ${strict?'excluded':'included'}.`);
      }
    },
    system:{
      ask:'Which points pass both tests? Find one on each boundary.',
      bounds:testPlane,controls:[range('Test x',-5,5,1),range('Test y',-4,4,2)],drag:flight,
      draw(g,[x,y]){
        const f=(x,y)=>2*x+3-y,h=(x,y)=>y+x-1;
        const a=f(x,y)>=0,b=h(x,y)>0;
        g.region([f],lilac,.11);g.region([h],gold,.1);g.region([f,h],mint,.33);
        g.line(2,3);g.line(-1,1,gold,true);
        g.pin(x,y,a&&b?mint:rose);g.tag(x,y,pair(x,y),a&&b?mint:rose);
        const test=(value,pass)=>`<span class="ulb-${pass?'yes':'no'}">${value} ${pass?'✓':'✕'}</span>`;
        return result('<i>y</i> ≤ 2<i>x</i> + 3','<i>y</i> &gt; −<i>x</i> + 1',
          test(`${num(y)} ≤ ${num(2*x+3)}`,a)+' &nbsp; '+test(`${num(y)} &gt; ${num(1-x)}`,b),
          a&&b?'Both true. The point belongs to the overlap.':a?'Test the strict boundary again.':b?'The point lies above the solid boundary.':'Neither inequality holds.');
      }
    },
    seats:{
      ask:'Which numbers of adults and students fit into 200 seats?',
      bounds:[-32,248,-26,242,25,25,'a','s'],
      controls:[range('Adults',0,200,80),range('Students',0,200,120)],drag:flight,
      draw(g,[a,s]){
        const open=200-a-s, ok=open>=0;
        g.shade([[0,0],[200,0],[0,200]],lilac,.24);g.segment(0,200,200,0,lilac);
        g.guide(a,s);g.pin(a,s,ok?mint:rose);g.tag(a,s,pair(a,s),ok?mint:rose);
        return result('<i>a</i> + <i>s</i> ≤ 200','',`${a+s} people`,open===0?'Exactly full. The boundary is included.':ok?`${open} seats left. Counts must be whole numbers.`:`${-open} too many. Reduce at least one count.`);
      }
    }
  });

  labs.endpoint={...labs.one,
    ask:'What changes when the endpoint is included?',
    controls:[choice('Comparison',['>','≥','<','≤']),range('Test x',-5,5,2,.1)],
    draw(g,values,W,H){return labs.one.draw(g,values,W,H,true)}
  };
  const practices={'1.2':'slope','1.3':'special','1.4':'cases','1.5':'system'};
  // Keep the model in view before a prediction, delaying any text that would
  // directly give the answer. A click on the exercise also reveals the result.
  const prompts={
    '1.2':{14:'What changes when b moves?'},
    '1.3':{3:'Trace a point back to both axes.',4:'What stays fixed?',8:'Look along the horizontal axis.',
      14:'Compare the two directions.',15:'Follow the rise and run.',25:'What happens at zero items?'},
    '1.4':{3:'Do the heights match?',4:'Check the pair against both lines.'},
    '1.5':{5:'Predict the shaded side.',7:'Decide if the edge counts.',9:'Test the origin.',16:'Consider the capacity limit.'}
  };
  function resolve(section,kind){
    if(kind==='practice')return practices[section]||'slope';
    if(kind==='model')return {'1.3':'cost','1.4':'tickets','1.5':'seats'}[section]||'piecewise';
    return Object.prototype.hasOwnProperty.call(labs,kind)?kind:practices[section]||'slope';
  }
  function mount(el,section,kind){
    if(!el)return;
    const key=resolve(section,kind);
    const lab=labs[key],id='u1plot'+(++serial);
    const duos=lab.controls.filter(c=>!c.options).length>1;
    const controls=lab.controls.map((c,i)=>c.options?
      `<div class="ulb-switch" role="group" aria-label="${c.label}">${c.options.map((label,j)=>
        `<button type="button" data-choice-index="${i}" data-option="${j}">${label}</button>`).join('')}</div>`:
      `<label class="ulb-control"><span>${c.label}</span><input type="range" aria-label="${c.label}" min="${c.min}" max="${c.max}" step="${c.step}" data-range-index="${i}"><output></output></label>`).join('');
    const box=document.createElement('section');
    box.className='ulb';box.dataset.lab=key;
    box.setAttribute('aria-label',lab.ask);
    box.innerHTML=`<div class="ulb-head"><div class="ulb-eqs"></div><button type="button" class="ulb-reset" title="Reset graph" aria-label="Reset graph"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5v6h6M4 10a8.3 8.3 0 1 1 2 8"/></svg></button></div>
      <svg class="ulb-plot" role="img" focusable="false" xmlns="http://www.w3.org/2000/svg"></svg>
      <div class="ulb-result" aria-live="polite" aria-atomic="true"></div>
      <div class="ulb-ui ${duos?'ulb-duo':''}">${controls}</div>`;
    el.replaceChildren(box);
    const $=sel=>box.querySelector(sel);
    const graph=$('.ulb-plot'), eqs=$('.ulb-eqs'), status=$('.ulb-result');
    const init=()=>lab.controls.map(c=>c.value);
    const slide=Number(el.closest('[data-u1]')?.dataset.s11);
    const prompt=prompts[section]?.[slide];
    let values=init(),frame,dragId,predict=!!prompt;
    const ranges=Array.from(box.querySelectorAll('input'));
    const keys=Array.from(box.querySelectorAll('[data-option]'));
    const reveal=document.createElement('button');
    reveal.type='button';reveal.className='ulb-reveal';reveal.textContent='Reveal result →';
    reveal.onclick=()=>{show();status.tabIndex=-1;status.focus({preventScroll:true})};
    if(prompt)el.closest('.ua-learn')?.querySelector('.ua-choices')?.addEventListener('click',e=>{
      if(predict&&e.target.closest('.ua-choice[data-mark=yes]'))show();
    });
    function show(){predict=false;render()}
    if(lab.drag)graph.classList.add('ulb-drag');
    function render(){
      const W=Math.max(280,Math.round(graph.clientWidth)),H=Math.max(184,Math.round(graph.clientHeight));
      graph.setAttribute('viewBox',`0 0 ${W} ${H}`);
      frame=plane(W,H,id,lab.bounds,predict);
      const out=lab.draw(frame,values,W,H);
      graph.innerHTML=frame.html();
      eqs.innerHTML=`<span>${out.a}</span>`+(out.b?`<span>${out.b}</span>`:'');
      const answer=`<strong>${out.summary}</strong><span>${out.detail}</span>`;
      if(predict){
        if(!status.contains(reveal)){
          const cue=document.createElement('span');cue.textContent=prompt;
          status.replaceChildren(cue,reveal);
        }
      }else if(status.innerHTML!==answer)status.innerHTML=answer;
      graph.setAttribute('aria-label',`${lab.ask} ${eqs.innerText} ${status.innerText}`);
      keys.forEach(btn=>btn.setAttribute('aria-pressed',String(values[+btn.dataset.choiceIndex]===+btn.dataset.option)));
      ranges.forEach(input=>{
        const i=+input.dataset.rangeIndex,c=lab.controls[i],v=values[i];
        input.value=v;
        input.style.setProperty('--fill',100*(v-c.min)/(c.max-c.min)+'%');
        input.nextElementSibling.textContent=num(v);
      });
    }
    for(const input of ranges)input.oninput=()=>{values[+input.dataset.rangeIndex]=Number(input.value);show()};
    for(const btn of keys)btn.onclick=()=>{values[+btn.dataset.choiceIndex]=+btn.dataset.option;show()};
    $('.ulb-reset').onclick=()=>{values=init();predict=!!prompt;render()};
    function locate(e){
      const matrix=graph.getScreenCTM();if(!matrix)return;
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
      const next=lab.drag(frame.toXY(x,y));
      let changed=false;
      next.forEach((v,i)=>{
        if(v===null)return;
        const {min,max,step}=lab.controls[i];
        const value=Number(clamp(Math.round((v-min)/step)*step+min,min,max).toFixed(2));
        if(value!==values[i]){values[i]=value;changed=true}
      });
      if(changed||predict)show();
    }
    if(lab.drag){
      graph.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        e.preventDefault();dragId=e.pointerId;graph.setPointerCapture(dragId);locate(e);
      };
      graph.onpointermove=e=>{if(e.pointerId===dragId)locate(e)};
      graph.onlostpointercapture=()=>{dragId=undefined};
    }
    render();
    if(window.ResizeObserver){
      const observer=new ResizeObserver(()=>{if(graph.isConnected)render()});
      observer.observe(graph);
    }
    return box;
  }

  // Standalone jewel illustrations; the finite coordinates here are decorative.
  function icon(section,kind){
    const key=kind==='practice'?'practice':resolve(section,kind);
    const prefix='u1j'+(++serial)+'-';
    const paint=name=>`url(#${prefix}${name})`;
    const gradient=(name,colors,attr='x1="0" y1="0" x2=".85" y2="1"',tag='linearGradient')=>
      `<${tag} id="${prefix}${name}" ${attr}>${colors.split(' ').map((col,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${col}"/>`).join('')}</${tag}>`;
    const edge=paint('edge'),goldFoil=paint('gold'),grape=paint('grape'),glass=paint('glass'),opal=paint('opal');
    const gleam=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" fill="#fffde8" d="M-8 0 Q-.9 -1 0 -12 Q1 -1.1 8 0 Q1 1.2 0 12 Q-1 1.2 -8 0Z"/>`;
    const ball=(x,y,r)=>circle(x,y,r,opal,`stroke="#ffe7b0" stroke-width="1"`)+circle(x-.28*r,y-.34*r,.2*r,'#fffcec','opacity=".57"');
    const facet=(d,fill=glass,stroke=edge,w=1.5)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round"/>`;
    const blade=(d,col=goldFoil,w=8)=>`<g transform="translate(0 3)">${path(d,'#2a0d5e',w+2)}</g>`+path(d,col,w)+path(d,'#fffae6',1.2);
    const ring=(x,y,r,w=5,fill='none')=>circle(x,y,r,fill,`stroke="${goldFoil}" stroke-width="${w}"`);
    const rect=(x,y,w,h,r,fill,stroke=edge)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
    const stars=Array.from({length:19},(_,j)=>circle(130+(j%4===0?102:94)*Math.cos(1.758*j),100+73*Math.sin(1.758*j),j%4?.85:1.45,j%3?'#b28ffa':'#ffeeb0','opacity=".76"')).join('');
    const lens=()=>circle(130,103,74,grape,`stroke="${edge}" stroke-width="5"`)+
      circle(130,103,67,glass,`stroke="${goldFoil}" stroke-width="2"`)+
      facet('M65 111A65 65 0 0 1 184 66Q104 49 65 111','#ffffff24','none');
    const graph=()=>rect(48,39,164,128,15,grape)+rect(45,34,164,128,14,glass)+
      path('M69 39V157 M97 39V157 M125 39V157 M153 39V157 M181 39V157 M51 64H203 M51 96H203 M51 128H203','#e0d8ff4d',1.1)+
      facet('M49 111V50Q49 38 61 38H197Q91 59 49 111','#ffffff25','none');
    const diamond=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r})">`+
      facet('M-40 -10 -23 -30 23 -30 40 -10 0 38Z')+facet('M-40 -10 -15 -10 0 38Z',edge)+facet('M40 -10 15 -10 0 38Z',grape)+
      facet('M-15 -10 0 -30 15 -10Z','#f2e4ff')+facet('M-15 -10 -23 -30 0 -30Z',goldFoil)+facet('M40 -10 15 -10 23 -30Z',edge)+
      path('M-40 -10H40 M-15 -10 0 38 15 -10','#fffaf0',1.5)+'</g>';
    let shape='';
    switch(key){
      case 'function':
        shape=`<ellipse cx="130" cy="105" rx="109" ry="36" transform="rotate(-23 130 105)" fill="none" stroke="${goldFoil}" stroke-width="2"/>`+
          facet('M130 24 194 60V137L130 179 64 137V60Z')+facet('M64 60 130 100 194 60 130 24Z',edge)+
          facet('M130 100V179L194 137V60Z',grape)+facet('M64 60 130 100V179L64 137Z',glass)+
          facet('M81 72 130 102V112L81 82Z','#e3caff6e','none')+
          `<text transform="matrix(1 .61 0 1 82 129)" font-family="Georgia,serif" font-weight="bold" font-style="italic" font-size="53" fill="${goldFoil}">f</text>`+
          path('M30 135Q64 171 186 109Q236 84 231 65',goldFoil,2.4)+ball(49,148,12)+ball(211,94,9)+gleam(130,27,1.15);
        break;
      case 'slope':
        shape=facet('M45 153 203 39 217 49 217 162 57 162Z',grape)+facet('M45 153 203 39 203 153Z',glass,edge,3)+
          facet('M96 136 183 74 183 136Z',grape)+path('M169 136V122H183','#f8e8c7',2)+
          Array.from({length:17},(_,i)=>path(`M${60+i*8} 153v${i%4?-5:-10}`,'#f5e6ff',1.4)).join('')+
          blade('M35 161 211 33M187 35 211 33 206 56',goldFoil,6)+ball(124,96,16)+gleam(119,88,1.14);
        break;
      case 'piecewise':
      case 'intercept':
        shape=graph()+blade('M54 142L94 94H147L200 56',goldFoil,5.5)+ball(94,94,8)+ball(147,94,8)+gleam(200,56,1.2);
        break;
      case 'forms':
        shape=[0,1,2].map(i=>`<g transform="translate(${i*21} ${-i*18})">`+
          rect(52,73,113,96,11,i===2?glass:grape)+path('M63 109H153 M63 131H153 M88 79V163 M130 79V163','#d3bdff60',1.2)+
          blade('M63 90 155 153',i===2?goldFoil:edge,4.4)+ball(108,121,7)+'</g>').join('')+gleam(196,42,1.1);
        break;
      case 'shift':
        shape=graph()+blade('M59 151L135 44',edge,6)+blade('M120 151 198 44',goldFoil,6)+
          blade('M85 112H146 M134 100 146 112 134 124',goldFoil,4)+ball(85,112,8)+gleam(198,44,1);
        break;
      case 'special':
        shape=lens()+blade('M81 152 179 54',goldFoil,8)+blade('M81 54 179 152',edge,8)+
          path('M106 80 130 56 154 80','#fff',3)+ball(130,103,10)+gleam(77,49,1.16);
        break;
      case 'cost':
      case 'seats':
        shape=[0,1,2].map(i=>{
          const p=60+50*i,y=119-i*35;
          return facet(`M${p} ${y}h32V158h-32Z`)+facet(`M${p+32} ${y}l10 -8V150l-10 8Z`,grape)+
            facet(`M${p} ${y}l10 -8h32l-10 8Z`,edge);
        }).join('')+ball(79,84,27)+ring(79,84,20,2)+blade('M39 163H220',goldFoil,6)+gleam(184,42,1.2);
        break;
      case 'solve':
        shape=graph()+blade('M52 154 169 39',goldFoil,6)+blade('M55 60 201 132',edge,7)+ball(117,91,15)+gleam(117,91,2);
        break;
      case 'cases':
        shape=[0,1,2].map(i=>`<g transform="translate(${i*58} ${i===1?-25:15})">`+
          circle(71,102,41,glass,`stroke="${edge}" stroke-width="3"`)+
          path('M53 122L85 78',goldFoil,5)+path(['M49 87L92 117','M63 126L95 82','M53 122L85 78'][i],white,3,i===2)+'</g>').join('')+
          gleam(127,33,1.05);
        break;
      case 'tickets':
        shape=rect(59,53,139,90,14,grape)+`<g transform="rotate(-18 130 107)">`+
          facet('M49 61H211V89C184 89 184 121 211 121V149H49V121C76 121 76 89 49 89Z',glass,goldFoil,4)+
          path('M164 66V144',white,2,true)+diamond(111,107,.74)+'</g>'+gleam(190,43,1.1);
        break;
      case 'one':
      case 'endpoint':
        shape=lens()+blade('M29 101H228 M212 86 228 101 212 116',goldFoil,6)+ring(87,101,19,6,grape)+ball(167,101,19)+gleam(160,90,1.1);
        break;
      case 'two':
        shape=graph()+facet('M56 150 194 52V150Z',glass,goldFoil)+path('M56 150 194 52',white,4,true)+ball(152,124,12)+gleam(186,62,1.08);
        break;
      case 'system':
        shape=graph()+facet('M66 50 124 149 190 50Z',glass)+facet('M55 146 118 46 197 146Z','#f3c35e47',goldFoil,2)+
          facet('M89 91 115 50H121L151 88 124 145Z',opal,goldFoil)+gleam(121,92,1.4);
        break;
      default:
        shape=lens()+diamond(130,104,1.24)+gleam(107,68,1.05);
    }
    return `<svg class="ulb-gem" viewBox="0 0 260 208" aria-hidden="true" focusable="false"><defs>
      ${gradient('edge','fff9fd b395fd ebdcff 995ced 452387 e0b6ff fffaff')}
      ${gradient('glass','f2deff b790fe 7240d0 481e99 8a59e8 603db7')}
      ${gradient('grape','9e70df 4c298b 2f1266 48208c')}
      ${gradient('gold','ffeabe cc7c40 ffe7ab fff7d9 e49950 ffeeaa','x1="0" y1="0" x2=".85" y2=".35"')}
      ${gradient('opal','ffffff fff3cc ffc777 ab5224 e99749 fde7aa','cx=".32" cy=".26" r=".8"','radialGradient')}
      ${gradient('aura','a664fff0 8c4aff77 9c5aff00','cx=".5" cy=".5" r=".5"','radialGradient')}
      ${gradient('shadow','0e052ae9 10052500','cx=".5" cy=".5" r=".5"','radialGradient')}
      </defs><ellipse cx="130" cy="102" rx="128" ry="100" fill="${paint('aura')}"/>
      ${stars}<ellipse cx="130" cy="183" rx="106" ry="10" fill="${paint('shadow')}"/>
      <ellipse cx="130" cy="183" rx="73" ry="5" fill="none" stroke="#bb8dff5c" stroke-width="1"/>
      <g class="ulb-instrument">${shape}</g>${gleam(50,55,.65)}${gleam(214,141,.68)}</svg>`;
  }
  window.UnitLab={mount,icon,describe:(s,k)=>labs[resolve(s,k)].ask};
})();
