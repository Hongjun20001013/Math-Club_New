"""Small, reviewed follow-ups for a learner who cannot yet use a hint.
One idea, a simpler task, two distinct alternatives and a short justification.
No messages, answers or personal identifiers are persisted here.
"""
import re

# Page pairs refer to one source question. The following lesson page works it out.
def origin(page):
    return page - 1 if page in (10, 12, 15, 17, 20, 22, 24, 26, 28) else page


def stuck(text):
    return bool(re.search(
        r"还是不|还没懂|还不明白|再说一遍|卡在这里|能不能换个|看不懂|听不懂|换个例子|再简单|拆小|慢一点|再讲|没明白|没听懂|更简单|"
        r"still (?:don.t|can.t|confused|lost|stuck|unsure|not sure|not getting)|(?:i.m|i am) (?:confused|stuck)|say it another way|another example|(?:slow|break).*down|simpler|smaller step|explain again",
        text, re.I))


# Local assertions that a topic classifier can confuse with a nearby skill.
# Numbers here are from the *original* problem, never injected into variants.
_CUES = {
 1: r"消.*0|消.*零|only.*zero|x\s*=\s*0",
 2: r"什么叫解|解是|从哪|先学|start|what.*solution",
 3: r"左边|右边|both sides|one side",
 4: r"代|放回|substitut|plug|try.*2",
 5: r"移项|移到|9\s*[-−]\s*5|9\s*减|2\s*x\s*=\s*4|same.*sides",
 6: r"消|2\s*=\s*2|无解|disappear|no solutions?",
 7: r"重合|平行|同一条|coincide|parallel|same line",
 8: r"48|前面的|outer|outside",
 9: r"28|抄|系数|copy|coefficient",
 11: r"b.*5|must|反例|一定",
 13: r"多久|总共|还要|additional|total",
 14: r"(?<!\d)7\s*个?小时|七.*小时|(?<!\d)7\s*h|seven hours",
 16: r"加.*来|相加|折扣.*加|add.*(?:discount|percent)|60\s*[%％]",
 18: r"消|零|没有|vanish|zero|x\s*=\s*0",
 19: r"(?<!\d)31(?!\d)",
 21: r"14\s*/\s*81|除以?了?\s*3|divide.*3|14\s*/\s*27",
 23: r"负|减号|negative|minus|-\s*3",
 25: r"负|代回|[-−]\s*1|negative|positive",
 27: r"0[.]8|1[.]6",
 29: r"除|系数|zero|divid|a\s*[-−]\s*c",
 30: r"展开|括号|expand|distribut|6x\s*-\s*1",
}

