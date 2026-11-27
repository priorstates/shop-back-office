"""Customer Messages mailer: reads Shop Simulator's streams, mails customers through the test inbox.

  orders        -> who the customer is (customer_name, email) and the items  [{sku, qty}]
  catalog       -> item names by sku
  order_events  -> status shipped / delivered (time: `at`, the simulated time)

  shipped    -> templates/shipped.txt at once
  delivered  -> templates/thank_you.txt thank_you_after_days later, with a code HP<pct>-XXXX
Nothing is sent for a message that was due more than a day ago (no flood of old mail after a start or a stop).
Each order gets each message once (table sent). Writes the stream `messages` and status/mailer.json.
Run: python3 mailer.py            (forever)
     python3 mailer.py --once     (one pass, for a test)
Env for a local test only: MAILER_STREAMS (a folder with orders/, order_events/, catalog/), MAILER_SMTP_HOST,
MAILER_SMTP_PORT, MAILER_NOW_OFFSET.
"""
import glob
import json
import os
import random
import sqlite3
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '.studio'))
sys.path.insert(0, os.path.dirname(HERE))  # local test: the app folder holds _components/

from _components.test_mailer import send, render, Refused, HOST, PORT  # noqa: E402

try:
    import studio_config
    import studio_stream
except ImportError:  # running outside a Studio deploy
    studio_config = None
    studio_stream = None

SRC = os.environ.get('MAILER_STREAMS') or os.path.join(os.path.dirname(HERE), 'shop-simulator', 'streams')
SMTP_HOST = os.environ.get('MAILER_SMTP_HOST') or HOST
SMTP_PORT = int(os.environ.get('MAILER_SMTP_PORT') or PORT)
DEFAULTS = {'thank_you_after_days': 2, 'discount_pct': 10, 'sending_on': True}
RETRY_AFTER = 60          # seconds before a failed send is tried again
TOO_OLD = 86400           # a message due longer ago than this is skipped, not sent
START_GAP = 600           # stopped longer than this: a start skips the backlog of old orders
NO_EMAIL = 'the order has no email address'
CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'


def setting(k):
    v = studio_config.value(k, DEFAULTS[k]) if studio_config else DEFAULTS[k]
    if isinstance(DEFAULTS[k], bool):
        return v if isinstance(v, bool) else str(v).lower() in ('1', 'true', 'yes', 'on')
    try:
        return float(v)
    except (TypeError, ValueError):
        return DEFAULTS[k]


def db():
    os.makedirs(os.path.join(HERE, 'data'), exist_ok=True)
    c = sqlite3.connect(os.path.join(HERE, 'data', 'mailer.db'))
    c.executescript('''
      CREATE TABLE IF NOT EXISTS cursor(file TEXT PRIMARY KEY, pos INTEGER);
      CREATE TABLE IF NOT EXISTS orders(order_id TEXT PRIMARY KEY, name TEXT, email TEXT, items TEXT,
                                        shipped_t REAL, delivered_t REAL, placed_t REAL);
      CREATE TABLE IF NOT EXISTS sent(order_id TEXT, template TEXT, t REAL, ok INTEGER, error TEXT,
                                      PRIMARY KEY(order_id, template));
      CREATE TABLE IF NOT EXISTS codes(code TEXT PRIMARY KEY, order_id TEXT UNIQUE, pct REAL, t REAL);
      CREATE TABLE IF NOT EXISTS products(sku TEXT PRIMARY KEY, name TEXT);
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);
    ''')
    # One-time upgrade: the first version keyed cursors by file name only (order_events) and gave up on orders
    # whose address it could not find. Read them again, now with the orders stream.
    c.execute("UPDATE OR IGNORE cursor SET file='order_events/'||file WHERE file NOT LIKE '%/%'")
    c.execute('DELETE FROM sent WHERE error=?', (NO_EMAIL,))
    if 'placed_t' not in [r[1] for r in c.execute('PRAGMA table_info(orders)')]:
        c.execute('ALTER TABLE orders ADD COLUMN placed_t REAL')
    c.commit()
    return c


def clock(c, seen=None):
    """The shop's clock: now, or the newest simulated time seen when the simulator runs ahead."""
    r = c.execute("SELECT v FROM meta WHERE k='clock'").fetchone()
    t = max(time.time(), float(r[0]) if r else 0, float(seen or 0))
    if seen:
        c.execute("INSERT OR REPLACE INTO meta VALUES('clock', ?)", (repr(t),))
    return t + float(os.environ.get('MAILER_NOW_OFFSET') or 0)


