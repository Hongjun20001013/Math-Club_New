"""Reviewed web edition of the original SAT 1.2–1.5 problems.

The slide IDs and original text files are stable. Checkpoint and classroom grading
are rebuilt from the same question so they agree. Worked steps are deliberately
separate from the initial question and do not award mastery.
"""
from copy import deepcopy
from html import escape
from json import dumps
import re

SLUGS = {
    '1.2': '1-2-linear-functions',
    '1.3': '1-3-linear-equations-two-variables',
    '1.4': '1-4-systems-of-equations',
    '1.5': '1-5-inequalities',
}

# Each key corresponds to the ordered original question pages. A regenerated
# lesson with different numbering or grading data needs a new mapping.
_LAYOUT = {
    '1.2': (33, ['-12', 'A', 'D', 'D', 'A', 'A', 'B', 'C', 'C', 'C']),
    '1.3': (41, ['5', 'D', 'A', '24', '1/2', '1.5', 'C', 'A', 'B', '30', 'B']),
    '1.4': (32, ['1.5', 'B', '6', '8', 'C', 'C', 'A', 'A', 'C']),
    '1.5': (33, ['D', 'C', 'A', 'D', 'C', 'C', 'C', 'D']),
}


def _compatible(material, section):
    slides = material.get('slides') or []
    length, keys = _LAYOUT[section]
    if [s.get('index') for s in slides] != list(range(1, length+1)):
        return False
    pages = [n for sec,n in QUESTIONS if sec == section]
    questions = [s for s in slides if s.get('kind') == 'question']
    if [s['index'] for s in questions] != pages:
        return False
    for q, expected in zip(questions, keys):
        pair = (section, q['index'])
        if pair != ('1.2', 6) and q.get('answer_index') != q['index'] + 1:
            return False
        correct = q.get('correct_choice')
        accept = (q.get('grid_in_answer') or {}).get('accept') or []
        if pair in (('1.2',6), ('1.4',8)) and not correct and not accept:
            continue  # These two prompts were exported without grading controls.
        if '<div class="cm-question-interact">' not in q.get('html',''):
            return False
        if pair == ('1.2',26) and correct == 'D':
            continue  # Known wrong key in the original export.
        if expected != correct and expected not in accept:
            return False
    return True


def _graph(rain):
    """x=hours / horizontal input. Both plots are derived from data coordinates."""
    if rain:
        x0, y0, dx, dy = 47, 191, 32, 46
        xs, ys = range(0, 11, 2), range(1, 4)
        dots = [(0, 0), (2, 2), (4, 2), (10, 3)]
        line = dots
        xlabel, ylabel = 'Time (hours)', 'Total rainfall (cm)'
        alt = 'Cumulative rainfall in cm at hours 0, 2, 4 and 10 is 0, 2, 2 and 3. Straight segments connect the points.'
    else:
        x0, y0, dx, dy = 148, 160, 22, 22
        xs, ys = range(-4, 11, 2), [-2, -1, 1, 2, 3, 4, 5]
        dots = [(0, 2), (8, 0)]
        line = [(x, 2 - x / 4) for x in (-5, 10)]
        xlabel, ylabel = 'x', 'y'
        alt = 'The line y equals f of x plus 14 goes through (0, 2) and (8, 0).'

    def xy(x, y):
        return f'{x0 + dx*x:g},{y0 - dy*y:g}'

    def label(x, y, text, anchor='middle'):
        return f'<text x="{x}" y="{y}" text-anchor="{anchor}">{text}</text>'

    path = ' '.join(xy(x, y) for x, y in line)
    chart = [
        '<div class="cm-slide-figure"><svg xmlns="http://www.w3.org/2000/svg" '
        f'viewBox="0 0 410 243" role="img" aria-label="{alt}" '
        'style="display:block;width:100%;max-width:396px;max-height:225px;margin:auto" '
        'font-family="system-ui, sans-serif" fill="#412673" font-size="14">',
        '<rect width="410" height="243" rx="18" fill="#f7f4ff"/>',
    ]
    ymax = 191 if rain else 217
    for x in xs:
        px = x0 + x * dx
        chart.append(f'<path d="M{px} 30V{ymax}" stroke="#dbd2ef"/>')
        offset = (-9 if rain else 10) if x == 0 else 0
        label_y = y0-8 if not rain and x == 10 else y0+18
        chart.append(label(px + offset, label_y, str(x).replace('-', '−')))
    for y in ys:
        py = y0 - y * dy
        chart.append(f'<path d="M{47 if rain else 38} {py}H368" stroke="#dbd2ef"/>')
        if rain or y != 2:  # This tick on the line plot has a dedicated point label.
            chart.append(label(x0 - 9, py + 5, str(y).replace('-', '−'), 'end'))
    chart.extend([
        f'<path d="M{47 if rain else 29} {y0}H382 M{x0} {ymax}V28" stroke="#553d82" stroke-width="1.7"/>',
        label(205 if rain else 391, 232 if rain else y0+5, xlabel),
        label(47 if rain else x0, 20, ylabel, 'start' if rain else 'middle'),
        f'<polyline points="{path}" stroke="#7040ce" stroke-width="4" stroke-linejoin="round" fill="none"/>',
    ])
    for x, y in dots:
        chart.append(f'<circle cx="{x0+x*dx}" cy="{y0-y*dy}" r="5" fill="#ffd880" stroke="#45277d" stroke-width="2"/>')
    if not rain:
        chart.append(label(176, 107, '(0, 2)'))
    return ''.join(chart) + '</svg></div>'