# A concrete response to a likely misconception, then a different, smaller task.
# All bilingual fields use English | Chinese. Shared TeX fields omit the delimiter.
_CARDS = {
1: ('identity',
 r'Canceling \(x\) removes the condition on it when the remaining statement is true. Test a nonzero value.|消掉 \(x\) 后如果剩下的等式恒成立，就没有限制 \(x\) 的条件了。先试一个非零的数。',
 r'Try \(x=1\). Compare \(2(1+3)\) with \(2(1)+6\).|把 \(x=1\) 代入，比较 \(2(1+3)\) 和 \(2(1)+6\)。',
 'Which values do you get?|两边分别等于多少？',r'\(8,\ 8\)',r'\(8,\ 6\)',
 r'One nonzero solution already disproves “only zero.” Expansion shows equality for every input.|找到一个非零的解就能推翻“只有零”。展开括号还能证明两个式子总相等。'),
2: ('check',
 r'A solution is a number that makes both sides equal. Start on page 4 by testing a number.|能让等号两边相等的数就是解。建议先从第 4 页代入一个数开始。',
 r'Use a box instead of a letter. The whole left side must add up to five.|先把字母换成一个空格。左边加完要等于五。',
 r'What goes in \(\square + 2 = 5\)?|在 \(\square + 2 = 5\) 中填几？',r'\(3\)',r'\(7\)',
 r'\(3+2=5\). A letter simply names the missing number.|因为 \(3+2=5\)。用字母就可以给这个空格里的数起个名字。'),
3: ('balance',
 r'If two equal pans receive unequal weights, their balance changes.|天平两边原来一样重。只给一边加砝码，天平会倾斜。',
 r'Start with 4 on each side. Add 1 to the left.|两边各放 4 克，左边再加 1 克。',
 'What must the right pan weigh now?|要恢复平衡，右边现在应该有几克？',r'\(5\)',r'\(4\)',
 r'Only the same change on each side preserves the balance.|左右两边都增加同样的重量，天平才会继续平衡。'),
4: ('check',
 r'Testing a number means replacing every \(x\) with that number and comparing both sides.|代入就是把每个 \(x\) 都换成同一个数，再比较左右两边。',
 r'First evaluate the product, then add four. Leave the right side alone.|先算乘法，再加四。右边的数不用动。',
 r'What is \(3(2)+4\)?|\(3(2)+4\) 等于几？',r'\(10\)',r'\(13\)',
 r'Ten falls short of thirteen. The next integer increases the left side by three.|十比十三少三。把代入的整数增加一，左边会增加三。'),
5: ('balance',
 r'To undo \(-5\), add \(5\) on the left. The right side must gain the same amount.|左边要抵消 \(-5\)，就要加 \(5\)。右边也要增加相同的量。',
 r'Imagine taking five coins away and ending up with nine. To go backward, put the coins back.|假如拿走五枚硬币以后还剩九枚。要倒着推，就把拿走的硬币放回去。',
 r'Which expression recovers the earlier amount?|哪个算式能还原之前的数量？',r'\(9+5\)',r'\(9-5\)',
 r'That amount represents two copies of \(x\). Write the new equality, then divide both sides by two.|这个数代表两份 \(x\)。先写出新的等式，再把两边都除以二。'),
6: ('cancel',
 r'Once \(x\) disappears, read the statement. A true statement allows all inputs. A false one allows none.|消掉 \(x\) 后读一读剩下的等式。永远成立就允许所有值，永远不成立就一个值也不行。',
 r'Imagine replacing \(x\) by \(100\). A line with no \(x\) in it cannot change.|想象把 \(x\) 换成 \(100\)。式子里已经没有 \(x\)，剩下的数字不会变。',
 r'Which statement remains true?|哪一句依然成立？',r'\(2=2\)',r'\(2=5\)',
 r'When \(2=2\) is all that remains, every input works.|如果最后只剩 \(2=2\)，任何输入都成立。'),
7: ('slope',
 r'Equal slopes mean the vertical gap never changes. Check the heights at zero to distinguish two separate lines from one shared line.|斜率相同，竖直间距就不变。比较横坐标为零时的高度，才能区分两条平行线和一条重合的线。',
 r'Both lines start at height 3 and rise 2 for each step right.|两条线起点高度都是 3，向右走一步也都升高 2。',
 'How many points do they share?|它们共享几个点？','All their points|所有点','None|没有',
 'The initial gap is zero and stays zero. Every input is a solution.|起点的间距为零，之后也一直为零，每个输入都是解。'),
8: ('expand',
 r'The outside \(3\) multiplies both \(kx\) and \(13\). Compare the complete coefficient of \(x\).|外面的 \(3\) 要乘到 \(kx\) 和 \(13\) 两项。比较 \(x\) 前完整的系数。',
 r'Write \(3(kx)\) as three copies of the same term.|把 \(3(kx)\) 想成三个相同的项相加。',
 r'What multiplies \(x\) in \(kx+kx+kx\)?|\(kx+kx+kx\) 中，\(x\) 的系数是多少？',r'\(3k\)',r'\(k\)',
 r'Match \(3k\) with the right coefficient, then divide by three to isolate \(k\).|拿 \(3k\) 去匹配右边的系数，再除以三才能求出 \(k\)。'),
9: ('coefficient',
 r'The right coefficient matches \(2k\), because \(2\) multiplies the parentheses. You still need one copy of \(k\).|括号外还有因数 \(2\)，右边的系数对应的是 \(2k\)。要求的是其中一份 \(k\)。',
 r'Try a simpler coefficient. Two equal portions together make \(-8\).|把分数暂时换成整数。两份相同的量合起来是 \(-8\)。',
 r'If \(2p=-8\), what is one \(p\)?|若 \(2p=-8\)，一份 \(p\) 是多少？',r'\(-4\)',r'\(-16\)',
 r'Dividing by two keeps the negative sign and halves the magnitude.|除以二会保留负号，绝对值减半。'),
11: ('counter',
 r'“Must” means every allowed pair has to satisfy it. Try \(a=9,b=0\) and check whether the original equation can still have no solution.|“一定”要求每一组符合题设的数都成立。试试 \(a=9,b=0\)，看看原方程是否仍然无解。',
 r'For this pair, the right side is \(9x+0\). Remove \(9x\) from both sides.|代入这组数，右边是 \(9x+0\)。把两边的 \(9x\) 都去掉。',
 r'Can \(5=0\) ever be true?|\(5=0\) 有可能成立吗？','No|不可能','Yes, if x is zero|当 x 为零时可以',
 r'This pair gives no solution even though \(b\) is not five. One counterexample is enough.|这组数满足无解，但 \(b\) 不是五。一个反例足够推翻“必须”。'),
13: ('time',
 'Total time begins at the starting point. Additional time begins at the later reading.|总时长从最初出发算，额外用时从后一次读数算。',
 'Start at noon. At 1 pm, there are two hours left.|中午十二点开始，到下午一点还要两小时。',
 'How long in all?|一共要多久？','3 hours|3 小时','2 hours|2 小时',
 'Include the first hour as well as the two hours left.|先经过一小时，又用了两小时。'),
14: ('time',
 r'Seven hours measures the interval from \(19{,}350\) to \(12{,}840\). The question starts the clock at \(24{,}000\).|七小时算的是从 \(19{,}350\) 到 \(12{,}840\) 的这段。题目的起点是 \(24{,}000\)。',
 r'Draw three marks. Label them start, first reading and finish. The first interval still counts.|画三个点，依次写上起点、第一次读数和终点。别漏掉第一段。',
 r'At \(19{,}350\), how many hours have already passed?|读数为 \(19{,}350\) 时已经过去了多少小时？',r'\(5\)',r'\(0\)',
 'Add the time already spent to the extra time.|总时间要把已经过去的时间和后来又用的时间加起来。'),
16: ('base',
 r'The second percentage acts on the reduced price. Start with \(\$100\) and take \(40\%\) off.|第二次折扣按第一次折后的价格计算。假设原价为 100 美元，先降价 \(40\%\)。',
 r'Think of five equal piles of \(\$12\). The new price is \(\$60\). One pile is \(20\%\) of that amount.|把折后的 60 美元分成五堆，每堆 12 美元。\(20\%\) 就是其中一堆。',
 r'Which price is the second discount based on?|第二次降价按哪个价格算？',r'\(\$60\)',r'\(\$100\)',
 r'Take one fifth of the current price away. The saving is smaller than \(\$20\).|减掉现价的五分之一，这次省下的钱就少于 20 美元。'),
18: ('cancel',
 r'Subtracting the same \(4x\) leaves \(6=8\). The letter disappeared because the terms matched, not because it had a particular value.|两边同时减去 \(4x\)，只剩 \(6=8\)。字母消失是因为两项相同，不能据此推出字母等于零。',
 r'Check the claim by actually substituting \(x=0\).|把猜测的 \(x=0\) 真的代回去。',
 r'Do the two sides agree at zero?|代入零以后两边相等吗？','No|不相等','Yes|相等',
 r'The difference stays two for every input. Nothing can close it.|无论选哪个数，两边始终相差二。'),
19: ('fraction',
 r'Look at the label on the quantity. The number \(31\) describes \(s/13\). You still need the whole \(s\).|看看数的前面写了什么。\(31\) 对应的是 \(s/13\)，题目求的是整个 \(s\)。',
 r'Imagine equal packets. If one thirteenth fills one packet, the whole fills thirteen packets.|把总数平均分成十三袋。一袋是总数的十三分之一，求总数要把十三袋合起来。',
 r'If \(v/3=5\), how do you recover \(v\)?|若 \(v/3=5\)，怎样求 \(v\)？',r'\(5\times3\)',r'\(5\div3\)',
 'Multiplication undoes division. Use the actual number of packets in your problem.|乘法可以抵消除法。回原题看一共有几袋。'),
21: ('fraction',
 r'The outside third already divided \(b\) by three. Undo that division before comparing your answer.|外面的三分之一已经把 \(b\) 除以三了。接下来要抵消这次除法。',
 r'Think of one third as one of three equal pieces. Rebuild the whole from those pieces.|把三分之一看成三份中的一份。求总量要把三份合起来。',
 r'If one third is \(2\), what is the whole?|若三分之一是 \(2\)，总量是多少？',r'\(6\)',r'\(\frac23\)',
 r'The whole is three copies of the part. Multiply both sides of the coefficient equation by three.|总量是一份的三倍。把系数等式的两边都乘以三。'),
23: ('negative',
 r'The left constant is \(-b\). Insert a negative value in parentheses before simplifying.|左边的常数项是 \(-b\)。代入负数时先加括号，再处理外面的负号。',
 r'On a number line, the outside minus asks for the reflection across zero.|在数轴上，外面的负号表示把点关于零反射。',
 r'Where does \(-2\) land after reflection?|把 \(-2\) 关于零反射，落在哪里？',r'\(2\)',r'\(-2\)',
 'The distance from zero stays the same and the sign changes.|到零的距离不变，方向相反。'),
25: ('distance',
 r'A negative root can satisfy the equation. There is one extra condition in the question. It asks for a positive position.|负数也能满足原方程。题目还多了一个限制，要求的是正的位置。',
 r'The two positions are equally far from the center. Imagine a smaller distance first.|两个位置到中心一样远。先用一个小一点的距离试试。',
 r'Which positive point is 3 units from 2?|到 \(2\) 的距离为 \(3\) 的正数是哪个？',r'\(5\)',r'\(-1\)',
 r'Both positions satisfy the distance. The sign condition keeps only one.|两个位置都满足距离条件，正负限制会再筛掉一个。'),
27: ('split',
 r'The expression \(0.8x-1.6\) measures everything in the bowl. The question asks how much one person takes home.|式子 \(0.8x-1.6\) 表示整碗剩下的量，题目要求一个人带走的量。',
 r'Picture the leftovers in two equal bags. Keep just one bag.|想象把剩下的东西平均装成两袋。只拿走一袋。',
 'If 8 pounds remain, how much goes in each bag?|若还剩 8 磅，每袋装几磅？','4 pounds|4 磅','8 pounds|8 磅',
 'Divide every term in the leftover amount by two.|把剩余量表达式中的每一项都除以二。'),
29: ('cancel',
 r'Dividing by \(a-c\) is valid only when it is nonzero. Check the case \(a=c\) separately.|只有 \(a-c\ne0\) 时才能除以它。需要把 \(a=c\) 单独拿出来检查。',
 r'Try \(a=4\) and \(c=4\). The coefficient becomes \(4-4\).|先试 \(a=4,c=4\)。系数变成了 \(4-4\)。',
 r'Can you divide by that number?|能除以这个数吗？','No|不能','Yes|能',
 r'At zero coefficient, compare the constants to distinguish no solutions from all inputs.|系数为零时，比较常数项才能判断无解还是恒成立。'),
30: ('expand',
 r'Mark the minus sign together with the \(1\). The outside factor acts on both terms.|把负号和 \(1\) 圈在一起。外面的因数要乘到两项。',
 r'Write three copies of the parentheses. Count only their constant parts.|把括号里的内容写三遍，只数其中的常数项。',
 r'What is \((-1)+(-1)+(-1)\)?|\((-1)+(-1)+(-1)\) 是多少？',r'\(-3\)',r'\(-1\)',
 r'Each copy contributes a negative one. Put that total next to the variable term.|每一份都有一个负一。把常数项的和写回含未知数的项旁边。')
}


