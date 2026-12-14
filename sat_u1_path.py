"""Unit 1 overview and mixed transfer. No chapter credit from guided models."""
import json
import time
from flask import request, session, jsonify

import np_mastery as M
import sat11_workshop
import sat_u1_coach as coach

SERIES = "unit-1-connections-v1"
SLUGS = (sat11_workshop.SLUG, *coach.LESSONS)


def mixed_card(skill, attempt):
    """New contexts for independent work and delayed retrieval."""
    k = attempt["seed"]
    stage = attempt["stage"]
    if stage == 0:
        n, r, d, b = 3 + k % 11, 2 + k % 4, 2 + k % 5, 7 + k // 3
        high = b + n*d
        question = (f"Gym A charges ${b} to join and ${r+d} per visit. "
                    f"Gym B charges ${high} to join and ${r} per visit. "
                    "At how many visits do their total costs match?")
        hint = "The joining fees differ. How much of that gap closes with every visit?"
        why = rf"\({b}+{r+d}x={high}+{r}x\). The gap is \({high-b}\) dollars and closes by \({d}\) per visit. They meet at \({n}\) visits."
        answer = n
    elif stage == 1:
        t, a, d, b = 2+k % 8, 2+k % 5, 1+k % 4, 12+k // 2
        ahead = b+d*t
        question = (f"Two tanks fill at constant rates. A starts with {b} L and gains {a+d} L/min. "
                    f"B starts with {ahead} L and gains {a} L/min. "
                    "How many liters are in EACH tank when the amounts first match?")
        hint = "Find the time when the amounts match. Use that time in either rule to find liters."
        answer = b+(a+d)*t
        why = rf"After \(({ahead}-{b})/{d}={t}\) minutes, each tank holds \({b}+{a+d}({t})={answer}\) L."
        reasoning = ("What does the height of the intersection represent?",
                     ["The volume in each tank", "Elapsed minutes", "Both volumes added together"],
                     "Both rules give the same volume there. The horizontal coordinate measures time.")
    elif stage == 2:
        n, rate, fee = 3+k % 14, 3+k % 5, 9+k // 3
        cap = fee + rate*(n+1)
        question = (f"A printer charges ${fee} for setup plus ${rate} per shirt. "
                    f"The club must spend strictly less than ${cap}. What is the greatest number of shirts it can order?")
        hint = "Find the number that spends the whole budget. Would that satisfy a strict limit?"
        answer = n
        why = rf"\({fee}+{rate}x<{cap}\) gives \(x<{n+1}\). The largest whole count is \({n}\)."
    else:
        total, base, diff = 21+k % 13, 5+k % 4, 3+k % 5
        n = 4+k % 12
        cap = total*base+diff*n-1
        question = (f"A show sells {total} tickets. Adult tickets cost ${base+diff} and student tickets cost ${base}. "
                    f"Revenue is at least ${cap}. What is the minimum number of adult tickets sold?")
        hint = "Price every seat as a student ticket. Each adult replaces one student. How much extra does one replacement earn?"
        answer = n
        why = rf"\({total}({base})+{diff}a\ge {cap}\). With \({n-1}\) adults revenue is \({total*base+diff*(n-1)}\). With \({n}\) it reaches \({cap+1}\)."
        reasoning = ("Why is the increase per adult smaller than a full adult fare?",
                     ["An adult replaces a student already counted", "The number of tickets grows", "A strict inequality excludes equality"],
                     "The number of tickets sold is fixed. Replace one student fare with one adult fare.")
    reason = {}
    if stage in (1, 3):
        q, options, explanation = reasoning
        j = (k + stage) % 3
        options[0], options[j] = options[j], options[0]
        reason = dict(q=q, choices=options, answer=j, why=explanation,
                      hint="Use the units and the fixed quantities in the question.")
    return dict(q=question, answer=str(answer), hint=hint, why=why, reason=reason)


def progress(db, user, now):
    rows = {slug: json.loads(raw) for slug, raw in db.execute(
        "SELECT lesson,state FROM sat_u1_coach_v1 WHERE user_id=?", (user,))}
    lessons = []
    for i, slug in enumerate(SLUGS):
        state = sat11_workshop.read(db, user) if i == 0 else rows.get(slug, coach.empty())
        skills = list(state["skills"].values())
        lessons.append(dict(total=len(sat11_workshop.LEVELS) if not i else 4,
                            transfer=sum(s["level"] >= 2 for s in skills),
                            recalled=sum(s["level"] == 4 for s in skills),
                            due=sum(s["level"] in (2, 3) and s["due"] <= now for s in skills)))
    s = rows.get(SERIES, coach.empty())["skills"].get("1", {})
    return dict(lessons=lessons, level=s.get("level", 0), due=s.get("due", 0),
                pending=bool(s.get("active")), now=now)


def register(app, get_db, active_session):
    @app.route("/practice/materials/api/u1/connections", methods=["GET", "POST"])
    def unit_connections():
        def reply(code=200, **fields):
            response = jsonify(ok=code == 200, **fields)
            response.headers["Cache-Control"] = "private, no-store"
            return response, code
        if not session.get("user_id"):
            return reply(401, error="Please sign in.")
        slug = request.args.get("lesson")
        if slug not in SLUGS:
            return reply(400, error="Choose a Unit 1 lesson.")
        db, user = get_db(), int(session["user_id"])
        now = int(time.time())
        if request.method == "GET":
            if active_session(db, slug):
                return reply(live=True)
            return reply(summary=progress(db, user, now))
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or data.get("action") not in ("start", "hint", "check", "reveal"):
            return reply(400, error="Choose a check.")
        try:
            with db:
                db.execute("BEGIN IMMEDIATE")
                if active_session(db, slug):
                    raise M.PracticeError("Independent checks resume after class.", 409)
                row = db.execute("SELECT state FROM sat_u1_coach_v1 WHERE user_id=? AND lesson=?",
                                 (user, SERIES)).fetchone()
                state = json.loads(row[0]) if row else coach.empty()
                item = {k: data.get(k) for k in ("action", "token", "value")}
                payload = M.practice(state, dict(item, skill=1), now, (1,), mixed_card)
                state["revision"] += 1
                db.execute("""INSERT INTO sat_u1_coach_v1(user_id,lesson,state) VALUES (?,?,?)
                            ON CONFLICT(user_id,lesson) DO UPDATE SET state=excluded.state""",
                           (user, SERIES, json.dumps(state, separators=(",", ":"))))
                summary = progress(db, user, now)
            return reply(summary=summary, **payload)
        except M.PracticeError as exc:
            return reply(exc.status, error=str(exc))
