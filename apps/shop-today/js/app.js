import { t, applyLabels, LOCALE } from './i18n.js';
import { sparkline, hourly } from './charts.js';

// Settings the owner may change (kv 'settings'). Days are local days in tz.
const DEFAULTS = {
  tz: 'America/New_York',   // the shop's day
  days: 14,                 // sparkline length
  include_shipping: true,   // sales = order totals (with shipping) minus refunds
  top: 5,
  refreshSec: 5,
};
const SRC = 'shop-simulator';
const settings = { ...DEFAULTS, ...forge.kv.getJSON('settings', {}) };

// ---- theme
function theme() {
  let m = document.documentElement.getAttribute('data-palmtop-theme') || localStorage.getItem('desk:theme') || 'system';
  if (m === 'system') m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = m;
}
theme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palmtop-theme'] });
if (forge.onTheme) forge.onTheme(theme);
applyLabels();

// ---- data
const rows = { orders: [], returns: [], supplier_prices: [], catalog: [] };
const seen = { orders: new Set(), returns: new Set() };
const $ = id => document.getElementById(id);

function add(name, list) {
  let n = 0;
  for (const r of list || []) {
    if (seen[name]) {
      const k = (r.order_id || '') + '|' + r.t;
      if (seen[name].has(k)) continue;
      seen[name].add(k);
    }
    rows[name].push(r); n++;
  }
  return n;
}

async function readAll() {
  const since = Date.now() / 1000 - (settings.days + 8) * 86400;
  await Promise.all(Object.keys(rows).map(async name => {
    try {
      const opt = name === 'catalog' ? { limit: 500 } : { since: name === 'supplier_prices' ? 0 : since, limit: 50000 };
      add(name, await forge.stream.read(SRC, name, opt));
    } catch (e) { forge.log('read', name, String(e)); }
  }));
}

let timer = null;
function soon() { clearTimeout(timer); timer = setTimeout(compute, 300); }

async function compute() {
  try {
    const args = { settings, now: Date.now() / 1000 };
    let d;
    if (rows.orders.length) {
      d = await forge.py('dashboard', { ...args, orders: rows.orders, returns: rows.returns, prices: rows.supplier_prices, catalog: rows.catalog });
    } else {
      d = await forge.py('preview', args);
    }
    render(d);
    $('err').hidden = true;
  } catch (e) {
    $('err').textContent = t('failed', { e: e.message || e });
    $('err').hidden = false;
    forge.log('compute', e.traceback || String(e));
  }
}

// ---- render
const usd = (n, d = 0) => new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'USD', maximumFractionDigits: d, minimumFractionDigits: d }).format(n || 0);
const int = n => new Intl.NumberFormat(LOCALE).format(Math.round(n || 0));

function delta(now, then, isPct) {
  if (then == null) return `<span class="delta flat">${t('noWeek')}</span>`;
  const diff = now - then;
  let txt;
  if (isPct) txt = `${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)} pt`;
  else if (!then) txt = diff ? '+' : '±0';
  else txt = `${diff >= 0 ? '+' : '−'}${Math.abs((100 * diff) / Math.abs(then)).toFixed(0)}%`;
  const cls = Math.abs(diff) < 1e-9 ? 'flat' : diff > 0 ? 'up' : 'down';
  const arrow = cls === 'up' ? '▲' : cls === 'down' ? '▼' : '■';
  return `<span class="delta ${cls}">${arrow} ${txt} <small>${t('vsWeek')}</small></span>`;
}

function tile(id, big, sub, deltaHtml, series) {
  const el = $(id);
  el.querySelector('.big').innerHTML = big;
  el.querySelector('.sub').innerHTML = sub;
  el.querySelector('.cmp').innerHTML = deltaHtml;
  el.querySelector('.sp').innerHTML = sparkline(series) + `<small>${t('days14')}</small>`;
}

function render(d) {
  const a = d.today, w = d.week_ago, days = d.days.slice(-settings.days);
  $('preview').hidden = !d.preview;
  tile('tSales', usd(a.sales), t('salesNote'), delta(a.sales, w && w.sales), days.map(x => x.sales));
  tile('tOrders', int(a.orders), '&nbsp;', delta(a.orders, w && w.orders), days.map(x => x.orders));
  tile('tAvg', usd(a.avg, 2), '&nbsp;', delta(a.avg, w && w.orders ? w.avg : null), days.map(x => x.avg));
  tile('tMargin', a.pct == null ? '–' : `${a.pct.toFixed(1)}%`, usd(a.margin),
    delta(a.pct || 0, w && w.pct != null ? w.pct : null, true), days.map(x => x.margin));

  const top = $('top');
  if (!d.top.length) top.innerHTML = `<li class="empty">${t('noTop')}</li>`;
  else {
    const max = Math.max(...d.top.map(p => p.sales), 1);
    top.innerHTML = d.top.map((p, i) => `<li><span class="rank">${i + 1}</span>
      <span class="pn">${esc(p.name)}<small>${int(p.qty)} ${t('units')}</small></span>
      <span class="pbar"><i style="width:${(100 * Math.max(0, p.sales)) / max}%"></i></span>
      <b>${usd(p.sales)}</b></li>`).join('');
  }
  const hFmt = h => new Intl.DateTimeFormat(LOCALE, { hour: 'numeric' }).format(new Date(2020, 0, 1, h));
  $('hours').innerHTML = hourly(d.hours_today, d.hours_yesterday, d.hour_now, { title: t('hours'), hour: hFmt });

  $('miss').hidden = !d.missing_costs.length;
  if (d.missing_costs.length) $('miss').textContent = t('missing', { s: d.missing_costs.join(', ') });
  const tm = new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: '2-digit', timeZone: d.tz }).format(new Date(d.now * 1000));
  $('updated').textContent = t('updated', { t: tm, z: d.tz.replace('_', ' ') });

  if (window.kit && kit.glance) kit.glance(d.preview ? null : t('glance', { s: usd(a.sales), n: int(a.orders) }).slice(0, 60));
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---- start
(async () => {
  await readAll();
  await compute();
  const every = Math.max(2, settings.refreshSec) * 1000;
  for (const name of Object.keys(rows)) {
    try {
      forge.stream.subscribe(SRC, name, list => { if (add(name, list)) soon(); }, { every });
    } catch (e) { forge.log('subscribe', name, String(e)); }
  }
  setInterval(compute, 60000); // the clock moves "same time last week" and the hour bars
})();
