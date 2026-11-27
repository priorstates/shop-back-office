import { t, lang } from './i18n.js';

const $ = (s) => document.querySelector(s);
const usd = new Intl.NumberFormat(lang === 'zh-hant' ? 'zh-TW' : lang, { style: 'currency', currency: 'USD' });
const hhmm = (sec) => new Date(sec * 1000).toLocaleString(lang === 'zh-hant' ? 'zh-TW' : lang,
  { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function theme() {
  const set = (m) => document.documentElement.dataset.theme = m;
  const attr = document.documentElement.getAttribute('data-palmtop-theme');
  const pref = localStorage.getItem('desk:theme') || 'system';
  const sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  set(attr || (pref === 'system' ? sys : pref));
}
theme();
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palmtop-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

document.title = t.title;
document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t[el.dataset.t]; });

try { forge.services.panel($('#panel')); } catch (e) { forge.log('panel', String(e)); }

async function read(name, since, limit = 5000) {
  try { return await forge.stream.read('', name, { since, limit }); } catch (e) { return []; }
}
const at = (r) => r.at || r.t;

function card(n, l) { return `<div class="card"><div class="n">${n}</div><div class="l">${l}</div></div>`; }
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function refresh() {
  const now = Date.now() / 1000;
  const [orders, events, returns, deliveries] = await Promise.all([
    read('orders', now - 86400), read('order_events', now - 86400 * 7, 20000),
    read('returns', now - 86400 * 7), read('deliveries', now - 86400 * 7)]);
  const last = orders.length ? at(orders[orders.length - 1]) : now;
  const day = orders.filter((o) => at(o) > last - 86400);
  const hour = orders.filter((o) => at(o) > last - 3600);
  const sales = day.reduce((s, o) => s + (+o.total || 0), 0);
  $('#cards').innerHTML = card(day.length, t.orders24) + card(usd.format(sales), t.sales24) +
    card(hour.length, t.perHour) + card(returns.length, t.returns7) + card(deliveries.length, t.deliv7);
  if (window.kit && kit.glance) kit.glance(hour.length + ' orders/hour');

  const status = {};
  for (const e of events) status[e.order_id] = e.status;
  const rows = orders.slice(-15).reverse();
  $('#empty').hidden = rows.length > 0;
  $('.tablewrap').hidden = !rows.length;
  $('#orders thead').innerHTML = rows.length ? `<tr><th>${t.when}</th><th>${t.order}</th><th>${t.customer}</th>` +
    `<th class="num">${t.items}</th><th>${t.bundle}</th><th class="num">${t.total}</th><th>${t.status}</th></tr>` : '';
  $('#orders tbody').innerHTML = rows.map((o) => {
    const st = status[o.order_id] || 'new';
    const n = (o.items || []).reduce((s, i) => s + (+i.qty || 0), 0);
    return `<tr><td>${hhmm(at(o))}</td><td>${esc(o.order_id)}</td><td>${esc(o.customer_name)}</td>` +
      `<td class="num">${n}</td><td>${esc(o.bundle || '')}</td><td class="num">${usd.format(+o.total || 0)}</td>` +
      `<td><span class="st ${st}">${esc(t.st[st] || st)}</span></td></tr>`;
  }).join('');

  let list = [];
  try { list = await forge.stream.list('') || []; } catch (e) { /* not deployed yet */ }
  const names = ['catalog', 'orders', 'order_events', 'returns', 'supplier_prices', 'deliveries'];
  $('#streams').innerHTML = names.map((n) => {
    const s = list.find((x) => x.name === n);
    const age = s && s.age != null ? ago(s.age) : t.never;
    return `<li><b>${n}</b> · ${age}</li>`;
  }).join('');
}

function ago(sec) {
  sec = Math.max(0, Math.round(sec));
  const v = sec < 90 ? sec + ' s' : sec < 5400 ? Math.round(sec / 60) + ' min' : Math.round(sec / 3600) + ' h';
  return lang.startsWith('zh') ? v + t.ago : lang === 'en' ? v + ' ' + t.ago : t.ago + ' ' + v;
}

refresh();
setInterval(refresh, 10000);