def _new_grid(accept, inline=False):
    values = escape(dumps(accept), quote=True)
    action = 'data-u1-inline' if inline else 'data-cm-go-answer'
    return (
        f'<div class="cm-grid-in-interactive" data-cm-grid-in data-cm-accept="{values}">'
        '<p class="cm-grid-in-prompt">Your answer</p><div class="cm-grid-in-row">'
        '<input type="text" class="cm-grid-in-input" inputmode="text" placeholder="Your answer" '
        'autocomplete="off" spellcheck="false" aria-label="Your answer"/>'
        '<button type="button" class="cm-grid-in-check" data-cm-check-grid-in disabled>Check</button></div>'
        '<div class="cm-grid-in-actions"><button type="button" class="cm-reveal-btn cm-reveal-btn--ghost" '
        f'{action}>View worked solution →</button></div>'
        '<p class="cm-grid-in-feedback" aria-live="polite"></p></div>'
    )


def _question(slide, key):
    """Preserve the existing interactive controls and repair incomplete source markup."""
    stem, divider, body = slide['html'].partition('</div><div class="cm-question-interact">')
    stem = re.sub(r'^<div class="cm-question-workspace"><div class="cm-question-stem">', '', stem)
    stem = re.sub(r'<div class="cm-(?:strategy-chip|slide-role [^"]+)">.*?</div>', '', stem, flags=re.S)
    stem = stem.replace('<p><strong>Options:</strong></p>', '').strip()
    if key in (('1.2', 17), ('1.3', 17)):
        # The old rain axis ended at hour 5, and the line plot gave the origin
        # a −5 tick. Both graph questions and their reviews use these figures.
        graph = _graph(key[0] == '1.2')
        stem = re.sub(r'<div class="cm-slide-figure">.*?</div>', '', stem, flags=re.S)
        if key[0] == '1.2':
            stem = '<p>The graph shows cumulative rainfall over 10 hours. Which statement about the rainfall rate is true?</p>'
        stem = stem.strip() + graph
    if key == ('1.2', 6):
        stem = (r'<p>Let \(h(x)=f(x)+g(x)\), where</p>'
                r'<div class="stem-math-block cm-math-block">\[f(x)=\frac{x}{4}-9,\quad g(x)=\frac{3x}{4}+21.\]</div>'
                r'<p>What is the \(x\)-coordinate of the \(x\)-intercept of \(y=h(x)\)?</p>')
    if key == ('1.2', 30):
        # Clarify the time interval. The linear model would produce negative
        # counts if extended indefinitely beyond the goal.
        stem = (r'<p>An aquarium starts with 900 fish. The goal is 2,100 fish.</p>'
                r'<ul class="stem-itemize"><li>For the first 3 weeks, the population grows by 150 fish per week.</li>'
                r'<li>It then grows by 200 fish per week until the goal is reached.</li></ul>'
                r'<p>At the end of week \(w\), after week 3 and before the goal is reached, '
                r'which function gives the number of fish <strong>still needed</strong>?</p>')
    if key == ('1.5', 14):
        # Identical inputs permit a compact, accessible side-by-side table.
        stem = (r'<p>Which column gives a table of points that <strong>all</strong> satisfy \(y \lt 6x+2\)?</p>'
                r'<div class="stem-table-wrap"><table class="stem-table" aria-label="Each choice lists y values for the x column">'
                r'<thead><tr><th scope="col">\(x\)</th>' +
                ''.join(f'<th scope="col">{letter}</th>' for letter in 'ABCD') + '</tr></thead><tbody>' +
                ''.join(f'<tr><th scope="row">{x}</th>' + ''.join(f'<td>{y}</td>' for y in row) + '</tr>'
                        for x, row in [(3, (20,16,16,24)), (5,(32,36,28,36)), (7,(44,40,40,48))]) +
                r'</tbody></table></div><p>Enter A, B, C, or D. Each column lists \(y\)-values.</p>')
    if key == ('1.5', 29):
        stem = stem.replace('between 120 and 135 calories for','between 120 and 135 calories, inclusive, for')
    if key in (('1.2', 6), ('1.4', 8)):
        inline = key == ('1.2', 6)
        accept = ['-12'] if inline else ['1.5', '3/2']
        slide['grid_in_answer'] = {'display': accept[0], 'accept': accept}
        body = _new_grid(accept, inline=inline)
    else:
        body = body.removesuffix('</div></div>')
        # The generated grid-in button had an unpaired quote in its data key.
        body = body.replace('data-cm-go-answer">', 'data-cm-go-answer>')
        if key == ('1.3', 27):
            slide['grid_in_answer']['accept'] = ['1.5', '3/2']
            body = body.replace('[&quot;1.5&quot;]', '[&quot;1.5&quot;, &quot;3/2&quot;]')
    if key == ('1.2', 26):
        # The source solution corrects itself to C (10 / 2.5 = 4), but the old
        # automatic key still said D. Do not rewrite stored historical attempts.
        slide['correct_choice'] = 'C'
        body = body.replace('data-cm-correct="D"', 'data-cm-correct="C"')
    if key == ('1.5', 31):
        # B (2,4) and C (4,-1) also satisfied the original system. The revised
        # distractors miss the closed upper and strict lower bound respectively.
        body = body.replace('(2, 4)', '(2, 5)').replace('(4, -1)', '(4, -7)')
    slide['interactive'] = True
    slide['html'] = (
        '<div class="cm-question-workspace"><div class="cm-question-stem">' +
        stem + '</div><div class="cm-question-interact">' + body + '</div></div>'
    )
    return stem, body


