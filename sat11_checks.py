"""Reviewed SAT 1.1 extensions. 0–3 are solve, transfer and spaced checks.
4 asks about a relationship. 5 asks for a correction or counterexample.
All cards use an independent parameter stream and the shared grading service.
"""
from fractions import Fraction
from random import Random

from sat11_variants import make_card, _typeset as tex


def number(q, answer, hint, why, errors=None, reason=None, seed=0):
    card = dict(q=tex(q), answer=str(Fraction(answer)), hint=tex(hint),
                why=tex(why), errors={str(k):tex(v) for k,v in (errors or {}).items()})
    if reason:
        text, good, miss, other, cue, explain = reason
        options = [good, miss, other]
        Random(f"reason:{seed}:{q}").shuffle(options)
        card["reason"] = dict(q=tex(text), choices=list(map(tex,options)), answer=options.index(good),
                              hint=tex(cue), why=tex(explain))
    return card


def foundation(skill, stage, a, b, seed):
    c = a*b
    d = 2 + (seed*3)%7
    if d == b:
        d += 1
    if skill == 5:
        if stage == 0:
            return number(f"Solve @{a}x-{d}={c-d}@.", b,
                          "What must be added to both sides before dividing?",
                          f"Add @{d}@ to get @{a}x={c}@. Divide by @{a}@. Substituting @{b}@ gives @{c}-{d}={c-d}@.",
                          {c:"That is the value of the whole variable term. How many copies of x is it?"})
        if stage == 1:
            return number(f"A bike rental costs {d} dollars to start and {a} dollars per hour. The bill is {c+d} dollars. How many hours did you ride?",
                          b,"Which part of the bill stays the same for any number of hours?",
                          f"Subtract the fixed fee, then divide. @({c+d}-{d})/{a}={b}@ hours.",
                          {c:"This counts dollars, not hours. What is the cost of one hour?"},
                          ("Why subtract before dividing?", "Only the remaining charge depends on the hours.",
                           "The fixed fee is paid every hour.", "The rate is the total bill.",
                           "Imagine renting for zero hours.",f"Even at zero hours, the fee is {d} dollars. Each additional hour adds {a} dollars."),seed)
        if stage == 2:
            return number(f"Find @x@ if @{a}(x+{b})={3*c}@.",2*b,
                          "Undo the outside multiplication first.",f"Divide by @{a}@ to get @x+{b}={3*b}@, so @x={2*b}@.")
        return number(f"A scale balances {a} sealed bags and an extra weight of {d} g against {c+d} g. Every bag has equal mass. How many grams are in two bags?",
                      2*b,"Find one bag first. Read the last sentence again.",
                      f"The bags alone weigh @{c+d}-{d}={c}@ g. Each weighs @{b}@ g, so two weigh @{2*b}@ g.",
                      {b:"You found one bag. How many bags are requested?"},
                      ("Why can the loose weight be removed from this calculation?", "We subtract its mass from both sides.",
                       "It has no mass.", "We can change the left side alone.",
                       "What must happen on the opposite pan?", "An equal decrease preserves equality."),seed)
    if stage == 0:
        return number(f"What value of @k@ makes @{a}(x+{b})={a}x+k@ true for every real @x@?",
                      c,"Evaluate both sides at zero, then compare their rates of change.",
                      f"Expanding gives @{a}x+{c}@. Both coefficients already agree, so @k={c}@.")
    if stage == 1:
        return number(
            f"For all real @x@, compare @y={a}x+{b}@ and @y=mx+{b+a}@. Which slope @m@ makes the lines parallel and distinct?",
            a,"What change in height does each line make in one horizontal unit?",
            f"The slopes must match, @m={a}@. The intercepts differ by @{a}@.",
            reason=("Why is there no intersection?", "The vertical gap stays nonzero and constant.",
                    "Equal slopes force identical lines.","The slopes are negative.",
                    "Compare the heights at zero and again at one.","With equal slopes the intercept difference never changes."),seed=seed)
    if stage == 2:
        return number(f"Find the one solution of @{a+1}x+{b}={a}x+{b+c}@.",c,
                      "Remove the same number of copies of x from both sides.",
                      f"Subtract @{a}x+{b}@ from each side. One copy of @x@ remains, equal to @{c}@.")
    return number(f"The equation @{a}(x-{b})={a}x+k@ is an identity for one special value of @k@. Find that value.",
                  -c,"Expand the left side and keep the sign of the constant.",
                  f"At @k=-{c}@ both sides are identical. Every other constant leaves a contradiction.",
                  reason=("At that special value, how many solutions are there?", "Infinitely many", "Exactly one", "None",
                          "Can two different inputs both work?","Both sides are the same expression for every real input."),seed=seed)


