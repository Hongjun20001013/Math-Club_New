"""Five equation foundations and the inverse popcorn model, separate from original marks."""
import json
import secrets
import time
from fractions import Fraction as F
from flask import jsonify, request, session

import np_mastery as mastery

SLUG = "1-1-linear-equations"
LEVELS = range(1, 7)
Error = mastery.PracticeError


def setup(db):
    db.execute("""CREATE TABLE IF NOT EXISTS sat11_workshop_v1 (
        user_id INTEGER PRIMARY KEY, state TEXT NOT NULL)""")


def empty():
    return dict(skills={}, recent=[], revision=0)


def read(db, uid):
    row = db.execute("SELECT state FROM sat11_workshop_v1 WHERE user_id=?", (uid,)).fetchone()
    return json.loads(row[0]) if row else empty()


def summary(state, now):
    levels = {}
    for key, s in state["skills"].items():
        levels[key] = {k: s[k] for k in ("level", "attempts", "errors", "guided", "due",
                                         "flag", "last", "hints", "reasonErrors")}
        levels[key]["helped"] = bool(s.get("active", {}).get("help"))
    return dict(levels=levels, now=now, revision=state["revision"])


def register(app, get_db, active_session):
    @app.route("/practice/materials/api/sat11/workshop", methods=["GET", "POST"])
    def sat11_workshop_api():
        db, uid = get_db(), int(session["user_id"])
        now = int(time.time())
        def response(code=200, **payload):
            resp = jsonify(ok=code == 200, **payload)
            resp.headers["Cache-Control"] = "private, no-store"
            return resp, code
        if request.method == "GET":
            return response(profile=summary(read(db, uid), now))
        try:
            data = request.get_json(silent=True)
            if not isinstance(data, dict):
                raise Error("Select a question.")
            with db:
                db.execute("BEGIN IMMEDIATE")
                active = active_session(db, SLUG)
                if active:
                    # Only the projection demo is available during class. Its ephemeral,
                    # signed state can never be submitted to the independent record.
                    if not request.args.get("demo"):
                        raise Error("Class started. Reopen for a demonstration.", 409)
                    key = f'{uid}.{active["id"]}.{data.get("skill")}'
                    demo = session.get("sat11_workshop_demo", {})
                    state = demo.get("state") if key == demo.get("key") else empty()
                    payload = practice(state, data, now)
                    if data.get("action") == "start":
                        # Only the latest demonstration is needed.
                        state["recent"] = []
                    if payload.get("done"):
                        session.pop("sat11_workshop_demo", None)
                    else:
                        session["sat11_workshop_demo"] = dict(key=key, state=state)
                    return response(demo=True, **payload)
                if request.args.get("demo"):
                    raise Error("Class ended. Reopen for individual practice.", 409)
                state = read(db, uid)
                payload = practice(state, data, now)
                db.execute("""INSERT INTO sat11_workshop_v1(user_id,state) VALUES (?,?)
                    ON CONFLICT(user_id) DO UPDATE SET state=excluded.state""",
                           (uid, json.dumps(state, separators=(",", ":"))))
                return response(profile=summary(state, now), **payload)
        except Error as exc:
            return response(exc.status, error=str(exc))


