"""The warehouse shelf and the reorder rule (sample data only).

The shelf never goes below zero: an order takes only what is there (the customer takes fewer, picks another item of
the same kind, or leaves that line out). The reorder rule is the Stock Keeper's, so the history written before it ran
looks like the shop it then keeps:

    daily     = units sold in the last 7 days / 7
    level     = daily x (supplier lead days + SAFETY_DAYS), at least MIN_LEVEL
    position  = on hand + already on order
    reorder   when position < level, for enough that once it arrives the shelf holds
              SAFETY_DAYS + COVER_DAYS of sales: qty = daily x (lead + SAFETY + COVER) - position
"""
import math
import random

SAFETY_DAYS, COVER_DAYS, MIN_LEVEL = 7, 14, 3
OPEN_DAYS = 35            # opening stock: about five weeks of expected sales per item


def rule(on_hand, on_order, sold_7d, lead_days):
    """(level, below, qty): the reorder level, whether an order is needed now, and how much."""
    daily = max(0.0, float(sold_7d)) / 7.0
    level = max(MIN_LEVEL, int(math.ceil(daily * (lead_days + SAFETY_DAYS) - 1e-9)))
    position = on_hand + on_order
    below = position < level
    target = int(math.ceil(daily * (lead_days + SAFETY_DAYS + COVER_DAYS) - 1e-9))
    qty = max(MIN_LEVEL, target - position) if below else 0
    return level, below, qty


_UPO = {}


def units_per_order(sim_cls):
    """Expected units of each item per order, from the shop's own basket rules (sampled once, fixed seed)."""
    if not _UPO:
        probe = sim_cls({}, random.Random(20261127), None)
        n = 6000
        for _ in range(n):
            items, _b = probe.basket()
            for i in items:
                _UPO[i['sku']] = _UPO.get(i['sku'], 0) + i['qty'] / float(n)
    return _UPO


def opening(sim_cls, skus, orders_per_day):
    upo = units_per_order(sim_cls)
    return {s: int(math.ceil(upo.get(s, 0) * orders_per_day * OPEN_DAYS)) + 5 for s in skus}


def fit(items, stock, category_of, rng):
    """The lines of an order as the shelf allows; takes them off the shelf. [] when nothing could be had."""
    out = []
    for i in items:
        sku, q = i['sku'], i['qty']
        have = stock.get(sku, 0)
        if have <= 0:
            if rng.random() >= 0.6:                       # the customer leaves this one out
                continue
            taken = {x['sku'] for x in items} | {x['sku'] for x in out}
            alts = [s for s, n in stock.items()
                    if n > 0 and s not in taken and category_of(s) == category_of(sku)]
            if not alts:
                continue
            sku = rng.choice(sorted(alts))                # the customer picks another of the same kind
            have = stock[sku]
            i = dict(i, sku=sku, unit_price=None)
        q = min(q, have)
        stock[sku] = have - q
        out.append({'sku': sku, 'qty': q, 'unit_price': i['unit_price']})
    return out
