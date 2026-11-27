"""python3 test_keeper.py: a made-up Shop Simulator folder, a week of sample orders, and the keeper over it."""
import json
import math
import os
import shutil
import tempfile
import time
import unittest

import conf
from keeper import Keeper
from _components.shop_model import sample_day, sample_prices

DAY = 86400


def put(sim, name, rows):
    d = os.path.join(sim, 'streams', name)
    os.makedirs(d, exist_ok=True)
    for r in rows:
        f = os.path.join(d, time.strftime('%Y%m%d', time.gmtime(r['t'])) + '.jsonl')
        with open(f, 'a') as fh:
            fh.write(json.dumps(r) + '\n')


class Out:
    def __init__(self):
        self.rows = {}

    def __call__(self, name, row, t=None, keep_days=7):
        self.rows.setdefault(name, []).append(dict(row, t=t or time.time()))


class TestKeeper(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp()
        self.sim = os.path.join(self.tmp, 'shop-simulator')
        self.out = Out()
        self.now = time.time()
        self.start = int(self.now // DAY - 6) * DAY

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def keeper(self):
        return Keeper(os.path.join(self.tmp, 'k.db'), self.sim, self.out)

    def test_opening_from_catalog(self):
        k = self.keeper()
        put(self.sim, 'catalog', [{'t': self.now, 'sku': 'MUG-01', 'name': 'Stoneware Mug, Sand', 'price': 18,
                                   'opening_stock': 25}])
        items, _ = k.tick(self.now)
        mug = next(i for i in items if i['sku'] == 'MUG-01')
        self.assertEqual(len(items), 30)
        self.assertEqual(mug['on_hand'], 25)
        self.assertEqual(next(i for i in items if i['sku'] == 'MUG-02')['on_hand'], conf.DEFAULTS['opening_stock'])

    def test_week_of_orders(self):
        orders, returns = [], []
        for d in range(7):
            o, r = sample_day(self.start + d * DAY, seed=d)
            orders += [x for x in o if x['t'] <= self.now]
            returns += [x for x in r if x['t'] <= self.now]
        put(self.sim, 'supplier_prices', sample_prices(self.start, 1))
        put(self.sim, 'orders', orders)
        put(self.sim, 'returns', returns)
        k = self.keeper()
        items, raised = k.tick(self.now)
        by = {i['sku']: i for i in items}
        # on hand = opening - sold + returned, item by item
        for sku, it in by.items():
            sold = sum(l['qty'] for o in orders for l in o['items'] if l['sku'] == sku)
            back = sum(l['qty'] for r in returns for l in r['items'] if l['sku'] == sku)
            self.assertEqual(it['on_hand'], 40 - sold + back, sku)
            self.assertEqual(it['sold_7d'], sold, sku)
            # sales over the lead time + 7 days; below counts what is on order
            self.assertEqual(it['reorder_level'], max(3, math.ceil(sold / 7 * (it['lead_days'] + 7) - 1e-9)))
            self.assertEqual(it['below'], it['on_hand'] + it['on_order'] < it['reorder_level'])
        # every item that was below got an alert, and the stock rows already count it as on order
        self.assertTrue(raised)
        self.assertEqual([i['sku'] for i in items if i['below']], [])
        self.assertEqual(sorted(a['sku'] for a in raised), sorted(i['sku'] for i in items if i['on_order']))
        for a in raised:
            rate = by[a['sku']]['sold_7d'] / 7
            # once it arrives: 7 days' reserve + 14 days of sales left after the lead time
            self.assertGreaterEqual(a['on_hand'] + a['suggested_qty'], rate * (a['lead_days'] + 21) - 1e-6)
            self.assertLess(a['on_hand'] + a['suggested_qty'] - 1, max(rate * (a['lead_days'] + 21), 3))
        # after the alert the item counts as on order, so it is no longer below
        items_b, _ = k.tick(self.now + 0.5)
        for a in raised:
            got = next(i for i in items_b if i['sku'] == a['sku'])
            self.assertEqual(got['on_order'], a['suggested_qty'])
            self.assertFalse(got['below'])
        # streams: one stock row per item, a ledger row per movement, alerts once
        self.assertEqual(len(self.out.rows['stock']), 30)
        n_moves = len(self.out.rows['ledger'])
        self.assertEqual(n_moves, 30 + sum(len({l['sku'] for l in o['items']}) for o in orders)
                         + sum(len(r['items']) for r in returns))
        # a second pass reads nothing new and raises nothing again
        _, again = k.tick(self.now + 1)
        self.assertEqual(again, [])
        self.assertEqual(len(self.out.rows['ledger']), n_moves)
        # a restart neither repeats nor skips
        k2 = self.keeper()
        items2, again = k2.tick(self.now + 2)
        self.assertEqual(again, [])
        self.assertEqual({i['sku']: i['on_hand'] for i in items2}, {s: i['on_hand'] for s, i in by.items()})
        # a delivery books stock in and closes the alert
        if raised:
            a = raised[0]
            put(self.sim, 'deliveries', [{'t': self.now + 3, 'po_id': 'PO-1', 'supplier': a['supplier'],
                                          'items': [{'sku': a['sku'], 'qty': a['suggested_qty'], 'unit_cost': 5}]}])
            items3, _ = k2.tick(self.now + 3)
            got = next(i for i in items3 if i['sku'] == a['sku'])
            self.assertEqual(got['on_hand'], a['on_hand'] + a['suggested_qty'])
            self.assertFalse(got['below'])

    def test_partial_line_waits(self):
        d = os.path.join(self.sim, 'streams', 'orders')
        os.makedirs(d)
        f = os.path.join(d, time.strftime('%Y%m%d', time.gmtime(self.now)) + '.jsonl')
        row = json.dumps({'t': self.now, 'order_id': 'X1', 'items': [{'sku': 'MUG-01', 'qty': 2, 'unit_price': 18}]})
        with open(f, 'w') as fh:
            fh.write(row[:20])
        k = self.keeper()
        k.tick(self.now)
        with open(f, 'a') as fh:
            fh.write(row[20:] + '\n')
        items, _ = k.tick(self.now)
        self.assertEqual(next(i for i in items if i['sku'] == 'MUG-01')['on_hand'], 38)


if __name__ == '__main__':
    unittest.main()
