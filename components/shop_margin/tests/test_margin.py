import unittest
from .. import (latest_prices, cheapest, cost_on, reorder_level,
                suggested_qty, line_margin, order_margin)

P = [
    {'supplier': 'A', 'sku': 'MUG1', 'unit_cost': 4.0, 'lead_days': 5, 't': 100},
    {'supplier': 'B', 'sku': 'MUG1', 'unit_cost': 3.5, 'lead_days': 7, 't': 100},
    {'supplier': 'B', 'sku': 'MUG1', 'unit_cost': 4.5, 'lead_days': 7, 't': 200},
    {'supplier': 'C', 'sku': 'MUG1', 'unit_cost': 4.0, 'lead_days': 2, 't': 150},
    {'supplier': 'A', 'sku': 'CAN1', 'unit_cost': 'x'},
]


class T(unittest.TestCase):
    def test_latest(self):
        self.assertEqual(latest_prices(P)[('B', 'MUG1')]['unit_cost'], 4.5)
        self.assertEqual(latest_prices(P, until=150)[('B', 'MUG1')]['unit_cost'], 3.5)
        self.assertNotIn(('A', 'CAN1'), latest_prices(P))

    def test_cheapest_tie_shorter_lead(self):
        c = cheapest(P, 'MUG1')
        self.assertEqual((c['supplier'], c['unit_cost']), ('C', 4.0))
        self.assertIsNone(cheapest(P, 'NOPE'))

    def test_cost_on(self):
        self.assertEqual(cost_on(P, 'MUG1', 120), 3.5)
        self.assertEqual(cost_on(P, 'MUG1', 250), 4.0)
        self.assertIsNone(cost_on(P, 'MUG1', 50))

    def test_levels(self):
        self.assertEqual(reorder_level(14), 14)
        self.assertEqual(reorder_level(10, days=3), 5)
        self.assertEqual(reorder_level(0), 0)
        self.assertEqual(suggested_qty(3, 14), 25)
        self.assertEqual(suggested_qty(3, 14, pack=6), 30)
        self.assertEqual(suggested_qty(40, 14), 0)

    def test_margin(self):
        m = line_margin(3, 10, 4)
        self.assertEqual((m['revenue'], m['cost'], m['margin'], m['pct']), (30.0, 12.0, 18.0, 60.0))
        o = order_margin([{'sku': 'MUG1', 'qty': 2, 'unit_price': 10},
                          {'sku': 'X', 'qty': 1, 'unit_price': 5}],
                         lambda s: 4.0 if s == 'MUG1' else None)
        self.assertEqual(o['margin'], 12.0)
        self.assertEqual(line_margin(0, 0, 0)['pct'], 0.0)


if __name__ == '__main__':
    unittest.main()
