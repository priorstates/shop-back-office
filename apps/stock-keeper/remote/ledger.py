"""The stock ledger in sqlite, and the reorder rule.

Every movement is one ledger row (sku, change, reason, ref). reason: opening, order, return, delivery.
(reason, ref, sku) is unique, so reading a row twice never books it twice. items.on_hand moves in the same
transaction as the row that changes it.
"""
import math
import os
import sqlite3
import time

from _components.shop_margin import cheapest, reorder_level, suggested_qty
from _components.shop_model import BY_SKU, CATALOG, lines, returned_qty, ts

SCHEMA = """
CREATE TABLE IF NOT EXISTS items(sku TEXT PRIMARY KEY, name TEXT, category TEXT, active INTEGER DEFAULT 1,
    opening REAL DEFAULT 0, on_hand REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ledger(id INTEGER PRIMARY KEY, t REAL, sku TEXT, change REAL, reason TEXT, ref TEXT,
    UNIQUE(reason, ref, sku));
CREATE INDEX IF NOT EXISTS ledger_sale ON ledger(reason, t);
CREATE TABLE IF NOT EXISTS cursors(path TEXT PRIMARY KEY, offset INTEGER);
CREATE TABLE IF NOT EXISTS prices(supplier TEXT, sku TEXT, unit_cost REAL, lead_days REAL, t REAL,
    PRIMARY KEY(supplier, sku));
CREATE TABLE IF NOT EXISTS alerts(sku TEXT PRIMARY KEY, t REAL, on_hand REAL, level INTEGER, qty INTEGER,
    lead_days REAL, supplier TEXT, open INTEGER);
"""
DAY = 86400.0