def targeted(page, question, ctx, lang, prior):
    n = origin(page)
    if not isinstance(ctx, dict) or ctx.get('variant') or n not in _CARDS:
        return None
    retry = ctx.get('turn') is True and stuck(question)
    candidates = _BRANCHES.get(n, ())
    priority = _STAGE.get(n, ())
    order = (*priority, *(i for i in range(len(candidates)) if i not in priority))
    branch = next((j for j in order if re.search(candidates[j][0], question.lower())), None)
    # An explicit new mathematical question outranks a stale branch id.
    if retry and branch is not None and prior and candidates[branch][1][0] != prior:
        retry = False
    if retry and type(ctx.get("branch")) is int and 0 <= ctx["branch"] < len(_BRANCHES.get(n,())):
        if not prior or candidates[ctx["branch"]][1][0] == prior:
            branch = ctx["branch"]
    if retry and branch is None and prior and _CARDS[n][0] != prior:
        branch = next((j for j,(_,lesson) in enumerate(candidates) if lesson[0] == prior), None)
    if not retry and branch is None and not re.search(_CUES[n], question.lower()):
        return None
    specific = _BRANCHES[n][branch][1] if branch is not None else _CARDS[n]
    topic, idea, smaller, prompt, correct, other, why = specific
    def t(pair):
        return pair.split('|')[-1 if lang == 2 else 0]
    if retry:
        # On a second request, keep the current topic instead of returning the
        # exact same yes/no question. The client can open the assisted exercise.
        return dict(topic=topic, branch=branch, reply=t(smaller), smaller=True,
                    probe=dict(q=t(prompt), options=[t(correct), t(other)], why=t(why)))
    feedback = dict(topic=topic, branch=branch, reply=t(idea))
    probe = first_check(n,branch,lang)
    if probe:
        feedback["probe"] = probe
    return feedback