def _steps(entries):
    return [dict(title=label, html=(f'<p>{prose}</p>' + (r'\['+line+r'\]' if line else '')))
            for label, line, prose in entries]


def enhance(material):
    """Only enrich these source sections. Never mutate the cached source object."""
    section = (material or {}).get('section')
    if section not in SLUGS or material.get('slug') != SLUGS[section] or not _compatible(material, section):
        return material
    data = deepcopy(material)
    by_index = {s['index']: s for s in data['slides']}
    checks = {c['slide_index']: c for c in data.get('checkpoint', [])}
    for q in by_index.values():
        key = (section, q['index'])
        if q['kind'] != 'question' or key not in QUESTIONS:
            continue
        title, prompt, hint, *entries = QUESTIONS[key]
        q.update(title=title, u1_prompt=prompt, u1_hint=hint, study_tip=prompt, strategy_hint=hint)
        stem, body = _question(q, key)
        if q['index'] in checks:
            choices = re.findall(r'data-choice="([A-D])">.*?<span class="cm-mcq-text">(.*?)</span>', body, re.S)
            checks[q['index']].update(title=title, stem_html=stem, correct=q['correct_choice'],
                                      choices=[dict(letter=k, text=v) for k,v in choices])
        if not q.get('answer_index'):
            q['u1_steps'] = _steps(entries)
            continue
        for idx in ([11,12] if key == ('1.4', 10) else [q['answer_index']]):
            answer = by_index[idx]
            alternate = key == ('1.4', 10) and idx == 12
            steps = _steps(ALTERNATIVE if alternate else entries)
            answer.update(title='Verify by substitution' if alternate else title,
                          kind='answer', group='practice', interactive=False, question_index=q['index'],
                          u1_prompt=prompt, u1_hint=hint, u1_steps=steps, study_tip=prompt,
                          html=''.join('<div class="cm-step-block"><strong>' + escape(step['title']) +
                                       '</strong>' + step['html'] + '</div>' for step in steps))
    for group in data.get('knowledge_map', []):
        for item in group['items']:
            s = by_index.get(item['index'])
            if s and 'u1_prompt' in s:
                item.update(title=s['title'], kind=s['kind'], interactive=bool(s.get('interactive')),
                            has_mcq=bool(s.get('correct_choice')))
    data['interactive_count'] = sum(s['kind'] == 'question' for s in data['slides'])
    data['learn_count'] = sum(s.get('group') == 'learn' for s in data['slides'])
    data['practice_slide_count'] = sum(s.get('group') == 'practice' for s in data['slides'])
    return data


ALTERNATIVE = (
    ('Try a candidate', r'x=\frac{7-3r}{2},\quad y=r', 'Choice B lets the second coordinate vary freely.'),
    ('Test every input', r'2x+3y=7-3r+3r=7', r'The terms in \(r\) cancel for every real value.'),
    ('Check the other line', r'10x+15y=5(7)=35', 'Choice B. The second equation is five times the first, so each point satisfies both.'),
)


