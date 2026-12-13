/* Lesson adapter. Study prompts, coached corrections and independent
   performances are distinct, even when the same learner opens two tabs. */
(()=>{
  'use strict';
  const root=document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  if(!root||!window.NPEvidence)return;
  const record=window.NPEvidence;
  const live=()=>root.classList.contains('is-classroom-live');
  const group=id=>id<=5?1:id<=11?2:id<=16?3:4;
  const skillFor=n=>n===1||n===18?6:n===13?14:n<6||n===30?5:n<9?6:n===29?window.NPPath.recommend():
    record.skills.find(([id])=>n===id||n===id+1)?.[0]||5;
  window.NPPath=window.NPCreatePath({record,skills:record.allSkills,
    code:(id,i)=>i<2?'F'+(i+1):String(i-1).padStart(2,'0'),
    launch:(id,gate)=>window.NPAtlas.session(id,gate),
    lesson:id=>root.querySelector('[data-page="'+id+'"]').click(),live,group,root});
  const plan=document.createElement('button');
  plan.type='button';plan.className='np-plan-link s11-personal';
  plan.textContent='My plan';plan.setAttribute('aria-haspopup','dialog');
  plan.onclick=()=>window.NPPath.open();
  root.querySelector('.npc-left').append(plan);
  const menu=plan.cloneNode(true);
  menu.className='np-plan-menu s11-personal';menu.textContent='My learning plan';
  menu.onclick=plan.onclick;root.querySelector('.folio-pop').prepend(menu);
  window.NPMentor={skillFor};
})();

/* A short visual experiment beside the discussion. These examples use
   different quantities from the source problem and never certify mastery. */
