"""One day's sales report from Shop Simulator's orders, returns and supplier prices and Stock Keeper's stock.

Sales = what customers paid (order totals, shipping included). Margin = goods after discounts minus cost of goods,
on the items that have a supplier price; cost of goods = the cheapest supplier price known at the report's end.
"""
import datetime as dt

import conf
import sources
from _components.shop_margin import cost_on, order_margin, suggested_qty
from _components.shop_model import BY_SKU, lines, order_sales


def _window(day, as_of, zone):
    start = conf.day_start(day, zone)
    end = min(as_of, conf.day_start(conf.add_days(day, 1), zone))
    return start, end


def _same_time_last_week(t, zone):
    local = dt.datetime.fromtimestamp(t, zone).replace(tzinfo=None) - dt.timedelta(days=7)
    return local.replace(tzinfo=zone).timestamp()


def numbers(orders, returns, cost_of, top_n=5):
    sales = margin = priced_net = 0.0
    missing, by_sku = set(), {}
    for o in orders:
        sales += order_sales(o)
        ls = lines(o)
        goods = sum(l['qty'] * l['unit_price'] for l in ls)
        disc = float(o.get('discount') or 0)
        keep = 1 - disc / goods if goods else 0.0          # the share of the goods price the customer paid
        m = order_margin(ls, cost_of)                     # only lines with a supplier price
        priced_net += m['revenue'] * keep
        margin += m['revenue'] * keep - m['cost']
        for l in ls:
            if cost_of(l['sku']) is None:
                missing.add(l['sku'])
            d = by_sku.setdefault(l['sku'], {'sku': l['sku'], 'name': BY_SKU.get(l['sku'], {}).get('name', l['sku']),
                                             'qty': 0, 'revenue': 0.0})
            d['qty'] += int(l['qty'])
            d['revenue'] += l['qty'] * l['unit_price']
    refunds = sum(float(r.get('refund') or 0) for r in returns)
    units_back = sum(float(i.get('qty') or 0) for r in returns for i in (r.get('items') or []))
    n = len(orders)
    top = sorted(by_sku.values(), key=lambda d: (-d['revenue'], -d['qty'], d['sku']))[:top_n]
    for d in top:
        d['revenue'] = round(d['revenue'], 2)
    return {
        'sales': round(sales, 2), 'orders': n, 'avg_order': round(sales / n, 2) if n else 0.0,
        'margin': round(margin, 2), 'margin_pct': round(100 * margin / priced_net, 1) if priced_net else 0.0,
        'returns': len(returns), 'units_returned': int(units_back), 'refunds': round(refunds, 2),
        'net_sales': round(sales - refunds, 2), 'top': top, 'missing_cost': sorted(missing),
    }


def build(day, as_of, s, kind='daily'):
    zone = conf.tz(s)
    start, end = _window(day, as_of, zone)
    sim = conf.SIMULATOR
    prices = sources.all_rows(sim, 'supplier_prices', end)
    cache = {}

    def cost_of(sku):
        if sku not in cache:
            cache[sku] = cost_on(prices, sku, end)
        return cache[sku]

    today = numbers(sources.rows(sim, 'orders', start, end), sources.rows(sim, 'returns', start, end), cost_of, s['top_n'])
    p0, p1 = _same_time_last_week(start, zone), _same_time_last_week(end, zone)
    last = numbers(sources.rows(sim, 'orders', p0, p1), sources.rows(sim, 'returns', p0, p1), cost_of, s['top_n'])

    low = []
    for sku, r in sources.latest_stock(end).items():
        try:
            on_hand, level = int(r.get('on_hand') or 0), int(r.get('reorder_level') or 0)
        except (TypeError, ValueError):
            continue
        if r.get('below') or on_hand < level:
            low.append({'sku': sku, 'name': BY_SKU.get(sku, {}).get('name', sku), 'on_hand': on_hand, 'level': level,
                        'order': suggested_qty(on_hand, r.get('sold_7d') or 0)})
    low.sort(key=lambda x: (x['on_hand'] - x['level'], x['sku']))

    warnings = []
    if not sources.exists(sim, 'orders'):
        warnings.append('Shop Simulator has written no orders on this server yet, so the numbers are zero.')
    if not prices:
        warnings.append('No supplier prices yet: margin is not known.')
    elif today['missing_cost']:
        warnings.append('%d item(s) have no supplier price; their cost is left out of the margin.' % len(today['missing_cost']))
    if not sources.exists(conf.STOCK_KEEPER, 'stock'):
        warnings.append('Stock Keeper has written no stock on this server yet, so reorder levels are not checked.')

    return {'kind': kind, 'day': day, 'start': start, 'end': end, 'full_day': end >= conf.day_start(conf.add_days(day, 1), zone),
            'tz': str(zone), 'today': today, 'last_week': last, 'last_week_day': conf.add_days(day, -7),
            'low': low, 'warnings': warnings, 'stock_known': sources.exists(conf.STOCK_KEEPER, 'stock')}
