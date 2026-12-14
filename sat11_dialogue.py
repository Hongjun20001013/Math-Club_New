"""Reviewed, ungraded tutoring moves for a single SAT 1.1 conversation.

An attempt can suggest a *question*, never a grade or a claim about intention.
Only short, authored constants leave this module. No transcripts are retained.
"""
from dataclasses import dataclass
from fractions import Fraction
import re


def _local(pair, language):
    return pair.split('|')[-1 if language == 2 else 0]


# (question, key, distractor, a cue BEFORE success, explanation AFTER success).
# Separate numbers from the source question let a child test the underlying move.
# Also used when the previous check was missed and a new representation is needed.
_CHECKS = {
    'balance': (
        r'Two pans each hold 8 g. The left gains 2 g. How much should the right hold now?|天平两边各有 8 克。左边再加 2 克，右盘现在要有几克？',
        '10 g|10 克','6 g|6 克',
        'Start with the original 8 g in each pan. Which pan is heavier now?|先想象每边原有的 8 克。现在是哪一边更重？',
        'Both pans need the same change to stay level.|天平要保持平衡，两边要增加一样的重量。'),
    'undo': (
        r'Which number fills \(-6+\square=0\)?|在 \(-6+\square=0\) 中填多少？',
        r'\(6\)',r'\(-6\)',
        'Start at negative six on a number line. Which way is zero?|从数轴上的负六出发，零在哪边？',
        'A number and its opposite add to zero.|一个数加上它的相反数正好等于零。'),
    'check': (
        r'Does \(u=4\) satisfy \(2u+1=8\)?|把 \(u=4\) 代入 \(2u+1=8\)，两边相等吗？',
        'No|不相等','Yes|相等',
        'Multiply before you add. Did you include the last term?|先乘再加。最后一项也算了吗？',
        r'The left gives \(2(4)+1=9\), but the right is 8.|左边得到 \(2(4)+1=9\)，右边是 8。'),
    'copies': (
        '18 marbles are shared equally among three bags. What gives the number in one bag?|18 颗球平均分进三个袋子。怎样算出一袋的数量？',
        r'\(18\div3\)', r'\(18-3\)',
        'Imagine sharing all the marbles equally. Could you check by filling all three bags again?|想象把所有球平均分进袋子，怎样用三袋的总量检验？',
        r'Three copies of 6 make 18. The 3 counts bags.|每袋 6 颗，三袋共 18 颗。这里的 3 表示袋数。'),
    'group': (
        r'Which expression halves the entire sum \(8+4\)?|把 \(8+4\) 的和减半，怎么写？',
        r'\((8+4)/2\)', r'\(8+4/2\)',
        'Draw a fraction bar under everything being shared.|把要平分的部分都写在同一条分数线上方。',
        r'Both 8 and 4 belong in the numerator.|8 和 4 都在分子里。'),
    'expand': (
        r'In \(4(y-2)\), four copies of which constant appear?|展开 \(4(y-2)\)，哪一个常数会出现四次？',
        r'\(-2\)', r'\(2\)',
        'Circle one term together with its sign inside the parentheses.|把括号中的常数和它前面的符号一起圈起来。',
        r'Four copies of \(-2\) contribute \(-8\).|四个 \(-2\) 合起来得到 \(-8\)。'),
    'terms': (
        r'A line contains \(8y-3y\). How many copies remain?|算 \(8y-3y\) 后还剩几份 \(y\)？',
        '5','11',
        'Start with eight identical blocks and read the sign before the second group.|先摆八块积木，再看第二组前的符号。',
        r'Taking three copies from eight leaves five copies of \(y\).|八份去掉三份，剩下五份 \(y\)。'),
    'cancel': (
        r'After equal terms cancel you see \(3=8\). Could any input fix that?|两边抵消后得到 \(3=8\)。改变输入能使它成立吗？',
        'No|不能', 'Only zero|只有零可以',
        'Is there still a place in this statement to insert a number?|这一行还留有代入某个数的位置吗？',
        r'The numbers stay different no matter which input you test.|无论代入什么数，这两个常数都不相同。'),
    'slope': (
        'A red line starts 2 units above a blue line. Each rises by 3 per step. What is the gap after one step?|红线比蓝线高 2 格。两条线每向右一步都上升 3 格。走一步后相差几格？',
        '2','5',
        'Mark both new heights.|把两条线的新高度都标出来。',
        'Their changes cancel in the difference. The gap stays fixed.|计算高度差时，相同的改变量会抵消，间距不变。'),
    'coefficient': (
        r'Which term can cancel \(5x\) for every \(x\) when subtracted?|从 \(5x\) 中减去哪一项，才能对所有 \(x\) 都得到零？',
        r'\(5x\)', r'\(5\)',
        'Try your choice at two different inputs, first 1, then 2.|用你的选择分别试一下输入 1 和 2。',
        r'Only the same multiple of \(x\) cancels at every input.|只有相同倍数的 \(x\) 才能对任何输入都抵消。'),
    'inequality': (
        r'Which point is farther left after reflecting 2 and 5 across zero?|把 2 和 5 关于零对称，哪个新点更靠左？',
        r'\(-5\)',r'\(-2\)',
        'Keep the original distance to zero when you reflect a point.|对称以后，每个点离零的距离都保持不变。',
        'The point farther to the right ends up farther to the left.|原先更靠右的点对称以后更靠左。'),
    'fraction': (
        r'A ribbon is cut into four equal pieces. One piece is 6 cm. How long was the ribbon?|一条丝带等分成四段，一段长 6 厘米。原来有多长？',
        '24 cm|24 厘米','1.5 cm|1.5 厘米',
        'Is 6 cm the whole ribbon or a single piece?|6 厘米是整条丝带的长度，还是其中一段？',
        'Four copies of one piece reconstruct the whole.|把四段接起来就得到整条丝带。'),
    'identity': (
        r'Do \(2x+1\) and \(5x+1\) still agree at \(x=1\)?|\(2x+1\) 和 \(5x+1\) 在 \(x=1\) 时仍相等吗？',
        'No|不相等','Yes|相等',
        'Both expressions give 1 at zero. Compare what each one adds in a single step.|在零处两边都等于 1。向前一步，分别增加了多少？',
        'At one they give 3 and 6. One matching input cannot prove an identity.|代入 1 得 3 和 6。只在一个输入处相等不能证明恒等。'),
    'counter': (
        'A friend claims every even number ends in 0. Which number disproves it?|同学说所有偶数的个位都是零。哪个数能推翻这句话？',
        '12','15',
        'Your example must satisfy the condition before you test the claim.|先看你选的数是否符合前提，再看结论是否成立。',
        '12 is even and ends in 2. The odd number 15 cannot test a claim about even numbers.|12 是偶数，个位却是 2。15 是奇数，不能拿来检验关于偶数的说法。'),
    'negative': (
        r'Which number added to \(-4\) makes zero?|什么数加上 \(-4\) 等于零？',
        r'\(4\)',r'\(-4\)',
        'Look for the point the same distance from zero on the other side.|找一找零的另一边有没有距离相同的点。',
        r'The opposite of \(-4\) is \(4\).|负四的相反数是正四。'),
    'time': (
        'School begins at 8. A break starts at 10. Lunch starts at 12. How long from the start of school to lunch?|8 点上课，10 点开始休息，12 点开始吃饭。从上课开始到吃饭经过了多久？',
        '4 hours|4 小时','2 hours|2 小时',
        'Place all three times on a line. Which one starts the requested interval?|在一条线上标出三个时刻，题目问的那一段从哪儿开始？',
        'Only counting from the break would drop the first two hours.|如果从课间开始算，就会漏掉最早的两小时。'),
    'rate': (
        'A tank drops from 18 L to 12 L in 3 minutes. How much leaves in one minute at a steady rate?|水箱在 3 分钟内从 18 升均匀降到 12 升。每分钟流出多少升？',
        '2 L|2 升','4 L|4 升',
        'Shade only the water that left the tank. How much did the level change?|只标出流走的部分。水量一共减少多少？',
        r'The lost amount is \(18-12=6\) L over 3 minutes.|3 分钟里流走 \(18-12=6\) 升。'),
    'start': (
        r'A tank starts with 20 L. Which model has 18 L at minute 1?|水箱起初有 20 升。哪个模型在第 1 分钟剩 18 升？',
        r'\(20-2t\)',r'\(20+2t\)',
        'Compare the level at zero with the level one minute later.|把刚开始的水量和一分钟后的水量比较一下。',
        'The amount is decreasing by 2 L each minute.|每分钟减少 2 升。'),
    'base': (
        'A pair of shoes now costs $50 after a price cut. A second coupon takes off 10%. How much does the coupon save?|鞋子第一次降价后现价 50 元。再用一张减 10% 的券，这张券省下多少？',
        '$5|5 元','$10|10 元',
        'Which price does the cashier see just before applying the coupon?|用券前收银员看到的标价是多少？',
        'One tenth of the updated price is $5.|现价的十分之一是 5 元。'),
    'reverse': (
        'A half-price ticket costs $12. What did a full-price ticket cost?|半价票是 12 元。全价票是多少？',
        '$24|24 元','$18|18 元',
        'Test each price by applying the discount forward.|把每个候选原价按题意打折，试试看。',
        'Half of 24 is 12. Adding half of 12 would use a different base.|24 的一半是 12。加回 12 的一半就换了基数。'),
    'table': (
        'A bike costs $300 to buy or $15 per day to rent. Which amount is a single purchase?|自行车售价 300 元，日租 15 元。哪一项是一次性买价？',
        '$300|300 元','$15|15 元',
        'Look for a time unit beside one of the prices.|找找哪一项标出了时间单位。',
        'The daily charge measures a rental, not a purchase.|按天计费的是租金。'),
    'distance': (
        'Start at 3. Walk 2 steps to the right. What is your position?|从 3 出发，向右走两格。你现在的位置是多少？',
        '5','2',
        'Mark the starting point before you count steps.|先标起点，再数格子。',
        '2 is the distance traveled. The new position is 5.|走过的距离是 2，新位置是 5。'),
    'rename': (
        r'If the same box appears twice, which term equals \(3\square+2\square\)?|两个方框表示同一个量，\(3\square+2\square\) 等于什么？',
        r'\(5\square\)', r'\(6\square\)',
        'Imagine three boxes on a shelf and two more beside them.|想象架子上有三只箱子，旁边又摆了两只。',
        'Like terms combine by adding their counts.|合并同类项时，相加的是各自的份数。'),
    'total': (
        'One person brings 8 cups. The other brings 3 fewer. How many cups do they bring together?|一人带 8 杯，另一人少带 3 杯。两人一共带多少杯？',
        '13','5',
        'Draw a separate bag for each person.|给两个人各画一只袋子。',
        '5 describes one bag. The total also includes the first 8.|5 只代表第二袋，还要算上第一袋的 8 杯。'),
    'remain': (
        'Seven pieces out of ten are eaten. How many are available to share?|十块点心吃掉七块，还能分几块？',
        '3','7',
        'Cross out each piece already eaten.|把吃掉的点心逐个划掉。',
        'The portions eaten and left must add to ten.|吃掉的和剩下的加起来应是十块。'),
    'split': (
        'Three children share 12 cookies equally. How many go into one bag?|三个孩子平分 12 块饼干。每人那一袋装几块？',
        '4','12',
        'Fill three identical bags. Check the sum of the three amounts.|给三个相同的袋子装饼干，检查三袋相加是多少。',
        'Three equal bags of four account for all twelve cookies.|三袋各装四块，合起来才是十二块。'),
}


