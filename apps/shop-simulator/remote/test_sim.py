"""Checks of the simulator on made-up data (no files written): python3 test_sim.py"""
import os
import random
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (HERE, os.path.dirname(HERE)):
    if os.path.isdir(os.path.join(p, '_components')):
        sys.path.insert(0, p)
sys.path.insert(0, HERE)
import backfill  # noqa: E402
import nytime  # noqa: E402
import warehouse  # noqa: E402
import shopsim  # noqa: E402

CFG = {'orders_per_day': 120, 'return_rate': 0.03, 'repeat_share': 0.35}
START = 1793851200.0     # 2026-11-05 00:00 New York


class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = []
        cls.lowest = 0
        stand = backfill.Stand()

        def emit(st, r, at):
            cls.rows.append((st, r, at))
            stand.see(st, r, at)
        s = shopsim.empty_state(START)
        cls.sim = shopsim.Sim(s, random.Random(7), emit)
        cls.sim.advance(600, CFG)
        cls.opening = dict(s['opening'])
        cls.sim.take_alert({'sku': 'MUG-01', 'suggested_qty': 40, 'supplier': 'Coastal Supply Co.'})
        cls.sim.take_alert({'sku': 'MUG-01', 'suggested_qty': 40})            # already on order: ignored
        cls.first_po = s['pos'][0]['po_id']
        for _ in range(60 * 24):                                              # 60 days, restocked by the rule
            cls.sim.advance(3600, CFG)
            for a in stand.alerts(s['sim_t'], cls.sim):
                cls.sim.take_alert(a)
            cls.lowest = min(cls.lowest, min(s['stock'].values()))
        cls.stand = stand
        cls.by = {}
        for st, r, at in cls.rows:
            cls.by.setdefault(st, []).append((r, at))

    def test_volume(self):
        n = len(self.by['orders']) / 60.0
        self.assertTrue(100 < n < 140, n)

    def test_peaks(self):
        h = [0] * 24
        for r, at in self.by['orders']:
            h[nytime.hour(at)] += 1
        self.assertGreater(h[12] + h[13], 4 * (h[3] + h[4]))
        self.assertGreater(h[20], 2 * h[16] * 0.9)

    def test_money(self):
        for r, _ in self.by['orders']:
            self.assertTrue(r['email'].endswith('@example.test'))
            goods = round(r['subtotal'] - r['discount'], 2)
            self.assertEqual(r['shipping'], 0.0 if goods >= 75 else 6.95)
            self.assertAlmostEqual(r['total'], goods + r['shipping'], places=2)

    def test_returns_and_repeats(self):
        n = len(self.by['orders'])
        rate = len(self.by['returns']) / float(n)
        self.assertTrue(0.01 < rate < 0.06, rate)
        ids = [r['customer_id'] for r, _ in self.by['orders']]
        self.assertTrue(0.25 < 1 - len(set(ids)) / float(n) < 0.45)
        self.assertTrue(any(r['bundle'] for r, _ in self.by['orders']))

    def test_flow(self):
        seq = {}
        for r, at in self.by['order_events']:
            seq.setdefault(r['order_id'], []).append(r['status'])
        done = [s for s in seq.values() if len(s) >= 4]
        self.assertTrue(done)
        for s in done:
            self.assertEqual(s[:4], ['new', 'packed', 'shipped', 'delivered'])

    def test_delivery(self):
        r, at = next((r, at) for r, at in self.by['deliveries'] if r['po_id'] == self.first_po)
        self.assertEqual((r['supplier'], r['items'][0]['qty']), ('Coastal Supply Co.', 40))
        self.assertTrue(4 * 86400 < at - START < 7 * 86400)

    def test_shelf(self):
        """Never below zero; on hand = opening - sold + returned + delivered; few items need an order not placed."""
        self.assertGreaterEqual(self.lowest, 0)
        move = dict(self.opening)
        for st, sign in (('orders', -1), ('returns', 1), ('deliveries', 1)):
            for r, _ in self.by.get(st, []):
                for i in r['items']:
                    move[i['sku']] += sign * i['qty']
        self.assertEqual(move, self.sim.s['stock'])
        self.assertLessEqual(len(self.stand.alerts(self.sim.s['sim_t'], self.sim)), 3)
        self.assertLess(self.sim.s.get('lost', 0) + self.sim.s.get('short', 0), len(self.by['orders']) * 0.02)
        self.assertGreater(len(self.by['deliveries']), 20)                 # restocked through the 60 days

    def test_rule(self):
        level, below, qty = warehouse.rule(on_hand=100, on_order=0, sold_7d=70, lead_days=14)
        self.assertEqual((level, below, qty), (210, True, 250))           # 10/day x (14+7); up to 10 x (14+21)
        self.assertEqual(warehouse.rule(150, 80, 70, 14)[1], False)       # counts what is on order

    def test_prices_drift(self):
        drifted = [r for r, at in self.by['supplier_prices'] if (at - START) % 86400]
        self.assertTrue(drifted)


if __name__ == '__main__':
    unittest.main()
