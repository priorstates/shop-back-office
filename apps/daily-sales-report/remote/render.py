"""The report as an email: subject, a plain-text part and an HTML part (inline styles, for mail readers)."""
import datetime as dt
import html as _h

import conf

FONT = 'font-family:Arial,Helvetica,sans-serif;'


def usd(x):
    return ('-$' if x < 0 else '$') + '{:,.2f}'.format(abs(x))


def change(now, then):
    if not then:
        return 'new' if now else '-'
    p = 100.0 * (now - then) / abs(then)
    return '{:+.0f}%'.format(p)


def _day_label(day):
    return dt.date.fromisoformat(day).strftime('%a %b %d, %Y')


def _until(rep):
    return dt.datetime.fromtimestamp(rep['end'], conf.ZoneInfo(rep['tz'])).strftime('%H:%M %Z')


def subject(rep):
    t = rep['today']
    head = '[TEST] ' if rep['kind'] == 'test' else ''
    return '%sHarbor & Pine sales, %s: %s from %d orders' % (head, _day_label(rep['day']), usd(t['sales']), t['orders'])


def _rows(rep):
    t, w = rep['today'], rep['last_week']
    return [
        ('Sales', usd(t['sales']), usd(w['sales']), change(t['sales'], w['sales'])),
        ('Orders', str(t['orders']), str(w['orders']), change(t['orders'], w['orders'])),
        ('Average order', usd(t['avg_order']), usd(w['avg_order']), change(t['avg_order'], w['avg_order'])),
        ('Margin', '%s (%.1f%%)' % (usd(t['margin']), t['margin_pct']), '%s (%.1f%%)' % (usd(w['margin']), w['margin_pct']),
         change(t['margin'], w['margin'])),
        ('Returns', '%d (%s refunded)' % (t['returns'], usd(t['refunds'])), '%d (%s)' % (w['returns'], usd(w['refunds'])),
         change(t['returns'], w['returns'])),
        ('Sales after refunds', usd(t['net_sales']), usd(w['net_sales']), change(t['net_sales'], w['net_sales'])),
    ]


def _scope(rep):
    s = 'the whole day' if rep['full_day'] else 'the day so far, until %s' % _until(rep)
    return '%s, %s. Compared with %s at the same time.' % (_day_label(rep['day']), s, _day_label(rep['last_week_day']))


def text(rep):
    out = []
    if rep['kind'] == 'test':
        out += ['TEST REPORT: sent from the Daily Sales Report page, not the evening send.', '']
    out += ['Harbor & Pine daily sales report (sample data)', _scope(rep), '']
    out += ['%-20s %-22s %-22s %s' % ('', 'Today', 'Last week', 'Change')]
    out += ['%-20s %-22s %-22s %s' % r for r in _rows(rep)]
    out += ['', 'Top products']
    top = rep['today']['top']
    out += ['  %d. %s  x%d  %s' % (i, p['name'], p['qty'], usd(p['revenue'])) for i, p in enumerate(top, 1)] or ['  No orders yet.']
    out += ['', 'Below the reorder level']
    if not rep['stock_known']:
        out += ['  Not known: no stock from Stock Keeper yet.']
    else:
        out += ['  %s: %d on hand, level %d, order %d' % (x['name'], x['on_hand'], x['level'], x['order']) for x in rep['low']] \
            or ['  Nothing: every item is above its level.']
    if rep['warnings']:
        out += ['', 'Notes'] + ['  - ' + w for w in rep['warnings']]
    out += ['', 'Sample data only. All amounts in USD.']
    return '\n'.join(out) + '\n'


def html(rep):
    e = _h.escape
    td = 'style="%spadding:6px 10px;border-bottom:1px solid #e3e6ea;font-size:14px;%s"'
    p = []
    if rep['kind'] == 'test':
        p.append('<div style="%sbackground:#fff4d6;color:#7a5200;border:1px solid #f0d28a;border-radius:6px;padding:8px 12px;'
                 'margin:0 0 14px;font-size:14px;"><b>TEST REPORT</b>: sent from the Daily Sales Report page, not the evening send.</div>' % FONT)
    p.append('<h1 style="%sfont-size:20px;color:#1d2a38;margin:0 0 4px;">Harbor &amp; Pine daily sales</h1>' % FONT)
    p.append('<p style="%scolor:#5a6775;font-size:13px;margin:0 0 14px;">%s</p>' % (FONT, e(_scope(rep))))
    t = rep['today']
    p.append('<table cellspacing="0" cellpadding="0" style="margin:0 0 16px;"><tr>')
    for label, val in (('Sales', usd(t['sales'])), ('Orders', str(t['orders'])), ('Average order', usd(t['avg_order'])),
                       ('Margin', '%.1f%%' % t['margin_pct'])):
        p.append('<td style="%spadding:10px 16px 10px 0;"><div style="font-size:12px;color:#5a6775;">%s</div>'
                 '<div style="font-size:24px;font-weight:bold;color:#1d2a38;">%s</div></td>' % (FONT, label, e(val)))
    p.append('</tr></table>')
    p.append('<table cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:0 0 18px;">')
    p.append('<tr>' + ''.join('<th align="left" %s>%s</th>' % (td % (FONT, 'color:#5a6775;font-weight:normal;'), h)
                              for h in ('', 'Today', 'Same day last week', 'Change')) + '</tr>')
    for r in _rows(rep):
        col = '#1f7a3d' if r[3].startswith('+') else '#b3261e' if r[3].startswith('-') and r[3] != '-' else '#1d2a38'
        p.append('<tr><td %s>%s</td><td %s>%s</td><td %s>%s</td><td %s>%s</td></tr>' % (
            td % (FONT, 'color:#1d2a38;'), e(r[0]), td % (FONT, 'font-weight:bold;'), e(r[1]),
            td % (FONT, 'color:#5a6775;'), e(r[2]), td % (FONT, 'color:%s;' % col), e(r[3])))
    p.append('</table>')

    def section(title, items, empty):
        p.append('<h2 style="%sfont-size:16px;color:#1d2a38;margin:0 0 6px;">%s</h2>' % (FONT, title))
        if items:
            p.append('<ol style="%sfont-size:14px;color:#1d2a38;margin:0 0 16px;padding-left:22px;">%s</ol>' % (
                FONT, ''.join('<li style="margin:0 0 3px;">%s</li>' % x for x in items)))
        else:
            p.append('<p style="%sfont-size:14px;color:#5a6775;margin:0 0 16px;">%s</p>' % (FONT, e(empty)))

    section('Top products', ['%s &times;%d &middot; <b>%s</b>' % (e(x['name']), x['qty'], usd(x['revenue'])) for x in t['top']],
            'No orders yet.')
    section('Below the reorder level',
            ['<b>%s</b>: %d on hand, level %d &middot; order %d' % (e(x['name']), x['on_hand'], x['level'], x['order'])
             for x in rep['low']],
            'Every item is above its level.' if rep['stock_known'] else 'Not known: no stock from Stock Keeper yet.')
    if rep['warnings']:
        p.append('<div style="%sfont-size:13px;color:#7a5200;background:#fffaf0;border-left:3px solid #f0b429;padding:8px 12px;'
                 'margin:0 0 16px;">%s</div>' % (FONT, '<br>'.join(e(w) for w in rep['warnings'])))
    p.append('<p style="%sfont-size:12px;color:#8a95a1;margin:0;">Sample data only. All amounts in USD.</p>' % FONT)
    return '<!doctype html><html><body style="margin:0;padding:20px;background:#ffffff;">%s</body></html>' % ''.join(p)
