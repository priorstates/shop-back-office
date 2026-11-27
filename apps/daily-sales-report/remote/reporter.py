"""Daily Sales Report: the service. Sample data only; mail goes to the test inbox (localhost:1025).

Every evening at send_at (the shop's time zone) it builds the day's report and emails it to owner_email.
When the setting test_request changes (the page's 'Send a test report now'), it sends one report for today so far,
marked TEST. state/state.json remembers what was sent, so a restart neither repeats nor skips a report.

    python3 reporter.py                 run
    python3 reporter.py --print         print today's report so far (text part), send nothing
"""
import os
import signal
import sys
import threading
import time

os.chdir(os.path.dirname(os.path.abspath(__file__)))
import conf  # noqa: E402  (sets the import paths)
import render  # noqa: E402
import report  # noqa: E402
from _components.test_mailer import Refused, send  # noqa: E402

try:
    import studio_stream
except Exception:
    studio_stream = None

CATCH_UP_S = 4 * 3600       # a missed evening send still goes out within this long after its time
RETRY_S = 300               # a failed send is tried again after 5 minutes ...
GIVE_UP_S = 3 * 3600        # ... for at most 3 hours
STATE = os.path.join(conf.STATE_DIR, 'state.json')


def log(msg):
    print(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()) + ' ' + msg, flush=True)


class Reporter:
    def __init__(self):
        self.st = conf.read_json(STATE, {}) or {}
        self.st.setdefault('last_daily', '')
        self.st.setdefault('pending', [])       # [{id, kind, day, as_of, first, next, tries}]
        self.st.setdefault('last', None)        # the last result {id, kind, day, ok, error, t}
        self.error = ''
        self.busy = threading.Lock()

    def save(self):
        conf.write_json(STATE, self.st)

    def schedule(self, now, s):
        zone = conf.tz(s)
        day = conf.local_day(now, zone)
        due = conf.at_time(day, conf.hhmm(s['send_at']), zone)
        changed = False
        if now >= due and self.st['last_daily'] < day:
            self.st['last_daily'] = day
            if now - due <= CATCH_UP_S:
                self.st['pending'].append({'id': 'daily-' + day, 'kind': 'daily', 'day': day, 'as_of': due,
                                           'first': now, 'next': 0, 'tries': 0})
                log('daily report for %s is due' % day)
            else:
                log('daily report for %s was missed by more than %d h; not sent late' % (day, CATCH_UP_S // 3600))
            changed = True
        req = str(s.get('test_request') or '')
        if 'seen_test' not in self.st:          # first start: an old request is not a new one
            self.st['seen_test'] = req
            changed = True
        elif req and req != self.st['seen_test']:
            self.st['seen_test'] = req
            self.st['pending'].append({'id': 'test-' + req, 'kind': 'test', 'day': day, 'as_of': now,
                                       'first': now, 'next': 0, 'tries': 0})
            log('test report asked for (%s)' % req)
            changed = True
        return changed

    def send_one(self, job, s):
        to = str(s['owner_email']).strip()
        row = {'id': job['id'], 'date': job['day'], 'kind': job['kind'], 'sent_to': to, 'sales': 0, 'orders': 0,
               'ok': False, 'error': ''}
        try:
            rep = report.build(job['day'], time.time() if job['kind'] == 'test' else job['as_of'], s, job['kind'])
            t = rep['today']
            row.update(sales=t['sales'], orders=t['orders'], margin=t['margin'], returns=t['returns'],
                       low=len(rep['low']), warnings=len(rep['warnings']))
            send(to, render.subject(rep), render.text(rep), render.html(rep), sender=s['sender'],
                 host=s['mail_host'], port=s['mail_port'], timeout=8)
            row['ok'] = True
        except Refused as e:
            row['error'] = str(e)
            job['tries'] = 99                    # never retried: the address must change first
        except Exception as e:
            row['error'] = '%s: %s' % (type(e).__name__, e)
        return row

    def work(self, now, s):
        changed = False
        for job in list(self.st['pending']):
            if job['next'] > now:
                continue
            row = self.send_one(job, s)
            job['tries'] += 1
            final = row['ok'] or job['tries'] >= 99 or now - job['first'] > GIVE_UP_S
            if not final:
                job['next'] = now + RETRY_S
                row['error'] += ' (trying again in %d min)' % (RETRY_S // 60)
            else:
                self.st['pending'].remove(job)
            row['tries'] = job['tries']
            log('%s to %s: %s' % (job['id'], row['sent_to'], 'sent' if row['ok'] else 'FAILED: ' + row['error']))
            self.st['last'] = dict(row, t=round(now))
            if studio_stream:
                try:
                    studio_stream.write('reports', row, keep_days=90)
                except Exception as e:
                    log('stream: %s' % e)
            changed = True
        return changed

    def heartbeat(self, now, s):
        last = self.st['last']
        bad = bool(last and not last['ok']) or bool(self.error)
        err = self.error or (last['error'] if bad else '')
        note = 'next send ' + conf.show_time(conf.next_send(now, s), s)
        if self.st['pending']:
            note += ' · %d waiting' % len(self.st['pending'])
        os.makedirs('status', exist_ok=True)
        conf.write_json('status/reporter.json', {'t': now, 'ok': not bad, 'last': (last or {}).get('t') or now, 'lag': 0,
                                                 'error': err, 'note': note})

    def tick(self):
        now, s = time.time(), conf.settings()
        changed = self.schedule(now, s)
        if self.st['pending']:
            changed = self.work(now, s) or changed
        if changed:
            self.save()
        self.heartbeat(now, s)

    def run(self):
        log('daily sales report: started; reading %s; mail to the test inbox only' % conf.SHOP_ROOT)
        while True:
            start = time.monotonic()
            try:
                self.tick()
                self.error = ''
            except Exception as e:
                self.error = '%s: %s' % (type(e).__name__, e)
                log('tick failed: ' + self.error)
                try:
                    self.heartbeat(time.time(), conf.settings())
                except Exception:
                    pass
            time.sleep(max(0.2, 1.0 - (time.monotonic() - start)))


def _term(*_):
    raise SystemExit(0)


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, _term)
    if '--print' in sys.argv:
        s, now = conf.settings(), time.time()
        rep = report.build(conf.local_day(now, conf.tz(s)), now, s, 'test')
        print(render.subject(rep) + '\n\n' + render.text(rep))
    else:
        Reporter().run()
