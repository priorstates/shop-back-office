"""Study 3: the owner's reorder level (7 days of sales) against demand over each supplier's lead time.

needed level = mean daily demand x lead days + z x sd of daily demand x sqrt(lead days)
z comes from the service level (95% -> 1.645): the share of reorder cycles that should not run out.
This only reports. Changing the rule is the owner's decision.
"""
import math
from datetime import datetime, timedelta
from statistics import NormalDist, mean, pstdev
from localtz import zone as ZoneInfo  # ZoneInfo, or US rules where Python has no tz data (Windows)

from _components.shop_model import BY_SKU, CATALOG, lines, ts
from _components.shop_margin import cheapest, latest_prices, reorder_level

TZ = ZoneInfo('America/New_York')
RULE_DAYS = 7


def _day(t):
    return datetime.fromtimestamp(ts({'t': t}), TZ).date()


def study(orders, prices, stock, service=95, low_below=0.9, high_above=1.5):
    z = NormalDist().inv_cdf(min(max(service, 50), 99.9) / 100)
    days = sorted({_day(o['t']) for o in orders})
    if not days:
        return {'items': [], 'days': 0}
    first, last = days[0], days[-1]
    span = [first + timedelta(days=i) for i in range((last - first).days + 1)]
    units = {}
    for o in orders:
        d = _day(o['t'])
        for ln in lines(o):
            units.setdefault(ln['sku'], {}).setdefault(d, 0)
            units[ln['sku']][d] += ln['qty']
    close = {}                                   # sku -> {date: newest stock row that day}
    for r in sorted(stock or [], key=lambda r: ts(r)):
        close.setdefault(r['sku'], {})[_day(r['t'])] = r
    lp = latest_prices(prices)
    skus = sorted(set(units) | {p['sku'] for p in CATALOG} | set(close))
    items = []
    for s in skus:
        series = [units.get(s, {}).get(d, 0) for d in span]
        mu, sd = mean(series), pstdev(series)
        sups = sorted(({'supplier': k[0], 'lead_days': int(v.get('lead_days') or 0), 'unit_cost': float(v['unit_cost'])}
                       for k, v in lp.items() if k[1] == s), key=lambda x: (x['unit_cost'], x['lead_days']))
        best = cheapest(prices, s)
        rule = RULE_DAYS * mu
        row = {'sku': s, 'name': (BY_SKU.get(s) or {}).get('name', s), 'mean': round(mu, 2), 'sd': round(sd, 2),
               'cv': round(sd / mu, 2) if mu else None, 'rule_level': reorder_level(RULE_DAYS * mu)}
        for x in sups:
            x['needed'] = _need(mu, sd, x['lead_days'], z)
        row['suppliers'] = sups
        if best:
            L = int(best.get('lead_days') or 0)
            need = _need(mu, sd, L, z)
            row.update({'supplier': best['supplier'], 'lead_days': L, 'lead_demand': round(mu * L, 1),
                        'safety': round(z * sd * math.sqrt(L), 1), 'needed': need,
                        'ratio': round(rule / need, 2) if need else None,
                        'covers': round(_cover_chance(mu, sd, L, rule) * 100) if mu else None})
            r = row['ratio']
            row['verdict'] = 'none' if r is None else 'low' if r < low_below else 'high' if r > high_above else 'ok'
        else:
            row.update({'supplier': None, 'lead_days': None, 'needed': None, 'ratio': None, 'verdict': 'nosupplier'})
        c = close.get(s, {})
        now = c[max(c)] if c else None
        row['on_hand'] = now and now.get('on_hand')
        row['level_now'] = now and now.get('reorder_level')
        row['cover_days'] = round(now['reorder_level'] / mu, 1) if now and mu else None
        out_days = sorted(d for d, r in c.items() if (r.get('on_hand') or 0) <= 0)
        row['stockout_days'] = len(out_days)
        row['stockout_runs'] = _runs(out_days)
        row['stock_days'] = len(c)
        if mu > 0 or c:
            items.append(row)
    order = {'low': 0, 'ok': 1, 'high': 2, 'none': 3, 'nosupplier': 4}
    items.sort(key=lambda r: (order[r['verdict']], r['ratio'] if r['ratio'] is not None else 9, r['sku']))
    return {'days': len(span), 'from': str(first), 'to': str(last), 'service': service, 'z': round(z, 3),
            'rule_days': RULE_DAYS, 'items': items, 'summary': _summary(items),
            'stock_rows': sum(len(v) for v in close.values())}


def _need(mu, sd, L, z):
    return round(mu * L + z * sd * math.sqrt(max(L, 0)), 1)


def _cover_chance(mu, sd, L, level):
    """How often demand over the lead time stays within the level (normal approximation)."""
    if L <= 0:
        return 1.0
    spread = sd * math.sqrt(L)
    if spread == 0:
        return 1.0 if level >= mu * L else 0.0
    return NormalDist().cdf((level - mu * L) / spread)


def _runs(dates):
    n, prev = 0, None
    for d in dates:
        if prev is None or (d - prev).days > 1:
            n += 1
        prev = d
    return n


def _summary(items):
    count = {k: sum(1 for r in items if r['verdict'] == k) for k in ('low', 'ok', 'high')}
    sup = {}
    for r in items:
        if not r.get('supplier'):
            continue
        g = sup.setdefault(r['supplier'], {'supplier': r['supplier'], 'items': 0, 'low': 0, 'high': 0,
                                           'leads': [], 'stockout_days': 0})
        g['items'] += 1
        g['low'] += r['verdict'] == 'low'
        g['high'] += r['verdict'] == 'high'
        g['leads'].append(r['lead_days'])
        g['stockout_days'] += r['stockout_days']
    for g in sup.values():
        g['lead_min'], g['lead_max'] = min(g['leads']), max(g['leads'])
        del g['leads']
    with_out = [r for r in items if r['stockout_days']]
    return dict(count, stockout_items=len(with_out), stockout_days=sum(r['stockout_days'] for r in items),
                stockout_low=sum(1 for r in with_out if r['verdict'] == 'low'),
                suppliers=sorted(sup.values(), key=lambda g: -g['low']))
