"""Generated supplemental practice for this local SAT Math 1.1 revision.

The templates are original extensions written for this revision. They are
separate from Jack Zeng’s source questions, answer keys and official scores.

Each (skill, stage) has its own increasing seed. A small cycling parameter
varies the structure while a second, unbounded parameter makes each stem
distinct. Keep the answer, reasoning key and diagnostics on the server.
Stages: 0 independent, 1 transfer, 2 next day, 3 one week.
"""
from fractions import Fraction as F
import random
import re


def _typeset(text):
    return re.sub(r"@([^@]+)@", lambda m: r"\(" + m[1] + r"\)", text)


def _frac(x):
    x = F(x)
    if x.denominator == 1:
        return str(x)
    return ("-" if x < 0 else "") + rf"\frac{{{abs(x.numerator)}}}{{{x.denominator}}}"


def _number(q, answer, hint, why, errors, reason):
    return q, F(answer), hint, why, errors, reason


def _choice(q, options, hint, why, reason):
    # First option is the key in authored templates only. Shuffle at delivery.
    return (q, list(options), hint, why, {i: value for i, value in enumerate(options.values()) if i}, reason)


def _reason(q, good, miss, other, why, *, hint=None):
    return (q, [good, miss, other], why, hint)


def _bounds(stage, p, h):
    if stage == 0:
        b = p * h + 1
        return _number(
            f"Let @n>{h}@. For what value of @k@ does @-{p}(kx+n)={b}x-{p*h}@ have no solution?",
            F(-b, p),
            "Expand the left side. Which terms must cancel?",
            rf"Matching slopes gives @-{p}k={b}@, so @k={_frac(F(-b,p))}@. The left constant @-{p}n@ is below @-{p*h}@.",
            {
                F(b, p): "Check the sign of the outside multiplier.",
                b: "The coefficient includes a factor outside the parentheses.",
            },
            _reason(
                f"Why is @n={h}@ excluded?",
                "The constants would match.",
                "The slopes would change.",
                "The division would be undefined.",
                f"At the endpoint both constants equal @-{p*h}@.",
            ),
        )
    if stage == 1:
        return _choice(
            f"Which condition guarantees that @{p}(2x-n)={2*p}x-{p*h}@ has no solution for every allowed @n@?",
            {
                f"@n>{h}@": None,
                rf"@n\ge {h}@": "Try the endpoint. Does it make both sides identical?",
                rf"@n\le {h}@": "The boundary is allowed. What happens there?",
                f"@n>{h-1}@": "Test the first integer above this bound.",
            },
            "Find the one value that makes the constants equal.",
            f"Cancel @{2*p}x@ to get @-{p}n=-{p*h}@. Only @n={h}@ works, and only @n>{h}@ among the choices excludes it.",
            _reason(
                "Which other restriction would also work?",
                f"@n<{h}@",
                rf"@n\ge {h}@",
                f"@n={h}@",
                f"Any restriction excluding @{h}@ keeps the constants different.",
            ),
        )
    if stage == 2:
        return _number(
            f"For some real @n>{h}@, @-{p}(3x+n)=-{3*p}x+r@ holds for all @x@. What is the greatest possible integer @r@?",
            -p * h - 1,
            "Compare the constants. What happens to the inequality when you multiply by a negative?",
            f"@r=-{p}n@ gives @r<-{p*h}@. The greatest integer below this boundary is @{-p*h-1}@.",
            {
                -p * h: "The bound on the variable is strict. Can it equal the endpoint?",
                -p * h + 1: "A negative multiplier reverses the inequality.",
            },
            _reason(
                "What makes this an identity?",
                "Both coefficients and constants match.",
                "The constants have opposite signs.",
                "The coefficients differ.",
                "The two expressions agree at zero and have the same rate of change.",
            ),
        )
    # Positive integer n and a rebate applied to every ticket.
    return _number(
        f"A club buys @{p}@ tickets at @x@ dollars each. Each ticket gets a rebate of @n@ dollars, where @n@ is a positive integer below @{h}@. "
        f"The total is written as @{p}x-c@. What is the largest possible @c@?",
        p * (h - 1),
        "First find the largest allowed rebate on one ticket.",
        f"The largest rebate is @{h-1}@ dollars per ticket. Distributing gives @c={p}({h-1})={p*(h-1)}@.",
        {
            p * h: "A rebate equal to the bound is excluded.",
            h - 1: "That covers one ticket. How many receive the rebate?",
        },
        _reason(
            f"At that maximum, how does the total change if each ticket costs 1 dollar less?",
            f"It falls by @{p}@ dollars.",
            "It falls by 1 dollar.",
            "It stays the same.",
            f"The fixed rebate stays the same on each of the @{p}@ tickets.",
        ),
    )