# Distinguish adjacent ideas on a page before falling back to a broad skill.
# Each diagnostic also has a page-specific example for a second request.
_BRANCHES = {
 5: [(r'一半|对半|除以?二|先除|halve|halving|divid.*(?:two|2)', (
 'balance',r'You may divide first. Divide the entire left side, \((2x-5)/2\), and the entire right side, \(9/2\). What happens to the constant?|可以先除。把整个左边写成 \((2x-5)/2\)，整个右边写成 \(9/2\)。左边的常数项也要除以二。',
 r'Imagine splitting both the income and the expense between two friends.|两个人平分收入和支出，每一个金额都要平分。',
 r'Which expression is half of \(2x-6\)?|\(2x-6\) 的一半是哪个式子？',r'\(x-3\)',r'\(x-6\)',
 r'Dividing the sum divides each term.|整体除以二，两项都要除以二。'))],
 8: [(r'why.*(?:coefficient|cancel|slope|x)|为什么.*(?:系数|前面|抵消|斜率)|为何.*x|盯着',(
 'coefficient',r'If any nonzero multiple of \(x\) survives, you can divide and find one solution. To have none, make the two coefficients match, then check that the constants differ.|只要合并后 \(x\) 的系数不为零，就可以用除法求出一个解。要无解，先让两边的系数相同，再检查常数项不同。',
 r'Compare a line you can solve by division with a statement that is impossible.|比较一句能用除法求解的等式和一句永远不可能成立的等式。',
 r'Which has no solution?|哪个无解？',r'\(0x=4\)',r'\(2x=4\)',
 r'Zero times any number stays zero.|零乘任何数都等于零。'))],
 9: [(r'(?:常数|条件|given|bound|bigger|greater|larger|strict|assum|不等|范围|大于|反向|反转|变号|n\s*>|n的|n有)',(
 'inequality',r'The bound controls the constants. An identity would need \(-2n=-36/19\). Can the required \(n\) satisfy \(n>1\)?|条件用来检查常数项。若两边恒等，就要有 \(-2n=-36/19\)。所需的 \(n\) 能满足 \(n>1\) 吗？',
 r'On the number line, compare \(-36/19\) with \(-38/19=-2\).|把 \(-2\) 写成 \(-38/19\)，再和 \(-36/19\) 在数轴上比较。',
 r'Which is farther left?|哪个更靠左？',r'\(-38/19\)',r'\(-36/19\)',
 r'Since \(n>1\), the left constant is even farther left than \(-2\).|由于 \(n>1\)，左边的常数甚至比 \(-2\) 更靠左。'))],
 11:[(r'碰巧|可以.*勾|一组|可能|必须|第二句|选上|always|sometimes|one (?:pair|case|example)|happen|possible|enough',(
 'counter',r'One example shows the claim can work. To test whether it must work, try \(a=9,b=0\). Does the equation still have no solution when statement II fails?|一组数只能说明有可能。要检验是否必须，试试 \(a=9,b=0\)。第二句话不成立时，原方程还能无解吗？',
 r'To disprove “every cat is black,” look for one cat of a different color.|要反驳“每只猫都是黑色的”，试着找一只别的颜色的猫。',
 'Which observation disproves the claim?|哪个观察能推翻这个说法？','One white cat|一只白猫','Several black cats|几只黑猫',
 'A counterexample must still qualify as a cat, just as our pair must still give no solution.|反例必须仍然是猫，同理这组数也必须仍然使原方程无解。'))],
 14:[(r'stopwatch|second reading|start.*clock|before that|in all|additional|counts?|start.*time|总时间|从.*开始|前面.*算|计时|之前|最初',(
 'time',r'The total starts at \(24{,}000\). Your stopwatch at the second reading missed the first five hours. Which two intervals belong together?|总时间从 \(24{,}000\) 开始算。在第二个读数才开始计时会漏掉前五小时。要把哪两段接起来？',
 r'Imagine you start a watch five hours late. Your watch measures only the last stretch.|想象你的秒表晚开了五小时，它只记录了最后一段。',
 'How do you correct the stopwatch time?|怎样修正秒表上的时间？','Add 5 hours|加 5 小时','Subtract 5 hours|减 5 小时',
 'The two intervals are consecutive. Add them.|两段时间首尾相接，应该相加。'))],
 16:[(r'十四万|买价|成交|付.*钱|表里|租金|买家|房价|price paid|paid price|paid amount|buyer|rent|140[ ,]?000|listed',(
 'reverse',r'The table gives the amount paid, \(\$140{,}000\), after both reductions. The starting price must be larger. What fraction of it did the buyer pay?|表里的 14 万美元是两次降价之后的实付金额。最初的价格更高。想一想，买家最后付了原价的几成？',
 r'If you pay half price, the price tag must be larger than your receipt.|假设只付半价，原标价就要比小票上的金额更大。',
 r'You paid 50% of the price. How do you recover the original?|支付了原价的 50%，怎样还原原价？',r'\(\div 0.5\)',r'\(\times 0.5\)',
 'Dividing by a positive number below one makes the amount larger.|除以一个小于一的正数，结果会变大。'))],
 19:[(r'(?:put in|test|try|substitut|when|输入|代入|取).*(?:0|zero|零)|drift|rise|rate of change|斜率|变化量',(
 'identity',r'At zero you compare constants. For the expressions to stay together, they must also change at the same rate. Compare the two coefficients of \(x\).|代入零只比较了常数。要让两个式子一直相等，变化速度也得相同。比较两边 \(x\) 的系数。',
 r'Check how far each side moves when the input goes from zero to one.|从零走到一，看看左右各增加多少。',
 r'Which pair stays equal for every input?|哪一组对所有输入都相等？',r'\(3x+2,\ 2+3x\)',r'\(3x+2,\ 4x+2\)',
 r'The rate and the starting value must both agree.|起点和变化速度都要一致。'))],
 21:[(r'每一项|尾巴|常数|没带|右边|三分之一|分母|multiply.*side|right side|constant|clear|every term|standalone',(
 'fraction',r'Multiply the whole right side by three, including its constant. Write \(3(14x/27+4/9)\) before distributing.|右边整个式子也要乘三，包括不带字母的常数项。先写成 \(3(14x/27+4/9)\)，再分配。',
 r'Imagine taking three copies of the right side. Each copy contributes its constant.|把右边写三遍，每一遍都有一个常数项。',
 r'What does the constant \(4/9\) become?|原来的常数项 \(4/9\) 会变成多少？',r'\(12/9\)',r'\(4/9\)',
 'The multiplier applies to every term inside the parentheses.|括号里的每一项都要乘同一个因数。'))],
 25:[(r'里面|内部|竖线.*(?:正|大于|零|负)|inside|inner|positive.*mean',(
 'distance',r'Positive describes \(x\), not the expression inside the bars. Try \(x=7\). What sign does \(5-x\) have? Keep both branches before filtering.|题目要求 \(x\) 为正。试试 \(x=7\)，此时 \(5-x\) 是什么符号？先求出两个位置，再筛选正的 \(x\)。',
 r'Take a positive number just above five, such as six.|取一个比五大一点的正数，比如六。',
 r'What is \(5-6\)?|\(5-6\) 是多少？',r'\(-1\)',r'\(1\)',
 'A positive input can give a negative difference inside the bars.|输入的数是正数，绝对值符号里的差仍然可以是负数。'))],
 27:[(r'per person|take.home|equally|one (?:share|bag)|each person|just joey|一人|每人|平分|每个',(
 'split',r'The full remainder fills the bowl. Two people share it equally. Divide the whole remainder, including its constant term, by two.|剩余量代表整碗。两个人平分，要把整个剩余量除以二，包括常数项。',
 r'Imagine separating eight pounds into two equal bags.|想象把八磅平均装进两只袋子。',
 r'How much goes in each bag?|每袋有几磅？',r'\(4\)',r'\(8\)',
 'One bag represents one share.|一袋就代表一个人的份额。'))],
}

# Extra alternatives for algebraically different moves that share vocabulary.
_BRANCHES[5].insert(0,(r'2\s*x\s*(?:=|equals?|是|等于)\s*14|减去?\s*[2二两]|两份|subtract.*(?:2|two)|take (?:2|two) away|two copies',(
 'check',r'\(2x\) means two copies of \(x\). Subtracting two would undo \(x+2\). To get one copy from two equal copies, split both sides into two equal parts.|这里的 \(2x\) 表示两份 \(x\)。减二能抵消的是 \(x+2\) 中的加二。要从两份得到一份，就把等号两边同时平分。',
 r'Imagine two identical bags with ten coins altogether. You want the coins in one bag.|两只一样的袋子一共装了十枚硬币。想知道一袋多少枚。',
 'Which calculation gives one bag?|哪个算式表示一袋的数量？',r'\(10\div2\)',r'\(10-2\)',
 r'Two identical bags mean multiplication by two. Division reverses it.|两袋一样多相当于乘二，反过来要除以二。')))
