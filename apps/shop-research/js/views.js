// The three studies' charts and tables. Plain HTML, styled in css/app.css.
import { t, locale } from './i18n.js';

export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const num = (n, d = 0) => (n == null ? '—' : Number(n).toLocaleString(locale, { minimumFractionDigits: d, maximumFractionDigits: d }));
export const usd = n => Number(n).toLocaleString(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const pct = (x, d = 0) => num(x * 100, d) + '%';
export const hh = h => String(h % 24).padStart(2, '0') + ':00';
// Monday-first weekday names in the person's language (2024-01-01 was a Monday)
export const dayName = (w, style = 'long') => new Date(2024, 0, 1 + w).toLocaleDateString(locale, { weekday: style });

export function pairs(b) {
  if (!b.top.length) return `<p class="sr-empty">${esc(t('noPairs', { min: b.min_orders }))}</p>`;
  const max = Math.max(...b.top.map(r => r.lift), 2);
  const rows = b.top.map(r => `<tr>
      <td class="sr-pair">${esc(r.a_name)} <span class="sr-plus">+</span> ${esc(r.b_name)}</td>
      <td class="sr-barcell"><span class="sr-track"><span class="sr-bar ${r.lift >= 1.5 ? 'sr-strong' : ''}" style="width:${(r.lift / max * 100).toFixed(1)}%"></span>
        <span class="sr-one" style="left:${(1 / max * 100).toFixed(1)}%"></span></span><b>${num(r.lift, 2)}×</b></td>
      <td class="sr-n">${num(r.orders)}</td><td class="sr-n">${pct(r.support, 1)}</td>
      <td class="sr-n">${pct(r.conf_ab)} / ${pct(r.conf_ba)}</td></tr>`).join('');
  return `<table class="sr-table"><thead><tr><th>${t('pair')}</th><th>${t('lift')}</th><th class="sr-n">${t('orders')}</th>
    <th class="sr-n">${t('support')}</th><th class="sr-n">${t('conf')}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="sr-help">${esc(t('liftHelp'))}</p>`;
}

export function heatmap(h) {
  const m = h.avg_sales, max = Math.max(...m.flat(), 1);
  let out = '<div class="sr-heat" role="img"><span></span>';
  for (let c = 0; c < 24; c++) out += `<span class="sr-hx">${c % 3 === 0 ? hh(c) : ''}</span>`;
  out += '<span class="sr-hx">Σ</span>';
  for (let w = 0; w < 7; w++) {
    out += `<span class="sr-hy">${esc(dayName(w, 'short'))}</span>`;
    for (let c = 0; c < 24; c++) {
      const v = m[w][c], a = v / max;
      out += `<span class="sr-cell" style="--a:${a.toFixed(3)}" title="${esc(dayName(w))} ${hh(c)}–${hh(c + 1)}: ${usd(v)} · ${num(h.avg_orders[w][c], 1)} ${esc(t('orders').toLowerCase())}"></span>`;
    }
    out += `<span class="sr-hsum">${usd(h.by_day[w])}</span>`;
  }
  return out + `</div><p class="sr-help">${esc(t('heatHelp'))}</p>`;
}

export function reorder(r) {
  const items = r.items, max = Math.max(...items.map(i => Math.max(i.rule_level || 0, i.needed || 0)), 1);
  const rows = items.map(i => {
    const sup = i.suppliers.length > 1
      ? i.suppliers.map(s => `${s.supplier}: ${s.lead_days} d → ${num(s.needed)}`).join('\n') : '';
    return `<tr class="sr-v-${i.verdict}">
      <td class="sr-pair">${esc(i.name)} <small>${esc(i.sku)}</small></td>
      <td class="sr-n">${num(i.mean, 1)} <small>± ${num(i.sd, 1)}</small></td>
      <td title="${esc(sup)}">${esc(i.supplier || '—')}</td>
      <td class="sr-n">${i.lead_days == null ? '—' : i.lead_days + ' d'}</td>
      <td class="sr-barcell sr-lv"><span class="sr-track"><span class="sr-bar" style="width:${((i.rule_level || 0) / max * 100).toFixed(1)}%"></span>
        ${i.needed != null ? `<span class="sr-need" style="left:${(i.needed / max * 100).toFixed(1)}%"></span>` : ''}</span><b>${num(i.rule_level)} / ${num(i.needed)}</b></td>
      <td class="sr-n">${i.covers == null ? '—' : i.covers + '%'}</td>
      <td class="sr-n">${num(i.cover_days, 1)}</td>
      <td class="sr-n">${i.stock_days ? num(i.stockout_days) : '—'}</td>
      <td><span class="sr-chip">${esc(t(i.verdict))}</span></td></tr>`;
  }).join('');
  return `<div class="sr-scroll"><table class="sr-table sr-reorder"><thead><tr>
    <th>${t('item')}</th><th class="sr-n">${t('perDay')}</th><th>${t('supplier')}</th><th class="sr-n">${t('lead')}</th>
    <th>${t('ruleVsNeed')}</th><th class="sr-n">${t('covers')}</th><th class="sr-n">${t('cover')}</th>
    <th class="sr-n">${t('outs')}</th><th>${t('verdict')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="sr-help">${esc(t('needHelp', { s: num(r.service) }))}</p>`;
}

export function bySupplier(r) {
  const rows = r.summary.suppliers.map(g => `<tr><td>${esc(g.supplier)}</td><td class="sr-n">${g.items}</td>
    <td class="sr-n">${g.lead_min === g.lead_max ? g.lead_min : g.lead_min + '–' + g.lead_max} d</td>
    <td class="sr-n sr-lowc">${g.low}</td><td class="sr-n">${g.high}</td><td class="sr-n">${num(g.stockout_days)}</td></tr>`).join('');
  return `<h3>${t('bySup')}</h3><table class="sr-table sr-small"><thead><tr><th>${t('supplier')}</th><th class="sr-n">${t('items')}</th>
    <th class="sr-n">${t('lead')}</th><th class="sr-n">${t('low')}</th><th class="sr-n">${t('high')}</th><th class="sr-n">${t('outs')}</th></tr></thead>
    <tbody>${rows}</tbody></table>`;
}