def _logic(stage, p, h):
    if stage == 0:
        return _choice(
            f"Kai claims that @{p}x+{p*h}=a(x+b)@ can have no solution only if @b=0@. Which pair @(a,b)@ disproves the claim?",
            {
                f"@({p},{h-1})@": None,
                f"@({p},0)@": "This meets the claimed requirement. A counterexample must break it.",
                f"@({p},{h})@": "Expand the right side. When do both sides agree?",
                f"@({p+1},{h-1})@": "The slopes differ. How many intersections follow?",
            },
            "Find a pair with no solution and a nonzero second coordinate.",
            f"Using @({p},{h-1})@ leaves @{p*h}={p*(h-1)}@ after cancellation. So the equation has no solution with nonzero @b@.",
            _reason(
                "What must a counterexample do?",
                "Meet the premise and break the conclusion.",
                "Break the premise.",
                "Confirm one example.",
                "A single exception disproves a universal claim.",
            ),
        )
    if stage == 1:
        return _number(
            f"Jo claims that @{p}(x-{h})={p}x+c@ has no solution for every negative @c@. Give a value of @c@ that disproves this.",
            -p * h,
            "What negative constant makes the entire equation true?",
            f"Expanding gives @{p}x-{p*h}@. With @c=-{p*h}@ both sides are identical, disproving Jo’s claim.",
            {
                p * h: "The counterexample must use a negative value.",
                -h: "The outside factor also multiplies the constant.",
            },
            _reason(
                "How many inputs work for your counterexample?",
                "All real inputs.",
                "Only zero.",
                "None.",
                "Cancel the identical variable terms. The constants agree.",
            ),
        )
    if stage == 2:
        return _number(
            f"Two distinct points lie on both @y={p}x+{p*h}@ and @y=a(x+b)@. Find @a+b@.",
            p + h,
            "Can two different straight lines share more than one point?",
            f"The lines coincide. Thus @a={p}@ and @ab={p*h}@, so @b={h}@. Their sum is @{p+h}@.",
            {
                p + p * h: "Is the intercept the second parameter or the product of both parameters?",
                p: "You have the slope. The question asks for a sum.",
            },
            _reason(
                "Why are two shared points enough?",
                "Two distinct points determine a line.",
                "Any shared point fixes the slope.",
                "All lines intersect twice.",
                "Different slopes would allow just one intersection.",
            ),
        )
    return _number(
        f"Two rentals cost @{p}t+{h}@ and @{p+1}t+b@ dollars for @t@ hours. Lee says that matching costs at 2 hours guarantee matching costs at every hour. "
        f"Find @b@ to disprove the claim.",
        h - 2,
        "Make the costs match at 2 hours. Would they match at 3 hours too?",
        f"At 2 hours both must cost @{2*p+h}@ dollars. This gives @b={h-2}@. After one more hour, the second rental costs a dollar more.",
        {
            h: "The fixed fees would match. Do the costs match after 2 hours?",
            h + 2: "The second rental charges more per hour. Which fixed fee should be lower?",
        },
        _reason(
            "What makes a second match impossible?",
            "The hourly rates differ.",
            "Both costs increase.",
            "The time is positive.",
            "Each additional hour adds another dollar to the gap.",
        ),
    )


