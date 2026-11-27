"""Stock Keeper: the service.

Reads the Shop Simulator's catalog, supplier_prices, orders, returns and deliveries streams on this machine and
keeps the stock ledger (data/keeper.db). Writes the streams stock (every minute), reorder_alerts and ledger, and
its heartbeat status/keeper.json every second. Sample data only: it sends nothing anywhere.

    python3 keeper.py           run
    python3 keeper.py --once    one pass, print the stock, write no streams
"""
import os
import signal
import sys
import time

os.chdir(os.path.dirname(os.path.abspath(__file__)))
import conf
import feed
from ledger import Ledger, open_db

try:
    import studio_stream
except Exception:
    studio_stream = None

SOURCES = ('catalog', 'supplier_prices', 'deliveries', 'orders', 'returns')


def log(msg):
    print(time.strftime('%Y-%m-%d %H:%M:%S', time.gmtime()) + 'Z ' + msg, flush=True)


class Keeper:
    def __init__(self, db_path=conf.DB, sim_dir=conf.SIM_DIR, write=None):
        self.db = open_db(db_path)
        self.sim = sim_dir
        self.led = Ledger(self.db)
        self.write = write                    # write(stream, row, t=None, keep_days=7)
        self.last_stock = 0
        self.last_work = time.time()
        self.newest = 0                       # t of the newest source row read
        self.read_today = 0
        self.error = ''
        self.behind = False
        s = conf.settings()
        self.db.execute('BEGIN')
        if not self.db.execute('SELECT COUNT(*) FROM items').fetchone()[0]:
            self.led.seed(s, time.time())     # opening stock from the catalog, before the Simulator says more
        self.db.execute('COMMIT')
        self._emit_ledger()

    def _emit_ledger(self):
        rows, self.led.new = self.led.new, []
        if self.write:
            for r in rows:
                self.write('ledger', {k: r[k] for k in ('sku', 'change', 'reason', 'ref')}, t=r['t'], keep_days=30)

    def read(self, s):
        n = 0
        self.db.execute('BEGIN')
        try:
            for name in SOURCES:
                for row, path, end in feed.new_rows(self.db, self.sim, name):
                    if row is not None:
                        if name == 'catalog':
                            self.led.on_catalog(row, s)
                        elif name == 'supplier_prices':
                            self.led.on_price(row)
                        elif name == 'orders':
                            self.led.on_order(row, s)
                        elif name == 'returns':
                            self.led.on_return(row, s)
                        else:
                            self.led.on_delivery(row, s)
                        self.newest = max(self.newest, float(row.get('t') or 0))
                        n += 1
                    feed.advance(self.db, path, end)
            self.db.execute('COMMIT')
        except Exception:
            self.db.execute('ROLLBACK')
            self.led.new = []
            raise
        return n

    def tick(self, now=None):
        now = now or time.time()
        s = conf.settings()
        n = self.read(s)
        self.behind = n >= 5000
        self._emit_ledger()
        if n:
            self.read_today += n
            self.last_work = now
        items = self.led.stock(s, now)
        self.db.execute('BEGIN')
        raised = self.led.alerts(items, s, now)
        self.db.execute('COMMIT')
        if raised:                            # what was just asked for counts as on order in the stock rows
            items = self.led.stock(s, now)
        if self.write:
            for a in raised:
                self.write('reorder_alerts', a, keep_days=30)
            if now - self.last_stock >= conf.STOCK_EVERY or raised:
                for it in items:
                    self.write('stock', it, t=now, keep_days=7)
                self.last_stock = now
        for a in raised:
            log('reorder alert %s: on hand %s < level %s, suggest %s' % (a['sku'], a['on_hand'], a['reorder_level'],
                                                                         a['suggested_qty']))
        return items, raised

    def status(self, items, now):
        below = sum(1 for i in items if i['below'])
        waiting = not feed.exists(self.sim, 'orders')
        note = '%d items · %d below level · %d open reorders' % (len(items), below, self.led.open_alerts())
        if waiting:
            note += ' · waiting for the Shop Simulator'
        # Behind only while catching up on a backlog (a full batch read); otherwise up to date.
        lag = round(max(0, now - self.newest), 1) if self.behind and self.newest else 0
        return {'t': now, 'ok': not self.error, 'last': self.last_work, 'lag': lag, 'error': self.error, 'note': note}

    def run(self):
        log('stock keeper: reading %s' % self.sim)
        while True:
            start = time.monotonic()
            now = time.time()
            try:
                feed.prune(self.db) if int(now) % 3600 == 0 else None
                items, _ = self.tick(now)
                self.error = ''
            except Exception as e:             # keep going; the heartbeat carries the problem
                self.error = repr(e)[:300]
                log('pass failed: ' + self.error)
                items = []
            try:
                conf.write_json('status/keeper.json', self.status(items, now))
            except OSError as e:
                log('status: %r' % e)
            time.sleep(max(0.2, 1.0 - (time.monotonic() - start)))


def _term(*_):
    raise SystemExit(0)


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, _term)
    if '--once' in sys.argv:
        items, raised = Keeper().tick()
        for i in items:
            print(i)
        print('alerts', raised)
    else:
        Keeper(write=studio_stream.write if studio_stream else None).run()
