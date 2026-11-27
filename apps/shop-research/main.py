"""Shop Research's backend. Read only: it studies rows the page reads from the shop's streams
(shop-simulator: orders, returns, supplier_prices; stock-keeper: stock), or a sample month when
nothing is recorded yet. Sample data only. It saves the last run under data/."""
import importlib
import json
import os
import sys
import time

import forge

if forge.dir not in sys.path:
    sys.path.insert(0, forge.dir)
from research import basket, hours, reorder, sample  # noqa: E402

_MODS = [sample, basket, hours, reorder]
_seen = {}


def _fresh():
    changed = False
    for m in _MODS:
        t = os.path.getmtime(m.__file__)
        if _seen.setdefault(m.__name__, t) != t:
            _seen[m.__name__] = t
            changed = True
    if changed:
        for m in _MODS:
            importlib.reload(m)


def _num(v, d, lo, hi):
    try:
        return min(max(float(v), lo), hi)
    except (TypeError, ValueError):
        return d


def run(args):
    """Run the three studies. args: {source: 'streams'|'sample', rows: {orders, returns, supplier_prices,
    stock}, settings: {minPairOrders, serviceLevel, lowBelow, highAbove, sampleDays}}."""
    _fresh()
    s = args.get('settings') or {}
    source = args.get('source') or 'sample'
    if source == 'sample':
        rows = sample.history(days=int(_num(s.get('sampleDays'), 56, 14, 120)))
    else:
        rows = args.get('rows') or {}
    orders = [o for o in rows.get('orders') or [] if isinstance(o, dict) and o.get('t')]
    orders.sort(key=lambda o: o['t'])
    prices = rows.get('supplier_prices') or []
    stock = rows.get('stock') or []
    if not orders:
        raise ValueError('No orders to study.')
    out = {
        'ran': time.time(), 'source': source,
        'counts': {'orders': len(orders), 'returns': len(rows.get('returns') or []),
                   'prices': len(prices), 'stock': len(stock)},
        'from': orders[0]['t'], 'to': orders[-1]['t'],
        'basket': basket.study(orders, min_orders=int(_num(s.get('minPairOrders'), 3, 2, 50))),
        'hours': hours.study(orders),
        'reorder': reorder.study(orders, prices, stock, service=_num(s.get('serviceLevel'), 95, 50, 99.9),
                                 low_below=_num(s.get('lowBelow'), 0.9, 0.1, 1),
                                 high_above=_num(s.get('highAbove'), 1.5, 1, 5)),
    }
    out['returned_share'] = round(out['counts']['returns'] / len(orders), 3)
    forge.write('data', 'last_run.json', text=json.dumps(out))
    return out


def last(args):
    try:
        return json.loads(forge.read('data', 'last_run.json', default='') or 'null')
    except ValueError:
        return None
