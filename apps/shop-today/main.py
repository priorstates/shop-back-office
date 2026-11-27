"""Shop Today: today's numbers from the shop-simulator streams. Sample data only."""
import time
from datetime import datetime, timedelta
from localtz import zone as ZoneInfo  # ZoneInfo, or US rules where Python has no tz data (Windows)

from _components.shop_model import BY_SKU, lines, order_sales, returned_qty, ts, sample_day, sample_prices
from _components.shop_margin import cost_on, cheapest

DEFAULTS = {'tz': 'America/New_York', 'days': 14, 'include_shipping': True, 'top': 5}


def _day_starts(now, tz, days):
    """Unix seconds of local midnight for the last `days` days, oldest first, plus tomorrow's."""
    d0 = datetime.fromtimestamp(now, tz).replace(hour=0, minute=0, second=0, microsecond=0)
    out = []
    for k in range(days - 1, -2, -1):
        d = (d0 - timedelta(days=k)).date()
        out.append(datetime(d.year, d.month, d.day, tzinfo=tz).timestamp())
    return out  # len days+1


class Costs:
    def __init__(self, prices):
        self.prices = prices
        self.cache = {}

    def of(self, sku, t):
        key = (sku, int(t // 3600))
        if key not in self.cache:
            c = cost_on(self.prices, sku, t)
            if c is None:  # no quote yet at that time: the earliest we know
                c0 = cheapest(self.prices, sku)
                c = c0['unit_cost'] if c0 else None
            self.cache[key] = c
        return self.cache[key]


def _compute(orders, returns, prices, catalog, now, s):
    tz = ZoneInfo(s['tz'])
    days = int(s['days'])
    starts = _day_starts(now, tz, days)
    first, end = starts[0], starts[-1]
    names = {sku: p['name'] for sku, p in BY_SKU.items()}
    for c in catalog or []:
        if c.get('sku') and c.get('name'):
            names[c['sku']] = c['name']
    costs = Costs(prices)
    incl = bool(s['include_shipping'])

    def day_of(t):
        if t < first or t >= end:
            return None
        for i in range(days):
            if t < starts[i + 1]:
                return i
        return None

    # per day: list of events (t, sales, orders, cogs)
    ev = [[] for _ in range(days)]
    by_id = {}
    missing = set()
    for o in orders:
        t = ts(o)
        by_id[o.get('order_id')] = (o, t)
        i = day_of(t)
        if i is None:
            continue
        cogs = 0.0
        for l in lines(o):
            c = costs.of(l['sku'], t)
            if c is None:
                missing.add(l['sku'])
            else:
                cogs += c * l['qty']
        ev[i].append((t, order_sales(o, incl), 1, cogs, o))
    for r in returns:
        t = ts(r)
        i = day_of(t)
        if i is None:
            continue
        sale = by_id.get(r.get('order_id'))
        st = sale[1] if sale else t
        back = 0.0
        for sku, q in returned_qty(r).items():
            c = costs.of(sku, st)
            back += (c or 0) * q
        try:
            refund = float(r.get('refund') or 0)
        except (TypeError, ValueError):
            refund = 0.0
        ev[i].append((t, -refund, 0, -back, r))

    def totals(items, upto=None):
        sales = cogs = gross = 0.0
        n = 0
        for (t, sv, k, c, _) in items:
            if upto is not None and t > upto:
                continue
            sales += sv
            cogs += c
            n += k
            if k:
                gross += sv
        m = sales - cogs
        return {'sales': round(sales, 2), 'orders': n, 'avg': round(gross / n, 2) if n else 0.0,
                'margin': round(m, 2), 'pct': round(100 * m / sales, 1) if sales > 0 else None}

    today = days - 1
    series = [totals(ev[i]) for i in range(days)]
    now_c = min(now, end - 1)
    elapsed = now_c - starts[today]
    week = None
    if days >= 8:
        w = today - 7
        week = totals(ev[w], starts[w] + elapsed)

    def hours(i, upto=None):
        h = [0] * 24
        for (t, sv, k, c, _) in ev[i]:
            if k and (upto is None or t <= upto):
                h[datetime.fromtimestamp(t, tz).hour] += 1
        return h

    top = {}
    for (t, sv, k, c, rec) in ev[today]:
        if k:
            for l in lines(rec):
                p = top.setdefault(l['sku'], {'sku': l['sku'], 'qty': 0, 'sales': 0.0})
                p['qty'] += l['qty']
                p['sales'] += l['qty'] * l['unit_price']
        else:
            sale = by_id.get(rec.get('order_id'))
            prices = {l['sku']: l['unit_price'] for l in lines(sale[0])} if sale else {}
            for sku, q in returned_qty(rec).items():
                p = top.setdefault(sku, {'sku': sku, 'qty': 0, 'sales': 0.0})
                p['qty'] -= q
                p['sales'] -= q * prices.get(sku, BY_SKU.get(sku, {}).get('price', 0))
    tops = sorted(top.values(), key=lambda p: -p['sales'])[:int(s['top'])]
    for p in tops:
        p['name'] = names.get(p['sku'], p['sku'])
        p['sales'] = round(p['sales'], 2)

    return {
        'now': now, 'tz': s['tz'],
        'today': series[today], 'week_ago': week,
        'days': [{'start': starts[i], **series[i]} for i in range(days)],
        'hours_today': hours(today), 'hours_yesterday': hours(today - 1) if days > 1 else [0] * 24,
        'hour_now': datetime.fromtimestamp(now_c, tz).hour,
        'top': tops, 'missing_costs': sorted(missing),
        'counts': {'orders': len(orders), 'returns': len(returns), 'prices': len(prices)},
    }


def _settings(args):
    s = dict(DEFAULTS)
    s.update({k: v for k, v in (args.get('settings') or {}).items() if k in DEFAULTS and v is not None})
    s['days'] = max(8, min(60, int(s['days'])))
    return s


def dashboard(args):
    """args: orders, returns, prices, catalog (stream rows), now (unix s, optional), settings."""
    s = _settings(args)
    now = float(args.get('now') or time.time())
    return _compute(args.get('orders') or [], args.get('returns') or [], args.get('prices') or [],
                    args.get('catalog') or [], now, s)


def preview(args):
    """The same numbers on made-up orders, for when the Shop Simulator sends nothing yet."""
    s = _settings(args)
    now = float(args.get('now') or time.time())
    tz = ZoneInfo(s['tz'])
    starts = _day_starts(now, tz, s['days'])
    orders, returns = [], []
    for st in starts[:-1]:
        o, r = sample_day(st, int(st // 86400))
        orders += [x for x in o if x['t'] <= now]
        returns += [x for x in r if x['t'] <= now]
    prices = sample_prices(starts[0] - 86400, 7)
    out = _compute(orders, returns, prices, [], now, s)
    out['preview'] = True
    return out
