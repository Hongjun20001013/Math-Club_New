"""Anonymous Placement candidates. Isolated from users / practice_attempts.

Guest Placement is on by default so students can start without signing in.
Do not put PLACEMENT_PUBLIC_ACCESS in render.yaml. Set the env to 0 only to disable.
"""
from __future__ import annotations

import hashlib
import hmac
import os
import re
import secrets
import shutil
import sqlite3
import time
from typing import Any

from flask import current_app, request, session

FORBIDDEN_SQL = re.compile(r"\b(DROP|TRUNCATE|DELETE|ALTER)\b", re.IGNORECASE)

SLUG_TO_TOPIC = {
    "english-g7-8": "english_g7_8",
    "english-g9-11": "english_g9_11",
    "middle-level": "middle_level",
    "enhanced-math-1": "enhanced_math_1",
    "enhanced-math-2": "enhanced_math_2",
    "upper-algebra-precalc": "placement_full",
}
TOPIC_TO_SLUG = {v: k for k, v in SLUG_TO_TOPIC.items()}
ITEM_COUNTS = {
    "english_g7_8": 32,
    "english_g9_11": 41,
    "middle_level": 100,
    "enhanced_math_1": 65,
    "enhanced_math_2": 69,
    "placement_full": 85,
}
TIMER_MINUTES = {
    "english_g7_8": 55,
    "english_g9_11": 65,
    "middle_level": 150,
    "enhanced_math_1": 120,
    "enhanced_math_2": 130,
    "placement_full": 115,
}
OPEN_STATUSES = frozenset({"profile_completed", "in_progress"})
SITTING_TTL_HOURS = 24
SITTING_TTL_SQL = f"-{SITTING_TTL_HOURS} hours"
ADVISOR_PRESETS = (
    "Mia Hu",
    "Jimmy Zheng",
    "Beck Yang",
    "Lynn",
    "Lily",
)
ADVISOR_OTHER = "Other"
ADVISOR_CHOICES = ADVISOR_PRESETS + (ADVISOR_OTHER,)
SESSION_CANDIDATE = "pp_candidate_id"
SESSION_ATTEMPT = "pp_attempt_public_id"
SESSION_TOKEN = "pp_session_token"
SESSION_RECOVERY_ONCE = "pp_recovery_once"
SESSION_BEGIN_NONCE = "pp_begin_nonce"
SESSION_CONSUMED_NONCE = "pp_consumed_nonce"

RATE_LIMITS = {
    "create": (5, 10 * 60),
    "recover": (8, 10 * 60),
    "save": (180, 60),
    "autosave": (400, 60),
    "finish": (12, 60),
    "upload": (24, 60),
}
_RATE_HITS: dict[str, list[float]] = {}

