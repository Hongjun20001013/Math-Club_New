"""Course-independent first-try evidence and spaced retrieval.

One state per learner AND lesson. Only the authenticated lesson service supplies
the skill list, immutable card factory, storage transaction and clock.
The two diagnostic strands never substitute for transfer or delayed recall.
"""
import hashlib
import re
import secrets
import unicodedata
from fractions import Fraction

DAY = 86400
CHECKS = ("concept", "trap")
STRANDS = ("concept", "solve", "trap", "transfer", "recall")


def journey(s, now):
    level = s.get("level", 0)
    marks = s.get("checks", {})
    passed = dict(concept=marks.get("concept", False), solve=level >= 1,
                  trap=marks.get("trap", False), transfer=level >= 2, recall=level >= 4)
    pending = [k for k in STRANDS if not passed[k]]
    due = level in (2, 3) and now >= s["due"]
    active = [lane for lane in CHECKS if s.get(lane + "_active")]
    if due:
        target = "recall"
    elif active:
        target = active[0]
    elif s.get("active") and not s["active"]["extra"]:
        target = ("solve", "transfer", "recall", "recall")[level]
    else:
        target = pending[0] if pending else "complete"
    return dict(passed=passed, target=target, waiting=target == "recall" and not due,
                continuing=active, complete=not pending, due=due)


class PracticeError(ValueError):
    def __init__(self, message, status=400):
        self.status = status
        super().__init__(message)


def rational(raw):
    if not isinstance(raw, str) or len(raw) > 40:
        return None
    val = unicodedata.normalize("NFKC", raw).strip().replace("−", "-").replace("–", "-")
    val = re.sub(r"\s*/\s*", "/", val)
    if not re.fullmatch(r"[+-]?(?:\d{1,12}(?:/[+-]?\d{1,12})?|\d{0,12}\.\d{1,12})", val):
        return None
    try:
        if "/" in val:
            a, b = val.split("/")
            return str(Fraction(int(a), int(b)))
        return str(Fraction(val))
    except (ValueError, ZeroDivisionError):
        return None


def issue(s, skill, now, extra, card_for, gate=None):
    # Even after seeing a worked example, a client cannot get credit on that stem.
    # Warm-ups consume seeds too, but never expose the pending delayed question.
    stage = (s["attempts"] % 2) if extra else s["level"]
    counters = s.setdefault("counters", [secrets.randbelow(8) for _ in range(4)])
    if gate:
        stage = 4 + CHECKS.index(gate)
        while len(counters) <= stage:
            counters.append(secrets.randbelow(16))
    seen = set(s.setdefault("seen", []))
    for _ in range(150):
        seed = counters[stage]
        counters[stage] += 1
        a = dict(stage=stage, seed=seed, token=secrets.token_urlsafe(16), started=now,
                 extra=extra, tries=0, help=False, reason=False, misses=[], hint=False)
        if gate:
            a["gate"] = gate
        card = card_for(skill, a)
        fp = hashlib.sha256("".join(card["q"].split()).encode()).hexdigest()[:22]
        if fp not in seen:
            s["seen"].append(fp)
            s[gate + "_active" if gate else "active"] = a
            return a
    raise PracticeError("You have used the available forms. Review the original with your teacher.", 422)


def public_card(a, card):
    prompt = card["reason"] if a["reason"] else card
    stem = ""
    if a["reason"]:
        response = card["choices"][card["answer"]] if card.get("choices") else r"\(" + card["answer"] + r"\)"
        stem = card["q"] + "   ✓ " + response
    return dict(gate=a.get("gate"), q=prompt["q"], choices=prompt.get("choices"), stem=stem,
                token=a["token"], stage=a["stage"], reason=a["reason"], extra=a["extra"],
                tries=a["tries"], misses=a["misses"], helped=a["help"], hintUsed=a["hint"])


def event(state, skill, tag, now, **data):
    state["recent"] = [dict(slide=skill, tag=tag, at=now, **data)] + state["recent"][:23]


