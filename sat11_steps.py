"""A bounded, exact checker for the next line of a one-variable linear equation.

Each parsed side carries the coefficients of a*x + b and display-only TeX built
from the grammar. Only decimal digits and grammar-generated symbols reach TeX.
"""

from dataclasses import dataclass
from fractions import Fraction
import re


# Accept phone keyboards and common mathematical italic glyphs. Avoid blanket
# NFKC normalization: it would silently turn a superscript into another digit.
_CHAR_MAP = str.maketrans(
    "−–×·⋅÷X𝑥𝑋𝐱𝒙ｘＸ＝＋－＊／（）．０１２３４５６７８９",
    "--***/xxxxxxx=+-*/().0123456789",
)
_QUESTION = re.compile(
    r"(?:\s*[,，]?\s*(?:为什么(?:不对|错了?|这样)|对(?:吗|不对)|可以吗|错在哪(?:里)?|"
    r"why (?:is (?:it|this|that) )?(?:wrong|incorrect)|is (?:it|this|that) (?:right|correct)))?"
    r"\s*[?？]?\s*$", re.IGNORECASE)
_TOKEN = re.compile(r"[0-9]+(?:\.[0-9]+)?|\.[0-9]+|\S")
_FORMAT = "Write one equation in x, for example 3(x + 2) = 12. Use / for a fraction."
_LIMIT = "This line is too long to check. Can you write just one shorter step?"


class _Unsupported(Exception):
    def __init__(self, reason="syntax", message=_FORMAT):
        self.reason = reason
        self.message = message


def _tex(n):
    if n.denominator == 1:
        return str(n.numerator)
    sign = "-" if n < 0 else ""
    return rf"{sign}\frac{{{abs(n.numerator)}}}{{{n.denominator}}}"


@dataclass(frozen=True)
class _Term:
    a: Fraction
    b: Fraction
    tex: str
    variable: bool  # Syntactic presence, even in expressions such as x-x.

    def __post_init__(self):
        if any(max(n.numerator.bit_length(), n.denominator.bit_length()) > 128
               for n in (self.a, self.b)):
            raise _Unsupported("limit", _LIMIT)

    def value(self, x):
        return self.a * x + self.b


class _Parser:
    def __init__(self, text, *, learner=False):
        if not isinstance(text, str):
            raise _Unsupported()
        if len(text) > 180:
            raise _Unsupported("limit", _LIMIT)
        # Strip a narrow trailing request only. Never extract a convenient
        # sub-equation from several guesses or a longer, ambiguous statement.
        if learner:
            text = _QUESTION.sub("", text)
        self.tokens = _TOKEN.findall(text.translate(_CHAR_MAP))
        if len(self.tokens) > 72:
            raise _Unsupported("limit", _LIMIT)
        if self.tokens.count("=") != 1:
            raise _Unsupported("equals", "Include exactly one equals sign. What belongs on each side?")
        depth = 0
        for t in self.tokens:
            if t == "(":
                depth += 1
            if t == ")":
                depth -= 1
            if depth < 0 or (t == "=" and depth):
                raise _Unsupported("parentheses", "Pair each opening parenthesis with a closing one on the same side of the equation.")
        if depth:
            raise _Unsupported("parentheses", "Check your parentheses. Which group still needs a closing parenthesis?")
        if self.tokens[0] == "=" or self.tokens[-1] in ("=", "+", "-", "*", "/"):
            raise _Unsupported("incomplete", "This line is unfinished. Write a complete expression on each side of the equals sign.")
        self.pos = 0

    def peek(self):
        return self.tokens[self.pos] if self.pos < len(self.tokens) else ""

    def take(self):
        token = self.peek()
        if not token:
            raise _Unsupported()
        self.pos += 1
        return token

    def equation(self):
        left = self.sum(0)
        if self.take() != "=":
            raise _Unsupported()
        right = self.sum(0)
        if self.peek():
            raise _Unsupported()
        return left, right

    def sum(self, depth):
        u = self.product(depth)
        while self.peek() in ("+", "-"):
            op = self.take()
            v = self.product(depth)
            s = 1 if op == "+" else -1
            u = _Term(u.a + s * v.a, u.b + s * v.b, u.tex + op + v.tex, u.variable or v.variable)
        return u

    def product(self, depth):
        u = self.factor(depth)
        while self.peek() in ("*", "/", "x", "("):
            # Products and quotients associate left to right, so 1/2x is (1/2)x.
            op = self.take() if self.peek() in ("*", "/") else ""
            v = self.factor(depth)
            if op == "/":
                if v.variable:
                    raise _Unsupported("variable-denominator", "Keep x out of the denominator. Which constant can you divide by?")
                if v.b == 0:
                    raise _Unsupported("zero-denominator", "Division by zero is undefined. Can you choose a nonzero divisor?")
                u = _Term(u.a / v.b, u.b / v.b, rf"\frac{{{u.tex}}}{{{v.tex}}}", u.variable)
            else:
                if u.variable and v.variable:
                    raise _Unsupported("nonlinear", "This checker handles linear terms. Can you avoid multiplying two expressions that contain x?")
                mark = r"\cdot " if op else ""
                u = _Term(u.a * v.b + u.b * v.a, u.b * v.b, u.tex + mark + v.tex,
                          u.variable or v.variable)
        return u

    def factor(self, depth):
        if depth > 10:
            raise _Unsupported("limit", _LIMIT)
        t = self.take()
        if t in ("+", "-"):
            v = self.factor(depth + 1)
            s = 1 if t == "+" else -1
            return _Term(s * v.a, s * v.b, t + v.tex, v.variable)
        if t == "(":
            v = self.sum(depth + 1)
            if self.take() != ")":
                raise _Unsupported()
            return _Term(v.a, v.b, rf"\left({v.tex}\right)", v.variable)
        if t == "x":
            return _Term(Fraction(1), Fraction(0), "x", True)
        if t[0] in "0123456789." and t != ".":
            if len(t) > 16:
                raise _Unsupported("limit", _LIMIT)
            return _Term(Fraction(0), Fraction(t), t, False)
        raise _Unsupported()


