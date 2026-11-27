"""Supplier Prices: the grid, histories and changes, worked out with shop_margin
(the shared cost rules), so every shop app agrees on the cost of an item."""
import random
import time

from _components.shop_margin import cheapest, latest_prices, line_margin, reorder_level

DAY = 86400


def _rows(prices):
    out = []
    for r in prices or []:
        try:
            out.append({'t': float(r.get('t') or 0), 'supplier': str(r['supplier']), 'sku': str(r['sku']),
                        'unit_cost': round(float(r['unit_cost']), 2), 'lead_days': r.get('lead_days')})
        except (KeyError, TypeError, ValueError):
            continue
    out.sort(key=lambda r: r['t'])
    return out


def _catalog(rows):
    cat = {}
    for r in sorted(rows or [], key=lambda r: r.get('t') or 0):
        if r.get('sku'):
            cat[str(r['sku'])] = r
    return cat


def view(args):
    """Everything the page shows. args: prices (supplier_prices rows), catalog (catalog rows),
    now (unix s), days (the window for flags, 7)."""
    now = float(args.get('now') or time.time())
    days = float(args.get('days') or 7)
    since = now - days * DAY
    rows = _rows(args.get('prices'))
    cat = _catalog(args.get('catalog'))

    # Each supplier's price line per item, keeping only the points where it changed.
    hist, changes = {}, []
    for r in rows:
        line = hist.setdefault(r['sku'], {}).setdefault(r['supplier'], [])
        if line and line[-1][1] == r['unit_cost']:
            continue
        if line:
            old = line[-1][1]
            changes.append({'t': r['t'], 'sku': r['sku'], 'supplier': r['supplier'], 'old': old,
                            'new': r['unit_cost'], 'pct': round((r['unit_cost'] - old) / old * 100, 1) if old else None})
        line.append([r['t'], r['unit_cost']])
    changes.sort(key=lambda c: -c['t'])

    now_p = latest_prices(rows)
    before = latest_prices(rows, until=since)
    suppliers = sorted({s for s, _ in now_p})
    skus = sorted({k for _, k in now_p} | {k for k, c in cat.items() if c.get('active', True) is not False},
                  key=lambda k: (str(cat.get(k, {}).get('category') or '~'), str(cat.get(k, {}).get('name') or k)))
    items = []
    for sku in skus:
        c = cat.get(sku, {})
        best = cheapest(rows, sku)
        costs = {}
        for sup in suppliers:
            r = now_p.get((sup, sku))
            if not r:
                continue
            cell = {'unit_cost': r['unit_cost'], 'lead_days': r.get('lead_days'), 't': r['t']}
            b = before.get((sup, sku))
            if b and b['unit_cost'] != r['unit_cost'] and b['unit_cost']:
                cell['was'] = b['unit_cost']
                cell['pct'] = round((r['unit_cost'] - b['unit_cost']) / b['unit_cost'] * 100, 1)
            costs[sup] = cell
        m = line_margin(1, c['price'], best['unit_cost']) if best and c.get('price') else None
        items.append({'sku': sku, 'name': c.get('name') or sku, 'category': c.get('category') or '',
                      'price': c.get('price'), 'active': c.get('active', True), 'costs': costs,
                      'cheapest': best, 'margin': m})
    week = [c for c in changes if c['t'] >= since]
    for c in changes:
        c['name'] = cat.get(c['sku'], {}).get('name') or c['sku']
    return {'now': now, 'suppliers': suppliers, 'items': items, 'history': hist,
            'changes': changes[:500], 'week': len(week), 'rows': len(rows)}