_BRANCHES[9].insert(0,(r'拆开|前面.*2|2kx|两项|展开|distribut|parenthes|expand|twice|outside factor',(
 'coefficient',r'The outside 2 multiplies the entire group \(kx-n\). Write the group twice. How many minus signs on copies of \(n\) do you see?|外面的 2 要乘括号内的两项。把 \(kx-n\) 写两遍，你一共看见几份 \(-n\)？',
 r'Cover up \(kx\) for now. Combine the two negative terms.|先用手遮住 \(kx\)，只合并两个负的项。',
 r'What is \(-n-n\)?|\(-n-n\) 等于什么？',r'\(-2n\)',r'\(-n\)',
 r'Both copies contribute a negative term.|两份里面各有一个负的项。')))
_BRANCHES[25].insert(0,(r'替换|代替|两次|重复|记成|换元|用.*字母|both.*(?:bars|them)|copy|copies|repeat|one letter|replace|substitut.*[uv]',(
 'rename',r'The bars enclose exactly the same expression both times. Name it \(u=\lvert 5-x\rvert\). Now write \(3u=42-4u\). Which operation collects the copies on one side?'+r'|两处绝对值完全相同，可以用同一个字母 \(u\) 表示。先写成 \(3u=42-4u\)。怎样把含 \(u\) 的项合在一起？',
 r'Call each copy a box. Move four boxes to the side with three boxes by adding four to both sides.|把每一份画成一个盒子。两边都加四个盒子。',
 r'What is \(3u+4u\)?|\(3u+4u\) 等于什么？',r'\(7u\)',r'\(-u\)',
 r'Remember to return to the distance equation after finding \(u\).|求出 \(u\) 以后还要回到距离方程。')))
_BRANCHES[27].insert(0,(r'总量|总共|合起来|两人带来|乔伊|马特|带来|合计|fewer|brought|combined|bring|both bags|started with',(
 'total',r'\(x-4\) describes only what Matt brought. Joey’s own bag weighs \(x\) pounds. Add the two amounts before applying a percentage.|式子 \(x-4\) 只代表 Matt 带来的那一袋。Joey 还有自己带来的 \(x\) 磅。先把两份相加，再考虑吃掉的比例。',
 r'If Joey brings ten pounds, Matt brings six. Put both bags into the bowl.|假设 Joey 带了十磅，Matt 带了六磅。把两袋都倒进碗里。',
 'What is the starting total?|开始时一共多少磅？',r'\(16\)',r'\(6\)',
 r'Count both contributions before taking the fraction left.|先把两份都算进去，再求剩余的部分。')))

# Describe the mathematical roles on each page, rather than sending a generic
# classification task. Only the learner's question is variable text.
SCENARIOS = {
 13: ('The bin begins with 20000 bushels and loses 800 each hour. First check at hour 5. How much later will it reach 13600?',
      ('elapsed since the first check versus elapsed since the beginning','how much leaves the bin per hour','how to represent a decline from the initial amount')),
 5: ('2x - 5 = 9. Is the learner undoing -5, checking equality, or isolating one copy of x after 2x is known?',
     ('undo subtracting 5', 'action on both sides or dividing the whole expression', 'two copies of x, division by 2, substitution or checking a result')),
 9: ('2(kx-n) = (-28/15)x - 36/19. Need no solutions with n > 1.',
     ('expand and match both variable coefficients','role of the bound on n, sign change or unequal constants','undo multiplier and simplify fraction')),
 11: ('9x+5=a(x+b) must have no solution. Decide necessary statements.',
      ('whether one example proves a claim, counterexample','why the constant is ab','conditions for zero solutions or matching coefficients')),
 14: ('Corn decreases steadily from 24000 to 19350 in 5 hours. Asked for TOTAL time to 12840.',
      ('clock, interval, total versus extra hours','removed versus remaining, finding an hourly rate','building a model with starting corn and negative change')),
 16: ('A cash buyer paid $140000 after successive 40% and 20% discounts. Asked for original price.',
      ('updated price, multiplying percentages','work backward, amount paid vs original','purchase or monthly rent column')),
 19: ('(12x+28)/4-s/13=r(x-8) must be true for ALL x. Asked for s.',
      ('agreement at zero and same rate of change','expand both sides including the constant','isolating s, undoing fractions')),
 21: ('(bx+c)/3 = 14x/27 + 4/9, with c>3. Need no solution.',
      ('matching coefficient b/3','undoing a fraction or distributing to all terms','why c>3 guarantees unequal constants')),
 23: ('ax-b=3(2x+1). Choose parameters giving no solution.',
      ('negative or opposite of b','coefficient match and expansion','all real numbers versus none, compare constants')),
 25: ('3 abs(5-x) = 42 - 4 abs(5-x), positive x only.',
      ('two directions, filtering roots','replace repeated block with temporary variable and combine terms','check roots against the original')),
 27: ('Joey brings x, Matt brings 4 fewer. 60% eaten, leftover split equally.',
      ('final division into two portions','fraction remaining after consumption','starting amount in two bags before eating')),
}


def routing_menu(index, choices, fallback, variant):
    scenario = None if variant else SCENARIOS.get(origin(index))
    names = scenario[1] if scenario else [fallback[key][0] for key in choices]
    return (('Exercise: '+scenario[0]+'\n') if scenario else '') + '\n'.join(
        f'{i}. {label}' for i,label in enumerate(names,1))


def first_check(n,branch,lang):
    # Concept-specific probes are also offered when the learner chooses the
    # corresponding route from an alternate prompt.
    if branch is None:
        if n not in _FIRST:
            return None
        q,a,b,why = (v.split('|')[-1 if lang == 2 else 0] for v in _FIRST[n])
        return dict(q=q,options=[a,b],why=why)
    entry=_BRANCHES[n][branch][1]
    probes={
        (5,0):(r'What operation undoes multiplying by 2?|什么运算可以抵消乘以二？',r'\(\div2\)',r'\(-2\)'),
        (5,1):(r'Which term is half of \(-5\)?|\(-5\) 的一半是多少？',r'\(-5/2\)',r'\(-5\)'),
        (9,0):(r'Does 2 multiply the second term too?|第二项也要乘二吗？','Yes|要','No|不用'),
        (9,1):(r'What is \(-2n\) at \(n=2\)?|若 \(n=2\)，\(-2n\) 等于几？',r'\(-4\)',r'\(4\)'),
        (25,0):(r'Which operation cancels the \(-4u\) on the right?|怎样抵消右边的 \(-4u\)？',r'\(+4u\)',r'\(-4u\)'),
        (27,0):(r'Which expression includes both bags?|哪个式子包括两袋？',r'\(x+(x-4)\)',r'\(x-4\)'),
        (21,0):(r'Does the constant also get multiplied by three?|常数项也要乘三吗？','Yes|要','No|不用'),
    }
    probes.update(_STAGE_PROBES)
    if (n,branch) not in probes:
        return None
    def t(pair):return pair.split('|')[-1 if lang==2 else 0]
    q,a,b=probes[n,branch]
    return dict(q=t(q),options=[t(a),t(b)],why=t(entry[-1]))

