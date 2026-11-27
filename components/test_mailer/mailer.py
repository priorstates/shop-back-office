"""Mail to the test inbox only. Every recipient must be on a test domain; anything else is refused
before a connection is made."""
import html as _html
import re
import smtplib
from email.message import EmailMessage
from email.utils import make_msgid, formatdate, parseaddr

HOST = 'localhost'
PORT = 1025
TEST_TLDS = ('.test', '.example', '.invalid', '.localhost')
TEST_DOMAINS = ('example.com', 'example.net', 'example.org')
_ADDR = re.compile(r'^[^@\s<>]+@([A-Za-z0-9-]+\.)*[A-Za-z0-9-]+$')


class Refused(ValueError):
    pass


def is_test_address(addr):
    a = parseaddr(str(addr or ''))[1].strip().lower()
    if not _ADDR.match(a):
        return False
    dom = a.rsplit('@', 1)[1]
    if dom in TEST_DOMAINS or any(dom.endswith('.' + d) for d in TEST_DOMAINS):
        return True
    return any(dom.endswith(t) for t in TEST_TLDS)


class _Vals(dict):
    def __missing__(self, k):
        return '{' + k + '}'


def render(template, values, html=False):
    vals = _Vals()
    for k, v in dict(values or {}).items():
        vals[k] = _html.escape(str(v)) if html else v
    return str(template).format_map(vals)


def _recipients(to):
    lst = [to] if isinstance(to, str) else list(to or [])
    lst = [x.strip() for x in lst if x and str(x).strip()]
    if not lst:
        raise Refused('no recipient')
    bad = [x for x in lst if not is_test_address(x)]
    if bad:
        raise Refused('refused (not a test address): ' + ', '.join(bad))
    return lst


def build(to, subject, text, html=None, sender='shop@harborandpine.test'):
    lst = _recipients(to)
    m = EmailMessage()
    m['From'] = sender
    m['To'] = ', '.join(lst)
    m['Subject'] = subject
    m['Date'] = formatdate(localtime=True)
    m['Message-ID'] = make_msgid(domain='harborandpine.test')
    m.set_content(text or '')
    if html:
        m.add_alternative(html, subtype='html')
    return m


def send(to, subject, text, html=None, sender='shop@harborandpine.test', host=HOST, port=PORT, timeout=10):
    m = build(to, subject, text, html, sender)
    lst = _recipients(to)
    with smtplib.SMTP(host, int(port), timeout=timeout) as s:
        s.send_message(m, from_addr=parseaddr(sender)[1] or sender, to_addrs=lst)
    return {'ok': True, 'to': lst, 'message_id': m['Message-ID']}