def _time(stage, p, h):
    r = p + 6
    if stage == 0:
        return _number(
            f"A tank drains at a constant rate. It holds @{r*(h+3)}@ liters at first and @{r*h}@ liters after 3 minutes. How many more minutes until it is empty?",
            h,
            "Find the loss in one minute. Which reading starts the remaining interval?",
            f"The tank loses @{3*r}@ liters in 3 minutes, or @{r}@ per minute. The remaining water lasts @{r*h}/{r}={h}@ more minutes.",
            {
                h + 3: "That counts from the beginning. Which minutes have already passed?",
                r * h: "This is a volume. Divide by a rate to get minutes.",
            },
            _reason(
                "What time span determines the rate?",
                "The first 3 minutes.",
                "The time after the tank empties.",
                "One second.",
                "The measured loss occurred during those 3 minutes.",
            ),
        )
    if stage == 1:
        h += p
        return _number(
            f"A drone rises steadily. At 2 seconds it is @{2*r+h}@ m high. At 5 seconds it is @{5*r+h}@ m high. How many meters high was it at 0 seconds?",
            h,
            "Use the difference in both times and heights, then work backward.",
            f"It climbs @{3*r}@ m in 3 seconds, so its rate is @{r}@ m/s. At zero it was @{2*r+h}-2({r})={h}@ m high.",
            {
                2 * r + h: "The first reading comes after the start.",
                h + 4 * r: "To return to time zero, should the height increase or decrease?",
            },
            _reason(
                "Why divide the rise by 3?",
                "The readings are 3 seconds apart.",
                "The first reading was at 3 seconds.",
                "The starting height is zero.",
                "Elapsed time is the difference between the readings.",
            ),
        )
    if stage == 2:
        return _number(
            f"A printer runs at a constant rate. At minute 4, @{r*(h+2)}@ pages remain. At minute 6, @{r*h}@ remain. How many minutes after the start will the job finish?",
            h + 6,
            "How many pages disappear each minute? Add the final interval to the second reading.",
            f"The printer produces @{2*r}/2={r}@ pages per minute. The final @{r*h}@ pages take @{h}@ minutes. Total time is @6+{h}={h+6}@ minutes.",
            {
                h: "This counts only the time after the second reading.",
                h + 2: "This counts from minute 4. When did the job start?",
            },
            _reason(
                "Which length of time belongs in the rate calculation?",
                "2 minutes.",
                "4 minutes.",
                "6 minutes.",
                "The readings are two minutes apart.",
            ),
        )
    return _number(
        f"Two model cars race from the same point at constant speeds of @{r}@ and @{r+3}@ cm/s in the same direction. The slower car starts @{3*h}@ seconds earlier. How many seconds does the faster car need to catch up?",
        r * h,
        "Find the head start in centimeters, then find how fast the gap closes.",
        f"The lead is @{r}({3*h})={3*r*h}@ cm. The gap closes at 3 cm/s. Catching up takes @{3*r*h}/3={r*h}@ seconds.",
        {
            3 * r * h: "You have a distance. How many centimeters of it disappear each second?",
            r * h + 3 * h: "Use the faster car’s start as time zero.",
        },
        _reason(
            "Which rate measures how fast the lead shrinks?",
            "The difference of speeds.",
            "The sum of speeds.",
            "The speed of the faster car alone.",
            "Both cars travel in the same direction. Only the speed advantage closes the gap.",
        ),
    )


def _discount(stage, p, h):
    # Two discounts in multiples of five. All listed prices yield exact cents.
    a, b = 5 * p, 5 * (2 + (h % 7))
    keep = F((100 - a) * (100 - b), 10000)
    price = 20 * (h + 5 + stage * 2)
    first = price * F(100 - a, 100)
    paid = price * keep

    def money(v):
        cents = v * 100
        assert cents.denominator == 1
        return f"{int(cents)//100}.{int(cents)%100:02d}"

    def price_errors(value, message):
        # A student may enter the calculator result or round it to cents.
        # Only the hint lookup has aliases. Grading still uses exact equality.
        cents = value * 100
        rounded = (round(cents), int(cents + F(1, 2)))
        return {value: message, **{F(v, 100): message for v in rounded}}

    rate = _frac(keep)
    if stage == 0:
        factors = rf"@0.{100-a}\times 0.{100-b}@"
        return _number(
            rf"A jacket costs @\${money(paid)}@ after @{a}\%@ off and then @{b}\%@ off the reduced price. What was the original price in dollars?",
            price,
            "Start with a list price of 100 dollars. How much is left after each discount?",
            rf"The customer pays @0.{100-a}\times 0.{100-b}={rate}@ of the list price. "
            rf"Undo both discounts by dividing. @{money(paid)}\div {rate}={price}@ dollars.",
            {
                first: "That reverses only the last reduction.",
                **price_errors(
                    paid / F(100 - a - b, 100),
                    rf"Adding the discounts uses the same base twice. The second @{b}\%@ comes off the reduced price. "
                    rf"Multiply {factors} to find the fraction paid.",
                ),
                **price_errors(
                    paid * keep,
                    rf"Multiplying takes both discounts again. The list price must exceed @\${money(paid)}@. "
                    rf"Divide by the product {factors} to work backward.",
                ),
            },
            _reason(
                "What is the base of the second discount?",
                "The price after the first discount.",
                "The list price.",
                "The final price.",
                "The second reduction acts on the new price tag.",
            ),
        )
    if stage == 1:
        return _number(
            rf"A bike listed at @\${price}@ is marked down @{a}\%@. A coupon lowers the sale price to @\${money(paid)}@. What percent of the sale price did the coupon remove? Enter the number only.",
            b,
            "Find the amount saved by the coupon alone. Which price was on the tag just before the coupon?",
            rf"The sale price is @{first}@ dollars. The coupon saves @{money(first-paid)}@ dollars. Dividing by @{first}@ gives @{b}\%@.",
            {
                100 - b: "This is the percentage paid. What portion was removed?",
                (first - paid) * 100 / price: "That uses the list price. Use the already reduced price.",
            },
            _reason(
                "Which price belongs in the denominator?",
                rf"@\${first}@",
                rf"@\${price}@",
                rf"@\${money(paid)}@",
                "A percent change uses the amount immediately before that change.",
            ),
        )
    if stage == 2:
        return _number(
            rf"One shop offers @{a}\%@ off, then @{b}\%@ off the new price. Another offers @\${money(price-paid)}@ off the same list price. At what list price in dollars do the deals tie?",
            price,
            "Calculate the fraction saved by the first shop. Match that saving to the second offer.",
            f"The first shop saves @{_frac(1-keep)}@ of the price. Dividing @{money(price-paid)}@ by that fraction gives @{price}@ dollars.",
            {
                paid: "That is the price after both discounts.",
                **price_errors(
                    (price - paid) * 100 / (a + b),
                    "Adding discounts treats both as percentages of the list price.",
                ),
            },
            _reason(
                "Why compare savings?",
                "Both shops start at the same price.",
                "The discount rates are identical.",
                "The list prices differ.",
                "Equal savings from the same base give equal costs.",
            ),
        )
    return _number(
        rf"A store can take @{a}\%@ off a @\${price}@ tent and then subtract @\${h}@, or subtract @\${h}@ first and then take @{a}\%@ off. How many dollars cheaper is the first deal?",
        F(a * h, 100),
        "Write both final prices. Which deal applies the percentage to a larger amount?",
        rf"The first deal applies the percentage to @\${h}@ more. That saves an extra @{a}\%@ of @\${h}@, or @\${money(F(a*h,100))}@.",
        {
            0: "One discount is a fixed amount. Does the percent apply to the same base in both orders?",
            h: "Both deals include the same fixed reduction. Compare only the percentage savings.",
        },
        _reason(
            "When would changing the order leave the price unchanged?",
            "Both discounts are percentages.",
            "The fixed discount doubles.",
            "The original price doubles.",
            "Two percentage discounts multiply the price by two factors. Their product is unchanged by order.",
        ),
    )


