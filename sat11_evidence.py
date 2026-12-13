"""Server-owned, low-stakes SAT practice. Grades and the live-class API stay separate."""
import json
import time
import np_mastery
from np_mastery import DAY, PracticeError, event, rational

SKILLS = (9, 11, 14, 16, 19, 21, 23, 25, 27)
FOUNDATIONS = (5, 6)
ALL_SKILLS = FOUNDATIONS + SKILLS
SIGNALS = ("step_error", "step_success", "step_solved", "coach", "hint", "repair_start", "repair_miss", "repair_done")
TOPICS = set("""unequal-change identity contradiction coefficient one-side changed-solution
variable-denominator zero-denominator nonlinear unchanged balanced-change simplified equivalent
substitution balance negative inequality distance split time base identical example zero
rate start slope coefficient terms match cancel constants factor distribute same input
sign equation fraction arithmetic transfer discount signs shares endpoint counterexample
distribution guided_practice undo check expand counter reverse table rename remain
scale total proof model reciprocal absolute left restriction equal reasoning""".split())


def setup(db):
    db.execute("""CREATE TABLE IF NOT EXISTS sat11_evidence_v1 (
        user_id INTEGER PRIMARY KEY, state TEXT NOT NULL, updated INTEGER NOT NULL
    )""")


def read(db, uid):
    row = db.execute("SELECT state FROM sat11_evidence_v1 WHERE user_id=?", (uid,)).fetchone()
    return json.loads(row[0]) if row else {"skills": {}, "context": {}, "recent": [], "revision": 0}


def profile(state, now):
    out = {}
    for key, skill in state["skills"].items():
        out[key] = {k: skill[k] for k in (
            "level", "due", "attempts", "correct", "guided", "hints", "errors", "reasonErrors",
            "seconds", "last", "proof", "flag", "whyPassed", "updated") if k in skill}
        out[key]["journey"] = np_mastery.journey(skill, now)
        a = skill.get("active")
        out[key].update(inFlight=bool(a), helped=bool(a and a["help"]),
                        needsReason=bool(a and a["reason"]))
    return dict(skills=out, context=state["context"], recent=state["recent"], now=now,
                revision=state["revision"])


def card_for(skill, attempt):
    from sat11_checks import generate
    return generate(skill, attempt["stage"], attempt["seed"])


def signal(state, data, now):
    n, tag = data.get("slide"), data.get("tag")
    if type(n) is not int or not 1 <= n <= 30 or tag not in SIGNALS:
        raise PracticeError("Unknown practice signal.")
    code = data.get("topic")
    topic = code if isinstance(code, str) and code in TOPICS else ""
    ctx = state["context"].setdefault(str(n), dict(errors=0, hints=0, lastTopic=""))
    if tag in ("repair_start", "repair_done", "repair_miss"):
        if n not in SKILLS:
            raise PracticeError("Choose a source problem to revisit.")
        if tag == "repair_miss":
            ctx["repairMisses"] = ctx.get("repairMisses",0) + 1
        ctx["corrected"] = tag == "repair_done"
    if tag == "step_error":
        ctx["errors"] += 1
        ctx.update(unresolved=True, stepTopic=topic)
    if tag in ("step_success", "step_solved"):
        ctx["unresolved"] = False
    if tag in ("coach", "hint"):
        ctx["hints"] += 1
    if tag in ("step_error", "coach", "hint") and topic:
        ctx["lastTopic"] = topic
    ctx.update(last=tag, at=now)
    event(state, n, tag, now, topic=topic)
    return {}


def practice(state, data, now):
    if data.get("action") == "signal":
        return signal(state, data, now)
    return np_mastery.practice(state, data, now, ALL_SKILLS, card_for)


def update(db, uid, data, *, observe=False, now=None):
    now = int(time.time()) if now is None else now
    if not isinstance(data, dict):
        raise PracticeError("Expected a practice request.")
    # Serialize read-modify-write so a second tab cannot replay a clean attempt.
    with db:
        db.execute("BEGIN IMMEDIATE")
        state = read(db, uid)
        if observe:
            n = data.get("skill")
            s = state["skills"].get(str(n))
            if type(n) is not int or n not in ALL_SKILLS or not s or s["level"] < 2:
                raise PracticeError("Wait for independent transfer before confirming a teach-back.")
            if data.get("revision") != state["revision"]:
                raise PracticeError("New evidence arrived. Refresh before confirming.", 409)
            if type(data.get("verified")) is not bool:
                raise PracticeError("Select the observation.")
            s["proof"] = data["verified"]
            event(state, n, "explained" if s["proof"] else "revisit", now)
            payload = {}
        else:
            payload = practice(state, data, now)
        state["revision"] += 1
        db.execute("""INSERT INTO sat11_evidence_v1(user_id,state,updated) VALUES(?,?,?)
            ON CONFLICT(user_id) DO UPDATE SET state=excluded.state,updated=excluded.updated""",
                   (uid, json.dumps(state, separators=(",", ":")), now))
    return dict(ok=True, profile=profile(state, now), **payload)