(()=>{
  'use strict';
  if(!window.NPMentor)return;
  const samples={
    5:['scale','Balance both sides|保持平衡','Both pans start at 8 g. Add 2 g to the left. What change should the right get?|两边各有 8 克。左边加 2 克，右边怎么变？',['+2 g','−2 g'],'The two sides changed in opposite directions. Try the same change.|两边变化的方向相反了。试试同向变化。','Both sides gained 2 g. Now match the operation in your equation.|两边都加了 2 克。把这个做法用回你的方程。'],
    6:['lines','Count crossings|数交点','Two lines rise at the same rate. One starts two units higher. How many crossings?|两条线斜率相同，其中一条起点高两个单位。有几个交点？',['0','1'],'Move to the right. Does the gap shrink?|向右走一段，间距变小了吗？','The gap stays fixed. No crossing means no solution.|间距始终不变。没有交点就没有解。'],
    9:['bound','Test the boundary|检查端点',String.raw`Does \(n>3\) include the endpoint 3?|条件 \(n>3\) 包含端点 3 吗？`,['No|不包含','Yes|包含'],'Is three greater than itself?|3 会大于它自己吗？','The open circle excludes 3. Test what would change if equality were allowed.|空心点排除了 3。想想允许取等号会发生什么。'],
    11:['logic','Find one exception|举一个反例',String.raw`A claim says \(2x>x\) for every real number. Which input disproves it?|有人说对任意实数都有 \(2x>x\)。哪个数能推翻这句话？`,['−1','1'],'A working example supports the claim only for that input. Test a negative value.|正例只能说明这个数符合。试试负数。','Twice negative one is negative two, which is smaller. One exception is enough.|负一的两倍是负二，反而更小。一个反例就够了。'],
    14:['time','Choose the start|确定起点','A clock starts at 0. You arrive at hour 3 and wait 4 hours. What does the clock now read?|计时从 0 开始。你在第 3 小时到达，又等了 4 小时。现在是第几小时？',['7 h','4 h'],'Four hours describes just the second interval. Trace back to zero.|4 小时只表示后一段。从终点往回看到 0。','The full interval includes both pieces. What does the original problem ask for?|总时间包含两段。再读原题，它要哪段时间？'],
    16:['price','Choose the base|找准基数','An $80 item falls to $60. A second coupon takes 10% off. Which price gets multiplied by 0.10?|一件 80 美元的商品降至 60 美元，再打九折。第二次优惠的金额是用哪个价格乘 0.10？',['$60','$80'],'The first discount already changed the price. Look at what is left.|第一次折扣已经改变了价格，看看还剩多少钱。','The coupon saves $6. The old price is no longer the base.|这次省了 6 美元。第二次折扣要按新价格算。'],
    19:['same','Compare two inputs|试两个输入',String.raw`\(3x+1\) and \(2x+1\) agree at zero. Do they agree at one?|当 \(x=0\) 时，\(3x+1\) 与 \(2x+1\) 相等。换成 1 呢？`,['No|不相等','Yes|相等'],'The two starting values agree. Compare how fast the lines rise.|起点相同。再看看两条线的上升速度。','At one the results are 4 and 3. Matching once does not establish an identity.|代入 1 得到 4 和 3。只相等一次不能说明恒等。'],
    21:['groups','Split the whole|整体分组',String.raw`Share \(6x+3\) equally among three groups. How many copies of \(x\) go in each group?|把 \(6x+3\) 平均分成三份，每份有几个 \(x\)？`,['2','6'],'Six is the total before sharing. Look at one row.|6 是分组前的总数。看其中一行。','Each row gets two variable tiles and one unit. Divide both terms.|每行有两个未知量和一个单位。两项都要除。'],
    23:['sign','Reverse the sign|改变符号',String.raw`If \(b=-4\), where is \(-b\) on the number line?|若 \(b=-4\)，那么 \(-b\) 在哪儿？`,['4','−4'],'A leading minus takes the opposite. Reflect the point through zero.|前面的负号表示相反数。把这个点关于 0 对称。','The opposite of −4 is 4. Use parentheses when you substitute.|负四的相反数是 4。代入时别忘记加括号。'],
    25:['distance','Reflect a point|寻找对称点','One point is at −2, three units from 1. Where is the other point three units from 1?|一个点在 −2，离 1 有 3 个单位。另一个离 1 同样远的点在哪儿？',['4','3'],'Three measures the distance. Start at the center before counting.|3 是距离。先从中心出发再数格子。','Count three units in each direction from 1. Check which point the question wants.|从 1 往两边各数 3 格。再检查题目要求保留哪一个点。'],
    27:['share','Find one share|求每人所得','Two friends save 6 of their 10 tokens. They split the saved tokens equally. How many does each keep?|两人从 10 枚代币里留下 6 枚，再平均分。每人分到几枚？',['3','6'],'Six is the amount for both people. Make two equal groups.|6 是两人的总量。把它平均分成两组。','Each gets 3. Check that the two shares add back to 6.|每人得到 3 枚。两份合起来正好是 6 枚。'],
    expand:['expand','Reach both terms|分配到每一项',String.raw`Three bags each contain \(x+2\) tiles. How many constant tiles are there altogether?|三个袋子里各有 \(x+2\) 块积木。合计有多少块常数积木？`,['6','2'],'Two counts one bag. Trace all three rows.|2 只是一袋中的数量。把三行都算上。','There are six constant tiles. The factor acts on every term inside the parentheses.|共有 6 块常数积木。括号外的因数要乘到每一项。']
  };
  const gold='#ffda94',lilac='#dbcaff',white='#fffaff';
  function illustration(kind,pick){
    const line=(x,y,u,v,color=white,w=2)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" fill="none" stroke="'+color+'" stroke-linecap="round" stroke-width="'+w+'"/>';
    const point=(x,y,c,r=7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="1.25"/>';
    const label=(x,y,t,c=white,size=16)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="'+size+'" font-weight="560">'+t+'</text>';
    const tile=(x,y,t,c)=>'<rect x="'+x+'" y="'+y+'" rx="7" width="48" height="34" fill="url(#'+c+')" stroke="#ffffffcf"/>'+label(x+24,y+23,t,c==='mpV'?white:'#341646',18);
    const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
    const good=pick===0,bad=pick===1;
    let svg='';
    if(kind==='scale'){
      const turn=good?0:bad?-10:-5;
      svg+='<path d="M160 68 140 143 180 143Z" fill="url(#mpV)" stroke="#e1c8ff"/>'+line(119,145,201,145,lilac,6);
      svg+='<g class="npm-arm" style="--tilt:'+turn+'deg">'+line(48,83,272,83,'#eddbff',6)+point(160,83,'url(#mpG)',13);
      for(const [x,name,c] of [[78,'8 + 2','mpV'],[242,good?'8 + 2':bad?'8 − 2':'8','mpG']]){
        svg+='<g transform="rotate('+(-turn)+' '+x+' 83)"><rect x="'+(x-44)+'" y="31" width="88" height="47" rx="9" fill="url(#'+c+')" stroke="white"/>'+label(x,61,name,x===78?white:'#2a114e',20)+line(x-54,80,x+54,80,white,4)+'</g>';
      }
      svg+='</g>';
    }else if(['lines','same'].includes(kind)){
      svg+=line(31,142,290,142,lilac,1.3)+line(54,16,54,151,lilac,1.3);
      if(kind==='lines'){
        svg+=line(38,100,269,23,gold,3)+line(38,146,269,69,lilac,3);
        for(const x of [86,215]){const y=100-(x-38)/3;svg+=line(x,y,x,y+46,'#e8d8ff88',1.5)+label(x+14,y+28,'2',gold);}
      }else{
        svg+=line(54,113,213,26,lilac,3)+line(54,113,213,55,gold,3)+point(54,113,white,4);
        svg+=label(54,163,'0')+label(213,163,'1')+line(213,60,213,140,'#ffffff66',1);
        svg+=label(240,29,pick==null?'?':'4',lilac)+label(240,64,pick==null?'?':'3',gold);
      }
    }else if(kind==='time'||kind==='price'){
      const time=kind==='time',mid=time?146:215;
      svg+=line(32,84,288,84,'#fff3',16)+line(32,84,mid,84,'url(#mpV)',12)+line(mid,84,288,84,'url(#mpG)',12);
      for(const x of [32,mid,288])svg+=point(x,84,x===32?lilac:gold,6);
      svg+=label(32,122,time?'0':'$0')+label(mid,122,time?'3':'$60')+label(288,122,time?(good?'7':'?'):'$80');
      svg+=label((mid+32)/2,58,time?'3 h':'$60',lilac,20)+label((mid+288)/2,58,time?'+4 h':'−$20',gold,19);
    }else if(['groups','expand','share'].includes(kind)){
      if(kind==='share'){
        svg+=repeat(6,i=>point(78+(i%3)*46,58+Math.floor(i/3)*55,i<3?'url(#mpV)':'url(#mpG)',17));
        svg+=label(236,64,good?'3':'?',lilac,22)+label(236,120,good?'3':'?',gold,22);
      }else{
        svg+=repeat(3,i=>tile(76,20+i*46,'𝑥','mpV')+tile(136,20+i*46,kind==='expand'?'1':'𝑥',kind==='expand'?'mpG':'mpV')+tile(196,20+i*46,'1','mpG'));
      }
    }else{
      const px=n=>160+n*26;
      svg+=line(20,94,300,94,lilac,2)+repeat(11,i=>line(px(i-5),89,px(i-5),99,white,1));
      svg+=label(160,121,'0');
      if(kind==='bound'){
        svg+=line(px(3),94,300,94,gold,4)+point(px(3),94,'#351c61')+label(px(3),123,'3')+label(170,54,'𝑛 > 3',gold,22);
      }else if(kind==='logic'){
        const x=bad?1:-1;
        svg+=point(px(x),94,lilac)+label(px(x),132,String(x).replace('-','−'));
        if(pick!=null)svg+=point(px(2*x),94,gold)+label(px(2*x),70,String(2*x).replace('-','−'),gold);
        svg+=label(160,36,'2𝑥 > 𝑥',white,22);
      }else{
        const x=kind==='sign'?-4:-2,y=4,mid=(x+y)/2;
        svg+='<path d="M'+px(x)+' 94 Q'+px(mid)+' -30 '+px(y)+' 94" stroke="#ffe2ad" fill="none" stroke-dasharray="5 6" stroke-width="2"/>';
        svg+=point(px(x),94,lilac)+label(px(x),129,String(x).replace('-','−'))+point(px(y),94,good?gold:'#361665')+label(px(y),129,good?'4':'?',gold);
        if(mid)svg+=point(px(mid),94,white,4)+label(px(mid),75,String(mid));
      }
    }
    return '<svg viewBox="0 0 320 166" focusable="false" aria-hidden="true"><defs><linearGradient id="mpV" x2=".3" y2="1"><stop stop-color="#c6a2ff"/><stop offset=".46" stop-color="#8b59ed"/><stop offset="1" stop-color="#492092"/></linearGradient><linearGradient id="mpG" x2=".4" y2="1"><stop stop-color="#fff2bc"/><stop offset=".6" stop-color="#ffd183"/><stop offset="1" stop-color="#b67529"/></linearGradient></defs>'+svg+'</svg>';
  }
  window.NPMentor.board=({origin,state,summary,canRepair,repair,input,use,typeset,log,close,el,btn,live})=>{
    const node=el('aside','npm-board');
    let pick=null,order=Math.random()<.5?[0,1]:[1,0],previous,expanded=false;
    const button=btn('','npm-show',()=>{expanded=!expanded;render();});
    const inside=el('div','npm-inside');
    node.append(button,inside);
    function render(){
      const turn=state.turns.at(-1);
      const current=window.NPMentor.skillFor(origin);
      const key=origin===30&&(!state.last||state.error?.reason==='distribution')?'expand':
        [1,18].includes(origin)?6:current;
      const sample=samples[key];
      if(!sample)return;
      if(key!==previous){previous=key;pick=null;}
      const [kind,title,prompt,opts,wrong,right]=sample;
      const txt=pair=>use(...pair.split('|'))||pair;
      button.setAttribute('aria-expanded',String(expanded));
      button.textContent=expanded?use('Hide visual example  −','收起图示  −'):use('See a visual example  +','用图来想  +');
      node.classList.toggle('npm-open',expanded);
      window.MathJax?.typesetClear?.([inside]);
      const practice=el('div','npm-kicker',use('Guided example','图解练习'));
      const art=el('div','npm-art');
      art.innerHTML=illustration(kind,pick);
      const topic=el('h3','',txt(title));
      const question=el('div','npm-prompt',txt(prompt));
      const choices=el('div','npm-choices');
      const note=el('div','npm-note');
      note.setAttribute('role','status');
      if(pick!==null)note.textContent=txt(pick===0?right:wrong);
      else if(summary.errors)note.textContent=use('Try this smaller example before returning to your line.','先试这个小例子，再回到你刚才写的那一步。');
      for(const i of order){
        const b=btn(txt(opts[i]),'',()=>{
          if(live()||pick===0)return;
          pick=i;
          log(origin,'hint',turn?.topic||state.error?.topic||'guided_practice');
          render();
          inside.querySelector(i===0?'.npm-return':'button:enabled')?.focus({preventScroll:true});
        });
        b.disabled=pick===0||pick===i;
        if(pick===i)b.dataset.pick=i===0?'yes':'no';
        b.setAttribute('aria-pressed',String(i===pick));
        choices.append(b);
      }
      inside.replaceChildren(practice,topic,art,question,choices,note);
      if(pick===0){
        const take=btn(canRepair?use('Fix my answer  →','回去订正  →'):use('Try it on my problem  →','用回原题  →'),'npm-return',()=>{
          if(live())return;
          if(canRepair){repair();return;}
          if([4,5,30].includes(origin)){
            expanded=false;render();
            input.focus();return;
          }
          close();
        });
        inside.append(take);
      }
      typeset(inside);
    }
    return {node,render};
  };
})();
