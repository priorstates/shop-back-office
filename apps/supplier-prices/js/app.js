import { t, applyLabels, col } from './i18n.js';
import { DEFAULTS, load, view } from './data.js';
import { draw, COLORS } from './chart.js';

const $ = id => document.getElementById(id);
const locale = ['en-US', 'zh-CN', 'zh-TW', 'es', 'pt-BR'][col];
const money = v => v == null ? '—' : '$' + Number(v).toFixed(2);
const day = s => new Date(s * 1000).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
const when = s => new Date(s * 1000).toLocaleString(locale, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const pct = p => (p > 0 ? '▲ +' : '▼ −') + Math.abs(p).toFixed(1) + '%';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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
$('legend').textContent = t('legend', { d: DEFAULTS.flagDays });

let V = null, tab = forge.kv.get('tab') || 'grid', item = forge.kv.get('item') || '';

function show(name) {
  tab = name; forge.kv.set('tab', name);
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === name);
  for (const s of document.querySelectorAll('.sp-screen')) s.hidden = !V || s.id !== name;
  if (V && name === 'history') renderHistory();
}
for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => show(b.dataset.tab);

// ---- 1. grid
function renderGrid() {
  const q = $('q').value.trim().toLowerCase(), sups = V.suppliers;
  const rows = V.items.filter(i => !q || (i.name + ' ' + i.sku + ' ' + i.category).toLowerCase().includes(q));
  let h = `<thead><tr><th class="l">${t('item')}</th><th>${t('price')}</th>` +
    sups.map(s => `<th>${esc(s)}</th>`).join('') + `<th>${t('margin')}</th></tr></thead><tbody>`;
  let cat = null;
  for (const i of rows) {
    if (i.category !== cat) { cat = i.category; h += `<tr class="sp-cat"><td colspan="${sups.length + 3}">${esc(cat)}</td></tr>`; }
    h += `<tr class="sp-row" data-sku="${esc(i.sku)}"><td class="l"><b>${esc(i.name)}</b><small>${esc(i.sku)}</small></td><td>${money(i.price)}</td>`;
    for (const s of sups) {
      const c = i.costs[s];
      if (!c) { h += '<td class="sp-none">—</td>'; continue; }
      const best = i.cheapest && i.cheapest.supplier === s;
      const flag = c.pct != null ? `<span class="sp-flag ${c.pct > 0 ? 'up' : 'down'}" title="${t('was', { p: money(c.was) })}">${pct(c.pct)}</span>` : '';
      h += `<td class="${best ? 'sp-best' : ''}" title="${esc(s)} · ${t('lead', { n: c.lead_days ?? '?' })}">${money(c.unit_cost)}${flag}</td>`;
    }
    h += `<td>${i.margin ? i.margin.pct.toFixed(1) + '%' : '—'}</td></tr>`;
  }
  if (!rows.length) h += `<tr><td colspan="${sups.length + 3}" class="sp-muted">${t('none')}</td></tr>`;
  $('gridTable').innerHTML = h + '</tbody>';
}
$('q').oninput = () => V && renderGrid();
$('gridTable').onclick = e => {
  const r = e.target.closest('.sp-row');
  if (r) { pickItem(r.dataset.sku); show('history'); }
};

// ---- 2. item history
function pickItem(sku) { item = sku; forge.kv.set('item', sku); $('item').value = sku; }
function renderHistory() {
  if (!V.items.some(i => i.sku === item) && V.items.length) pickItem(V.items[0].sku);
  const it = V.items.find(i => i.sku === item), lines = V.history[item] || {};
  const sups = V.suppliers.filter(s => lines[s]);
  $('histNow').innerHTML = it ? `<b>${esc(it.name)}</b> · ${t('price')} ${money(it.price)}` +
    (it.cheapest ? ` · ${t('cheapest')}: ${esc(it.cheapest.supplier)} ${money(it.cheapest.unit_cost)}` : '') : '';
  if (!sups.length) { $('chart').textContent = ''; $('keys').textContent = t('noHist'); return; }
  draw($('chart'), lines, V.suppliers, V.now, money, day);
  $('keys').innerHTML = sups.map(s => {
    const c = it.costs[s];
    return `<span class="sp-key"><i style="background:${COLORS[V.suppliers.indexOf(s) % COLORS.length]}"></i>${esc(s)} <b>${money(c && c.unit_cost)}</b>` +
      (c && c.pct != null ? ` <span class="sp-flag ${c.pct > 0 ? 'up' : 'down'}">${pct(c.pct)}</span>` : '') + '</span>';
  }).join('');
}
$('item').onchange = () => { pickItem($('item').value); renderHistory(); };

// ---- 3. changes
function renderChanges() {
  const since = V.now - DEFAULTS.flagDays * 86400;
  const list = $('weekOnly').checked ? V.changes.filter(c => c.t >= since) : V.changes;
  $('chCount').textContent = t('glance', { n: V.week });
  let h = `<thead><tr><th class="l">${t('when')}</th><th class="l">${t('item')}</th><th class="l">${t('supplier')}</th><th>${t('oldNew')}</th><th>${t('change')}</th></tr></thead><tbody>`;
  for (const c of list) {
    h += `<tr class="sp-row${c.t >= since ? ' sp-recent' : ''}" data-sku="${esc(c.sku)}"><td class="l">${when(c.t)}</td><td class="l">${esc(c.name)}</td><td class="l">${esc(c.supplier)}</td>` +
      `<td>${money(c.old)} → ${money(c.new)}</td><td>${c.pct == null ? '' : `<span class="sp-flag ${c.pct > 0 ? 'up' : 'down'}">${pct(c.pct)}</span>`}</td></tr>`;
  }
  if (!list.length) h += `<tr><td colspan="5" class="sp-muted">${t('noChanges')}</td></tr>`;
  $('chTable').innerHTML = h + '</tbody>';
}
$('weekOnly').onchange = () => { forge.kv.set('weekOnly', $('weekOnly').checked ? '1' : ''); renderChanges(); };
$('weekOnly').checked = !!forge.kv.get('weekOnly');
$('chTable').onclick = e => {
  const r = e.target.closest('.sp-row');
  if (r) { pickItem(r.dataset.sku); show('history'); }
};

function glance() {
  if (!window.kit || !kit.glance) return;
  kit.glance(V.week === 1 ? t('glance1') : t('glance', { n: V.week }));
}

async function refresh() {
  try {
    const d = await load();
    V = await view(d);
    $('sample').hidden = !d.sample;
    $('status').hidden = true;
    $('item').innerHTML = V.items.map(i => `<option value="${esc(i.sku)}">${esc(i.name)} (${esc(i.sku)})</option>`).join('');
    if (item) $('item').value = item;
    $('updated').textContent = '· ' + t('updated', { t: when(Date.now() / 1000) });
    renderGrid(); renderChanges(); show(tab); glance();
  } catch (e) {
    forge.log('refresh failed', String(e && e.message || e), e && e.traceback || '');
    if (!V) { $('status').textContent = t('failed', { e: e && e.message || e }); $('status').hidden = false; }
  }
}
show(tab);
refresh();
setInterval(refresh, DEFAULTS.refreshMs);