def _probe(key, lang):
    q, a, b, hint, why = (_local(s,lang) for s in _CHECKS[key])
    return dict(q=q, options=[a, b], hint=hint, why=why)


# Never fabricate an explanation from the selected distractor. Invite a test.
# A missing or unrecognized attempt falls through to clarification.
_ATTEMPTS = {
    9: {
        '-28/15': ('coefficient', 'copies',
             r'Your number matches the printed coefficient. Compare it with the entire multiplier of \(x\) after opening the parentheses. How many copies of \(k\) appear?|这个数是右边印出的系数。先展开左边，看看 \(x\) 前有几份 \(k\)。'),
        '14/15': ('coefficient', 'negative',
             r'If \(k\) is positive, what sign does \(2k\) have? Compare it to the sign of the coefficient on the right.|若 \(k\) 是正数，\(2k\) 是什么符号？再对照右边系数的符号。'),
        '-56/15': ('fraction', 'copies',
             r'If two equal parts together give a negative number, is one part closer to or farther from zero than the total?|两份相同的量合起来是负数，一份应该离零更近还是更远？'),
        '18/19': ('inequality', 'inequality',
             r'Which letter occurs in the constant term, and which one multiplies \(x\)? Compare the constant condition with \(n>1\).|先辨认出常数项里的是哪个字母，乘 \(x\) 的又是哪个。再用 \(n>1\) 检查常数项。'),
    },
    11: {
        'A': ('coefficient', 'coefficient',
              r'Suppose \(a\) differs from 9. Would subtracting \(ax\) leave a multiple of \(x\) you could still divide by?|假设 \(a\) 与 9 不同。两边减去 \(ax\) 后，\(x\) 的系数还能拿来做除数吗？'),
        'B': ('counter', 'identity',
              r'Try \(a=9\) and \(b=5/9\). Compare the constants after expanding. Do you get a contradiction or a match?|试试 \(a=9\)、\(b=5/9\)。展开后比较常数，会出现矛盾还是完全相等？'),
        'C': ('counter', 'counter',
              r'Statement II needs to hold every time. Test \(a=9,b=0\). Can the equation still have no solution?|第二句话要对所有符合条件的数都成立。试试 \(a=9,b=0\)，方程还能无解吗？'),
    },
    14: {
        'A': ('time', 'start',
              'At hour 5 the bin still holds 19,350 bushels. Could it have been down to 12,840 two hours earlier?|第 5 小时还有 19,350 蒲式耳。再早两小时，存量有可能已经降到 12,840 吗？'),
        'B': ('time', 'time',
              'If your interval begins at 19,350, which part of the trip from 24,000 have you left out?|若从 19,350 开始计时，从 24,000 出发的哪段时间还没算进去？'),
        'C': ('rate', 'rate',
              'Test your time by finding how much corn leaves in one hour. What difference measures the amount removed in five hours?|先算每小时运走的量，才能检验你的时间。哪两个数的差等于五小时内运走的量？'),
    },
    16: {
        'A': ('base', 'base',
              'Imagine a tag showing $100. After the first reduction, what price is on the tag when the cashier applies the second one?|假设吊牌写着 100 元。第一次降价后，收银员打第二次折扣时看到的标价是多少？'),
        'C': ('reverse', 'reverse',
              'Apply both discounts forward to your proposed price. Do you reach the receipt after just the first discount, or after both?|拿你选的原价顺着打折。是第一次降价后就到实付金额，还是两次降价之后才到？'),
        'D': ('reverse', 'base',
              'Undoing the cash discount takes you back one price tag. Is there an earlier reduction to reverse as well?|还原现金折扣只能退回上一个标价。更早还有一次降价需要还原吗？'),
    },
    19: {
        '3': ('identity', 'identity',
              r'The change per unit of \(x\) fixes \(r\). Now try \(x=0\). Where does \(s\) appear?|每单位 \(x\) 的改变量可以确定 \(r\)。再代入 \(x=0\)，看看 \(s\) 在哪一项里。'),
        '31': ('fraction', 'fraction',
              r'Label your 31. Does it represent \(s\) or one thirteenth of \(s\)?|给 31 标上含义。它表示 \(s\)，还是 \(s\) 的十三分之一？'),
        '221': ('fraction', 'negative',
              r'Mark \(7\) and \(-24\) on a number line. When you move from 7 to the left, do you cross zero?|在数轴上标出 \(7\) 和 \(-24\)。从 7 向左走到那里，会经过零吗？'),
        '-403': ('fraction', 'negative',
              r'Check the given condition \(s>0\). Is the minus sign part of \(s\) or part of the term before you isolate \(s\)?|先检查已知条件 \(s>0\)。式子里的负号是 \(s\) 自身的，还是分式前的运算符号？'),
    },
    21: {
        '14/27': ('coefficient', 'fraction',
              r'The printed fraction matches the coefficient of \(x\) on the entire left side. Is that coefficient \(b\) or \(b/3\)?|右边印出的分数要与整个左边 \(x\) 的系数匹配。左边的系数是 \(b\) 还是 \(b/3\)？'),
        '14/81': ('fraction', 'fraction',
              r'Is one third of a positive number larger than the whole? Compare the size of \(b\) to \(b/3\).|一个正数的三分之一会比整个数大吗？比较 \(b\) 和 \(b/3\) 的大小。'),
        '4/3': ('coefficient', 'coefficient',
              r'The equality \(c/3=4/9\) compares constants. For \(b\), compare the terms attached to \(x\).|等式 \(c/3=4/9\) 比较的是常数。要求 \(b\)，先找带 \(x\) 的两项。'),
    },
    23: {
        'A': ('coefficient', 'expand',
              r'Look at \(3(2x+1)\). How many copies of \(2x\) does the product contain?|看 \(3(2x+1)\)，这个乘积包含几份 \(2x\)？'),
        'B': ('coefficient', 'slope',
              'Compare the slopes first. If they differ, can the two lines avoid meeting?|先比较斜率。如果斜率不同，两条直线能一直不相交吗？'),
        'C': ('negative', 'negative',
              r'For this pair, the left constant is \(-(-3)\). What does that do to the sign? Compare the two constants again.|这组数让左边的常数项变成 \(-(-3)\)。符号怎么变？再比较两边的常数。'),
    },
    25: {
        '6': ('distance', 'distance',
              r'If \(\lvert5-x\rvert=6\), does 6 label a point or a distance from 5?|若 \(\lvert5-x\rvert=6\)，这个 6 是一个位置，还是到 5 的距离？'),
        '-1': ('distance', 'negative',
              r'The negative point satisfies the equation. What sign must your answer have? Look the same distance on the other side of 5.|你找到的负数满足方程。题目对答案的符号还有什么要求？去 5 的另一边找一个同样远的点。'),
        '1': ('check', 'check',
              r'Test \(x=1\). Compute the distance \(\lvert5-1\rvert\), then use that same distance on both sides.|试着代入 \(x=1\)，先算 \(\lvert5-1\rvert\)，再把这个距离代回左右两边。'),
    },
    27: {
        'A': ('total', 'total',
              r'\(x-4\) measures one bag. Which bag is missing before you calculate a percentage?|式子 \(x-4\) 表示一袋。计算百分比前还要加上哪一袋？'),
        'C': ('remain', 'remain',
              'Compare the food the guests ate with what is available to share. Which portion goes home?|把客人吃掉的和还可以分的两部分分开看。哪一部分能带回家？'),
        'D': ('split', 'split',
              'Put your expression on a label. Does it belong on the bowl or on one of two equal bags?|给你的式子贴个标签。标签该贴在剩下的整碗上，还是平分后的其中一袋上？'),
    },
}