def _identity(stage, p, h):
    if stage == 0:
        return _number(
            rf"For every real @x@, @\frac{{{2*p}x-{2*h}}}{{2}}+\frac{{s}}{{3}}=r(x+2)@. Find @s@.",
            3 * (2 * p + h),
            "Match the slopes. Then set the input to zero.",
            rf"@r={p}@, so @-{h}+\frac{{s}}{{3}}={2*p}@. Multiply by 3 after adding @{h}@ to get @s={3*(2*p+h)}@.",
            {
                2 * p + h: "This gives one third of the requested constant.",
                p: "That is the slope. Compare the constant terms next.",
            },
            _reason(
                "Which value isolates the constants?",
                "@x=0@",
                "@x=1@",
                "@x=2@",
                "At zero the variable terms vanish.",
            ),
        )
    if stage == 1:
        return _number(
            f"Find @u+v@ if @{p}(2x-{h})+v=u(x+1)@ for every @x@.",
            p * (h + 4),
            "Expand both sides. Which term on the right is also its slope?",
            f"@u={2*p}@. At zero, @v-{p*h}={2*p}@, so @v={p*(h+2)}@. The sum is @{p*(h+4)}@.",
            {
                p * (h + 2): "You found the adjustment. What sum is requested?",
                2 * p: "You have the slope. What adjustment also matches the constants?",
            },
            _reason(
                "Which single test forces the right side to be zero?",
                "@x=-1@",
                "@x=1@",
                "@x=0@",
                "A factor becomes zero when its input is the opposite of 1.",
            ),
        )
    if stage == 2:
        return _number(
            f"Two robots stay together. Their positions in meters at time @t@ seconds are @{p}t+{h}@ and @a(t-3)+b@. Find @b@.",
            3 * p + h,
            "Choose a time when the term involving the unknown speed vanishes.",
            f"At @t=3@ the second robot is at @b@. The first is at @{p}(3)+{h}={3*p+h}@ meters.",
            {
                h: "That is the position at time zero. Which time removes the unknown coefficient?",
                3 * p: "Include the starting position.",
                -3 * p + h: "Check the sign of the time shift.",
            },
            _reason(
                "What must match as time passes?",
                "Their speeds.",
                "Their distance from zero must be fixed.",
                "Their speeds must be zero.",
                "Equal position at every time requires the same rate of change.",
            ),
        )
    return _number(
        f"Two straight lines have equations @y={p}x+{h}@ and @y=m(x-2)+n@. They meet at both @x=1@ and @x=4@. Find @n-m@.",
        p + h,
        "How many points can two different straight lines share?",
        f"These are the same line. The slope is @m={p}@. At @x=2@, @n={2*p+h}@, giving @n-m={p+h}@.",
        {
            2 * p + h: "This is the second parameter alone. Read the requested difference.",
            h: "This is the intercept. Evaluate the second expression at 2.",
        },
        _reason(
            "If only the second line moves up one unit, how many points do the lines share?",
            "None.",
            "One.",
            "Infinitely many.",
            "The common slope remains unchanged while the intercepts differ.",
        ),
    )


