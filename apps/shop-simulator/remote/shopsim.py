"""Harbor & Pine shop simulator: customers, orders, the warehouse, returns and suppliers (sample data only).

Pure logic: Sim(state, rng, emit) keeps everything in one JSON-able dict; emit(stream, row) writes a row.
Time is simulated unix seconds (state['sim_t']); simulator.py moves it on.
"""
import math

import nytime
import warehouse
from _components.shop_model import CATALOG, BY_SKU

SKUS = [p['sku'] for p in CATALOG]
# Three sample suppliers; every one carries every product, at its own price level and lead time.
SUPPLIERS = {'Northwind Goods': {'level': 1.00, 'lead_days': 9},
             'Coastal Supply Co.': {'level': 1.07, 'lead_days': 5},
             'Pinecrest Wholesale': {'level': 0.93, 'lead_days': 14}}
COST_SHARE = {'Mugs': 0.38, 'Candles': 0.33, 'Linen': 0.42, 'Plants': 0.45}
BUNDLES = [('Morning Ritual', ['MUG-01', 'CND-01']), ('Cozy Evening', ['MUG-03', 'CND-02', 'LIN-04']),
           ('Table Set', ['LIN-01', 'LIN-03']), ('Green Start', ['PLT-03', 'PLT-06']),
           ('Kitchen Gift', ['LIN-02', 'LIN-07', 'MUG-02'])]
BUNDLE_PCT, THANKS_PCT = 10, 10
SHIP_FLAT, FREE_OVER = 6.95, 75.0
# Share of a day's orders by New York hour: quiet at night, peaks at lunch (12-14) and evening (19-22).
HOURLY = [0.5, 0.3, 0.2, 0.15, 0.15, 0.3, 0.6, 1.0, 1.4, 1.6, 1.8, 2.2, 3.4, 3.4, 2.0, 1.6, 1.5, 1.6, 2.2,
          3.6, 3.9, 3.8, 3.0, 1.2]
_HSUM = sum(HOURLY)
REASONS = ['arrived damaged', 'not as pictured', 'changed my mind', 'colour not right', 'gift not needed']
FIRST = ['Ava', 'Ben', 'Cora', 'Dev', 'Elle', 'Finn', 'Gia', 'Hal', 'Iris', 'Jude', 'Kai', 'Lena', 'Milo',
         'Nora', 'Owen', 'Pia', 'Quinn', 'Rosa', 'Sam', 'Tess', 'Uma', 'Vic', 'Wren', 'Zoe']
LAST = ['Reed', 'Stone', 'Marsh', 'Vale', 'Brook', 'Hart', 'Wells', 'Frost', 'Lane', 'Shaw', 'Moss', 'Pike',
        'Fox', 'Hale', 'Ward', 'Cole']
# Cheaper things sell more often.
_POP = [1.0 / math.sqrt(BY_SKU[s]['price']) for s in SKUS]


def money(x):
    return round(x + 1e-9, 2)


def empty_state(t):
    return {'sim_t': t, 'next_order': 1, 'next_po': 1, 'customers': [], 'open': {}, 'events': [],
            'prices': {}, 'pos': [], 'recent': [], 'day': '', 'hour': -1, 'orders_total': 0,
            'stock': {}, 'opening': {}, 'lost': 0, 'short': 0}


