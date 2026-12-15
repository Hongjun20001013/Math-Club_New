"""Regression tests for guest recovery after a time-out. Isolated DB only."""
import hashlib
import os
import secrets
import sqlite3
import tempfile
import unittest
from unittest.mock import patch

import placement_public as public
import placement_clock as clock


class TestPlacementClock(unittest.TestCase):
    def setUp(self):
        import app as site
        self.site = site
        temp = tempfile.TemporaryDirectory(prefix="clock-test-")
        self.addCleanup(temp.cleanup)
        path = os.path.join(temp.name, "test.db")
        for change in (patch.object(site, "DB_PATH", path),
                       patch.object(site, "_DB_SCHEMA_READY", False),
                       patch.dict(site.app.config, TESTING=True, PLACEMENT_PUBLIC_ACCESS=True),
                       patch.dict(os.environ, PLACEMENT_PUBLIC_ACCESS="1", PLACEMENT_RESUME_GRANT=""),
                       patch.object(site, "_sync_render_users_seed_snapshot"),
                       patch.object(site, "_maybe_auto_backup_database")):
            change.start()
            self.addCleanup(change.stop)
        public.reset_rate_limits_for_tests()
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.addCleanup(self.db.close)
        self.db.executescript("""
            CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE,
              password TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'student',is_active INTEGER NOT NULL DEFAULT 1);
            INSERT INTO users(id,username,password,role) VALUES(1,'QA','','admin');
        """)
        with site.app.test_request_context("/"):
            site.init_db()
            record = public.create_candidate_attempt(self.db, slug="middle-level", display_name="QA",
                grade="7th", math_course="Algebra", school="Demo", counselor_source="Demo",
                nonce=secrets.token_urlsafe(12))
            pid = record["attempt_public_id"]
            self.aid = self.db.execute("SELECT id FROM placement_candidate_attempts WHERE public_id=?", (pid,)).fetchone()[0]
            self.url, self.code = "/placement/run/"+pid, record["recovery_code"]
            self.tag = "middle_level:60:"+hashlib.sha256(pid.encode()).hexdigest()
            public.mark_in_progress(self.db, self.aid)
            for i in range(62):
                public.save_response(self.db, self.aid, i, "A", "B", 0)
            self.db.execute("""UPDATE placement_candidate_attempts SET created_at=datetime('now','-4 hours'),
                     started_at=datetime('now','-180 minutes') WHERE id=?""", (self.aid,))
            self.db.commit()
        self.client = site.app.test_client()

    def post(self, path, **data):
        with self.client.session_transaction() as sess:
            data["csrf_token"] = sess.setdefault("csrf_token", "test-csrf")
        return self.client.post(path, data=data)

    def recover(self):
        return self.post("/placement/recover", recovery_code=self.code)

    def issue(self):
        self.assertEqual(clock.provision(self.db, self.tag), "issued 60 minutes, pending")
        self.db.commit()

    def test_expiry_has_no_return_loop_and_no_late_edits(self):
        self.assertEqual(self.recover().location, self.url+"/finish")
        page = self.client.get(self.url+"/item/0", follow_redirects=True)
        self.assertEqual(len(page.history), 1)
        self.assertIn(b'data-clock-state="expired"', page.data)
        self.assertNotIn(b'Back to questions', page.data)
        self.assertEqual(self.post(self.url+"/autosave", qnum=0, answer="D").status_code, 409)
        self.assertEqual(self.post(self.url+"/item/0", answer="D").location, self.url+"/finish")
        self.assertEqual(public.saved_answer(self.db, self.aid, 0), "A")

    def test_explicit_continue_only_once_and_preserve_answers(self):
        before = clock.read(self.db, self.aid)
        self.issue()
        self.assertEqual(self.recover().location, self.url+"/finish")
        for _ in range(2):
            view = self.client.get(self.url+"/finish")
            self.assertIn(b"data-pl-continue-time", view.data)
            self.assertNotIn(b"data-pl-final-submit", view.data)
        self.assertEqual(self.post(self.url+"/finish", confirm="1").location, self.url+"/finish")
        self.post(self.url+"/continue")
        self.client.post(self.url+"/continue", data={"activate":"1"})
        self.assertIsNone(clock.read(self.db, self.aid)["activated"])
        resume = self.post(self.url+"/continue", activate="1")
        self.assertEqual(resume.status_code, 303)
        self.assertEqual(resume.location, self.url+"/item/62")
        self.assertEqual(self.client.get(resume.location).status_code, 200)
        start = clock.read(self.db, self.aid)["activated"]
        self.assertTrue(start)
        with patch("placement_clock.time") as timer:
            timer.time.return_value = start + 35
            self.post(self.url+"/continue", activate="1")
            self.assertFalse(clock.activate(self.db, self.aid))
            self.assertIn("unchanged", clock.provision(self.db, self.tag))
            self.db.commit()
        for elapsed, left in ((0,3600), (3599,1), (3600,0), (3620,0)):
            state = clock.read(self.db, self.aid, now=start+elapsed)
            self.assertEqual(state["left"], left)
            self.assertEqual(state["started"], before["started"])
            self.assertEqual(state["cutoff"], before["cutoff"])
        self.assertEqual(self.post(self.url+"/finish", confirm="1").location, self.url+"/finish")
        self.assertEqual(public.answered_indices(self.db, self.aid), set(range(62)))
        self.assertEqual(self.post(self.url+"/finish", confirm="1", clock_version=str(start)).location, self.url+"/done")

    def test_skip_and_draft(self):
        self.db.execute("UPDATE placement_candidate_attempts SET started_at=datetime('now','-90 minutes')")
        public.clear_response(self.db, self.aid, 1)
        self.db.commit()
        self.assertEqual(self.recover().location, self.url+"/item/1")
        public.save_draft(self.db, self.aid, 1, "C")
        self.db.commit()
        self.assertEqual(self.recover().location, self.url+"/item/62")
        self.assertFalse(clock.grant(self.db, self.aid, 60, "test"))

    def test_only_eligible_sitting(self):
        for tag in ("middle_level:60:"+"0"*64, self.tag.replace(":60:", ":61:"),
                    self.tag.replace("middle_level","enhanced_math_1")):
            self.assertNotIn("issued", clock.provision(self.db, tag))
        self.db.execute("UPDATE placement_candidates SET recovery_revoked_at=datetime('now')")
        self.assertFalse(clock.grant(self.db, self.aid, 60, "test"))
        self.db.execute("UPDATE placement_candidates SET recovery_revoked_at=NULL")
        self.db.execute("UPDATE placement_candidate_attempts SET status='submitted',submitted_at=datetime('now')")
        self.assertFalse(clock.grant(self.db, self.aid, 60, "test"))
        self.assertEqual(self.db.execute("SELECT count(*) FROM placement_time_credit").fetchone()[0], 0)

    def test_no_guest_approval_or_unauthorized_activation(self):
        self.post(f"/admin/placement-candidates/{self.aid}/time-credit", minutes=60, confirm=1)
        self.assertEqual(clock.read(self.db, self.aid)["seconds"], 0)
        self.issue()
        self.post(self.url+"/continue", activate="1")
        self.assertTrue(clock.read(self.db, self.aid)["pending"])
