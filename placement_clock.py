"""Clock for a public placement sitting. The recovery window is separate.

A time credit is a one-shot entitlement. Only a deliberate, CSRF-protected
continue action on the authorized sitting starts it. Neither a GET, a recovery
code nor a restart can start a pending credit or restart one already in use.
"""
import hashlib
import hmac
import re
import time

import placement_public as public


def read(db, attempt_id, *, now=None):
    row = db.execute("""
        SELECT a.status, a.topic, a.submitted_at, c.recovery_revoked_at,
               CAST(strftime('%s',a.started_at) AS INTEGER) AS started,
               CAST(strftime('%s',MIN(a.created_at,c.created_at)) AS INTEGER) AS created,
               g.seconds, g.activated_unix
        FROM placement_candidate_attempts a
        JOIN placement_candidates c ON c.id=a.candidate_id
        LEFT JOIN placement_time_credit g ON g.attempt_id=a.id
        WHERE a.id=?
    """, (attempt_id,)).fetchone()
    if not row:
        return None
    now = int(time.time() if now is None else now)
    started, activated = row["started"], row["activated_unix"]
    total = public.TIMER_MINUTES[row["topic"]] * 60
    credit = int(row["seconds"] or 0)
    cutoff = int(row["created"]) + public.SITTING_TTL_HOURS * 3600
    deadline = activated + credit if activated else started + total if started else None
    available = max(0, cutoff - now)
    left = min(available, max(0, deadline - now) if deadline else total)
    opened = (row["status"] in public.OPEN_STATUSES and not row["submitted_at"]
              and not row["recovery_revoked_at"] and available > 0)
    pending = bool(opened and credit and not activated)
    return dict(started=started, activated=activated, seconds=credit, cutoff=cutoff,
                total=total, left=left, deadline=deadline, pending=pending,
                expired=bool(started and not left and not pending), available=available,
                grantable=bool(opened and row["topic"] == "middle_level" and started and not left and not credit),
                state="pending" if pending else "expired" if not left else "active")


def grant(db, attempt_id, minutes, source):
    """At most one grant for the original timed sitting. Never edit an answer."""
    if type(minutes) is not int or not 1 <= minutes <= 60:
        return False
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    status = read(db, attempt_id)
    if not status or not status["grantable"]:
        return False
    return db.execute("""
        INSERT INTO placement_time_credit (attempt_id,seconds,granted_by,granted_unix)
        VALUES (?,?,?,?) ON CONFLICT(attempt_id) DO NOTHING
    """, (attempt_id, minutes * 60, source, int(time.time()))).rowcount == 1


def activate(db, attempt_id):
    """Atomic claim. Defense in depth against duplicate POSTs and stale tabs."""
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    now = int(time.time())
    status = read(db, attempt_id, now=now)
    if not status or not status["pending"]:
        return False
    return db.execute("""
        UPDATE placement_time_credit SET activated_unix=?
        WHERE attempt_id=? AND activated_unix IS NULL
    """, (now, attempt_id)).rowcount == 1


def provision(db, instruction):
    """Optional operator grant for one sitting by SHA-256 of its random public ID.

    No guest codes, personal data, URLs, or special student IDs in source/logs.
    A service restart is safe. This operation can never activate time.
    """
    fields = re.fullmatch(r"([a-z0-9_]+):([1-9]|[1-5][0-9]|60):([a-f0-9]{64})",
                          (instruction or "").strip())
    if not fields or fields[1] != "middle_level":
        return "invalid instruction"
    if not db.in_transaction:
        db.execute("BEGIN IMMEDIATE")
    rows = db.execute("""
        SELECT id, public_id FROM placement_candidate_attempts
        WHERE topic=? AND status='in_progress' AND submitted_at IS NULL
              AND started_at IS NOT NULL AND datetime(created_at)>datetime('now', ?)
    """, (fields[1], public.SITTING_TTL_SQL))
    ids = [r["id"] for r in rows if hmac.compare_digest(
        hashlib.sha256(r["public_id"].encode()).hexdigest(), fields[3])]
    if len(ids) != 1:
        return "no eligible match"
    aid = ids[0]
    created = grant(db, aid, int(fields[2]), "service operator")
    clock = read(db, aid)
    if clock["seconds"] != int(fields[2]) * 60:
        return "skipped ineligible or prior grant"
    mode = "pending" if clock["pending"] else "already activated" if clock["activated"] else "unavailable"
    return f"{'issued' if created else 'unchanged'} {clock['seconds']//60} minutes, {mode}"


def resume_index(db, attempt_id, last, gates=()):
    """First gap, including skipped questions. Never infer a position from count."""
    indices = public.answered_indices(db, attempt_id)
    drafts = db.execute("""SELECT question_index FROM placement_candidate_drafts
        WHERE attempt_id=? AND TRIM(COALESCE(selected_answer,''))!=''""", (attempt_id,))
    seen = {q for q in indices.union(row[0] for row in drafts) if 0 <= q < last}
    # A completed section introduction is a browser flag. Restore only the
    # gates the saved work actually reached, including after a device change.
    if gates:
        from flask import session
        for gate in gates:
            if max(seen, default=-1) >= int(gate["first_qnum"]):
                session[gate["session_flag"]] = True
    return next((n for n in range(last) if n not in seen), 0)
