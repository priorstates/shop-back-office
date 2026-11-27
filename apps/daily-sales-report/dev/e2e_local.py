"""Runs the reporter service on this computer against made-up shop streams and a stand-in mail server, then asks
for a test report the way the page does (a new test_request in config.json). Prints what happened.

    python3 dev/e2e_local.py /path/to/studio_config.py /path/to/studio_stream.py
"""
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = tempfile.mkdtemp(prefix='dsr-e2e-')
D = os.path.join(W, 'daily-sales-report')
shutil.copytree(os.path.join(APP, 'remote'), D)
shutil.copytree(os.path.join(APP, '_components'), os.path.join(D, '_components'))
os.makedirs(os.path.join(D, '.studio'))
for p in sys.argv[1:3]:
    shutil.copy(p, os.path.join(D, '.studio'))
os.environ['SHOP_ROOT'] = W
sys.path.insert(0, D)
import conf  # noqa: E402
from _components.shop_model import sample_day, sample_prices  # noqa: E402

Z = conf.tz(conf.DEFAULTS)
now = time.time()
today = conf.local_day(now, Z)


def w(app, name, rows):
    d = os.path.join(W, app, 'streams', name)
    os.makedirs(d, exist_ok=True)
    for r in rows:
        with open(os.path.join(d, time.strftime('%Y%m%d', time.gmtime(r['t'])) + '.jsonl'), 'a') as f:
            f.write(json.dumps(r) + '\n')


w('shop-simulator', 'supplier_prices', sample_prices(now - 5 * 86400, 3))
for day, seed in ((today, 1), (conf.add_days(today, -7), 2)):
    o, r = sample_day(conf.day_start(day, Z), seed)
    w('shop-simulator', 'orders', [x for x in o if x['t'] < now])
    w('shop-simulator', 'returns', [x for x in r if x['t'] < now])
w('stock-keeper', 'stock', [{'t': now - 60, 'sku': 'LIN-05', 'on_hand': 2, 'reorder_level': 9, 'sold_7d': 9, 'below': True}])

# a stand-in mail server: keeps what it is sent
got = []
srv = socket.socket()
srv.bind(('127.0.0.1', 0))
srv.listen(2)
port = srv.getsockname()[1]


def smtp():
    while True:
        c, _ = srv.accept()
        f = c.makefile('rb')
        c.sendall(b'220 stand-in\r\n')
        rcpt, data = [], b''
        while True:
            line = f.readline()
            if not line:
                break
            u = line.strip().upper()
            if u.startswith(b'RCPT'):
                rcpt.append(line.strip()[8:].strip(b'<>').decode())
                c.sendall(b'250 ok\r\n')
            elif u == b'DATA':
                c.sendall(b'354 go\r\n')
                while True:
                    l2 = f.readline()
                    if l2 in (b'.\r\n', b''):
                        break
                    data += l2
                got.append((rcpt, data.decode('utf-8', 'replace')))
                c.sendall(b'250 queued\r\n')
            elif u == b'QUIT':
                c.sendall(b'221 bye\r\n')
                break
            else:
                c.sendall(b'250 ok\r\n')
        c.close()


threading.Thread(target=smtp, daemon=True).start()
cfg = os.path.join(D, 'config.json')
json.dump({'mail_host': '127.0.0.1', 'mail_port': port, 'test_request': 'old1'}, open(cfg, 'w'))
p = subprocess.Popen([sys.executable, 'reporter.py'], cwd=D, stdin=subprocess.DEVNULL,
                     stdout=open(os.path.join(W, 'svc.log'), 'w'), stderr=subprocess.STDOUT)
time.sleep(3)
print('heartbeat before:', open(os.path.join(D, 'status', 'reporter.json')).read())
print('mails before the test request:', len(got))
time.sleep(1.1)
json.dump({'mail_host': '127.0.0.1', 'mail_port': port, 'test_request': 'abc123'}, open(cfg, 'w'))
time.sleep(4)
p.terminate()
p.wait(5)
print('--- service log\n' + open(os.path.join(W, 'svc.log')).read())
sd = os.path.join(D, 'streams', 'reports')
for f in sorted(os.listdir(sd)) if os.path.isdir(sd) else []:
    print('--- stream row', open(os.path.join(sd, f)).read())
print('heartbeat after:', open(os.path.join(D, 'status', 'reporter.json')).read())
for rcpt, data in got:
    print('--- mail to', rcpt)
    for line in data.splitlines():
        if line.startswith(('Subject:', 'From:', 'To:', 'Content-Type:')) or 'TEST REPORT' in line or line.startswith('Sales '):
            print('   ', line)
print('state:', open(os.path.join(D, 'state', 'state.json')).read())
shutil.rmtree(W)
