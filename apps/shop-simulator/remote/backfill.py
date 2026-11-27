"""Fill in the shop's past before it goes live: the last N days, under the same rules as live, written with their
real past times. Run once, only while the orders stream is empty (simulator.py decides that).

Restocks: in the past there was no Stock Keeper to raise reorder alerts, so this plays its rule (warehouse.rule,
the same as the Stock Keeper's): reorder when on hand + on order falls below sales over the lead time plus 7 days,
for enough to hold 7 + 14 days of sales once it arrives. The supplier delivers after its lead time, as for a live
alert. The shelf (on hand) is the simulator's own, which never goes below zero.
"""
import shopsim
import warehouse


class Stand:
    """The Stock Keeper's rule, played over the past only."""

    def __init__(self):
        self.sold = []                                    # (at, sku, qty)

    def see(self, stream, row, at):
        if stream == 'orders':
            for i in row['items']:
                self.sold.append((at, i['sku'], i['qty']))

    def alerts(self, now, sim):
        self.sold = [x for x in self.sold if x[0] > now - 7 * 86400]
        week = {}
        for _, sku, q in self.sold:
            week[sku] = week.get(sku, 0) + q
        out = []
        for sku in shopsim.SKUS:
            sup = sim.cheapest(sku)
            lead = shopsim.SUPPLIERS[sup]['lead_days']
            on_hand = sim.s['stock'].get(sku, 0)
            level, below, qty = warehouse.rule(on_hand, sim.on_order(sku), week.get(sku, 0), lead)
            if below:
                out.append({'sku': sku, 'on_hand': on_hand, 'reorder_level': level, 'suggested_qty': qty,
                            'supplier': sup})
        return out


def run(state, rng, emit, cfg, now, days=30, progress=None):
    """Play days of the past up to now. Returns the number of orders made."""
    stand = Stand()

    def both(stream, row, at):
        stand.see(stream, row, at)
        emit(stream, row, at)

    s = state
    s['sim_t'] = now - days * 86400
    sim = shopsim.Sim(s, rng, both)
    sim.init_prices()
    step = 3600.0
    while s['sim_t'] < now:
        dt = min(step, now - s['sim_t'])
        sim.advance(dt, cfg)
        for a in stand.alerts(s['sim_t'], sim):            # each hour, as the Stock Keeper checks all the time
            sim.take_alert(a)
        if progress and int(s['sim_t']) % 86400 < step:
            progress(days - int((now - s['sim_t']) // 86400))
    s['sim_t'] = now
    s['backfilled'] = {'days': days, 'until': now, 'orders': s['orders_total']}
    return s['orders_total']