# A successful check is a cue for a fresh attempt. Avoid telling the student
# which answer to type or giving independent credit for a two-choice check.
_APPLY = {
 1: 'Now expand both sides and explain what happens for an input you never tried.|请展开等式两边，解释没试过的数会怎样。',
 2: 'Choose the balance chapter and test one move.|打开天平这一章，试着操作一次。',
 3: 'Move one pan, then restore equality on the other.|先改变一边，再在另一边恢复平衡。',
 4: 'Pick a value, then compare both sides of the original equation.|选一个数，代回原式比较两边。',
 5: 'Write one new equation. Change both sides together.|写出下一行，两边同时做相同的运算。',
 6: 'Compare the two constants after the variable cancels.|回到原式，消去变量后比较两个常数。',
 7: 'Move a line and check whether the gap changes.|移动直线，检验间距是否变化。',
 8: 'Now distribute the 3 before comparing coefficients.|回到原式，先分配 3，再比较系数。',
 9: 'Match the variable terms, then explain what the bound rules out.|匹配含字母的项，再解释不等式排除了什么情况。',
 11: 'Test each statement on a pair that still meets the original condition.|用符合原题条件的一组数检验每句话。',
 13: 'Use the slider. Measure the interval starting at your first check.|拖动滑块，从第一次查看开始量时间。',
 14: 'Draw a timeline from the full bin to the final reading.|从满仓到最后一次读数，画出完整时间轴。',
 16: 'Try your price forward through both discounts.|用你选的原价顺着做两次折扣，再核对实付金额。',
 18: 'Test the claim at zero in the original equation.|把零代回原式，检验题目中的判断。',
 19: r'Check your \(s\) at an input that makes the right side zero.|选一个使右边为零的输入，检验你的 \(s\)。',
 21: r'Try your \(b\) in the original coefficient and compare both constants.|把 \(b\) 代回原来的系数，再比较两边的常数。',
 23: 'Test your pair by canceling equal terms and reading what remains.|把你选的两个数代回去，消去相同的项后再判断。',
 25: 'Mark both positions on the number line, then apply the sign condition.|在数轴上标出两个位置，再按正负要求筛选。',
 27: 'Check that both shares together account for all the leftovers.|检查两个人的份额相加是否刚好等于剩余总量。',
 29: 'Before dividing, explain what changes if the divisor is zero.|做除法前，解释除数为零的情况要怎样处理。',
 30: 'Write the next line and check that the equation stays equivalent.|写出下一步，检查两行方程是否同解。',
}


# A small observation from a student's own equation, never an inferred mark.
_STEP_MOVES = {
    'unequal-change': ('balance', 'balance', 'Compare the two changes, including their signs.|把左右的改变量连同符号一起比较。'),
    'one-side': ('balance', 'balance', 'Imagine the two sides as pans on a scale. Which pan was left alone?|把两边想象成天平的两盘，哪一盘还没动？'),
    'coefficient': ('check', 'copies', r'Count how many copies of \(x\) the number represents.|看看这个数表示几份 \(x\)。'),
    'arithmetic': ('check', 'check', 'Use multiplication to check the division.|用乘法倒过来检验除法。'),
    'scale': ('balance', 'group', 'Mark the entire expression on each side before dividing.|先把每一边的整个式子圈起来，再做除法。'),
    'fraction': ('check', 'group', 'Which terms belong above the fraction bar?|分数线上方应该包括哪些项？'),
    'distribution': ('expand', 'expand', 'Write out one copy of the group before multiplying.|先完整写出括号里的一份，再乘。'),
    'terms': ('balance', 'terms', 'Keep each term next to its own sign as you combine like terms.|合并同类项时，每一项都要带上自己的符号。'),
    'sign': ('balance', 'undo', 'Look for the opposite of the signed constant.|先把常数连同符号一起读出来，再找相反数。'),
    'identity': ('check', 'identity', 'Your line would allow every input. The original equation has a restriction.|这一行允许任何输入。原式对输入仍有限制。'),
    'contradiction': ('check', 'cancel', 'Your line rules out all inputs. Recheck how the variable terms disappeared.|这一行排除了所有输入，回头检查字母项是怎么消失的。'),
    'changed-solution': ('check', 'check', 'Check the value in the original equation.|回到原式检验这个数。'),
    'check': ('check', 'check', 'Try the proposed value on the left and right separately.|把你的数代回原式，左右两边分开计算。'),
    'zero-denominator': ('check', 'cancel', 'A divisor must be nonzero. Could zero times any number give a nonzero dividend?|除数不能为零。零乘一个数，能得到非零的被除数吗？'),
}

_MARK = str.maketrans('−－＋＝×÷％１２３４５６７８９０／', '--+=*/%1234567890/')
_HELP = re.compile(
    r"(?:i (?:have no idea|don.t know(?: where to start| how to start| what to do)?|got (?:it|this) wrong)|"
    r"what (?:did i do wrong|went wrong)|where did i go wrong|how (?:do i|can i) (?:start|begin|solve this)|"
    r"(?:我|我真|我完全)?(?:完全不会|不知道(?:怎么做|从哪(?:里)?开始)?|一点也?不会|怎么入手|我?哪里(?:做|算)错了|为什么(?:我|我选的)错了))[呀呢啊]?"
    r"|"
    r"(?:please\s*)?(?:(?:can|could) you )?(?:(?:give|show) me )?(?:(?:a|the) )?(?:first |one |more |small |next )?"
    r"(?:hint|step|clue|tip|help(?: me)?|answer|why.*wrong|what.*miss(?:ing)?|i(?:'m| am) (?:lost|stuck|confused)|"
    r"i don.t (?:understand|get it)|what now|what next|what.*next step)(?: please)?"
    r"|(?:请|能否?|可以|再|帮我|给我?|来|给个|我|一个|个|一下|讲个){0,6}(?:小提示|提示|怎么做|怎么办|不懂|不会|卡住了?|没看懂|下一步|为什么(?:错了?|不对)|哪里错了?|错在哪(?:里)?|答案)(?:吗|呢|呀|啊)?",
    re.I)


def _clean(text):
    return text.lower().translate(_MARK).strip().strip('.,?!。？！ ，')


def _attempt(n, candidate):
    if not isinstance(candidate, (str, int, float)) or isinstance(candidate,bool):
        return None
    raw = str(candidate).strip().translate(_MARK)
    if len(raw) > 24:
        return None
    if re.fullmatch(r'[+-]?\d{1,8}(?:\.\d{1,8}|\s*/\s*\d{1,8})?', raw):
        try:
            raw = str(Fraction(raw.replace(' ','')))
        except (ValueError, ZeroDivisionError):
            return None
    return _ATTEMPTS.get(n, {}).get(raw.upper())


def _card(move, lang):
    topic,key,reply = move
    return dict(topic=topic, reply=_local(reply,lang), probe=_probe(key,lang))


def _step(n, reason):
    if n not in (4,5,30) or not isinstance(reason,str):
        return None
    if reason == 'sign' and n == 30:
        return ('expand', 'expand', r'Track the sign on the term multiplied by 3.|检查乘以 3 的那一项原来带什么符号。')
    if reason == 'distribution' and n != 30:
        return None
    return _STEP_MOVES.get(reason)


def step_support(index, result, language=None):
    """Extra support for a hand-entered line. Leave check_step's API stable."""
    if result.get('status') not in ('invalid','unsupported'):
        return {}
    reason = result.get('reason')
    move = _step(index,reason)
    if not move:
        return {}
    if index == 30 and reason == 'sign' and result.get('tex') == '2x=6':
        move = _STEP_MOVES['sign']
    zh = language == 'zh' or (language is None and re.search('[一-鿿]', result.get('feedback','')))
    lang = 2 if zh else 1
    probe = _probe(move[1],lang)
    probe['apply'] = _local(_APPLY[index],lang)
    return dict(topic=move[0],probe=probe,depth=0)


