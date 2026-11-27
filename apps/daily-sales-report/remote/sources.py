"""Reading the other services' streams on this server. Read only: nothing here writes.

A stream is <app folder>/streams/<name>/<YYYYMMDD>.jsonl (UTC days), one JSON row per line with t (unix seconds).
"""
import datetime as dt
import json
import os

import conf


def _folder(app, name):
    return os.path.join(conf.SHOP_ROOT, app, 'streams', name)


def exists(app, name):
    return os.path.isdir(_folder(app, name))


def _utc_days(t0, t1):
    d = dt.datetime.fromtimestamp(t0, dt.timezone.utc).date()
    end = dt.datetime.fromtimestamp(t1, dt.timezone.utc).date()
    while d <= end:
        yield d.strftime('%Y%m%d')
        d += dt.timedelta(days=1)


def _t(row):
    try:
        t = float(row.get('t') or 0)
    except (TypeError, ValueError):
        return 0.0
    return t / 1000.0 if t > 1e12 else t


def _lines(path):
    try:
        with open(path, encoding='utf-8') as f:
            for line in f:
                try:
                    row = json.loads(line)
                except ValueError:
                    continue        # a line being written
                if isinstance(row, dict):
                    row['t'] = _t(row)
                    yield row
    except OSError:
        return


def rows(app, name, t0, t1):
    """Rows with t0 <= t < t1, oldest first."""
    folder, out = _folder(app, name), []
    for day in _utc_days(t0, t1):
        out.extend(r for r in _lines(os.path.join(folder, day + '.jsonl')) if t0 <= r['t'] < t1)
    out.sort(key=lambda r: r['t'])
    return out


def all_rows(app, name, until):
    """Every kept row up to `until` (for supplier prices: their whole history)."""
    folder, out = _folder(app, name), []
    try:
        files = sorted(f for f in os.listdir(folder) if f.endswith('.jsonl'))
    except OSError:
        return []
    for f in files:
        out.extend(r for r in _lines(os.path.join(folder, f)) if r['t'] <= until)
    out.sort(key=lambda r: r['t'])
    return out


def latest_stock(until, days=3):
    """The newest stock row per sku, written in the last few days before `until`."""
    latest = {}
    for r in rows(conf.STOCK_KEEPER, 'stock', until - days * 86400, until + 1):
        if r.get('sku'):
            latest[r['sku']] = r
    return latest
