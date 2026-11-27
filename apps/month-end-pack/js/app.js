import { t, LANG } from './i18n.js';
import { load, lines } from './data.js';
import { toCSV, save } from './csv.js';

// Settings the owner can change (kept in kv 'settings').
const DEFAULTS = { tz: 'America/New_York', shipInNet: false, sampleMonths: 4 };
const settings = { ...DEFAULTS, ...forge.kv.getJSON('settings', {}) };

const $ = s => document.querySelector(s);
const usd = new Intl.NumberFormat(LANG, { style: 'currency', currency: 'USD' });
const num = new Intl.NumberFormat(LANG, { maximumFractionDigits: 0 });
const money = v => usd.format(v || 0);
const pct = v => v == null ? '—' : v.toFixed(1) + '%';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const monthName = m => new Date(m + '-15T12:00:00').toLocaleDateString(LANG, { month: 'long', year: 'numeric' });

let pack = null;
let current = null; // open month, or null for the months table

// columns: [key, label, formatter]
const MONTH_COLS = [
  ['orders', 'orders', v => num.format(v)], ['sales', 'sales', money], ['discounts', 'discounts', money],
  ['shipping', 'shipping', money], ['refunds', 'refunds', money], ['net_sales', 'net', money],
  ['cogs', 'cogs', money], ['margin', 'margin', money], ['margin_pct', 'pct', pct], ['purchases', 'purchases', money]
];
const PART_COLS = [
  ['qty', 'qty', v => num.format(v)], ['sales', 'sales', money], ['discounts', 'discounts', money],
  ['refunds', 'refunds', money], ['net_sales', 'net', money], ['cogs', 'cogs', money],
  ['margin', 'margin', money], ['margin_pct', 'pct', pct]
];

function sumRows(rows) {
  const s = {};
  for (const r of rows) for (const [k] of MONTH_COLS) if (k !== 'margin_pct') s[k] = (s[k] || 0) + (r[k] || 0);
  s.margin_pct = s.net_sales > 0 ? 100 * s.margin / s.net_sales : null;
  return s;
}

function table(cols, rows, first, foot) {
  const head = `<tr><th>${esc(first.label)}</th>${cols.map(c => `<th class="n">${t(c[1])}</th>`).join('')}</tr>`;
  const body = rows.map(r => `<tr${first.click ? ` data-m="${esc(r.month)}" tabindex="0" class="go"` : ''}>
    <td>${first.cell(r)}</td>${cols.map(([k, , f]) => `<td class="n${r[k] < 0 ? ' neg' : ''}">${f(r[k])}</td>`).join('')}</tr>`).join('');
  const ft = foot ? `<tfoot><tr><th>${esc(foot.label)}</th>${cols.map(([k, , f]) => `<th class="n">${f(foot.row[k])}</th>`).join('')}</tr></tfoot>` : '';
  return `<div class="scroll"><table><thead>${head}</thead><tbody>${body}</tbody>${ft}</table></div>`;
}

function note() {
  const n = $('#note');
  const c = pack.counts || {};
  let s = pack.sample ? t('sampleNote') : t('liveNote', {
    o: num.format(c.o || 0), r: num.format(c.r || 0),
    from: c.from ? new Date(c.from * 1000).toLocaleDateString(LANG, { month: 'long', day: 'numeric', year: 'numeric', timeZone: settings.tz }) : '—' });
  if (pack.no_cost?.length) s += ' ' + t('noCost', { s: pack.no_cost.join(', ') });
  n.textContent = s;
  n.className = 'note' + (pack.sample ? ' sample' : '');
}

function showMonths() {
  current = null;
  forge.kv.set('month', '');
  $('#crumb').textContent = t('months');
  $('#actions').innerHTML = `<button id="csvSum">${t('csvSummary')}</button><button id="csvAll">${t('csvLines')}</button>`;
  $('#view').innerHTML = table(MONTH_COLS, pack.months,
    { label: t('month'), click: true, cell: r => `<span class="mlink">${esc(monthName(r.month))}</span>` },
    { label: t('total'), row: sumRows(pack.months) }) + `<p class="how">${t('howNote')}</p>`;
  $('#csvSum').onclick = exportSummary;
  $('#csvAll').onclick = () => exportLines(null);
}

function cards(m) {
  const k = [['net_sales', 'net', money], ['cogs', 'cogs', money], ['margin', 'margin', money],
             ['margin_pct', 'pct', pct], ['orders', 'orders', v => num.format(v)], ['refunds', 'refunds', money]];
  return `<div class="cards">${k.map(([key, l, f]) => `<div class="card"><div class="cl">${t(l)}</div><div class="cv">${f(m[key])}</div></div>`).join('')}</div>`;
}