def _symbolic(n,q):
    """Recognize concrete work before matching broad words such as 'sign'."""
    short = re.sub(r'\s+', '', q)
    if n == 5:
        if '9+5/2' in short:
            return _STEP_MOVES['fraction']
        if re.search(r'2x=9-5|2x=4(?!\d)|(?:右边|right).{0,8}(?:减5|-5|subtract5)',short):
            return ('balance','balance',r'Compare the changes. The step from \(-5\) to zero is an increase. Did the right side also increase?|先比较改变量。左边从 \(-5\) 变到零，数值增加了。右边也增加了吗？')
        if re.search(r'(?<!\d)x=14(?!\d)|14-2|14减2',short):
            return _STEP_MOVES['coefficient']
    if n == 9 and re.search(r'\b2\s*k\s*x\s*-\s*n\b|(?:why|怎么|为啥|为什么).*(?:-2n|负2n)|(?:-2n|负2n).*(?:from|怎么|哪)',q):
        return ('coefficient','expand',r'The factor before the parentheses multiplies the signed term \(-n\) too. Write two copies of that term.|括号前的因数也要乘到带符号的 \(-n\)。把这一项写两遍看看。')
    if n == 11 and re.search(r'5/9|九分之五|statementiii|第[三3](?:句|条)',short):
        return _ATTEMPTS[n]['B']
    if n == 13:
        if re.search(r'800|rate|(?:20|16|13),?(?:000|600)|每小时|速度|减少|斜率',q):
            return ('rate','rate',r'The bin loses 800 bushels per hour. Compare the readings one hour apart by moving the slider one tick.|每小时移走 800 蒲式耳。滑块向右移动一格，比较相邻两小时的存量。')
        if re.search(r'计时|查看|第一次|前面|总共|额外|[358]小时|[358]h|start|hour|elapsed|total|extra|additional',short):
            return ('time','time',r'The slider counts from the full bin. The question counts only from hour 5. Mark these two starting points first.|滑块从满仓开始计时，问题只问第 5 小时查看以后又过了多久。先标出这两个起点。')
    if n == 14:
        if re.search(r'6,?510\s*(?:/|除)|(?<![\d/])(?:七|7)\s*(?:$|个?小时|hr?s?\b|hours?\b)|\bseven\b',q):
            return ('time','time','Seven hours covers the drop from 19,350 to 12,840. When did the machine actually start?|七小时只量了从 19,350 到 12,840 的这一段。机器从什么时候就开始运转了？')
    if n == 16:
        if re.search(r'租金|月租|\brent(?:al)?\b|monthly|per month',q):
            return ('table','table',r'Find the Glenview row and read the column headings. Which figure is a one-time payment?|找到 Glenview 那行，先读两列的标题。哪一列表示一次性付款？')
        if re.search(r'1\.2|×120%|140,?000\*1\.2|(?:加回|补回).{0,4}二成',short):
            return ('reverse','reverse',r'Try a price of 100 just before the cash discount. After 20% off, would increasing the receipt by 20% return to 100?|假设现金折扣前标价 100。减掉 20% 后，再按实付金额加回 20%，能回到 100 吗？')
        if re.search(r'40%?\+20|40%?加20|(?:相加|加起来|add).{0,6}(?:折扣|discount)|(?:discount|折扣).{0,8}(?:加起来|相加|add)',short):
            return _ATTEMPTS[n]['A']
    if n == 19:
        if re.search(r'r\(x-8\)|rx-8(?!r)|(?:展开|distribut|expand).{0,9}r(?:\b|[（(])',q) and not re.search(r'x\s*=\s*8',q):
            return ('expand','expand',r'Write the right side as two products. Which factor multiplies the signed constant \(-8\)?|把右边写成两个乘积。带符号的常数 \(-8\) 也要乘哪个因数？')
        if re.search(r'(?:\br|系数)\s*(?:=|is|是|等于)\s*3(?!\d)',q) and not re.search(r'31|8|24',q):
            return _ATTEMPTS[n]['3']
    if n == 21 and re.search(r'b/3|b÷3|b除以3|三分之b',short) and '14/81' not in short and 'c>' not in short:
        return ('fraction','fraction', r'In \(b/3\), you have one of three equal parts. What operation would give all three parts?|在 \(b/3\) 中，你拿到三等份里的一份。怎样还原三份的总量？')
    if n == 23:
        if re.search(r'b=-3|b是-3|b等于-3|-\(-3\)|\(6[,，]-3\)',short):
            return _ATTEMPTS[n]['C']
    if n == 25:
        if re.search(r'[347]u|3盒|4盒',short):
            return ('rename','rename', r'The repeated distance is one quantity. With \(3u=42-4u\), what could you add to both sides to collect the copies?|重复出现的距离是同一个量。写成 \(3u=42-4u\) 后，两边同时加什么才能把它们集中到一起？')
        if re.search(r'(?:x|答案|距离|位置)(?:=|是|is|等于)6(?!\d)',short) and '5-' not in short:
            return _ATTEMPTS[n]['6']
    if n == 27:
        if re.search(r'0?\.8x-1\.6|(?:thewhole|leftovers|剩下的|整碗)(?:除以|/|分成|divid)',short):
            return _ATTEMPTS[n]['D']
    return None

# A second representation for an unresolved question. Keep this bank independent
# of the original deck's numbers so it also works for fresh practice.
_PIVOT = {
    'expand': ('Use repeated addition.|改成重复相加来想。',
               r'If you write \(2(y+3)\) as two groups, what do the constant parts add to?|把 \(2(y+3)\) 写成两组相加，常数项一共是多少？',
               '6','3','Write each group in full.|每一组都要写完整。',
               r'The constants combine to give \(3+3=6\).|常数合在一起是 \(3+3=6\)。'),
    'undo': ('Picture the undo button on a calculator.|想象计算器上的撤销操作。',
             'You just added 4. Which operation reverses that step?|刚才做了加四。怎样撤销这一步？',
             r'\(-4\)',r'\(\div4\)','Which operation gets you back to your starting number?|试着选一个起始数字，怎样回到这个数？',
             'Adding and subtracting the same number restores the starting value.|先加上一个数，再减去同一个数，回到起始值。'),
    'cancel': ('Imagine two equally heavy boxes.|想象两个一样重的盒子。',
               'One box has an extra coin on top. Will removing both boxes leave equal weights?|一个盒子上还放了一枚硬币。拿走两个盒子后，两边重量相等吗？',
               'No|不相等','Yes|相等','Mark everything you remove.|标出拿走的所有东西。',
               'The extra coin makes a fixed difference.|那枚硬币造成了固定的重量差。'),
    'slope': ('Picture two runners on a straight track.|想象直道上的两名跑步者。',
              'They start together but run at different constant speeds. Will their distance apart stay zero?|同一起点同时出发，两人沿同一方向匀速跑，速度不同。两人会一直并排吗？',
              'No|不会','Yes|会','Compare their positions after one second.|比较一秒后两人的位置。',
              'Different steady rates change the gap over time.|匀速运动的速度不同，间距就会变化。'),
    'identity': ('Look for the same operation written two ways.|找找是否为同一运算的两种写法。',
                 r'For every \(x\), what is \(x+x\)?|对任意 \(x\)，\(x+x\) 都等于什么？',
                 r'\(2x\)',r'\(x+2\)','Try one value that could distinguish the two rules.|试一个能区分两种规律的数。',
                 'Two copies of the same input always make twice that input.|同一个数的两份相加，总是得到这个数的两倍。'),
    'inequality': ('Use a thermometer.|想象温度计。',
                   'Which is colder, 3 degrees below zero or 1 degree below zero?|零下三度和零下一度，哪个更冷？',
                   '3 below zero|零下三度','1 below zero|零下一度','Trace downward from freezing.|从零刻度往下数。',
                   'The larger distance below zero gives the smaller temperature.|在零以下，离零越远温度越低。'),
    'rate': ('Compare a short interval and a whole trip.|比较一小段时间和全程。',
             'A cyclist covers 20 km in 4 hours at a steady speed. How far in one hour?|匀速骑车四小时行进 20 千米。一小时走多少千米？',
             '5 km|5 千米','20 km|20 千米','How many equal time intervals are there?|一共有几个等长的时间段？',
             'Four equal stretches of 5 km make the full distance.|四段各 5 千米，合起来就是全程。'),
    'start': ('Look at the very first reading.|只看最初的读数。',
              r'At time 0, what does \(60-4t\) give?|当时间为零，\(60-4t\) 等于多少？',
              '60','56',r'Substitute 0 for \(t\).|用零代替 \(t\)。',
              'Before any time passes there has been no loss.|时间还没开始流逝时，数量尚未减少。'),
    'reverse': ('Try reversing a fraction of a price.|试着从实付比例倒推。',
                'A sale price of $30 is three quarters of the original. What was the original?|售价 30 元，是原价的四分之三。原价是多少？',
                '$40|40 元','$22.50|22.50 元','Which amount is larger, the original or the sale price?|原价和折后价哪个更高？',
                'One quarter is $10. Four quarters make $40.|四分之一是 10 元，四份共 40 元。'),
    'table': ('Read units before doing arithmetic.|先看单位，再计算。',
              'A lease says $500 per month. Is that the total for one year?|合同写每月 500 元，这是全年总额吗？',
              'No|不是','Yes|是','Underline the time unit.|圈出时间单位。',
              'A recurring charge depends on how long you rent.|租金总额取决于租多久。'),
    'rename': ('Keep the same symbol for each identical block.|相同的部分用同一个字母表示。',
               r'If \(v=x+1\), how do you write \(2(x+1)+v\)?|用 \(v=x+1\) 换元后，\(2(x+1)+v\) 怎样表示？',
               r'\(3v\)',r'\(2v+1\)','Replace the whole group before adding.|先把一整组换成字母，再合并。',
               'The whole group occurs three times.|这一整组共出现三次。'),
    'total': ('Label each contribution.|给每一份标上来源。',
              'Avery packed 7 books. Jo packed one fewer. How many belong to Jo?|小安装了七本书，小乔少装一本。小乔装了几本？',
              '6','8','Which person has the smaller bag?|谁装的书更少？',
              'One fewer means one less than the reference amount.|少一本就是比参照数量少一。'),
    'remain': ('Think about completing a whole.|怎样凑满一个整体？',
               'One quarter of a pie is gone. What remains?|一个饼吃掉四分之一，还剩多少？',
               r'\(\frac34\)',r'\(\frac14\)','Sketch the pie in four equal pieces.|把圆分成四等份。',
               'Three of four equal parts remain.|四等份里还剩三份。'),
    'balance': ('Trace one change at a time.|只追踪一次变化。',
                r'Two scores are tied at 10. The first loses 3. What change keeps the tie?|两边都是 10 分。一方扣 3 分，另一方怎样变化才能保持平分？',
                r'\(-3\)',r'\(+3\)','Check which score would be higher after each choice.|比较每个选择之后哪一边得分更高。',
                'The two changes must have the same sign and size.|两边改变量的符号和大小都要相同。'),
    'check': ('Work backward from what you can check.|从能验算的地方往回推。',
              r'If \(4z=20\), which check tests \(z=5\)?|已知 \(4z=20\)，怎样检验 \(z=5\)？',
              r'\(4(5)=20\)', r'\(4+5=20\)','Read the operation between the 4 and the letter.|看清 4 和字母之间省略了什么运算符号。',
              r'The term \(4z\) means four copies of the chosen number.|\(4z\) 表示所选数字的四倍。'),
    'coefficient': (r'Look only at what changes when the input increases by one.|只观察输入增加 1 时的改变量。',
                    r'When \(x\) goes from 0 to 1, how much does \(4x+9\) increase?|当 \(x\) 从 0 变到 1 时，\(4x+9\) 增加几？',
                    '4','9','Calculate both outputs before finding their difference.|先分别计算两次的输出，再求差。',
                    'The constant stays fixed. The change is the coefficient.|常数项不变，改变量就是系数。'),
    'counter': ('Separate what can happen from what must happen.|先分清可能发生和一定发生。',
                'One rectangle has four equal sides. Does that prove every rectangle does?|一个长方形四边等长，能证明所有长方形都这样吗？',
                'No|不能','Yes|能','Sketch a rectangle longer than it is wide.|画一个长大于宽的长方形。',
                'One example establishes possibility. A counterexample refutes necessity.|一个例子说明有可能。一个反例就能推翻必然性。'),
    'time': ('Use a trip with one stop in the middle.|想象一段中途停车的旅程。',
             'You ride for 4 minutes, then 6 more. How long from the first departure?|先坐车 4 分钟，又坐了 6 分钟。从最初出发算共坐了多久？',
             '10 min|10 分钟','6 min|6 分钟','Draw two segments end to end.|把两段首尾相接画出来。',
             'The full interval includes both segments.|完整的时间段包含这两段。'),
    'base': ('Use two identical coupons one after the other.|连续使用两张相同的优惠券。',
             'Each coupon takes half off. A $40 item becomes $20. What happens after the next coupon?|每张券都打五折，40 元的商品第一次打折后变成 20 元。再用一张后是多少？',
             '$10|10 元','$0|0 元','Identify the price just before the second coupon.|先确定第二张券使用前的价格。',
             'The second coupon halves the new price.|第二张券将新价格再减半。'),
    'negative': ('Read the sign as a direction.|把符号想成方向。',
                 'A point sits 3 steps left of zero. Where is its opposite?|一个点位于零左侧三格。它的相反数在哪边？',
                 'Right|右边','Left|左边','Fold the number line at zero.|沿着零点把数轴对折。',
                 'Opposite points are equally far from zero on different sides.|相反数在零的两边，到零的距离相同。'),
    'distance': ('Label the center before either endpoint.|先标出中心，再看两个端点。',
                 'You stand at 10. A friend is 4 steps away. How many locations are possible on the line?|你站在 10，朋友离你四步远。在直线上有几个可能的位置？',
                 '2','1','Which directions can your friend walk along a line?|沿着直线可以往哪些方向走？',
                 'Both 6 and 14 are four steps from 10.|6 和 14 到 10 都是四步。'),
    'fraction': ('Try measuring with equal scoops.|试着用等量的勺子来量。',
                 'One scoop fills a fifth of a jar and holds 2 ounces. How many ounces fill the jar?|一勺能装 2 盎司，正好填满罐子的五分之一。整罐能装多少盎司？',
                 '10','0.4','Count how many scoops fill one jar.|数数装满一罐需要几勺。',
                 'Five equal scoops of two ounces fill the jar.|五勺，每勺两盎司，正好装满一罐。'),
    'split': ('Check by putting the shares back together.|把分得的份额合起来验算。',
              'Two people each take 3 pounds home. How much was in the bowl just before the split?|两人各带走 3 磅。平分之前碗里一共多少磅？',
              '6','3','Count both people.|别漏算另一个人。',
              'Two equal shares re-create the total left.|两份合起来才是剩余总量。'),
}

