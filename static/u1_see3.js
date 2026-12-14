/* SAT 1.3. All amounts and coordinates are derived from the controls.
   Slopes used for angle comparisons are always drawn on equal scales. */
(()=>{
 'use strict';
 const P='#d5baff',G='#ffcf7e',M='#80f4d1',W='#fffaff',D='#c7b8da',F='#ffafa6';
 const purple='url(#uv-purple)',gold='url(#uv-gold)',mint='url(#uv-mint)';
 const txt=(x,y,t,c=W,s=20,a='middle',w=600)=>'<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="'+w+'" fill="'+c+'" text-anchor="'+a+'">'+t+'</text>';
 const box=(x,y,w,h,fill,r=9,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
 const path=(d,c,w=2,dash='',fill='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" stroke-linejoin="round" stroke-linecap="round" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
 const ln=(x,y,u,v,c,w=2,dash='')=>path('M'+x+' '+y+'L'+u+' '+v,c,w,dash);
 const dot=(x,y,c,r=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="#1c103d" stroke-width="1.5"/>';
 const n=(v,k=3)=>String(+v.toFixed(k)).replace('-','−');
 const pair=(x,y)=>'('+n(x)+', '+n(y)+')';
 const slider=(label,min,max,value,draw,step=1,format=nval=>n(nval))=>({label,min,max,value,draw,step,format});
 const choose=(options,value,draw)=>({options,value,draw});
 const scenes={};
 const glassDef='<defs>'+
    '<linearGradient id="sm-glass"><stop stop-color="#ffeaff" stop-opacity=".34"/><stop offset=".10" stop-color="white" stop-opacity=".08"/><stop offset=".18" stop-color="white" stop-opacity=".19"/><stop offset=".32" stop-color="#e6bfff" stop-opacity=".06"/><stop offset=".8" stop-color="#e6bfff" stop-opacity=".03"/><stop offset=".95" stop-color="#fff" stop-opacity=".27"/><stop offset="1" stop-color="#f0ddff" stop-opacity=".08"/></linearGradient>'+
    '<linearGradient id="sm-reflect" x2=".2" y2="1"><stop stop-color="#fff" stop-opacity=".84"/><stop offset=".54" stop-color="white" stop-opacity=".17"/><stop offset="1" stop-color="#fff" stop-opacity=".53"/></linearGradient>'+
    '<radialGradient id="sm-shadow"><stop stop-color="#0b0224"/><stop offset="1" stop-color="#150e3b" stop-opacity="0"/></radialGradient></defs>';
 function glass(x,liters,color,fill){
   const h=liters*23,base=205,y=base-h;
   const outline='M-57 55V194Q-57 213 -40 215Q0 222 40 215Q57 213 57 194V55';
   const oval=(y,rx,ry,fill,stroke='none')=>'<ellipse cx="0" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'"/>';
   const liquid=h>0?path('M-54 '+y+' V201Q-54 214 0 214T54 201V'+y+'Z',color,1,'',fill)+
      oval(y,54,Math.min(9,h*.54),color,'#fffd')+
      path('M-48 '+(y-1)+' q21 -8 52 -6','#ffffffc4',1.8)+
      Array.from({length:Math.min(10,Math.floor(h/7))},(_,i)=>
       '<circle cx="'+(-30+i*47%60)+'" cy="'+(base-3-(i*23+9)%(h-6))+'" r="'+(i%3+1.3)+'" fill="#ffffff64" stroke="#fff7" stroke-width=".65"/>').join(''):'';
   return '<g transform="translate('+x+' 0)">'+oval(216,80,13,'url(#sm-shadow)')+
     path(outline,'#eddfff8f',2,'','url(#sm-glass)')+liquid+
     path(outline,'url(#sm-reflect)',2,'','url(#sm-glass)')+
     path('M-48 70V191 Q-48 200 -44 202','url(#sm-reflect)',4)+
     path('M48 72V119','#fffe',1.6)+
     Array.from({length:6},(_,i)=>ln(53,base-23*(i+1),i%2?34:42,base-23*(i+1),'#fff9',1.8)).join('')+
     oval(55,60,10,'#e1ccff1e','#ffffffaf')+oval(55,56,7,'#1c082840','#ffffff52')+
     path('M-54 52Q-33 44 -2 45','#fff',2.2)+'</g>';
 }
 const liters=v=>n(v)+' L';
 scenes[27]=s=>{
   const config=slider('Add 25% solution',0,3,[1,1,1.5][s],x=>{
     const extra=.25*x,total=3+x,salt=.3+extra,c=100*salt/total;
     const pct=n(c,2)+'%',hit=Math.abs(c-15)<1e-8;
     const check=hit?'Exactly 15%':(c<15?'Below 15%':'Above 15%');
     let svg=glassDef,note;
     if(s===0){
       svg+=glass(84,3,P,purple)+glass(274,x,G,gold)+glass(466,total,M,mint);
       if(x<3){
         const level=205-x*23;
         svg+='<g class="uv-stream">'+path('M274 51 Q272 94 274 '+level,'#ffd391a8',7)+
           ln(273,50,273,level,'#fff7c9cf',2.5)+
           '<ellipse cx="274" cy="'+level+'" rx="17" ry="3.3" stroke="#ffffe6" stroke-width="1.6" fill="none"/>'+
           dot(262,level-9,'#fff5b6',2.3)+dot(284,level-12,'#ffda8a',2.7)+'</g>';
       }
       for(const [mid,val,vol,q,tone] of [[84,'10%',3,.3,P],[274,'25%',x,extra,G],[466,pct,total,salt,M]]){
          svg+=txt(mid,31,val,tone,27)+txt(mid,246,liters(vol),W,23)+txt(mid,272,liters(q)+' salt',tone,18);
       }
       svg+=txt(179,146,'+',W,37)+txt(371,146,'=',W,37);
       note=x===3?'Equal amounts give 17.5%. Can you reach 15% with less?':
         hit?'15% reached. How much liquid came from each beaker?':
         x===0?'The original 3 L contains 0.30 L of salt. Try adding some.':check+'. Move the slider to test how much you need.';
     }else if(s===1){
       const d=.15-.1*x,scale=1450,bar=(y,q,fill)=>box(42,y,435,25,'#ffffff14',10)+box(42,y,q*scale,25,fill,10);
       svg+=txt(42,35,'Shortfall in 3 L',P,21,'start')+txt(518,35,'3 × (15% − 10%)',W,20,'end')+
         bar(53,.15,purple)+txt(52,73,'0.15 L',W,18,'start',730)+
         txt(42,131,'Surplus in '+liters(x),G,21,'start')+txt(518,131,n(x)+' × (25% − 15%)',W,20,'end')+
         bar(148,.1*x,gold)+ln(259.5,44,259.5,191,'#f8e8ffb0',1.8,'5 5')+
         txt(42,202,liters(.1*x)+' extra salt',G,19,'start')+
         txt(518,202,'Target    0.15 L',P,19,'end')+
         box(39,221,482,48,hit?'#85fcd926':'#ffffff0d',15,hit?'#9eefd6':'#e8d6ff36')+
         txt(280,252,hit?'Balanced   ·   15% salt':liters(Math.abs(d))+(d>0?' still missing':' above target'),hit?M:W,22);
       note=hit?'The extra salt now fills the exact shortfall.':'Match the bars. Each liter adds 0.10 L above target.';
     }else{
       svg+=glass(100,total,M,mint)+txt(100,31,pct,M,28)+txt(100,251,liters(total),W,23);
       const stack=(y,title,u,v)=>{
         const w=309*u/(u+v);
         return txt(205,y,title,D,18,'start')+txt(516,y,liters(u+v),W,21,'end')+
           box(205,y+12,309,17,'#eadbff18',5)+box(205,y+12,w,17,purple,4)+box(205+w,y+12,309-w,17,gold,4)+
           txt(358,y+58,n(u)+'  +  '+n(v),W,20);
       };
       svg+=stack(35,'Total salt',.30,extra)+ln(195,108,527,108,'#fff9',2)+stack(139,'Total solution',3,x)+
         box(193,216,334,51,'#64ffe314',12,'#aaf5f346')+txt(360,249,n(salt)+'  ÷  '+n(total)+(Math.abs(c-Number(c.toFixed(2)))<1e-8?'  =  ':'  ≈  ')+pct,M,22);
       note=hit?'0.675 L of salt in 4.5 L of solution gives 15%.':check+'. Compare your trial with the solved example.';
     }
     return {svg,note,alt:liters(x)+' added. '+liters(salt)+' of salt in '+liters(total)+' of solution. '+pct+'. '+note};
   },.1,liters);
   config.presets=[[0,'Original 3 L'],[3,'Equal volumes'],...(s===2?[[1.5,'Solved mixture']]:[])];
   config.play=s===0?[0,1,2,3]:s===1?[0,2.3,1.5]:[0,1.5];
   return config;
 };
 // Coordinate window with a separate numerical readout. Angle models below
 // use a similarity transform, so a right angle stays a right angle on screen.
 function chart(x0,y0,kx,ky=kx,stepX=1,stepY=1){
   const x=t=>172+(t-x0)*kx, y=u=>142-(u-y0)*ky;
   const l=18,r=326,b=267,t=17;
   let svg='<defs><clipPath id="u3paper"><rect x="18" y="17" width="308" height="250" rx="17"/></clipPath></defs>'+
    box(l,t,r-l,b-t,'#0f08295c',17,'#cbb5ff38')+'<g clip-path="url(#u3paper)">';
   for(let i=Math.ceil((x0-154/kx)/stepX);i<=(x0+154/kx)/stepX;i++)svg+=ln(x(i*stepX),t,x(i*stepX),b,'#f6dfff15',1);
   for(let i=Math.ceil((y0-125/ky)/stepY);i<=(y0+125/ky)/stepY;i++)svg+=ln(l,y(i*stepY),r,y(i*stepY),'#f6dfff15',1);
   if(y(0)>32&&y(0)<258)svg+=ln(l,y(0),r,y(0),'#efe2ff74',1.6)+txt(312,y(0)-7,'x',D,16);
   if(x(0)>34&&x(0)<305)svg+=ln(x(0),t,x(0),b,'#efe2ff74',1.6)+txt(x(0)+13,38,'y',D,16);
   return {
     xy:(a,b)=>[x(a),y(b)],
     line(m,c,col=P,dash='',w=3.5){
       svg+=ln(l,y(m*(x0-154/kx)+c),r,y(m*(x0+154/kx)+c),col,w,dash);
     },
     point(a,b,col=G){
       svg+='<circle cx="'+x(a)+'" cy="'+y(b)+'" r="13" fill="'+col+'32"/>'+dot(x(a),y(b),col,6.6);
     },
     project(a,b,u,v){
       svg+=path('M'+x(a)+' '+y(b)+'H'+x(u)+'V'+y(v),M,2.5,'5 5');
     },
     shift(a,b,u,v,c=M){
       svg+=ln(x(a),y(b),x(u),y(v),c,2,'4 5');
       if(Math.abs(y(b)-y(v))>18)svg+=path('M'+(x(u)-5)+' '+(y(v)-Math.sign(y(v)-y(b))*9)+' L'+x(u)+' '+y(v)+' l5 '+(-Math.sign(y(v)-y(b))*9),c);
     },
     square(a,b,m){
       const f=15/Math.hypot(1,m),dx=f,dy=-m*f;
       svg+=path('M'+(x(a)+dx)+' '+(y(b)+dy)+' l'+dy+' '+(-dx)+' l'+(-dx)+' '+(-dy),M,2.4);
     },
     end(rows){
       return svg+'</g>'+rows.map(([name,val,c],i)=>{
         const top=17+87*i;
         return box(341,top,203,76,c+'0c',13,c+'46')+txt(442,top+26,name,D,17)+txt(442,top+58,val,c,val.length>13?18:22);
       }).join('');
     }
   };
 }
 const diff=(x,y)=>n(x)+' ÷ '+n(y);
 function markerRows(entries){return entries.map(([key,v],i)=>[key,v,[P,G,M][i]])}
 scenes[5]=s=>slider('Try x',-1,4,[0,2,1][s],x=>{
   const y=7-2*x,term=2*x;
   const bar=(cx,tone,top,bottom)=>box(cx-101,50,202,111,tone+'0e',16,tone+'62')+
      txt(cx,92,top,tone,26)+txt(cx,137,bottom,W,27);
   const left=s?'y + 2x':'y',right=s?'−2x + 7 + 2x':'−2x + 7';
   const svg=txt(280,32,'x = '+n(x),M,22)+bar(139,P,left,s?n(y)+' + ('+n(term)+')':n(y))+
     bar(421,G,right,s?'7':n(-2*x)+' + 7')+txt(280,119,'=',W,32)+
     path('M139 174v15H421v-15M280 189v16',D,2)+
     txt(280,247,n(y+(s?term:0))+' = '+n(y+(s?term:0)),M,30);
   return {svg,note:s?'Adding the same term on both sides preserves the point '+pair(x,y)+'.':'Move x. The left and right sides always agree.'};
 });
 scenes[6]=s=>slider('Courses of each type',1,4,1,v=>{
   const row=(y,t,c,h)=>{
     let z=txt(33,y,t,c,20,'start')+txt(525,y,n(h*v)+' h',c,21,'end');
     for(let i=0;i<v*h/5;i++){
       z+=box(35+41*i,y+14,37,42,c,6)+txt(53+41*i,y+42,'5','#22133b',19);
     }
     return z;
   };
   let svg=txt(35,32,'Each block = 5 hours',D,18,'start')+
       row(72,'On-site',P,10)+(s?row(169,'Online',G,15):'');
   if(!s)svg+=box(29,132,504,103,'#1e1236',12)+txt(280,193,'What changes online?',D,21);
   if(s===2)svg+=path('M'+(35+82*v)+' 233v8H'+(31+123*v)+'v-8',M,2.2)+txt((66+205*v)/2,268,'+'+5*v+' h',M,19);
   return {svg,note:v>1?'Compare durations only. These are not the 85-hour schedule.':['Each on-site course fills two blocks.','Now count three blocks per online course.','One extra block per course, no matter how many you take.'][s]};
 });
 scenes[10]=s=>slider('Along the line',0,14,[0,14,7][s],k=>{
   const g=chart(-2,-7.7,13,13,2,2),a=-31/7,b=-31/2,v=k/14;
   const u=a*(1-v),w=b*v;
   g.line(-3.5,b,P);
   if(s!==1){g.project(0,0,a,0);g.point(a,0,G)}
   if(s!==0){g.project(0,0,0,b);g.point(0,b,M)}
   g.point(u,w,W);
   return {svg:g.end([['Horizontal',s===1?'y = 0':'a = −31/7',G],['Vertical',s===0?'x = 0':'b = −31/2',M],['Ratio   b / a',s===2?'7 / 2':'?',P]]),
     note:k===0?'At the x-intercept the height is zero.':k===14?'At the y-intercept the horizontal coordinate is zero.':'Slide the white point from one axis to the other.'};
 },1,k=>n(k/14*100,0)+'%');
 for(const page of [12,13,36])scenes[page]=s=>{
   const [m,c,a,max,vals]=page===12?[2,3,0,4,[0,1,3]]:page===13?[3,-1,2,4,[2,1,0]]:[2,1,3,12,[3,5,12]];
   return slider('Move x',0,max,vals[s],x=>{
     const y=m*x+c,start=m*a+c,dx=x-a,dy=y-start;
     const g=page===36?chart(6,12,19,8,1,2):chart(1.8,5,46,17);
     g.line(m,c,P);g.project(a,start,x,y);g.point(a,start,P);g.point(x,y,G);
     const rows=markerRows([['Start',pair(a,start)],['Moving point',pair(x,y)],['Rise = '+m+' × run',n(dy)+' = '+m+' × ('+n(dx)+')']]);
     const note=page===36?'From (3, 7), each step right raises y by 2. Try x = 5 and x = 12.':
          page===13?'Move back to x = 0. Each step left reduces the height by 3.':'Read the height at x = 0 first. Then add 2 per step.';
     return {svg:g.end(rows),note};
   });
 };
 scenes[17]=s=>{
   if(!s)return slider('Run',0,8,8,x=>{
     const g=chart(4,1,28),y=2-x/4;
     g.line(-.25,2);g.project(0,2,x,y);g.point(0,2,P);g.point(x,y,G);
     return {svg:g.end(markerRows([['Start','(0, 2)'],['End',pair(x,y)],['Rise / run',x?diff(y-2,x):'Same point']])),note:x?'A run of 4 corresponds to a drop of 1.':'Choose two different points. The line still has slope −¼.'};
   });
   return slider('Shift down',0,14,s===1?0:14,d=>{
     const g=chart(2,-5,14,14,2,2);g.line(-.25,2,P,'6 6');g.line(-.25,2-d,G);
     g.shift(0,2,0,2-d);g.point(0,2,P);g.point(0,2-d,G);
     return {svg:g.end(markerRows([['Given intercept','(0, 2)'],['New intercept',pair(0,2-d)],['Slope','−1/4']])),
       note:d===14?'The original graph is 14 units lower. Its slope is unchanged.':'Every point must move down by the same amount.'};
   });
 };
 scenes[21]=s=>slider(s<2?'New intercept':'Move x',s<2?-4:0,4,[4,0,3][s],v=>{
   const x=s<2?1:v,c=s<2?v:0,y=8*x+c,g=chart(1.8,14,52,6,1,4);
   g.line(8,2,P,'7 6');g.line(8,c,G);g.project(0,c,x,y);
   g.point(0,2,P);g.point(0,c,G);g.point(x,y,M);
   return {svg:g.end([['Given line','y = 8x + 2',P],['New line','y = 8x'+(c?' '+(c<0?'−':'+')+' '+Math.abs(c):''),G],['Test point',pair(x,y),M]]),
     note:c===2?'Identical slope and intercept. These lines coincide.':c?'Keep the slope. Move the gold line until it goes through (0, 0).':'One grid step right adds 8 in height, or two grid steps up.'};
 });
 scenes[30]=s=>{
   return slider(s===1?'Students':'Sheets',s===1?0:s===2?2:1,s===1?21:8,[3,5,6][s],v=>{
     const sheets=s===1?6:v,printed=sheets*7,students=s===0?0:s===1?v:5,left=printed-2*students;
     let svg=txt(32,34,'7 per sheet',P,19,'start')+txt(528,34,printed+' printed',P,21,'end');
     for(let i=0;i<sheets;i++){
       const x=35+i%4*125,y=51+Math.floor(i/4)*72;
       svg+=box(x,y,113,63,'#d4b6ff22',11,'#dccfff85');
       for(let j=0;j<7;j++){
         const count=i*7+j,c=count<students*2?G:P;
         svg+=dot(x+17+(j%4)*26+(j>=4?12:0),y+(j<4?19:45),c,9.5);
       }
     }
     svg+=txt(32,227,students*2+' given away',G,20,'start')+txt(528,227,left+' left',P,20,'end')+
       txt(280,266,left<0?'Not enough printed':printed+' − '+(students*2)+' = '+left,left===32?M:W,23);
     return {svg,note:!s?'Each new sheet adds seven stickers.':s===1?'Each student takes two gold stickers from the printed total.':
       left===32?'The purple stickers are the 32 extras in this example.':'Keep 5 students. How many sheets leave exactly 32 extras?'};
   });
 };

 // A direction can be moved to the origin without changing its slope.
 // A quarter-turn maps (run, rise) to (−rise, run), or the reverse.
 const rad=Math.PI/180;
 function turn(dx,dy,angle,first,second,clockwise=false){
   const cx=171,cy=143,len=103,scale=len/Math.hypot(dx,dy),a=angle*rad*(clockwise?-1:1);
   const u=(dx*Math.cos(a)-dy*Math.sin(a))*scale,v=(dx*Math.sin(a)+dy*Math.cos(a))*scale;
   const p=dx*scale,q=dy*scale;
   let svg=box(18,16,308,252,'#10072962',17,'#d6bfff36');
   for(let i=-5;i<=5;i++)svg+=ln(cx+20*i,27,cx+20*i,257,'#fff1',1)+ln(28,cy+i*20,316,cy+i*20,'#fff1',1);
   svg+='<circle cx="171" cy="143" r="103" stroke="#ebd3ff40" stroke-dasharray="4 6" fill="none"/>'+
     ln(32,cy,312,cy,'#cfbded78',1.5)+ln(cx,29,cx,256,'#cfbded78',1.5)+
     path('M'+cx+' '+cy+'h'+p+' v'+(-q),P,1.8,'4 5','#d9b6ff16')+
     ln(cx-p,cy+q,cx+p,cy-q,P,3.4)+dot(cx+p,cy-q,P,6);
   if(angle){
     svg+=path('M'+cx+' '+cy+'h'+u+' v'+(-v),G,1.8,'4 5','#ffda7312')+
       ln(cx-u,cy+v,cx+u,cy-v,G,3.4)+dot(cx+u,cy-v,G,6);
     svg+=path('M'+(cx+p*.67)+' '+(cy-q*.67)+' A69.01 69.01 0 0 '+(clockwise?1:0)+' '+(cx+u*.67)+' '+(cy-v*.67),M,2.4);
   }
   if(angle===90)svg+=path('M'+(cx+.16*p)+' '+(cy-.16*q)+' l'+.16*u+' '+(-.16*v)+' l'+(-.16*p)+' '+.16*q,M,2.2);
   svg+=dot(cx,cy,W);
   const slope=Math.abs(u)<1e-6?'Vertical':n(v/u,2);
   const fields=[['First slope',first,P],['Turn',angle+'°',W],['Rotated slope',angle===90?second:angle===0?first:angle===45&&first==='−2'?'−1/3':slope,angle===90?M:G]];
   fields.forEach(([k,v,c],i)=>{svg+=box(341,17+i*87,203,76,c+'0c',13,c+'42')+txt(442,43+i*87,k,D,17)+txt(442,75+i*87,v,c,23)});
   return svg;
 }
 const rotate=(dx,dy,first,second,angle,clockwise=false)=>{
   const c=slider('Rotate',0,90,angle,a=>({svg:turn(dx,dy,a,first,second,clockwise),note:a===90?'A quarter-turn swaps rise and run and changes one sign.':
    'Rotate the direction. When do the two slopes multiply to −1?'}),5,v=>v+'°');
   c.play=[0,45,90,90];return c;
 };
 for(const page of [23,29])scenes[page]=s=>{
   const c=page===23?1.5:5;
   if(s===2)return rotate(1,-2,'−2','1/2',90);
   return slider('Run',1,4,s?1:2,x=>{
     const g=chart(1,c-3,23),y=c-2*x;
     g.line(-2,c,P);g.project(0,c,x,y);g.point(0,c,P);g.point(x,y,G);
     return {svg:g.end(markerRows([['Start',pair(0,c)],['End',pair(x,y)],[s?'Rise / run':'Change in y',s?diff(-2*x,x):n(-2*x)]])),
      note:s?'The slope stays the same for every run.':'A step to the right lowers the point. Count the grid squares.'};
   });
 };
 scenes[32]=s=>{
   if(!s)return rotate(2,1,'1/2','−2',90,true);
   return slider('Intercept',-3,3,s===1?1:0,v=>{
     const g=chart(0,1,18);
     g.line(.5,-3,P);g.line(-2,v,G);
     const x=(3+v)/2.5;
     g.square(x,.5*x-3,.5);g.point(-2,4,M);
     if(v!==0){g.shift(-2,4,-2,4+v);g.point(-2,4+v,G)}
     return {svg:g.end([['Given slope','1/2',P],['At x = −2',pair(-2,4+v),G],['Required point','(−2, 4)',M]]),
       note:v?'Move the gold line until it passes through the mint point.':'The line passes through (−2, 4) and keeps the right angle.'};
   });
 };
 scenes[34]=s=>{
   if(s===2)return rotate(4,-3,'−3/4','4/3',90);
   return slider('Steps',1,2,1,v=>{
     const g=chart(2,1,16),dx=s?3:4,dy=s?4:-3,m=dy/dx,c=s?-5/3:3;
     g.line(-.75,3,P);if(s)g.line(m,c,G);
     g.project(0,c,dx*v,c+dy*v);g.point(0,c,M);g.point(dx*v,c+dy*v,M);
     return {svg:g.end(markerRows([['Run',String(dx*v)],['Rise',n(dy*v)],['Slope',diff(dy*v,dx*v)]])),
       note:s?'Follow the gold line. Its rise and run exchange roles.':'Follow the purple line. Its downward change is negative.'};
   });
 };
 scenes[38]=s=>choose(['Original','Double first','Halve second too'],s,i=>{
   const m1=-(i===0?5:10)/7,m2=7/(i===2?10:5),g=chart(0,0,24);
   g.line(m1,0,P);g.line(m2,0,G);g.point(0,0,W);
   if(i!==1)g.square(0,0,m1);
   return {svg:g.end([['First slope',i?'−10/7':'−5/7',P],['Second slope',i===2?'7/10':'7/5',G],['Product',i===1?'−2':'−1',i===1?F:M]]),
     note:i===1?'Only the first direction changed. The right angle is gone.':'Directions shown at a shared origin. A product of −1 restores 90°.'};
 });
 (window.U1Scenes ||= {})['1.3']=(page,stage)=>scenes[page]?.(stage);
})();