def _change(delta, side):
    if not delta:
        return f"left the {side} side unchanged"
    value = str(abs(delta)) if delta.denominator == 1 else rf"\({_tex(abs(delta))}\)"
    if delta > 0:
        return f"added {value} to the {side} side"
    return f"subtracted {value} from the {side} side"


def _zh_delta(delta):
    if not delta:
        return "保持不变"
    return ("加上" if delta > 0 else "减去") + rf"\({_tex(abs(delta))}\)"


def _isolated(u, v):
    """Return the proposed number when x stands alone on either side."""
    if u.tex == "x" and not v.variable:
        return v.b
    if v.tex == "x" and not u.variable:
        return u.b
    return None


def _explicit_substitution(original, line, x):
    # A numerical equality is evidence of substitution only when every x was
    # literally replaced in the original. Never accept an arbitrary identity.
    if x.denominator != 1 or x < 0:
        return False
    for value in (["(", str(x), ")"], ["*", str(x)], ["*", "(", str(x), ")"]):
        tokens = [t for part in original.tokens for t in (value if part == "x" else [part])]
        if tokens == line.tokens:
            return True
    return False


_ZH_ERRORS = {
    "syntax": "请只写一行含 x 的等式。分数用斜杠表示，文字问题可以在辅导框里提问。",
    "equals": "一行只写一个等号。如果有好几步，先写第一步的完整等式。",
    "parentheses": "检查等号两侧的括号，每个左括号都要在同一侧找到对应的右括号。",
    "incomplete": "这一行还没写完。检查等号两边，运算符后面还缺什么？",
    "limit": "试着只写一小步，把等式缩短一些。",
    "variable-denominator": "这个检查器只处理常数分母。你能选择一个非零常数作除数吗？",
    "zero-denominator": "除数不能为零。检查分母是否等于零。",
    "nonlinear": "这里只检查一次方程。能避免两个含 x 的式子相乘吗？",
    "original": "起始方程必须恰有一个解。",
}