def _fractions(stage, p, h):
    b = 2 * h + 1
    if stage == 0:
        return _number(
            rf"For what @a@ does @\frac{{ax-1}}{{{p}}}=\frac{{{b}x+3}}{{{2*p}}}@ have no solution?",
            F(b, 2),
            "What factor changes the smaller denominator to the larger one?",
            rf"Clear both denominators. We need @2a={b}@, so @a={_frac(F(b,2))}@. The constants @-2@ and @3@ differ.",
            {
                b: "Clearing the fractions also multiplies the first numerator.",
                2 * b: "Check which numerator you doubled.",
            },
            _reason(
                "Which terms must cancel?",
                "The variable terms.",
                "The constants.",
                "All terms.",
                "A contradiction remains only when the variable terms cancel and the constants differ.",
            ),
        )
    if stage == 1:
        return _number(
            rf"For @\frac{{{p}x+c}}{{{p}}}=x-\frac{{{b}}}{{{2*p}}}@ to have no solution, exactly one value of @c@ must be excluded. Which one?",
            F(-b, 2),
            "Find the constant that would make the equation hold for every input.",
            rf"After clearing denominators, the constants match when @2c=-{b}@. Exclude @c={_frac(F(-b,2))}@.",
            {
                F(b, 2): "Read the sign before the right fraction.",
                -b: "Check how the smaller denominator affects the numerator.",
            },
            _reason(
                "What happens at the excluded value?",
                "Every real input works.",
                "Only zero works.",
                "No input works.",
                "The variable terms already match. Equal constants make the equation an identity.",
            ),
        )
    if stage == 2:
        b = 3 * h + 1
        return _number(
            rf"The equation @\frac{{{3*p}x-1}}{{{p}}}=\frac{{{b}x+2}}{{d}}@ has no solution. Find the positive denominator @d@.",
            F(b, 3),
            "Simplify the slope of the left side first.",
            rf"The left slope is 3. Matching it requires @\frac{{{b}}}{{d}}=3@, so @d={_frac(F(b,3))}@. The constants have opposite signs.",
            {
                b: "Simplify the entire left coefficient first.",
                3 * b: "Should you multiply or divide when solving for the denominator?",
            },
            _reason(
                "Why can the constants never match?",
                "Their signs differ.",
                "Their denominators match.",
                "Both equal zero.",
                "The denominators are positive. One constant is negative and the other positive.",
            ),
        )
    return _number(
        rf"Two plans cost @\frac{{{b}t+{p}}}{{{p}}}@ and @rt+3@ dollars for @t@ hours. For what @r@ will the graphs be parallel?",
        F(b, p),
        "Find the cost per hour in the first expression.",
        rf"The first plan charges @{_frac(F(b,p))}@ dollars per hour plus 1 dollar. Its fixed fee differs from 3, so use @r={_frac(F(b,p))}@.",
        {
            b: "The denominator applies to the variable term too.",
            F(p, b): "Check which quantity divides the coefficient.",
            F(b, p) + 1: "Look for the hourly rate. The fixed fee is separate.",
        },
        _reason(
            "If both hourly rates match, what is the cost gap at 10 hours?",
            "2 dollars.",
            "20 dollars.",
            "0 dollars.",
            "The time charges cancel. Only the fixed fees of 3 and 1 dollars remain.",
        ),
    )


