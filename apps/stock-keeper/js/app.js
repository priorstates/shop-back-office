import { t, applyLabels, lang } from './i18n.js';

// The same defaults as the service's (remote/conf.py DEFAULTS).
const DEFAULTS = { reorder_days: 7, cover_days: 14, min_level: 3, lead_days: 5, opening_stock: 40 };
const DAY = 86400;
const $ = id => document.getElementById(id);
let stock = [], stockT = 0, alerts = [], ledger = [], filter = 'all', settings = { ...DEFAULTS };

// ---- light and dark
function theme() {
  let m = document.documentElement.getAttribute('data-palmtop-theme') || localStorage.getItem('desk:theme');
  if (m !== 'light' && m !== 'dark') m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = m;
}
theme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palmtop-theme'] });
if (forge.onTheme) forge.onTheme(theme);
applyLabels();

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => (n == null ? '–' : Number(n).toLocaleString(lang));
const when = s => new Date(s * 1000).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
function ago(s) {
  const d = Math.max(0, Date.now() / 1000 - s);
  const v = d < 90 ? Math.round(d) + ' s' : d < 5400 ? Math.round(d / 60) + ' min' : Math.round(d / 3600) + ' h';
  return t('ago', { s: v });
}

async function read(name, since, limit) {
  try { return (await forge.stream.read('', name, { since, limit })) || []; } catch (e) { forge.log('stream ' + name, String(e)); return []; }
}

// The newest row of each item from the stock stream's latest pass.
async function loadStock() {
  const rows = await read('stock', Date.now() / 1000 - 600, 2000);
  if (!rows.length) return;
  const last = rows[rows.length - 1].t;
  const by = new Map();
  for (const r of rows) if (r.t >= last - 5) by.set(r.sku, r);
  stock = [...by.values()].sort((a, b) => (b.below - a.below) || a.sku.localeCompare(b.sku));
  stockT = last;
}

async function load() {
  await loadStock();
  alerts = (await read('reorder_alerts', Date.now() / 1000 - 7 * DAY, 500)).reverse();
  ledger = (await read('ledger', Date.now() / 1000 - 2 * DAY, 300)).reverse();
  try { if (forge.services && forge.services.settings) settings = { ...DEFAULTS, ...((await forge.services.settings()) || {}) }; } catch (e) { /* defaults */ }
  render();
}

function render() {
  const below = stock.filter(r => r.below);
  $('nItems').textContent = stock.length ? num(stock.length) : '–';
  $('nBelow').textContent = stock.length ? num(below.length) : '–';
  $('belowCard').classList.toggle('warn', below.length > 0);
  $('nAlerts').textContent = num(alerts.length);
  $('updated').textContent = stockT ? t('updated') + ' ' + ago(stockT) : '';
  $('rule').textContent = t('rule', { r: settings.reorder_days, m: settings.min_level, c: settings.cover_days });

  const q = $('q').value.trim().toLowerCase();
  const rows = stock.filter(r => (filter === 'all' || r.below) &&
    (!q || (r.sku + ' ' + r.name + ' ' + r.category).toLowerCase().includes(q)));
  $('stock').tBodies[0].innerHTML = rows.map(r => `<tr class="${r.below ? 'low' : ''}">
    <td class="mono">${esc(r.sku)}</td><td>${esc(r.name)}</td><td class="muted">${esc(r.category)}</td>
    <td class="n"><b>${num(r.on_hand)}</b>${r.on_order ? ` <span class="muted">+${num(r.on_order)}</span>` : ''}</td><td class="n">${num(r.reorder_level)}</td><td class="n">${num(r.sold_7d)}</td>
    <td><span class="pill ${r.below ? 'bad' : 'good'}">${t(r.below ? 'low' : 'ok')}</span></td></tr>`).join('');
  $('noStock').hidden = stock.length > 0;
  $('stock').hidden = !stock.length;

  $('alerts').innerHTML = alerts.slice(0, 30).map(a => `<li>
    <div class="row"><b>${esc(a.name || a.sku)}</b><span class="mono muted">${esc(a.sku)}</span></div>
    <div class="row muted"><span>${t('onHand')} ${num(a.on_hand)} · ${t('level')} ${num(a.reorder_level)}</span>
      <span>${when(a.t)}</span></div>
    <div class="row"><span class="sug">${t('suggest')}: <b>${num(a.suggested_qty)}</b></span>
      <span class="muted">${esc(a.supplier || '')}${a.lead_days != null ? ' · ' + t('lead') + ' ' + t('days', { n: a.lead_days }) : ''}</span></div>
  </li>`).join('');
  $('noAlerts').hidden = alerts.length > 0;

  $('ledger').tBodies[0].innerHTML = ledger.slice(0, 150).map(r => `<tr>
    <td class="muted">${when(r.t)}</td><td class="mono">${esc(r.sku)}</td>
    <td class="n ${r.change < 0 ? 'down' : 'up'}">${r.change > 0 ? '+' : ''}${num(r.change)}</td>
    <td>${t('r_' + r.reason)}</td><td class="mono muted">${esc(r.ref)}</td></tr>`).join('');
  $('noLedger').hidden = ledger.length > 0;
  $('ledger').hidden = !ledger.length;

  if (window.kit && kit.glance && stock.length) {
    kit.glance(below.length ? { text: t('glance', { n: below.length }), attention: true } : t('glanceOk'));
  }
}

$('q').addEventListener('input', render);
for (const [id, f] of [['fAll', 'all'], ['fBelow', 'below']]) {
  $(id).addEventListener('click', () => {
    filter = f;
    $('fAll').classList.toggle('on', f === 'all');
    $('fBelow').classList.toggle('on', f === 'below');
    render();
  });
}

try { if (forge.services && forge.services.panel) forge.services.panel($('panel')); } catch (e) { forge.log('panel', String(e)); }
load();
setInterval(load, 15000);
setInterval(() => { if (stockT) $('updated').textContent = t('updated') + ' ' + ago(stockT); }, 5000);