def practice(state, data, now):
    skill = data.get("skill")
    if type(skill) is not int or skill not in LEVELS or data.get("action") not in ("start","hint","reveal","check","repair"):
        raise Error("Choose a workshop exercise.")
    if data.get("gate") is not None:
        raise Error("Choose the current question.")
    key = str(skill)
    if key not in state["skills"]:
        if data["action"] != "start":
            raise Error("Please reopen the exercise.", 409)
        # Issue the common introductory form once. Later forms vary per learner.
        state["skills"][key] = dict(level=0, due=0, hints=0, errors=0, reasonErrors=0,
            attempts=0, guided=0, correct=0, whyPassed=0, seconds=[], proof=False, flag=False,
            last="", counters=[0] + [secrets.randbelow(8) for _ in range(3)])
    s = state["skills"][key]
    previous = s.get("active") or {}
    old = card_for(skill, previous) if previous else None
    repair = data["action"] == "repair"
    if repair:
        if not previous.get("help") or previous.get("reason") or previous.get("repaired"):
            raise Error("Open a smaller step first.")
        response = mastery.rational(data.get("value"))
        if response is None:
            raise Error("Enter a number for the smaller step.")
    # Use the same token rotation and guided-only safeguards for a micro-step.
    result = mastery.practice(state, dict(data,action="hint") if repair else data, now, LEVELS, card_for)
    state["revision"] += 1
    if result.get("done"):
        result["q"] = old["q"]
        result["context"] = old["context"]
        result["lines"] = old["lines"]
        return result
    active = s["active"]
    # The animation on p.28 already uses x=12. Treat that first model as a
    # worked bridge even if the student re-enters the value from the animation.
    if skill == 6 and active["seed"] == active["stage"] == 0:
        active["help"] = True
        result["card"]["helped"] = True
    content = card_for(skill, active)
    if repair:
        active["repaired"] = response == str(content["micro"][1])
        result["tag"] = "repaired" if active["repaired"] else "retry"
        result["feedback"] = content["micro"][2] if active["repaired"] else content["hint"]
        if not active["repaired"]:
            active["micro_misses"] = active.get("micro_misses",0) + 1
            if active["micro_misses"] > 1:
                result["scaffold"] = content["step"]
        else:
            result["scaffold"] = content["step"]
    if data["action"] == "hint":
        active["nudges"] = active.get("nudges", 0) + 1
    if result.get("tag") == "explain":
        active["nudges"] = 0
    if result.get("tag") in ("hint", "miss", "reason_error"):
        prompt = content["reason"] if active["reason"] else content
        if result["tag"] == "reason_error":
            result["feedback"] = prompt["errors"][data["value"]]
        elif result["tag"] == "miss":
            v = mastery.rational(data["value"])
            if v not in prompt["errors"]:
                result["feedback"] = prompt["verify"](F(v))
        if active.get("nudges",0) >= 2 or active["tries"] >= 2:
            result["scaffold"] = prompt["step"]
    if not active["reason"] and not active.get("repaired") and (active["hint"] or active["tries"]):
        result["card"]["micro"] = content["micro"][0]
    if active.get("repaired") and not active["reason"] and "feedback" not in result:
        result["feedback"] = content["micro"][2]
        result["scaffold"] = content["step"]
    result["card"].update(context=content["context"], equation=content["q"],
                          nudges=active.get("nudges",0))
    return result


def m(tex):
    return r"\(" + str(tex) + r"\)"


def tex(n):
    n = F(n)
    if n.denominator == 1:
        return str(n)
    return ("-" if n < 0 else "") + rf"\frac{{{abs(n.numerator)}}}{{{n.denominator}}}"


def plus(n):
    return ("+" if n > 0 else "") + str(n) if n else ""


def k(n):
    return "" if n == 1 else str(n)


def card_for(skill, attempt):
    return _generate(skill, attempt["stage"], attempt["seed"])