def _signs(stage, p, h):
    c = p * h
    if stage == 0:
        return _choice(
            f"Which pair @(a,b)@ makes @ax-b=-{p}(2x-{h})@ have no solution?",
            {
                f"@({-2*p},{c})@": None,
                f"@({-2*p},{-c})@": "The second coordinate is negative. What sign results after subtracting it?",
                f"@({2*p},{c})@": "Match the signs of the slopes first.",
                f"@({2*p},{-c})@": "Test zero. Do the constants already agree?",
            },
            "Distribute the negative multiplier. Then compare the left constant to the right.",
            f"The right side is @{-2*p}x+{c}@. With @a={-2*p}@ and @b={c}@, cancellation leaves @-{c}={c}@.",
            _reason(
                "What if you reverse the sign of the chosen second coordinate?",
                "Both sides become identical.",
                "The slope changes.",
                "Only zero works.",
                "Subtracting a negative makes the left constant positive.",
            ),
        )
    if stage == 1:
        offset = 2 * h + 1
        return _number(
            f"If @{p}x-b={p+1}x+{offset}@ has the solution @x=-{h}@, find @b@.",
            -h - 1,
            "Insert the given negative input. Are you solving for the parameter or its opposite?",
            f"Subtract @{p}x@ to get @-b=x+{offset}@. At @x=-{h}@ this gives @-b={h+1}@, so @b={-h-1}@.",
            {
                h + 1: "This is the value after negation. Undo the minus sign.",
                -3 * h - 1: "The given input is negative. Check its sign.",
            },
            _reason(
                "What happens to the solution if only the sign before the parameter changes?",
                f"It becomes @-{3*h+2}@.",
                f"It becomes @{h}@.",
                "It stays the same.",
                f"The new equation reduces to @b=x+{offset}@. Put @b={-h-1}@ back in.",
            ),
        )
    if stage == 2:
        return _number(
            f"The equation @{p}x-q={p}x+{h}@ holds for every @x@. Replace the minus before @q@ with a plus. What is the new left constant?",
            -h,
            "First recover the parameter from the original equation at zero.",
            f"Originally @-q={h}@. Thus @q=-{h}@, which becomes the new left constant.",
            {
                h: "That was the original constant. Which sign has changed?",
                0: "The variable terms disappear, but the constant remains.",
            },
            _reason(
                "How many values solve the new equation?",
                "None.",
                "One.",
                "Infinitely many.",
                "The two sides have matching slopes and opposite nonzero constants.",
            ),
        )
    return _number(
        f"A line @y={p}x-b@ passes through @(-{h},0)@. Its intercept is reflected across zero to make @y={p}x+b@. What is the new vertical intercept?",
        -c,
        "Substitute the known point to find the original vertical intercept. Then reflect it.",
        f"The original intercept is @-b={c}@. Its opposite is @b=-{c}@.",
        {
            c: "This is the original intercept. Reflect it across zero.",
            -h: "The given point lies on the horizontal axis. Find the vertical intercept.",
        },
        _reason(
            "Where does the new line cross the horizontal axis?",
            f"@x={h}@",
            f"@x=-{h}@",
            "@x=0@",
            f"Setting the new height to zero gives @{p}x={c}@.",
        ),
    )


def _distance(stage, p, h):
    d = p + h
    if stage == 0:
        d += 2
        return _number(
            rf"Find the positive solution of @{p}|x+{h}|={d*(p+1)}-|x+{h}|@.",
            p + 2,
            "Call the repeated distance a single variable. Where is its center?",
            rf"@({p}+1)|x+{h}|={d*(p+1)}@ gives a distance of @{d}@. Starting at @-{h}@, the two points are @{-h-d}@ and @{p+2}@.",
            {
                d: "You found the distance. Where on the number line do you start?",
                -h - d: "That is the negative solution. Which point is on the other side?",
                h + d: "Check the sign of the center.",
            },
            _reason(
                "Why are there two candidates?",
                "The distance is positive.",
                "The center is positive.",
                "All absolute values give two solutions.",
                "A positive distance gives one point on each side of the center.",
            ),
        )
    if stage == 1:
        return _number(
            f"Find the greatest integer @k@ for which @|x-{d*(p+1)}|={p+1}k@ has two distinct positive solutions.",
            d - 1,
            "The left point must stay strictly to the right of zero. How far can it travel?",
            rf"The two positions are @{d*(p+1)}\pm {p+1}k@. We need @0<k<{d}@. The greatest integer allowed is @{d-1}@.",
            {
                d: "This places the left point at zero. Is zero positive?",
                0: "Both points would coincide. How many distinct solutions would remain?",
            },
            _reason(
                f"How many positive solutions remain at @k={d}@?",
                "One.",
                "Two.",
                "None.",
                "The left point is zero, while the right point is still positive.",
            ),
        )
    if stage == 2:
        return _number(
            f"A sensor on a straight track triggers at exactly two positions, @{-(p+2*h)}@ m and @{p}@ m. Each is equally far from a beacon. What is the beacon’s coordinate in meters?",
            -h,
            "Find the midpoint of the two signed positions.",
            f"The average is @({-(p+2*h)}+{p})/2=-{h}@ m. Both positions are @{d}@ m from that point.",
            {
                d: "That is a distance. The coordinate may be negative.",
                h: "Which endpoint is farther from zero?",
                -2 * h: "After adding the endpoints, what gives their average?",
            },
            _reason(
                "What is the full distance between the two trigger positions?",
                f"@{2*d}@ m",
                f"@{d}@ m",
                f"@{p}@ m",
                "The two equal distances add together.",
            ),
        )
    return _number(
        f"A gate sits at marker @{p}@ on a straight path. One camera is at marker @-{h}@. Another camera is equally far from the gate on the other side. What is its marker?",
        2 * p + h,
        "Find the distance from the first camera to the gate, then continue past the gate by that distance.",
        f"The gate is @{p}+{h}={d}@ units from the first camera. The other marker is @{p}+{d}={2*p+h}@.",
        {
            d: "This is the distance from the gate. Add the gate’s coordinate.",
            h: "Reflection across zero would do that. Where is the gate?",
        },
        _reason(
            "Both cameras slide 1 unit right. Where should the gate move to stay centered?",
            "1 unit right.",
            "2 units right.",
            "It should stay still.",
            "Both endpoints and their midpoint move by the same amount.",
        ),
    )


