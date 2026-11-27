"""A sample stretch of shop history, for when the Simulator has recorded nothing yet.

Orders, returns and supplier prices come from shop_model. The stock is replayed here with the
owner's rule (reorder when on hand <= 7 days of sales, order up to 14 days, delivered after the
cheapest supplier's lead time, sometimes a day or two late), as Stock Keeper would keep it.
"""
import random
from datetime import datetime, time, timedelta
from localtz import zone as ZoneInfo  # ZoneInfo, or US rules where Python has no tz data (Windows)

from _components.shop_model import CATALOG, sample_day, sample_prices, lines
from _components.shop_margin import cheapest, reorder_level, suggested_qty

TZ = ZoneInfo('America/New_York')


def history(days=56, seed=11, end=None):
    end = end or datetime.now(TZ).date()
    first = end - timedelta(days=days)
    orders, returns, prices = [], [], []
    starts = []
    lead = {}
    for d in range(days):
        day = first + timedelta(days=d)
        t0 = datetime.combine(day, time(0), TZ).timestamp()
        starts.append((day, t0))
        o, r = sample_day(t0, seed * 1000 + d)
        orders += o
        returns += r
        if d % 14 == 0:                 # prices refreshed; each supplier keeps its lead time
            for row in sample_prices(t0 + 1, seed * 7 + d):
                row['lead_days'] = lead.setdefault((row['supplier'], row['sku']), row['lead_days'])
                prices.append(row)
    stock = _replay(orders, prices, starts, random.Random(seed))
    return {'orders': orders, 'returns': returns, 'supplier_prices': prices, 'stock': stock}


def _replay(orders, prices, starts, rng):
    skus = [p['sku'] for p in CATALOG]
    per_day = {}
    for o in orders:
        d = datetime.fromtimestamp(o['t'], TZ).date()
        for ln in lines(o):
            per_day.setdefault(d, {}).setdefault(ln['sku'], 0)
            per_day[d][ln['sku']] += ln['qty']
    # opening stock: two weeks at the catalog's average pace
    pace = {s: sum(v.get(s, 0) for v in per_day.values()) / max(1, len(starts)) for s in skus}
    on_hand = {s: int(pace[s] * 14) + 2 for s in skus}
    # the shop was already running: a week of sales at the average pace before the first day
    sold = {s: [round(pace[s])] * 7 for s in skus}
    pending = {}
    rows = []
    for day, t0 in starts:
        units = per_day.get(day, {})
        for s in skus:
            if s in pending and pending[s][0] <= day:
                on_hand[s] += pending.pop(s)[1]
            on_hand[s] = max(0, on_hand[s] - int(units.get(s, 0)))
            sold[s].append(int(units.get(s, 0)))
            s7 = sum(sold[s][-7:])
            level = reorder_level(s7)
            below = on_hand[s] <= level
            if below and s not in pending:
                c = cheapest(prices, s, until=t0 + 86400)
                lead = int((c or {}).get('lead_days') or 7) + rng.choice([0, 0, 0, 1, 2])
                qty = suggested_qty(on_hand[s], s7, 14)
                if qty:
                    pending[s] = (day + timedelta(days=lead), qty)
            rows.append({'t': t0 + 86340, 'sku': s, 'on_hand': on_hand[s], 'reorder_level': level,
                         'sold_7d': s7, 'below': below})
    return rows