# Bind the model's conceptual selection back to the displayed problem.
# This path takes no raw model text.
def selected_example(index,topic,lang):
    n=origin(index)
    branch={
        (5,'check'):0,(9,'inequality'):1,(11,'counter'):0,(14,'time'):0,
        (16,'reverse'):0,(19,'identity'):0,(21,'fraction'):0,
        (25,'rename'):0,(27,'total'):0,(27,'split'):1,
    }.get((n,topic))
    if branch is None:
        return {}
    text=_BRANCHES[n][branch][1][1]
    out=dict(reply=text.split('|')[lang-1],branch=branch)
    probe=first_check(n,branch,lang)
    if probe:
        out['probe']=probe
    return out

# Recognizable intermediate work is a stronger signal than isolated nouns.
# Keep the diagnostic, quick check and smaller example in the same context.
_STAGE = {}
_STAGE_PROBES = {}


def _stage(n, topic, pattern, idea, check, correct, other, simpler, again, yes, no, why):
    entry = (topic, idea, simpler, again, yes, no, why)
    branches = _BRANCHES.setdefault(n, [])
    i = len(branches)
    branches.append((pattern, entry))
    _STAGE.setdefault(n, []).append(i)
    _STAGE_PROBES[n, i] = (check, correct, other)


_stage(9,'coefficient',r'(?:match|same|equal).*(?:enough|just|nothing|more|next|sufficient|done)|(?:系数|斜率).*(?:一样|相等|相同|配平).*(?:就|还|够|一定)',
 r'Matching the coefficients removes the variable. Equal constants would make every input work. For no solution, how must \(-2n\) compare with \(-36/19\)?|系数相同只能消去变量。若常数也相等，所有输入都成立。要无解，\(-2n\) 和 \(-36/19\) 应该有什么关系？',
 'Which result rules out every input?|哪一种结果排除了所有输入？',r'\(2=3\)',r'\(2=2\)',
 'Imagine two identical stacks. Only one side has an extra coin.|两边的积木完全相同，只有一边多了一枚硬币。',
 'Can changing both stacks equally close the gap?|两边同时增减相同的积木，能消除差距吗？','No|不能','Yes|能',
 'Equal changes preserve a nonzero gap.|相同的变化不会消除原有的差距。')

_stage(11,'expand',r'ax\s*(?:\+|加|plus)|打开|展开|分配|漏乘|outside.*a\b|expand|distribut|a\s*\(\s*x',
 r'The factor \(a\) multiplies both terms. In \(a(x+b)=ax+ab\), which term should you compare with 5?|括号外的因数也要乘到常数项。先写 \(a(x+b)=ax+ab\)。你现在要拿哪一项和 5 比？',
 r'If \(a=3,b=2\), what is \(ab\)?|若 \(a=3,b=2\)，\(ab\) 等于几？','6','2',
 r'Write \(2(x+3)\) as \((x+3)+(x+3)\).|把 \(2(x+3)\) 写成 \((x+3)+(x+3)\)。',
 'What do the constant terms add up to?|常数项加起来是多少？','6','3',
 r'Each copy contributes a 3. Likewise, \(a\) multiplies \(b\) too.|两份各贡献一个 3。同理，\(a\) 也要乘到 \(b\)。')

_stage(14,'start',r'加号|减号|正数|建模|列式|写.*(?:式子|方程)|plus sign|positive rate|add or subtract|write.*(?:model|equation)|negative rate',
 r'The removal rate \(r\) is positive, but the stock falls. Start with \(24{,}000\) and take away \(rt\). Test your sign at 5 hours.|运出速度 \(r\) 是正数，仓里存量却在减少。经过 \(t\) 小时要从 \(24{,}000\) 里扣掉 \(rt\)。用 5 小时的读数检查符号。',
 'Which expression gives a smaller stock for positive time and rate?|时间和速度都为正，哪个式子会让存量变小？',r'\(24000-rt\)',r'\(24000+rt\)',
 'Start with 10 apples. Give away 2 each hour.|有 10 个苹果，每小时送出 2 个。',
 'How many remain after one hour?|一小时后还剩几个？','8','12',
 'A positive amount leaves, so subtract it from the stock.|送出的数量为正，存量要减去这个数。')

_stage(14,'rate',r'19[ ,]?350\s*(?:÷|/|divided|除)|3870|per hour|hourly rate|每小时.*(?:多少|求|怎么算)|减少量',
 r'The second reading is what remains. Find the amount removed by subtracting \(19{,}350\) from \(24{,}000\), then divide that change by the five hours.|第二次读数是剩余量。先用 \(24{,}000-19{,}350\) 求出运走的量，再除以 5 小时。',
 'How much corn was removed during the first five hours?|五小时内运出了多少？','4,650','19,350',
 'A full tank drops from 40 liters to 30 in two hours.|两小时内，水箱从 40 升降到了 30 升。',
 'How many liters flowed out each hour?|每小时流走多少升？','5','15',
 'Divide the change by the time interval.|用减少量除以对应时长。')

_stage(16,'reverse',r'(?:undo|back(?:ing)? up|add.*back|加回|还原|补回|倒推|退回|反推).*(?:cash|20|last|second|现金|二成|第二)|(?:cash|20|第二|现金).*(?:undo|back|加回|还原|补回|倒推)',
 r'The receipt is 80% of the price just before the cash deal. Adding 20% of the receipt uses a smaller base. Which operation undoes multiplication by \(0.8\)?|实付金额是现金折扣前价格的 80%。直接加回实付额的 20% 会少算。怎样抵消乘 \(0.8\)？',
 'How do you recover the price just before the last discount?|怎样找回最后一次折扣前的价格？',r'\(\div 0.8\)',r'\(\times 1.2\)',
 r'A price of \(\$100\) falls to \(\$80\). Add 20% of 80 back and you reach just 96.|100 元降到 80 元。加回 80 元的 20% 只能得到 96 元。',
 'Which calculation returns 100?|哪个算式能还原到 100？',r'\(80\div0.8\)',r'\(80+16\)',
 'Reconstruct the full price by dividing by the retained fraction.|用实付金额除以保留的比例，就能还原折前价格。')

_stage(19,'expand',r'12\s*x|28.*(?:4|four)|fraction bar|numerator|under.*bar|分数线|分子|除以.*4|分母.*4',
 r'The first bar covers both \(12x\) and \(28\). Split it into \(12x/4+28/4\). The separate term \(-s/13\) keeps its own denominator.|第一条分数线覆盖 \(12x\) 和 \(28\)，可以拆成 \(12x/4+28/4\)。后面的 \(-s/13\) 有自己的分母。',
 r'What is \(12x/4\)?|\(12x/4\) 等于什么？',r'\(3x\)',r'\(12x\)',
 'Four people split eight apples and four pears. A separate bill comes later.|四个人平分八个苹果和四个梨。另一笔账另外算。',
 'What does each person get?|每人分到什么？','2 apples and 1 pear|2 个苹果和 1 个梨','8 apples and 1 pear|8 个苹果和 1 个梨',
 'Divide every term above that bar by the denominator.|分数线上方的每一项都要除以分母。')

