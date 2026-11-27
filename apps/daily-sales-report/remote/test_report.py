"""Checks for the report, on made-up streams in a temporary folder:  python3 -m unittest test_report"""
import json
import os
import sys
import tempfile
import time
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
TMP = tempfile.mkdtemp(prefix='dsr-')
os.environ['SHOP_ROOT'] = TMP
sys.path.insert(0, HERE)

import conf  # noqa: E402
import render  # noqa: E402
import report  # noqa: E402
from _components.shop_model import sample_day, sample_prices  # noqa: E402

S = dict(conf.DEFAULTS)
ZONE = conf.tz(S)
DAY = '2026-11-20'


def write(app, name, rows):
    d = os.path.join(TMP, app, 'streams', name)
    os.makedirs(d, exist_ok=True)
    for r in rows:
        f = time.strftime('%Y%m%d', time.gmtime(r['t'])) + '.jsonl'
        with open(os.path.join(d, f), 'a') as fh:
            fh.write(json.dumps(r) + '\n')


def fill(day, seed):
    start = conf.day_start(day, ZONE)
    orders, returns = sample_day(start, seed)
    write('shop-simulator', 'orders', orders)
    write('shop-simulator', 'returns', returns)
    return orders, returns


class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        write('shop-simulator', 'supplier_prices', sample_prices(conf.day_start('2026-11-01', ZONE), 1))
        cls.orders, cls.returns = fill(DAY, 7)
        cls.prev, _ = fill(conf.add_days(DAY, -7), 8)
        end = conf.day_start(DAY, ZONE) + 86399
        write('stock-keeper', 'stock', [
            {'t': end - 50, 'sku': 'MUG-01', 'on_hand': 4, 'reorder_level': 21, 'sold_7d': 21, 'below': True},
            {'t': end - 40, 'sku': 'CND-01', 'on_hand': 40, 'reorder_level': 10, 'sold_7d': 10, 'below': False}])

    def test_full_day(self):
        rep = report.build(DAY, conf.at_time(conf.add_days(DAY, 1), (1, 0), ZONE), S)
        t = rep['today']
        self.assertTrue(rep['full_day'])
        self.assertEqual(t['orders'], len(self.orders))
        self.assertAlmostEqual(t['sales'], round(sum(o['total'] for o in self.orders), 2), places=2)
        self.assertEqual(rep['last_week']['orders'], len(self.prev))
        self.assertGreater(t['margin'], 0)
        self.assertTrue(40 < t['margin_pct'] < 75, t['margin_pct'])
        self.assertEqual(t['returns'], len(self.returns))
        self.assertEqual([x['sku'] for x in rep['low']], ['MUG-01'])
        self.assertEqual(rep['low'][0]['order'], 38)          # 14 days of sales (42) - 4 on hand
        self.assertEqual(rep['warnings'], [])

    def test_so_far_and_test_mark(self):
        noon = conf.at_time(DAY, (12, 0), ZONE)
        rep = report.build(DAY, noon, S, 'test')
        self.assertFalse(rep['full_day'])
        self.assertEqual(rep['today']['orders'], sum(1 for o in self.orders if o['t'] < noon))
        self.assertTrue(render.subject(rep).startswith('[TEST]'))
        self.assertIn('TEST REPORT', render.text(rep))
        self.assertIn('TEST REPORT', render.html(rep))

    def test_empty_server(self):
        os.environ['SHOP_ROOT'] = conf.SHOP_ROOT = tempfile.mkdtemp()
        try:
            rep = report.build(DAY, time.time(), S)
            self.assertEqual(rep['today']['orders'], 0)
            self.assertEqual(len(rep['warnings']), 3)
            render.html(rep)
        finally:
            conf.SHOP_ROOT = TMP


if __name__ == '__main__':
    unittest.main()