# Original question index → title, retrieval prompt, small scaffold, worked steps.
QUESTIONS = {
    ('1.2', 6): (
        'Adding functions', 'Which coordinate is zero on the horizontal axis?',
        'Add the coefficients together and then combine the constant terms.',
        ('Collect the inputs', r'\tfrac14x+\tfrac34x=x', 'Each function contributes part of the same input.'),
        ('Combine the constants', r'h(x)=x+(-9+21)=x+12', 'Keep the minus sign on the first constant.'),
        ('Find the crossing', r'x+12=0\quad\Rightarrow\quad x=-12', r'At the intercept \(h(x)=0\). Check that \(h(-12)=0\).')),
    ('1.2', 10): (
        'Temperature change', 'Do you need the final temperature or its change?',
        'Subtract the starting reading from the new reading. The fixed offsets cancel.',
        ('Compare readings', r'\Delta F=F(x+2.1)-F(x)', 'Use the same formula twice, once for each temperature.'),
        ('Cancel the offsets', r'\Delta F=\tfrac95[(x+2.1)-x]', r'Both readings share the \(273.15\) offset and the added \(32\).'),
        ('Convert the change', r'\Delta F=\tfrac95(2.1)=3.78^\circ\mathrm F', 'Choice A. The temperature rises by 1.8 Fahrenheit degrees per kelvin.')),
    ('1.2', 12): (
        'A spring under load', 'Which quantity changes when you add one newton?',
        'Compare the lengths for zero load and a load of one newton.',
        ('Start unloaded', r'\ell(0)=30+2(0)=30', 'The starting length is 30 centimeters.'),
        ('Add one newton', r'\ell(1)=30+2(1)=32', 'Weight is the input. Length is the output.'),
        ('Read the units', r'\frac{32-30}{1-0}=2\ \mathrm{cm/N}', 'Choice D. Each extra newton increases the length by 2 centimeters.')),
    ('1.2', 17): (
        'Rainfall rate', 'What does a horizontal segment mean on a graph of the running total?',
        'Compare the heights at hours 2 and 4. Divide the change by the elapsed time.',
        ('Read the endpoints', r'(2,2),\quad (4,2)', 'At both readings the rain gauge contains 2 centimeters.'),
        ('Find the rate', r'\frac{2-2}{4-2}=0\ \mathrm{cm/h}', 'No additional rain fell during these two hours.'),
        ('Compare intervals', r'1,\quad 0,\quad \tfrac16\ \mathrm{cm/h}', 'Choice D. The first segment is steepest, with a constant rate of 1 centimeter per hour.')),
    ('1.2', 19): (
        'Window repair', 'How many of the five hours cost extra?',
        'Subtract the two included hours and the base price before finding a rate.',
        ('Separate extra hours', r'5-2=3,\quad 400-220=180', 'The last three hours cost 180 dollars together.'),
        ('Find the hourly rate', r'\frac{180}{3}=60', r'For \(x\ge 2\), the additional time is \(x-2\) hours.'),
        ('Build and verify', r'f(x)=220+60(x-2)=60x+100', r'Choice A. Check \(f(2)=220\) and \(f(5)=400\).')),
    ('1.2', 22): (
        'Time until spoilage', 'How does one more degree affect the time left?',
        'Read the sign on the coefficient. The output is in hours.',
        ('Read the variables', r'h(t)=100-4t', 'Temperature is the input. The output is the number of hours until spoilage.'),
        ('Raise the input', r'h(t+1)=100-4t-4', 'An extra degree contributes one more negative four.'),
        ('Interpret the change', r'h(t+1)-h(t)=-4', 'Choice A. The milk spoils four hours sooner for every additional degree Celsius.')),
    ('1.2', 24): (
        'Extra phone minutes', 'Which term changes when the monthly usage rises?',
        'Identify the cost per minute. Fixed charges appear on both bills.',
        ('Locate the rate', r'C(x)=0.07(x-180)+62.6', 'Each additional minute costs seven cents.'),
        ('Compare the bills', r'C(x+75)-C(x)=0.07(75)', 'The base amount and the 180-minute adjustment cancel.'),
        ('Convert the units', r'75\cdot 7=525\text{ cents}=\$5.25', 'Choice B. This is the increase in the bill.')),
    ('1.2', 26): (
        'Shipment weight', 'Which quantity increased by 10, cost or weight?',
        'The rate is dollars per pound. Write a change in cost as rate times change in weight.',
        ('Separate the fee', r'C(x)=1.5+2.5x', 'The fixed fee stays the same when the weight changes.'),
        ('Relate the changes', r'10=2.5\,\Delta x', 'The additional cost comes entirely from the extra pounds.'),
        ('Recover the weight', r'\Delta x=\frac{10}{2.5}=4\text{ lb}', r'Choice C. Four pounds add \(4(2.5)=10\) dollars.')),
    ('1.2', 28): (
        'Lawn care', 'When does the hourly rate begin?',
        'The first two hours already cost 150 dollars. How much of the total covers the remaining hours?',
        ('Separate the base', r'6-2=4,\quad 390-150=240', 'The additional four hours account for 240 dollars.'),
        ('Find the rate', r'\frac{240}{4}=60', r'The company charges 60 dollars per extra hour, applied to \(x-2\) hours.'),
        ('Check both prices', r'f(x)=150+60(x-2)=60x+30', r'Choice C. This gives \(f(2)=150\) and \(f(6)=390\).')),
    ('1.2', 30): (
        'Fish still needed', 'What changes after week three?',
        'Find the gap at week 3. Count only the weeks after that at the new rate.',
        ('Count the fish', r'900+3(150)=1{,}350', 'The aquarium contains 1,350 fish at the end of week 3.'),
        ('Measure the gap', r'2{,}100-1{,}350=750', r'The remaining gap shrinks by 200 fish for each of the \(w-3\) later weeks.'),
        ('Model the remainder', r'p(w)=750-200(w-3)=1{,}350-200w', 'Choice C. At week 4 the model gives 550 fish still needed.')),

    ('1.3', 6): (
        'Training time', 'Which coefficient gives hours per online course?',
        'Read each coefficient with its course type. The question asks for a difference in duration.',
        ('Read the first term', r'10x=10\cdot1=10\quad(x=1)', 'One on-site course contributes 10 hours to the total.'),
        ('Read the second term', r'15y=15\cdot1=15\quad(y=1)', 'One online course contributes 15 hours to the total.'),
        ('Compare one of each', r'15-10=5\text{ hours}', 'One online course takes five hours longer. The total schedule can vary.')),
    ('1.3', 10): (
        'Ratio of intercepts', 'Which coordinate is zero at each intercept?',
        'Set one variable equal to zero at a time. Keep the vertical intercept in the numerator.',
        ('Find the horizontal intercept', r'7a=-31\quad\Rightarrow\quad a=-\tfrac{31}{7}', r'Set \(y=0\) where the line crosses the horizontal axis.'),
        ('Find the vertical intercept', r'2b=-31\quad\Rightarrow\quad b=-\tfrac{31}{2}', r'Set \(x=0\) on the vertical axis.'),
        ('Form the ratio', r'\frac ba=\frac{-31}{2}\cdot\frac{7}{-31}=\frac72', 'Choice D. Both intercepts are negative, so their ratio is positive.')),
    ('1.3', 17): (
        'Undo a vertical shift', 'Which function does the drawing show?',
        'Read the intercept on the displayed graph, then undo the upward shift.',
        ('Find the slope', r'm=\frac{0-2}{8-0}=-\tfrac14', 'The line drops two units over a run of eight.'),
        ('Identify the graph', r'f(x)+14=-\tfrac14 x+2', r'The visible intercept is \(2\) after the shift.'),
        ('Undo the shift', r'f(x)=-\tfrac14x+2-14=-\tfrac14x-12', r'Choice A. Check \(f(0)+14=-12+14=2\).')),
    ('1.3', 21): (
        'Parallel through zero', 'What must parallel lines share?',
        'Keep the slope from the given line. Use the origin to choose the new intercept.',
        ('Copy the slope', r'm=8', r'The coefficient of \(x\) in \(y=8x+2\) gives its slope.'),
        ('Use the origin', r'0=8(0)+b\quad\Rightarrow\quad b=0', 'The parallel line crosses the vertical axis at zero.'),
        ('Find the height', r'd=8(3)=24', 'A run of 3 gives a rise of 24 from the origin.')),
    ('1.3', 23): (
        'Perpendicular slope', 'Which slope gives a right angle?',
        'First solve for y. For nonzero finite slopes, a perpendicular pair has product −1.',
        ('Isolate the output', r'4y=6-8x', 'Move the horizontal variable to the right.'),
        ('Read the slope', r'y=-2x+\tfrac32', r'Divide every term by \(4\). The slope of \(p\) is \(-2\).'),
        ('Turn a right angle', r'm_r=-\frac1{-2}=\frac12', r'Check \((-2)\cdot\tfrac12=-1\).')),
    ('1.3', 27): (
        'Saline mixture', 'Which amount stays the same as the liquids mix?',
        'Track pure salt in both portions. Use the combined volume for the final concentration.',
        ('Count the salt', r'0.25x+0.10(3)=0.15(x+3)', r'Let \(x\) be liters added. The two salt contributions equal the final salt amount.'),
        ('Collect the terms', r'0.10x=0.45-0.30=0.15', r'Subtract \(0.15x\) and \(0.30\) from both sides.'),
        ('Check concentration', r'x=\frac{0.15}{0.10}=1.5\text{ L}', r'The total volume is \(4.5\) liters. The salt fraction is \(0.675/4.5=0.15\).')),
    ('1.3', 30): (
        'Leftover stickers', 'Do both variable terms count the same kind of object?',
        'Label the units of seven times the sheet count and twice the student count.',
        ('Count printed stickers', r'7y', r'Each of \(y\) sheets holds 7 stickers.'),
        ('Count distributed stickers', r'2x', r'Each of \(x\) students receives 2 stickers.'),
        ('Compare the totals', r'7y-2x=32', 'Choice C. The teacher printed 32 more stickers than she handed out.')),
    ('1.3', 32): (
        'A perpendicular line', 'How can you check both the angle and the point?',
        'Find the negative reciprocal, then substitute the given point to determine the intercept.',
        ('Choose the slope', r'm_{\perp}=-\frac{1}{1/2}=-2', 'The product of the two slopes must be negative one.'),
        ('Use the point', r'y-4=-2(x+2)', r'The horizontal difference is \(x-(-2)=x+2\).'),
        ('Simplify and test', r'y=-2x-4+4=-2x', r'Choice A. At \(x=-2\), the output is \(4\), as required.')),
    ('1.3', 34): (
        'Compare two lines', 'How do the slopes relate?',
        'Write each equation with y alone. Then compare the slopes and their product.',
        ('Rewrite the first line', r'y=-\tfrac34x+3', 'Subtract three times the input and divide by four.'),
        ('Rewrite the second line', r'y=\tfrac43x-\tfrac53', 'Dividing by negative three changes both signs.'),
        ('Compare slopes', r'(-\tfrac34)(\tfrac43)=-1', 'Choice B. The slopes are negative reciprocals, so the lines are perpendicular.')),
    ('1.3', 36): (
        'Missing coordinates', 'What does a slope of two tell you about each row?',
        'From the known point, multiply each horizontal change by two to get the vertical change.',
        ('Anchor the line', r'y-7=2(x-3)', r'The first row supplies \((3,7)\).'),
        ('Read the next rows', r'4=2(k-3),\qquad n-7=2(9)', r'The second row rises by 4. The third row runs 9 units from \(x=3\).'),
        ('Add the coordinates', r'k+n=5+25=30', r'Check the slope between the last two rows, \((25-11)/(12-5)=2\).')),
    ('1.3', 38): (
        'Preserve the right angle', 'What changes when a horizontal coefficient doubles?',
        'Compare the slope multipliers. Their product must stay equal to one.',
        ('Find the original slopes', r'm_1=-\tfrac57,\quad m_2=-\tfrac ab=\tfrac75', 'A perpendicular line to this oblique line also has a finite slope.'),
        ('Double the first slope', r'm_1^\prime=-\tfrac{10}{7}', 'Doubling the first horizontal coefficient doubles its slope. Halve the other slope to compensate.'),
        ('Verify the product', r'(-\tfrac{10}7)(\tfrac7{10})=-1', r'Choice B. In \(ax+2by=1\), the slope is \(-a/(2b)=7/10\).')),

    ('1.4', 8): (
        'Cancel a variable', 'Which terms already have opposite coefficients?',
        'Add the two left sides and the two right sides. Keep the sign of the first decimal.',
        ('Add the equations', r'(-x+y)+(x+3y)=-3.5+9.5', r'The opposite \(x\)-terms cancel.'),
        ('Divide by four', r'4y=6\quad\Rightarrow\quad y=\tfrac32', 'The requested coordinate is 1.5.'),
        ('Check both equations', r'-5+1.5=-3.5,\quad 5+3(1.5)=9.5', r'The first equation gives \(x=5\). The point satisfies both equations.')),
    ('1.4', 10): (
        'A point for every input', 'Do the two equations give different conditions?',
        'Look for one common scale factor, including the constants. Set the second coordinate equal to r.',
        ('Compare all terms', r'10x+15y=5(2x+3y)=35', 'The equations describe one line. A point on it satisfies both.'),
        ('Choose a free coordinate', r'y=r\quad\Rightarrow\quad 2x=7-3r', r'Any real value of \(r\) determines one corresponding horizontal coordinate.'),
        ('Write the pair', r'(x,y)=\left(-\tfrac32r+\tfrac72,r\right)', r'Choice B. Substitution reduces the first equation to \(7-3r+3r=7\).')),
    ('1.4', 15): (
        'No common point', 'Which scale factor matches the horizontal coefficients?',
        'Collect the y-terms first. Match both variable coefficients and then compare the constants.',
        ('Group the variables', r'-\tfrac14x+3y=\tfrac23,\quad\tfrac12x-py=3', r'Add \(\tfrac32y\) in the first equation and subtract \(\tfrac32\) in the second.'),
        ('Match both coefficients', r'\tfrac12x-6y=-\tfrac43', r'Multiply the first equation by \(-2\). For equal left sides we need \(-p=-6\).'),
        ('Prove a contradiction', r'p=6,\qquad -\tfrac43\ne 3', 'The same expression cannot equal two different constants, so the lines never meet.')),
    ('1.4', 17): (
        'A missing coefficient', 'How can two equations have equal left sides and different right sides?',
        'Move all variable terms left. Compare coefficients before dividing by the unknown.',
        ('Collect terms', r'4x-16y=2,\quad 2x-ty=-\tfrac12', r'Subtract \(10y\) on the first line. Rearrange the second so its \(x\)-coefficient is positive.'),
        ('Match the scales', r'2x-8y=1', 'Divide the first equation by two. For parallel lines the second left side must match.'),
        ('Compare constants', r't=8,\qquad 1\ne-\tfrac12', 'With these equal variable coefficients, the constants contradict each other.')),
    ('1.4', 22): (
        'Coincident lines', 'What scale factor maps five to ten?',
        'For the same line, every term including the constant must scale by the same factor.',
        ('Match the constants', r'10=2\cdot5', 'Infinitely many common points require the equations to describe the same line.'),
        ('Scale the second equation', r'4x-2ny=10', r'Compare this with \(mx-6y=10\) to find \(m=4\) and \(2n=6\).'),
        ('Find the requested ratio', r'\frac mn=\frac43', 'Choice C. Substitution makes the first equation exactly twice the second.')),
    ('1.4', 24): (
        'Parallel lines with fractions', 'Which pair of coefficients is already known?',
        'Combine the y-terms and simplify the constants, then match the y-coefficients.',
        ('Rearrange both lines', r'\tfrac b3x+\tfrac12 y=\tfrac34,\quad\tfrac38x+\tfrac14y=1', r'Use \(\tfrac3{10}+\tfrac15=\tfrac12\) and \(\tfrac85-\tfrac35=1\).'),
        ('Double the second line', r'\tfrac34x+\tfrac12y=2', r'For a contradiction, the \(x\)-coefficients must also agree.'),
        ('Solve and check', r'\tfrac b3=\tfrac34\quad\Rightarrow\quad b=\tfrac94', r'Choice C. The left sides now match, while \(\tfrac34\ne 2\).')),
    ('1.4', 26): (
        'Trace a shared line', 'What happens when you divide the second equation by two?',
        'Let the first coordinate vary freely. Divide both terms by negative two when isolating y.',
        ('Reduce the system', r'\tfrac12(6x-4y)=\tfrac12(12)', 'Both equations are equivalent, so one relationship describes every common point.'),
        ('Use a parameter', r'3r-2y=6\quad\Rightarrow\quad y=\tfrac32r-3', r'Choose \(x=r\), then solve for the matching height.'),
        ('Test every input', r'3r-2(\tfrac32r-3)=6', 'Choice A. The variable terms cancel, leaving six for every real input.')),
    ('1.4', 28): (
        'One line, two equations', 'Which coordinate can you choose freely?',
        'Compare every term to see why one equation is sufficient. Set x equal to r.',
        ('Check the scale', r'12x+3y=3(4x+y)=30', 'The shared line has infinitely many points.'),
        ('Isolate the output', r'y=10-4r', r'With \(x=r\), subtract \(4r\) from each side of the first equation.'),
        ('Check the pair', r'12r+3(10-4r)=30', r'Choice A. The point \((r,-4r+10)\) also lies on the second line for every \(r\).')),
    ('1.4', 30): (
        'A fraction system', 'Can matching the x-terms avoid division by an unknown?',
        'Subtract the smaller x-term in the first equation, then scale the entire equation.',
        ('Collect like terms', r'28y=\tfrac58x+\tfrac43,\quad my=\tfrac52x-4', r'Use \(\tfrac54-\tfrac58=\tfrac58\) and distribute \(\tfrac12\) in the second line.'),
        ('Align the x-terms', r'112y=\tfrac52x+\tfrac{16}{3}', 'Multiply the entire first equation by four. The horizontal terms now match.'),
        ('Force a contradiction', r'm=112,\qquad \tfrac{16}3\ne -4', 'Choice C. With equal vertical coefficients, subtraction would give a false constant statement.')),

    ('1.5', 12): (
        'Test both bounds', 'What is the lowest and highest permitted height for a chosen input?',
        'Combine the inequalities into a single interval for y. Both endpoints are included.',
        ('Build the interval', r'-2x-1\le y\le x+7', 'A point must satisfy both bounds at once.'),
        ('Eliminate three points', r'x=0\quad\Rightarrow\quad -1\le y\le 7', r'B and C fall outside this interval. A is above its upper bound of \(-7\).'),
        ('Check the survivor', r'-29\le 0\le 21', r'Choice D. At \(x=14\), the height \(0\) is inside the allowed interval.')),
    ('1.5', 14): (
        'Test a whole table', 'Does equality satisfy a strict inequality?',
        'Find the boundary height for each row first. One failed row eliminates a whole column.',
        ('Compute the boundaries', r'6(3)+2=20,\quad 6(5)+2=32,\quad 6(7)+2=44', 'Each entry must lie strictly below the boundary for its row.'),
        ('Find counterexamples', r'20=20,\quad 36>32,\quad 24>20', 'A hits the boundary. B fails in the second row, and D fails in the first.'),
        ('Verify every row', r'16\lt20,\quad 28\lt32,\quad 40\lt44', 'Choice C. All three entries are strictly below their respective limits.')),
    ('1.5', 18): (
        'Shipment limits', 'Which condition measures pounds, and which compares counts?',
        'Make a separate inequality for each condition. Test the count rule with one container of softener.',
        ('Limit the weight', r'7.35d+6.2s\le300', 'Each weight multiplies its container count. A shipment of exactly 300 pounds is allowed.'),
        ('Compare the counts', r'd\ge2s', 'At least twice as many detergent containers means each softener container requires two or more detergent containers.'),
        ('Test the model', r'(d,s)=(2,1),\qquad 14.7+6.2=20.9', 'Choice A. These nonnegative whole counts meet both the weight limit and the ratio requirement.')),
    ('1.5', 20): (
        'A survey threshold', 'Which group provides the denominator for the percentage?',
        'Count everyone who chose the first picture. Compare that count with 20% of the entire sample.',
        ('Find the threshold', r'0.20(300)=60', 'More than 20 percent means the count must exceed 60.'),
        ('Combine both groups', r'36+p>60,\qquad p\le150', 'The first group contributes 36 people. The second group has only 150 participants.'),
        ('Check the smallest count', r'24\lt p\le150', 'Choice D. Exactly 24 gives only 60 votes, so the smallest possible whole count is 25.')),
    ('1.5', 22): (
        'Third side of a triangle', 'Which endpoints would produce a straight segment?',
        'Compare the longest possible side with the sum of the other two. Consider both x and 12 as candidates.',
        ('Find the upper bound', r'x\lt6+12=18', 'The two known sides together must exceed the third side.'),
        ('Find the lower bound', r'6+x>12\quad\Rightarrow\quad x>6', r'The other condition \(12+x>6\) is automatic for a positive length.'),
        ('Exclude the endpoints', r'6\lt x\lt18', 'Choice C. Equality at either end puts all three vertices on one line.')),
    ('1.5', 25): (
        'Above the line', 'Does the height need to be above or below the boundary?',
        'Compute the boundary at each x-value. Compare the signed y-values carefully.',
        ('Read the inequality', r'y>7x-19', 'Only points strictly above the line qualify.'),
        ('Compare heights', r'7(2)-19=-5,\qquad -3>-5', r'The point \((2,-3)\) is two units above its boundary.'),
        ('Rule out the others', r'-32\lt -26,\quad-20\lt -19,\quad-14\lt9', 'Choice C. A, B and D are all below the required line.')),
    ('1.5', 27): (
        'Between two lines', 'Are points on either boundary allowed?',
        'Write the lower and upper limits together. Reject equality at either end.',
        ('Combine the restrictions', r'x+2\lt y\lt -4x-1', 'Both inequalities are strict. The boundaries themselves are excluded.'),
        ('Exclude boundary errors', r'x=-1\quad\Rightarrow\quad 1\lt y\lt3', r'B hits the lower boundary. A exceeds its upper bound of \(-5\), and D falls below its lower bound of \(-1\).'),
        ('Check the overlap', r'0\lt 2\lt7', r'Choice C. At \(x=-2\), the height 2 satisfies both conditions.')),
    ('1.5', 29): (
        'Calories per mile', 'What are the units of the middle expression?',
        'Divide the total calories by the number of miles to obtain calories per mile.',
        ('Express the rate', r'\text{calories per mile}=\frac{y}{14}', r'The variable \(y\) counts calories over the entire run.'),
        ('Apply both limits', r'120\le \frac{y}{14}\le135', 'The average per mile lies between the given rates, including both limits.'),
        ('Check the total', r'1{,}680\le y\le1{,}890', 'Choice D. Multiplying by 14 gives the correct endpoints for the entire run.')),
    ('1.5', 31): (
        'One strict boundary', 'Which boundary includes its points?',
        'Write a lower and upper bound for the height. Look carefully at the two different comparison symbols.',
        ('Order the bounds', r'-2x+1\lt y\le\tfrac12x+3', 'Equality is allowed at the upper boundary only.'),
        ('Test the distractors', r'2>1.5,\qquad 5>4,\qquad -7=-7', 'A and B exceed their upper bounds. C lies on the excluded lower boundary.'),
        ('Verify the remaining point', r'1\lt2\le3', r'Choice D. At \(x=0\), the point \((0,2)\) satisfies both conditions.')),
}
