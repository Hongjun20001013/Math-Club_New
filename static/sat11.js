/* Only loaded on the authored SAT 1.1 lesson. The course viewer still owns
 * navigation, grading, locked answers, classroom ink and progress sync. */
(function () {
  'use strict';
  const root = document.querySelector('[data-lesson-slug="1-1-linear-equations"]');
  const toggle = document.getElementById('s11-tutor');
  if (!root || !toggle) return;
  const provider = toggle.dataset.provider;
  const device = provider === 'device';
  const guided = provider === 'guided';
  const dialog = document.createElement('dialog');
  dialog.id = 's11-dialog';
  dialog.setAttribute('aria-labelledby', 's11-dialog-title');
  root.appendChild(dialog);
  let page, host, answers, requesting;

  const review = [9, 11, 14, 16, 19, 21, 23, 25, 27];
  const names = ['No solution','Counterexamples','Elapsed time','Discounts','Identities','Fractions','Signs','Absolute value','Shares'];
  const start = {4:'3x+4=13', 5:'2x-5=9', 30:'3(2x-1)=4x+9'};
  const raw = String.raw;
  function el(tag, css, text) {
    const e = document.createElement(tag);
    if (css) e.className = css;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(label, css, act) {
    const e = el('button', css, label);
    e.type = 'button';
    e.addEventListener('click', act);
    return e;
  }
  function typeset(node) {
    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise([node]).catch(() => {});
    }
  }
  function live() { return root.classList.contains('is-classroom-live'); }
  function close() {
    requesting?.abort();
    if (dialog.open) dialog.close();
  }
  dialog.addEventListener('close', () => { if(!dialog.open)requesting?.abort(); });
  dialog.addEventListener('click', e => {
    if (e.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) close();
    }
  });
  async function post(index, mode, question, signal, extra={}) {
    const res = await fetch(toggle.dataset.api, {
      method: 'POST', credentials: 'same-origin', signal,
      headers: {'Content-Type':'application/json', 'X-CSRF-Token':document.querySelector('meta[name="csrf-token"]').content},
      body:JSON.stringify({slug:root.dataset.lessonSlug, slide_index:index, mode, question, ...extra})
    });
    if (!res.ok) throw Error(res.status === 409 ? 'Coaching resumes after live class.' : 'Please try again in a moment.');
    return res.json();
  }

  // A warm prediction and a different exit problem have independent attempts.
  function predict(target, exit) {
    const card = el('div', 's11-predict');
    const problem = el('div','s11-challenge');
    problem.append(el('span','s11-eyebrow', exit ? 'Transfer challenge' : 'First prediction'),
      el('div','s11-equation', exit ? raw`\(3(2x-1)=4x+9\)` : raw`\(2(x+3)=2x+6\)`));
    const ops = el('div','s11-options');
    const feedback = el('div','s11-verdict');
    feedback.setAttribute('aria-live','polite');
    const choices = ['One solution', 'No solution', 'Infinitely many'];
    const reasons = exit
      ? [raw`Yes. The coefficients differ. Solve it, then change the coefficient on the right to get no solution.`,
         raw`Expand the left side. Can the \(x\)-terms cancel completely?`,
         raw`Test \(x=0\). Are both sides equal? If not, it cannot work for every input.`]
      : [raw`Try \(x=0\), then \(x=1\). If both work, can there be just one solution?`,
         raw`Substitute \(x=0\). One value that works rules out “no solution.” Try again.`,
         raw`Exactly. Expand the left side to get \(2x+6=2x+6\). Every real number works.`];
    choices.forEach((label,i) => {
      const b = btn(label,'',() => {
        [...ops.children].forEach(c => c.removeAttribute('data-result'));
        b.dataset.result = feedback.dataset.result = i === (exit ? 0 : 2) ? 'correct' : 'wrong';
        feedback.textContent = reasons[i];
        if (!exit) {
          feedback.append(document.createTextNode(' '), btn('Explain why', 's11-link s11-personal', () => openCoach(null, '', true)));
        }
        typeset(feedback);
      });
      ops.append(b);
    });
    card.append(problem, ops, feedback);
    target.append(card);
  }

  function stepChecker(target,index) {
    const box = el('section','s11-write s11-personal');
    const prompt = el('label','s11-eyebrow','Write your next equation');
    prompt.htmlFor = 's11-equation';
    const form = el('form','s11-entry');
    const input = el('input');
    input.id = 's11-equation';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.maxLength = 96;
    input.placeholder = 'Both sides with =';
    input.required = true;
    const send = el('button','s11-solid','Check step');
    send.type = 'submit';
    form.append(input,send);
    const history = el('div','s11-reasoning');
    history.setAttribute('aria-live','polite');
    const feedback = el('div','s11-verdict');
    feedback.setAttribute('aria-live','polite');
    feedback.tabIndex = -1;
    feedback.setAttribute('role','status');
    const coach = btn('Ask about this step','s11-link', () => openCoach(null,'',false,state.solved));
    coach.hidden = true;
    const state=sessionFor(index);
    if(state.lastTex){
      const saved=el('span','s11-line','\\('+state.lastTex+'\\)');
      saved.dataset.tex=state.lastTex;history.append(saved);
    }
    state.apply=(data,candidate,fromCoach=false)=>{
        if (!box.isConnected||live())return;
        state.solved=data.status==='solved';
        if(!fromCoach){
          state.topic=data.topic||'';state.branch=null;state.depth=0;state.turns=[];
        }
        const next = ['valid','solved'].includes(data.status);
        if(next){
          state.last=candidate;state.lastTex=data.tex;state.error=null;
          evidence(index,data.status==='solved'?'step_solved':'step_success',data.reason);
        } else if(data.status==='invalid'){
          state.error={...data,lang:locale};state.issue=data.reason;
          state.compare={before:state.lastTex||start[index],after:data.tex};
          evidence(index,'step_error',data.reason);
        } else state.error={...data,lang:locale};
        feedback.dataset.result = next ? 'correct' : 'wrong';
        feedback.textContent = data.feedback;
        if (data.tex) {
          const display = el('span','s11-line','\\(' + data.tex + '\\)');
          if (next) {
            if (history.lastElementChild?.dataset.tex !== data.tex) {
              display.dataset.tex = data.tex;
              if (history.childElementCount >= 4) history.firstElementChild.remove();
              history.append(display);
              typeset(display);
            }
            if (fromCoach||input.value.trim() === candidate) input.value = '';
          } else feedback.prepend(display);
        }
        coach.hidden = next&&!state.solved;
        coach.classList.toggle('npt-solved',state.solved);
        coach.textContent = state.solved?use('Explain this step →','讲一讲这一步 →'):use('Ask about this step','请帮我检查这一步');
        typeset(feedback);
        window.NPMotion?.pop(feedback);
        if (data.status === 'solved') {
          if (index === 30 && !box.parentElement.querySelector('.s11-maker')) maker(box);
          if(!box.classList.contains('s11-solved'))window.NPMotion?.celebrate(feedback);
          box.classList.add('s11-solved');
          if(!fromCoach)feedback.focus({preventScroll:true});
          if(!fromCoach)feedback.scrollIntoView({block:'nearest'});
        } else {
          box.classList.remove('s11-solved');
          if(!fromCoach)input.focus({preventScroll:true});
        }
    };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!input.value.trim() || live() || send.disabled) return;
      send.disabled = true;
      const candidate = input.value.trim();
      try {
        const data = await post(index,'step',candidate,undefined,{previous:state.last,language:locale});
        if (!box.isConnected || live()) return;
        state.apply(data,candidate);
      } catch (err) {feedback.textContent = err.message;}
      finally {send.disabled = false;}
    });
    box.append(prompt,history,form,feedback,coach);
    if (index === 5) {
      const sample = btn('Test a common mistake','s11-link', () => {
        input.value = '2x = 4'; form.requestSubmit();
      });
      box.append(sample);
    }
    if (index === 5) target.querySelector('[data-cm-try-banner]').before(box);
    else target.append(box);
  }


  // Render a typed answer using a restricted numeric grammar, never raw TeX.
  function showFraction(widget) {
    const field = widget.querySelector('.cm-grid-in-input');
    if (!field || widget.querySelector('.s11-value')) return;
    const preview = el('div','s11-value');
    field.closest('.cm-grid-in-row').after(preview);
    function renderValue() {
      const m = field.value.trim().replace(/−/g,'-').replace(/\s/g,'')
        .match(/^(?:([ksbx])=)?([+-]?)(\d{1,12})\/(-?\d{1,12})$/i);
      window.MathJax?.typesetClear?.([preview]);
      preview.textContent = m ? '\\('+(m[1] ? m[1]+'=' : '')+m[2]+'\\dfrac{'+m[3]+'}{'+m[4]+'}\\)' : '';
      if (m) typeset(preview);
    }
    renderValue();
    field.addEventListener('input',renderValue);
  }

  function maker(box) {
    const card = el('section','s11-maker');
    const stem = el('p','s11-lead','\\(3(2x-1)=mx+b\\)');
    const ask = el('div','s11-eyebrow','Make an equation with no solution');
    const form = el('form','s11-entry');
    function number(name) {
      const label = el('label','','\\('+name+'=\\) ');
      const input = el('input');
      input.type = 'number'; input.min = '-99'; input.max = '99'; input.required = true;
      input.setAttribute('aria-label','Value of '+name);
      label.append(input);
      form.append(label);
      return input;
    }
    const m = number('m'), b = number('b');
    const submit = el('button','s11-solid','Test my equation');
    submit.type = 'submit';
    form.append(submit);
    const result = el('div','s11-verdict');
    result.setAttribute('aria-live','polite');
    let challenge = 0;
    form.onsubmit = e => {
      e.preventDefault();
      const slope = Number(m.value), intercept = Number(b.value);
      const success = slope === 6 && ((intercept === -3) === !!challenge);
      result.dataset.result = success ? 'correct' : 'wrong';
      window.MathJax?.typesetClear?.([result]);
      if (slope !== 6) {
        result.textContent = 'The variable terms do not cancel. Compare your coefficient with the one you get after distributing.';
      } else if (!success) {
        result.textContent = challenge ? 'The variable terms cancel, but the constants still differ. Which constant makes the two sides identical?' :
          'Both sides are identical. Change only the constant so the remaining statement becomes false.';
      } else if (!challenge) {
        result.textContent = 'Yes. Canceling \\(6x\\) leaves \\(-3='+intercept+'\\), which is false. Now keep the same slope and change the constant.';
        challenge++;
        box.dispatchEvent(new CustomEvent('np-proof-built',{detail:2}));
        ask.textContent = 'Now make every real number work';
        m.readOnly = true;
        b.select();
      } else {
        result.textContent = 'Exactly. You made both sides \\(6x-3\\). Explain why changing the constant alone took you from no solution to infinitely many.';
        submit.disabled = true; b.readOnly = true;
        ask.textContent = 'Three outcomes, one equation';
        box.dispatchEvent(new CustomEvent('np-proof-built',{detail:3}));
      }
      typeset(result);
    };
    card.append(ask,stem,form,result);
    box.after(card);
    typeset(card);
    card.scrollIntoView({block:'nearest',behavior:'smooth'});
  }

  function practiceList(target) {
    const missed = review.filter(i => ![16,25].includes(i) && answers[i] && !answers[i].is_correct);
    if (!missed.length) return;
    const list = el('section', 's11-personal s11-revisit');
    list.append(el('h3','', 'Revisit your missed skills'));
    for (const i of missed) {
      const item = btn(names[review.indexOf(i)], 's11-chip', () => openCoach(i));
      item.dataset.skill = i;
      list.append(item);
    }
    target.append(list);
  }

  // Only the current tab remembers a conversation. The evidence log receives
  // skill codes. No free text, pasted work or chat transcript is persisted.
  const sessions = new Map();
  let locale = 'en';
  const use = (en,zh) => locale === 'zh' ? zh : en;
  const labels = {
    1:['Why does it work?', '为什么总成立？'], 2:['Choose a starting point','从哪里开始？'],
    3:['Keep the balance','保持等式平衡'],4:['Undo each operation','逆向思考'],5:['Work backward','逆向推导'],
    6:['Count the solutions','判断解的个数'],7:['Where do the lines meet?','直线在哪里相交？'],
    8:['Match coefficients','比较系数'],13:['Start the clock','从何时开始计时？'],
    18:['Test a prediction','检验你的猜想'],29:['Connect the ideas','联系知识点'],30:['Build an equation','构造方程']
  };
  const zhNames = ['无解条件','反例','总用时','连续折扣','恒等式','分数','正负号','绝对值','平分'];
  const cue = {
    1:['How can you show that both expressions agree for every input?', '怎样证明对每一个输入，两边都相等？'],
    2:['Tell me which equation or word problem you want to start with.', '告诉我你想从哪道方程或应用题开始。'],
    3:['What happens if you change only one side?', '如果你只改变一边，会发生什么？'],
    4:['Which operation will you undo first?', '你会先抵消哪一步运算？'],
    5:['Read the operations from right to left. Which one can you undo first?', '从右往左看，你可以先抵消哪一步？'],
    6:['Once the variable disappears, what does the remaining statement say?', '未知数消掉以后，剩下的等式说明了什么？'],
    7:['If both lines rise equally fast, what decides whether they meet?', '两条线增加得一样快时，什么决定它们能否相交？'],
    8:['Which terms must cancel? Which must stay different?', '哪些项需要消掉，哪些项必须不同？'],
    9:['Which terms depend on x? Which depend on n?', '哪些项含有 x？哪些项含有 n？'],
    11:['Can you find one value that disproves a statement?', '能举出一个反例推翻某个说法吗？'],
    13:['What does the first reading tell you about time zero?', '第一次读数对应的起始时间是什么？'],
    14:['From which moment are you counting the hours?', '你是从什么时候开始计时的？'],
    16:['Which price does the second discount apply to?', '第二次折扣是按哪个价格算的？'],
    18:['What must be true for an equation to work for every input?', '方程恒成立有哪些必要条件？'],
    19:['How does each side change when x increases by one?', '当 x 增加 1 时，两边的值分别改变多少？'],
    21:['What multiplies each term inside the parentheses?', '括号里的每一项都乘了哪个数？'],
    23:['Which sign belongs to the constant on the left?', '左边的常数项带什么符号？'],
    25:['Is your number a distance or a position?', '你求到的是距离，还是位置？'],
    27:['Does your expression describe all the leftovers or one person’s share?', '你的式子表示全部剩余量，还是一个人的份额？'],
    29:['Which condition would make the two sides identical?', '满足什么条件，才能让等号两边完全相同？'],
    30:['Which two terms does the outside factor multiply?', '括号外的因数要乘到哪两项？']
  };
  function sessionFor(id){
    if (!sessions.has(id)) sessions.set(id, {turns:[], last:'',error:null, topic:''});
    return sessions.get(id);
  }
  function evidence(i,kind,topic) {
    if (!live()) window.NPEvidence?.log(i,kind,topic);
  }
  function openCoach(q, draft, teach = false, rehearse = false) {
    if (live() || !page) return;
    close();
    const index=page.index;
    const origin=q || (review.includes(index-1) ? index-1 : index);
    const skill=review.indexOf(origin);
    const canRetry=skill>=0 && !!answers[origin] && !!window.sat11Practice;
    const canRepair=canRetry&&!answers[origin].is_correct&&!!window.NPRepair;
    dialog.classList.remove('npr-active','npt-active');
    const state=sessionFor(origin);
    const summary=window.NPEvidence?.context(origin)||{};
    const eq=!!start[origin];
    const isTeach=teach && index===1;
    const ref=()=>state.last || start[origin];
    const tracked=summary.lastTopic;
    const titlePair=labels[origin] || [names[skill]||'Your next step',zhNames[skill]||'下一步'];
    window.MathJax?.typesetClear?.([dialog]);
    dialog.replaceChildren();
    const top=el('header','npc-head');
    const brand=el('div','npc-brand');
    const mark=toggle.querySelector('svg')?.cloneNode(true);
    if(mark)brand.append(mark);
    const brandName=el('span');
    brand.append(brandName);
    let reflection;
    const lang=btn('', 'npc-lang',()=>{
      locale=locale==='zh'?'en':'zh';translate();
      if(!repairHost.hidden)repair();
      else reflection?.translate();
    });
    const x=btn('×','npc-close',close);
    const title=el('h2');
    title.id='s11-dialog-title';
    const header=el('div','npc-bar');
    const plan=btn('','npm-plan',()=>{close();window.NPPath.open(window.NPMentor.skillFor(origin));});
    header.append(brand,plan,lang,x);
    top.append(header,title);
    const chat=el('div','npc-chat s11-reply');
    chat.setAttribute('role','log');chat.setAttribute('aria-live','polite');
    const starter=el('section','npc-starter');
    const question=el('div','npc-opening');
    const cues=el('div','npm-quick');
    const prev=el('div','npc-ref');
    const retryDetails=el('details','npc-practice');
    const retrySummary=el('summary');
    if(canRetry){
      const retry=el('div','s11-retry-host');
      retryDetails.append(retrySummary,retry);
      retryDetails.addEventListener('toggle',()=>{
        if(retryDetails.open&&!retry.childElementCount){
          window.sat11Practice(retry,origin,answers[origin]);evidence(origin,'hint','guided_practice');
        }
      });
    }
    const panel=el('div','npc-panel');
    panel.tabIndex=0;
    panel.setAttribute('role','region');
    const moves=el('div','npc-moves');
    const first=btn('','npc-hint',()=>ask(true));
    const independent=btn('','npc-fresh',()=>{
      if(live())return;
      close();
      window.NPAtlas?.practice(origin);
    });
    const reset=btn('','npc-reset',()=>{
      requesting?.abort();
      state.topic='';state.branch=null;state.depth=0;state.turns=[];input.value='';pending.textContent='';
      draw();translate();input.focus();
    });
    const repairHost=el('section','npr-body');repairHost.hidden=true;
    const repairLabel=()=>use('Fix my answer','订正原题');
    function repair(){
      if(!canRepair||live())return;
      dialog.classList.add('npr-active');repairHost.hidden=false;
      window.NPRepair.mount({id:origin,host:repairHost,state,lang:locale,typeset,log:evidence,
        back:()=>{
          dialog.classList.remove('npr-active');repairHost.hidden=true;
          repairButton.focus({preventScroll:true});
        },next:()=>independent.click()});
    }
    const repairButton=btn('','npr-open',repair);
    if(canRepair)moves.append(repairButton);
    const explain=btn('','npt-open',discuss);
    function discuss(){
      if(live()||reflection||send.disabled)return;
      reflection=window.NPMentor.rehearsal({
        origin,issue:state.error?.reason||state.issue||state.topic||tracked,compare:state.compare,
        dialog,board,title,use,post,typeset,el,btn,close,live,log:evidence,notice,
        language:()=>locale,changeLanguage(){locale='zh';translate();},
        track(controller,prior){if(prior&&prior!==requesting)return;requesting=controller;lang.disabled=!!controller;},
        back(){reflection=null;translate();explain.focus({preventScroll:true});}
      });
    }
    moves.append(first,explain);
    if(skill>=0 && window.NPAtlas?.practice)moves.append(independent);
    moves.append(reset);
    starter.append(prev,question,cues);
    if(canRetry)starter.append(retryDetails);
    const form=el('form','npc-compose');
    const entry=el('div','npc-entry');
    const input=el('textarea');input.id='s11-question';input.maxLength=480;input.rows=2;
    const send=el('button','npc-submit');send.type='submit';
    const notice=el('div','npc-notice');
    const pending=el('div','npc-pending');pending.setAttribute('role','status');
    entry.append(input,send);form.append(moves,entry,notice);
    const board=window.NPMentor.board({origin,state,dialog,summary,canRepair,repair,input,prev,
      use,typeset,log:evidence,close,el,btn,live,canRetry});
    panel.append(starter,chat,pending);
    dialog.append(top,board.node,panel,form,repairHost);
    dialog.classList.add('npm-enhanced');
    function translate(){
      dialog.lang=locale;
      brandName.textContent=use(guided?'Study coach':'AI coach',guided?'学习辅导':'AI 辅导')+'   /   '+String(origin).padStart(2,'0');
      title.textContent=isTeach?use('Teach it back','讲给同学听'):use(...titlePair);
      x.setAttribute('aria-label',use('Close coach','关闭辅导'));
      lang.textContent=use('中文','English');
      panel.setAttribute('aria-label',use('Coaching conversation','辅导对话'));
      window.MathJax?.typesetClear?.([starter.querySelector('.npc-ref'),question]);
      prev.replaceChildren();
      if(eq||isTeach){
        prev.append(el('span','npc-kicker',eq&&state.last?use('Last valid step','上一步已验证'):use('Equation','原方程')),
          el('strong','',isTeach?raw`\(2(x+3)=2x+6\)`:'\\('+(state.lastTex||ref())+'\\)'));
      }
      if(eq && state.error){
        const err=state.error;
        if(err.tex)prev.append(el('span','npc-kicker npc-miss',use('Your attempt','你的尝试')),
          el('strong','npc-miss','\\('+err.tex+'\\)'));
        question.textContent=locale===err.lang?err.feedback:
          use('Compare your move on each side, then try a corrected equation below.', '比较两边的变化，在下方写出修正后的等式。');
      }else if(isTeach)question.textContent=use('A classmate says canceling the variable forces x to be zero. How would you respond?', '同学说，未知数消掉了，所以 x 必须为零。你会怎么解释？');
      else if(locale==='en'&&canRetry)question.textContent=window.sat11Practice.reason(origin,answers[origin]);
      else question.textContent=use(...cue[origin]);
      cues.replaceChildren();
      if(!state.turns.length&&!isTeach&&!state.solved){
        const stuck=!!state.error||canRepair;
        const prompt=stuck?use('Where did I go wrong?', '我哪里算错了？'):use('How do I start?', '怎么入手？');
        const smaller=use('Can we try a smaller step?', '能再拆小一步吗？');
        cues.append(btn(prompt,'',()=>ask(false,prompt)),btn(smaller,'',()=>ask(false,smaller)));
      }
      // The last message already states the diagnosis for a typed move.
      // Keep the two expressions visible but avoid reading the same prompt twice.
      question.hidden=!!state.error&&state.turns.at(-1)?.reply===state.error.feedback;
      board.render(locale);
      plan.textContent=use('My plan ↗','学习计划 ↗');
      if(origin===3&&root.querySelector('.npo[data-state="error"]')){
        question.textContent=use('Your pans are at different heights. Which operation did you apply? What would repeat it on the other side?', '两侧高度不同。你做了哪一步？怎样在另一边重复同样的操作？');
      }
      retrySummary.textContent=use('Guided practice in English', '英文引导练习');
      repairButton.textContent=repairLabel();
      first.textContent=use('One hint','给我一点提示');
      explain.textContent=use('Explain it back','讲给我听');
      if(eq&&!state.error&&state.last&&state.turns.length){
        question.textContent=state.solved?use('Can you explain why your substitution works?','你能说说代回原式为什么可以验证答案吗？'):use('What can you undo next?', '下一步可以抵消哪个运算？');
      }
      independent.textContent=use('New problem ↗','独立变式 ↗');
      reset.textContent=use('Clear chat','清空对话');
      input.placeholder=eq?use('Try a new equation or ask a question…','写出下一行等式，或提出疑问…'):
        use('Explain what you tried, in English or 中文…','用中文或英文说说你的思路…');
      input.setAttribute('aria-label',use('Your next step or question', '下一步或疑问'));
      notice.textContent=guided?use('AI is off. Teacher prompts and equation checks are available.','AI 已关闭。仍可使用教师提示和等式验算。'):
        device?use('Teacher prompts match your work. On-device AI helps choose when needed. This is guided practice.','按错因匹配教师提示，必要时由本机 AI 选题。这里计为引导练习。'):
        use('Only your question and skill cues go to OpenAI. Omit personal details.','仅将你的问题和技能提示发送至 OpenAI。请勿填写个人信息。');
      send.textContent=use('Send ↑','发送 ↑');
      reset.hidden=!state.turns.length;
      typeset(prev);typeset(question);
    }
    function follow(node) {
      requestAnimationFrame(()=>{
        if(!dialog.open||!node?.isConnected)return;
        const y=node.getBoundingClientRect().top-panel.getBoundingClientRect().top+panel.scrollTop;
        panel.scrollTop=Math.max(0,Math.min(panel.scrollHeight-panel.clientHeight,y-14));
      });
    }
    function draw(){
      window.MathJax?.typesetClear?.([chat]);
      chat.replaceChildren();
      for(const turn of state.turns){
        const bubble=el('div','npc-bubble');
        if(turn.ask){
          const quote=el('div','npc-user tex2jax_ignore',turn.ask);
          bubble.append(quote);
        }
        const msg=el('div','npc-response');
        msg.append(el('div','npc-kicker',turn.label),el('div','npc-text',turn.reply));
        if(turn.probe){
          const group=el('div','npc-probe');
          const test=turn.probe;
          group.append(el('div','npc-mini',test.q));
          const buttons=el('div','npc-picks');
          const why=el('div','npc-why');
          why.setAttribute('role','status');
          for(const i of turn.order){
            const choice=btn(test.options[i],'',()=>{
              if(turn.done||live())return;
              if(i===0)turn.done=true;
              else turn.miss=true;
              if(i!==0)evidence(origin,'hint',turn.topic);
              refresh();board.render(locale);
              typeset(why);follow(group);
            });
            choice.dataset.choice=String(i);
            buttons.append(choice);
          }
          function refresh(){
            for(const opt of buttons.children){
              const hit=opt.dataset.choice==='0';
              opt.disabled=!!turn.done||(!hit&&!!turn.miss);
              if(hit&&turn.done)opt.dataset.result='correct';
              if(!hit&&turn.miss)opt.dataset.result='wrong';
            }
            why.dataset.pass=turn.done?'yes':'no';
            const apply=test.apply||(canRepair?use('Next, correct the original.','下一步，自己订正原题。'):use('Apply that idea to your problem.','现在把这个思路用回原题。'));
            why.textContent=turn.done?use('Yes. ','正确。')+test.why+' '+apply:
              turn.miss?(test.hint||use('Check what each number represents.','再看每个数代表什么。'))+' '+use('Try again.','再试试。'):'';
          }
          refresh();group.append(buttons,why);msg.append(group);
          if(canRepair&&turn===state.turns.at(-1))msg.append(btn(repairLabel(),'npr-invite',repair));
        }
        if(turn.details?.length && turn===state.turns.at(-1)){
          const more=el('details','npc-extra');
          more.open=!!turn.clarify;
          if(turn.details[0].label)more.classList.add('npc-step-menu');
          more.append(el('summary','',turn.clarify?use('Choose a step','选择一步'):use('Stuck on a different step?','卡在别的步骤？')));
          turn.details.forEach(v=>{
            if(!v?.probe){more.append(el('p','',v));return;}
            const alt=btn(v.label||v.reply,'npc-angle',()=>{
              state.topic=v.topic;state.depth=0;state.branch=v.branch;turn.topic=v.topic;turn.label=use('Teacher prompt','教师提示')+(v.label?' · '+v.label:'');
              turn.reply=v.reply;turn.probe=v.probe;turn.done=turn.miss=false;
              turn.clarify=false;
              evidence(origin,'hint',v.topic);draw();
            });
            more.append(alt);
          });
          msg.append(more);
        }
        if(turn===state.turns.at(-1)&&turn.probe&&!turn.move){
          const smaller=btn(use('Explain it another way','换个角度讲'), 'npm-smaller',()=>{
            if(send.disabled||live())return;
            ask(false,use('I am still stuck. Can we take a smaller step?','我还是不懂，能再拆小一步吗？'));
          });
          msg.append(smaller);
        }
        if(turn.solved&&turn===state.turns.at(-1)){
          const id=window.NPMentor.skillFor(origin);
          msg.append(btn(use('Explain this move →','讲讲这一步 →'),'npt-discuss',discuss));
          msg.append(btn(use('Try it without help →','换道题，自己来 →'),'npc-apply',()=>{
            if(live())return;
            close();
            window.NPPath.run(window.NPPath.task(id));
          }));
        }else if(turn.move){
          msg.append(btn(use('Return to my work →','回到我的解题过程 →'),'npc-apply',()=>{
            close();
            const box=document.getElementById('s11-equation');
            box?.focus();
          }));
        }
        bubble.append(msg);chat.append(bubble);
        typeset(msg);
      }
      reset.hidden=!state.turns.length;
      follow(chat.lastElementChild?.querySelector('.npc-response'));
    }
    async function ask(hint,shortcut=''){
      if(send.disabled||live())return;
      const note=hint?use('Give me a first hint.','请给我一个提示。'):shortcut||input.value.trim().replace(/＝/g,'=');
      if(!note){input.focus();return;}
      if(/[\u3400-\u9fff]/.test(note)&&locale!=='zh'){locale='zh';translate();}
      // Only strip anchored phrases. Never extract a preferred fragment from
      // multiple guesses, an explanation, or a question about someone else's work.
      const typed=note.replace(/^(?:i (?:got|wrote|found)|my answer is|我(?:写了?|得到|算出(?:来)?(?:是)?|认为|觉得)|答案是)[：:\s]*(?=[\d０-９xX𝑥𝐱𝒙ｘＸ𝑋(（+-])/iu,'');
      const line=eq&&!hint&&/^[\d０-９xX𝑥𝐱𝒙ｘＸ𝑋\s+–−\-×·⋅÷*/.()＝=＋－＊／（）．]+[,，]?\s*(?:为什么(?:不对|错了?|这样)|对(?:吗|不对)|可以吗|错在哪(?:里)?|why (?:is (?:it|this|that) )?(?:wrong|incorrect)|is (?:it|this|that) (?:right|correct))?\s*[?？]?$/iu.test(typed)&&/[=＝]/.test(typed);
      const controller=new AbortController();
      requesting=controller;send.disabled=first.disabled=explain.disabled=lang.disabled=true;
      pending.textContent=use(line?'Checking your equation…':'Choosing a question…',line?'正在验证等式…':'正在选择追问…');
      follow(pending);
      const prior=state.turns.at(-1);
      const last=state.error?.reason||tracked;
      const attempt=canRetry&&!answers[origin].is_correct?String(answers[origin].selected??'').slice(0,36):undefined;
      const topic=state.topic||({'unequal-change':'balance','one-side':'balance','distribution':'expand',
        'scale':'balance','coefficient':eq?'check':'coefficient'}[last])||tracked;
      try{
        const data=await post(origin,line?'step':isTeach?'teach':'ask',line?typed:note,controller.signal,{
          previous:state.last,language:locale,context:{language:locale,topic,branch:state.branch,retry:!!summary.errors,turn:!!state.topic&&!!prior,
            lastReason:state.error?.reason,attempt,depth:state.depth||0,probeResult:prior?.done?'pass':prior?.miss?'miss':undefined}
        });
        if(!dialog.open||!chat.isConnected||live()||controller.signal.aborted)return;
        if(line){
          const ok=['valid','solved'].includes(data.status);
          state.turns.push({ask:note,label:use(ok?'Verified move':'Check this line',ok?'这一步已验证':'检查这一行'),reply:data.feedback,move:ok,solved:data.status==='solved',topic:data.topic,probe:data.probe,order:Math.random()<.5?[0,1]:[1,0]});
          state.branch=null;state.topic=data.topic||'';state.depth=0;
          state.apply?.(data,typed,true);
        }else{
          const reply=data.clarify?use('I’m unsure which step you mean. Pick the question closest to your work.','我还没听明白你卡在哪一步。选一个最接近你想法的问题。'):data.reply||data.choices?.[0]||use(...cue[origin]);
          const ai=['cloud','device'].includes(data.source);
          state.turns.push({ask:hint?'':note,label:use(ai?'AI follow-up':'Teacher prompt',ai?'AI 追问':'教师提示'),
            reply,topic:data.topic,clarify:!!data.clarify,details:data.steps||data.clarify||data.other||data.alternatives||data.choices?.slice(1),probe:data.clarify?null:data.probe,
            order:Math.random()<.5?[0,1]:[1,0]});
          state.topic=data.clarify?'':data.topic || '';state.branch=data.branch;state.depth=data.depth||0;
          evidence(origin,hint?'hint':'coach',state.topic||'guided');
        }
        if(state.turns.length>6)state.turns.shift();
        if(!hint&&input.value.trim().replace(/＝/g,'=')===note)input.value='';
        pending.textContent='';translate();draw();
      }catch(err){
        if(!controller.signal.aborted&&chat.isConnected)
          pending.textContent=use('Unable to connect. Try again or return to the question.','连接暂不可用。请重试或回到原题。');
      }finally{
        if(chat.isConnected){
          send.disabled=first.disabled=explain.disabled=lang.disabled=false;
          if(controller.signal.aborted)pending.textContent='';
        }
      }
    }
    form.onsubmit=e=>{e.preventDefault();ask(false);};
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(false);}
    };
    dialog.showModal();translate();draw();
    if(innerWidth>650)input.focus({preventScroll:true});else x.focus({preventScroll:true});
    if (!state.turns.length)panel.scrollTop=0;
    if(rehearse)discuss();
  }

  toggle.onclick = () => openCoach();

  function sync(active) {
    window.NPAtlas?.sync(active);
    const next=root.querySelector('[data-cm-next]');
    if (next) next.disabled=active && Number(root.dataset.s11)===30;
    toggle.disabled = active;
    toggle.title = active ? 'Coaching resumes after live class' : 'Get a hint or explain a step';
    if (active) {close(); sessions.clear(); dialog.replaceChildren();}
  }

  // Only rational equivalents and the lesson's published decimal answers count.
  function matches(value,keys) {
    function read(n) {
      const m = n.match(/^(?:[kbsx]=)?([+-]?\d{1,12})(?:\/([+-]?\d{1,12}))?$/);
      return m && Number(m[2] || 1) !== 0 ? [BigInt(m[1]),BigInt(m[2]||1)] : null;
    }
    const binding = keys.find(n => /^[kbsx]=/.test(n));
    if (value.includes('=') && (!binding || value[0] !== binding[0])) return false;
    const a = read(value);
    return keys.some(n => {
      const b = read(n);
      if (a && b) return a[0]*b[1] === a[1]*b[0];
      return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(value) && Number.isFinite(Number(n)) &&
        Math.abs(Number(n)-Number(value)) < 0.0000001;
    });
  }
  function wrapMath(body,index) {
    // Worked expressions share the stage with another column.
    if (index !== 29 && body.clientWidth > 480 && (innerWidth > 1130 || innerWidth < 801)) return;
    body.querySelectorAll('.s11-math').forEach(node => {
      const text = node.textContent;
      if (text.includes(String.raw`\begin`) || !text.startsWith('\\[')) return;
      const tex = text.slice(2,-2);
      let lines;
      if (tex.includes('\\Longrightarrow')) {
        lines = tex.split('\\Longrightarrow').map(x => x.replace(/\\q?quad/g,'').trim());
        lines[1] = '\\Rightarrow\\;' + lines[1];
      } else if (tex.includes('\\text{or}')) {
        lines = tex.split('\\text{or}').map(x => x.replace(/\\q?quad/g,'').trim());
      } else if (tex.includes('\\approx')) {
        lines = tex.replace(/\\approx/, '@P\\approx').split('@');
      }
      if (lines) node.textContent = '\\[\\begin{gathered}' + lines.join('\\\\[4pt]') + '\\end{gathered}\\]';
    });
  }
  function mount(slide,body,records,navigate) {
    wrapMath(body,slide.index);
    close();
    page = slide; host = body; answers = records;
    window.NPAtlas?.records(records);
    root.dataset.s11 = String(slide.index);
    const i = slide.index;
    const target = body.querySelector('.s11-page') || body;
    if (i === 1) predict(target,false);
    body.querySelectorAll('[data-cm-grid-in]').forEach(showFraction);
    body.querySelectorAll('[data-cm-go-answer], [data-cm-jump-section]').forEach(button => {
      const to = Number(button.dataset.cmJumpSection || slide.answer_index);
      if (to) button.onclick = () => navigate(to);
    });
    if (i === 30) predict(target,true);
    if (start[i]) stepChecker(target,i);
    if (i === 29 || i === 30) practiceList(target);
    window.Sat11Edition.render(slide,body,navigate);
  }

  function onAnswer(widget,row) {
    if (!row || widget.querySelector('.s11-repair')) return;
    const slide = Number(root.querySelector('[data-cm-badge]').textContent);
    if (!review.includes(slide)) return;
    const action = btn(row.is_correct ? 'Try a harder variation' : 'Fix my answer with the coach', 's11-repair s11-personal', () => {
      if (!answers[slide]) answers[slide] = row;
      if(row.is_correct){window.NPAtlas?.practice(slide);return;}
      openCoach(slide);
    });
    widget.append(action);
    window.NPAtlas?.answered(widget,slide,row);
  }
  // Only mounted after this exact attempt is already marked guided on the server.
  // The tutor sees a question and a skill cue, never a key or the learner's record.
  function miniCoach(id, form, refocus) {
    const details=el('details','npc-mini-coach');
    const label=el('summary','',guided?'Try a smaller example · 中 / EN':'Ask the AI coach · 中 / EN');
    const body=el('div','npc-mini-body');
    const field=el('input','npc-mini-field');
    const entry=el('div','npc-mini-entry');
    const response=el('section','npc-mini-result');
    response.setAttribute('aria-live','polite');
    let pending,last='',depth=0,probeResult,lang=locale;
    const text=(en,zh)=>lang==='zh'?zh:en;
    const submit=btn('','npc-mini-ask',ask);
    field.type='text';field.maxLength=280;field.autocomplete='off';
    field.setAttribute('aria-label','Ask a question in English or Chinese');
    const back=btn('','npc-mini-back',()=>{details.open=false;refocus();});
    const notice=el('div','npc-mini-note');
    const change=btn('','npc-mini-lang',()=>{lang=lang==='zh'?'en':'zh';translate();});
    function translate(){
      field.placeholder=text('Where did you get stuck?','哪一步想不通？');
      submit.textContent=text('Ask ↑','提问 ↑');change.textContent=text('中文','EN');
      back.textContent=text('Back to my problem ↑','回到这道题 ↑');
      notice.textContent=guided?text('Reviewed teacher prompts.','使用已核对的教师提示。'):
        device?text('On this Mac. Try a smaller example first.','本机辅导。先试一个小例子。'):
        text('Your question goes to OpenAI. Omit personal information.','问题会发送至 OpenAI，请勿填写个人信息。');
    }
    function focusResult(){
      requestAnimationFrame(()=>{if(details.open&&details.isConnected)response.scrollIntoView({block:'nearest'});});
    }
    async function ask(){
      if(!details.open||live()||submit.disabled||!form.isConnected)return;
      const raw=field.value.trim();
      if(!raw){field.focus();return;}
      if(/[\u3400-\u9fff]/.test(raw)){lang='zh';translate();}
      submit.disabled=change.disabled=true;
      pending=new AbortController();
      const signal=pending.signal;
      window.MathJax?.typesetClear?.([response]);
      response.textContent=text('Finding a related example…','正在寻找相关的小例子…');
      try{
        const prev=window.NPEvidence.context(id);
        const data=await post(id,'ask',raw,signal,{context:{language:lang,topic:last||prev.lastTopic,retry:true,turn:!!last,variant:true,depth,probeResult}});
        if(signal.aborted||live()||!form.isConnected||!details.isConnected)return;
        const example=data.probe;
        last=data.topic;depth=data.depth||0;probeResult=undefined;evidence(id,'coach',last);
        const ai=['cloud','device'].includes(data.source);
        const tag=el('b','',ai?text('AI follow-up','AI 追问'):text('Teacher example','教师例题'));
        const q=el('div','',example.q),opts=el('div','npc-mini-options'),why=el('div','npc-mini-explain');
        // Show a separate, reviewed example. The original slide's numbers may
        // have no relation to this variant.
        const zh=lang==='zh';
        for(const k of Math.random()<.5?[0,1]:[1,0]){
          const opt=btn(example.options[k],'',()=>{
            opt.disabled=true;opt.dataset.pick=k===0?'yes':'no';
            if(k===0)for(const b of opts.children)b.disabled=true;
            else evidence(id,'hint',last);
            window.MathJax?.typesetClear?.([why]);
            probeResult=k===0?'pass':'miss';
            why.textContent=k===0?(zh?'答对了。':'Yes. ')+example.why:
              (example.hint||(zh?'观察每个数的含义，再试一次。':'Read each quantity carefully. Try again.'));
            typeset(why);focusResult();
          });
          opts.append(opt);
        }
        response.replaceChildren(tag);
        if(data.bridge)response.append(el('div','npc-mini-idea',data.bridge));
        response.append(q,opts,why,back);typeset(response);
        if(field.value.trim()===raw)field.value='';
      }catch(err){
        if(!signal.aborted)response.textContent=text('Try again or go back to the problem.','暂时无法连接。请重试或返回题目。');
      }finally{
        if(!signal.aborted){submit.disabled=change.disabled=false;focusResult();}
      }
    }
    field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();ask();}});
    details.addEventListener('toggle',()=>{
      if(details.open){field.focus({preventScroll:true});body.scrollIntoView({block:'nearest'});}
      else if(submit.disabled){pending?.abort();submit.disabled=change.disabled=false;response.textContent='';}
    });
    field.oninput=()=>{if(/[\u3400-\u9fff]/.test(field.value)&&lang!=='zh'){lang='zh';translate();}};
    translate();entry.append(field,submit);
    const top=el('div','npc-mini-top');top.append(notice,change);
    body.append(top,entry,response);details.append(label,body);
    return details;
  }
  window.Sat11Studio = {mount, onAnswer, matches, sync, miniCoach};
})();