def open_db(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    db = sqlite3.connect(path, isolation_level=None, timeout=10)
    db.executescript(SCHEMA)
    return db


def _n(x):
    v = float(x)
    return int(v) if v == int(v) else v


class Ledger:
    def __init__(self, db):
        self.db = db
        self.new = []                         # ledger rows booked since the caller last took them

    # ---- items and movements
    def ensure_item(self, sku, t, s, row=None):
        """Book the opening stock the first time an item is seen: the catalog row's opening_stock (or stock /
        on_hand) when it has one, else the opening_stock setting."""
        got = self.db.execute('SELECT opening FROM items WHERE sku=?', (sku,)).fetchone()
        row = row or {}
        given = next((row[k] for k in ('opening_stock', 'stock', 'on_hand') if row.get(k) is not None), None)
        known = BY_SKU.get(sku, {})
        name, cat = row.get('name') or known.get('name') or sku, row.get('category') or known.get('category') or ''
        if got is None:
            opening = float(given if given is not None else s['opening_stock'])
            self.db.execute('INSERT INTO items(sku, name, category, active, opening, on_hand) VALUES(?,?,?,?,?,0)',
                            (sku, name, cat, 0 if row.get('active') is False else 1, opening))
            self.book(t, sku, opening, 'opening', 'opening')
            return
        self.db.execute('UPDATE items SET name=?, category=?, active=? WHERE sku=?',
                        (name, cat, 0 if row.get('active') is False else 1, sku))
        # The Simulator's catalog gives a different opening before anything moved: take the catalog's.
        if given is not None and float(given) != got[0]:
            moved = self.db.execute("SELECT COUNT(*) FROM ledger WHERE sku=? AND reason!='opening'", (sku,)).fetchone()[0]
            if not moved:
                diff = float(given) - got[0]
                self.db.execute("UPDATE ledger SET change=? WHERE sku=? AND reason='opening'", (float(given), sku))
                self.db.execute('UPDATE items SET opening=?, on_hand=on_hand+? WHERE sku=?', (float(given), diff, sku))

    def book(self, t, sku, change, reason, ref):
        cur = self.db.execute('INSERT OR IGNORE INTO ledger(t, sku, change, reason, ref) VALUES(?,?,?,?,?)',
                              (t, sku, change, reason, str(ref)))
        if cur.rowcount:
            self.db.execute('UPDATE items SET on_hand=on_hand+? WHERE sku=?', (change, sku))
            self.new.append({'t': t, 'sku': sku, 'change': _n(change), 'reason': reason, 'ref': str(ref)})
            return True
        return False

    def seed(self, s, t):
        for p in CATALOG:
            self.ensure_item(p['sku'], t, s, p)

    # ---- one stream row each
    def on_catalog(self, row, s):
        if row.get('sku'):
            self.ensure_item(row['sku'], ts(row) or time.time(), s, row)

    def on_price(self, row):
        try:
            self.db.execute('INSERT INTO prices(supplier, sku, unit_cost, lead_days, t) VALUES(?,?,?,?,?) '
                            'ON CONFLICT(supplier, sku) DO UPDATE SET unit_cost=excluded.unit_cost, '
                            'lead_days=excluded.lead_days, t=excluded.t WHERE excluded.t >= prices.t',
                            (row['supplier'], row['sku'], float(row['unit_cost']),
                             float(row.get('lead_days') or 0) or None, ts(row)))
        except (KeyError, TypeError, ValueError):
            pass

    def _qty_by_sku(self, items):
        out = {}
        for it in items:
            out[it['sku']] = out.get(it['sku'], 0) + it['qty']
        return out

    def on_order(self, row, s):
        if not row.get('order_id'):
            return
        t = ts(row)
        for sku, q in self._qty_by_sku(lines(row)).items():
            self.ensure_item(sku, t, s)
            self.book(t, sku, -q, 'order', row['order_id'])

    def on_return(self, row, s):
        if not row.get('order_id'):
            return
        t = ts(row)
        for sku, q in returned_qty(row).items():
            self.ensure_item(sku, t, s)
            self.book(t, sku, q, 'return', '%s@%d' % (row['order_id'], int(t)))

    def on_delivery(self, row, s):
        ref = row.get('po_id')
        if not ref:
            return
        t = ts(row)
        for sku, q in returned_qty(row).items():          # the same {sku: qty} sum over items
            self.ensure_item(sku, t, s)
            if self.book(t, sku, q, 'delivery', ref):
                self.db.execute('UPDATE alerts SET open=0 WHERE sku=?', (sku,))

    # ---- the stock picture and the reorder rule
    def supplier(self, sku, s):
        """(lead_days, supplier) of the cheapest supplier of an item; the lead_days setting when none is known."""
        rows = [{'supplier': a, 'sku': b, 'unit_cost': c, 'lead_days': d, 't': e} for a, b, c, d, e in
                self.db.execute('SELECT supplier, sku, unit_cost, lead_days, t FROM prices WHERE sku=?', (sku,))]
        best = cheapest(rows, sku) or {}
        return float(best.get('lead_days') or s['lead_days']), best.get('supplier') or ''

    def stock(self, s, now):
        """Each item: reorder level = sales over (lead time + reorder_days); below = on hand + on order under it."""
        sold = dict(self.db.execute("SELECT sku, -SUM(change) FROM ledger WHERE reason='order' AND t>=? GROUP BY sku",
                                    (now - 7 * DAY,)).fetchall())
        ordered = dict(self.db.execute('SELECT sku, qty FROM alerts WHERE open=1').fetchall())
        out = []
        for sku, name, cat, active, on_hand in self.db.execute(
                'SELECT sku, name, category, active, on_hand FROM items ORDER BY sku').fetchall():
            s7 = sold.get(sku) or 0
            lead, sup = self.supplier(sku, s)
            on_order = ordered.get(sku) or 0
            level = max(int(s['min_level']), reorder_level(s7, lead + s['reorder_days']))
            out.append({'sku': sku, 'name': name, 'category': cat, 'active': bool(active), 'on_hand': _n(on_hand),
                        'on_order': _n(on_order), 'reorder_level': level, 'sold_7d': _n(s7), 'lead_days': _n(lead),
                        'supplier': sup, 'below': bool(active) and on_hand + on_order < level})
        return out

    def plan(self, item, s):
        """The suggested order for one item: enough that, once the cheapest supplier delivers after its lead
        time, the shelf holds reorder_days + cover_days of sales (and at least min_level)."""
        lead, sup = self.supplier(item['sku'], s)
        position = item['on_hand'] + item.get('on_order', 0)
        qty = suggested_qty(position, item['sold_7d'], lead + s['reorder_days'] + s['cover_days'])
        qty = max(qty, int(math.ceil(s['min_level'] - position - 1e-9)))
        return {'qty': max(0, qty), 'lead_days': _n(lead), 'supplier': sup}

    def alerts(self, items, s, now):
        """New reorder alerts. One stays open (its quantity counts as on order) until a delivery brings that
        item, or the lead time plus 3 days have passed with nothing delivered (then it is raised again)."""
        raised = []
        for it in items:
            got = self.db.execute('SELECT t, lead_days, open FROM alerts WHERE sku=?', (it['sku'],)).fetchone()
            is_open = bool(got and got[2])
            if is_open and now - got[0] > ((got[1] or s['lead_days']) + 3) * DAY:
                self.db.execute('UPDATE alerts SET open=0 WHERE sku=?', (it['sku'],))
                is_open = False
            if not it['below'] or is_open:
                continue
            p = self.plan(it, s)
            if p['qty'] <= 0:
                continue
            self.db.execute('INSERT OR REPLACE INTO alerts(sku, t, on_hand, level, qty, lead_days, supplier, open) '
                            'VALUES(?,?,?,?,?,?,?,1)', (it['sku'], now, it['on_hand'], it['reorder_level'], p['qty'],
                                                       p['lead_days'], p['supplier']))
            raised.append({'sku': it['sku'], 'name': it['name'], 'on_hand': it['on_hand'],
                           'reorder_level': it['reorder_level'], 'suggested_qty': p['qty'], 'sold_7d': it['sold_7d'],
                           'lead_days': p['lead_days'], 'supplier': p['supplier']})
        return raised

    def open_alerts(self):
        return self.db.execute('SELECT COUNT(*) FROM alerts WHERE open=1').fetchone()[0]
