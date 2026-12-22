"""Prepare the existing single-worker site for private curriculum releases.

Keep the decryption key and pre-migration database only on the mounted disk.
The readiness document exposes a public certificate, never an admin operation.
"""
import os
from pathlib import Path
import shutil
import sqlite3
import tempfile
from cryptography.hazmat.primitives import serialization as wire
from cryptography.hazmat.primitives.asymmetric import rsa

DISK = Path('/var/data')
KEY_NAME = 'curriculum-v1.pem'

def directory():
    root = DISK / 'np-releases'
    root.mkdir(exist_ok=True, mode=0o700)
    if root.is_symlink() or root.resolve().parent != DISK.resolve():
        raise RuntimeError('Release storage unavailable')
    root.chmod(0o700)
    return root

def private_key(*, provision=False):
    root = directory()
    path = root / KEY_NAME
    if provision and not path.exists():
        key = rsa.generate_private_key(public_exponent=65537,key_size=3072)
        data = key.private_bytes(wire.Encoding.PEM,wire.PrivateFormat.PKCS8,wire.NoEncryption())
        # A second worker must use the existing key. Never replace a recovery key.
        with tempfile.NamedTemporaryFile(dir=root,delete=False) as out:
            out.write(data)
            out.flush()
            os.fsync(out.fileno())
        try:
            try:os.link(out.name,path)
            except FileExistsError:pass
        finally:
            os.unlink(out.name)
    if path.is_symlink() or not path.is_file() or (path.stat().st_mode & 0o077):
        raise RuntimeError('Release key unavailable')
    return wire.load_pem_private_key(path.read_bytes(),password=None)

def public_pem():
    return private_key(provision=True).public_key().public_bytes(
        wire.Encoding.PEM,wire.PublicFormat.SubjectPublicKeyInfo).decode('ascii')

def checkpoint(path,edition):
    """Run before the first request can create a table. Include committed WAL rows."""
    db = Path(path).resolve(strict=True)
    if not db.is_relative_to(DISK.resolve()) or db.is_symlink() or not db.is_file():
        raise RuntimeError('Existing volume required')
    root = directory()
    final = root / ('before-' + edition + '.sqlite3')
    if final.exists():
        if final.is_symlink() or final.stat().st_size < 1024:
            raise RuntimeError('Unexpected checkpoint file')
        return
    if shutil.disk_usage(root).free < 2 * db.stat().st_size + 8 * 1024**2:
        raise RuntimeError('Insufficient space for a safe upgrade')
    fd, temp = tempfile.mkstemp(dir=root)
    os.close(fd)
    from contextlib import closing
    try:
        with closing(sqlite3.connect(db.as_uri()+'?mode=ro',uri=True,timeout=12)) as src:
            if not src.execute('SELECT 1 FROM users LIMIT 1').fetchone():
                raise RuntimeError('An existing school is required')
            with closing(sqlite3.connect(temp)) as dest:
                src.backup(dest,pages=512,sleep=0.05)
                if dest.execute('PRAGMA quick_check').fetchone()[0]!='ok':
                    raise RuntimeError('Checkpoint invalid')
                dest.execute('PRAGMA journal_mode=DELETE').fetchone()
                dest.commit()
        os.replace(temp, final)
    finally:
        if os.path.exists(temp):os.unlink(temp)
