"""Shop Simulator service: plays Harbor & Pine's web shop, warehouse and suppliers. Sample data only: no payment,
no email, no outside network. Writes Studio streams (see README.md) and status/simulator.json every second.

    python3 simulator.py                      run (Studio's runner does this)
    python3 simulator.py --ticks 5 --speed 3600 --fast    a quick try: 5 ticks of an hour each, no waiting
"""
import argparse
import json
import os
import random
import signal
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (HERE, os.path.dirname(HERE)):           # _components sits beside this file on the server, one up here
    if os.path.isdir(os.path.join(p, '_components')) and p not in sys.path:
        sys.path.insert(0, p)
sys.path.insert(0, os.path.join(HERE, '.studio'))
sys.path.insert(0, HERE)

import backfill  # noqa: E402
import shopsim  # noqa: E402

try:
    import studio_stream
    import studio_config
except Exception:                                  # outside a deploy (tests): write to ./streams
    studio_stream = studio_config = None

KEEP_DAYS = 400
STATE = os.path.join(HERE, 'data', 'state.json')
STATUS = os.path.join(HERE, 'status', 'simulator.json')
ALERTS_DIR = os.path.expanduser(os.environ.get('SHOP_SIM_ALERTS', '~/stock-keeper/streams/reorder_alerts'))
DEFAULTS = {'orders_per_day': 120.0, 'return_rate': 0.03, 'repeat_share': 0.35, 'speed': 1.0, 'paused': False}


def settings():
    got = studio_config.get() if studio_config else {}
    s = dict(DEFAULTS)
    for k in ('orders_per_day', 'return_rate', 'repeat_share', 'speed'):
        try:
            v = float(got.get(k, s[k]))
            if v >= 0:
                s[k] = v
        except (TypeError, ValueError):
            pass
    s['return_rate'] = min(1.0, s['return_rate'])
    s['repeat_share'] = min(1.0, s['repeat_share'])
    p = got.get('paused', False)
    s['paused'] = p if isinstance(p, bool) else str(p).lower() in ('1', 'true', 'yes', 'on')
    return s


def write_json(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w') as f:
        json.dump(obj, f)
    os.replace(tmp, path)


PAST = []                                          # non-empty while the past is being filled in


def emit(stream, row, at):
    row = dict(row)
    row['at'] = round(at, 3)                       # simulated time; the same as t when speed is 1
    t = at if PAST else time.time()                # the past is written with its real past times
    if studio_stream:
        studio_stream.write(stream, row, t=t, keep_days=KEEP_DAYS)
    else:
        d = os.path.join(HERE, 'streams', stream)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, time.strftime('%Y%m%d', time.gmtime(t)) + '.jsonl'), 'a') as f:
            f.write(json.dumps(dict({'t': round(t, 3)}, **row)) + '\n')


def orders_empty():
    d = os.path.join(HERE, 'streams', 'orders')
    try:
        return not any(f.endswith('.jsonl') and os.path.getsize(os.path.join(d, f)) > 0 for f in os.listdir(d))
    except OSError:
        return True


def fill_past(state, rng, days):
    """Once, and only while no order was ever written: the last `days` days, then live."""
    if days <= 0 or state.get('backfilled') or not orders_empty():
        return False
    now = time.time()

    def progress(day):
        write_json(STATUS, {'t': time.time(), 'ok': True, 'last': time.time(), 'lag': 0, 'error': '',
                            'note': 'filling in the last %d days: day %d' % (days, day)})
    PAST.append(1)
    try:
        backfill.run(state, rng, emit, settings(), now, days, progress)
    finally:
        PAST.clear()
    write_json(STATE, state)
    return True


def load_state():
    try:
        with open(STATE) as f:
            return json.load(f)
    except (OSError, ValueError):
        return shopsim.empty_state(time.time())


def read_alerts(state):
    """New rows of the Stock Keeper's reorder_alerts stream on this machine (offsets kept in the state)."""
    seen = state.setdefault('alert_offsets', {})
    out = []
    try:
        names = sorted(f for f in os.listdir(ALERTS_DIR) if f.endswith('.jsonl'))
    except OSError:
        return out
    for n in names:
        path = os.path.join(ALERTS_DIR, n)
        off = seen.get(n, 0)
        try:
            size = os.path.getsize(path)
            if size < off:
                off = 0
            if size == off:
                continue
            with open(path, 'rb') as f:
                f.seek(off)
                chunk = f.read(size - off)
        except OSError:
            continue
        for raw in chunk.split(b'\n')[:-1]:
            off += len(raw) + 1
            try:
                out.append(json.loads(raw))
            except ValueError:
                pass
        seen[n] = off
    for n in list(seen):
        if n not in names:
            del seen[n]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ticks', type=int, default=0, help='stop after this many ticks (0 = run on)')
    ap.add_argument('--speed', type=float, default=None, help='override the speed setting')
    ap.add_argument('--fast', action='store_true', help='do not wait between ticks (tests)')
    ap.add_argument('--past-days', type=int, default=30, help='days to fill in when no order exists yet (0 = none)')
    a = ap.parse_args()

    state = load_state()
    rng = random.Random()
    fill_past(state, rng, a.past_days)
    sim = shopsim.Sim(state, rng, emit)
    stop = []
    signal.signal(signal.SIGTERM, lambda *_: stop.append(1))
    err, last_work, last_save, n = '', 0.0, time.time(), 0
    prev = time.time()
    while not stop:
        now = time.time()
        dt = min(5.0, max(0.0, now - prev)) if not a.fast else 1.0
        prev = now
        cfg = settings()
        if a.speed is not None:
            cfg['speed'] = a.speed
        try:
            if not cfg['paused']:
                if cfg['speed'] <= 1 and state['sim_t'] < now - 5:
                    state['sim_t'] = now - dt            # was down: carry on from now, at real time
                sim.advance(dt * cfg['speed'], cfg)
                for alert in read_alerts(state):
                    sim.take_alert(alert)
                last_work = now
            err = ''
        except Exception as e:                           # keep running; say what went wrong
            err = '%s: %s' % (type(e).__name__, e)
        if cfg['paused']:
            note = 'paused'
        else:
            note = '%d orders/hour · %d open orders · %d deliveries due' % (
                sim.orders_per_hour(), len(state['open']), len(state['pos']))
            if cfg['speed'] != 1:
                note += ' · speed %g' % cfg['speed']
        write_json(STATUS, {'t': now, 'ok': not err, 'last': last_work or now, 'lag': 0, 'error': err,
                            'note': note})
        if now - last_save > 10 or a.fast:
            write_json(STATE, state)
            last_save = now
        n += 1
        if a.ticks and n >= a.ticks:
            break
        if not a.fast:
            time.sleep(max(0.0, 1.0 - (time.time() - now)))
    write_json(STATE, state)
    if a.ticks:
        print(json.dumps({'orders': state['orders_total'], 'open': len(state['open']), 'note': note,
                          'error': err}))


if __name__ == '__main__':
    main()
