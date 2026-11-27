"""Shop money rules from supplier prices. Money is USD, rounded to cents."""
import math


def _r(x):
    return round(float(x) + 0.0, 2)


def latest_prices(prices, until=None):
    """Newest row per (supplier, sku). Rows without t count as oldest.
    until: unix seconds; rows after it are ignored."""
    out = {}
    for row in prices or []:
        try:
            sup, sku = row['supplier'], row['sku']
            float(row['unit_cost'])
        except (KeyError, TypeError, ValueError):
            continue
        t = row.get('t') or 0
        if until is not None and t > until:
            continue
        key = (sup, sku)
        if key not in out or t >= (out[key].get('t') or 0):
            out[key] = row
    return out


def cheapest(prices, sku, until=None):
    best = None
    for (sup, s), row in latest_prices(prices, until).items():
        if s != sku:
            continue
        k = (float(row['unit_cost']), float(row.get('lead_days') or 0), sup)
        if best is None or k < best[0]:
            best = (k, row)
    if best is None:
        return None
    row = best[1]
    return {'supplier': row['supplier'], 'sku': sku,
            'unit_cost': _r(row['unit_cost']),
            'lead_days': row.get('lead_days')}


def cost_on(prices, sku, when):
    c = cheapest(prices, sku, until=when)
    return c['unit_cost'] if c else None


def reorder_level(sold_7d, days=7):
    sold = max(0.0, float(sold_7d or 0))
    return int(math.ceil(sold / 7.0 * days - 1e-9))


def suggested_qty(on_hand, sold_7d, cover_days=14, pack=1):
    need = reorder_level(sold_7d, cover_days) - int(on_hand or 0)
    if need <= 0:
        return 0
    pack = max(1, int(pack or 1))
    return int(math.ceil(need / pack) * pack)


def line_margin(qty, unit_price, unit_cost):
    rev = float(qty) * float(unit_price)
    cost = float(qty) * float(unit_cost)
    m = rev - cost
    return {'revenue': _r(rev), 'cost': _r(cost), 'margin': _r(m),
            'pct': round(m / rev * 100, 1) if rev else 0.0}


def order_margin(items, cost_of):
    rev = cost = 0.0
    for it in items or []:
        c = cost_of(it['sku'])
        if c is None:
            continue
        rev += float(it['qty']) * float(it['unit_price'])
        cost += float(it['qty']) * float(c)
    m = rev - cost
    return {'revenue': _r(rev), 'cost': _r(cost), 'margin': _r(m),
            'pct': round(m / rev * 100, 1) if rev else 0.0}