def read_stream(c, name, fn):
    """Feed new rows of one of the simulator's streams to fn. Returns (rows, newest simulated time)."""
    n, newest = 0, None
    for path in sorted(glob.glob(os.path.join(SRC, name, '*.jsonl'))):
        key = name + '/' + os.path.basename(path)
        r = c.execute('SELECT pos FROM cursor WHERE file=?', (key,)).fetchone()
        pos = r[0] if r else 0
        if os.path.getsize(path) <= pos:
            continue
        with open(path, 'rb') as f:
            f.seek(pos)
            for raw in f:
                if not raw.endswith(b'\n'):
                    break  # a line still being written
                pos += len(raw)
                try:
                    row = json.loads(raw)
                except ValueError:
                    continue
                n += 1
                at = row.get('at') or row.get('t')
                if at and (newest is None or at > newest):
                    newest = at
                fn(c, row)
        c.execute('INSERT OR REPLACE INTO cursor VALUES(?,?)', (key, pos))
    c.commit()
    return n, newest


def take_product(c, row):
    if row.get('sku') and row.get('name'):
        c.execute('INSERT OR REPLACE INTO products VALUES(?,?)', (row['sku'], row['name']))


def items_text(c, items):
    if isinstance(items, str):
        return items
    out = []
    for it in items or []:
        if isinstance(it, dict):
            name = it.get('name')
            if not name and it.get('sku'):
                r = c.execute('SELECT name FROM products WHERE sku=?', (it['sku'],)).fetchone()
                name = r[0] if r else it['sku']
            out.append('%s x %s' % (it.get('qty') or 1, name or 'item'))
        else:
            out.append(str(it))
    return ', '.join(out)


def _cust(row, k):
    v = row.get(k)
    if v in (None, '') and isinstance(row.get('customer'), dict):
        v = row['customer'].get(k.replace('customer_', ''))
    return v or None


def take_order(c, row):
    oid = row.get('order_id')
    if not oid:
        return
    name = _cust(row, 'customer_name') or _cust(row, 'name')
    email = _cust(row, 'email')
    items = items_text(c, row.get('items')) if row.get('items') else None
    c.execute('INSERT OR IGNORE INTO orders(order_id) VALUES(?)', (str(oid),))
    placed = row.get('at') or row.get('t')
    c.execute('UPDATE orders SET name=COALESCE(?, name), email=COALESCE(?, email), items=COALESCE(?, items), '
              'placed_t=COALESCE(placed_t, ?) WHERE order_id=?', (name, email, items, placed, str(oid)))


def take_event(c, row):
    oid = row.get('order_id')
    ev = str(row.get('status') or row.get('event') or row.get('type') or '').lower()
    if not oid or ev not in ('shipped', 'delivered'):
        return
    at = float(row.get('at') or row.get('t') or time.time())
    c.execute('INSERT OR IGNORE INTO orders(order_id) VALUES(?)', (str(oid),))
    col = 'shipped_t' if ev == 'shipped' else 'delivered_t'
    c.execute('UPDATE orders SET %s=COALESCE(%s, ?) WHERE order_id=?' % (col, col), (at, str(oid)))


def template(name):
    with open(os.path.join(HERE, 'templates', name + '.txt'), encoding='utf-8') as f:
        text = f.read().replace('\r\n', '\n')
    first, _, rest = text.partition('\n')
    if first.lower().startswith('subject:'):
        return first[8:].strip(), rest.lstrip('\n')
    return '', text


def code_for(c, oid, pct):
    r = c.execute('SELECT code FROM codes WHERE order_id=?', (oid,)).fetchone()
    if r:
        return r[0]
    while True:
        code = 'HP%d-%s' % (int(pct), ''.join(random.choice(CODE_CHARS) for _ in range(4)))
        try:
            c.execute('INSERT INTO codes VALUES(?,?,?,?)', (code, oid, pct, time.time()))
            c.commit()
            return code
        except sqlite3.IntegrityError:
            continue


def mark(c, oid, tpl, ok, error):
    c.execute('INSERT OR REPLACE INTO sent VALUES(?,?,?,?,?)', (oid, tpl, time.time(), int(ok), error))
    c.commit()


_failed = {}  # (order_id, template) -> time of the last failure


def deliver(c, o, tpl, code=''):
    oid, name, email, items = o[:4]
    key = (oid, tpl)
    if time.time() - _failed.get(key, 0) < RETRY_AFTER:
        return None
    first = (name or '').split(' ')[0] or 'there'
    fields = {'name': first, 'full_name': name or '', 'order_id': oid, 'items': items or '', 'code': code,
              'pct': '%g' % setting('discount_pct')}
    subject, body = template(tpl)
    subject, body = render(subject, fields), render(body, fields)
    row = {'order_id': oid, 'to': email, 'template': tpl, 'subject': subject, 'code': code, 'ok': False, 'error': ''}
    final = False
    try:
        send(email, subject, body, host=SMTP_HOST, port=SMTP_PORT)
        row['ok'] = final = True
    except Refused as e:  # never retried: not a test address
        row['error'], final = str(e), True
    except Exception as e:  # the inbox is down: try again later
        row['error'] = '%s: %s' % (type(e).__name__, e)
        _failed[key] = time.time()
    if final:
        mark(c, oid, tpl, row['ok'], row['error'])
        _failed.pop(key, None)
    if studio_stream:
        studio_stream.write('messages', row, keep_days=30)
    print(json.dumps(row), flush=True)
    return row