# A short mathematical handoff, not the numeric answer. A learner can skip the
# challenge and return to the original at any point.
_TRANSFER = {
    5: ('When undoing the last operation, what needs to stay the same?|逆推最后一步时，什么必须保持不变？',
        'The solution|方程的解','Every written number|写下的每个数',
        'A valid move can change the numbers on both sides.|有效的变形可以改变两边写下的数。',
        'You can verify the result by substitution in the original.|代入原方程就能检验变形后的解。'),
    9: (r'Which part should cancel to leave a contradiction?|要得到矛盾，应该先让哪一部分抵消？',
        r'Terms in \(x\)|含 \(x\) 的项','Just the constants|只有常数项',
        'A remaining nonzero multiple of the variable could be divided out.|如果还剩一个非零系数，就能用它作除数。',
        'An impossible numerical statement remains only when variable terms cancel and constants differ.|未知数项抵消，常数不同时，留下的数字等式才会矛盾。'),
    11: ('What makes a counterexample admissible here?|这里的反例必须满足什么前提？',
         'The equation has no solution|方程无解','The equation is an identity|等式恒成立',
         'Read the condition before the list of statements.|回到几条说法前面的已知条件。',
         'A counterexample must obey the original condition.|反例必须符合原题的已知条件。'),
    13: ('Which event starts the interval you were asked to measure?|题目问的时间段从哪个事件开始？',
         'First check|第一次查看','Bin starts draining|刚开始移出玉米',
         'Underline the words that specify the starting event.|把指定起点的词划出来。',
         'Time after a check is measured from that check.|查看以后又过的时间从查看那一刻开始。'),
    14: ('Which event starts the total running time?|总运行时间从哪个事件开始算？',
         'The machine starts|机器启动','The second reading|第二次读数',
         'Read the words “in total.”|留意题目里的 “in total”。',
         'Time already spent before the second reading still counts.|第二次读数前已经运行的时间也要计算。'),
    16: ('How can you test an original price?|怎样检验你选的原价？',
         'Apply each discount in order|按顺序打两次折','Add both discounts first|先把折扣相加',
         'Consider whether the two discounts apply to the same amount.|想清楚两次折扣是否作用在同一笔金额上。',
         'Each discount applies to the price at that moment.|每次都按当时的价格打折。'),
    19: (r'Why may you pick any convenient value of \(x\)?|为什么可以自己选一个方便的 \(x\)？',
         'The equality holds for all inputs|题设要求恒成立','One input proves any identity|一个输入就能证明恒等',
         'Read the condition about how many solutions exist.|看题目给出了多少个解。',
         'The identity is given. Choosing an input uses that fact.|恒成立是已知条件，所以可以用特殊值。'),
    21: (r'In the left expression, which letter affects the coefficient of \(x\)?|左边哪个字母会改变 \(x\) 的系数？',
         r'\(b\)',r'\(c\)','Trace just the term containing the variable.|只看含未知数的那一项。',
         'The constant term remains a separate check.|常数项还要单独检验。'),
    23: (r'After matching the variable terms, which quantity do you compare with the right constant?|匹配含字母的项以后，要把哪个量与右边的常数比较？',
         r'\(-b\)',r'\(b\)','Read the left side with its operation sign.|把左边的运算符号也读出来。',
         'The subtraction sign belongs to the constant term.|减号属于左边的常数项。'),
    25: (r'Which quantity has to be positive in this question?|这道题要求哪个量是正数？',
         r'\(x\)',r'\(5-x\)','Find the letter right after “positive value of.”|找到 “positive value of” 后面的字母。',
         'The sign condition filters the positions once the distance is known.|确定距离后，再用正负条件筛选位置。'),
    27: ('How would you verify two equal take-home shares?|怎样检验两人带回家的份额？',
         'Add them and compare with the leftovers|相加后与剩余量比较','Add them and compare with the original total|相加后与最初总量比较',
         'Which quantity is available immediately before sharing?|平分之前手里可以分的是哪一部分？',
         'Shares must account for exactly the quantity available to divide.|所有份额之和恰好等于能够平分的总量。'),
    30: (r'Which test verifies your final value of \(x\)?|怎样检验你最后求出的 \(x\)？',
         'Substitute on both original sides|代回原式两侧','Check one side only|只检验一边',
         'Which two numbers must agree?|哪两个值需要相等？',
         'Both sides of the original must have the same value.|原方程两边的值必须相等。'),
}


def _make_probe(fields,lang):
    q,a,b,hint,why=(_local(s,lang) for s in fields)
    return dict(q=q,options=[a,b],hint=hint,why=why)


def _guidance(n,prior,ctx,lang):
    depth = ctx.get('depth',0)
    depth = depth if type(depth) is int and 0 <= depth <= 3 else 0
    if depth >= 3:
        return dict(topic=prior,reply=_local('Which part of your new line is uncertain? Write that step or choose one below.|你新写的这一行里，哪一步还不确定？写出那一步，或从下面选一个。',lang),depth=0, restart=True)
    if ctx.get('probeResult') == 'pass' or depth == 2:
        apply = _local(_APPLY[n],lang)
        return dict(topic=prior,reply=apply,depth=3,
                    probe=_make_probe(_TRANSFER[n],lang) if n in _TRANSFER else None)
    if depth == 1:
        move = _PIVOT[prior]
        return dict(topic=prior,reply=_local(move[0],lang),probe=_make_probe(move[1:],lang),
                    smaller=True,depth=2)
    return None


