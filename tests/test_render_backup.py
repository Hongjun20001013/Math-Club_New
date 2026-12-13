"""Cold-start regression using a disposable SQLite file and the real backup API."""
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch


def check_startup():
    # Run in a separate interpreter. Never reuse another test's app or disk.
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        dbfile = root / "fixture.db"
        with closing(sqlite3.connect(dbfile)) as seed:
            seed.executescript("""
                CREATE TABLE users(id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL UNIQUE, password TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'student', is_active INTEGER NOT NULL DEFAULT 1);
                INSERT INTO users(id,username,password,role) VALUES(1,'fixture','','admin');
            """)
        sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
        os.environ.update(DB_PATH=str(dbfile), RENDER="0", SECRET_KEY=secrets.token_hex(32))
        with patch("dotenv.load_dotenv", return_value=False):
            import app as site
        if Path(site.DB_PATH) != dbfile:
            raise RuntimeError("Unexpected fixture location")
        site.RENDER_BACKUP_DIR = str(root / "backups")
        site.RENDER_SEED_SNAPSHOT_PATH = str(root / "snapshot.json")
        site._is_render_runtime = lambda: True
        site._path_on_render_disk = lambda path: Path(path) == dbfile
        site._seed_users_sources = lambda: []
        site.app.config.update(TESTING=True)
        response = site.app.test_client().head("/")
        assert response.status_code in (200, 302)
        assert site._DB_SCHEMA_READY
        snapshots = list((root / "backups").glob("sat-*.db"))
        assert len(snapshots) == 1
        with closing(sqlite3.connect(snapshots[0])) as snap:
            assert snap.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
            assert snap.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 1
            assert snap.execute("SELECT COUNT(*) FROM sat11_evidence_v1").fetchone()[0] == 0
        with site.app.app_context():
            connection = site.get_db()
            assert site._backup_database_now() is None
            assert site.get_db() is connection
            assert connection.execute("SELECT 1").fetchone()[0] == 1


class BackupTest(unittest.TestCase):
    def test_first_request_when_periodic_snapshot_is_due(self):
        subprocess.run([sys.executable, "-B", __file__, "--cold-start"], check=True,
                       timeout=30, env={"PYTHON_DOTENV_DISABLED": "1"})


if __name__ == "__main__":
    if sys.argv[1:] == ["--cold-start"]:
        check_startup()
    else:
        unittest.main()
