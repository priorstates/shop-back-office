import { t } from './i18n.js';
import { data, tsOf, codeMessages, monthStats } from './data.js';
import { usd, day, monthName, esc, badge } from './fmt.js';

const tile = (label, value, sub = '') =>
  `<div class="cu-tile"><h3>${esc(label)}</h3><div class="cu-v">${value}</div>${sub ? `<p>${sub}</p>` : ''}</div>`;

// ---- one customer: totals, their orders (each opens its lines) and the 10% codes
export function showCustomer(el, id) {
  const c = data.customers.find(x => x.id === id);
  if (!c) { el.innerHTML = `<a class="cu-back" href="#list">${t('back')}</a><p class="cu-empty">${t('none')}</p>`; return; }
  const orders = [...(data.byCustomer.get(id) || [])].sort((a, b) => tsOf(b) - tsOf(a));
  const sent = codeMessages(c);
  el.innerHTML = `
    <a class="cu-back" href="#list">${t('back')}</a>
    <div class="cu-who"><h2>${esc(c.name)}</h2>${badge(c)}<span class="cu-mail">${esc(c.email)}</span></div>
    <div class="cu-tiles">
      ${tile(t('orders'), c.orders, `${t('first')}: ${day(c.first)}`)}
      ${tile(t('net'), usd(c.net), `${t('gross')} ${usd(c.gross)} · ${t('refunds')} ${usd(c.refunds)}`)}
      ${tile(t('last'), day(c.last))}
      ${tile(t('codes'), t('codesLine', { s: c.sent, u: c.used }))}
    </div>
    <h3 class="cu-h">${t('hisOrders')}</h3>
    <div class="cu-table-wrap"><table class="cu-table cu-orders">
      <thead><tr><th>${t('date')}</th><th>${t('order')}</th><th class="num">${t('items')}</th>
        <th>${t('code')}</th><th class="num">${t('total')}</th><th class="num">${t('refund')}</th></tr></thead>
      <tbody>${orders.map(orderRow).join('')}</tbody>
    </table></div>
    <h3 class="cu-h">${t('sent')}</h3>
    ${sent.length ? `<div class="cu-table-wrap"><table class="cu-table">
      <thead><tr><th>${t('date')}</th><th>${t('order')}</th><th>${t('subject')}</th></tr></thead>
      <tbody>${sent.map(m => `<tr><td>${day(tsOf(m))}</td><td>${esc(m.order_id || '')}</td>
        <td>${esc(m.subject || m.template || '')}${m.ok === false ? ` <span class="cu-badge bad">${t('failedSend')}</span>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : `<p class="cu-empty">${t('noSent')}</p>`}`;
  el.querySelector('.cu-orders').onclick = e => {
    const a = e.target.closest('a[data-o]'); if (!a) return;
    e.preventDefault();
    const row = el.querySelector(`tr.cu-lines[data-o="${CSS.escape(a.dataset.o)}"]`);
    row.hidden = !row.hidden;
    a.setAttribute('aria-expanded', String(!row.hidden));
  };
  window.scrollTo(0, 0);
}

function orderRow(o) {
  const refund = data.refunds[o.order_id] || 0;
  const items = o.items || [];
  const n = items.reduce((s, i) => s + (Number(i.qty) || 0), 0);
  const lines = items.map(i => {
    const q = Number(i.qty) || 0, p = Number(i.unit_price) || 0;
    return `<tr><td>${esc(data.names[i.sku] || i.name || i.sku)} <span class="cu-sku">${esc(i.sku)}</span></td>
      <td class="num">${q}</td><td class="num">${usd(p)}</td><td class="num">${usd(q * p)}</td></tr>`;
  }).join('');
  const foot = [[t('subtotal'), o.subtotal], [t('discount'), -(Number(o.discount) || 0)], [t('shipping'), o.shipping],
    [t('total'), o.total]].filter(([, v]) => v != null && Number(v) !== 0 || v === o.total)
    .map(([k, v]) => `<tr class="cu-sum"><td colspan="3">${k}</td><td class="num">${usd(v)}</td></tr>`).join('');
  return `<tr>
      <td>${day(tsOf(o))}</td>
      <td><a href="#" data-o="${esc(o.order_id)}" aria-expanded="false">${esc(o.order_id)}</a></td>
      <td class="num">${n}</td>
      <td>${o.discount_code ? `<span class="cu-code">${esc(o.discount_code)}</span>` : ''}</td>
      <td class="num">${usd(o.total)}</td>
      <td class="num">${refund ? '−' + usd(refund) : ''}</td>
    </tr>
    <tr class="cu-lines" data-o="${esc(o.order_id)}" hidden><td colspan="6">
      <table class="cu-sub"><caption>${t('lines', { o: esc(o.order_id) })}</caption>
        <thead><tr><th>${t('product')}</th><th class="num">${t('qty')}</th><th class="num">${t('price')}</th><th class="num">${t('amount')}</th></tr></thead>
        <tbody>${lines}${foot}</tbody></table>
    </td></tr>`;
}

// ---- this month: new vs repeat, the repeat share, and the five months before
export function showSummary(el) {
  const now = new Date();
  const m = monthStats(now);
  const past = [];
  for (let i = 5; i >= 0; i--) past.push(monthStats(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  const top = Math.max(1, ...past.map(p => p.active));
  const all = data.customers.length, rep = data.customers.filter(c => c.orders > 1).length;
  const pct = x => Math.round(x * 100) + '%';
  el.innerHTML = `
    <div class="cu-tiles">
      ${tile(t('newMonth'), m.newN.toLocaleString())}
      ${tile(t('repeatMonth'), m.repeat.toLocaleString())}
      ${tile(t('share'), pct(m.share), esc(t('activeLine', { n: m.active.toLocaleString(), m: monthName(m.from) })))}
    </div>
    <p class="cu-muted">${esc(t('howNew'))}</p>
    <h3 class="cu-h">${t('months')}</h3>
    <div class="cu-bars">${past.map(p => `
      <div class="cu-bar-row">
        <span class="cu-bar-label">${esc(monthName(p.from))}</span>
        <div class="cu-bar"><span class="new" style="width:${100 * p.newN / top}%"></span><span class="rep" style="width:${100 * p.repeat / top}%"></span></div>
        <span class="cu-bar-val">${p.newN} ${esc(t('new'))} · ${p.repeat} ${esc(t('repeat'))} · ${pct(p.share)}</span>
      </div>`).join('')}
    </div>
    <p class="cu-muted">${esc(t('overall', { n: all.toLocaleString(), p: rep.toLocaleString() }))}</p>`;
}