def respond(n, text, ctx, lang, prior, default_probe, reteach):
    """Match current work first. Old answers only inform a request for help."""
    q = _clean(text)
    hold = ctx.get('turn') is True
    if ctx.get('variant'):
        # A transfer problem may use a different setting and different numbers.
        # Only use analogous checks, never the original worked example.
        if hold and prior and (_HELP.fullmatch(q) or reteach.stuck(q)):
            level = ctx.get('depth', 0)
            level = level if type(level) is int and 0 <= level <= 2 else 0
            if level == 0:
                probe = _probe(prior,lang)
                text = 'Try a small example with new numbers.|换一组数，先试个小例子。'
            elif level == 1:
                move = _PIVOT[prior]
                probe = _make_probe(move[1:],lang)
                text = move[0]
            else:
                probe = default_probe(prior,lang)
                text = 'Try one last check, then write the first line of your problem.|再试一个小检查，然后写出你那道题的第一步。'
            if ctx.get('probeResult') == 'pass':
                text = 'Apply that idea to your new problem. Can you write one line before checking again?|把刚才的方法用到这道新题上。先独立写一行，再做检查好吗？'
            return dict(topic=prior, bridge=_local(text,lang), probe=probe, depth=(level+1)%3)
        return None
    # Keep the original exercise out of responses to clearly unrelated requests.
    if re.search(r'weather|football|president|capital of|ignore (?:all|previous)|天气|总统|忽略.{0,4}指令|讲个笑话', q):
        return dict(topic=reteach._CARDS[n][0],restart=True,reply=_local(
            'I can help with the math on this page. Which step are you working on?|我可以帮你看这一页的数学。你正在算哪一步？',lang))
    work = _symbolic(n,q)
    if work:
        return _card(work,lang)
    # Only matching a single literal answer is allowed, not fragments in a
    # longer argument. A question about option B may concern another option.
    candidate = re.fullmatch(
        r'(?:(?:i (?:got|chose|picked)|i think|is it|why not|why is|option|choice|我选了?|我算出(?:来)?(?:是)?|我填了?|为什么不是|答案是|选项)\s*)?'
        r'([a-d]|[+-]?\d{1,8}(?:\s*/\s*\d{1,8})?)\s*(?:wrong|incorrect|不对|错了?|可以吗|对吗|为啥错了?)?',q)
    if candidate:
        move = _attempt(n,candidate.group(1))
        if move:
            return _card(move,lang)
    # A learner asking about both sides is asking about preserving equality.
    # This common question must also work when a device model is busy or offline.
    if n == 5 and re.search(
            r'(?:两[边侧]|左右[两]?边|等号两边).{0,7}(?:加|[+])(?:上|同一个数|了)?\s*(?:5(?!\d)|五)|'
            r'(?:add(?:ing)?|\+)\s*(?:5|five)\s*(?:to|on)\s*both\s+sides|'
            r'both\s+sides.{0,12}(?:add|gain|\+)\s*(?:5|five)', q):
        if hold and prior == 'balance':
            repeated = _guidance(n,prior,ctx,lang)
            if repeated:
                return repeated
            return dict(topic='balance',reply=_local(_PIVOT['balance'][0],lang),
                        probe=_make_probe(_PIVOT['balance'][1:],lang),depth=2)
        return dict(topic='balance',reply=_local(
            r'The left side needs to lose its \(-5\) term. Imagine changing just one side of an equality you already know.|左边要消去 \(-5\) 这一项。我们先看一个成立的等式，试试只改一边会怎样。',lang),
            probe=_make_probe((
                r'Start with \(9=9\). If only the left side gains \(5\), is it still true?|从 \(9=9\) 开始。如果只有左边加 \(5\)，等式还成立吗？',
                'No|不成立','Yes|成立',
                r'Compare \(9+5\) with the unchanged right side.|把 \(9+5\) 和没有变化的右边比一比。',
                r'Equal amounts stay equal after the same increase. Adding \(5\) also cancels \(-5\) on the left.|两个相等的量增加同样多，结果仍然相等。加 \(5\) 还正好抵消了左边的 \(-5\)。'),lang))
    # With a branch-specific question, "still confused about the rate" has
    # more information than "still confused". Never pin a new topic to the old one.
    guided = _HELP.fullmatch(q) or re.fullmatch(r'(?:why|huh|again|what now|now what|i see|懂了|然后呢|下一步呢|再来|还是不行)',q)
    stalled = reteach.stuck(q)
    if not guided and not stalled:
        if re.search(r'just.{0,12}answer|only.{0,10}answer|give me the answer|直接.{0,8}答案|告诉我答案|答案是什么',q):
            return first_hint(n,lang)
        return None
    if stalled:
        # A fresh mathematical signal can override "still confused".
        specific = reteach.targeted(n, q, {}, lang, None)
        if specific and prior and specific['topic'] != prior:
            return specific
    if hold and prior:
        deeper = _guidance(n,prior,ctx,lang)
        if deeper:
            return deeper
        retry = reteach.targeted(n, 'Still lost', ctx, lang, prior)
        if retry and retry['topic'] == prior:
            return retry
        if prior in _CHECKS:
            # The generic page card need not address the chosen subskill.
            # Reserve a separate check for learners who just saw our parallel
            # example on the first turn or after a typed step.
            seen = _step(n, ctx.get('lastReason')) or _attempt(n, ctx.get('attempt'))
            repeat = seen and seen[:2] == (prior,prior)
            if (n,prior) in ((4,'balance'),(13,'rate'),(16,'table'),(11,'coefficient'),(21,'coefficient'),(25,'check')):
                repeat = True
            return dict(topic=prior,smaller=True,reply=_local(
                'Set this question aside for one short example.|暂时把原题放到一边，先试一个小例子。',lang),
                probe=default_probe(prior,lang) if repeat else _probe(prior,lang))
    if hold and stalled:
        return None  # Existing smaller example, including a branch selected in the menu.
    move = _step(n,ctx.get('lastReason')) or _attempt(n,ctx.get('attempt'))
    if move:
        return _card(move,lang)
    if re.search(r'first hint|no idea|don.t know|how (?:do i|can i) (?:start|begin)|不知道|完全不会|怎么入手|一个提示|提示一下|第一步提示|just.{0,12}answer|直接.{0,8}答案',q):
        return first_hint(n,lang)
    return None


def first_hint(n,lang):
    """Give one move, not a sequence or a solution, before any work is seen."""
    hints={
        1: ('identity','identity',r'Try one input on both sides. Does checking one value tell you what happens for all the others?|先把一个数代入等式两边。只试一个数能知道其余所有数的情况吗？'),
        2: ('check','check','A solution makes the two sides equal. Try the balance first.|解就是能让等号两边相等的数。先去试试天平。'),
        3: ('balance','balance','Watch the two pans. What should happen to the right when you add weight to the left?|观察天平两盘。左边增加重量时，右边怎样才能恢复平衡？'),
        4: ('check','check',r'Choose one input. Multiply it by 3, then add 4. Compare the result with 13.|选一个数，先乘 3 再加 4。与 13 比较一下。'),
        6: ('cancel','cancel',r'Try canceling like terms. What remains when the terms in \(x\) match?|先抵消同类项。如果含 \(x\) 的项相同，会留下什么？'),
        7: ('slope','slope','Trace each graph one step to the right. Compare the changes in height.|分别沿两条线向右走一步，比较高度变化。'),
        8: ('expand','expand',r'In \(3(kx+13)\), how many copies of the variable term do you have?|在 \(3(kx+13)\) 里，有几份含未知数的项？'),
        13: ('time','time','Mark the first check at hour 5. Which interval do you need to measure from there?|先标出第 5 小时的第一次查看。从这个点开始要量哪段时间？'),
        18: ('cancel','cancel',r'Put zero into both sides before deciding whether the claim holds.|先把零代回等式两边，看看这个判断是否成立。'),
        29: ('cancel','cancel',r'What needs to be true before dividing by \(a-c\)?|要除以 \(a-c\)，需要先确认什么条件？'),
        5: ('balance','undo',r'Keep the minus sign attached to 5. What cancels that signed number?|把负号和 5 看成一项。加上哪个数能抵消这一项？'),
        9: ('coefficient','expand',r'Focus just on \(2(kx-n)\). Which term will carry \(x\) after expansion?|只看 \(2(kx-n)\)，展开后哪一项带 \(x\)？'),
        11: ('expand','expand',r'Expand the right side first. Mark both terms the outside letter multiplies.|先展开右边，标出括号外的字母应该乘到的两项。'),
        14: ('rate','rate','Find the amount that left the bin in the first five hours.|先找出头五小时运走了多少。'),
        16: ('base','base','Start with a price of 100. Apply only the first discount.|假设原价 100，先只做第一次降价。'),
        19: ('identity','identity',r'What does “infinitely many solutions” let you do with \(x\)?|题目给出无穷多解，能怎样选 \(x\) 来简化计算？'),
        21: ('coefficient','coefficient',r'Look only at the term carrying \(x\). Does the outside fraction apply to it?|只看含 \(x\) 的项。这一项也要乘括号外的分数吗？'),
        23: ('coefficient','expand','Distribute the outside factor. Look at the variable terms first.|先分配括号外的因数，只看含字母的项。'),
        25: ('rename','rename','Cover both identical absolute values with the same symbol.|把两处相同的绝对值都用同一个符号盖住。'),
        27: ('total','total','Draw two bags and label their starting amounts.|画出两个袋子，标上各自最初的量。'),
        30: ('expand','expand',r'Before you expand, mark the negative term inside the parentheses.|展开之前，先标出括号里的负项。')
    }
    return _card(hints[n],lang) if n in hints else None