def finish(state, s, skill, a, c, now, right):
    counted = right and not a["help"] and not a["extra"]
    stage = a["stage"]
    elapsed = max(0, now-a["started"])
    s["attempts"] += 1
    gate = a.get("gate")
    if gate:
        # A corrected attempt is useful practice. Only a fresh clean card
        # restores this specific milestone. Preserve all historical counts.
        s.setdefault("checks", {})[gate] = counted
        if a["help"]:
            s["guided"] += 1
        if counted:
            s.setdefault("checkTimes", {})[gate] = now
    elif counted:
        s["level"] += 1
        s["correct"] += 1
        s["flag"] = False
        if stage in (1, 3):
            s["whyPassed"] += 1
        if stage == 1:
            s.update(due=now+DAY, week=now+7*DAY)
        elif stage == 2:
            s["due"] = max(now+DAY, s["week"])
        else:
            s["due"] = 0
        s["seconds"] = (s["seconds"] + [elapsed])[-4:]
    elif a["help"]:
        s["guided"] += 1
        s["flag"] = True
        if not a["extra"] and stage >= 2:
            s["due"] = now + (DAY if stage == 2 else 7*DAY)
    tag = ("independent" if counted else "worked" if not right else
           "guided" if a["help"] else "warmup")
    s["last"] = tag
    event(state, skill, tag, now, stage=stage, seconds=elapsed)
    s.pop(gate + "_active" if gate else "active")
    return dict(done=True, tag=tag, stage=stage, extra=a["extra"], seconds=elapsed,
                why=c["why"], explanation=c["reason"]["why"] if a["reason"] else "")


def mark_guided(s, a, now):
    a["help"] = True
    if a.get("gate"):
        s.setdefault("checks", {})[a["gate"]] = False
    else:
        s["flag"] = True
    if s["level"] == 4:
        # A new gap matters even if the learner leaves before the end of this warm-up.
        s.update(level=3, due=now + 7*DAY, proof=False)


def practice(state, data, now, skills, card_for):
    action = data.get("action")
    skill = data.get("skill")
    if type(skill) is not int or skill not in skills:
        raise PracticeError("Select a skill from this lesson.")
    s = state["skills"].setdefault(str(skill), dict(level=0, due=0, hints=0, errors=0,
        reasonErrors=0, attempts=0, guided=0, correct=0, whyPassed=0, seconds=[],
        proof=False, flag=False, last=""))
    s["updated"] = now
    gate = data.get("gate")
    if gate is not None and gate not in CHECKS:
        raise PracticeError("Unknown checkpoint.")
    a = s.get(gate + "_active" if gate else "active")
    extra = not gate and (s["level"] == 4 or now < s["due"])
    if action == "start":
        if not a or a["extra"] != extra:
            a = issue(s, skill, now, extra, card_for, gate)
        return dict(card=public_card(a, card_for(skill, a)))
    if not a or data.get("token") != a["token"] or a["extra"] != extra:
        raise PracticeError("Your practice has changed. Resume the latest question.", 409)
    c = card_for(skill, a)
    a["token"] = secrets.token_urlsafe(16)
    if action == "reveal" and a["tries"] >= 2:
        return finish(state, s, skill, a, c, now, False)
    if action == "hint":
        if not a["hint"]:
            s["hints"] += 1
            event(state, skill, "hint", now, stage=a["stage"])
        mark_guided(s, a, now)
        a["hint"] = True
        tip = c["reason"].get("hint", c["hint"]) if a["reason"] else c["hint"]
        return dict(card=public_card(a, c), feedback=tip, tag="hint")
    if action != "check":
        raise PracticeError("Please try the question before opening the reasoning.")
    prompt = c["reason"] if a["reason"] else c
    value = data.get("value")
    if prompt.get("choices"):
        if type(value) is not int or not 0 <= value < len(prompt["choices"]) or value in a["misses"]:
            raise PracticeError("Choose a different answer.")
    else:
        value = rational(value)
        if value is None:
            raise PracticeError("Enter an integer, a fraction such as −3/2 or a decimal.")
    if value != prompt["answer"]:
        if prompt.get("choices"):
            a["misses"].append(value)
        a["tries"] += 1
        mark_guided(s, a, now)
        s["errors"] += 1
        s["reasonErrors"] += int(a["reason"])
        tag = "reason_error" if a["reason"] else "miss"
        event(state, skill, tag, now, stage=a["stage"])
        tip = (c["reason"].get("hint", c["hint"])
               if a["reason"] else c.get("errors", {}).get(str(value), c["hint"]))
        return dict(card=public_card(a, c), feedback=tip, tag=tag)
    if not a["reason"] and a["stage"] in (1, 3):
        a.update(reason=True, misses=[], tries=0, hint=False)
        return dict(card=public_card(a, c), tag="explain")
    return finish(state, s, skill, a, c, now, True)
