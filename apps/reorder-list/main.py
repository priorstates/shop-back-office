"""Reorder List backend: turns stock rows, reorder alerts and supplier prices
into order lines, using shop_margin for the cheapest supplier. Sample data only."""
import random
import time

from _components.shop_margin import cheapest, reorder_level, suggested_qty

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


def sample(args):
    """Made-up streams in the shapes Stock Keeper and Shop Simulator will write."""
    rnd = random.Random(7)
    now = int(time.time())
    catalog, prices, stock, alerts = [], [], [], []
    low = {'MUG-02', 'CAN-01', 'CAN-03', 'LIN-02', 'PLT-01', 'PLT-04'}
    for sku, name, cat, price in CATALOG:
        catalog.append({'t': now, 'sku': sku, 'name': name, 'category': cat,
                        'price': price, 'active': True})
        for sup in SUPPLIERS[cat]:
            cost = round(price * rnd.uniform(0.32, 0.48), 2)
            prices.append({'t': now, 'supplier': sup, 'sku': sku,
                           'unit_cost': cost, 'lead_days': LEAD[sup]})
        sold = rnd.randint(4, 30)
        level = reorder_level(sold)
        on = rnd.randint(0, max(0, level - 1)) if sku in low else level + rnd.randint(2, 40)
        if sku == 'CAN-01':
            on = 0
        row = {'t': now, 'sku': sku, 'on_hand': on, 'reorder_level': level,
               'sold_7d': sold, 'below': on < level}
        stock.append(row)
        if on < level:
            alerts.append({'t': now, 'sku': sku, 'on_hand': on, 'reorder_level': level,
                           'suggested_qty': suggested_qty(on, sold)})
    return {'stock': stock, 'reorder_alerts': alerts,
            'supplier_prices': prices, 'catalog': catalog}


def _latest(rows):
    out = {}
    for r in rows or []:
        sku = r.get('sku')
        if sku and (sku not in out or (r.get('t') or 0) >= (out[sku].get('t') or 0)):
            out[sku] = r
    return out


def plan(args):
    """args: stock, reorder_alerts, supplier_prices, catalog (rows), cover_days.
    Returns {lines: [...]} for every item below its level, cheapest supplier first."""
    cover = int(args.get('cover_days') or 14)
    stock = _latest(args.get('stock'))
    alerts = _latest(args.get('reorder_alerts'))
    cat = _latest(args.get('catalog'))
    prices = args.get('supplier_prices') or []
    lines = []
    for sku in sorted(set(stock) | set(alerts)):
        s, a = stock.get(sku, {}), alerts.get(sku)
        on = int(s.get('on_hand', a.get('on_hand', 0) if a else 0) or 0)
        level = int(s.get('reorder_level', a.get('reorder_level', 0) if a else 0) or 0)
        sold = s.get('sold_7d')
        below = s['below'] if 'below' in s else on < level
        if a and s and (a.get('t') or 0) < (s.get('t') or 0) and not below:
            continue  # stock came back above its level after the alert
        if not below and not a:
            continue
        if sold is not None:
            qty = suggested_qty(on, sold, cover)
        elif a and a.get('suggested_qty') is not None:
            qty = int(a['suggested_qty'])
        else:
            qty = max(0, level - on)
        c = cheapest(prices, sku)
        lines.append({
            'sku': sku, 'name': cat.get(sku, {}).get('name', sku),
            'on_hand': on, 'level': level, 'sold_7d': sold,
            'suggested': max(qty, 1),
            'supplier': c['supplier'] if c else None,
            'unit_cost': c['unit_cost'] if c else None,
            'lead_days': c['lead_days'] if c else None,
        })
    return {'lines': lines}
