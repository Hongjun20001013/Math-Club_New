/* SAT 1.2 • Each worked step opens at the values in the lesson.
   The control is an exploratory model, independent of the answer form. */
(() => {
  const P = '#c5a0ff', M = '#80f4d1', G = '#ffcf7e', W = '#faf8ff';
  const dim = '#cec6e7', grid = '#716293', ink = '#201538';
  const purple = 'url(#uv-purple) #c5a0ff', mint = 'url(#uv-mint) #80f4d1', gold = 'url(#uv-gold) #ffcf7e';
  const repeat = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const fmt = n => String(+n.toFixed(2)).replace('-', '−');
  const money = n => '$' + n.toFixed(2);
  const T = (x,y,msg,color=W,size=20,anchor='middle',weight=650) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-size="${size}" font-weight="${weight}">${msg}</text>`;
  const R = (x,y,w,h,r,fill,stroke='none',opacity=1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" opacity="${opacity}"/>`;
  const C = (x,y,r,fill,stroke='none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const path = (d,c,w=2,fill='none',dash='none') =>
    `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const group = (x,y,s,body) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
  const marker = (x,y,c=M) => C(x,y,13,c+'33')+C(x,y,6,c,W);
  const field = (x,y,w,left,right,c) => R(x,y,w,44,12,c+'15',c+'40')+
    T(x+14,y+29,left,dim,18,'start')+T(x+w-14,y+29,right,c,21,'end');
  const slider = (label,min,max,value,unit,draw,step=1) =>
    ({label,min,max,value,step,format:v=>fmt(+v)+unit,draw:v=>draw(+v)});
  const scenes = {};

  scenes[6] = s => {
    if (!s) return slider('Input x',4,24,8,'',x=>{
      const q=x/4;
      const parts=repeat(4,i=>R(40+121*i,81,115,74,12,i?mint:purple)+T(97+121*i,128,q,ink,29));
      const svg=T(98,54,'¼x',P,25)+T(340,54,'¾x',M,25)+parts+
        path('M41 170 v12 H518 v-12',dim,2)+T(280,228,`${q} + ${3*q} = ${x}`,W,30);
      return {svg,note:'One quarter plus three quarters makes one whole input.'};
    },4);
    if (s===1) return slider('Input x',-6,6,0,'',x=>{
      const X=n=>250+13*n, a=X(x), b=X(x-9), c=X(x+12);
      const svg=T(280,36,'h(x) = x − 9 + 21',W,26)+
        path('M24 144H536',grid)+repeat(8,i=>{
          const n=5*i-15;
          return path(`M${X(n)} 138v12`,dim)+T(X(n),174,fmt(n),dim,16);
        })+path(`M${a} 144V90H${b}l9 -6m-9 6l9 6`,P,4)+
        T((a+b)/2,76,'−9',P,22)+path(`M${b} 98V131m0 53V222H${c}l-9 -6m9 6l-9 6`,M,4)+
        path(`M${c} 211V183m0 -48v9`,M,2,'none','5 6')+marker(a,144,P)+marker(c,144)+
        T((b+c)/2,253,'+21',M,22)+T(c,127,fmt(x+12),M);
      return {svg,note:`Start at ${fmt(x)}. The two constant terms move you 12 units right.`};
    });
    return slider('Test x',-16,-8,-12,'',x=>{
      const X=n=>280+54*(n+12), Y=n=>141-22*n, y=x+12;
      const svg=repeat(9,i=>path(`M${X(i-16)} 36V244`,grid,1))+
        path('M29 141H534m-8 -5l8 5 -8 5',dim)+T(539,125,'x',dim)+
        repeat(5,i=>T(X(i*2-16),i<2?129:169,fmt(i*2-16),dim,16))+
        path('M37 240L523 42',P,4)+T(35,39,'h(x) = x + 12',P,22,'start')+
        path(`M${X(x)} 141V${Y(y)}`,M,2,'none','4 4')+
        marker(X(x),Y(y))+T(280,272,`h(${fmt(x)}) = ${fmt(y)}`,M,23);
      return {svg,note:y ? `The point is ${Math.abs(y)} unit${Math.abs(y)>1?'s':''} ${y>0?'above':'below'} the x-axis.` : 'The height is zero. This point is the x-intercept.'};
    });
  };

  function thermometer(x,level,c,reading){
    const h=25+level*10;
    return R(x-14,45,28,144,14,'#40325d',dim)+C(x,189,22,'#40325d',dim)+
      R(x-7,190-h,14,h,7,c)+C(x,189,15,c)+path(`M${x-4} 181v-${h-17}`,W+'99',2)+
      repeat(9,i=>path(`M${x+21} ${171-14*i}h${i%2?6:13}`,dim,1.5))+
      T(x,245,reading,c,19);
  }
  scenes[10] = s => slider(s===2?'Rise':'Start',s===2?0:280,s===2?5:286,s===2?2.1:283,' K',v=>{
    const k=s===2?283:v, d=s===2?v:2.1;
    const svg=T(80,27,'Before',P)+T(212,27,'After',M)+
      thermometer(80,k-280,P,fmt(k)+' K')+thermometer(212,k+d-280,M,fmt(k+d)+' K')+
      path('M288 38v210',grid,1)+T(420,64,'Change in kelvins',dim,18)+
      T(420,105,`+${fmt(d)} K`,M,32)+path('M338 133H502',grid,1)+
      T(420,174,['Change in °F','Shared offsets','Change in °F'][s],dim,18)+
      (s===1?T(369,215,'−273.15',G,22)+T(474,215,'+32',G,22)+
       path('M321 207H417M446 207H502',G,2):
       T(420,215,s===2?'+'+fmt(d*1.8)+' °F':'F(after) − F(before)',G,s===2?31:21));
    return {svg,note:['Move the starting temperature. The gap stays at 2.1 K.','Both fixed offsets cancel when we subtract the readings.',`A rise of ${fmt(d)} K changes the reading by ${fmt(d*1.8)} °F.`][s]};
  },s===2?0.1:1);

  // Both springs use the same scale, four drawing units per centimeter.
  function spring(x,w,c){
    const h=4*(30+2*w), y=h+36, pitch=(h-18)/9;
    return R(x-48,24,96,12,5,'#9682ba')+
      path(`M${x} 36v9h-23M${x+23} ${y-9}h-23v9`,c,3)+
      repeat(9,i=>path(`M${x-23} ${45+i*pitch}l46 ${pitch}`,c,4)+
        (i===8?'':path(`M${x+23} ${45+(i+1)*pitch}h-46`,c+'88',3)))+
      path(`M${x+40} 36h12m-6 0v${h}m-6 0h12`,c,2)+
      T(x+56,42+h/2,(30+2*w)+' cm',c,19,'start')+
      (w? R(x-33,y,66,32,7,gold)+T(x,y+23,w+' N',ink,19):C(x,y,4,c))+
      T(x,268,w?'Loaded':'Unloaded',dim,18);
  }
  scenes[12] = s=> slider('Weight',s===2?1:0,6,[0,1,1][s],' N',w=>{
    const a=s===2?w-1:0;
    return {svg:spring(101,a,P)+spring(355,w,M)+
      path(`M222 ${156+a*8}h98`,P,2,'none','5 5'),
      note:s===2?'Compare neighboring loads. One more newton adds 2 cm.':
        (w?`The spring stretches ${2*w} cm beyond its unloaded length.`:'No load yet. Both springs measure 30 cm.')};
  });

  // Exact piecewise interpolation. A level cumulative total means zero gain.
  scenes[17] = s => {
    const X=h=>51+45*h, Y=r=>214-51*r, rain=h=>h<=2?h:h<=4?2:2+(h-4)/6;
    const xy=h=>X(h)+' '+Y(rain(h));
    const draw=v=>{
      const [a,b]=s?[[0,2],[2,4],[4,10]][v]:[0,v];
      const gain=rain(b)-rain(a);
      const svg=R(X(a),45,X(b)-X(a),169,0,'#80f4d114')+
        repeat(4,i=>path(`M51 ${Y(i)}h450`,grid,1)+T(32,Y(i)+6,i,dim,17))+
        repeat(6,i=>path(`M${X(i*2)} 45V214`,grid,1)+T(X(i*2),241,i*2,dim,17))+
        T(29,29,'Rain (cm)',dim,18,'start')+T(276,270,'Time (hours)',dim,17)+
        path('M51 214L141 112H231L501 61',P,4)+
        (s?path(`M${xy(a)}L${xy(b)}`,M,6)+marker(X(a),Y(rain(a))):
          path(`M${X(v)} 214V${Y(rain(v))}H51`,G,2,'none','4 6'))+
        marker(X(b),Y(rain(b)))+
        T(515,30,s===2?['1','0','⅙'][v]+' cm/h':s?`+${gain} cm in ${b-a} h`:(v>4&&(v-4)%3?'≈ ':'')+fmt(rain(b))+' cm',M,22,'end');
      return {svg,note:s?['The gauge gains one centimeter every hour.','The total stays at 2 cm for two hours.','One centimeter falls over six hours.'][v]:
        (v>=2&&v<=4?'The water level stays at 2 cm from hour 2 through hour 4.':'Move the time marker to compare the two ends of the flat stretch.')};
    };
    return s ? {options:['0–2 h','2–4 h','4–10 h'],value:1,label:'Time interval',draw:i=>draw(+i)} :
      slider('Time',0,10,2,' h',draw);
  };

  function panel(x,y,grass,c){
    if(grass) return R(x,y,56,80,6,c+'33',c)+repeat(3,i=>
      repeat(2,j=>group(x+10+j*23+i%2*7,y+22+i*24,1,
        path('M0 0l-5 -10m5 10v-14m0 14l6 -9',c,2))));
    return R(x,y,56,80,5,c+'27',c)+
      path(`M${x+28} ${y}v80m-28 -40h56m-48 -9l15 -17m7 59l18 -20`,c,2);
  }
  function service(grass,s){
    const base=grass?150:220, hours=grass?6:5;
    const draw=v=>{
      const t=s===2?v:hours, extra=t-2, sum=extra*60;
      const first=s===0&&v===0, left=280-t*32;
      const svg=T(33,38,grass?'Lawn care':'Window repair',W,24,'start')+
        T(527,38,`${t} hours   ·   $${base+sum}`,G,21,'end')+
        repeat(t,i=>{
          const x=left+i*64+4;
          const c=i<2?P:M;
          return `<g opacity="${!s&&(i<2)!==first?0.44:1}">`+panel(x,66,grass,c)+
            T(x+28,173,'h '+(i+1),c,16)+'</g>';
        })+
        path(`M${left+4} 184v9h120v-9`,P,2)+T(left+64,222,`$${base} base`,P,18)+
        (extra?path(`M${left+132} 184v9h${64*extra-8}v-9`,M,2)+
        T(left+128+extra*32,222,'$'+sum,M,19):'')+
        T(280,264,s?`$${base} + ${extra} × $60 = $${base+sum}`:
          first?'First two hours included':`$${sum} for ${extra} extra hours`,W,21);
      return {svg,note:s===0?(first?'The base charge covers the first two hours.':'The mint sections show the extra hours on the bill.'):
        (s===1?'Spread the extra charge evenly across the extra hours.':`The extra fee applies to ${extra} of the ${t} hours.`)};
    };
    if(!s) return {options:['Base','Extra'],value:1,label:'Part of the bill',draw:i=>draw(+i)};
    if(s===1) return slider('Extra hours',1,6,hours-2,' h',x=>{
      const n=x*60, unit=480/x;
      const svg=T(280,41,'Extra charge only',dim,20)+
        T(280,85,'$'+n,G,34)+path('M40 124v-11h480v11',G)+
        repeat(x,i=>R(42+i*unit,136,unit-4,61,11,mint)+T(40+(i+.5)*unit,175,'$60',ink,21))+
        T(280,248,`$${n} ÷ ${x} = $60 per hour`,M,24);
      return {svg,note:`The $${base} base charge is separate. Each extra hour adds $60.`};
    });
    return slider('Total time',2,8,hours,' h',draw);
  }
  scenes[19]=s=>service(false,s);
  scenes[28]=s=>service(true,s);

  scenes[21] = s=> slider('Month',s===2?1:0,6,s,'',t=>{
    const cost=i=>15+4*i;
    const svg=T(40,32,'Phone bill',W,23,'start')+
      T(355,32,'Setup',P,18)+T(465,32,'Monthly',M,18)+
      C(310,26,6,P)+C(404,26,6,M)+path('M34 217H526',grid)+
      repeat(7,i=>{
        const x=52+i*69, selected=i===t||(s===2&&i===t-1);
        return `<g opacity="${selected?1:0.48}">`+R(x,164.5,42,52.5,6,purple)+
          repeat(i,j=>R(x,150.5-j*14,42,12,4,mint))+
          T(x+21,207-cost(i)*3.5,'$'+cost(i),W,19)+T(x+21,243,i,dim,17)+'</g>';
      })+T(280,272,s===2?`$${cost(t)} − $${cost(t-1)} = $4`:'Months since signup',s===2?M:dim,18);
    return {svg,note:t?'Each mint block adds one monthly payment.':'Month zero includes only the setup fee.'};
  });

  scenes[22]=s=>slider('Temperature',0,20,4,' °C',t=>{
    const h=100-4*t;
    const row=(y,a,v,c)=>T(185,y,a+' °C',c,20,'start')+T(516,y,v+' h',W,22,'end')+
      R(185,y+13,330,22,8,'#473b67')+R(185,y+13,3.3*v,22,8,c);
    const carton=path('M52 77V48H124V77L149 106V219L116 235H29V106Z',P,2,'#e9e5ff')+
      path('M116 106L124 77L149 106V219L116 235Z',P,2,'#8f73c0')+
      path('M29 106L52 77H124L116 106Z',P,2,'#c5a0ff')+
      path('M30 106H115V192Q69 164 30 181Z',ink,0,'#7956bb')+T(73,148,'MILK',W,21);
    const svg=carton+T(185,39,'Hours until spoilage',W,23,'start')+row(89,t,h,P)+
      (s? row(174,t+1,h-4,M)+R(185+3.3*(h-4),187,13.2,22,3,G)+
        T(350,256,s===2?'Δt = +1 °C    ·    Δh = −4 h':`${h} h − 4 h = ${h-4} h`,G,21):
        T(350,199,`100 − 4(${t}) = ${h}`,M,24));
    return {svg,note:['Warmer milk has fewer hours left.','The gold slice is the time lost after a one-degree rise.','Move the temperature. The difference stays at four hours.'][s]};
  });

  scenes[24]=s=>slider(s===1?'Starting usage':'Extra time',s===1?180:0,s===1?330:150,s===1?210:75,' min',v=>{
    const a=s===1?v:180,d=s===1?75:v;
    const amt=x=>money(62.6+.07*(x-180));
    const phone=R(28,24,136,235,25,'#110e24',P)+R(35,31,122,221,20,'#564189')+
      R(73,38,46,9,4,ink)+R(72,236,48,4,2,dim)+
      C(96,121,44,'#352b55',P)+
      (d===150?path('M96 77a44 44 0 1 1 0 88a44 44 0 1 1 0 -88',M,5):path('M96 77 A44 44 0 '+(d>75?1:0)+' 1 '+(96+44*Math.sin(d*Math.PI/75))+' '+(121-44*Math.cos(d*Math.PI/75)),M,d?5:0))+
      T(96,130,'+'+d,M,26)+T(96,200,'minutes',W,18);
    const svg=phone+T(194,50,'Monthly plan',W,23,'start')+
      (!s?field(194,76,332,'Base at 180 min','$62.60',P)+field(194,135,332,'Each extra min','7¢',M):
        field(194,76,332,a+' min',amt(a),P)+field(194,135,332,(a+d)+' min',amt(a+d),M))+
      T(360,228,[`${d} × 7¢`,'Same fee on both bills',`${d*7}¢ = ${money(.07*d)}`][s],G,23);
    return {svg,note:['Count seven cents for each extra minute.','Vary the starting usage. The difference between bills stays fixed.','Divide the number of cents by 100 to get dollars.'][s]};
  },15);

  function parcel(x,y,c){
    return group(x,y,1,path('M0 -30L37 -14V22L0 39L-37 22V-14Z',c,1.7,c+'33')+
      path('M0 2L37 -14V22L0 39Z',c,1,c+'52')+
      path('M-37 -14L0 -30L37 -14L0 2Z',c,1,c+'aa')+
      path('M-18 -22L19 -6V7',ink+'88',7)+path('M-28 3l14 6m-14 1l8 4',W,3));
  }
  scenes[26]=s=>{
    if(s===2){
      // Work backwards from the extra postage, dividing it into $2.50 units.
      const config=slider('Cost increase',2.5,15,10,'',cost=>{
        const w=cost/2.5,x0=280-(w-1)*43;
        const svg=T(280,39,'Additional postage only',W,22)+
          repeat(w,i=>parcel(x0+86*i,97,M)+T(x0+86*i,166,'$2.50',G,18))+
          path(`M${x0-37} 181v10h${86*w-12}v-10`,G,2)+
          T(280,245,`${money(cost)} ÷ $2.50 = ${w} lb`,M,25);
        return {svg,note:'Count one extra pound for each $2.50 of additional postage.'};
      },2.5);
      config.format=v=>'+'+money(+v);
      return config;
    }
    return slider(s?'Extra weight':'Weight',1,6,2,' lb',w=>{
      const x0=280-(w-1)*43,cost=2.5*w;
      const svg=T(280,38,s?'Each parcel adds one pound':'One pound per parcel',W,22)+
        repeat(w,i=>parcel(x0+86*i,99,s?M:P))+
        path('M23 156H537',grid)+
        (!s?field(40,183,480,'Fixed fee + postage',`$1.50 + ${money(cost)}`,G):
        R(40,187,480,20,8,'#4c4168')+R(40,187,32*cost,20,8,cost===10?mint:purple)+
        path('M360 175v40',G,3)+T(360,243,'+$10 goal',G,19)+
        T(40,243,'+'+money(cost),M,24,'start'));
      return {svg,note:!s?'The $1.50 fixed fee is charged once for the shipment.':
        cost===10?'Four extra pounds raise the price by exactly $10.':
        `${money(Math.abs(cost-10))} ${cost>10?'above':'below'} the target. Try ${cost>10?'less':'more'} weight.`};
    });
  };

  function fish(x,y,i,active){
    const c=i<18?P:i<27?M:G;
    return group(x,y,.90,`<g opacity="${active?1:.48}">`+
      path('M-9 0Q1 -15 14 0Q1 15 -9 0L-16 7V-7Z',active?c:dim,1.5,active?c:'none')+
      (active?C(7,-1,1.6,ink):'')+'</g>');
  }
  scenes[30]=s=>slider('Week',s?3:0,s?6:3,[3,3,4][s],'',w=>{
    const have=900+150*Math.min(3,w)+200*Math.max(0,w-3);
    const count=n=>n.toLocaleString('en-US');
    const svg=T(33,33,`Week ${w}`,W,22,'start')+T(527,33,'1 fish icon = 50 fish',dim,18,'end')+
      R(27,57,506,142,18,'#668ef41b','#b6caff6e')+
      path('M39 74Q75 66 114 74T190 74T266 74T342 74T418 74T516 74','#93e8f6a6',2)+
      repeat(42,i=>fish(65+i%14*33,99+Math.floor(i/14)*36,i,i<have/50))+
      field(26,218,235,'In tank',count(have),M)+
      field(276,218,257,s?'Still needed':'Goal',count(s?2100-have:2100),G);
    return {svg,note:!s?'The purple fish were there at the start. Add three icons per week.':
        (w===3?'Each empty outline represents 50 fish still needed.':'Each week after week 3 fills four empty outlines, or 200 fish.')};
  });

  scenes[32]=s=>slider(s===0?'End x':'Test x',s===0?2:0,4,[3,0,3][s],'',x=>{
    const X=n=>60+81*n, Y=n=>235-14*n, f=n=>3*n+2;
    const p=X(x),q=Y(f(x));
    const svg=repeat(5,i=>path(`M${X(i)} 30V235`,grid,1)+T(X(i),261,i,dim,17))+
      repeat(8,i=>path(`M60 ${Y(i*2)}H390`,grid,1)+T(36,Y(i*2)+6,i*2,dim,17))+
      path('M60 23V235H408',dim)+T(420,241,'x',dim,18)+T(59,19,'y',dim,17)+
      path(s?'M60 207L384 39':'M141 165L384 39',P,4)+
      (!s ? path(`M141 165H${p}V${q}`,G,3,'none','6 5') :
        path(`M60 ${q}H${p}V235`,G,2,'none','5 4'))+
      marker(141,165,P)+marker(303,81,P)+marker(p,q)+
      T(474,84,['Run','Input','Input'][s],dim,18)+T(474,119,s?x:x-1,G,28)+
      T(474,160,s?'Output':'Rise',dim,18)+T(474,196,s?f(x):f(x)-5,M,28)+
      T(210,28,s?`(${x}, ${f(x)})`:`m = ${f(x)-5} ÷ ${x-1}`,M,20);
    return {svg,note:['Each horizontal unit adds three vertical units.',x?'Move back toward zero. Subtract three per step.':'At x = 0, the height is the intercept.',x===3?'The rule predicts 11 at x = 3, matching the second point.':'Check the rule at both given inputs, 1 and 3.'][s]};
  });
  (window.U1Scenes ||= {})['1.2'] = (page,stage)=>{
    const config=scenes[page]?.(+stage);
    if(!config) return null;
    const draw=config.draw;
    config.draw=value=>{
      const out=draw(value);
      const control=config.options?.[value] ?? config.format(value);
      out.alt=`${config.label} ${control}. ${out.note}`;
      return out;
    };
    return config;
  };
})();