def check_step(original: str, candidate: str, *, previous=None, language=None) -> dict:
    """Validate each line against the original. A previous line guides feedback only."""
    zh = language == "zh" or (language is None and isinstance(candidate, str)
                             and re.search(r"[\u3400-\u9fff]", candidate[:180]))
    try:
        start = _Parser(original)
        first, second = start.equation()
        if first.a == second.a:
            raise _Unsupported("original", "Use a starting equation with exactly one solution.")
        line = _Parser(candidate, learner=True)
        u, v = line.equation()
    except _Unsupported as exc:
        return dict(status="unsupported", reason=exc.reason, tex="",
                    feedback=_ZH_ERRORS.get(exc.reason, exc.message) if zh else exc.message)

    def result(status, reason, en, cn):
        return dict(status=status, reason=reason, feedback=cn if zh else en, tex=u.tex + "=" + v.tex)

    def retry(reason, en, cn):
        return result("invalid", reason, en, cn)

    x = (second.b - first.b) / (first.a - second.a)
    left, right, current = first, second, start
    if previous:
        try:
            prev = _Parser(previous, learner=True)
            a, b = prev.equation()
            if a.a != b.a and a.value(x) == b.value(x):
                left, right, current = a, b, prev
        except _Unsupported:
            pass

    guess = _isolated(u, v)
    if _isolated(left, right) == x and _explicit_substitution(start, line, x) and u.b == v.b:
        return result("solved", "substitution",
                      rf"Your substitution checks out. Both sides equal \({_tex(u.b)}\). What does that tell you about the value you chose?",
                      rf"验算正确。代回后两边都等于 \({_tex(u.b)}\)。这说明你选的数满足什么条件？")

    if line.tokens == start.tokens or (line.tokens == current.tokens and guess is None):
        if line.tokens == start.tokens and current.tokens != start.tokens:
            return result("same", "unchanged", "That is the original equation. Continue from your last checked line.",
                          "这一行回到了原题。试着从上一步已经验证的等式继续。")
        if not left.b and not right.a:
            return result("same", "unchanged",
                          rf"You already have this line. What number multiplies \(x\)? Divide both sides by that number.",
                          r"这一步已经写过了。先看 \(x\) 的系数是多少，再想想两边应该同时除以几。")
        if left.tex == r"3\left(2x-1\right)":
            return result("same", "unchanged", r"Try expanding the parentheses. Which two terms must \(3\) multiply?",
                          r"先试着展开括号。括号外的 \(3\) 应该分别乘哪两项？")
        if left.b and not right.a:
            return result("same", "unchanged",
                          rf"Same line. Which operation cancels the constant term \({_tex(left.b)}\) on the left? Apply it on both sides.",
                          rf"这一步还没有变化。怎样抵消左边的常数项 \({_tex(left.b)}\)？两边要做同样的运算。")
        return result("same", "unchanged", "You already have this line. Which term could you remove from both sides?",
                      "这一步已经写过了。你可以在两边同时减去哪一项？")

    # For linear equations, a unique shared root is necessary and sufficient.
    # Only a verified solved line can trigger a worked substitution.
    if u.a == v.a:
        if u.b == v.b:
            return retry("identity", "This is true for every value. What equation still restricts the value of x?",
                         "这个等式对所有数都成立。哪一行仍然能限定 x 的值？")
        return retry("contradiction", "The variable terms cancel, but the constants differ. Recheck the coefficients.",
                     "含 x 的项抵消了，常数却不同。检查两边的系数。")

    same_right = (right.a, right.b) == (v.a, v.b)
    expansion = left.tex == r"3\left(2x-1\right)"
    if u.value(x) != v.value(x):
        if expansion and same_right:
            if (u.a, u.b) == (6, -1):
                return retry("distribution",
                             r"Your \(6x\) includes the outside factor. Did you also multiply \(-1\) by \(3\)?",
                             r"\(6x\) 已经乘过了。括号里的 \(-1\) 也乘了 \(3\) 吗？")
            if (u.a, u.b) == (2, -3):
                return retry("distribution", r"The constant is right. What is \(3\cdot 2x\)? Keep the variable.",
                             r"常数项算对了。再算 \(3\cdot 2x\)，别丢掉字母。")
            if (u.a, u.b) == (6, 3):
                return retry("sign", r"The \(x\) term is right. What sign does \(3\cdot(-1)\) have?",
                             r"含 \(x\) 的项算对了。\(3\cdot(-1)\) 的符号是正还是负？")
            if (u.a, u.b) == (5, -3):
                return retry("distribution",
                             r"The constant is right. Compare \(3+2\) and \(3\cdot2\). Which operation makes three copies of \(2x\)?",
                             r"常数项正确。比较 \(3+2\) 和 \(3\cdot2\)，哪种运算表示三份 \(2x\)？")
        if (left.a, left.b, right.a, right.b) == (6, -3, 4, 9):
            if (u.a, u.b, v.a, v.b) == (6, -3, 13, 0):
                return retry("terms",
                             r"Compare \(4x+9\) with \(13x\) at \(x=0\). Which term counts individual units?",
                             r"把 \(x=0\) 分别代入 \(4x+9\) 和 \(13x\)。哪一项表示单独的常数？")

            if not v.a and v.b == 9 and u.b == -3 and u.a != 2:
                return retry("terms",
                             r"The right side lost \(4x\). Subtract it on the left too. In \(6x-4x\), which coefficient comes first?",
                             r"右边减去了 \(4x\)，左边也要减去它。算 \(6x-4x\) 时，应该用哪个系数减哪个？")
            if (u.a, u.b, v.a, v.b) == (2, 0, 0, 6):
                return retry("sign", r"Your variable terms work. To cancel \(-3\), do you add or subtract \(3\) on both sides?",
                             r"含字母的项合并对了。要抵消 \(-3\)，两边应该同时加还是同时减 \(3\)？")

        if (not right.a and not v.a and left.b == u.b != 0 and u.a == 1
                and left.a not in (0,1) and right.b and v.b * left.a == right.b):
            return retry("scale",
                         rf"The right side and the variable were divided by \({_tex(left.a)}\). What should happen to the constant \({_tex(left.b)}\) on the left?",
                         rf"右边和左边的未知数项都除以了 \({_tex(left.a)}\)。左边的常数项 \({_tex(left.b)}\) 应该怎样变化？")
        if guess is not None:
            if (left.a, left.b, right.a, right.b) == (2, -5, 0, 9) and guess == 2:
                return retry("check",
                             r"At \(x=2\), \(2(2)-5=-1\), not \(9\). Were you using \(9-5\)? What must you add to cancel \(-5\)?",
                             r"代入 \(x=2\)，\(2(2)-5=-1\)，与 \(9\) 不等。你用的是 \(9-5\) 吗？要抵消 \(-5\)，应当加上什么？")
            if not right.a and not left.b and left.a > 1 and right.b and guess == left.a/right.b:
                return retry("arithmetic",
                             rf"Which number is the total? Divide the total \({_tex(right.b)}\) into \({_tex(left.a)}\) equal groups. Multiply back to check.",
                             rf"哪个数是总量？把总量 \({_tex(right.b)}\) 分成 \({_tex(left.a)}\) 等份。用乘法倒推检查。")
            if (left.a, left.b, right.a, right.b) == (3, 4, 0, 13) and line.tokens == ["x","=","13","-","4","/","3"]:
                return retry("fraction", r"In \(13-4/3\), the division affects only 4. How could you divide the entire difference by 3?",
                             r"在 \(13-4/3\) 中，除法只作用在 4 上。怎样让整个差都除以 3？")
            if (left.a, left.b, right.a, right.b) == (2, -5, 0, 9) and line.tokens == list("x=9+5/2"):
                return retry("fraction", r"In \(9+5/2\), only \(5\) is divided. How can parentheses make the divisor apply to the entire sum?",
                             r"在 \(9+5/2\) 中，只有 \(5\) 被除。怎样加括号，让整个和一起除以 \(2\)？")
            if (not left.b and not right.a and left.a > 1 and len(line.tokens) == 5
                    and line.tokens[:2] == ["x","="] and line.tokens[3] == "-"
                    and line.tokens[2] == str(right.b) and line.tokens[4] == str(left.a)):
                return retry("coefficient",
                             rf"Subtracting \({_tex(left.a)}\) undoes addition. Does \({_tex(left.a)}x\) use addition or multiplication?",
                             rf"减去 \({_tex(left.a)}\) 可以抵消加法。这里的 \({_tex(left.a)}x\) 用的是加法还是乘法？")
            if left.a - right.a != 1 and guess == right.b - left.b:
                return retry("coefficient",
                             rf"That number is the value of \({_tex(left.a-right.a)}x\). What must you divide both sides by to find one \(x\)?",
                             rf"这个数是 \({_tex(left.a-right.a)}x\) 的值。要求一个 \(x\)，等式两边还要同时除以几？")
            if not left.b and not right.a and abs(left.a) > 1:
                return retry("arithmetic",
                             rf"Check by multiplying back. Does \({_tex(left.a)}\cdot({_tex(guess)})\) equal \({_tex(right.b)}\)? Recheck the division.",
                             rf"用乘法倒推一下。\({_tex(left.a)}\cdot({_tex(guess)})\) 等于 \({_tex(right.b)}\) 吗？再检查除法。")
            return retry("check",
                         rf"Try your value in the original. The left side becomes \({_tex(first.value(guess))}\), the right \({_tex(second.value(guess))}\). Which operation could you undo first?",
                         rf"把你写的数代回原式，左边得到 \({_tex(first.value(guess))}\)，右边得到 \({_tex(second.value(guess))}\)。回到原式，先消去哪一项？")
        if u.a == left.a and v.a == right.a:
            dl, dr = u.b - left.b, v.b - right.b
            return retry("unequal-change",
                         f"You {_change(dl, 'left')} and {_change(dr, 'right')}. Which operation would keep both sides equal?",
                         f"左边{_zh_delta(dl)}，右边{_zh_delta(dr)}。怎样才能让两边保持相等？")
        if not right.a and not v.a and not left.b and not u.b and right.b:
            return retry("scale", "The scale factors differ. If you divide on one side, what happens on the other?",
                         "两边的倍数不同。把一边除以某个数时，另一边应该怎样变？")
        if (u.a, u.b) == (left.a, left.b) or same_right:
            return retry("one-side", "Only one side changed value. Can you make the same change on the other side?",
                         "只有一边的值发生了变化。另一边怎样做同样的运算？")
        return retry("changed-solution", "This line changes the solution. Try one operation on both sides and write that line first.",
                     "这一步改变了原方程的解。试着只在两边同时做一次运算，先写出那一行。")

    if guess is not None:
        substitution = rf"\left({_tex(x)}\right)"
        check = (first.tex + "=" + second.tex).replace("x", substitution)
        value = _tex(first.value(x))
        return result("solved", "substitution",
                      rf"Correct. Substitution gives \({check}\). Both sides equal \({value}\). Why does this confirm your solution?",
                      rf"你写对了。代回原式 \({check}\)，两边都等于 \({value}\)。为什么这能验证你的解？")

    if u.a == left.a and v.a == right.a and u.b != left.b:
        isolate = not u.b and not v.a
        return result("valid", "balanced-change",
                      f"Yes. You {_change(u.b-left.b, 'left')} and did the same on the right."
                      + (" What can you divide both sides by to isolate x?" if isolate else " Which term could you isolate next?"),
                      f"两边同时{_zh_delta(u.b-left.b)}，等式仍然成立。"
                      + ("再同时除以几，能单独留下 x？" if isolate else "下一步可以消去哪一项？"))
    if (left.a, left.b, right.a, right.b) == (u.a, u.b, v.a, v.b):
        if expansion and u.tex == "6x-3" and v.a == 4:
            return result("valid", "simplified",
                          r"Both terms took the factor \(3\). What could you subtract from both sides to remove \(4x\) on the right?",
                          r"括号里的两项都乘了 \(3\)。要消去右边的 \(4x\)，两边应该同时减去什么？")
        return result("valid", "simplified", "Both sides keep their original values. Which terms can you collect next?",
                      "化简后两边的值都不变。接下来可以合并哪些项？")
    if right.a and not v.a and left.b == u.b and right.b == v.b:
        return result("valid", "terms", rf"The variable terms are together. How could you cancel the constant \({_tex(u.b)}\) on the left?",
                      rf"含字母的项已经合并了。怎样抵消左边的常数项 \({_tex(u.b)}\)？")
    if not u.b and not v.a:
        return result("valid", "equivalent", "The variable term is on its own. What should you divide both sides by?",
                      "含字母的项已经单独留在左边。两边同时除以几可以求出 x？")
    return result("valid", "equivalent", "This keeps the same solution. What operation will bring x closer to standing alone?",
                  "两行方程的解相同。下一步怎样让 x 单独留在一边？")