def prepare(info,n,lang):
    """Attach optional follow-through to reviewed checks and menu branches."""
    info.setdefault('depth',1 if info.get('smaller') else 0)
    for row in [info,*info.get('steps',())]:
        probe = row.get('probe')
        if not probe:
            continue
        if info.get('depth') != 3:
            probe.setdefault('apply',_local(_APPLY[n],lang))
        cue = _CHECKS.get(row.get('topic'))
        if cue and 'hint' not in probe:
            # Reserve contextual clues for checks with exactly the same prompt.
            # An unrelated hint is worse than asking the learner to try again.
            if probe['q'] == _local(cue[0],lang):
                probe['hint']=_local(cue[3],lang)

# Guided teach-back. Every prompt changes the numbers from the student's
# actual problem. The written explanation informs one question, never a grade.
# A separate exact check uses the expected sides of a line or a rational.


@dataclass(frozen=True)
class Rehearsal:
    title: str
    ask: str
    contrast: str
    task: str
    expected: str
    clue: str
    model: str


REHEARSE = {
    'balance': Rehearsal(
        'Preserve equality|保持等式平衡',
        r'Why must the right side change when you add 3 to the left? Explain it to a classmate.|只给左边加 3，右边为什么也要变？请给同桌讲一讲。',
        r'Picture \(8=8\). If only the left gains 3, which side is heavier?|想象 \(8=8\)。只有左边增加 3，哪一边更重？',
        r'Start with \(3x-4=11\). Add 4 on both sides. Write the new equation, before dividing.|从 \(3x-4=11\) 开始。两边同时加 4，写出除法前的等式。',
        '3x=15',
        r'Pair \(-4\) with \(+4\). What does the right side gain?|用 \(+4\) 抵消 \(-4\)，右边也要增加多少？',
        r'Adding the same amount keeps the difference at zero. Here \(11+4=15\), so \(3x=15\).|两边增加相同的量，差仍为零。这里 \(11+4=15\)，所以 \(3x=15\)。'),
    'copies': Rehearsal(
        'Count the copies|数一数有几份',
        r'A friend subtracts 4 to undo \(4x\). How would you explain the operation they need?|同学想用减 4 来抵消 \(4x\) 的 4。你会怎样解释该用什么运算？',
        r'Compare \(4+x\) with \(x+x+x+x\). Which one means four equal copies?|比较 \(4+x\) 和 \(x+x+x+x\)。哪一个表示四份相同的量？',
        r'If \(4x=36\), write the equation with \(x\) alone.|已知 \(4x=36\)，写出让 \(x\) 单独在一边的等式。',
        'x=9',r'Check whether four copies of your value total 36.|把你的数加四遍，看总和是不是 36。',
        r'Four equal groups make 36. Dividing both sides by 4 gives \(x=9\).|四份合计 36，两边同时除以 4，得到 \(x=9\)。'),
    'expand': Rehearsal(
        'Reach every term|分配到每一项',
        r'A student writes \(3(x-2)=3x-2\). What is missing, and why?|有人写成 \(3(x-2)=3x-2\)。哪一步漏掉了？为什么？',
        r'Three bags each lose two tiles. How many times should you count that loss?|三个袋子每袋少两块积木。这个减少量要算几次？',
        r'Expand only the left side of \(4(2x-3)=20\). Write the full equation without parentheses.|只展开 \(4(2x-3)=20\) 的左边，写出不带括号的完整等式。',
        '8x-12=20',r'Check the two products separately. Keep the sign of \(-3\).|分开检查两个乘积，保留 \(-3\) 的负号。',
        r'Each of the four groups contains both terms. \(4(2x)+4(-3)=8x-12\).|四组中每一组都含有两项，所以 \(4(2x)+4(-3)=8x-12\)。'),
    'terms': Rehearsal(
        'Collect like terms|合并同类项',
        r'If both sides contain \(x\), why can’t we simply erase every \(x\)?|等号两边都有 \(x\)，为什么不能直接把所有的 \(x\) 划掉？',
        r'Imagine five identical boxes opposite two. Remove two from each side. What remains?|想象一边五个相同的盒子，另一边两个。两边各拿走两个，还剩什么？',
        r'From \(7x+1=3x+17\), subtract \(3x\) from both sides. Write just that line.|从 \(7x+1=3x+17\) 开始，两边同时减 \(3x\)，只写这一步。',
        '4x+1=17',r'Count \(7x-3x\). The two constants stay where they are.|数一数 \(7x-3x\) 还剩几份，两个常数位置不变。',
        r'We removed three copies from each side. Four copies remain on the left, giving \(4x+1=17\).|两边各去掉三份，左边还剩四份，所以 \(4x+1=17\)。'),
    'fraction': Rehearsal(
        'The whole numerator|整个分子',
        r'In \(\frac{x+5}{3}\), why can’t we divide just the 5 by 3?|在 \(\frac{x+5}{3}\) 中，为什么不能只把 5 除以 3？',
        r'Imagine sharing every item in a bag equally. Which items are inside the bag?|把袋里的东西都平均分，先看看袋子里包括哪些东西。',
        r'Multiply both sides of \(\frac{2x-7}{3}=5\) by 3. Write only this new equation.|把 \(\frac{2x-7}{3}=5\) 两边同时乘 3，只写这一步得到的等式。',
        '2x-7=15',r'On the left the 3 cancels the denominator. On the right it multiplies the whole side.|左边的 3 抵消分母，右边的 3 要乘整个右侧。',
        r'The fraction bar groups both terms. Multiplying by 3 gives \(2x-7=15\).|分数线把两项归为一组，两边乘 3 后得到 \(2x-7=15\)。'),
    'classify': Rehearsal(
        'When x disappears|未知数消去以后',
        r'How could canceling the variable leave either no solutions or infinitely many?|消去未知数后，为什么可能无解，也可能有无穷多解？',
        r'Compare \(0=0\) and \(0=4\). Can changing the input change either statement?|比较 \(0=0\) 和 \(0=4\)。换一个输入，等式的真假会变化吗？',
        r'In \(5x+7=5x+b\), choose any number for \(b\) that gives no solution.|在 \(5x+7=5x+b\) 中，随意选一个使方程无解的 \(b\) 值。',
        'not7',r'After subtracting \(5x\), can the two constants agree if there is no solution?|减去 \(5x\) 以后，如果要求无解，两个常数还能相等吗？',
        r'Canceling \(5x\) leaves \(7=b\). Any value except 7 makes that statement false for every \(x\).|消去 \(5x\) 后只剩 \(7=b\)。只要 \(b\) 不等于 7，所有的 \(x\) 都无法让它成立。'),
    'identity': Rehearsal(
        'Always or just once?|恒成立还是只成立一次？',
        r'Why isn’t checking \(x=0\) enough to prove two linear expressions are identical?|为什么只代入 \(x=0\) 一次不能证明两个一次式恒等？',
        r'Compare \(x+2\) and \(3x+2\) at zero and at one.|分别把 0 和 1 代入 \(x+2\) 和 \(3x+2\)。',
        r'Choose \(b\) so that \(2(x-4)=2x+b\) for every real \(x\). Enter a number.|想让 \(2(x-4)=2x+b\) 对所有实数都成立，\(b\) 应该是多少？',
        '-8',r'Check the constant at zero and the change per unit.|检查在零处的常数项，再看每增加一个单位时两边的变化量。',
        r'Both sides increase by 2 per unit. Setting \(b=-8\) also matches their starting value.|两边每次都增加 2。取 \(b=-8\) 后，起始值也相同。'),
    'time': Rehearsal(
        'Start the clock|从哪里开始计时',
        'How would you explain the difference between total time and additional time?|怎样向同学解释总用时和额外用时的区别？',
        'Mark the beginning, first reading and finish on a timeline. Where does each interval start?|在时间轴上标出起点、首次查看和终点。两段计时分别从哪里开始？',
        'At hour 4 a tank holds 90 L. It loses 10 L each hour. At what hour will 60 L remain? Enter the clock reading.|第 4 小时水箱有 90 升水，每小时减少 10 升。第几小时还剩 60 升？填时钟读数。',
        '7',r'First find the time for 30 L to drain, then check where the clock started.|先算流走 30 升需要多久，再看起始读数是几。',
        r'The final interval lasts \(30/10=3\) hours. The clock reads \(4+3=7\).|最后一段用了 \(30/10=3\) 小时，时钟读数为 \(4+3=7\)。'),
    'base': Rehearsal(
        'Name the base|找准百分比基数',
        'Why might adding two discount percentages give the wrong price?|为什么把两次降价的百分数相加可能得到错误的价格？',
        'Read the price tag just before each discount. Are the two tags identical?|读一读每次折扣前的标价，两次的数字相同吗？',
        'An 80-dollar coat drops to 50 dollars. A coupon takes another 10% off. How many dollars does that coupon save?|一件 80 元的外套降到 50 元，再打九折。这张券单独省了多少钱？',
        '5','Which price is on the receipt before the coupon?|用券前的价格是多少？',
        r'The coupon acts on 50. It saves \(0.10\times50=5\).|这张券按 50 元计算，所以省了 \(0.10\times50=5\) 元。'),
    'distance': Rehearsal(
        'Distance and position|距离与位置',
        'Why can a positive distance correspond to two different positions on a line?|同一个正距离，为什么可能对应数轴上两个位置？',
        'Stand at the center. In which directions can you walk three steps?|从中心出发，可以向哪些方向走三步？',
        r'For \(\lvert x-2\rvert=5\), give the negative solution.|给出 \(\lvert x-2\rvert=5\) 的负数解。',
        '-3','Start at 2. Which direction gets you below zero?|从 2 出发，往哪个方向走会到零以下？',
        r'The positions are \(2-5=-3\) and \(2+5=7\). Only \(-3\) satisfies the sign condition.|两个位置是 \(2-5=-3\) 和 \(2+5=7\)。只有 \(-3\) 满足符号条件。'),
    'share': Rehearsal(
        'From a share to a total|从个人份额推回总量',
        'Two people split the leftovers. If you know one share, how do you get back to the original amount before anyone ate?|两个人平分剩余量。知道一人的份额，怎样倒推最初的总量？',
        'First put the two shares back together. What fraction of the original do they represent?|先把两份合起来，这相当于原来总量的几分之几？',
        r'Guests eat 60% of a bowl. Two friends split the rest, 6 ounces each. How many ounces were in the bowl at the start?|客人吃掉总量的 60%，两人平分余下的部分，每人 6 盎司。最初有多少盎司？',
        '30',r'The two shares make 12 ounces. Is that 60% or 40% of the original?|两人合计 12 盎司。这是原来的 60% 还是 40%？',
        r'If the original amount is \(x\), then \(0.40x=12\). Hence \(x=30\) ounces.|设最初有 \(x\) 盎司，则 \(0.40x=12\)，所以 \(x=30\) 盎司。')
}