# Sample items and suppliers: the same as Reorder List's sample, so the two agree.
CATALOG = [
    ('MUG-01', 'Harbor stoneware mug', 'mugs', 18), ('MUG-02', 'Pine speckled mug', 'mugs', 16),
    ('MUG-03', 'Tide espresso cup', 'mugs', 12), ('MUG-04', 'Driftwood latte mug', 'mugs', 20),
    ('MUG-05', 'Fog grey travel mug', 'mugs', 24), ('MUG-06', 'Lighthouse mug set (2)', 'mugs', 32),
    ('MUG-07', 'Sea glass tumbler', 'mugs', 14),
    ('CAN-01', 'Cedar & salt candle', 'candles', 28), ('CAN-02', 'Pine needle candle', 'candles', 26),
    ('CAN-03', 'Sea breeze tin candle', 'candles', 14), ('CAN-04', 'Fig & linen candle', 'candles', 30),
    ('CAN-05', 'Amber dusk pillar', 'candles', 22), ('CAN-06', 'Beeswax taper pair', 'candles', 12),
    ('CAN-07', 'Harbor fog votive set', 'candles', 18),
    ('LIN-01', 'Stonewashed tea towel', 'linen', 14), ('LIN-02', 'Linen napkins (4)', 'linen', 36),
    ('LIN-03', 'Oat table runner', 'linen', 42), ('LIN-04', 'Indigo apron', 'linen', 38),
    ('LIN-05', 'Linen cushion cover', 'linen', 34), ('LIN-06', 'Waffle hand towel', 'linen', 16),
    ('LIN-07', 'Linen throw', 'linen', 96), ('LIN-08', 'Bread bag', 'linen', 18),
    ('PLT-01', 'Pothos in clay pot', 'plants', 24), ('PLT-02', 'Snake plant, small', 'plants', 28),
    ('PLT-03', 'Fern in basket', 'plants', 32), ('PLT-04', 'Succulent trio', 'plants', 22),
    ('PLT-05', 'Olive tree, tabletop', 'plants', 58), ('PLT-06', 'Air plant set', 'plants', 16),
    ('PLT-07', 'Herb kit', 'plants', 20), ('PLT-08', 'Terracotta planter', 'plants', 15),
]
SUPPLIERS = {
    'mugs': ['Coastal Ceramics', 'Harbor Wholesale'],
    'candles': ['Pine Wick Co.', 'Harbor Wholesale'],
    'linen': ['Linen & Leaf Supply', 'Harbor Wholesale'],
    'plants': ['Linen & Leaf Supply', 'Greenhouse Direct'],
}
LEAD = {'Coastal Ceramics': 6, 'Harbor Wholesale': 3, 'Pine Wick Co.': 5,
        'Linen & Leaf Supply': 7, 'Greenhouse Direct': 2}
LOW = {'MUG-02', 'CAN-01', 'CAN-03', 'LIN-02', 'PLT-01', 'PLT-04'}


def _current_costs():
    """Today's costs exactly as Reorder List's sample draws them (same seed, same draws)."""
    rnd = random.Random(7)
    out = {}
    for sku, _, cat, price in CATALOG:
        for sup in SUPPLIERS[cat]:
            out[(sup, sku)] = round(price * rnd.uniform(0.32, 0.48), 2)
        sold = rnd.randint(4, 30)
        level = reorder_level(sold)
        rnd.randint(0, max(0, level - 1)) if sku in LOW else rnd.randint(2, 40)
    return out


def sample(args):
    """Made-up rows in the shapes of shop-simulator's streams, for when it is not running yet:
    60 days of supplier prices ending at today's sample costs."""
    now = float(args.get('now') or time.time())
    start = now - 60 * DAY
    rnd = random.Random(11)
    current = _current_costs()
    catalog = [{'t': start, 'sku': s, 'name': n, 'category': c, 'price': p, 'active': True}
               for s, n, c, p in CATALOG]
    prices = []
    for (sup, sku), cost in current.items():
        # walk back from today's cost through 0-3 earlier changes
        times = sorted((rnd.uniform(start + DAY, now - 3600) for _ in range(rnd.randint(0, 3))), reverse=True)
        pts, c = [], cost
        for t in times:              # newest change first: from t on, the price was c
            pts.append((t, c))
            c = round(c / rnd.choice([0.92, 0.95, 0.97, 1.03, 1.05, 1.08, 1.12]), 2)
        pts.append((start, c))       # the price at the start
        for t, c in pts:
            prices.append({'t': round(t), 'supplier': sup, 'sku': sku, 'unit_cost': c,
                           'lead_days': LEAD[sup]})
    prices.sort(key=lambda r: r['t'])
    return {'prices': prices, 'catalog': catalog}
