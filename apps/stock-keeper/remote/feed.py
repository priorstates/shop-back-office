"""Read another app's Studio streams on this machine, from where we left off.

A stream is <app>/streams/<name>/<YYYYMMDD>.jsonl, one JSON row per line. The offset in each file is kept in the
database (table cursors), in the same transaction as what the rows did, so a restart neither skips nor repeats.
"""
import json
import os


def files(sim_dir, name):
    d = os.path.join(sim_dir, 'streams', name)
    try:
        return [os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith('.jsonl')]
    except OSError:
        return []


def exists(sim_dir, name):
    return os.path.isdir(os.path.join(sim_dir, 'streams', name))


def new_rows(db, sim_dir, name, limit=5000):
    """Rows not read yet, oldest file first: [(row, path, end_offset)]. Only whole lines are taken."""
    out = []
    for path in files(sim_dir, name):
        got = db.execute('SELECT offset FROM cursors WHERE path=?', (path,)).fetchone()
        off = got[0] if got else 0
        try:
            size = os.path.getsize(path)
            if size < off:                 # the file was replaced: read it again from the start
                off = 0
            if size == off:
                continue
            with open(path, 'rb') as f:
                f.seek(off)
                chunk = f.read(size - off)
        except OSError:
            continue
        pos = off
        for raw in chunk.split(b'\n')[:-1]:   # the last piece has no newline yet: left for next time
            pos += len(raw) + 1
            try:
                row = json.loads(raw)
            except ValueError:
                row = None
            out.append((row if isinstance(row, dict) else None, path, pos))
            if len(out) >= limit:
                return out
    return out


def advance(db, path, offset):
    db.execute('INSERT INTO cursors(path, offset) VALUES(?, ?) '
               'ON CONFLICT(path) DO UPDATE SET offset=excluded.offset', (path, offset))


def prune(db):
    """Forget cursors of files the Simulator has removed (streams keep 7 days)."""
    for (path,) in db.execute('SELECT path FROM cursors').fetchall():
        if not os.path.exists(path):
            db.execute('DELETE FROM cursors WHERE path=?', (path,))
