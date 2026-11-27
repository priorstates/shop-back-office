import unittest
from shop_model import CATALOG, BY_SKU, lines, order_sales, returned_qty, ts, sample_day, sample_prices, STREAMS


class T(unittest.TestCase):
    def test_catalog(self):
        self.assertEqual(len(CATALOG), 30)
        self.assertEqual(len(BY_SKU), 30)
        self.assertIn('orders', STREAMS)

    def test_sales(self):
        o = {'items': [{'sku': 'MUG-01', 'qty': 2, 'unit_price': 18}], 'subtotal': 36, 'discount': 3.6,
             'shipping': 6.95, 'total': 39.35}
        self.assertEqual(order_sales(o), 39.35)
        self.assertEqual(order_sales(o, include_shipping=False), 32.4)
        self.assertEqual(order_sales({'items': [{'sku': 'MUG-01', 'qty': 1}]}), 18.0)
        self.assertEqual(lines({'items': [{'sku': 'X', 'qty': 0}]}), [])

    def test_returns_ts(self):
        self.assertEqual(returned_qty({'items': [{'sku': 'A', 'qty': 1}, {'sku': 'A', 'qty': 2}]}), {'A': 3})
        self.assertEqual(ts({'t': 1700000000000}), 1700000000.0)
        self.assertEqual(ts({'t': 1700000000}), 1700000000.0)

    def test_sample(self):
        o, r = sample_day(86400 * 20000, 1)
        self.assertTrue(len(o) > 5)
        self.assertTrue(all(86400 * 20000 <= x['t'] < 86400 * 20001 for x in o))
        self.assertEqual(sample_day(86400 * 20000, 1), (o, r))
        self.assertTrue(len(sample_prices(0, 1)) >= 60)


if __name__ == '__main__':
    unittest.main()
