"""Harbor & Pine shop model: streams, catalog, order/return helpers. Sample data only."""
import random

STREAMS = {
    'catalog': ['sku', 'name', 'category', 'price', 'active'],
    'orders': ['order_id', 'customer_id', 'customer_name', 'email', 'items', 'bundle',
               'subtotal', 'discount_code', 'discount', 'shipping', 'total'],
    'order_events': ['order_id', 'status'],
    'returns': ['order_id', 'items', 'refund', 'reason'],
    'supplier_prices': ['supplier', 'sku', 'unit_cost', 'lead_days'],
    'deliveries': ['po_id', 'supplier', 'items'],
    'stock': ['sku', 'on_hand', 'reorder_level', 'sold_7d', 'below'],
    'reorder_alerts': ['sku', 'on_hand', 'reorder_level', 'suggested_qty'],
    'messages': ['order_id', 'to', 'template', 'subject', 'ok', 'error'],
    'reports': ['date', 'sent_to', 'sales', 'orders', 'ok', 'error'],
}

_C = [
    ('MUG', 'Mugs', [('Stoneware Mug, Sand', 18), ('Stoneware Mug, Slate', 18), ('Speckled Latte Mug', 22),
                     ('Espresso Cup Pair', 26), ('Tall Travel Mug', 28), ('Enamel Camp Mug', 16),
                     ('Mug Set of Four', 64), ('Hand-thrown Tea Bowl', 24)]),
    ('CND', 'Candles', [('Cedar & Smoke Candle', 32), ('Sea Salt Candle', 32), ('Pine Needle Candle', 34),
                        ('Beeswax Taper Pair', 14), ('Travel Tin Candle', 15), ('Three-wick Candle', 48),
                        ('Candle Gift Box', 58)]),
    ('LIN', 'Linen', [('Linen Napkins, Set of 4', 36), ('Linen Tea Towel', 16), ('Linen Table Runner', 42),
                      ('Linen Pillow Cover', 38), ('Linen Throw', 89), ('Waffle Hand Towel', 19),
                      ('Linen Apron', 45), ('Linen Tablecloth', 96)]),
    ('PLT', 'Plants', [('Pothos in Clay Pot', 28), ('Snake Plant', 39), ('Mini Succulent Trio', 24),
                       ('Fiddle Leaf Fig', 72), ('Herb Garden Kit', 32), ('Terracotta Planter', 18),
                       ('Plant Mister', 14)]),
]

CATALOG = []
for code, cat, items in _C:
    for i, (name, price) in enumerate(items, 1):
        CATALOG.append({'sku': '%s-%02d' % (code, i), 'name': name, 'category': cat, 'price': float(price)})
BY_SKU = {p['sku']: p for p in CATALOG}

SUPPLIERS = {'Coastal Clay': ('MUG', 0.38), 'Northwind Goods': (None, 0.42),
             'Wick & Wax': ('CND', 0.35), 'Flaxworks': ('LIN', 0.40), 'Greenhouse Direct': ('PLT', 0.36)}


def _num(x, d=0.0):
    try:
        return float(x)
    except (TypeError, ValueError):
        return d


def ts(row):
    """Unix seconds from a stream row's t (accepts seconds or milliseconds)."""
    t = _num((row or {}).get('t'))
    return t / 1000.0 if t > 1e12 else t


def lines(order):
    out = []
    for it in (order or {}).get('items') or []:
        sku = it.get('sku')
        qty = _num(it.get('qty'))
        if not sku or qty <= 0:
            continue
        price = it.get('unit_price')
        price = _num(price, BY_SKU.get(sku, {}).get('price', 0.0)) if price is not None else BY_SKU.get(sku, {}).get('price', 0.0)
        out.append({'sku': sku, 'qty': qty, 'unit_price': price})
    return out


