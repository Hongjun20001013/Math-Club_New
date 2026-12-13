/* Short transfer checks for the nine independent questions in SAT 1.1.
   Feedback refers to the original answer. The new question has its own key. */
(() => {
  'use strict';
  const tex = String.raw;
  const checks = {
    9: {
      reflect: tex`Why does \(n>1\) rule out identical constants?`,
      prompt: tex`What multiplies \(x\) after you distribute the outer \(2\)?`,
      diagnose: {
        '-28/15': tex`You found the coefficient of \(x\). Does it equal \(k\) or \(2k\)?`,
        '14/15': tex`Check the sign. Can a positive \(2k\) match a negative coefficient?`,
        '-56/15': tex`To undo \(2k\), should you multiply or divide by \(2\)?`,
        '18/19': tex`That value would make the constants match. Which terms contain \(k\)?`
      },
      task: tex`For \(n>2\), which \(p\) makes \(3(px-n)=-\frac{18}{7}x-3\) have no solution?`,
      key: 1,
      choices: [
        [tex`\(-\frac{18}{7}\)`, tex`This is the value of \(3p\). Divide it by the outside factor.`],
        [tex`\(-\frac{6}{7}\)`, tex`The coefficients match. Since \(-3n<-6\), the constants differ.`],
        [tex`\(\frac{6}{7}\)`, tex`Then \(3p\) is positive. The right side has a negative coefficient.`]
      ]
    },
    11: {
      reflect: tex`Can you name a second value of \(b\) that still gives no solution?`,
      prompt: tex`After expanding, which constant is compared with \(5\)?`,
      diagnose: {
        A: tex`If \(a\ne 9\), an \(x\)-term remains. How many solutions would that give?`,
        B: tex`Try \(a=9\) and \(b=\frac59\). What happens to the constants?`,
        C: tex`Try \(a=9\) and \(b=0\). Does the contradiction really require \(b=5\)?`
      },
      task: tex`Which pair \((c,d)\) makes \(4x+7=c(x+d)\) have no solution?`,
      key: 2,
      choices: [
        [tex`\((4,\frac74)\)`, tex`Both sides become \(4x+7\). Every real number works.`],
        [tex`\((7,4)\)`, tex`The slopes are \(4\) and \(7\), so the lines intersect once.`],
        [tex`\((4,0)\)`, tex`Canceling \(4x\) leaves \(7=0\), which is impossible.`]
      ]
    },
    14: {
      reflect: 'How would you change your answer if Hector asked for the time after hour 5?',
      prompt: 'Which reading marks the start of the time interval?',
      diagnose: {
        A: 'At hour 3 the bin holds more than it does at hour 5. Can it already be down to 12,840?',
        B: 'Seven hours measures the time after hour 5. When did the clock for total time start?',
        C: tex`Test hour 8. Does \(24{,}000-930(8)\) reach the target?`
      },
      task: 'A tank drains steadily from 90 L to 78 L in 3 hours. How long in total until 54 L remain?',
      key: 0,
      choices: [
        ['9 h', tex`The tank loses \(4\) L per hour. Losing \(90-54=36\) L takes \(9\) hours.`],
        ['6 h', 'Six hours counts from the 78 L reading. Include the time before that reading.'],
        ['12 h', 'The tank lost 12 L over the first 3 hours. How much does it lose per hour?']
      ]
    },
    16: {
      reflect: 'What fraction of the original price remains after each discount?',
      prompt: 'Which price is the base for the second discount?',
      diagnose: {
        A: tex`This price assumes a single \(60\%\) discount. Does the second discount apply to the full price?`,
        C: tex`This undoes the \(40\%\) discount alone. Where does the cash discount enter?`,
        D: tex`This undoes the cash discount. What happened to the price before that?`
      },
      task: tex`A coat costs \(\$66\) after \(25\%\) off and then another \(20\%\) off. What was its original price?`,
      key: 1,
      choices: [
        [tex`\(\$120\)`, tex`Adding the discounts gives \(45\%\), but the second discount starts from a lower price.`],
        [tex`\(\$110\)`, tex`Check in order. \(110(0.75)(0.80)=66\).`],
        [tex`\(\$88\)`, tex`That reverses only the \(25\%\) discount. Account for both reductions.`]
      ]
    },
    19: {
      reflect: tex`Why does substituting \(x=0\) help once you know \(r\)?`,
      prompt: tex`What constant does \(r(x-8)\) produce when \(r=3\)?`,
      diagnose: {
        '3': tex`You found \(r\). Which constant equation determines \(s\)?`,
        '31': tex`You found \(\frac{s}{13}\). Which operation recovers \(s\)?`,
        '221': tex`Check the sign in \(7-\frac{s}{13}=-24\). How far apart are \(7\) and \(-24\)?`,
        '-403': tex`The problem requires \(s>0\). What sign precedes \(\frac{s}{13}\)?`
      },
      task: tex`If \(\frac{10x+15}{5}-\frac{u}{7}=a(x-4)\) holds for all \(x\), what is \(u\)?`,
      key: 0,
      choices: [
        [tex`\(77\)`, tex`Matching coefficients gives \(a=2\). Then \(3-\frac{u}{7}=-8\), so \(u=77\).`],
        [tex`\(11\)`, tex`That is \(\frac{u}{7}\). Undo the division by \(7\).`],
        [tex`\(35\)`, tex`Substitution gives \(3-5=-2\). The constant on the right is \(-8\).`]
      ]
    },
    21: {
      reflect: tex`How does \(c>3\) guarantee that the constants are different?`,
      prompt: tex`Is the coefficient on the left \(b\) or \(\frac{b}{3}\)?`,
      diagnose: {
        '14/27': tex`You matched the coefficient. Which factor outside the parentheses still acts on \(b\)?`,
        '14/81': tex`To undo division by \(3\), should you divide again or multiply?`,
        '4/3': tex`This would match the constants if \(c=\frac43\). Which terms contain \(b\)?`
      },
      task: tex`Suppose \(h>4\). For which \(d\) does \(\frac{dx+h}{4}=\frac{5}{12}x+1\) have no solution?`,
      key: 2,
      choices: [
        [tex`\(\frac{5}{48}\)`, tex`Dividing again shrinks the coefficient. Undo the division by \(4\).`],
        [tex`\(\frac{5}{12}\)`, tex`That is the value of \(\frac{d}{4}\). What is \(d\)?`],
        [tex`\(\frac53\)`, tex`Now \(\frac{d}{4}=\frac{5}{12}\), while \(\frac{h}{4}>1\). The constants differ.`]
      ]
    },
    23: {
      reflect: tex`Which value of \(b\) would make every real number work instead?`,
      prompt: tex`What does the left constant \(-b\) become when \(b\) is negative?`,
      diagnose: {
        A: tex`The constants agree. Do \(2x\) and \(3(2x)\) also agree for every \(x\)?`,
        B: tex`The constants differ, but so do the slopes. Can two lines with different slopes avoid crossing?`,
        C: tex`Here \(-b=-(-3)=3\). What is left after you cancel \(6x\)?`
      },
      task: tex`Which pair \((p,q)\) makes \(px-q=2(4x-3)\) have no solution?`,
      key: 1,
      choices: [
        [tex`\((8,6)\)`, tex`Both sides simplify to \(8x-6\). Every value of \(x\) works.`],
        [tex`\((8,-6)\)`, tex`The left constant is \(+6\). Canceling \(8x\) leaves \(6=-6\).`],
        [tex`\((4,-3)\)`, tex`Distribute \(2\). The right coefficient is \(8\), so \(4x\) cannot cancel it.`]
      ]
    },
    25: {
      reflect: 'Which second value satisfies the equation but fails the sign condition?',
      prompt: tex`If \(d=\lvert 5-x\rvert\), which two points are \(d\) units from \(5\)?`,
      diagnose: {
        '6': tex`Six is the distance from \(5\). Which point is six units to its right?`,
        '-1': tex`That point solves the equation. Which point on the other side of \(5\) is positive?`,
        '1': tex`How far is \(1\) from \(5\)? Compare that distance with the required distance.`
      },
      task: tex`If \(2\lvert4-x\rvert=30-3\lvert4-x\rvert\), what is the negative solution?`,
      key: 0,
      choices: [
        [tex`\(-2\)`, tex`The distance is \(6\). Moving left from \(4\) gives \(4-6=-2\).`],
        [tex`\(6\)`, tex`That is the distance. Start at \(4\) and move left.`],
        [tex`\(10\)`, tex`This point is six units from \(4\), but the question asks for a negative point.`]
      ]
    },
    27: {
      reflect: 'How could you check your expression by choosing a specific starting amount?',
      prompt: 'Which fraction remains, and how many people share it?',
      diagnose: {
        A: tex`This uses \(x-4\) as the total. Where is Joey’s contribution?`,
        C: tex`You split the portion eaten. What percentage was left to take home?`,
        D: 'This gives all the leftovers. How many people divide that amount?'
      },
      task: tex`Two bowls hold \(x\) and \(x-6\) cups. Guests eat \(75\%\) of the total. Two people split the rest equally. How many cups does each get?`,
      key: 2,
      choices: [
        [tex`\(0.5x-1.5\)`, 'That is the entire amount left. Divide it between the two people.'],
        [tex`\(0.75x-2.25\)`, 'This splits the amount eaten. Which fraction remains?'],
        [tex`\(0.25x-0.75\)`, tex`Each person gets \(\frac{0.25(2x-6)}{2}\) cups.`]
      ]
    }
  };

  function make(tag, name, text) {
    const el = document.createElement(tag);
    el.className = name;
    el.textContent = text;
    return el;
  }

  function renderMath(node) {
    const math = window.MathJax;
    if (!math || !math.typesetPromise) return;
    Promise.resolve(math.startup?.promise).then(() => {
      if (node.isConnected) return math.typesetPromise([node]);
    }).catch(() => { /* Keep the original text if MathJax has not loaded. */ });
  }

  function opening(check, answer) {
    if (answer?.is_correct === true) return check.reflect;
    const selected = String(answer?.selected ?? '').trim().toUpperCase()
      .replace(/[−–]/g, '-').replace(/\s/g, '').replace(/^[A-Z]=/, '')
      .replace(/^(-?)\\FRAC\{(-?\d+)\}\{(\d+)\}$/, '$1$2/$3');
    return Object.prototype.hasOwnProperty.call(check.diagnose, selected)
      ? check.diagnose[selected] : check.prompt;
  }

  window.sat11Practice = function (host, index, answer) {
    index = Number(index);
    const check = checks[index];
    if (!host || !check) return;
    const panel = make('section', 's11-retry', '');
    panel.setAttribute('aria-label', 'Apply the idea to a new problem');
    const options = make('div', 's11-options', '');
    options.setAttribute('role', 'group');
    options.setAttribute('aria-label', 'Choose one answer');
    const verdict = make('div', 's11-verdict', '');
    verdict.setAttribute('role', 'status');
    let complete = false;
    check.choices.forEach(([choice, why], i) => {
      const button = make('button', '', choice);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        if (complete) return;
        complete = i === check.key;
        for (const option of options.children) {
          option.setAttribute('aria-pressed', String(option === button));
          delete option.dataset.result;
          if (complete) option.disabled = true;
        }
        button.dataset.result = verdict.dataset.result = complete ? 'correct' : 'wrong';
        window.MathJax?.typesetClear?.([verdict]);
        verdict.textContent = (complete ? 'Correct. ' : 'Try again. ') + why;
        renderMath(verdict);
        if (complete) panel.dispatchEvent(new CustomEvent('sat11-retained', {bubbles: true, detail: {index}}));
      });
      options.append(button);
    });
    panel.append(make('div', 's11-reason', opening(check, answer)),
                 make('div', 's11-variant', check.task), options, verdict);
    host.replaceChildren(panel);
    renderMath(panel);
  };
  window.sat11Practice.reason=(index,answer)=>checks[index] ? opening(checks[index],answer) : null;
})();
