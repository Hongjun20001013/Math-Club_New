"""Materialize the pinned release on the ephemeral filesystem, never on the school disk.

The public repository contains the previous site and a sealed, versioned delta.
Each release binds the file manifest to the existing service's public certificate.
There is no upload handler, filesystem path parameter, or fetch at runtime.
"""
from hashlib import sha256
import json
from pathlib import Path, PurePosixPath
import zlib
import tempfile
import zipfile
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import np_release_storage as storage

ROOT=Path(__file__).resolve().parent
PACKAGE=ROOT/'np_courses.zip'
METADATA=ROOT/'np_edition.json'

def wrap_padding():
    return padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None)

def target(root,name):
    path=PurePosixPath(name)
    if (not name or str(path)!=name or path.is_absolute() or '\\' in name or
        any(s.startswith('.') or s=='..' for s in path.parts) or
        path.suffix.lower() in ('.db','.sqlite','.sqlite3','.pem','.key','.pyc','.env') or
        name in ('data/render_users_seed.json','np_courses.zip','np_release_storage.py','np_edition.py')):
        raise RuntimeError('Unexpected member in release manifest')
    return root/path

def mount():
    meta=json.loads(METADATA.read_text(encoding='utf-8'))
    with PACKAGE.open('rb') as fh:
        digest=sha256()
        for b in iter(lambda:fh.read(524288),b''):digest.update(b)
        if digest.hexdigest()!=meta['sha256']:raise RuntimeError('Release package is incomplete')
    secret=storage.private_key().decrypt(bytes.fromhex(meta['wrapped']),wrap_padding())
    cipher=AESGCM(secret)
    tmp=tempfile.TemporaryDirectory(prefix='np-campus-')
    site=Path(tmp.name)
    with zipfile.ZipFile(PACKAGE) as archive:
        def read(key):
            payload=archive.read(key)
            return zlib.decompress(cipher.decrypt(payload[:12],payload[12:],(meta['edition']+'/'+key).encode()))
        manifest=json.loads(read('manifest'))
        if len(manifest)!=meta['count']:raise RuntimeError('Incomplete file list')
        for name,(fingerprint,revision) in manifest.items():
            dest=target(site,name)
            dest.parent.mkdir(parents=True,exist_ok=True)
            if revision:
                data=read(revision)
            else:
                old=target(ROOT,name)
                if old.is_symlink() or not old.resolve().is_relative_to(ROOT):
                    raise RuntimeError('Invalid base installation')
                data=old.read_bytes()
            if sha256(data).hexdigest()!=fingerprint:raise RuntimeError('File mismatch in pinned edition')
            with dest.open('xb') as out:out.write(data)
    return tmp,site,meta['edition']
