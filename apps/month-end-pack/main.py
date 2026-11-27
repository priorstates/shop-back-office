"""Month-end Pack: monthly sales, returns and margin from the shop-simulator streams.

Cost of goods = the cheapest supplier price at the time of sale (shop_margin.cost_on).
A return books its refund and reverses its sale's cost in the month of the return.
Sample data only.
"""
import random
from datetime import datetime, timezone, timedelta

try:
    from zoneinfo import ZoneInfo
except ImportError:  # pragma: no cover
    ZoneInfo = None

from _components.shop_margin import cost_on
from _components.shop_model import BY_SKU, lines, ts, returned_qty, sample_day, sample_prices
from _components.shop_model.model import SUPPLIERS

TZ = 'America/New_York'


def _zone(tz):
    try:
        return ZoneInfo(tz or TZ)
    except Exception:
        return timezone.utc


def _r(x):
    return round(float(x) + 0.0, 2)


def _num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return 0.0


class _Costs:
    """cost_on per sku, with the price rows grouped by sku first."""

    def __init__(self, prices):
        self.by = {}
        for p in prices or []:
            if p.get('sku'):
                q = dict(p)
                q['t'] = ts(p)
                self.by.setdefault(p['sku'], []).append(q)
        self.missing = set()

    def at(self, sku, t):
        rows = self.by.get(sku)
        c = cost_on(rows, sku, t) if rows else None
        if c is None and rows:  # sold before the first price: use the earliest one
            c = _num(min(rows, key=lambda r: r['t'])['unit_cost'])
        if c is None:
            self.missing.add(sku)
            return 0.0
        return c


def _blank():
    return {'orders': 0, 'returns': 0, 'qty': 0.0, 'sales': 0.0, 'discounts': 0.0, 'shipping': 0.0,
            'refunds': 0.0, 'cogs': 0.0, 'purchases': 0.0}


def _finish(a, ship_in_net):
    a = dict(a)
    a['net_sales'] = a['sales'] - a['discounts'] - a['refunds'] + (a['shipping'] if ship_in_net else 0)
    a['margin'] = a['net_sales'] - a['cogs']
    a['margin_pct'] = round(100 * a['margin'] / a['net_sales'], 1) if a['net_sales'] > 0 else None
    for k, v in list(a.items()):
        if isinstance(v, float) and k != 'margin_pct':
            a[k] = _r(v)
    return a