def generate(skill, stage, seed):
    if stage < 4 and skill not in (5,6):
        return make_card(skill, stage, seed)
    if stage not in range(6) or type(seed) is not int or seed < 0:
        raise ValueError("Invalid card")
    a = (3, 5, 4, 7, 6, 2, 9, 8)[seed % 8]
    b = 5 + seed + stage * 2
    c = a*b
    if stage < 4:
        if skill not in (5,6):
            raise ValueError("Unknown foundation")
        return foundation(skill,stage,a,b,seed)
    if stage == 4:
        forms = {
            5:(f"@{a}x-{b}={c}@. What signed number must be added to both sides to leave only @{a}x@ on the left?",
               b,"Which number combines with the negative constant to make zero?",f"@-{b}+{b}=0@, so add @{b}@ on each side."),
            6:(f"Both sides of @{a}x+{b}={a}x+k@ change at the same rate. For which @k@ do their graphs coincide?",
               b,"Compare the heights at zero.",f"Equal slopes and equal intercepts give the same line. @k={b}@."),
            9:(f"On the boundary of @n>{b}@, what value does @-{a}n@ approach?",
               -c,"Find the excluded endpoint before multiplying.",f"At @n={b}@ the expression is @-{c}@. Larger inputs make it smaller."),
            11:(f"The claim is that every real @x@ satisfies @{a}x+{b}={a+1}x+{b}@. Test @x={a}@. By how much does the right side exceed the left?",
                a,"Subtract the entire left side from the right.",f"The difference is @x@, or @{a}@ here. One failure disproves the claim."),
            14:(f"A timer reads {b} minutes when you arrive and {b+a} minutes when the tank empties. How many minutes did you observe?",
                a,"Which interval begins when you arrive?",f"The clock already showed {b}. You observed @{b+a}-{b}={a}@ minutes."),
            16:(f"A {10*b} dollar bag is discounted by 20%, then by 10%. What price in dollars is the second discount based on?",
                8*b,"Find the price immediately before the second discount.",f"The first cut leaves @0.8({10*b})={8*b}@ dollars. This is the second base."),
            19:(f"@{a}(x+{b})=px+q@ holds for every input. Which value must @q@ have?",
                c,"Set x to zero.",f"With @x=0@ the variable terms vanish, giving @q={c}@."),
            21:(rf"In @\frac{{{c}x+{a+1}}}{{{a}}}@, what is the coefficient of @x@?",
                b,"Which multiplier sits outside the entire numerator?",rf"@{c}/{a}={b}@. The constant is also divided by @{a}@."),
            23:(f"If @b=-{b}@, what constant does @-{a}b@ contribute?",
                c,"Write the negative input in parentheses.",f"@(-{a})(-{b})={c}@. Two negative factors give a positive product."),
            25:(f"Two points are @{b}@ units from @{a}@. What is the sum of their coordinates?",
                2*a,"The two points are symmetric around the center.",f"Add @({a}-{b})+({a}+{b})={2*a}@. The distances cancel."),
            27:(f"A box contains {5*b} cards. Four fifths are used. How many cards are left before anyone shares them?",
                b,"Which fraction remains after four fifths are gone?",rf"One fifth remains, @\frac{{1}}{{5}}({5*b})={b}@ cards.")
        }
    else:
        forms = {
            5:(f"Mia changes @{a}x-{b}={c}@ to @{a}x={c-b}@. Correct just the right side. What number belongs there?",
               c+b,"Which operation removed the negative constant on the left?",f"Add the same amount to both sides. The right side is @{c}+{b}={c+b}@."),
            6:(f"Someone says @{a}(x+{b})={a}x+{c}@ forces @x=0@. Disprove this by evaluating the left side at @x=1@. What do you get?",
               c+a,"Replace x with one before multiplying.",f"Both sides equal @{c+a}@ at @x=1@. In fact the expressions agree for all inputs."),
            9:(rf"A student says @n\ge {b}@ always makes @{a}x-{a}n={a}x-{c}@ impossible. Give a counterexample by entering a value of @n@.",
               b,"Inspect the included endpoint.",f"At @n={b}@ both constants are @-{c}@. The strict inequality matters."),
            11:(f"Lee says @{a}x+{c}={a}(x+b)@ has no solution for every @b@. Find the exception.",
                b,"When do the two constants agree?",f"@{a}b={c}@ at @b={b}@. This makes every real input work."),
            14:(f"At hour {a}, a pump has {b} hours left to run. A student reports {b} as the total time from startup. Correct the total in hours.",
                a+b,"Draw the first interval and the remaining interval.",f"The two intervals join, so @{a}+{b}={a+b}@ hours have elapsed."),
            16:(f"Ali adds two discounts of 50% and 20% on a {10*b} dollar jacket. Correct the final price in dollars.",
                4*b,"The second percentage acts on the reduced price.",f"Half is {5*b} dollars. The next cut leaves @0.8({5*b})={4*b}@ dollars."),
            19:(f"@{a}x+{b}=px+{b}@ checks out at zero. A student says any @p@ works for every @x@. Find the only valid @p@.",
                a,"Compare the changes from zero to one.",f"Zero checked only the constants. At one, @{a}+{b}=p+{b}@ forces @p={a}@."),
            21:(rf"A student writes @\frac{{{a}x+{c}}}{{{a}}}=x+{c}@. Replace the incorrect constant on the right.",
                b,"The denominator divides both terms.",f"Divide the constant too. @{c}/{a}={b}@."),
            23:(f"A classmate says @{a}x-b={a}x+{b}@ is an identity at @b={b}@. What value of @b@ actually works?",
                -b,"The constant on the left is the opposite of b.",f"Matching constants requires @-b={b}@, so @b=-{b}@."),
            25:(f"Luis lists only @{a+b}@ for @|x-{a}|={b}@. Find the missing solution.",
                a-b,"Move the same distance to the other side of the center.",f"The missing coordinate is @{a}-{b}={a-b}@. Its distance from @{a}@ is @{b}@."),
            27:(f"Two friends have {10*b} stickers. They give away 60% and divide the rest equally. One says each gets {4*b}. Correct the number per person.",
                2*b,"Is the reported number a total or one share?",f"The remaining {4*b} stickers form two equal groups of {2*b}.")
        }
    return number(*forms[skill])
