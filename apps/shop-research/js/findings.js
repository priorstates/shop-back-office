// Each study's short plain finding, from its numbers.
import { t, locale } from './i18n.js';
import { num, usd, pct, hh, dayName } from './views.js';

const list = a => new Intl.ListFormat(locale, { type: 'conjunction' }).format(a);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

export function basket(b) {
  const out = [t('b1', { multi: num(b.multi_share * 100) })];
  const top = b.top[0];
  if (b.strong && top) {
    out.push(t('b2', { strong: b.strong, a: top.a_name, b: top.b_name, lift: num(top.lift, 1), n: top.orders,
      conf: num(top.conf_ab * 100) }));
  } else out.push(t('b2none'));
  if (top && Math.max(...b.top.map(r => r.orders)) < 30) out.push(t('b3', { n: Math.max(...b.top.map(r => r.orders)) }));
  out.push(b.bundles.length ? t('bund', { list: list(b.bundles.map(x => `${x.name} (${x.orders})`)) }) : t('bundNone'));
  return out;
}

export function hours(h) {
  const p = h.peak, out = [];
  out.push(t('h1', { day: dayName(p.weekday), hour: hh(p.hour), sales: usd(p.sales),
    from: hh(h.best3.from), to: hh(h.best3.from + 3), share: num(h.best3.share * 100) }));
  out.push(t('h2', { best: dayName(h.best_day), bv: usd(h.by_day[h.best_day]),
    worst: dayName(h.worst_day), wv: usd(h.by_day[h.worst_day]) }));
  if (h.quiet.length) out.push(t('h3', { list: list(h.quiet.map(([a, b]) => `${hh(a)}–${hh(b + 1)}`)) }));
  return out;
}

export function reorder(r) {
  const s = r.summary, it = r.items.filter(i => ['low', 'ok', 'high'].includes(i.verdict)), out = [];
  out.push(t(s.high ? 'r1' : 'r1b', { low: s.low, ok: s.ok, high: s.high, n: it.length }));
  const low = it.filter(i => i.verdict === 'low');
  if (low.length) {
    const ok = it.filter(i => i.verdict !== 'low').map(i => i.lead_days);
    // the lead time from which 7 days stops being enough: the shortest lead among the "too low"
    // items that is longer than every lead where it is still enough
    const okMax = ok.length ? Math.max(...ok) : 0;
    const lead = Math.min(...low.map(i => i.lead_days).filter(l => l > okMax).concat([Infinity]));
    out.push(t('r2', { lead: isFinite(lead) ? lead : Math.min(...low.map(i => i.lead_days)),
      cov: num(median(low.map(i => i.covers))) }));
  }
  const high = it.filter(i => i.verdict === 'high');
  if (high.length) out.push(t('r3', { list: list(high.slice(0, 5).map(i => i.name)) }));
  if (r.stock_rows) out.push(s.stockout_items ? t('r4', { items: s.stockout_items, days: num(s.stockout_days), low: s.stockout_low }) : t('r4none'));
  else out.push(t('noStock'));
  out.push(t('owner'));
  return out;
}