def compute(orders, returns, prices, deliveries=None, catalog=None, tz=TZ, ship_in_net=False,
            want_lines=None, want_money=False):
    z = _zone(tz)
    cat = dict((k, dict(v)) for k, v in BY_SKU.items())
    for c in catalog or []:
        if c.get('sku'):
            cat.setdefault(c['sku'], {}).update({k: c[k] for k in ('name', 'category') if c.get(k)})

    def info(sku):
        c = cat.get(sku) or {}
        return c.get('name') or sku, c.get('category') or 'Other'

    def day(t):
        return datetime.fromtimestamp(t, z).strftime('%Y-%m-%d')

    costs = _Costs(prices)
    months, det, out_lines, money = {}, {}, [], []
    seen = set()
    by_id = {}

    def parts(m, cat_, sku):
        d = det.setdefault(m, {'categories': {}, 'products': {}})
        return d['categories'].setdefault(cat_, _blank()), d['products'].setdefault(sku, _blank())

    for o in sorted(orders or [], key=ts):
        oid = o.get('order_id')
        if oid in seen:
            continue
        seen.add(oid)
        t = ts(o)
        by_id[oid] = (o, t)
        d = day(t)
        m = d[:7]
        a = months.setdefault(m, _blank())
        ls = lines(o)
        gross = sum(l['qty'] * l['unit_price'] for l in ls)
        disc, ship = _num(o.get('discount')), _num(o.get('shipping'))
        a['orders'] += 1
        a['shipping'] += ship
        for l in ls:
            sales = l['qty'] * l['unit_price']
            dl = disc * sales / gross if gross else 0.0
            cost = l['qty'] * costs.at(l['sku'], t)
            name, cg = info(l['sku'])
            for b in (a,) + parts(m, cg, l['sku']):
                b['qty'] += l['qty']; b['sales'] += sales; b['discounts'] += dl; b['cogs'] += cost
            out_lines.append({'date': d, 'kind': 'sale', 'order_id': oid, 'sku': l['sku'], 'name': name,
                              'category': cg, 'qty': l['qty'], 'unit_price': l['unit_price'],
                              'sales': _r(sales), 'discount': _r(dl), 'refund': 0.0,
                              'cost': _r(cost), 'margin': _r(sales - dl - cost)})
        total = o.get('total')
        total = _num(total) if total is not None else gross - disc + ship
        money.append({'kind': 'sale', 'date': d, 'amount': _r(total), 'cur': 'USD',
                      'party': o.get('customer_name') or '', 'ref': oid})

    rseen = set()
    for r in sorted(returns or [], key=ts):
        key = (r.get('order_id'), ts(r), str(r.get('items')))
        if key in rseen:
            continue
        rseen.add(key)
        t = ts(r)
        d = day(t)
        m = d[:7]
        a = months.setdefault(m, _blank())
        a['returns'] += 1
        o, t_sale = by_id.get(r.get('order_id'), (None, t))
        price = {l['sku']: l['unit_price'] for l in lines(o)} if o else {}
        rq = returned_qty(r)
        vals = {s: q * price.get(s, BY_SKU.get(s, {}).get('price', 0.0)) for s, q in rq.items()}
        tot = sum(vals.values())
        refund = _num(r.get('refund'))
        for s, q in rq.items():
            share = refund * vals[s] / tot if tot else refund / len(rq)
            cost = q * costs.at(s, t_sale)  # reverse the sale's cost, at the sale's price
            name, cg = info(s)
            for b in (a,) + parts(m, cg, s):
                b['qty'] -= q; b['refunds'] += share; b['cogs'] -= cost
            out_lines.append({'date': d, 'kind': 'return', 'order_id': r.get('order_id'), 'sku': s,
                              'name': name, 'category': cg, 'qty': -q, 'unit_price': price.get(s, 0.0),
                              'sales': 0.0, 'discount': 0.0, 'refund': _r(share),
                              'cost': _r(-cost), 'margin': _r(cost - share)})
        money.append({'kind': 'refund', 'date': d, 'amount': _r(refund), 'cur': 'USD',
                      'category': r.get('reason') or '', 'ref': (r.get('order_id') or '') + '-R'})

    for dv in deliveries or []:
        a = months.setdefault(day(ts(dv))[:7], _blank())
        a['purchases'] += sum(_num(i.get('qty')) * _num(i.get('unit_cost')) for i in dv.get('items') or [])

    rows = []
    for m in sorted(months, reverse=True):
        f = _finish(months[m], ship_in_net); f['month'] = m; rows.append(f)
    detail = {}
    for m, dd in det.items():
        cats = [dict(_finish(v, False), category=k) for k, v in dd['categories'].items()]
        prods = []
        for k, v in dd['products'].items():
            name, cg = info(k)
            prods.append(dict(_finish(v, False), sku=k, name=name, category=cg))
        cats.sort(key=lambda x: -x['net_sales'])
        prods.sort(key=lambda x: (x['category'], -x['net_sales']))
        detail[m] = {'categories': cats, 'products': prods}
    out = {'months': rows, 'detail': detail, 'no_cost': sorted(costs.missing)}
    if want_lines:
        out_lines = [l for l in out_lines if want_lines is True or l['date'].startswith(want_lines)]
        out_lines.sort(key=lambda x: (x['date'], str(x['order_id']), x['kind']))
        out['lines'] = out_lines
    if want_money:
        out['money'] = money
    return out


def pack(args):
    """The page sends the stream rows it read; returns the month pack."""
    return compute(args.get('orders'), args.get('returns'), args.get('prices'), args.get('deliveries'),
                   args.get('catalog'), args.get('tz') or TZ, bool(args.get('shipInNet')),
                   args.get('lines'), bool(args.get('money')))


def sample(args):
    """Example pack: made-up orders for the last `months` months, for when the
    Shop Simulator has written nothing yet."""
    n = max(1, min(12, int(args.get('months') or 4)))
    z = _zone(args.get('tz') or TZ)
    now = datetime.now(z)
    y, mo = now.year, now.month - (n - 1)
    while mo < 1:
        mo += 12; y -= 1
    start = datetime(y, mo, 1, tzinfo=z)
    orders, returns, prices, deliveries = [], [], [], []
    d, i = start, 0
    while d <= now:
        t0 = d.timestamp()
        if i % 14 == 0:
            prices += sample_prices(t0, 1000 + i)
        o, r = sample_day(t0, 7 + i)
        orders += [x for x in o if x['t'] <= now.timestamp()]
        returns += [x for x in r if x['t'] <= now.timestamp()]
        if i % 7 == 3:
            rng = random.Random(500 + i)
            sup = rng.choice(list(SUPPLIERS))
            skus = [s for s in BY_SKU if not SUPPLIERS[sup][0] or s.startswith(SUPPLIERS[sup][0])]
            items = [{'sku': s, 'qty': rng.randint(6, 24),
                      'unit_cost': round(BY_SKU[s]['price'] * SUPPLIERS[sup][1], 2)} for s in rng.sample(skus, 4)]
            deliveries.append({'t': t0 + 10 * 3600, 'po_id': 'PO-%d' % i, 'supplier': sup, 'items': items})
        d = (d + timedelta(days=1, hours=2)).replace(hour=0, minute=0, second=0, microsecond=0)
        i += 1
    out = compute(orders, returns, prices, deliveries, None, args.get('tz') or TZ, bool(args.get('shipInNet')),
                  args.get('lines'))
    out['sample'] = True
    return out