def _basket_reason(p, h):
    # Consecutive forms cycle through four different reasoning tasks. Keep
    # the original three-choice order before shuffling, including the key
    # position, so a pending response can still be checked on an upgrade.
    variant = p % 4
    if variant == 1:
        return _reason(
            f"Why is the larger basket @{h}@ peaches above the average?",
            "Each basket is equally far from the average.",
            "Both baskets exceed the average.",
            "The baker took half the total.",
            f"Move @{h}@ peaches from the larger basket to the smaller one. This closes the gap of @{2*h}@.",
            hint="Imagine moving peaches from the larger basket to the smaller one until they match.",
        )
    if variant == 0:
        return _reason(
            f"Keep the total fixed. If the gap grows by @{2*h}@ peaches, how does the larger basket change?",
            f"It gains @{h}@ peaches.",
            f"It gains @{2*h}@ peaches.",
            "It stays the same.",
            f"One basket gains what the other loses. Moving @{h}@ peaches increases the gap by @{2*h}@.",
            hint="Move one peach from the smaller basket to the larger one. How much does the gap grow?",
        )
    if variant == 2:
        return _reason(
            rf"If the baker uses @20\%@ instead, how many more peaches does each of the @{p}@ neighbors get?",
            f"@{2*h}@ more",
            f"@{4*h}@ more",
            f"@{8*h}@ more",
            rf"The extra @20\%@ is @{2*p*h}@ peaches. Split among @{p}@ neighbors, that adds @{2*h}@ each.",
            hint="Compare the old and new fractions left over. The question asks for the increase per neighbor.",
        )
    return _reason(
        f"What if @{2*p}@ neighbors share the same leftovers equally? How many peaches does each get?",
        f"@{3*h}@ peaches",
        f"@{6*h}@ peaches",
        f"@{12*h}@ peaches",
        f"Twice as many people share the same amount. Each share falls from @{6*h}@ to @{3*h}@.",
        hint="How many new shares must fit inside one old share?",
    )


def _shares(stage, p, h):
    total = 10 * p * h
    if stage == 0:
        return _number(
            rf"Two bins hold @{7*p*h}@ and @{3*p*h}@ liters. After @40\%@ of the combined water is used, @{p}@ teams split the rest equally. How many liters does each team get?",
            6 * h,
            "What fraction remains? Divide that part among the teams.",
            f"The bins hold @{total}@ liters. The teams share @{6*p*h}@ liters, so each gets @{6*h}@ liters.",
            {
                4 * h: "That splits the portion already used.",
                6 * p * h: "That is all the water left. How many teams share it?",
                10 * h: "This divides the total before the water is used.",
            },
            _reason(
                "Which operation finds one team’s amount?",
                f"Multiply the total by 0.6 and divide by @{p}@.",
                f"Multiply by 0.4 and divide by @{p}@.",
                "Multiply by 0.6 only.",
                "Each team receives an equal share of what remains.",
            ),
        )
    if stage == 1:
        return _number(
            rf"Two baskets hold @x@ and @x-{2*h}@ peaches. A baker uses @40\%@ of the total. Each of @{p}@ neighbors gets @{6*h}@ peaches, using up the rest. Find @x@.",
            5 * p * h + h,
            "Work backward from the amount received by all neighbors. What fraction of the original total was this?",
            f"They receive @{6*p*h}@ peaches. The total was @{6*p*h}/0.6={total}@. Thus @2x-{2*h}={total}@ and @x={5*p*h+h}@.",
            {
                total: "This combines both baskets. Which one holds more?",
                5 * p * h - h: "This is the smaller basket.",
                5 * p * h: "That is the average. The baskets have different counts.",
            },
            _basket_reason(p, h),
        )
    if stage == 2:
        return _number(
            rf"Two jugs hold @x@ and @x+{h}@ liters. Guests drink @50\%@ of the total. The rest goes equally to @{p}@ teams. How much must @x@ increase for each team to get @{h}@ more liters?",
            p * h,
            "If the input grows by one liter, how much does the combined amount grow?",
            f"An increase of @d@ adds @2d@ liters in all. Half reaches the teams. Each gets @d/{p}={h}@ extra liters, giving @d={p*h}@.",
            {
                2 * p * h: "This is the increase in both jugs together.",
                h: "That is the extra amount for one team. How many teams are there?",
            },
            _reason(
                "Why does the fixed difference drop out?",
                "It stays the same before and after.",
                "It always equals zero.",
                "Only one jug changes.",
                "The same fixed amount cancels when you subtract the original total from the new total.",
            ),
        )
    return _number(
        rf"A farm harvests @{total}@ apples. It donates @20\%@, then divides the rest into equal boxes. Each box holds @{4*h}@ apples. How many boxes does the farm fill?",
        2 * p,
        "Find the number available after the donation. How many groups of the stated size fit?",
        f"There are @{8*p*h}@ apples to pack. Dividing by @{4*h}@ gives @{2*p}@ full boxes.",
        {
            F(p, 2): "This packs the apples already donated.",
            F(5 * p, 2): "This packs the entire harvest. Remove the donation first.",
        },
        _reason(
            "If each box holds twice as many apples, how many full boxes are needed?",
            f"@{p}@",
            f"@{2*p}@",
            f"@{4*p}@",
            "The amount packed stays fixed. Doubling the box size halves the number of boxes.",
        ),
    )