_stage(21,'cancel',r'c\s*(?:>|大于|比.*大|超过|greater|larger|is (?:more|greater)|/|除以)|九分之四|bound on c|restriction.*c',
 r'If \(c>3\), dividing by 3 gives \(c/3>1\). Where does \(4/9\) lie relative to 1? Could these constants ever be equal?|已知 \(c>3\)，两边除以 3 得 \(c/3>1\)。再看 \(4/9\) 在 1 的哪边。两个常数还能相等吗？',
 'Which is larger?|哪个更大？',r'\(1\)',r'\(4/9\)',
 'Imagine nine equal slices. Four slices make less than a whole pie.|把一个饼等分成九块，四块还不到一个完整的饼。',
 'Can four slices equal more than a whole pie?|四块能和超过一个饼的量相等吗？','No|不能','Yes|能',
 'These constants lie on opposite sides of one.|这两个常数在 1 的两侧。')

_stage(23,'coefficient',r'2\s*x|(?:a\s*(?:=|等于|equal)|系数).*(?:6|六)|expand|distribut|括号|展开',
 r'Start with the parentheses. The outside 3 multiplies both terms in \(2x+1\). Compare \(a\) with the coefficient of \(3(2x)\) before checking constants.|先检查括号。外面的 3 要乘到 \(2x+1\) 中的两项。先拿 \(a\) 和 \(3(2x)\) 的系数比较，再看常数。',
 r'What is \(3(2x)\)?|\(3(2x)\) 等于什么？',r'\(6x\)',r'\(2x\)',
 r'Write \(2x+2x+2x\). Count the copies of \(x\).|写成 \(2x+2x+2x\)。数一数有几份 \(x\)。',
 'How many copies?|一共几份？','6','2',
 'Multiply before comparing coefficients. Equal coefficients still require a constant check.|先乘再比较系数。系数相等后还要检查常数。')

_stage(25,'distance',r'数轴|从.*数.*格|中心|number line|center|centre|distance from',
 r'The distance \(\lvert5-x\rvert\) starts at 5. Mark 5, then move six units in each direction. Which point meets the sign condition?|把 5 标在数轴上，\(\lvert5-x\rvert\) 表示到 5 的距离。从 5 向两边各数六格。哪个位置符合题目的正负要求？',
 'Which point is the center?|中心是哪个点？','5','0',
 'Try a smaller distance of two from the same center.|中心不变，先走两格。',
 'Which two points result?|会落在哪两个点上？','3 and 7|3 和 7','−2 and 2|−2 和 2',
 'The center lies halfway between the two positions.|中心在两个位置的正中间。')

_stage(27,'remain',r'(?<!\d)0?\.6(?!\d)|60\s*(?:%|percent|％)|六成|吃掉.*(?:剩|分)|(?:eaten|ate|gone).*(?:left|share)|(?:share|left).*(?:gone|eaten)',
 r'Multiplying the total by \(0.6\) gives what they ate. Take that away from the total before sharing. What fraction is still in the bowl?|总量乘 \(0.6\) 算出的是吃掉的部分。先从总量中扣除它，再平分。现在碗里还剩百分之几？',
 'Which fraction is left to share?|剩下什么比例可以平分？','40%','60%',
 'Imagine ten pieces. Cross out six pieces before sharing.|假设有十块，吃掉的六块先划掉。',
 'How many pieces are still there?|还剩几块？','4','6',
 'The amount eaten and the amount left add up to the original total.|吃掉的量与剩下的量相加，才是最初的总量。')

# The initial question tests the move just discussed. On "still unsure"
# the smaller prompt in _CARDS supplies a different, concrete example.
_FIRST = {
 1:(r'At \(x=2\), what is \(2(x+3)\)?|把 \(x=2\) 代入左边 \(2(x+3)\)，结果是多少？','10','7',r'The right side is also 10. A nonzero input works. Can you show why it always works?|右边也等于 10。一个非零的数就能满足等式。还能用展开说明为什么总成立吗？'),
 6:('What does a true number sentence leave to check about x?|消掉变量以后只剩一个真等式，还需要限制 x 吗？','No restriction|不用限制','Only zero|只能取零','Every input leaves the same true statement.|每个输入都会留下同一个真等式。'),
 9:(r'If \(2k=-10\), what is \(k\)?|若 \(2k=-10\)，\(k\) 是多少？','−5','−10','Divide the coefficient by two to find one copy.|把系数除以二，得到一份的值。'),
 11:('To test “b must equal 5”, which example could disprove it?|要推翻“b 必须是 5”，该检查哪个例子？',r'\(b=0\)',r'\(b=5\)','Test whether the new pair still meets the no-solution condition.|还要验证这组数是否使方程无解。'),
 14:('Your seven hours start from which stock level?|你算出的七小时是从哪个存量开始计时的？','19,350','24,000','The first five hours elapsed before that reading.|到这个读数时，前五小时已经过去了。'),
 19:(r'If \(s/13=31\), which operation recovers the whole?|若 \(s/13=31\)，哪种运算能还原总量？',r'\(\times 13\)',r'\(\div 13\)','Thirteen equal parts make the whole.|把十三份相同的量合起来。'),
 21:(r'What undoes the division in \(b/3\)?|怎样抵消 \(b/3\) 里的除法？',r'\(\times 3\)',r'\(\div 3\)','Use the inverse operation on both sides.|在两边做同一个逆运算。'),
 29:(r'When \(a=c\), what is \(a-c\)?|若 \(a=c\)，\(a-c\) 等于几？','0','1','A divisor must be nonzero. Compare the constants in this case.|除数不能为零。这种情况下改为比较常数。')
}

_stage(7,'cancel',r'0\s*=\s*0|zero (?:equals|is) zero|only.*zero|消去|消掉|只有零',
 r'In \(0=0\), neither zero is a value assigned to \(x\). Try \(x=2\) in \(x+1=x+1\). Would it still give \(0=0\) after cancellation?|在 \(0=0\) 中，两个零都没有给 \(x\) 指定数值。把 \(x=2\) 代进 \(x+1=x+1\)，相减后还会得到 \(0=0\) 吗？',
 r'Does the nonzero input work?|这个非零的输入成立吗？','Yes|成立','No|不成立',
 r'Put two identical expressions on the screen. Their graphs lie on top of each other.|把两个相同的式子画出来，它们的图像重合。',
 'How many points are shared?|两个图像有几个公共点？','All points|全部重合','Only the origin|只有原点',
 'Every input gives the same output on both sides.|每个输入在等号两边都得到一样的结果。')