SQL_STATEMENTS = [
    """
        CREATE TABLE IF NOT EXISTS placement_time_credit (
            attempt_id INTEGER PRIMARY KEY,
            seconds INTEGER NOT NULL CHECK (seconds BETWEEN 60 AND 3600),
            granted_by TEXT NOT NULL,
            granted_unix INTEGER NOT NULL,
            activated_unix INTEGER
        )
    """,
    """
    CREATE TABLE IF NOT EXISTS placement_candidates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        public_id TEXT UNIQUE NOT NULL,
        display_name TEXT NOT NULL,
        grade TEXT,
        math_course TEXT,
        school TEXT,
        counselor_source TEXT,
        selected_slug TEXT NOT NULL,
        selected_topic TEXT NOT NULL,
        counselor_confirmed_at TEXT,
        recovery_code_hash TEXT NOT NULL,
        recovery_revoked_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        last_activity_at TEXT
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_pc_slug ON placement_candidates(selected_slug, created_at)",
    """
    CREATE TABLE IF NOT EXISTS placement_candidate_attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        candidate_id INTEGER NOT NULL,
        public_id TEXT UNIQUE NOT NULL,
        slug TEXT NOT NULL,
        topic TEXT NOT NULL,
        status TEXT NOT NULL,
        started_at TEXT,
        submitted_at TEXT,
        last_activity_at TEXT,
        answered_count INTEGER NOT NULL DEFAULT 0,
        total_count INTEGER NOT NULL,
        score_json TEXT,
        recommendation_json TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
    """,
    """
    CREATE UNIQUE INDEX IF NOT EXISTS idx_pca_one_open_attempt
    ON placement_candidate_attempts(candidate_id)
    WHERE status IN ('profile_completed', 'in_progress')
    """,
    "CREATE INDEX IF NOT EXISTS idx_pca_candidate ON placement_candidate_attempts(candidate_id, created_at)",
    """
    CREATE TABLE IF NOT EXISTS placement_candidate_sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        candidate_id INTEGER NOT NULL,
        attempt_id INTEGER,
        token_hash TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        revoked_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        last_seen_at TEXT
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_pcs_candidate ON placement_candidate_sessions(candidate_id)",
    """
    CREATE TABLE IF NOT EXISTS placement_candidate_responses (
        attempt_id INTEGER NOT NULL,
        question_index INTEGER NOT NULL,
        selected_answer TEXT,
        correct_answer TEXT,
        is_correct INTEGER,
        submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (attempt_id, question_index)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS placement_candidate_drafts (
        attempt_id INTEGER NOT NULL,
        question_index INTEGER NOT NULL,
        selected_answer TEXT,
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (attempt_id, question_index)
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS placement_candidate_uploads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        attempt_id INTEGER NOT NULL,
        owner_kind TEXT NOT NULL DEFAULT 'candidate',
        section TEXT NOT NULL,
        original_name TEXT NOT NULL,
        stored_name TEXT NOT NULL,
        mime_type TEXT,
        byte_size INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_pcu_attempt ON placement_candidate_uploads(owner_kind, attempt_id, section, created_at)",
    """
    CREATE TABLE IF NOT EXISTS placement_paper_grades (
        attempt_id INTEGER NOT NULL,
        owner_kind TEXT NOT NULL DEFAULT 'candidate',
        question_index INTEGER NOT NULL,
        points INTEGER NOT NULL,
        max_points INTEGER NOT NULL,
        graded_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (attempt_id, owner_kind, question_index)
    )
    """,
    "CREATE INDEX IF NOT EXISTS idx_ppg_attempt ON placement_paper_grades(owner_kind, attempt_id)",
]


def assert_sql_is_additive() -> None:
    for sql in SQL_STATEMENTS:
        if FORBIDDEN_SQL.search(sql):
            raise SystemExit("Refusing SQL with DROP/TRUNCATE/DELETE/ALTER:\n" + sql)


def ensure_tables(db: sqlite3.Connection) -> None:
    assert_sql_is_additive()
    for sql in SQL_STATEMENTS:
        db.execute(sql)


def placement_public_enabled() -> bool:
    env = (os.environ.get("PLACEMENT_PUBLIC_ACCESS") or "").strip().lower()
    if env in ("0", "false", "no", "off"):
        return False
    if env in ("1", "true", "yes", "on"):
        return True
    try:
        return bool(current_app.config.get("PLACEMENT_PUBLIC_ACCESS"))
    except RuntimeError:
        return False


def placement_staff_reports_enabled() -> bool:
    """Colleague placement roster & reports (independent of guest PLACEMENT_PUBLIC_ACCESS)."""
    env = (os.environ.get("PLACEMENT_STAFF_REPORTS") or "").strip().lower()
    if env in ("0", "false", "no", "off"):
        return False
    return True


def counselor_names_for_staff_username(username: str) -> tuple[str, ...]:
    """Map colleague logins to intake advisor labels (counselor_source)."""
    local = (username or "").split("@", 1)[0].strip().lower()
    if not local:
        return ()
    aliases: dict[str, tuple[str, ...]] = {
        "mia": ("Mia Hu",),
        "jimmy": ("Jimmy Zheng",),
        "beck.yang": ("Beck Yang",),
        "beckyang": ("Beck Yang",),
        "lynn": ("Lynn",),
        "lin": ("Lynn",),
        "ling.zhang": ("Lynn",),
        "lingzhang": ("Lynn",),
        "lily": ("Lily",),
        "lily.fan": ("Lily",),
    }
    if local in aliases:
        return aliases[local]
    for preset in ADVISOR_PRESETS:
        if local == preset.replace(" ", "").lower() or local == preset.split()[0].lower():
            return (preset,)
    return ()


def public_path_allowed(path: str) -> bool:
    p = (path or "/").split("?")[0]
    if p == "/placement" or p.startswith("/placement/"):
        return True
    if p == "/guide/placement":
        return True
    return False


def _pepper() -> bytes:
    return str(current_app.secret_key or "dev-secret-change-me").encode("utf-8")


def hash_token(raw: str) -> str:
    return hmac.new(_pepper(), str(raw).encode("utf-8"), hashlib.sha256).hexdigest()


def new_public_id() -> str:
    return secrets.token_urlsafe(18)


def new_recovery_code() -> str:
    alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
    chars = "".join(alphabet[secrets.randbelow(len(alphabet))] for _ in range(16))
    return "-".join(chars[i : i + 4] for i in range(0, 16, 4))


def new_session_token() -> str:
    return secrets.token_urlsafe(24)


def client_ip() -> str:
    forwarded = (request.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
    return forwarded or (request.remote_addr or "")


def rate_limited(kind: str, key: str | None = None) -> bool:
    max_n, window = RATE_LIMITS[kind]
    ident = f"{kind}|{key or client_ip()}"
    now = time.time()
    recent = [t for t in _RATE_HITS.get(ident, []) if now - t < window]
    _RATE_HITS[ident] = recent
    return len(recent) >= max_n


def record_rate_hit(kind: str, key: str | None = None) -> None:
    ident = f"{kind}|{key or client_ip()}"
    _RATE_HITS.setdefault(ident, []).append(time.time())


def reset_rate_limits_for_tests() -> None:
    _RATE_HITS.clear()


def is_public_guest() -> bool:
    return placement_public_enabled() and "user_id" not in session


def sanitize_advisor_prefill(raw: str) -> str:
    """Treat URL advisor= as plain text only — never as a role or permission."""
    text = re.sub(r"[\x00-\x1f<>]", "", str(raw or ""))
    text = " ".join(text.split())
    return text[:200]


def advisor_prefill_state(raw: str) -> dict[str, str]:
    text = sanitize_advisor_prefill(raw)
    if not text:
        return {"choice": "", "other": "", "text": ""}
    if text in ADVISOR_PRESETS:
        return {"choice": text, "other": "", "text": text}
    return {"choice": ADVISOR_OTHER, "other": text, "text": text}


def resolve_advisor(choice: str, other_name: str) -> str:
    """Resolve advisor from the intake radios. Empty string means missing/invalid."""
    picked = (choice or "").strip()
    if picked in ADVISOR_PRESETS:
        return picked
    if picked == ADVISOR_OTHER:
        custom = " ".join((other_name or "").split())
        if len(custom) < 2:
            return ""
        return custom[:200]
    extra = " ".join((other_name or "").split())
    if len(extra) >= 2:
        return extra[:200]
    return ""


def begin_nonce() -> str:
    token = session.get(SESSION_BEGIN_NONCE)
    if not token:
        token = secrets.token_urlsafe(12)
        session[SESSION_BEGIN_NONCE] = token
        session.modified = True
    return str(token)


def _row(db: sqlite3.Connection, sql: str, params: tuple = ()) -> sqlite3.Row | None:
    return db.execute(sql, params).fetchone()


def bind_browser_session(db: sqlite3.Connection, candidate_id: int, attempt_id: int, raw_token: str) -> None:
    db.execute(
        """
        INSERT INTO placement_candidate_sessions
            (candidate_id, attempt_id, token_hash, expires_at, last_seen_at)
        VALUES (?, ?, ?, datetime('now', '+24 hours'), datetime('now'))
        """,
        (candidate_id, attempt_id, hash_token(raw_token)),
    )
    session[SESSION_CANDIDATE] = int(candidate_id)
    session[SESSION_ATTEMPT] = None
    att = _row(db, "SELECT public_id FROM placement_candidate_attempts WHERE id = ?", (attempt_id,))
    if att:
        session[SESSION_ATTEMPT] = att["public_id"]
    session[SESSION_TOKEN] = raw_token
    session.modified = True


def current_session_row(db: sqlite3.Connection) -> sqlite3.Row | None:
    raw = session.get(SESSION_TOKEN)
    cid = session.get(SESSION_CANDIDATE)
    if not raw or not cid:
        return None
    row = _row(
        db,
        """
        SELECT s.id, s.candidate_id, s.attempt_id, s.revoked_at, s.expires_at,
               c.public_id AS candidate_public_id, c.recovery_revoked_at,
               a.public_id AS attempt_public_id, a.status, a.slug, a.topic,
               a.answered_count, a.total_count, a.submitted_at
        FROM placement_candidate_sessions s
        JOIN placement_candidates c ON c.id = s.candidate_id
        JOIN placement_candidate_attempts a ON a.id = s.attempt_id
        WHERE s.token_hash = ? AND s.candidate_id = ?
        """,
        (hash_token(str(raw)), int(cid)),
    )
    if row is None:
        return None
    if row["revoked_at"] or row["recovery_revoked_at"]:
        return None
    expired = _row(
        db,
        "SELECT 1 FROM placement_candidate_sessions WHERE id = ? AND expires_at <= datetime('now')",
        (row["id"],),
    )
    if expired:
        return None
    stale = _row(
        db,
        """
        SELECT 1 FROM placement_candidate_attempts
        WHERE id = ? AND status IN ('profile_completed', 'in_progress')
          AND datetime(created_at) <= datetime('now', ?)
        """,
        (row["attempt_id"], SITTING_TTL_SQL),
    )
    if stale:
        _delete_open_sitting(db, int(row["attempt_id"]), int(row["candidate_id"]))
        db.commit()
        return None
    db.execute(
        "UPDATE placement_candidate_sessions SET last_seen_at = datetime('now') WHERE id = ?",
        (row["id"],),
    )
    db.execute(
        "UPDATE placement_candidates SET last_activity_at = datetime('now') WHERE id = ?",
        (row["candidate_id"],),
    )
    return row


def load_attempt(db: sqlite3.Connection, public_id: str) -> sqlite3.Row | None:
    return _row(
        db,
        """
        SELECT a.*, c.display_name, c.grade, c.math_course, c.school,
               c.counselor_source, c.public_id AS candidate_public_id,
               c.id AS candidate_table_id, c.recovery_revoked_at
        FROM placement_candidate_attempts a
        JOIN placement_candidates c ON c.id = a.candidate_id
        WHERE a.public_id = ?
        """,
        (public_id,),
    )


def authorize_attempt(db: sqlite3.Connection, public_id: str) -> sqlite3.Row | None:
    sess = current_session_row(db)
    if sess is None:
        return None
    att = load_attempt(db, public_id)
    if att is None:
        return None
    if int(att["candidate_id"]) != int(sess["candidate_id"]):
        return None
    if str(att["public_id"]) != str(sess["attempt_public_id"]):
        return None
    return att


def create_candidate_attempt(
    db: sqlite3.Connection,
    *,
    slug: str,
    display_name: str,
    grade: str,
    math_course: str,
    school: str,
    counselor_source: str,
    nonce: str,
) -> dict[str, Any]:
    topic = SLUG_TO_TOPIC[slug]
    total = ITEM_COUNTS[topic]
    consumed = session.get(SESSION_CONSUMED_NONCE)
    if consumed and consumed == nonce:
        sess = current_session_row(db)
        if sess is not None and sess["slug"] == slug:
            att = load_attempt(db, str(sess["attempt_public_id"]))
            return {
                "candidate": att,
                "attempt_public_id": sess["attempt_public_id"],
                "recovery_code": peek_recovery_code(),
                "replayed": True,
            }
    existing = current_session_row(db)
    if existing is not None and existing["slug"] == slug and existing["status"] in OPEN_STATUSES:
        return {
            "candidate": load_attempt(db, str(existing["attempt_public_id"])),
            "attempt_public_id": existing["attempt_public_id"],
            "recovery_code": peek_recovery_code(),
            "replayed": True,
        }

    purge_expired_open_sittings(db)
    recovery = new_recovery_code()
    session_token = new_session_token()
    candidate_public = new_public_id()
    attempt_public = new_public_id()
    cur = db.execute(
        """
        INSERT INTO placement_candidates (
            public_id, display_name, grade, math_course, school, counselor_source,
            selected_slug, selected_topic, counselor_confirmed_at, recovery_code_hash,
            last_activity_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?, datetime('now'))
        """,
        (
            candidate_public,
            display_name,
            grade or None,
            math_course or None,
            school or None,
            counselor_source or None,
            slug,
            topic,
            hash_token(recovery.replace("-", "").upper()),
        ),
    )
    candidate_id = int(cur.lastrowid)
    cur = db.execute(
        """
        INSERT INTO placement_candidate_attempts (
            candidate_id, public_id, slug, topic, status, total_count, last_activity_at
        ) VALUES (?, ?, ?, ?, 'profile_completed', ?, datetime('now'))
        """,
        (candidate_id, attempt_public, slug, topic, total),
    )
    attempt_id = int(cur.lastrowid)
    bind_browser_session(db, candidate_id, attempt_id, session_token)
    session[SESSION_CONSUMED_NONCE] = nonce
    session[SESSION_BEGIN_NONCE] = secrets.token_urlsafe(12)
    session[SESSION_RECOVERY_ONCE] = recovery
    session.modified = True
    db.commit()
    att = load_attempt(db, attempt_public)
    return {
        "candidate": att,
        "attempt_public_id": attempt_public,
        "recovery_code": recovery,
        "replayed": False,
    }


def peek_recovery_code() -> str | None:
    code = session.get(SESSION_RECOVERY_ONCE)
    text = str(code or "").strip()
    return text or None


def pop_recovery_once() -> str | None:
    """Show the sitting code without discarding it — paper upload still needs it."""
    return peek_recovery_code()


def delete_sitting(db: sqlite3.Connection, attempt_id: int) -> bool:
    """Remove one guest sitting and its answers. Does not touch SAT student accounts."""
    row = _row(
        db,
        "SELECT id, candidate_id FROM placement_candidate_attempts WHERE id = ?",
        (attempt_id,),
    )
    if row is None:
        return False
    _delete_open_sitting(db, int(row["id"]), int(row["candidate_id"]))
    return True


def _delete_open_sitting(db: sqlite3.Connection, attempt_id: int, candidate_id: int) -> None:
    folder = os.path.join(upload_root(), "candidate", str(int(attempt_id)))
    if os.path.isdir(folder):
        shutil.rmtree(folder, ignore_errors=True)
    db.execute(
        "DELETE FROM placement_candidate_uploads WHERE owner_kind = 'candidate' AND attempt_id = ?",
        (attempt_id,),
    )
    db.execute(
        "DELETE FROM placement_paper_grades WHERE owner_kind = 'candidate' AND attempt_id = ?",
        (attempt_id,),
    )
    db.execute("DELETE FROM placement_time_credit WHERE attempt_id = ?", (attempt_id,))
    db.execute("DELETE FROM placement_candidate_responses WHERE attempt_id = ?", (attempt_id,))
    db.execute("DELETE FROM placement_candidate_drafts WHERE attempt_id = ?", (attempt_id,))
    db.execute("DELETE FROM placement_candidate_sessions WHERE attempt_id = ?", (attempt_id,))
    db.execute("DELETE FROM placement_candidate_attempts WHERE id = ?", (attempt_id,))
    leftover = _row(
        db,
        "SELECT 1 FROM placement_candidate_attempts WHERE candidate_id = ?",
        (candidate_id,),
    )
    if leftover is None:
        db.execute("DELETE FROM placement_candidates WHERE id = ?", (candidate_id,))


def purge_expired_open_sittings(db: sqlite3.Connection) -> int:
    """Remove unfinished guest sittings after 24 hours so advisors never see them."""
    rows = db.execute(
        """
        SELECT id, candidate_id FROM placement_candidate_attempts
        WHERE status IN ('profile_completed', 'in_progress')
          AND datetime(created_at) <= datetime('now', ?)
        """,
        (SITTING_TTL_SQL,),
    ).fetchall()
    for row in rows:
        _delete_open_sitting(db, int(row["id"]), int(row["candidate_id"]))
    if rows:
        db.commit()
    return len(rows)


def mark_in_progress(db: sqlite3.Connection, attempt_id: int) -> None:
    db.execute(
        """
        UPDATE placement_candidate_attempts
        SET status = CASE WHEN status = 'submitted' THEN status ELSE 'in_progress' END,
            started_at = COALESCE(started_at, datetime('now')),
            last_activity_at = datetime('now')
        WHERE id = ? AND status IN ('profile_completed', 'in_progress')
        """,
        (attempt_id,),
    )


def _refresh_answered_count(db: sqlite3.Connection, attempt_id: int) -> int:
    row = _row(
        db,
        """
        SELECT COUNT(*) AS c FROM placement_candidate_responses
        WHERE attempt_id = ? AND TRIM(COALESCE(selected_answer, '')) != ''
        """,
        (attempt_id,),
    )
    n = int(row["c"] or 0) if row else 0
    db.execute(
        """
        UPDATE placement_candidate_attempts
        SET answered_count = ?, last_activity_at = datetime('now')
        WHERE id = ?
        """,
        (n, attempt_id),
    )
    return n


def save_draft(
    db: sqlite3.Connection,
    attempt_id: int,
    q_index: int,
    answer: str,
    *,
    clear_empty: bool = False,
) -> None:
    if not (answer or "").strip():
        if clear_empty:
            db.execute(
                "DELETE FROM placement_candidate_drafts WHERE attempt_id = ? AND question_index = ?",
                (attempt_id, q_index),
            )
        return
    db.execute(
        """
        INSERT INTO placement_candidate_drafts (attempt_id, question_index, selected_answer, updated_at)
        VALUES (?, ?, ?, datetime('now'))
        ON CONFLICT(attempt_id, question_index) DO UPDATE SET
            selected_answer = excluded.selected_answer,
            updated_at = datetime('now')
        """,
        (attempt_id, q_index, answer.strip()),
    )


def save_response(
    db: sqlite3.Connection,
    attempt_id: int,
    q_index: int,
    selected: str,
    correct: str | None,
    is_correct: int | None,
) -> None:
    db.execute(
        """
        INSERT INTO placement_candidate_responses
            (attempt_id, question_index, selected_answer, correct_answer, is_correct, submitted_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(attempt_id, question_index) DO UPDATE SET
            selected_answer = excluded.selected_answer,
            correct_answer = excluded.correct_answer,
            is_correct = excluded.is_correct,
            submitted_at = datetime('now')
        """,
        (attempt_id, q_index, selected, correct, is_correct),
    )
    save_draft(db, attempt_id, q_index, selected)
    _refresh_answered_count(db, attempt_id)


def save_supervisor_override(
    db: sqlite3.Connection,
    attempt_id: int,
    q_index: int,
    is_correct: int | None,
) -> None:
    """Set or clear supervisor score override (1=correct, 0=wrong, None=clear)."""
    row = _row(
        db,
        """
        SELECT attempt_id FROM placement_candidate_responses
        WHERE attempt_id = ? AND question_index = ?
        """,
        (attempt_id, q_index),
    )
    if row is None:
        return
    if is_correct is None:
        db.execute(
            """
            UPDATE placement_candidate_responses
            SET supervisor_is_correct = NULL
            WHERE attempt_id = ? AND question_index = ?
            """,
            (attempt_id, q_index),
        )
        return
    val = 1 if int(is_correct) else 0
    db.execute(
        """
        UPDATE placement_candidate_responses
        SET supervisor_is_correct = ?
        WHERE attempt_id = ? AND question_index = ?
        """,
        (val, attempt_id, q_index),
    )


def clear_response(db: sqlite3.Connection, attempt_id: int, q_index: int) -> None:
    db.execute(
        "DELETE FROM placement_candidate_responses WHERE attempt_id = ? AND question_index = ?",
        (attempt_id, q_index),
    )
    db.execute(
        "DELETE FROM placement_candidate_drafts WHERE attempt_id = ? AND question_index = ?",
        (attempt_id, q_index),
    )
    _refresh_answered_count(db, attempt_id)


def promote_drafts_to_responses(
    db: sqlite3.Connection,
    attempt_id: int,
    questions: list[dict],
    topic: str,
) -> None:
    """Copy draft-only answers into responses before final submit (e.g. autosaved essays)."""
    from answer_grader import grade_placement_response
    from placement_english_ui import english_writing_answer_is_incomplete

    rows = db.execute(
        """
        SELECT d.question_index, d.selected_answer
        FROM placement_candidate_drafts d
        WHERE d.attempt_id = ?
          AND TRIM(COALESCE(d.selected_answer, '')) != ''
        """,
        (attempt_id,),
    ).fetchall()
    for row in rows:
        qi = int(row["question_index"])
        if qi < 0 or qi >= len(questions):
            continue
        draft_ans = str(row["selected_answer"] or "").strip()
        if not draft_ans:
            continue
        q = questions[qi]
        q_kind = str(q.get("question_kind") or "mcq")
        resp_row = _row(
            db,
            """
            SELECT selected_answer FROM placement_candidate_responses
            WHERE attempt_id = ? AND question_index = ?
            """,
            (attempt_id, qi),
        )
        resp_ans = str(resp_row["selected_answer"] or "").strip() if resp_row else ""
        use_draft = False
        if not resp_ans:
            use_draft = True
        elif q_kind == "english_writing":
            resp_bad = english_writing_answer_is_incomplete(resp_ans)
            draft_bad = english_writing_answer_is_incomplete(draft_ans)
            if resp_bad and not draft_bad:
                use_draft = True
            elif resp_bad and draft_bad and len(draft_ans) > len(resp_ans):
                use_draft = True
            elif not resp_bad and not draft_bad and len(draft_ans) > len(resp_ans) + 40:
                use_draft = True
        if not use_draft:
            continue
        is_correct, correct_answer = grade_placement_response(q, draft_ans, topic)
        save_response(db, attempt_id, qi, draft_ans, correct_answer, is_correct)


def saved_answer(db: sqlite3.Connection, attempt_id: int, q_index: int) -> str:
    row = _row(
        db,
        """
        SELECT selected_answer FROM placement_candidate_responses
        WHERE attempt_id = ? AND question_index = ?
        """,
        (attempt_id, q_index),
    )
    resp_txt = str(row["selected_answer"] or "").strip() if row else ""
    draft = _row(
        db,
        """
        SELECT selected_answer FROM placement_candidate_drafts
        WHERE attempt_id = ? AND question_index = ?
        """,
        (attempt_id, q_index),
    )
    draft_txt = str(draft["selected_answer"] or "").strip() if draft else ""
    if resp_txt and draft_txt:
        try:
            from placement_english_ui import english_writing_answer_is_incomplete

            if english_writing_answer_is_incomplete(
                resp_txt
            ) and not english_writing_answer_is_incomplete(draft_txt):
                return draft_txt
            if english_writing_answer_is_incomplete(resp_txt) and english_writing_answer_is_incomplete(
                draft_txt
            ) and len(draft_txt) > len(resp_txt):
                return draft_txt
        except Exception:
            pass
    return resp_txt or draft_txt


def answered_indices(db: sqlite3.Connection, attempt_id: int) -> set[int]:
    rows = db.execute(
        """
        SELECT question_index FROM placement_candidate_responses
        WHERE attempt_id = ? AND TRIM(COALESCE(selected_answer, '')) != ''
        """,
        (attempt_id,),
    ).fetchall()
    return {int(r["question_index"]) for r in rows}


def finish_attempt(db: sqlite3.Connection, attempt_id: int, score_json: str | None, rec_json: str | None) -> bool:
    cur = db.execute(
        """
        UPDATE placement_candidate_attempts
        SET status = 'submitted',
            submitted_at = COALESCE(submitted_at, datetime('now')),
            last_activity_at = datetime('now'),
            score_json = COALESCE(?, score_json),
            recommendation_json = COALESCE(?, recommendation_json)
        WHERE id = ? AND status IN ('profile_completed', 'in_progress')
        """,
        (score_json, rec_json, attempt_id),
    )
    return (cur.rowcount or 0) > 0


def recover_with_code(db: sqlite3.Connection, raw_code: str) -> dict[str, Any] | None:
    purge_expired_open_sittings(db)
    compact = re.sub(r"[^0-9A-Z]", "", (raw_code or "").upper().replace("O", "0").replace("I", "1"))
    if len(compact) < 12:
        return None
    digest = hash_token(compact)
    row = _row(
        db,
        """
        SELECT c.id AS candidate_id, a.id AS attempt_id, a.public_id, a.status,
               c.recovery_revoked_at, a.slug, a.topic, a.answered_count
        FROM placement_candidates c
        JOIN placement_candidate_attempts a ON a.candidate_id = c.id
        WHERE c.recovery_code_hash = ?
          AND datetime(c.created_at) > datetime('now', ?)
        ORDER BY a.id DESC
        LIMIT 1
        """,
        (digest, SITTING_TTL_SQL),
    )
    if row is None or row["recovery_revoked_at"]:
        return None
    token = new_session_token()
    bind_browser_session(db, int(row["candidate_id"]), int(row["attempt_id"]), token)
    formatted = "-".join(compact[i : i + 4] for i in range(0, 16, 4)) if len(compact) >= 16 else compact
    session[SESSION_RECOVERY_ONCE] = formatted
    session.modified = True
    db.commit()
    return {
        "attempt_id": int(row["attempt_id"]),
        "attempt_public_id": row["public_id"],
        "status": row["status"],
        "slug": row["slug"],
        "topic": row["topic"],
        "answered_count": int(row["answered_count"] or 0),
    }


def should_resume_paper(db: sqlite3.Connection, attempt_id: int, mc_count: int) -> bool:
    """True if this sitting already moved past on-screen MCQ into the paper packet."""
    if mc_count <= 0:
        return False
    if int(upload_count(db, attempt_id, "paper")) > 0:
        return True
    row = _row(
        db,
        "SELECT answered_count FROM placement_candidate_attempts WHERE id = ?",
        (attempt_id,),
    )
    if row and int(row["answered_count"] or 0) >= mc_count:
        return True
    farthest = _row(
        db,
        """
        SELECT MAX(question_index) AS q FROM (
            SELECT question_index FROM placement_candidate_responses WHERE attempt_id = ?
            UNION ALL
            SELECT question_index FROM placement_candidate_drafts WHERE attempt_id = ?
        )
        """,
        (attempt_id, attempt_id),
    )
    if farthest is None or farthest["q"] is None:
        return False
    return int(farthest["q"]) >= mc_count - 1


def revoke_recovery(db: sqlite3.Connection, candidate_id: int) -> None:
    db.execute(
        "UPDATE placement_candidates SET recovery_revoked_at = datetime('now') WHERE id = ?",
        (candidate_id,),
    )
    db.execute(
        "UPDATE placement_candidate_sessions SET revoked_at = datetime('now') WHERE candidate_id = ? AND revoked_at IS NULL",
        (candidate_id,),
    )


def reopen_attempt(db: sqlite3.Connection, attempt_id: int) -> bool:
    row = _row(db, "SELECT id, status FROM placement_candidate_attempts WHERE id = ?", (attempt_id,))
    if row is None or row["status"] != "submitted":
        return False
    db.execute(
        """
        UPDATE placement_candidate_attempts
        SET status = 'in_progress', submitted_at = NULL, last_activity_at = datetime('now')
        WHERE id = ?
        """,
        (attempt_id,),
    )
    return True


def list_candidates(db: sqlite3.Connection) -> list[dict[str, Any]]:
    purge_expired_open_sittings(db)
    rows = db.execute(
        """
        SELECT c.id, c.public_id AS candidate_public_id, c.display_name, c.grade,
               c.math_course, c.school, c.counselor_source, c.selected_slug,
               c.created_at AS candidate_created,
               a.id AS attempt_id, a.public_id AS attempt_public_id, a.status,
               a.started_at, a.submitted_at, a.last_activity_at,
               a.answered_count, a.total_count, a.score_json, a.recommendation_json
        FROM placement_candidates c
        JOIN placement_candidate_attempts a ON a.id = (
            SELECT a2.id FROM placement_candidate_attempts a2
            WHERE a2.candidate_id = c.id
            ORDER BY a2.id DESC LIMIT 1
        )
        ORDER BY COALESCE(a.last_activity_at, c.created_at) DESC
        """
    ).fetchall()
    return [dict(r) for r in rows]


def status_label(status: str) -> str:
    return {
        "invited": "Invited",
        "profile_completed": "Profile completed",
        "in_progress": "In progress",
        "submitted": "Submitted",
        "expired": "Expired",
        "needs_review": "Needs review",
    }.get(status, status.replace("_", " ").title())


UPLOAD_MAX_BYTES = 8 * 1024 * 1024
UPLOAD_MAX_BYTES_PAPER = 20 * 1024 * 1024
UPLOAD_MAX_FILES = 8
PAPER_UPLOAD_SECTIONS = ("graphing", "free_response", "paper")


def _sniff_upload_ext(data: bytes) -> tuple[str, str] | None:
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg", "image/jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png", "image/png"
    if data.startswith(b"%PDF"):
        return ".pdf", "application/pdf"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return ".gif", "image/gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp", "image/webp"
    return None


def upload_root() -> str:
    try:
        import app as app_mod

        db_path = str(getattr(app_mod, "DB_PATH", "") or "")
    except Exception:
        db_path = ""
    if db_path:
        return os.path.join(os.path.dirname(os.path.abspath(db_path)), "placement_uploads")
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), "placement_uploads")


def list_uploads(
    db: sqlite3.Connection,
    attempt_id: int,
    section: str | None = None,
    *,
    owner_kind: str = "candidate",
) -> list[dict[str, Any]]:
    if section:
        rows = db.execute(
            """
            SELECT * FROM placement_candidate_uploads
            WHERE owner_kind = ? AND attempt_id = ? AND section = ?
            ORDER BY id
            """,
            (owner_kind, attempt_id, section),
        ).fetchall()
    else:
        rows = db.execute(
            """
            SELECT * FROM placement_candidate_uploads
            WHERE owner_kind = ? AND attempt_id = ?
            ORDER BY section, id
            """,
            (owner_kind, attempt_id),
        ).fetchall()
    return [dict(r) for r in rows]


def upload_count(
    db: sqlite3.Connection,
    attempt_id: int,
    section: str,
    *,
    owner_kind: str = "candidate",
) -> int:
    row = db.execute(
        "SELECT COUNT(*) AS n FROM placement_candidate_uploads WHERE owner_kind = ? AND attempt_id = ? AND section = ?",
        (owner_kind, attempt_id, section),
    ).fetchone()
    return int(row["n"] if row else 0)


def save_upload(
    db: sqlite3.Connection,
    attempt_id: int,
    section: str,
    original_name: str,
    data: bytes,
    *,
    owner_kind: str = "candidate",
) -> dict[str, Any]:
    if section not in PAPER_UPLOAD_SECTIONS:
        raise ValueError("invalid section")
    if owner_kind not in ("candidate", "practice"):
        raise ValueError("invalid owner")
    sniffed = _sniff_upload_ext(data)
    if not sniffed:
        raise ValueError("Please upload a photo (JPG, PNG, WEBP, GIF) or a PDF.")
    ext, mime = sniffed
    if len(data) > (UPLOAD_MAX_BYTES_PAPER if section == "paper" else UPLOAD_MAX_BYTES):
        raise ValueError(
            "Each file must be 20 MB or smaller." if section == "paper" else "Each file must be 8 MB or smaller."
        )
    stored = f"{secrets.token_hex(12)}{ext}"
    folder = os.path.join(upload_root(), owner_kind, str(int(attempt_id)), section)
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, stored)
    with open(path, "wb") as handle:
        handle.write(data)
    db.execute(
        """
        INSERT INTO placement_candidate_uploads
            (attempt_id, owner_kind, section, original_name, stored_name, mime_type, byte_size)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (int(attempt_id), owner_kind, section, (original_name or "page")[:180], stored, mime, len(data)),
    )
    row = db.execute("SELECT * FROM placement_candidate_uploads WHERE id = last_insert_rowid()").fetchone()
    return dict(row)


def upload_abs_path(row: dict[str, Any]) -> str:
    kind = str(row.get("owner_kind") or "candidate")
    return os.path.join(
        upload_root(),
        kind,
        str(int(row["attempt_id"])),
        str(row["section"]),
        str(row["stored_name"]),
    )


def list_paper_grades(
    db: sqlite3.Connection,
    attempt_id: int,
    *,
    owner_kind: str = "candidate",
) -> dict[int, int]:
    rows = db.execute(
        """
        SELECT question_index, points FROM placement_paper_grades
        WHERE owner_kind = ? AND attempt_id = ?
        """,
        (owner_kind, int(attempt_id)),
    ).fetchall()
    return {int(r["question_index"]): int(r["points"]) for r in rows}


def save_paper_grades(
    db: sqlite3.Connection,
    attempt_id: int,
    grades: list[tuple[int, int, int]],
    *,
    owner_kind: str = "candidate",
) -> None:
    """grades: (question_index, points, max_points). Replaces rows for those indices."""
    for index, points, max_points in grades:
        db.execute(
            """
            INSERT INTO placement_paper_grades
                (attempt_id, owner_kind, question_index, points, max_points, graded_at)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(attempt_id, owner_kind, question_index) DO UPDATE SET
                points = excluded.points,
                max_points = excluded.max_points,
                graded_at = datetime('now')
            """,
            (int(attempt_id), owner_kind, int(index), int(points), int(max_points)),
        )
