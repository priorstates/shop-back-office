"""Study 1: what sells together. Support, confidence and lift for pairs; named bundles."""
from collections import Counter
from itertools import combinations

from _components.shop_model import BY_SKU, lines


def study(orders, min_orders=3, top=10):
    baskets = []
    bundles = Counter()
    for o in orders:
        skus = sorted({ln['sku'] for ln in lines(o)})
        if skus:
            baskets.append(skus)
        b = o.get('bundle')
        if b and b is not True:
            bundles[str(b)] += 1
        elif b is True:
            bundles['(bundle)'] += 1
    n = len(baskets)
    item = Counter(s for b in baskets for s in b)
    pair = Counter(p for b in baskets for p in combinations(b, 2))
    multi = sum(1 for b in baskets if len(b) > 1)
    rows = []
    for (a, b), k in pair.items():
        if k < min_orders:
            continue
        lift = k * n / (item[a] * item[b])
        rows.append({'a': a, 'b': b, 'a_name': _name(a), 'b_name': _name(b), 'orders': k,
                     'support': round(k / n, 4), 'conf_ab': round(k / item[a], 3),
                     'conf_ba': round(k / item[b], 3), 'lift': round(lift, 2)})
    rows.sort(key=lambda r: (-r['lift'], -r['orders'], r['a'], r['b']))
    strong = [r for r in rows if r['lift'] >= 1.5]
    trios = Counter(t for b in baskets if len(b) >= 3 for t in combinations(b, 3))
    top_trios = [{'skus': list(t), 'names': [_name(s) for s in t], 'orders': k}
                 for t, k in trios.most_common(3) if k >= 2]
    return {'orders': n, 'multi': multi, 'multi_share': round(multi / n, 3) if n else 0,
            'pairs_seen': len(pair), 'pairs_tested': len(rows), 'strong': len(strong),
            'min_orders': min_orders, 'top': rows[:top], 'trios': top_trios,
            'bundles': [{'name': k, 'orders': v} for k, v in bundles.most_common()],
            'bundle_orders': sum(bundles.values())}


def _name(sku):
    return (BY_SKU.get(sku) or {}).get('name', sku)