class Sim:
    def __init__(self, state, rng, emit):
        self.s, self.r, self.emit = state, rng, emit

    # ---- clock ----
    def advance(self, dt, cfg):
        """Move the simulated clock dt seconds on, doing all that happens in between."""
        t0 = self.s['sim_t']
        t1 = t0 + dt
        self.init_stock(cfg)
        self._daily(t0)
        times = []
        step = 600.0                                     # rate is per hour of day; walk in 10-minute pieces
        a = t0
        while a < t1:
            b = min(t1, a + step)
            lam = self.rate(a, cfg['orders_per_day']) * (b - a)
            times += [a + self.r.random() * (b - a) for _ in range(self._poisson(lam))]
            a = b
        for t in sorted(times):
            self._run_events(t)
            self.order(t, cfg)
        self._run_events(t1)
        self.s['sim_t'] = t1
        self._hourly(t1)
        self._daily(t1)
        self.s['recent'] = [x for x in self.s['recent'] if x > t1 - 3600]

    def rate(self, t, per_day):
        return per_day * HOURLY[nytime.hour(t)] / _HSUM / 3600.0

    def _poisson(self, lam):
        if lam <= 0:
            return 0
        if lam > 30:
            return max(0, int(round(self.r.gauss(lam, math.sqrt(lam)))))
        k, p, lim = 0, 1.0, math.exp(-lam)
        while True:
            p *= self.r.random()
            if p <= lim:
                return k
            k += 1

    # ---- customers and orders ----
    def customer(self, repeat_share):
        cs = self.s['customers']
        if cs and self.r.random() < repeat_share:
            c = self.r.choices(cs, weights=[1 + c['orders'] for c in cs])[0]
        else:
            f, l = self.r.choice(FIRST), self.r.choice(LAST)
            n = len(cs) + 1
            c = {'customer_id': 'C%05d' % n, 'name': f + ' ' + l,
                 'email': '%s.%s%d@example.test' % (f.lower(), l.lower(), n), 'orders': 0}
            cs.append(c)
        return c

    def basket(self):
        if self.r.random() < 0.14:
            name, skus = self.r.choice(BUNDLES)
            items = [{'sku': s, 'qty': 1, 'unit_price': BY_SKU[s]['price']} for s in skus]
            if self.r.random() < 0.25:
                extra = self.r.choices(SKUS, weights=_POP)[0]
                if extra not in skus:
                    items.append({'sku': extra, 'qty': 1, 'unit_price': BY_SKU[extra]['price']})
            return items, name
        n = self.r.choices([1, 2, 3], weights=[55, 32, 13])[0]
        picked = []
        while len(picked) < n:
            s = self.r.choices(SKUS, weights=_POP)[0]
            if s not in picked:
                picked.append(s)
        items = []
        for s in picked:
            q = self.r.choices([1, 2, 3, 4], weights=[78, 16, 4, 2])[0]
            items.append({'sku': s, 'qty': q, 'unit_price': BY_SKU[s]['price']})
        return items, ''

    def order(self, t, cfg):
        want, bundle = self.basket()
        stock = self.s['stock']
        if bundle and any(stock.get(i['sku'], 0) < i['qty'] for i in want):
            bundle = ''                                      # the bundle is not all there: no bundle price
        items = warehouse.fit(want, stock, lambda s: BY_SKU[s]['category'], self.r)
        for i in items:
            if i['unit_price'] is None:
                i['unit_price'] = BY_SKU[i['sku']]['price']
        if not items:                                        # nothing they wanted was there: no order
            self.s['lost'] = self.s.get('lost', 0) + 1
            return None
        if len(items) < len(want) or any(a['qty'] < b['qty'] or a['sku'] != b['sku'] for a, b in zip(items, want)):
            self.s['short'] = self.s.get('short', 0) + 1
        c = self.customer(cfg['repeat_share'])
        subtotal = money(sum(i['qty'] * i['unit_price'] for i in items))
        code, discount = '', 0.0
        if bundle:
            skus = dict(BUNDLES)[bundle]
            code = 'BUNDLE10'
            discount = money(sum(i['unit_price'] for i in items if i['sku'] in skus) * BUNDLE_PCT / 100)
        elif c['orders'] > 0 and self.r.random() < 0.3:        # came back with the thank-you code
            code, discount = 'THANKS10', money(subtotal * THANKS_PCT / 100)
        goods = money(subtotal - discount)
        shipping = 0.0 if goods >= FREE_OVER else SHIP_FLAT
        oid = 'HP-%06d' % self.s['next_order']
        self.s['next_order'] += 1
        c['orders'] += 1
        row = {'order_id': oid, 'customer_id': c['customer_id'], 'customer_name': c['name'], 'email': c['email'],
               'items': items, 'bundle': bundle, 'subtotal': subtotal, 'discount_code': code,
               'discount': discount, 'shipping': shipping, 'total': money(goods + shipping)}
        self.emit('orders', row, t)
        self.emit('order_events', {'order_id': oid, 'status': 'new'}, t)
        self.s['open'][oid] = {'items': items, 'subtotal': subtotal, 'discount': discount,
                               'return_rate': cfg['return_rate']}
        self._at(self.work_time(t + self.r.uniform(1, 5) * 3600), oid, 'packed')
        self.s['recent'].append(t)
        self.s['orders_total'] += 1
        return row

    # ---- warehouse ----
    def work_time(self, t):
        """t if the warehouse is open then (8:00-18:00 New York), else the next opening plus a little."""
        if 8 <= nytime.hour(t) < 18:
            return t
        nxt = nytime.at_local(t, 8)
        if nxt <= t:
            nxt = nytime.at_local(t + 86400, 8)
        return nxt + self.r.uniform(0, 2) * 3600

    def _at(self, due, oid, status):
        self.s['events'].append([due, oid, status])

    def _run_events(self, upto):
        ev = self.s['events']
        due = sorted((e for e in ev if e[0] <= upto), key=lambda e: e[0])
        if not due:
            return
        self.s['events'] = [e for e in ev if e[0] > upto]
        for t, oid, status in due:
            o = self.s['open'].get(oid)
            if o is None:
                continue
            if status == 'returned':
                self._return(t, oid, o)
                continue
            self.emit('order_events', {'order_id': oid, 'status': status}, t)
            if status == 'packed':
                self._at(self.work_time(t + self.r.uniform(1, 6) * 3600), oid, 'shipped')
            elif status == 'shipped':
                d = t + self.r.randint(2, 5) * 86400
                self._at(nytime.at_local(d, 9) + self.r.uniform(0, 10) * 3600, oid, 'delivered')
            elif status == 'delivered':
                if self.r.random() < o.get('return_rate', 0.03):
                    self._at(t + self.r.uniform(2, 14) * 86400, oid, 'returned')
                else:
                    del self.s['open'][oid]

    def _return(self, t, oid, o):
        line = self.r.choice(o['items'])
        qty = line['qty'] if self.r.random() < 0.6 else self.r.randint(1, line['qty'])
        share = o['discount'] / o['subtotal'] if o['subtotal'] else 0
        refund = money(qty * line['unit_price'] * (1 - share))
        self.emit('returns', {'order_id': oid, 'items': [{'sku': line['sku'], 'qty': qty}], 'refund': refund,
                              'reason': self.r.choice(REASONS)}, t)
        self.s['stock'][line['sku']] = self.s['stock'].get(line['sku'], 0) + qty     # back on the shelf
        self.emit('order_events', {'order_id': oid, 'status': 'returned'}, t)
        del self.s['open'][oid]

    # ---- the shelf ----
    def init_stock(self, cfg):
        """Opening stock, once: about five weeks of expected sales per item (the catalog carries it)."""
        if self.s.get('opening'):
            return
        self.s['opening'] = warehouse.opening(Sim, SKUS, cfg['orders_per_day'])
        self.s['stock'] = dict(self.s['opening'])

    def on_order(self, sku):
        return sum(i['qty'] for po in self.s['pos'] for i in po['items'] if i['sku'] == sku)

    # ---- suppliers ----
    def init_prices(self):
        for sup, info in SUPPLIERS.items():
            p = self.s['prices'].setdefault(sup, {})
            for sku in SKUS:
                if sku not in p:
                    prod = BY_SKU[sku]
                    p[sku] = money(prod['price'] * COST_SHARE.get(prod['category'], 0.4) * info['level']
                                   * self.r.uniform(0.95, 1.05))

    def price_row(self, sup, sku):
        return {'supplier': sup, 'sku': sku, 'unit_cost': self.s['prices'][sup][sku],
                'lead_days': SUPPLIERS[sup]['lead_days']}

    def _hourly(self, t):
        h = int(t // 3600)
        last = self.s['hour']
        self.s['hour'] = h
        if last < 0:
            return
        for hh in range(max(last + 1, h - 48), h + 1):           # each simulated hour passed: a price may drift
            for sup in SUPPLIERS:
                if self.r.random() < 0.03:
                    for sku in self.r.sample(SKUS, self.r.randint(1, 3)):
                        retail = BY_SKU[sku]['price']
                        old = self.s['prices'][sup][sku]
                        new = money(min(retail * 0.7, max(retail * 0.22, old * (1 + self.r.uniform(-0.03, 0.06)))))
                        if new != old:
                            self.s['prices'][sup][sku] = new
                            self.emit('supplier_prices', self.price_row(sup, sku), hh * 3600.0)
        self._deliver(t)

    def _daily(self, t):
        """Once a New York day (and on the first run): the whole catalog and price list."""
        d = nytime.day(t)
        if d == self.s['day']:
            return
        self.s['day'] = d
        self.init_prices()
        for p in CATALOG:
            self.emit('catalog', {'sku': p['sku'], 'name': p['name'], 'category': p['category'],
                                  'price': p['price'], 'active': p.get('active', True),
                                  'opening_stock': self.s['opening'].get(p['sku'], 0)}, t)
        for sup in SUPPLIERS:
            for sku in SKUS:
                self.emit('supplier_prices', self.price_row(sup, sku), t)

    def cheapest(self, sku):
        return min(SUPPLIERS, key=lambda s: self.s['prices'][s][sku])

    def take_alert(self, a):
        """A Stock Keeper reorder alert: the supplier ships after its lead time (once per item at a time)."""
        sku = (a or {}).get('sku')
        if sku not in BY_SKU or any(sku in [i['sku'] for i in po['items']] for po in self.s['pos']):
            return None
        try:
            qty = int(round(float(a.get('suggested_qty') or 0)))
        except (TypeError, ValueError):
            qty = 0
        qty = min(1000, max(5, qty))
        self.init_prices()
        sup = a.get('supplier') if a.get('supplier') in SUPPLIERS else self.cheapest(sku)
        t = self.s['sim_t']
        po = {'po_id': 'PO-%05d' % self.s['next_po'], 'supplier': sup, 'placed': t,
              'due': t + SUPPLIERS[sup]['lead_days'] * 86400 * self.r.uniform(0.9, 1.15),
              'items': [{'sku': sku, 'qty': qty, 'unit_cost': self.s['prices'][sup][sku]}]}
        self.s['next_po'] += 1
        self.s['pos'].append(po)
        return po

    def _deliver(self, t):
        keep = []
        for po in self.s['pos']:
            if po['due'] <= t:
                for i in po['items']:
                    self.s['stock'][i['sku']] = self.s['stock'].get(i['sku'], 0) + i['qty']
                self.emit('deliveries', {'po_id': po['po_id'], 'supplier': po['supplier'], 'items': po['items']},
                          po['due'])
            else:
                keep.append(po)
        self.s['pos'] = keep

    def orders_per_hour(self):
        return len(self.s['recent'])
