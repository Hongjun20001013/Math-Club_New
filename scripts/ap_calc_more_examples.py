"""One extra classroom example and checkpoint for each generated AP Calculus lesson."""
from __future__ import annotations


def _ex(title, strategy, limit, setup, method, steps, answer, check):
    return {
        "title": title,
        "strategy": strategy,
        "limit": limit,
        "setup": setup,
        "method": method,
        "steps": list(steps),
        "answer": answer,
        "check": check,
    }


def _mcq(stem, choices, correct, hint, solution):
    return {
        "stem": stem,
        "choices": list(choices),
        "correct": correct,
        "hint": hint,
        "solution": solution,
    }


def _pair(example, mcq):
    return {"example": example, "mcq": mcq}


EXTRAS = {
    "1.8": _pair(
        _ex(
            "A fourth-power squeeze",
            "Bound the oscillation",
            r"\lim_{x\to 0} x^{4}\sin\frac{1}{x}",
            "Sine stays between \\(-1\\) and \\(1\\) for every nonzero \\(x\\).",
            "\\(-x^{4}\\le x^{4}\\sin(1/x)\\le x^{4}\\).",
            ["Both \\(-x^{4}\\) and \\(x^{4}\\) go to 0.", "The squeezed function goes to 0."],
            "0",
            "Any positive power of \\(x\\) that goes to 0 can play this role.",
        ),
        _mcq(
            r"What is \(\lim_{x\to 0} x\sin(1/x)\)?",
            ["0", "1", "does not exist", r"\(\infty\)"],
            "A",
            "Sine is bounded and the factor in front goes to 0.",
            r"<strong>A.</strong> \(-|x|\le x\sin(1/x)\le |x|\). Both ends go to 0.",
        ),
    ),
    "1.9": _pair(
        _ex(
            "Read the hole, not the dot",
            "Use the graph",
            r"\lim_{x\to 4} f(x)",
            "The graph approaches height 7 from both sides, and a closed dot sits at \\((4,2)\\).",
            "The limit uses the height the graph approaches.",
            ["Left-hand and right-hand heights are both 7.", "The closed dot changes \\(f(4)\\), not the limit."],
            "7",
            "\\(f(4)=2\\), and that value is not the limit.",
        ),
        _mcq(
            r"A graph approaches height 5 from both sides at \(x=2\), and \(f(2)=0\). What is \(\lim_{x\to 2} f(x)\)?",
            ["0", "5", "does not exist", "2"],
            "B",
            "The limit is the approached height.",
            r"<strong>B.</strong> The function value at the point does not set the limit.",
        ),
    ),
    "1.10": _pair(
        _ex(
            "Name the break",
            "Compare one-sided limits",
            r"f(x)=\begin{cases}x+1&x<1\\ 3&x\ge 1\end{cases}",
            "The left-hand limit is 2 and the right-hand limit is 3.",
            "The one-sided limits exist and disagree.",
            ["A finite jump separates the two sides.", "This is a jump discontinuity."],
            "Jump discontinuity at \\(x=1\\)",
            "A hole would need the two sides to agree and the function value to be missing or different.",
        ),
        _mcq(
            "The two one-sided limits at \\(c\\) exist, are finite, and are different. The discontinuity is",
            ["removable", "a jump", "infinite", "none; the function is continuous"],
            "B",
            "Agreement of the two sides is what a hole needs.",
            "<strong>B.</strong> Different finite one-sided limits make a jump.",
        ),
    ),
    "1.11": _pair(
        _ex(
            "Three conditions at one point",
            "Check the definition",
            r"f(x)=\begin{cases}x^{2}&x\neq 2\\ 4&x=2\end{cases}",
            "The limit as \\(x\\to 2\\) is 4, and \\(f(2)=4\\).",
            "Existence, the limit, and the function value all match.",
            ["\\(f(2)\\) is defined.", "The limit equals the function value."],
            "Continuous at \\(x=2\\)",
            "Changing \\(f(2)\\) to 0 would keep the limit and destroy continuity.",
        ),
        _mcq(
            "Continuity of \\(f\\) at \\(c\\) requires",
            [
                "only that \\(f(c)\\) exists",
                "only that the limit exists",
                r"\(f(c)\) equals the limit",
                "that the derivative exists",
            ],
            "C",
            "All three parts of the definition have to hold, and the matching is the last one.",
            r"<strong>C.</strong> The function value must equal the limit. A derivative is a stronger condition.",
        ),
    ),
    "1.12": _pair(
        _ex(
            "A polynomial on a closed interval",
            "Use a theorem, then name the interval",
            r"f(x)=x^{3}-x\ \text{on}\ [-2,2]",
            "A polynomial is continuous at every real number.",
            "Continuity on an interval follows from continuity at each point of the interval.",
            ["There is no break on \\([-2,2]\\).", "So \\(f\\) is continuous on \\([-2,2]\\)."],
            "Continuous on \\([-2,2]\\)",
            "The same function is continuous on any interval you name.",
        ),
        _mcq(
            r"Where is \(f(x)=1/(x-3)\) continuous?",
            [
                "on \\([0,5]\\)",
                "on \\((3,\\infty)\\)",
                "at \\(x=3\\)",
                "on every closed interval",
            ],
            "B",
            "The only break is the vertical asymptote at 3.",
            r"<strong>B.</strong> The interval \((3,\infty)\) stays away from the asymptote.",
        ),
    ),
    "1.13": _pair(
        _ex(
            "Fill the hole",
            "Simplify, then define the missing value",
            r"f(x)=\frac{x^{2}-9}{x-3},\ x\neq 3",
            "For \\(x\\neq 3\\), \\(f(x)=x+3\\).",
            "The limit at 3 is 6.",
            ["Define \\(f(3)=6\\).", "The resulting function is the line \\(y=x+3\\), which is continuous."],
            "Define \\(f(3)=6\\)",
            "Any other value at 3 leaves a removable discontinuity.",
        ),
        _mcq(
            r"To remove the discontinuity of \((x^{2}-1)/(x-1)\) at \(x=1\), define \(f(1)\) to be",
            ["0", "1", "2", "undefined"],
            "C",
            "Cancel the common factor first.",
            r"<strong>C.</strong> The simplified expression is \(x+1\), and its value at 1 is 2.",
        ),
    ),
    "1.14": _pair(
        _ex(
            "A vertical asymptote from the right",
            "Watch the sign of a small denominator",
            r"\lim_{x\to 2^{+}}\frac{1}{x-2}",
            "As \\(x\\) approaches 2 from the right, \\(x-2\\) is a small positive number.",
            "The fraction is a large positive number.",
            ["The right-hand limit is \\(+\\infty\\).", "\\(x=2\\) is a vertical asymptote."],
            "\\(+\\infty\\)",
            "The left-hand limit is \\(-\\infty\\), so the two-sided limit does not exist.",
        ),
        _mcq(
            r"\(\lim_{x\to 5^{-}} 1/(x-5)\) equals",
            [r"\(+\infty\)", r"\(-\infty\)", "0", "5"],
            "B",
            "From the left, the denominator is a small negative number.",
            r"<strong>B.</strong> A positive numerator over a small negative denominator goes to \(-\infty\).",
        ),
    ),
    "1.15": _pair(
        _ex(
            "Equal degrees, leading coefficients",
            "Divide by the highest power",
            r"\lim_{x\to\infty}\frac{6x^{2}+1}{2x^{2}-x}",
            "The degrees match, so the limit is the ratio of leading coefficients.",
            "Divide numerator and denominator by \\(x^{2}\\).",
            ["The limit of the simplified quotient is \\(6/2\\).", "The horizontal asymptote is \\(y=3\\)."],
            "3",
            "A higher degree in the denominator would have sent the limit to 0.",
        ),
        _mcq(
            r"\(\lim_{x\to\infty}(4x-1)/(x+7)\) equals",
            ["0", "4", r"\(\infty\)", "7"],
            "B",
            "The degrees are equal.",
            r"<strong>B.</strong> The ratio of the leading coefficients is 4.",
        ),
    ),
    "1.16": _pair(
        _ex(
            "A root on a closed interval",
            "Compare endpoint signs",
            r"f(x)=x^{3}-x-1\ \text{on}\ [1,2]",
            "\\(f\\) is continuous on \\([1,2]\\).",
            "\\(f(1)=-1\\) and \\(f(2)=5\\).",
            ["The values change sign.", "The Intermediate Value Theorem guarantees a \\(c\\) in \\((1,2)\\) with \\(f(c)=0\\)."],
            "A root in \\((1,2)\\)",
            "The theorem does not name the root. It only guarantees one.",
        ),
        _mcq(
            r"\(f\) is continuous on \([0,1]\), \(f(0)=-2\), and \(f(1)=3\). Which conclusion is justified?",
            [
                "\\(f\\) has a root in \\((0,1)\\)",
                "\\(f\\) has a maximum at an endpoint",
                "\\(f'(c)=0\\) for some \\(c\\)",
                "\\(f\\) is increasing",
            ],
            "A",
            "The values on the ends have opposite signs.",
            r"<strong>A.</strong> IVT places a zero between the opposite signs. A derivative conclusion needs more.",
        ),
    ),
    "2.1": _pair(
        _ex(
            "Average rate, then the matching tangent",
            "Secant first",
            r"f(x)=x^{2}\ \text{on}\ [1,4]",
            "Average rate is a slope of a secant.",
            "\\((16-1)/(4-1)=5\\).",
            ["Set \\(f'(x)=2x\\) equal to 5.", "The instantaneous rate matches at \\(x=5/2\\)."],
            "Average rate 5; it matches at \\(x=5/2\\)",
            "\\(2\\cdot 5/2=5\\), so the tangent slope agrees with the secant.",
        ),
        _mcq(
            r"The average rate of change of \(x^{2}\) on \([0,3]\) is",
            ["3", "6", "9", "0"],
            "A",
            "Use \\((f(3)-f(0))/(3-0)\\).",
            r"<strong>A.</strong> \((9-0)/3=3\).",
        ),
    ),
    "2.2": _pair(
        _ex(
            "From the definition",
            "Expand, then cancel \\(h\\)",
            r"f(x)=x^{2}\ \text{at}\ x=4",
            "The derivative is a limit of difference quotients.",
            "\\(\\dfrac{(4+h)^{2}-16}{h}=\\dfrac{8h+h^{2}}{h}\\).",
            ["For \\(h\\neq 0\\), the quotient is \\(8+h\\).", "The limit as \\(h\\to 0\\) is 8."],
            "\\(f'(4)=8\\)",
            "The power rule gives \\(2x\\) at \\(x=4\\), which is the same 8.",
        ),
        _mcq(
            "The derivative \\(f'(a)\\) is",
            [
                r"\(f(a+h)-f(a)\)",
                r"the limit of \([f(a+h)-f(a)]/h\) as \(h\to 0\)",
                "the slope of every secant",
                r"\(f(a)/a\)",
            ],
            "B",
            "A derivative is a limit, not one difference quotient.",
            r"<strong>B.</strong> That limit, when it exists, is \(f'(a)\).",
        ),
    ),
    "2.3": _pair(
        _ex(
            "A symmetric difference quotient",
            "Use points on both sides",
            r"f(2)=5,\ f(1.9)=4.6,\ f(2.1)=5.5",
            "A symmetric estimate uses a step of \\(0.1\\) on each side.",
            "\\(\\dfrac{f(2.1)-f(1.9)}{0.2}\\).",
            ["The numerator is \\(5.5-4.6=0.9\\).", "The estimate is \\(0.9/0.2=4.5\\)."],
            "About 4.5",
            "A one-sided quotient from 2 to 2.1 would be \\((5.5-5)/0.1=5\\), a different estimate.",
        ),
        _mcq(
            r"Using \(f(3)=8\) and \(f(3.2)=9\), the forward estimate of \(f'(3)\) is",
            ["1", "5", "0.2", "8"],
            "B",
            "Divide the change in \\(f\\) by the change in \\(x\\).",
            r"<strong>B.</strong> \((9-8)/0.2=5\).",
        ),
    ),
    "2.4": _pair(
        _ex(
            "A corner",
            "Compare one-sided derivatives",
            r"f(x)=|x|\ \text{at}\ 0",
            "The right-hand difference quotient is 1 and the left-hand difference quotient is \\(-1\\).",
            "The derivative limit does not exist.",
            ["The one-sided derivatives disagree.", "\\(f\\) is continuous at 0 and not differentiable there."],
            "Not differentiable at 0",
            "Continuity does not force a derivative. The corner is the standard counterexample.",
        ),
        _mcq(
            "Which statement is true?",
            [
                "Differentiability implies continuity",
                "Continuity implies differentiability",
                "A corner has a derivative",
                "A jump can still have a derivative",
            ],
            "A",
            "The implication runs from derivative to continuity.",
            "<strong>A.</strong> A derivative at a point forces continuity there. The converse is false.",
        ),
    ),
    "2.5": _pair(
        _ex(
            "A negative power",
            "Bring the exponent down",
            r"\frac{d}{dx}x^{-2}",
            "The power rule works for any real exponent where the expression is defined.",
            "Multiply by the old exponent and subtract 1.",
            ["The new coefficient is \\(-2\\).", "The new exponent is \\(-3\\)."],
            "\\(-2x^{-3}\\)",
            "At \\(x=1\\) the derivative is \\(-2\\), and the original function is decreasing there.",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}x^{4}\) equals",
            [r"\(4x^{3}\)", r"\(x^{3}\)", r"\(4x^{4}\)", r"\(4x\)"],
            "A",
            "Multiply by the exponent, then reduce the exponent by 1.",
            r"<strong>A.</strong> \(4x^{3}\).",
        ),
    ),
    "2.6": _pair(
        _ex(
            "Term by term",
            "Constant multiple, then sum",
            r"\frac{d}{dx}(5x^{3}-2x+7)",
            "Differentiate each term with its own rule.",
            "The derivative of a constant is 0.",
            ["\\(5\\cdot 3x^{2}=15x^{2}\\).", "The linear term contributes \\(-2\\)."],
            "\\(15x^{2}-2\\)",
            "The constant 7 disappears, which is why parallel shifts share a derivative.",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}(4x^{2}-9)\) equals",
            [r"\(8x\)", r"\(4x\)", r"\(8x-9\)", "0"],
            "A",
            "The constant term has derivative 0.",
            r"<strong>A.</strong> \(8x\).",
        ),
    ),
    "2.7": _pair(
        _ex(
            "Sine and a logarithm together",
            "Differentiate each term",
            r"\frac{d}{dx}(\sin x+\ln x)",
            "These are basic derivatives on \\((0,\\infty)\\).",
            "\\(\\dfrac{d}{dx}\\sin x=\\cos x\\) and \\(\\dfrac{d}{dx}\\ln x=1/x\\).",
            ["Add the two results.", "The derivative is \\(\\cos x+1/x\\)."],
            "\\(\\cos x+\\dfrac{1}{x}\\)",
            "At \\(x=\\pi/2\\), the derivative is \\(0+2/\\pi\\).",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}e^{x}\) equals",
            [r"\(e^{x}\)", r"\(xe^{x-1}\)", r"\(1\)", r"\(\ln x\)"],
            "A",
            "The exponential is its own derivative.",
            r"<strong>A.</strong> \(e^{x}\).",
        ),
    ),
    "2.8": _pair(
        _ex(
            "A product with an exponential",
            "Product rule",
            r"\frac{d}{dx}(x^{2}e^{x})",
            "One factor is a power and the other is an exponential.",
            "\\((uv)'=u'v+uv'\\).",
            ["\\(u'=2x\\) and \\(v'=e^{x}\\).", "\\(2xe^{x}+x^{2}e^{x}=e^{x}(x^{2}+2x)\\)."],
            "\\(e^{x}(x^{2}+2x)\\)",
            "Factoring \\(e^{x}\\) makes the zeros at \\(x=0\\) and \\(x=-2\\) easy to see.",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}(x\sin x)\) equals",
            [
                r"\(\sin x+x\cos x\)",
                r"\(x\cos x\)",
                r"\(\cos x\)",
                r"\(\sin x\cos x\)",
            ],
            "A",
            "Differentiate each factor and add the two products.",
            r"<strong>A.</strong> \(\sin x+x\cos x\).",
        ),
    ),
    "2.9": _pair(
        _ex(
            "A simple quotient",
            "Low d high minus high d low",
            r"\frac{d}{dx}\frac{x}{x+1}",
            "The denominator is never zero at the point you evaluate, once you stay off \\(x=-1\\).",
            "\\(\\dfrac{(1)(x+1)-x(1)}{(x+1)^{2}}\\).",
            ["The numerator simplifies to 1.", "The derivative is \\(1/(x+1)^{2}\\)."],
            "\\(\\dfrac{1}{(x+1)^{2}}\\)",
            "The derivative is positive wherever it exists, so the function is increasing on each side of the asymptote.",
        ),
        _mcq(
            r"The numerator of the quotient rule for \(u/v\) is",
            [
                r"\(u'v-uv'\)",
                r"\(uv'-u'v\)",
                r"\(u'v'\)",
                r"\(u'v+uv'\)",
            ],
            "A",
            "The first term uses the derivative of the top.",
            r"<strong>A.</strong> \(u'v-uv'\), over \(v^{2}\).",
        ),
    ),
    "2.10": _pair(
        _ex(
            "Secant at a friendly angle",
            "Use \\(\\sec x\\tan x\\)",
            r"\frac{d}{dx}\sec x\ \text{at}\ x=\pi/4",
            "\\(\\dfrac{d}{dx}\\sec x=\\sec x\\tan x\\).",
            "\\(\\sec(\\pi/4)=\\sqrt{2}\\) and \\(\\tan(\\pi/4)=1\\).",
            ["Multiply the two values.", "The derivative is \\(\\sqrt{2}\\)."],
            "\\(\\sqrt{2}\\)",
            "The same formula at \\(x=0\\) is \\(1\\cdot 0=0\\).",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}\tan x\) equals",
            [r"\(\sec^{2} x\)", r"\(\sec x\tan x\)", r"\(-\csc^{2} x\)", r"\(\cos^{2} x\)"],
            "A",
            "Tangent is sine over cosine, and the quotient rule produces this identity.",
            r"<strong>A.</strong> \(\sec^{2} x\).",
        ),
    ),
    "3.1": _pair(
        _ex(
            "Sine of a square",
            "Outside, then inside",
            r"\frac{d}{dx}\sin(x^{2})",
            "The outside function is sine and the inside function is \\(x^{2}\\).",
            "\\(\\cos(x^{2})\\cdot 2x\\).",
            ["Differentiate the outside and keep the inside.", "Multiply by the derivative of the inside."],
            "\\(2x\\cos(x^{2})\\)",
            "At \\(x=0\\) the derivative is 0, which matches the flat bottom of \\(\\sin(x^{2})\\) there.",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}(3x+1)^{5}\) equals",
            [
                r"\(15(3x+1)^{4}\)",
                r"\(5(3x+1)^{4}\)",
                r"\(15(3x+1)^{5}\)",
                r"\(3(3x+1)^{4}\)",
            ],
            "A",
            "The inside derivative is 3, and the power brings down a 5.",
            r"<strong>A.</strong> \(5(3x+1)^{4}\cdot 3=15(3x+1)^{4}\).",
        ),
    ),
    "3.2": _pair(
        _ex(
            "A circle, one tangent",
            "Differentiate both sides",
            r"x^{2}+y^{2}=25\ \text{at}\ (3,4)",
            "Treat \\(y\\) as a function of \\(x\\).",
            "\\(2x+2y\\,y'=0\\).",
            ["Solve: \\(y'=-x/y\\).", "At \\((3,4)\\), the slope is \\(-3/4\\)."],
            "\\(-3/4\\)",
            "The radius from the origin to \\((3,4)\\) has slope \\(4/3\\), and \\(-3/4\\) is the negative reciprocal.",
        ),
        _mcq(
            r"If \(x^{2}+y^{2}=25\), then \(dy/dx\) equals",
            [r"\(-x/y\)", r"\(-y/x\)", r"\(x/y\)", r"\(2x\)"],
            "A",
            "Differentiate implicitly and solve for \\(y'\\).",
            r"<strong>A.</strong> \(y'=-x/y\), where \(y\neq 0\).",
        ),
    ),
    "3.3": _pair(
        _ex(
            "A derivative of an inverse, from data",
            "Reciprocal of the original derivative",
            r"f(2)=5,\quad f'(2)=4",
            "The inverse sends 5 back to 2.",
            "\\((f^{-1})'(5)=1/f'(2)\\).",
            ["The denominator is 4.", "The derivative of the inverse at 5 is \\(1/4\\)."],
            "\\(1/4\\)",
            "A horizontal tangent on \\(f\\) would make the inverse's tangent vertical.",
        ),
        _mcq(
            r"If \(f(1)=3\) and \(f'(1)=2\), then \((f^{-1})'(3)\) equals",
            [r"\(1/2\)", "2", "3", r"\(1/3\)"],
            "A",
            "Use the reciprocal of \\(f'\\) at the matching input.",
            r"<strong>A.</strong> \(1/f'(1)=1/2\).",
        ),
    ),
    "3.4": _pair(
        _ex(
            "Arctangent of a square",
            "Chain rule on \\(1/(1+u^{2})\\)",
            r"\frac{d}{dx}\arctan(x^{2})",
            "The inside function is \\(u=x^{2}\\).",
            "\\(\\dfrac{1}{1+(x^{2})^{2}}\\cdot 2x\\).",
            ["The denominator is \\(1+x^{4}\\).", "The derivative is \\(2x/(1+x^{4})\\)."],
            "\\(\\dfrac{2x}{1+x^{4}}\\)",
            "At \\(x=0\\) the derivative is 0.",
        ),
        _mcq(
            r"\(\dfrac{d}{dx}\arcsin x\) equals",
            [
                r"\(1/\sqrt{1-x^{2}}\)",
                r"\(1/(1+x^{2})\)",
                r"\(-1/\sqrt{1-x^{2}}\)",
                r"\(\sqrt{1-x^{2}}\)",
            ],
            "A",
            "Arcsine and arctangent have different denominators.",
            r"<strong>A.</strong> \(1/\sqrt{1-x^{2}}\), for \(x\) in \((-1,1)\).",
        ),
    ),
    "3.5": _pair(
        _ex(
            "Choose the chain rule",
            "Name the procedure before you compute",
            r"\frac{d}{dx}e^{\sin x}",
            "This is an exponential of a function, so the chain rule is the procedure.",
            "The outside derivative is the exponential itself.",
            ["Multiply by \\(\\cos x\\).", "The derivative is \\(e^{\\sin x}\\cos x\\)."],
            "\\(e^{\\sin x}\\cos x\\)",
            "At \\(x=0\\) the value is \\(e^{0}\\cdot 1=1\\).",
        ),
        _mcq(
            r"The fastest procedure for \(\dfrac{d}{dx}\ln(x^{2}+1)\) is",
            [
                "the chain rule",
                "the quotient rule on \\(\\ln x\\)",
                "implicit differentiation",
                "the power rule alone",
            ],
            "A",
            "The logarithm has an inside function.",
            r"<strong>A.</strong> The derivative is \(2x/(x^{2}+1)\).",
        ),
    ),
    "3.6": _pair(
        _ex(
            "A third derivative",
            "Differentiate three times",
            r"y=x^{4}",
            "Each differentiation lowers the power by 1.",
            "\\(y'=4x^{3}\\), \\(y''=12x^{2}\\), \\(y'''=24x\\).",
            ["Stop at the third derivative.", "\\(y'''=24x\\)."],
            "\\(24x\\)",
            "The fourth derivative is the constant 24.",
        ),
        _mcq(
            r"If \(y=\sin x\), then \(y''\) equals",
            [r"\(-\sin x\)", r"\(\sin x\)", r"\(-\cos x\)", r"\(\cos x\)"],
            "A",
            "Differentiate cosine once more.",
            r"<strong>A.</strong> The derivative of \(\cos x\) is \(-\sin x\).",
        ),
    ),
    "4.1": _pair(
        _ex(
            "Units in a sentence",
            "Say what the derivative measures",
            r"W'(10)=3",
            "\\(W(t)\\) is gallons of water in a tank after \\(t\\) minutes.",
            "The derivative is a rate, with units gallons per minute.",
            ["The input 10 is a time.", "At \\(t=10\\), water is entering at 3 gallons per minute."],
            "At 10 minutes, the tank is gaining 3 gallons per minute",
            "\\(W'(10)\\) is not the amount of water. The amount is \\(W(10)\\).",
        ),
        _mcq(
            r"If \(s(t)\) is position in meters and \(t\) is seconds, \(s'(4)=-2\) means",
            [
                "the object is moving left or down at 2 m/s at \\(t=4\\)",
                "the position is \\(-2\\) meters",
                "the acceleration is \\(-2\\)",
                "the object has traveled 2 meters",
            ],
            "A",
            "A derivative of position is velocity.",
            "<strong>A.</strong> The negative sign is the direction along the chosen axis.",
        ),
    ),
    "4.2": _pair(
        _ex(
            "Speeding up or slowing down",
            "Compare the signs of velocity and acceleration",
            r"s(t)=t^{3}-6t^{2}\ \text{at}\ t=1",
            "Velocity is \\(s'\\) and acceleration is \\(s''\\).",
            "\\(v(t)=3t^{2}-12t\\) and \\(a(t)=6t-12\\).",
            ["\\(v(1)=-9\\) and \\(a(1)=-6\\).", "The signs match, so the object is speeding up."],
            "Speeding up; velocity \\(-9\\), acceleration \\(-6\\)",
            "Same signs mean speeding up. Opposite signs would mean slowing down.",
        ),
        _mcq(
            "An object speeds up when",
            [
                "velocity and acceleration have the same sign",
                "velocity is positive",
                "acceleration is positive",
                "velocity is zero",
            ],
            "A",
            "Direction and the push have to agree.",
            "<strong>A.</strong> Matching signs make the speed increase.",
        ),
    ),
    "4.3": _pair(
        _ex(
            "A growing circular stain",
            "Differentiate the area formula",
            r"A=\pi r^{2},\quad r=3,\quad dr/dt=2",
            "The radius is growing, and the question asks for the area's growth.",
            "\\(dA/dt=2\\pi r\\,dr/dt\\).",
            ["Substitute \\(r=3\\) and \\(dr/dt=2\\).", "\\(dA/dt=12\\pi\\)."],
            "\\(12\\pi\\)",
            "The units are area per time. The factor \\(2\\pi r\\) is the circumference.",
        ),
        _mcq(
            r"If \(A=\pi r^{2}\) and \(dr/dt=1\) when \(r=4\), then \(dA/dt\) equals",
            [r"\(8\pi\)", r"\(4\pi\)", r"\(16\pi\)", r"\(\pi\)"],
            "A",
            "Multiply \\(2\\pi r\\) by the given rate.",
            r"<strong>A.</strong> \(2\pi\cdot 4\cdot 1=8\pi\).",
        ),
    ),
    "4.4": _pair(
        _ex(
            "Set up a cone before you differentiate",
            "Name the equation and the rates",
            r"V=\frac{1}{3}\pi r^{2}h",
            "Water is poured into a cone. Both \\(r\\) and \\(h\\) can change.",
            "The related-rate equation comes from differentiating this volume.",
            ["\\(dV/dt=\\dfrac{1}{3}\\pi\\left(2r\\dfrac{dr}{dt}h+r^{2}\\dfrac{dh}{dt}\\right)\\).", "A similar-triangle relation is what removes one variable."],
            "The differentiated volume formula, still with two rates",
            "Do not plug in a number before you differentiate.",
        ),
        _mcq(
            "The first move in a related-rates problem is to",
            [
                "write an equation that connects the variables",
                "plug the given numbers into the geometry formula",
                "solve for \\(t\\)",
                "set every derivative equal to 0",
            ],
            "A",
            "Numbers that belong to one instant go in after differentiation.",
            "<strong>A.</strong> Differentiate the relating equation, then substitute the instant you care about.",
        ),
    ),
    "4.5": _pair(
        _ex(
            "A street-lamp shadow",
            "Similar triangles, then differentiate",
            r"15\text{-ft lamp},\ 6\text{-ft person},\ dx/dt=4,\ x=9",
            "Let \\(x\\) be the person's distance from the lamp and \\(s\\) the length of the shadow.",
            "\\(15/6=(x+s)/s\\), so \\(9s=6x\\) and \\(s=(2/3)x\\).",
            ["Differentiate: \\(ds/dt=(2/3)\\,dx/dt\\).", "At the given instant, \\(ds/dt=(2/3)(4)=8/3\\)."],
            "The shadow length grows at \\(8/3\\) ft/s",
            "When \\(x=9\\), \\(s=6\\). The tip of the shadow moves at \\(4+8/3=20/3\\) ft/s.",
        ),
        _mcq(
            "In a related-rates solution you substitute the given lengths",
            [
                "after differentiating",
                "before differentiating",
                "instead of differentiating",
                "only at \\(t=0\\)",
            ],
            "A",
            "A length can be changing, so it is still a variable while you differentiate.",
            "<strong>A.</strong> Differentiate first, then use the values at that instant.",
        ),
    ),
    "4.6": _pair(
        _ex(
            "A cube root near 8",
            "Linearization",
            r"f(x)=x^{1/3}\ \text{near}\ 8,\ \text{estimate}\ f(8.3)",
            "\\(f(8)=2\\) and \\(f'(x)=1/(3x^{2/3})\\), so \\(f'(8)=1/12\\).",
            "\\(L(x)=2+\\dfrac{1}{12}(x-8)\\).",
            ["\\(L(8.3)=2+0.3/12\\).", "The estimate is \\(2.025\\)."],
            "\\(2.025\\), and it is an overestimate",
            "\\(f''(x)<0\\) for \\(x>0\\), so the graph is concave down and the tangent sits above the curve.",
        ),
        _mcq(
            r"The linearization of \(f\) at \(a\) is",
            [
                r"\(f(a)+f'(a)(x-a)\)",
                r"\(f'(a)(x-a)\)",
                r"\(f(a)+f(x)\)",
                r"\(f''(a)(x-a)^{2}\)",
            ],
            "A",
            "It is the tangent-line formula.",
            r"<strong>A.</strong> Value plus slope times the step away from \(a\).",
        ),
    ),
    "4.7": _pair(
        _ex(
            "A standard \\(0/0\\) form",
            "Differentiate the top and the bottom",
            r"\lim_{x\to 0}\frac{e^{x}-1}{x}",
            "Direct substitution gives \\(0/0\\).",
            "L'Hospital's rule applies to this indeterminate form.",
            ["The new quotient is \\(e^{x}/1\\).", "The limit is \\(e^{0}=1\\)."],
            "1",
            "This is also the definition of the derivative of \\(e^{x}\\) at 0.",
        ),
        _mcq(
            "L'Hospital's rule applies to",
            [
                r"\(0/0\) or \(\infty/\infty\)",
                "every quotient",
                "a product of two numbers",
                "a limit that is already 4",
            ],
            "A",
            "Check the form before you differentiate.",
            r"<strong>A.</strong> Other forms have to be rewritten into one of these.",
        ),
    ),
}


def more_for(section: str):
    """Return the extra example for a section, or None when the lesson is hand-built."""
    if not EXTRAS_REST_LOADED:
        _load_rest()
    item = EXTRAS.get(section)
    return item


EXTRAS_REST_LOADED = False


def _load_rest() -> None:
    global EXTRAS_REST_LOADED
    from ap_calc_more_examples_rest import EXTRAS_REST
    from ap_calc_more_examples_rest2 import EXTRAS_REST2

    EXTRAS.update(EXTRAS_REST)
    EXTRAS.update(EXTRAS_REST2)
    EXTRAS_REST_LOADED = True
    _validate()


def _validate() -> None:
    for section, item in EXTRAS.items():
        choices = item["mcq"]["choices"]
        if len(choices) != 4 or len(set(choices)) != 4:
            raise ValueError(f"{section} needs 4 distinct choices")
        if str(item["mcq"]["correct"]).strip().upper() not in {"A", "B", "C", "D"}:
            raise ValueError(f"{section} needs a correct letter")
        if not item["example"].get("answer"):
            raise ValueError(f"{section} needs an answer")