_stage(16,'base',r'二十块|20\s*块|便宜.*(?:现金|再)|第二次.*(?:少|减)|another (?:20|twenty)|(?:second|next).*off',
 r'Start at 100. After the first reduction, only 60 remains. The next 20% applies to 60. How much is one fifth of 60?|假设起初是 100 元，第一次降价后还剩 60 元。第二次按这 60 元算 20%。想一想，60 元的五分之一是多少？',
 'How much do you save the second time?|第二次省下多少元？','12','20',
 'Imagine 60 coins divided into five equal piles.|把 60 枚硬币平均分成五堆。',
 'To take off 20%, how many piles do you remove?|减去 20%，应该拿走几堆？','1','4',
 'Take away one fifth of the updated price. Four fifths remain.|减掉现价的五分之一，还剩五分之四。')

_stage(19,'identity',r'(?:x\s*(?:=|取|为|是|塞成|equals?|as)|代入|取|填|塞|plug(?:ging)?(?: in)?|substitut(?:ing|e)?|set|try|put in).{0,8}(?:(?<!\d)8(?!\d)|eight|八)|(?:消掉|消去|消除|eliminate|remove).{0,6}r\b|清零',
 r'Yes, the identity holds at \(x=8\) too. Then \(r(8-8)=0\), so you can find \(s\) without finding \(r\) first. Set the left side at 8 equal to zero.|这条捷径可行。恒等式对 \(x=8\) 也成立，此时 \(r(8-8)=0\)。直接把左边的 \(x\) 换成 8，令左边等于零，就可以先求 \(s\)。',
 r'What does \(\frac{12(8)+28}{4}\) equal?|\(\frac{12(8)+28}{4}\) 等于多少？','31','124',
 r'Cover the first fraction with a box. The equation is now \(\square-s/13=0\).|先用方框盖住第一个分式，得到 \(\square-s/13=0\)。',
 r'Which quantity equals the box?|哪个量等于方框？',r'\(s/13\)',r'\(s\)',
 'This shortcut uses the promise that the identity holds for every input. One test alone would not prove the identity.|题目已经给出恒成立，才可以这样选值。单独试一个数无法证明恒成立。')

_stage(25,'distance',r'(?:5|five|五)\s*(?:−|-|minus|减)\s*x\s*(?:=|equals?|等于)\s*(?:[−-]\s*)?(?:6|six|六)|(?:另一|漏|第二).*(?:根|解|情况)|other (?:branch|root|case)',
 r'The \(5-x=6\) branch gives a valid negative root. A distance of 6 also allows \(5-x=-6\). Solve that branch, then check the sign of \(x\).|由 \(5-x=6\) 得到的负根符合原式。距离是 6 还允许 \(5-x=-6\)。解这一支，再检查 \(x\) 的符号。',
 r'Which equation gives a point to the right of 5?|哪条等式给出 5 右边的位置？',r'\(5-x=-6\)',r'\(5-x=6\)',
 'Step just one unit to the right of five. The input is six.|先从 5 向右走一步，输入是 6。',
 r'What is the sign of \(5-6\)?|\(5-6\) 是正是负？','Negative|负','Positive|正',
 r'The input can be positive even when \(5-x\) is negative.|即使 \(5-x\) 为负，\(x\) 仍然可以为正。')

_stage(27,'remain',r'(?<!\d)0?\.4\s*(?:x(?!\s*[-−]\s*0?\.8)|\()|四折|(?:matt|马特).*(?:也要|再|乘|40|0\.4|percent|too|also)|(?:both|两).*(?:40\s*%|四成)',
 r'The 40% applies to the combined amount once. Write \(0.4[x+(x-4)]\). If you distribute, both terms need the factor. Only then split the remainder.|把两个人带来的量放进同一个括号，写成 \(0.4[x+(x-4)]\)。展开时两份都要乘 \(0.4\)，各乘一次。最后才平分。',
 r'How much of Matt’s contribution is included in this calculation?|按这种分配律写法，Matt 那一项应写成什么？',r'\(0.4(x-4)\)',r'\(x-4\)',
 r'Imagine two bags of 10 and 5. Take 40% of the combined 15, or take 40% of each bag and add.|两袋分别有 10 和 5。可以用合计的 15 乘 40%，也可以分别乘 40% 再相加。',
 r'Which sum gives the 40% share?|哪组加法能算出总量的 40%？',r'\(4+2\)',r'\(4+5\)',
 'Distributing the same factor once to each contribution keeps the total correct.|相同的因数分配到每一项，才能保持总数相等。')

# Let the learner directly correct an imprecise classification. These are
# public, ungraded prompts only. No other student's history or hidden scores.
_LABELS = {
 5: ('Undo the constant|抵消常数','Find one copy of x|求一份 x','Divide first|先做除法'),
 9: ('Isolate k|单独求 k','Expand both terms|展开括号','Use the bound on n|利用 n 的范围','Check the constants|还要比较什么'),
 11: ('Test a necessary condition|判断必要条件','Choose a counterexample|怎样选反例','Expand the right side|展开右边'),
 14: ('Place the seven hours|定位七小时','Start the clock|从何时计时','Choose a sign|存量加还是减','Find an hourly rate|算每小时减少量'),
 16: ('Combine discounts|连续降价','Read the table|辨认表格中的价格','Undo the last discount|还原最后一次折扣','Price after the first cut|第二次按什么算'),
 19: ('Recover s|求完整的 s','Check all inputs|为什么要恒成立','Scope of the fraction|分数线管到哪','Use a shortcut|代入特殊值'),
 21: ('Undo division|抵消除法','Clear the denominator|等式两边去分母','Use the condition on c|利用 c 的范围'),
 23: ('Track the minus sign|负号跟着谁','Compare coefficients|先展开再比较'),
 25: ('Filter the roots|筛选正根','Rename the repeated part|相同部分换元','Sign inside the bars|绝对值里面的符号','Locate the center|找数轴中心','Check both branches|另一支解在哪里'),
 27: ('From the bowl to one share|从总量到一人份','Add both bags|两袋相加','Split every term|每一项都平分','Eaten or left?|吃掉还是剩下','Apply the percentage|比例要乘几次')
}


def step_menu(index, lang, active, default_probe):
    n = origin(index)
    if n not in _LABELS:
        return []
    options = []
    for j,label in enumerate(_LABELS[n]):
        branch = j - 1 if j else None
        card = _CARDS[n] if branch is None else _BRANCHES[n][branch][1]
        topic = card[0]
        reply = card[1].split('|')[lang-1]
        if reply == active:
            continue
        options.append(dict(label=label.split('|')[lang-1], topic=topic, reply=reply,
                            branch=branch, probe=first_check(n,branch,lang) or default_probe(topic,lang)))
    return options