def _generate(skill, stage, seed):
    """Build the stem, intermediate equalities, misconception checks and transfer probe together."""
    intro = stage == seed == 0
    r = seed + 3*stage
    x = [0,14,7,5,7,19,12][skill] if intro else 5 + r
    sign = 1 if stage in (1,3) else -1
    b = sign*(2 + r % 6)
    a = 2 + r % 4
    errors = {}
    context = None
    def error(v, en, zh):
        if F(v) != x:
            errors[str(F(v))] = (en,zh)
    if skill in (1,2):
        if intro:
            a,b = (1,-5) if skill == 1 else (3,-4)
        if skill == 1: a = 1
        d = a*x+b
        lhs,rhs = f"{k(a)}x{plus(b)}",str(d)
        left,right = (lambda v:a*v+b),(lambda v:d)
        move = plus(-b)
        hint = (f"Which number adds to {m(b)} to make zero? Add it to both sides.",
                f"哪个数与 {m(b)} 相加等于零？两边都加上这个数。")
        line = f"{lhs}{move}={d}{move}"
        step = (f"Try the same move twice, once per side. {m(line)}",
                f"左右两边各做一次相同的运算。{m(line)}")
        lines = [line, f"{k(a)}x={a*x}"]
        why = ("Adding the same number to both sides preserves equality.",
               "两边加上同一个数，等式仍成立。")
        distract = [("Changing just one side keeps the two values equal.","只改一边也能保持相等。"),
                    ("A term keeps its sign when moved across the equals sign.","移项后符号保持不变。")]
        micro = ((f"What number makes {m(str(b)+r' + ? = 0')}?",
                  f"哪个数能让 {m(str(b)+r' + ? = 0')} 成立？"), -b,
                 ("Yes. Now add that number on both sides.", "正确。现在等式两边都加上这个数。"))
        if skill == 2:
            micro = ((f"After removing the constant, what does {m(str(a)+'x')} equal?",
                      f"消去常数项后，{m(str(a)+'x')} 等于多少？"),a*x,
                     (f"Good. That is {a} copies of x. How much is one?",f"这是 {a} 份 x 的总量。一份是多少？"))
        error(F(d+b,a),"Check the sign. Combining two copies of the same term doubles it.",
              "注意符号。两个同号的数相加会加倍，不能抵消。")
        error(d,"The right side gives the whole amount. What still sits next to x?",
              "右边是总量。未知数旁边还剩下什么？")
        if skill == 2:
            error(a*x,f"That is {m(str(a)+'x')}. How much is one copy of x?",
                  f"这是 {m(str(a)+'x')} 的值。只有一份时是多少？")
            error(F(d,a)-b,"If you divide first, the constant must be divided too.","如果先做除法，常数项也要除。")
    elif skill in (3,4):
        c = (2 if skill == 3 else 1) if intro else 1+r%2
        a = (5 if skill == 3 else 3) if intro else c+2+r%3
        if intro: b=-3 if skill==3 else -2
        e = b if skill==3 else a*b
        d = (a-c)*x + e
        lhs = f"{a}x{plus(e)}" if skill==3 else f"{a}(x{plus(b)})"
        rhs = f"{k(c)}x{plus(d)}"
        left,right = (lambda v:a*v+e),(lambda v:c*v+d)
        lines = [f"{a}x{plus(e)}={rhs}"] if skill == 4 else []
        lines.extend([f"{a-c}x{plus(e)}={d}",f"{a-c}x={d-e}"])
        hint = ("Subtract the smaller x-term from both sides. How many copies are left?",
                "两边同时减去较小的含 x 项，还剩下几份？")
        step = ("Subtract the same x-term on both sides. "+m(lines[0]),
                "两边同时减去相同的含 x 项。"+m(lines[0]))
        why = ("Subtracting the same x-term on each side leaves the balance unchanged.",
               "两边减去同一个含 x 的项，可以保持等式成立。")
        distract = [("The x-terms disappear whenever x occurs on both sides.","两边出现 x，含 x 的项就会全部消掉。"),
                    ("Add the coefficients when collecting terms on opposite sides.","合并等号两边的含 x 项时，直接把系数相加。")]
        micro = ((f"What is the coefficient in {m(str(a)+'x-'+k(c)+'x')}?",
                  f"{m(str(a)+'x-'+k(c)+'x')} 合并后，系数是多少？"),a-c,
                 ("Yes. Keep both constants where they are.", "正确。先保持两边的常数不变。"))
        if skill == 4:
            product = m(rf"{a}\cdot({b})")
            micro = ((f"What constant comes from {product}?",
                      f"展开后常数项是多少？{product}"),a*b,
                     ("Yes. Now collect the x-terms.", "正确。接下来合并含 x 的项。"))
            hint = (f"Imagine {a} identical bags. Does the outside factor apply to one term or both?",
                    f"想象有 {a} 个完全相同的袋子。括号外的数要乘一项还是两项？")
            step = ("Expand first. "+m(lines[0]),"先展开括号。"+m(lines[0]))
            why = ("Each copy of the group includes both terms.","每一份括号内都有两项。")
            distract = [("Only the variable is multiplied by the outside factor.","只给含 x 的项乘上括号外的数。"),
                        ("Expanding a group always reverses the sign of its constant.","展开括号时，常数项都要变号。")]
            error(F(d-b,a-c),f"Did you multiply {m(b)} by {a} too? Count every copy.",
                  f"{m(b)} 也乘上 {a} 了吗？每一份都要算进去。")
        error(F(d-e,a+c),"Check the sign when you move the x-term to the other side.","把含 x 项移到另一边时，注意符号。")
        error(d-e,"You found the value of several copies of x. How many copies?","你算出的是几份 x 的总和。具体有几份？")
        error(F(d-e,a),"The right side still contains x. Collect all the x-terms first.","右边也有 x。先把含 x 的项合并到一边。")
    elif skill == 5:
        if intro: a,b = 2,-3
        den = 5 if intro else 3 + r%5
        d = F(a*x+b,den)
        lhs,rhs = rf"\frac{{{a}x{plus(b)}}}{{{den}}}",tex(d)
        left,right = (lambda v:F(a*v+b,den)),(lambda v:d)
        lines = [f"{a}x{plus(b)}={d*den}",f"{a}x={a*x}"]
        hint = (f"The entire numerator is divided by {den}. What operation reverses that on both sides?",
                f"整个分子都除以了 {den}。两边要同时做什么逆运算？")
        step = (f"Multiply each side by {den}. "+m(lines[0]),f"等式两边都乘 {den}。"+m(lines[0]))
        why = ("Multiplying both sides by the same nonzero denominator undoes the division.",
               "两边同乘一个非零分母就能消去这个分母。")
        distract = [("Dropping the denominator on the left never changes the right.","去掉左边的分母不需要改变右边。"),
                    ("The fraction bar applies only to the term containing x.","分数线只作用于含 x 的项。")]
        micro = ((f"After multiplying by {den}, what is the numerator equal to?",
                  f"两边同乘 {den} 后，分子等于多少？"),d*den,
                 ("The denominator has gone. Now solve the two-step equation.","分母消掉了。接下来解两步方程。"))
        error((d-b)/a,"You removed the denominator on one side. What happened on the other?",
              "你消去了左边的分母，右边做了同样的运算吗？")
        error((d-b)*den/a,"The constant is inside the numerator. It shares the same denominator.",
              "常数项也在分子里，它和含 x 的项共用分母。")
        error(d*den,"That is the whole numerator. Isolate x inside it.","这是整个分子。继续在分子里解出 x。")
    else:
        # Original example first, then change the weight difference, the share and the rate.
        gap = 4 if intro else 2*(1+r%3)
        rate = 4 if intro else 2+(r%3)
        # Each takes (remaining fraction / 2) * (2x - gap).
        A = F(rate,10)
        B = A*gap/2
        d = A*x-B
        fmt = lambda val: f"{float(val):.1f}".removesuffix(".0")
        lhs,rhs = f"0.{rate}x-{fmt(B)}",fmt(d)
        context = (f"Joey brings x lb of popcorn. Matt brings {gap} lb less. Guests eat {100-rate*10}% and the two friends split the rest. Each takes home {fmt(d)} lb. How much did Joey bring?",
                   f"Joey 带了 x 磅爆米花，Matt 比他少带 {gap} 磅。客人吃掉 {100-rate*10}%，两人平分剩余部分。每人带回 {fmt(d)} 磅，Joey 最初带了多少磅？")
        left,right = (lambda v:A*v-B),(lambda v:d)
        lines = [f"0.{rate}x={fmt(d+B)}",rf"x=\frac{{{fmt(d+B)}}}{{0.{rate}}}"]
        hint = ("The right side is one person’s share. To isolate the x-term, what should you add back?",
                "右边是每人分到的量。先加回多少，才能只留下含 x 的项？")
        step = (f"Add {fmt(B)} lb to both sides. "+m(lines[0]),f"两边都加回 {fmt(B)} 磅。"+m(lines[0]))
        why = ("The amount left is shared equally, so one share is half the remainder.",
               "两个人平分剩余部分，每人分得剩下总量的一半。")
        distract = [("Each person takes the entire amount left.","每人都拿走剩下的全部。"),
                    ("The percentage eaten is the percentage remaining.","被吃掉的比例就是剩余比例。")]
        micro = ((f"What does {m('0.'+str(rate)+'x')} equal after adding {fmt(B)}?",
                  f"两边加上 {fmt(B)} 后，{m('0.'+str(rate)+'x')} 等于多少？"),d+B,
                 ("Yes. Divide to get the starting weight.", "正确。再用除法求出最初带的重量。"))
        error(d,"That is one person’s final share. We need Joey’s starting amount.",
              "这是最后每人带回的量，题目问的是 Joey 一开始带了多少。")
        error(d+B,"You found the x-term. Undo its decimal coefficient.","你算出的是含 x 的一项，还要消掉它的小数系数。")
        error(d/A,"Matt brought less. Which constant accounts for the difference?","Matt 带得更少。哪个常数反映了这个差额？")
        error((d/2+B)/A,"Each friend took that much. There is no need to halve the share again.",
              "题中给出的是每人带回的量，不用再平分一次。")
    if stage in (1,3) and skill < 6:
        lhs,rhs = rhs,lhs
        left,right = right,left
    def verify(v):
        fact = m(f"{tex(left(v))}"+r"\ne "+tex(right(v)))
        return (f"Substitution gives {fact}. Which operation would preserve the equality?",
                f"代入后得到 {fact}。哪一步可以保持两边相等？")
    reason_pos = (seed+skill+stage)%3
    choices = list(distract)
    choices.insert(reason_pos,why)
    prompts = [(f"Test this rule on a small example. {hint[0]}",
                f"用简单的例子检验这条规则。{hint[1]}") for _ in choices]
    if skill == 6:
        prompts = [("If 10 lb were left, how much would each friend keep?", "假如剩下 10 磅，两人平分后各得多少？")
                   for _ in choices]
    return dict(q=m(lhs+"="+rhs), micro=micro, context=context, answer=str(x), why=why, step=step, lines=lines+[f"x={x}"],
                hint=hint, verify=verify, errors=errors, reason=dict(
        q=("Why does the first step work?" if skill!=6 else "Why divide the remainder by two?"),
        choices=choices, answer=reason_pos, hint=hint, step=step, why=why, errors=prompts))