def order_sales(order, include_shipping=True):
    """What the order brings in. With shipping: its total. Without: subtotal - discount."""
    o = order or {}
    sub = o.get('subtotal')
    if sub is None:
        sub = sum(l['qty'] * l['unit_price'] for l in lines(o))
    goods = _num(sub) - _num(o.get('discount'))
    if not include_shipping:
        return round(goods, 2)
    if o.get('total') is not None:
        return round(_num(o.get('total')), 2)
    return round(goods + _num(o.get('shipping')), 2)


def returned_qty(ret):
    out = {}
    for it in (ret or {}).get('items') or []:
        q = _num(it.get('qty'))
        if it.get('sku') and q > 0:
            out[it['sku']] = out.get(it['sku'], 0) + q
    return out


_FIRST = ['Ava', 'Ben', 'Cora', 'Dev', 'Elle', 'Finn', 'Gia', 'Hal', 'Iris', 'Jude', 'Kai', 'Lena']
_LAST = ['Reed', 'Stone', 'Marsh', 'Vale', 'Brook', 'Hart', 'Wells', 'Frost']
# share of a day's orders per hour (local), shop busiest at lunch and evening
_HOURLY = [1, 0.5, 0.3, 0.2, 0.2, 0.4, 1, 2, 3, 4, 4.5, 5, 6, 5, 4.5, 4, 4, 4.5, 5.5, 6.5, 6.5, 5, 3.5, 2]


def sample_day(day_start, seed, n=None):
    """Made-up orders and returns for the day starting at unix seconds day_start."""
    rng = random.Random(seed)
    if n is None:
        weekday_boost = 1.25 if (int(day_start // 86400) + 4) % 7 in (5, 6) else 1.0
        n = int(rng.gauss(32, 5) * weekday_boost)
    orders, returns = [], []
    tot = sum(_HOURLY)
    for k in range(max(0, n)):
        r, h = rng.random() * tot, 0
        while r > _HOURLY[h]:
            r -= _HOURLY[h]
            h += 1
        t = day_start + h * 3600 + rng.randint(0, 3599)
        items = []
        for p in rng.sample(CATALOG, rng.choice([1, 1, 1, 2, 2, 3])):
            items.append({'sku': p['sku'], 'qty': rng.choice([1, 1, 1, 2]), 'unit_price': p['price']})
        sub = round(sum(i['qty'] * i['unit_price'] for i in items), 2)
        code = 'THANKS10' if rng.random() < 0.12 else ''
        disc = round(sub * 0.10, 2) if code else 0.0
        ship = 0.0 if sub >= 75 else 6.95
        nm = rng.choice(_FIRST) + ' ' + rng.choice(_LAST)
        oid = 'HP-%d-%03d' % (int(day_start // 86400), k)
        orders.append({'t': t, 'order_id': oid, 'customer_id': 'C%04d' % rng.randint(1, 400),
                       'customer_name': nm, 'email': nm.split()[0].lower() + '@example.test',
                       'items': items, 'bundle': False, 'subtotal': sub, 'discount_code': code,
                       'discount': disc, 'shipping': ship, 'total': round(sub - disc + ship, 2)})
        if rng.random() < 0.04:
            it = items[0]
            returns.append({'t': min(t + 3600 * rng.randint(1, 6), day_start + 86399), 'order_id': oid,
                            'items': [{'sku': it['sku'], 'qty': 1}],
                            'refund': round(it['unit_price'] * (0.9 if code else 1), 2), 'reason': 'damaged'})
    orders.sort(key=lambda o: o['t'])
    returns.sort(key=lambda o: o['t'])
    return orders, returns


def sample_prices(t, seed):
    rng = random.Random(seed)
    rows = []
    for sup, (code, base) in SUPPLIERS.items():
        for p in CATALOG:
            if code and not p['sku'].startswith(code):
                continue
            rows.append({'t': t, 'supplier': sup, 'sku': p['sku'],
                         'unit_cost': round(p['price'] * base * rng.uniform(0.92, 1.08), 2),
                         'lead_days': rng.randint(3, 12)})
    return rows