def due(c, now):
    """Messages owed now: [(order row, template, due time)]."""
    out = []
    for o in c.execute('''SELECT order_id, name, email, items, shipped_t, placed_t FROM orders WHERE shipped_t IS NOT NULL
                          AND order_id NOT IN (SELECT order_id FROM sent WHERE template='shipped')'''):
        out.append((o, 'shipped', o[4]))
    wait = setting('thank_you_after_days') * 86400
    for o in c.execute('''SELECT order_id, name, email, items, delivered_t, placed_t FROM orders WHERE delivered_t IS NOT NULL
                          AND delivered_t <= ? AND order_id NOT IN
                          (SELECT order_id FROM sent WHERE template='thank_you')''', (now - wait,)):
        out.append((o, 'thank_you', o[4] + wait))
    return out


def counts(c, now):
    sent = c.execute('SELECT COUNT(*) FROM sent WHERE ok=1 AND t>?', (time.time() - 86400,)).fetchone()[0]
    waiting = c.execute('''SELECT COUNT(*) FROM orders WHERE delivered_t IS NOT NULL AND delivered_t > ?
                           AND order_id NOT IN (SELECT order_id FROM sent WHERE template='thank_you')''',
                        (now - setting('thank_you_after_days') * 86400,)).fetchone()[0]
    return sent, waiting


def heartbeat(st):
    os.makedirs(os.path.join(HERE, 'status'), exist_ok=True)
    p = os.path.join(HERE, 'status', 'mailer.json')
    with open(p + '.tmp', 'w') as f:
        json.dump(st, f)
    os.replace(p + '.tmp', p)


def one_pass(c, st):
    read_stream(c, 'catalog', take_product)
    read_stream(c, 'orders', take_order)
    n, newest = read_stream(c, 'order_events', take_event)
    now = clock(c, newest)
    if n:
        st['last'] = time.time()
        st['lag'] = max(0.0, round(time.time() - float(newest), 1)) if newest and newest <= time.time() else 0
    elif st.get('lag'):
        st['lag'] = 0
    errors, skipped, held = [], 0, 0
    on = setting('sending_on')
    # Starting after a long stop (or for the first time): what is already owed for an order older than a day is
    # skipped, so a start never sends a flood of old mail. A quick restart (a deploy) sends what fell due meanwhile.
    r = c.execute("SELECT v FROM meta WHERE k='last_pass'").fetchone()
    starting = not st.get('passes') and (not r or time.time() - float(r[0]) > START_GAP)
    for o, tpl, when in due(c, now):
        if now - when > TOO_OLD:
            mark(c, o[0], tpl, False, 'skipped: due more than a day ago')
            skipped += 1
        elif starting and (o[5] or 0) < now - TOO_OLD:
            mark(c, o[0], tpl, False, 'skipped at start: order older than a day')
            skipped += 1
        elif not o[2]:
            held += 1  # its order row has not been read yet; sent when it is (or skipped after a day)
        elif on:
            code = code_for(c, o[0], setting('discount_pct')) if tpl == 'thank_you' else ''
            r = deliver(c, o, tpl, code)
            if r:
                st['last'] = time.time()
                if not r['ok']:
                    errors.append('%s %s: %s' % (tpl, o[0], r['error']))
        else:
            held += 1
    st['passes'] = st.get('passes', 0) + 1
    c.execute("INSERT OR REPLACE INTO meta VALUES('last_pass', ?)", (repr(time.time()),))
    c.commit()
    if skipped:
        print(json.dumps({'skipped_old': skipped}), flush=True)
    sent, waiting = counts(c, now)
    if not os.path.isdir(os.path.join(SRC, 'order_events')):
        note = "waiting for Shop Simulator's order events"
    elif not on:
        note = 'sending off · %d held' % held
    else:
        note = '%d sent in 24 h · %d thank-yous waiting' % (sent, waiting)
    pending_fail = [k for k, t in _failed.items() if time.time() - t < RETRY_AFTER * 2]
    st.update({'t': time.time(), 'ok': not pending_fail, 'note': note,
               'error': errors[-1] if errors else (st.get('error', '') if pending_fail else '')})
    heartbeat(st)


def main():
    c = db()
    st = {'t': time.time(), 'ok': True, 'last': time.time(), 'lag': 0, 'error': '', 'note': 'starting'}
    if '--once' in sys.argv:
        one_pass(c, st)
        print(json.dumps(st))
        return
    while True:
        try:
            one_pass(c, st)
        except Exception as e:  # keep the heartbeat honest and keep going
            st.update({'t': time.time(), 'ok': False, 'error': '%s: %s' % (type(e).__name__, e)})
            heartbeat(st)
        time.sleep(1)


if __name__ == '__main__':
    main()
