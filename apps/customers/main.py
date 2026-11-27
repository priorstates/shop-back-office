"""Customers: rolls shop-simulator's orders and returns up per customer. Sample data only."""
import random
import time

from _components.shop_model import CATALOG, BY_SKU, order_sales, ts, sample_day

_FIRST = ['Ava', 'Ben', 'Cora', 'Dev', 'Elle', 'Finn', 'Gia', 'Hal', 'Iris', 'Jude', 'Kai', 'Lena',
          'Milo', 'Nora', 'Owen', 'Pia', 'Rosa', 'Sam', 'Tess', 'Wren']
_LAST = ['Reed', 'Stone', 'Marsh', 'Vale', 'Brook', 'Hart', 'Wells', 'Frost', 'Pine', 'Oak']


def _key(o):
    return str(o.get('customer_id') or (o.get('email') or '').lower() or '?')


def rollup(args):
    """{orders, returns, messages} stream rows -> customers, with orders, net spent and codes."""
    orders = {}
    for o in args.get('orders') or []:
        if o.get('order_id'):
            orders[o['order_id']] = o          # newest row of an order wins
    refunds = {}
    for r in args.get('returns') or []:
        oid = r.get('order_id')
        if oid:
            try:
                refunds[oid] = refunds.get(oid, 0.0) + float(r.get('refund') or 0)
            except (TypeError, ValueError):
                pass
    by_email = {}
    out = {}
    for o in sorted(orders.values(), key=ts):
        k, t = _key(o), ts(o)
        c = out.get(k)
        if c is None:
            c = out[k] = {'id': k, 'name': '', 'email': '', 'orders': 0, 'gross': 0.0, 'refunds': 0.0,
                          'first': t, 'last': t, 'used': 0, 'sent': 0}
        c['orders'] += 1
        c['gross'] += order_sales(o)
        c['refunds'] += refunds.get(o['order_id'], 0.0)
        c['last'] = t
        c['name'] = o.get('customer_name') or c['name']
        c['email'] = o.get('email') or c['email']
        if (o.get('discount_code') or '').strip():
            c['used'] += 1
        by_email[(o.get('email') or '').lower()] = k
    owner = {oid: _key(o) for oid, o in orders.items()}
    for m in args.get('messages') or []:
        if not _is_code(m):
            continue
        k = owner.get(m.get('order_id')) or by_email.get((m.get('to') or '').lower())
        if k in out:
            out[k]['sent'] += 1
    for c in out.values():
        c['gross'] = round(c['gross'], 2)
        c['refunds'] = round(c['refunds'], 2)
        c['net'] = round(c['gross'] - c['refunds'], 2)
    return {'customers': sorted(out.values(), key=lambda c: -c['last']),
            'refunds': {k: round(v, 2) for k, v in refunds.items()},
            'names': {sku: p['name'] for sku, p in BY_SKU.items()}}


def _is_code(m):
    s = ((m.get('template') or '') + ' ' + (m.get('subject') or '')).lower()
    return 'thank' in s or '10%' in s


def sample(args):
    """Made-up preview data (orders, returns, messages) for when the simulator isn't running.
    Customers keep one name and an @example.test address so the preview reads like the real thing."""
    now = int(args.get('now') or time.time())
    days = int(args.get('days') or 75)
    day0 = now - now % 86400
    orders, returns = [], []
    for d in range(days, -1, -1):
        start = day0 - d * 86400
        o, r = sample_day(start, seed=1000 + d, n=None)
        orders += [x for x in o if ts(x) <= now]
        returns += [x for x in r if ts(x) <= now]
    rng = random.Random(42)
    names, pool = {}, []
    orders.sort(key=ts)
    for o in orders:
        # a bit under half of orders come from someone who bought before
        if pool and rng.random() < 0.45:
            cid = rng.choice(pool)
        else:
            cid = 'C%04d' % (len(pool) + 1)
            pool.append(cid)
        o['customer_id'] = cid
        if cid not in names:
            n = int(cid[1:]) if cid[1:].isdigit() else rng.randint(1, 999)
            f, l = _FIRST[n % len(_FIRST)], _LAST[(n * 7 + n // 3) % len(_LAST)]
            names[cid] = (f + ' ' + l, '%s.%s%d@example.test' % (f.lower(), l.lower(), n))
        o['customer_name'], o['email'] = names[cid]
        for it in o['items']:
            it.setdefault('name', BY_SKU.get(it['sku'], {}).get('name'))
    messages = []
    for o in orders:
        t = ts(o)
        if rng.random() < 0.7 and t + 5 * 86400 <= now:
            messages.append({'t': t + 5 * 86400, 'order_id': o['order_id'], 'to': o['email'],
                             'template': 'thank_you', 'subject': 'Thank you: 10% off your next order',
                             'ok': True, 'error': ''})
    messages.sort(key=ts)
    return {'orders': orders, 'returns': returns, 'messages': messages, 'catalog': len(CATALOG)}
