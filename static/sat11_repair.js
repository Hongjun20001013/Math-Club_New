/* All work here is coached. The locked first attempt, fresh items and delayed
   checks remain outside this component. A number or an expression is required
   before a learner can report a correction. */
(() => {
  'use strict';
  const T=String.raw;
  const paths={
    9:[T`2(kx-n)=-\frac{28}{15}x-\frac{36}{19},\quad n>1`,
      [T`Which coefficient must match the one on the right?|展开后，左边哪个系数要和右边相同？`,['2k','k','-2n'],T`Write \(2(kx-n)=2kx-2n\). Follow the term with \(x\).|把 \(2(kx-n)\) 写成 \(2kx-2n\)。找含 \(x\) 的那一项。`],
      [T`Why can the constants never match?|为什么常数项一定不同？`,[T`-2n<-2`,T`-2n>-2`,T`-2n=-2`],T`Test \(n=2\). Multiplication by a negative reverses the order. Compare with \(-36/19>-2\).|试 \(n=2\)。乘负数时不等号反向，再看 \(-36/19>-2\)。`],
      [T`Now recover \(k\) from \(2k=-28/15\).|回到原题。从 \(2k=-28/15\) 求 \(k\)。`,'-14/15',T`Halve the numerator. Keep its sign.|分子减半，保留原来的符号。`,'k'],
      T`The variable terms cancel and the constants cannot agree.|一次项抵消后，常数项不相等，所以无解。`],
    11:[T`9x+5=a(x+b)`,
      [T`Which expression is the constant on the right?|分配律展开后，右边的常数项是哪一个？`,['ab','b','a+b'],T`The outside factor multiplies both terms.|外面的因数要乘到两项。`],
      [T`When \(a=9\), which value makes the constants equal and must be excluded?|若 \(a=9\)，哪个值会让常数项相等，必须排除？`,[T`\frac{5}{9}`,'5','0'],T`Solve \(9b=5\) to find the forbidden value.|解 \(9b=5\) 找到必须排除的值。`],
      [T`Which pair of conditions guarantees no solution?|回到原题。哪组条件能保证无解？`,[T`a=9,\ b\ne\frac59`,T`a=9,\ b=\frac59`,T`a\ne9,\ b=5`],T`The coefficients must match and the constants must differ.|系数相同，常数不同。`],
      T`Statements I and III are required. Taking \(b=0\) disproves II.|必须满足 I、III。取 \(b=0\) 就能推翻 II。`],
    14:[T`24{,}000\ \to\ 19{,}350\ \to\ 12{,}840`,
      [T`In the first 5 hours, 4,650 bushels leave. How many leave per hour?|前 5 小时一共少了 4,650 蒲式耳。每小时少多少？`,['930','4650','3870'],T`Divide the amount removed by five, not the amount left.|计算每小时减少的量，用减少量除以五。`],
      [T`How many extra hours from the second reading to the target?|从第二个读数到目标还要几个小时？`,['7','5','12'],T`The change is \(19{,}350-12{,}840=6{,}510\). Divide by 930.|变化量为 \(19{,}350-12{,}840=6{,}510\)。再除以 930。`],
      [T`How many hours in total, starting at 24,000?|回到原题。从 24,000 开始算，总共几个小时？`,'12',T`Join the first five hours and the seven additional hours.|把最开始的五小时与后来的七小时接起来。`,'t'],
      T`Check \(24{,}000-930(12)=12{,}840\). Seven counts only the second interval.|验算 \(24{,}000-930(12)=12{,}840\)。七小时只对应第二段。`],
    16:[T`P\ \xrightarrow{-40\%}\ \square\ \xrightarrow{-20\%}\ \$140{,}000`,
      [T`Start at $100. What remains after 40% off?|从 100 美元开始。第一次降价 40% 后还剩多少美元？`,['60','40','80'],T`Keep the part left after the first discount.|把第一次减掉的部分从原价中扣掉。`],
      [T`Now take 20% off $60. What is the new price?|再从 60 美元减去 20%。现价是多少美元？`,['48','40','12'],T`The saving is one fifth of 60. Subtract only that saving from 60.|第二次省下 60 的五分之一。用 60 减去这次省下的钱。`],
      [T`Which expression recovers the price before both discounts?|回到原题。哪个式子还原了最初的价格？`,[T`140{,}000\div0.48`,T`140{,}000\times0.48`,T`140{,}000\div0.40`],T`The buyer paid \(0.48P\). Undo the multiplication.|实付金额是 \(0.48P\)。想想怎样抵消乘法。`],
      [T`Which listed price is closest?|哪一个原价最接近计算结果？`,[T`\$291{,}700`,T`\$350{,}000`,T`\$233{,}300`,T`\$175{,}000`],T`Multiply each estimate by 0.48. Which is closest to $140,000?|用每个估计值乘 0.48。哪个结果最接近 140,000 美元？`],
      T`The two reductions leave 48% of the original price. The estimate gives \(291{,}700(0.48)=140{,}016\).|两次降价后实付原价的 48%。用估计值验算，\(291{,}700(0.48)=140{,}016\)。`],
    19:[T`\frac{12x+28}{4}-\frac{s}{13}=r(x-8)`,
      [T`What must \(r\) be for the variable terms to match?|若一次项相同，\(r\) 等于多少？`,['3','12','7'],T`Look at \(12x/4\).|先看 \(12x/4\)。`],
      [T`With \(r=3\), solve \(7-s/13=-24\). What is \(s/13\)?|代入 \(r=3\)，得到 \(7-s/13=-24\)。那么 \(s/13\) 是多少？`,['31','17','-31'],T`How far down from 7 is −24?|从 7 到 −24 一共要减去多少？`],
      [T`The question asks for \(s\). What is the whole amount?|回到原题。求的是整个 \(s\)，结果是多少？`,'403',T`Multiply one share, 31, by the 13 shares.|已知一份是 31，合并 13 份。`,'s'],
      T`Both sides become \(3x-24\) for every \(x\).|两边都化成 \(3x-24\)，因此任意实数都成立。`],
    21:[T`\frac{bx+c}{3}=\frac{14}{27}x+\frac49,\quad c>3`,
      [T`Which expression multiplies \(x\) on the left?|左边 \(x\) 的系数是哪一个？`,[T`\frac b3`,'3b','b'],T`The denominator applies to the whole numerator.|整个分子都被三除。`],
      [T`What undoes dividing \(b\) by three?|什么运算能抵消“除以三”？`,[T`\times 3`,T`\div 3`,T`+3`],T`If \(b/3=2\), you need three copies of 2.|如果 \(b/3=2\)，就要合并三份 2。`],
      [T`Find \(b\) when \(b/3=14/27\).|回到原题。\(b/3=14/27\)，求 \(b\)。`,'14/9',T`Multiply the numerator by three and simplify.|分子乘三，再约分。`,'b'],
      T`Only the coefficients match. The constants differ because \(c/3>1>4/9\).|系数相同，常数却不同，因为 \(c/3>1>4/9\)。`],
    23:[T`ax-b=3(2x+1)`,
      [T`Which value of \(a\) makes the variable terms cancel?|要消掉 \(x\)，\(a\) 应取多少？`,['6','2','3'],T`Multiply the outer 3 by 2.|把外面的 3 乘以 2。`],
      [T`If \(b=-3\), what is the left constant \(-b\)?|若 \(b=-3\)，左边的常数 \(-b\) 是多少？`,['3','-3','0'],T`Write the number inside parentheses first.|先写成 \(-(-3)\)。`],
      [T`Which pair leaves unequal constants and equal coefficients?|回到原题。哪一组使系数相同、常数不同？`,['(6,3)','(6,-3)','(2,3)','(2,-3)'],T`The right constant is positive three. The left must be different.|右边的常数是正三，左边必须和它不同。`],
      T`With \(a=6,b=3\), canceling \(6x\) leaves \(-3=3\), which is false.|取 \(a=6,b=3\)，消去 \(6x\) 只剩下不成立的 \(-3=3\)。`],
    25:[T`3|5-x|=42-4|5-x|`,
      [T`Let \(u\) be the distance. How many copies of \(u\) make 42?|把距离记成 \(u\)。合并后几份 \(u\) 一共是 42？`,['7','1','4'],T`Add \(4u\) to both sides of \(3u=42-4u\).|在 \(3u=42-4u\) 两边都加 \(4u\)。`],
      [T`How far from 5 is each possible position?|每个可能的位置离 5 有多远？`,['6','7','42'],T`Divide 42 into seven equal shares.|把 42 平均分成七份。`],
      [T`Which position is positive and 6 units from 5?|回到原题。离 5 有 6 个单位的正数是什么？`,'11',T`The point on the left is negative. Go right from 5 instead.|左边的点是负数。这次从 5 向右走。`,'x'],
      T`Both \(-1\) and \(11\) work in the equation. Only \(11\) also satisfies the sign condition.|代入 \(-1\) 和 \(11\) 都成立，只有 \(11\) 同时满足正数条件。`],
    27:[T`x\quad\text{and}\quad x-4`,
      [T`What is the total before anyone eats?|开始吃之前，两人一共带了多少？`,['2x-4','x-4','2x+4'],T`Add Joey’s amount and Matt’s amount.|把两人各自带来的数量相加。`],
      [T`Guests eat 60%. How much of the total remains?|吃掉 60%，还剩总量的多少？`,[T`40\%`,T`60\%`,T`20\%`],T`Used and left over add to 100%.|吃掉的比例与剩下的比例相加为 100%。`],
      [T`Two people share \(0.8x-1.6\). Which expression gives one share?|回到原题。两个人平分 \(0.8x-1.6\)，每人拿多少？`,['0.4x-0.8','0.8x-1.6','0.4x-1.6','0.6x-1.2'],T`Halve both terms, including the constant.|把两项都减半，常数项也要。`],
      T`Try \(x=12\). They bring 20, leave 8 and take 4 each.|令 \(x=12\)。一共带来 20 磅，剩下 8 磅，每人分到 4 磅。`]
  };

  const examples={
    9:[T`In \(3(ax+2)\), the coefficient of \(x\) is \(3a\).|在 \(3(ax+2)\) 中，\(x\) 的系数是 \(3a\)。`,T`On a number line, \(-4\) lies to the left of \(-2\).|在数轴上，\(-4\) 在 \(-2\) 左边。`,T`If \(2q=-6/5\), then \(q=-3/5\).|若 \(2q=-6/5\)，就有 \(q=-3/5\)。`],
    11:[T`For example, \(4(x+3)=4x+12\).|比如 \(4(x+3)=4x+12\)。`,T`To undo a factor of 9, divide by 9.|要抵消乘以 9，就除以 9。`,T`Could \(b=0\) work when \(a=9\)?|若 \(a=9\)，试试 \(b=0\) 能否让方程无解。`],
    14:[T`If 60 leave in 5 hours, \(60/5=12\) leave each hour.|若 5 小时取走 60，每小时就取走 \(60/5=12\)。`,T`Start counting from 19,350 for this step only.|只有这一步从 19,350 开始算。`,T`If a clock reads 5 and runs for 2 more hours, it reads 7.|类比一下，时钟指向 5 点，再走 2 小时，就指向 7 点。`],
    16:[T`If you spend 30 out of 100, you keep 70.|比如有 100 元，花 30 元，就还剩 70 元。`,T`Find one fifth by dividing by 5, then keep four such parts.|先除以五求出一份，再保留这样的四份。`,T`If \(0.5P=90\), then \(P=90/0.5\).|若 \(0.5P=90\)，就有 \(P=90/0.5\)。`,T`Half the starting price would be just over 140,000. Estimate by doubling that amount.|原价的一半比 140,000 略多。先把它翻倍来估计。`],
    19:[T`When \(x\) goes up 1, the numerator goes up 12. The whole fraction goes up by \(12/4\).|当 \(x\) 增加 1，分子增加 12，整个分式增加 \(12/4\)。`,T`Go from 7 to 0, then from 0 to −24. Add the two distances.|先从 7 到 0，再从 0 到 −24，合并两段距离。`,T`Try \(31(10+3)=310+93\).|拆成 \(31(10+3)=310+93\) 来算。`],
    21:[T`Try \((6x+9)/3=2x+3\).|试试看 \((6x+9)/3=2x+3\)。`,T`Three equal pieces make the whole.|三份相同的量才能合成整体。`,T`Try canceling the 3 against 27 first.|可以先把乘数 3 和分母 27 约分。`],
    23:[T`The number of copies of \(x\) triples.|含 \(x\) 的那一项要变成原来的三倍。`,T`The opposite of a negative is positive.|负数的相反数是正数。`,T`Cross out the pair whose constants have the same sign and value.|排除常数项符号和数值都相同的那组。`],
    25:[T`Try \(2u=9-3u\). Adding \(3u\) gives \(5u=9\).|用 \(2u=9-3u\) 类比。两边加 \(3u\)，得到 \(5u=9\)。`,T`Look for the missing factor in \(7\times\square=42\).|想一想 \(7\times\square=42\)。`,T`The center is the average of the two possible positions.|两点的平均数正好是中心位置。`],
    27:[T`If Joey brings 10, Matt brings 6. Which expression gives 16?|若 Joey 带 10 磅，Matt 带 6 磅。哪个式子会得到 16？`,T`Imagine 10 pieces. After eating 6, count what remains.|比如一共 10 块，吃掉 6 块，数一数还剩几块。`,T`Set \(x=12\). Two people split 8 pounds. Test each expression.|代入 \(x=12\)。两人平分剩下的 8 磅。逐个验算。`]
  };

  function mount({id,host,state,lang,typeset,back,next,log}) {
    const path=paths[id];
    if(!path)return;
    const steps=path.slice(1,-1);
    const t=s=>s.split('|')[lang==='zh'?1:0];
    const el=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;};
    const button=(cls,label,fn)=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b};
    const math=s=>'\\('+s+'\\)';
    if(!state.repair){state.repair={index:0,seen:[],misses:[]};log(id,'repair_start','reasoning');}
    const progress=state.repair;
    function render(){
      window.MathJax?.typesetClear?.([host]);host.replaceChildren();
      const {index,seen,misses}=progress,done=index===steps.length;
      const header=el('div','npr-top');
      header.append(button('npr-back',t('← Ask the coach|← 回到对话'),back),
        el('span','npr-step',t('Guided retry|引导订正')+'   '+Math.min(index+1,steps.length)+' / '+steps.length));
      const dots=el('div','npr-line');
      steps.forEach((_,n)=>dots.append(el('i',index>n?'npr-past':index===n?'npr-now':'')));
      const stem=el('div','npr-stem',math(path[0]));
      const trail=el('div','npr-trail');
      for(let k=0;k<seen.length;k++){
        trail.append(el('span','', '✓ '+math(seen[k])));
      }
      host.append(header,dots,stem,trail);
      if(done){
        host.append(el('div','npr-win',t('Corrected with help|这次已经订正')),
          el('div','npr-ask',t(path.at(-1))),el('div','npr-note',t('Your first answer stays on record. Test the idea on a different problem without a hint.|保留第一次作答。这次算引导订正，接下来换一道没见过的题，试着独立做。')),
          button('npr-next',t('Try a fresh problem →|独立做一道新题 →'),next),
          button('npr-restart',t('Practise these steps again|重新练习这几步'),()=>{
            Object.assign(progress,{index:0,seen:[],misses:[]});log(id,'repair_start','reasoning');render();
          }));
      }else{
        const [prompt,options,tip,variable]=steps[index];
        const ask=el('h3','npr-ask',t(prompt));ask.id='npr-ask';
        const box=el('div','npr-options');const why=el('div','npr-feedback');
        why.setAttribute('role','status');box.setAttribute('aria-labelledby',ask.id);
        let shown=misses[index]?1:0;
        const hint=()=>{
          window.MathJax?.typesetClear?.([why]);why.textContent=t(shown?examples[id][index]:tip);
          showHint.textContent=t(shown?'Back to the clue|回看线索':'Try a simpler example|换个例子想一想');
          shown=1-shown;typeset(why);why.scrollIntoView({block:'nearest'});
        };
        const showHint=button('npr-tip',t('A smaller hint|再给一点提示'),()=>{log(id,'hint','reasoning');hint()});
        const note=el('div','npr-note',t('This is guided work. Your original score stays the same.|这里是引导订正，原题的分数不会改变。'));
        function check(ok,btn){
          if(!host.isConnected||progress.index!==index)return;
          if(!ok){
            if(btn){btn.disabled=true;btn.dataset.miss='true';}
            misses[index]=(misses[index]||0)+1;log(id,'repair_miss','reasoning');hint();
            why.scrollIntoView({block:'nearest'});return;
          }
          progress.seen.push(Array.isArray(options)?options[0]:variable+'='+options);
          progress.index++;if(progress.index===steps.length)log(id,'repair_done','reasoning');
          render();
        }
        if(Array.isArray(options)){
          const order=options.map((_,i)=>i);
          for(let k=order.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[order[k],order[j]]=[order[j],order[k]];}
          for(const i of order){
            const opt=button('npr-choice',math(options[i]),()=>check(i===0,opt));
            box.append(opt);
          }
        }else{
          const f=el('form','npr-form'),answer=el('input','npr-value');
          answer.autocomplete='off';answer.setAttribute('aria-label',t('Your corrected answer|你的订正答案'));
          answer.placeholder=t('Number or fraction|输入数或分数');answer.maxLength=32;answer.required=true;
          const submit=el('button','npr-check',t('Check|检查'));submit.type='submit';
          f.append(el('span','',math(variable+'=')),answer,submit);
          f.onsubmit=e=>{
            e.preventDefault();
            const v=answer.value.trim().replace(/[−–]/g,'-').replace(/\s+/g,'').toLowerCase();
            const result=window.Sat11Studio.matches(v,[options,variable+'='+options]);
            check(result);
            if(!result)answer.select();
          };
          box.append(f);
        }
        host.append(ask,box,why,showHint,note);
        if(misses[index]){why.textContent=t(tip);showHint.textContent=t('Try a simpler example|换个例子想一想');}
      }
      typeset(host);
      host.scrollTop=0;
      const focus=host.querySelector('.npr-ask');focus.tabIndex=-1;focus.focus({preventScroll:true});
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        focus.animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:250});
      }
    }
    render();
  }
  window.NPRepair={mount};
})();
