/* Original SAT 1.1 follow-ups. Indices refer to the 30-slide web lesson.
   Each triplet changes the task, then tests transfer with a different setup.
   Choice keys refer to the original order. Numeric keys are exact rationals.
   This bank is for ungraded practice and never changes the lesson answer key. */
(() => {
  'use strict';
  const t = String.raw;
  window.NPBank = {
    9: [
      {
        q: t`For \(n>2\), which value of \(k\) makes \(-3(kx+n)=\frac{9}{2}x-6\) have no solution?`,
        answer: '-3/2',
        hint: t`Distribute the negative factor. Which two coefficients must match?`,
        why: t`We need \(-3k=\frac{9}{2}\), so \(k=-\frac{3}{2}\). Since \(n>2\), the left constant \(-3n\) is less than \(-6\).`,
        errors: {
          '3/2': t`Check the sign of \(-3k\). The coefficient on the right is positive.`,
          '9/2': t`The coefficient on the left is the product \(-3k\). Which factor do you still need to undo?`,
          '-27/2': t`To isolate \(k\), should you multiply by the outside factor or divide by it?`,
          '2': t`That would make the constants equal if it were \(n\). Which term contains \(k\)?`
        }
      },
      {
        q: t`Which condition on \(n\) guarantees that \(2(4x-n)=8x-12\) has no solution for every allowed \(n\)?`,
        choices: [t`\(n\ge 6\)`, t`\(n\le 6\)`, t`\(n>6\)`, t`\(n>5\)`],
        answer: 2,
        hint: t`Find the one value of \(n\) that would make the two sides identical. Which condition excludes it?`,
        why: t`Canceling \(8x\) leaves \(-2n=-12\). Only \(n=6\) works, and only the condition \(n>6\) among the choices excludes it.`,
        errors: {
          0: t`The endpoint is included. What happens when you try \(n=6\)?`,
          1: t`Smaller values work for this purpose. Check whether equality at the endpoint causes a problem.`,
          3: t`Try the first integer above \(5\). Do the constants still differ?`
        }
      },
      {
        q: t`A puzzle allows any \(n>3\). Which value of \(r\) lets you choose an allowed \(n\) so that \(-2(5x+n)=-10x+r\) holds for every \(x\)?`,
        choices: [t`\(-7\)`, t`\(-6\)`, t`\(-5\)`, t`\(8\)`],
        answer: 0,
        hint: t`The variable terms already match. What happens to the inequality when you multiply by a negative number?`,
        why: t`We need \(r=-2n\). Since \(n>3\), we have \(r<-6\). Taking \(n=\frac{7}{2}\) gives \(r=-7\).`,
        errors: {
          1: t`This would require \(n=3\). Does the puzzle allow its endpoint?`,
          2: t`This gives \(n=\frac{5}{2}\). Compare it with the lower bound.`,
          3: t`Can the product of a negative number and a positive \(n\) be positive?`
        }
      }
    ],
    11: [
      {
        q: t`Ava claims that \(6x+12=a(x+b)\) can have no solution only if \(b=0\). Which pair \((a,b)\) disproves her claim?`,
        choices: [t`\((6,0)\)`, t`\((6,2)\)`, t`\((3,1)\)`, t`\((6,1)\)`],
        answer: 3,
        hint: t`A counterexample must give no solution while violating Ava’s condition. Test both requirements.`,
        why: t`With \((6,1)\), canceling \(6x\) leaves \(12=6\). There is no solution even though \(b\ne0\).`,
        errors: {
          0: t`This gives no solution, but \(b=0\) agrees with Ava. What must a counterexample break?`,
          1: t`Expand \(6(x+2)\). Are there any inputs that fail?`,
          2: t`This breaks Ava’s condition, but the slopes differ. How many times do the lines meet?`
        }
      },
      {
        q: t`The equation \(m(x-4)=5x+c\) has no solution. Which statement must be true?`,
        choices: [
          t`\(m=5,\ c>0\)`, t`\(m=5,\ c\ne-20\)`,
          t`\(m=5,\ c=-20\)`, t`\(m\ne5,\ c\ne-20\)`
        ],
        answer: 1,
        hint: t`What is the constant term on the left after you expand? Does its sign force the sign of \(c\)?`,
        why: t`Matching coefficients requires \(m=5\). The remaining statement \(-20=c\) must be false, so \(c\ne-20\).`,
        errors: {
          0: t`Try \(m=5\) and \(c=-1\). Can the constants differ even when both are negative?`,
          2: t`The constants would agree as well as the coefficients. What would be left to contradict?`,
          3: t`With unequal coefficients you can isolate \(x\). Would that produce no solution?`
        }
      },
      {
        q: t`Two distinct points on \(y=4x-12\) also lie on \(y=a(x+b)\). What must \(a+b\) equal?`,
        answer: '1',
        hint: t`Can two distinct straight lines have two points in common? Compare the slope and the value at \(x=0\).`,
        why: t`The lines coincide. Thus \(a=4\) and \(ab=-12\), giving \(b=-3\) and \(a+b=1\). Indeed, \(4(x-3)=4x-12\).`,
        errors: {
          '-8': t`The intercept is \(-12\). Is that \(b\) or \(ab\)?`,
          '7': t`A positive slope times a positive \(b\) would make the intercept positive. Check the sign.`,
          '-3': t`You found \(b\). Which combination of the two constants did the question ask for?`,
          '4': t`That gives the slope. Use the intercept to find the other term of the sum.`
        }
      }
    ],
    14: [
      {
        q: t`A battery drops from \(94\%\) to \(76\%\) in 3 hours, losing the same number of percentage points each hour. How many more hours until it reaches \(40\%\)?`,
        answer: '6',
        hint: 'Count percentage points lost per hour. Which battery reading starts the new interval?',
        why: t`The loss is \((94-76)/3=6\) percentage points per hour. From \(76\%\), the next \(36\) points take \(36/6=6\) more hours.`,
        errors: {
          '9': 'That counts from the initial reading. The first three hours have already passed.',
          '2': 'An 18-point drop took three hours. Convert those three-hour intervals to hours.',
          '36': 'You found the change in percentage points. How many points are lost each hour?'
        }
      },
      {
        q: t`A drone climbs at a constant rate. It is 24 m high at 3 seconds and 44 m high at 7 seconds. Which formula gives its height \(h\) in meters at \(t\) seconds?`,
        choices: [t`\(h=5t+24\)`, t`\(h=5t+9\)`, t`\(h=5t-9\)`, t`\(h=20t+9\)`],
        answer: 1,
        hint: 'Use the time between readings for the rate. What was the height three seconds before the first reading?',
        why: t`The rate is \((44-24)/(7-3)=5\) m/s. The starting height is \(24-3(5)=9\) m. Check \(5(7)+9=44\).`,
        errors: {
          0: 'The drone reached 24 m at the first reading. Was that reading at time zero?',
          2: t`Try \(t=3\). Does subtracting \(9\) give the recorded height?`,
          3: 'The drone climbed 20 m over several seconds. How many meters did it climb per second?'
        }
      },
      {
        q: 'A printer runs at a constant rate. At 2:10 p.m., 180 pages remain. At 2:16 p.m., 108 remain. How many minutes after 2:00 p.m. will the job finish?',
        answer: '25',
        hint: 'Find the pages printed per minute. Which time should you add the final stretch to?',
        why: t`The printer finishes \((180-108)/6=12\) pages per minute. The last \(108\) pages take \(9\) minutes. It finishes \(16+9=25\) minutes after 2:00.`,
        errors: {
          '9': 'That is the time after the second reading. The requested clock starts at 2:00.',
          '15': 'That measures time after the first reading. How far was that reading from 2:00?',
          '12': 'That is a rate in pages per minute. The answer should measure time.',
          '31': 'The 180-page interval begins at 2:10. Starting it at 2:16 counts six minutes twice.'
        }
      }
    ],
    16: [
      {
        q: t`A skateboard costs \(\$108\) after a \(20\%\) discount and then \(10\%\) off the reduced price. What was the original price in dollars?`,
        answer: '150',
        hint: 'For each discount, write the fraction the customer pays. How do the two fractions combine?',
        why: t`If \(P\) is the original price, \(0.90(0.80P)=108\). Thus \(P=108/0.72=150\) dollars. The first sale price was \(\$120\).`,
        errors: {
          '120': 'You reversed the last discount. Which discount had already happened by that point?',
          '135': 'That would undo only the 20% discount. The price also fell by 10% of the reduced amount.',
          '1944/25': 'That applies the discounts to the sale price again. Should the original price be higher or lower?'
        }
      },
      {
        q: t`A game goes on sale for \(30\%\) off. A coupon then brings the price down to \(56\%\) of the original. What percentage of the sale price did the coupon remove?`,
        choices: [t`\(14\%\)`, t`\(44\%\)`, t`\(80\%\)`, t`\(20\%\)`],
        answer: 3,
        hint: t`Start with \(\$100\). Compare the coupon savings with the price just before the coupon.`,
        why: t`From \(\$100\), the sale price is \(\$70\). The coupon saves \(\$14\), so its discount is \(14/70=20\%\).`,
        errors: {
          0: 'That uses the original price as the base. Which amount was on the sale tag?',
          1: 'That is the total savings from both reductions. Isolate the coupon.',
          2: 'That is the percentage still paid after the coupon. The question asks how much it removed.'
        }
      },
      {
        q: t`One shop takes \(25\%\) off a bike, then \(20\%\) off the new price. Another takes \(\$72\) off the same list price. At what list price, in dollars, do the deals tie?`,
        answer: '180',
        hint: 'Find the fraction of the list price saved at the first shop. Match that saving to the fixed discount.',
        why: t`The first shop charges \(0.75(0.80P)=0.60P\). Its savings are \(0.40P=72\), giving \(P=180\). Both shops charge \(\$108\).`,
        errors: {
          '160': 'This adds 25% and 20%. Is the second discount taken from the original amount?',
          '120': 'This sets the amount paid at the first shop equal to the amount saved at the second.',
          '108': 'That is the price after the discount. Recover the common list price.'
        }
      }
    ],
    19: [
      {
        q: t`If \(\frac{15x-20}{5}+\frac{s}{2}=r(x+2)\) holds for every real \(x\), what is \(s\)?`,
        answer: '20',
        hint: t`Find \(r\) from the coefficient of \(x\). Then test \(x=0\) to isolate the constants.`,
        why: t`Matching coefficients gives \(r=3\). At \(x=0\), we get \(-4+\frac{s}{2}=6\), so \(s=20\). Both sides reduce to \(3x+6\).`,
        errors: {
          '3': t`You found \(r\). Now compare the constants.`,
          '10': t`That is the value of \(\frac{s}{2}\). What undoes the division?`,
          '4': t`The constant in the first fraction is negative. Check the sign when you isolate \(\frac{s}{2}\).`,
          '52': t`The denominator \(5\) divides the constant as well as the variable term.`
        }
      },
      {
        q: t`Which pair \((u,v)\) makes \(5(2x-1)+v=u(x+1)\) true for all \(x\)?`,
        choices: [t`\((10,15)\)`, t`\((10,5)\)`, t`\((5,10)\)`, t`\((10,11)\)`],
        answer: 0,
        hint: t`Test the coefficients first. For any pair still in play, what do the two sides give when \(x=0\)?`,
        why: t`The left side is \(10x-5+v\). We need \(u=10\) and \(-5+v=10\), so \(v=15\). Both sides become \(10x+10\).`,
        errors: {
          1: t`With \(v=5\), the constant on the left becomes zero. Check the constant on the right.`,
          2: t`This pair works at \(x=0\). Try \(x=1\) to check the coefficients.`,
          3: t`The outside factor \(5\) also multiplies \(-1\). What is the resulting constant?`
        }
      },
      {
        q: t`Two robots have positions \(5t+2\) and \(a(t-3)+b\) meters at time \(t\) seconds. They stay side by side for every \(t\ge0\). What is \(b\)?`,
        answer: '17',
        hint: t`At which time does the entire term \(a(t-3)\) vanish?`,
        why: t`At \(t=3\) the second position is \(b\), so \(b=5(3)+2=17\). With \(a=5\), the expression \(5(t-3)+17\) equals \(5t+2\) at all times.`,
        errors: {
          '2': t`That is the position at time zero. Is \(a(t-3)\) zero then?`,
          '5': 'That is the speed. The question asks for a position.',
          '15': 'That is how far the first robot travels in three seconds. Include its starting position.',
          '-13': t`At \(t=0\) the second robot is at \(-3a+b\). Which operation would isolate \(b\)?`
        }
      }
    ],
    21: [
      {
        q: t`If \(\frac{bx-2}{6}=\frac{5x+1}{9}\) has no solution, what is \(b\)?`,
        answer: '10/3',
        hint: 'Multiply both sides by a common denominator. Which terms must cancel?',
        why: t`Multiplying by \(18\) gives \(3bx-6=10x+2\). We need \(3b=10\), so \(b=\frac{10}{3}\). The remaining statement \(-6=2\) is false.`,
        errors: {
          '5/9': t`This equals \(\frac{b}{6}\). What must you do to find \(b\)?`,
          '15/2': t`Check the denominators. Which side gets multiplied by \(3\) when you clear them?`,
          '10': t`Clearing the denominators gives a coefficient of \(3b\) on the left. Have you isolated \(b\)?`
        }
      },
      {
        q: t`For \(\frac{6x+c}{8}=\frac34x-\frac58\) to have no solution, exactly one value of \(c\) must be excluded. Which value?`,
        answer: '-5',
        hint: t`The coefficients already match. Find the value of \(c\) that would also make the constants match.`,
        why: t`Multiplying by \(8\) gives \(6x+c=6x-5\). Only \(c=-5\) makes this an identity. Every other value produces a contradiction.`,
        errors: {
          '5': 'Read the sign before the last fraction on the right.',
          '-5/8': t`That is the value of \(\frac{c}{8}\) in the identity. Find \(c\) itself.`,
          '0': t`Setting \(c=0\) leaves different constants. Which value would make them equal?`
        }
      },
      {
        q: t`Which pair \((p,q)\) makes \(\frac{px-2}{3}=\frac{4x+q}{6}\) impossible for every real \(x\)?`,
        choices: [t`\((8,-4)\)`, t`\((2,-4)\)`, t`\((2,4)\)`, t`\((8,4)\)`],
        answer: 2,
        hint: t`Write the two fractions with denominator \(6\). Which numerator changes?`,
        why: t`Clearing denominators gives \(2px-4=4x+q\). We need \(p=2\) and \(q\ne-4\). The pair \((2,4)\) leaves \(-4=4\).`,
        errors: {
          0: t`Try \(x=0\). Can the equation be impossible if both sides agree there?`,
          1: t`Check both terms after doubling the left numerator. Are the two numerators identical?`,
          3: t`Compare \(8/3\) with \(4/6\). Unequal slopes produce a crossing.`
        }
      }
    ],
    23: [
      {
        q: t`Which pair \((a,b)\) makes \(ax-b=-2(3x-4)\) have no solution?`,
        choices: [t`\((-6,-8)\)`, t`\((-6,8)\)`, t`\((6,8)\)`, t`\((6,-8)\)`],
        answer: 1,
        hint: t`Expand the negative product first. Compare the right constant with \(-b\).`,
        why: t`The right side is \(-6x+8\). With \((a,b)=(-6,8)\), the left side is \(-6x-8\). Canceling the variable terms leaves \(-8=8\).`,
        errors: {
          0: t`Subtracting \(-8\) adds \(8\). Check whether that makes the two sides identical.`,
          2: t`The constants differ, but the coefficients have opposite signs. Can the variable terms cancel?`,
          3: t`Try \(x=0\). What does \(-(-8)\) equal?`
        }
      },
      {
        q: t`The equation \(5x-b=2(3x+4)\) has the solution \(x=-6\). What is \(b\)?`,
        answer: '-2',
        hint: t`Substitute \(-6\) for \(x\) on both sides. Check whether the quantity you isolate is \(b\) or \(-b\).`,
        why: t`Substitution gives \(-30-b=-28\), so \(-b=2\) and \(b=-2\). Indeed, \(-30-(-2)=-28\).`,
        errors: {
          '2': t`That is the value of \(-b\). How do you recover \(b\)?`,
          '6': t`Did you include the constant term in \(2(3x+4)\)?`,
          '-14': t`Check the input sign. The given solution lies to the left of zero.`
        }
      },
      {
        q: t`The equation \(px-q=5-x\) holds for all real \(x\). Change the minus before \(q\) to a plus. What remains after canceling the variable terms?`,
        choices: [t`\(5=5\)`, t`\(0=5\)`, t`\(0=0\)`, t`\(-5=5\)`],
        answer: 3,
        hint: t`Use the original equation at \(x=0\) to find \(q\). Keep that value when the operation changes.`,
        why: t`Originally \(p=-1\) and \(-q=5\), so \(q=-5\). The new equation is \(-x-5=5-x\), leaving \(-5=5\). It has no solution.`,
        errors: {
          0: t`That is the original constant comparison. What changes when you replace \(-q\) with \(+q\)?`,
          1: t`Canceling the \(x\)-terms leaves the constant \(q\) on the left. Does \(q\) equal zero?`,
          2: 'The variable terms cancel. Check the constants separately before canceling anything else.'
        }
      }
    ],
    25: [
      {
        q: t`What is the positive solution of \(4\lvert x+2\rvert=35-3\lvert x+2\rvert\)?`,
        answer: '3',
        hint: t`Name the repeated distance. At which value of \(x\) is that distance zero?`,
        why: t`Let \(d=\lvert x+2\rvert\). Then \(7d=35\), so \(d=5\). The points \(-2\pm5\) are \(-7\) and \(3\). Only \(3\) is positive.`,
        errors: {
          '5': 'You found the distance. From which number on the line should you measure it?',
          '-7': 'That solves the equation. Which point on the opposite side of the center is positive?',
          '7': t`Does \(x+2\) vanish at \(2\) or at \(-2\)? Check your center.`,
          '-3': t`Check the sign requirement first, then test the distance from \(-2\).`
        }
      },
      {
        q: t`Which value of \(d\) makes \(\lvert x-7\rvert=d\) have two distinct positive solutions?`,
        choices: [t`\(5\)`, t`\(0\)`, t`\(7\)`, t`\(-3\)`],
        answer: 0,
        hint: 'Imagine two points equally far from the center. How far left can one move before reaching zero?',
        why: t`The distance must satisfy \(0<d<7\). With \(d=5\), the solutions are \(7-5=2\) and \(7+5=12\), both positive.`,
        errors: {
          1: 'At distance zero the two points coincide. How many distinct solutions are there?',
          2: 'This puts the left point at zero. Does zero count as positive?',
          3: 'Can an absolute value equal a negative distance?'
        }
      },
      {
        q: t`On a straight track a sensor triggers exactly 7 m from a beacon. It triggers at coordinates \(-9\) m and \(5\) m. What is the beacon’s coordinate in meters?`,
        answer: '-2',
        hint: 'The beacon is the same distance from both positions. Where is the midpoint?',
        why: t`The midpoint is \((-9+5)/2=-2\) m. Both \(\lvert-9-(-2)\rvert\) and \(\lvert5-(-2)\rvert\) equal \(7\).`,
        errors: {
          '7': 'That is the trigger distance. The beacon can have a negative coordinate even though the distance is positive.',
          '2': 'The left endpoint is farther from zero than the right. Which side of zero contains the midpoint?',
          '-4': 'You added the coordinates. What is the next step in finding their average?',
          '14': 'That is the full distance between the two trigger positions. Locate the point halfway along it.'
        }
      }
    ],
    27: [
      {
        q: t`Sam has \(x\) cards. Jules has 10 more. They sell \(25\%\) of all their cards and split the rest equally among 3 friends. All counts are whole. How many cards does each friend get?`,
        choices: [t`\(1.5x+7.5\)`, t`\(0.25x+2.5\)`, t`\(0.5x+2.5\)`, t`\(0.5x+5\)`],
        answer: 2,
        hint: 'Combine the two collections. What fraction stays, and how many people share it?',
        why: t`They keep \(0.75(2x+10)\) cards. Each friend gets \(\frac{0.75(2x+10)}{3}=0.5x+2.5\). For \(x=7\), that is \(6\) cards each.`,
        errors: {
          0: 'That is the number left after the sale. How many friends divide those cards?',
          1: 'This counts only Jules’s cards. Where is Sam’s contribution?',
          3: 'Only Jules has ten extra cards. Did you add ten to both collections?'
        }
      },
      {
        q: t`Two baskets hold \(x\) and \(x-8\) peaches. A baker uses \(40\%\) of the total. Three neighbors each get 6 peaches, using up the rest. What is \(x\)?`,
        answer: '19',
        hint: 'Work backward from what the neighbors received. What fraction of the total was that?',
        why: t`The neighbors get \(18\) peaches, so \(0.60(2x-8)=18\). The total was \(30\), giving \(x=19\). Check \(19+11=30\).`,
        errors: {
          '30': 'You recovered the combined count. Which basket holds eight more than the other?',
          '11': t`That is the smaller basket. The question asks for \(x\), the larger count.`,
          '13': 'This treats the neighbors’ share as the entire harvest. Account for the baker’s peaches too.',
          '15': 'That is the average basket size. The baskets differ by eight peaches.'
        }
      },
      {
        q: t`Two jugs hold \(x\) and \(x+6\) liters. Guests drink \(40\%\) of the total. Four teams split the rest equally. By how much must \(x\) increase to give each team 3 more liters?`,
        answer: '10',
        hint: t`When \(x\) increases by one liter, how much does the combined amount increase? Follow just that change.`,
        why: t`If \(x\) rises by \(d\), the jugs gain \(2d\) liters. Each team gains \(0.60(2d)/4=0.30d\) liters. Solving \(0.30d=3\) gives \(d=10\).`,
        errors: {
          '20': t`That is the increase for both jugs together. How many jugs change when \(x\) changes?`,
          '15': 'Check the fraction left for the teams. The guests drink 40%.',
          '6': 'That would work if the teams kept every extra liter. The guests also drink some of the increase.',
          '12': 'That is the combined gain for the four teams. What increase is needed before guests drink their share?'
        }
      }
    ]
  };
})();
