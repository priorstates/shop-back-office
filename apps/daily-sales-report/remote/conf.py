"""Daily Sales Report: settings, paths and time helpers. Sample data only."""
import datetime as dt
import json
import os
import sys
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '.studio'))
if os.path.isdir(os.path.join(os.path.dirname(HERE), '_components')):   # running from the app's remote/ on this computer
    sys.path.insert(0, os.path.dirname(HERE))
sys.path.insert(0, HERE)

try:
    import studio_config
except Exception:          # not deployed by Studio (a local run): defaults only
    studio_config = None

# The other services' folders sit beside this one on the server (~/shop-simulator, ~/stock-keeper).
SHOP_ROOT = os.environ.get('SHOP_ROOT') or os.path.dirname(HERE)
SIMULATOR = 'shop-simulator'
STOCK_KEEPER = 'stock-keeper'
STATE_DIR = os.path.join(HERE, 'state')      # not part of the deployed files, so a deploy keeps it

# The same defaults as the page's and the deployment's settings.
DEFAULTS = {
    'send_at': '20:00',
    'timezone': 'America/New_York',
    'owner_email': 'owner@harborandpine.test',
    'sender': 'reports@harborandpine.test',
    'mail_host': 'localhost',
    'mail_port': 1025,
    'top_n': 5,
    'test_request': '',
}


def settings():
    s = dict(DEFAULTS)
    if studio_config:
        for k, v in studio_config.get().items():
            if v is not None and v != '':
                s[k] = v
            elif k == 'test_request':
                s[k] = ''
    try:
        s['mail_port'] = int(s['mail_port'])
    except (TypeError, ValueError):
        s['mail_port'] = DEFAULTS['mail_port']
    try:
        s['top_n'] = max(1, min(20, int(s['top_n'])))
    except (TypeError, ValueError):
        s['top_n'] = DEFAULTS['top_n']
    return s


def tz(s):
    try:
        return ZoneInfo(str(s.get('timezone') or DEFAULTS['timezone']))
    except Exception:
        return ZoneInfo(DEFAULTS['timezone'])


def hhmm(text):
    try:
        h, m = str(text).strip().split(':')
        h, m = int(h), int(m)
        if 0 <= h < 24 and 0 <= m < 60:
            return h, m
    except (ValueError, AttributeError):
        pass
    return 20, 0


def local_day(t, zone):
    """The shop's calendar day (YYYY-MM-DD) at unix time t."""
    return dt.datetime.fromtimestamp(t, zone).strftime('%Y-%m-%d')


def day_start(day, zone):
    d = dt.date.fromisoformat(day)
    return dt.datetime(d.year, d.month, d.day, tzinfo=zone).timestamp()


def at_time(day, hm, zone):
    d = dt.date.fromisoformat(day)
    return dt.datetime(d.year, d.month, d.day, hm[0], hm[1], tzinfo=zone).timestamp()


def add_days(day, n):
    return (dt.date.fromisoformat(day) + dt.timedelta(days=n)).isoformat()


def next_send(now, s):
    zone, hm = tz(s), hhmm(s['send_at'])
    day = local_day(now, zone)
    t = at_time(day, hm, zone)
    return t if t > now else at_time(add_days(day, 1), hm, zone)


def show_time(t, s):
    return dt.datetime.fromtimestamp(t, tz(s)).strftime('%a %b %d %H:%M %Z')


def write_json(path, obj):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(obj, f, separators=(',', ':'), default=str)
    os.replace(tmp, path)


def read_json(path, default=None):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return default