function showMonth(month) {
  const m = pack.months.find(x => x.month === month);
  if (!m) return showMonths();
  current = month;
  forge.kv.set('month', month);
  const d = pack.detail[month] || { categories: [], products: [] };
  $('#crumb').innerHTML = `<a href="#" id="back">${t('back')}</a> › ${esc(monthName(month))}`;
  $('#actions').innerHTML = `<button id="print" class="primary">${t('print')}</button><button id="csvM">${t('csvLines')}</button>`;
  $('#view').innerHTML = cards(m) +
    `<p class="small">${t('sales')} ${money(m.sales)} · ${t('discounts')} ${money(m.discounts)} · ${t('shipping')} ${money(m.shipping)} · ${t('returns')} ${num.format(m.returns)} · ${t('purchases')} ${money(m.purchases)}</p>` +
    `<h2>${t('byCat')}</h2>` + table(PART_COLS, d.categories, { label: t('category'), cell: r => esc(r.category) }) +
    `<h2>${t('byProd')}</h2>` + table(PART_COLS, d.products, { label: t('product'), cell: r => `${esc(r.name)} <span class="sku">${esc(r.sku)} · ${esc(r.category)}</span>` });
  $('#back').onclick = e => { e.preventDefault(); showMonths(); };
  $('#print').onclick = () => printMonth(month);
  $('#csvM').onclick = () => exportLines(month);
}

function printMonth(month) {
  fillPrint(month);
  window.print();
}

function fillPrint(month) {
  const m = pack.months.find(x => x.month === month);
  const d = pack.detail[month] || { categories: [] };
  const rows = MONTH_COLS.map(([k, l, f]) => `<tr><td>${t(l)}</td><td class="n">${f(m[k])}</td></tr>`).join('');
  $('#printout').innerHTML = `
    <header><div class="brand">Harbor &amp; Pine</div><div>${t('pack')} · ${esc(monthName(month))}</div></header>
    <h2>${t('totals')}</h2><table class="tot">${rows}</table>
    <h2>${t('byCat')}</h2>${table(PART_COLS, d.categories, { label: t('category'), cell: r => esc(r.category) })}
    <p class="how">${t('howNote')}</p>
    <footer>${t('footer')} · ${t('prepared', { d: new Date().toLocaleDateString(LANG) })}</footer>`;
}

function exportSummary() {
  const head = ['month', 'orders', 'returns', 'sales', 'discounts', 'shipping', 'refunds', 'net_sales', 'cogs', 'margin', 'margin_pct', 'purchases'];
  save(`month-end-summary${pack.sample ? '-example' : ''}.csv`, toCSV(head, [...pack.months].reverse()));
}

async function exportLines(month) {
  const head = ['date', 'kind', 'order_id', 'sku', 'name', 'category', 'qty', 'unit_price', 'sales', 'discount', 'refund', 'cost', 'margin'];
  const rows = await lines(settings, month);
  save(`order-lines-${month || 'all'}${pack.sample ? '-example' : ''}.csv`, toCSV(head, rows));
}

function publish() {
  if (!pack.sample && pack.money) forge.kv.setJSON('money', pack.money);
  const m = pack.months[0];
  if (window.kit?.glance) kit.glance(m ? `${monthName(m.month)}: ${money(m.net_sales)} · ${pct(m.margin_pct)}` : null);
}

async function refresh() {
  $('#note').textContent = t('loading');
  $('#note').className = 'note';
  try {
    pack = await load(settings);
    note();
    publish();
    const pv = new URLSearchParams(location.search).get('print');
    if (pv && pack.months.some(x => x.month === pv)) { document.body.classList.add('preview'); return fillPrint(pv); }
    const want = current || forge.kv.get('month');
    if (want && pack.months.some(x => x.month === want)) showMonth(want); else showMonths();
  } catch (e) {
    forge.log('load failed', e?.traceback || e);
    $('#note').textContent = t('error', { e: e?.message || e });
    $('#note').className = 'note err';
  }
}

function initSettings() {
  $('#setLabel').textContent = t('settings');
  const c = $('#shipInNet');
  c.checked = settings.shipInNet;
  $('#shipLabel').textContent = t('shipInNet');
  c.onchange = () => { settings.shipInNet = c.checked; forge.kv.setJSON('settings', settings); forge.toast(t('saved')); refresh(); };
}

$('#title').textContent = t('title');
$('#refresh').textContent = t('refresh');
$('#refresh').onclick = refresh;
$('#view').addEventListener('click', e => { const r = e.target.closest('tr.go'); if (r) showMonth(r.dataset.m); });
$('#view').addEventListener('keydown', e => { const r = e.target.closest('tr.go'); if (r && e.key === 'Enter') showMonth(r.dataset.m); });
initSettings();
refresh();