_SKILLS = {
    9: _bounds,
    11: _logic,
    14: _time,
    16: _discount,
    19: _identity,
    21: _fractions,
    23: _signs,
    25: _distance,
    27: _shares,
}


# Ask a new question about the reasoning step once the calculation is correct.
# These are independent of the numerical hint and do not disclose an option.
_REASON_HINTS = {
    (9, 1): "Which restriction avoids the one value that makes the two constants match?",
    (9, 3): "Hold the rebate fixed. How many individual tickets change price?",
    (11, 1): "After substituting your constant, which terms remain when you cancel the variable terms?",
    (11, 3): "Imagine renting for one extra hour. What does each plan add to its bill?",
    (14, 1): "Draw a time line. How many one-second intervals separate the two readings?",
    (14, 3): "In the next second, how far does each car move toward the finish?",
    (16, 1): "Read the price tag immediately before the coupon is scanned.",
    (16, 3): "Which pair of operations could you swap without changing the product?",
    (19, 1): "Look at the factor @x+1@. Which input makes that factor vanish?",
    (19, 3): "Will a vertical shift change how fast the line rises?",
    (21, 1): "Substitute the excluded value. What happens to the constants after the variable terms cancel?",
    (21, 3): "Write down the two charges at ten hours and cancel the matching hourly charges.",
    (23, 1): "Keep the value of @b@ fixed. Replace @-b@ with @+b@ and solve again.",
    (23, 3): "Set the new height equal to zero. Which sign does the input need?",
    (25, 1): "Locate the left point at this boundary. Does it still count as positive?",
    (25, 3): "Shift both endpoints on a number line and compare the old and new midpoints.",
    (27, 3): "Pair up the original boxes. What does each pair become with the new capacity?",
}


def make_card(skill: int, stage: int, seed: int) -> dict:
    """Generate an ungraded follow-up. Use an increasing seed per skill and stage."""
    if (
        any(type(i) is not int for i in (skill, stage, seed))
        or skill not in _SKILLS
        or stage not in range(4)
        or seed < 0
    ):
        raise ValueError("Unknown skill, stage or seed")
    # Pair a cycled factor with an independent offset. Every eight forms
    # that factor returns but its partner grows by one. Avoid giving two
    # consecutive questions the same correct response even on a retry.
    round_index, place = divmod(seed, 8)
    p = (2, 5, 8, 3, 6, 9, 4, 7)[place]
    h = (8, 10, 6, 12, 11, 13, 7, 3)[place] + round_index
    q, key, hint, why, errors, reason = _SKILLS[skill](stage, p, h)
    rng = random.Random(f"np11.{skill}.{stage}.{seed}")

    def order(choices):
        indices = list(range(len(choices)))
        rng.shuffle(indices)
        return {"choices": [_typeset(choices[i]) for i in indices], "answer": indices.index(0)}, indices

    rq, options, rw, reason_hint = reason
    card = dict(
        q=_typeset(q),
        hint=_typeset(hint),
        why=_typeset(why),
        reason=dict(q=_typeset(rq), why=_typeset(rw), **order(options)[0]),
    )
    if stage in (1, 3):
        card["reason"]["hint"] = _typeset(reason_hint or _REASON_HINTS[skill, stage])
    if isinstance(key, list):
        bundle, permutation = order(key)
        card.update(bundle, errors={str(i): _typeset(errors[k]) for i, k in enumerate(permutation) if k})
    else:
        card.update(answer=str(key), errors={str(F(k)): _typeset(v) for k, v in errors.items() if k != key})
    return card