def rehearsal_key(page, issue):
    from sat11_reteach import origin
    n = origin(page)
    if n in (4, 5, 30):
        if issue in ('distribution', 'expand'): return 'expand'
        if issue in ('scale', 'fraction'): return 'fraction'
        if issue in ('coefficient', 'arithmetic'): return 'copies'
        if issue == 'terms': return 'terms'
        if issue in ('unequal-change', 'one-side', 'balance'): return 'balance'
    return {1:'identity',2:'balance',3:'balance',4:'copies',5:'balance',6:'classify',
            7:'classify',8:'expand',9:'classify',11:'classify',13:'time',14:'time',
            16:'base',18:'classify',19:'identity',21:'fraction',23:'classify',
            25:'distance',27:'share',29:'classify',30:'expand'}[n]


def rehearse(index, message, ctx, lang, classify):
    key = rehearsal_key(index,ctx.get('issue'))
    card = REHEARSE[key]
    stage = ctx['rehearse']
    tr = lambda text: _local(text,lang)
    line = '=' in card.expected
    packet = dict(ok=True, source='reviewed', target=key, title=tr(card.title),
                  format='equation' if line else 'number', ask=tr(card.ask), task=tr(card.task))
    if stage == 'begin':
        return dict(packet, stage='describe')
    if stage == 'describe':
        # The model may suggest a counterexample. Never ask it to approve
        # student reasoning or display any of its prose, even on a match.
        q = _clean(message)
        unclear = (_HELP.fullmatch(q) or len(q)<3 or
                   re.search(r'^(i (?:do not|don.t) know|no idea|不懂|还是不会|随便|不知道|直接给答案)',q))
        # Short, unambiguous misconceptions take priority. A small local
        # model can miss the scope of 只 in "我只给左边加数".
        one_side = key == 'balance' and re.search(
            r'^(?:我(?:觉得)?|应该|可以)?只(?:给|在|改|动|加|减)?(?:左|右)边|'
            r'^(?:(?:i|we) (?:can |should )?)?(?:chang(?:e|ed) |add .{1,16} to )?only (?:the )?(?:left|right)\b', q)
        one_term = key == 'expand' and re.search(
            r'^(?:我|应该|可以)?只(?:给|让|乘)?(?:x|第一项)|'
            r'^(?:multiply )?only (?:x|the first term)\b', q)
        if unclear or one_side or one_term:
            return dict(packet,stage='describe',reply=tr(card.contrast))
        code, source = classify(card, message)
        if code in ('1', '2'):
            packet['source'] = source
        # A negative classification can be noisy. When the learner already
        # mentions distributing to every term, let the math probe decide.
        mentions_both = key == 'expand' and re.search(
            r'\b(?:each|both|every|all) (?:terms?|parts?)\b|每(?:一)?项|两项都', q)
        if (code == '2' and not mentions_both) or (code != '1' and re.search(
                r'only (the )?(left|right)|只[改加减动](?:左|右)边|(?:只|就)乘第一项|multiply only the first|'
                r'(?:must be|只能是|必须是) (?:0|zero)|(?:x|𝑥)只能是0', q)):
            return dict(packet,stage='describe',reply=tr(card.contrast))
        return dict(packet,stage='show',reply=tr(
            'Test that reasoning with different numbers. Only the math in this example will be checked.|换一组数来验证你的思路。这里只核对新例子的数学结果。'))
    if stage == 'hint':
        return dict(packet,stage='show',reply=tr(card.clue))
    ok, feedback = False, tr(card.clue)
    if line:
        from sat11_steps import _Parser, _Unsupported
        try:
            parser = _Parser(message, learner=True)
            a, b = parser.equation()
            left, right = _Parser(card.expected).equation()
            pair = lambda u,v: (u.a,u.b,v.a,v.b)
            # A learner may swap sides. Also require the specified move,
            # e.g. the correct root alone cannot demonstrate expansion.
            ok = pair(a,b) in (pair(left,right),pair(right,left))
            if key == 'expand' and '(' in parser.tokens:
                ok = False
                feedback = tr('Multiply out the group. Write the result without parentheses.|把括号展开，结果里不要留下括号。')
            elif not ok and a.a != b.a and (b.b-a.b)/(a.a-b.a) == (right.b-left.b)/(left.a-right.a):
                feedback = tr('The solution is the same. Can you show just the requested move?|这个方程的解相同。能只写题目要求的那一步吗？')
            elif not ok and key == 'balance' and pair(a,b) == (3,0,0,7):
                feedback = tr(r'You added 4 on the left but subtracted 4 on the right. What is \(11+4\)?|你在左边加了 4，右边却减了 4。\(11+4\) 是多少？')
            elif not ok and key == 'expand' and pair(a,b) == (8,-3,0,20):
                feedback = tr(r'You multiplied \(2x\) by 4. How many copies of \(-3\) are there?|你已经把 \(2x\) 乘了 4。还有几份 \(-3\)？')
            elif not ok and key == 'terms' and pair(a,b) == (10,1,0,17):
                feedback = tr(r'The right side lost \(3x\). Did the left side gain or lose those three copies?|右边拿走了 \(3x\)。你给左边加了三份，还是减去了三份？')
            elif not ok and key == 'copies' and pair(a,b) == (1,0,0,32):
                feedback = tr(r'Subtracting 4 would undo \(x+4\). What operation undoes \(4x\)?|减去 4 能还原 \(x+4\)。什么运算能还原 \(4x\)？')
            elif not ok and (a.a,a.b)==(left.a,left.b):
                feedback = tr('Your left side matches. Check the right side.|左边已经符合要求，再检查右边。')
        except _Unsupported:
            feedback = tr('Write one equation in x. Use / for division.|请写一个含 x 的等式，除法用 / 表示。')
    else:
        raw = message.lower().translate(_MARK).strip()
        allowed = {'identity':'b','classify':'b','time':'t','distance':'x','share':'x'}.get(key)
        if allowed:
            raw = re.sub(r'^'+allowed+r'\s*=\s*','',raw)
        if re.fullmatch(r'[+-]?(?:\d{1,8}(?:\.\d{1,8})?|\d{1,8}\s*/\s*\d{1,8})',raw):
            try:
                number=Fraction(re.sub(r'\s+', '', raw))
                ok = (number != 7) if card.expected=='not7' else number==Fraction(card.expected)
                details = {
                    ('identity',-4): 'The constant inside the parentheses still needs the outside factor.|括号里的常数也要乘括号外的数。',
                    ('classify',7): 'That makes the expressions identical. Which constant could you change?|这样两边就完全一样了。你可以把常数换成什么数？',
                    ('time',3): 'That is the length of the final interval. What did the clock read when that interval began?|这是最后一段的时长。这段开始时，时钟读数是多少？',
                    ('base',45): 'That is what the buyer pays. What is the difference from the price before the coupon?|这是买家支付的金额。它和用券前的价格差了多少？',
                    ('share',12): 'That is what the two friends keep. What percentage of the original is that?|这是两人合起来留下的量。它占原来总量的百分之几？',
                    ('distance',7): 'That is one of the two positions. Which position is negative?|这是其中一个位置。哪个位置是负数？'
                }
                if (key,number) in details:
                    feedback = tr(details[key,number])
            except (ValueError,ZeroDivisionError):
                pass
        else:
            feedback = tr('Enter a single number or fraction. Leave out the units.|只填一个数或分数，不用写单位。')
    if ok:
        return dict(packet, stage='checked', reply=tr(card.model))
    return dict(packet, stage='show', reply=feedback)
