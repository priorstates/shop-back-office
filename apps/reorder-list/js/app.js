import { t, usd, lang } from './i18n.js';
import { settings, saveSettings, state, load, open, onOrder, qtyOf, setQty, lineCost, drafts, nextId, exportPo, pos, today } from './data.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let tab = forge.kv.get('tab') || 'order';

function theme() {
  let m = document.documentElement.getAttribute('data-palmtop-theme') || localStorage.getItem('desk:theme') || 'system';
  if (m === 'system') m = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = m;
}

function labels() {
  document.documentElement.lang = lang;
  document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  $('cover').value = settings.coverDays;
  $('group').checked = settings.group;
}

function glance() {
  if (!window.kit || !kit.glance) return;
  const o = open();
  kit.glance(o.length ? { text: t('glance', { n: o.length }), attention: o.some(l => l.on_hand <= 0) } : null);
}

function row(l) {
  const po = onOrder(l.sku), cost = lineCost(l);
  return `<tr class="${po ? 'ordered' : ''}${l.on_hand <= 0 ? ' out' : ''}">
    <td><b>${esc(l.name)}</b><small>${esc(l.sku)}</small></td>
    <td class="n">${l.on_hand}</td><td class="n">${l.level}</td><td class="n">${l.sold_7d ?? '–'}</td>
    <td class="n">${po ? `<span class="tag">${esc(t('onPo', { id: po.id }))}</span>`
      : `<input type="number" min="0" step="1" class="qty" data-sku="${esc(l.sku)}" value="${qtyOf(l)}" aria-label="${esc(t('qty'))} ${esc(l.name)}">`}</td>
    <td>${l.supplier ? `${esc(l.supplier)}<small>${esc(t('lead', { n: l.lead_days }))}</small>` : `<span class="warn">${esc(t('noPrice'))}</span>`}</td>
    <td class="n">${usd(l.unit_cost)}</td><td class="n line">${po ? '' : usd(cost)}</td></tr>`;
}

function renderOrder() {
  const L = state.lines;
  if (!L.length) { $('order').innerHTML = `<p class="empty">${esc(t('none'))}</p>`; return; }
  const sum = ls => ls.filter(l => !onOrder(l.sku)).reduce((a, l) => a + (lineCost(l) || 0), 0);
  let body = '';
  if (settings.group) {
    const by = {};
    L.forEach(l => (by[l.supplier || ''] = by[l.supplier || ''] || []).push(l));
    for (const s of Object.keys(by).sort((a, b) => (!a) - (!b) || a.localeCompare(b))) {
      body += `<tr class="grp"><th colspan="7">${esc(s || t('noPrice'))} <small>${esc(t('items', { n: by[s].length }))}</small></th><th class="n">${usd(sum(by[s]))}</th></tr>`;
      body += by[s].map(row).join('');
    }
  } else body = L.map(row).join('');
  $('order').innerHTML = `<table><thead><tr><th>${t('item')}</th><th class="n">${t('onHand')}</th><th class="n">${t('level')}</th>
    <th class="n">${t('sold7')}</th><th class="n">${t('qty')}</th><th>${t('supplier')}</th><th class="n">${t('unit')}</th><th class="n">${t('line')}</th></tr></thead>
    <tbody>${body}</tbody><tfoot><tr><th colspan="7">${t('total')}</th><th class="n" id="grand">${usd(sum(L))}</th></tr></tfoot></table>`;
}

function poHtml(p, id) {
  return `<div class="po-head"><div><h3>${esc(id)}</h3><small>${esc(t('date'))}: ${esc(p.date)}</small></div>
    <div><small>${esc(t('from'))}</small><b>${esc(p.supplier)}</b></div><div><small>${esc(t('shipTo'))}</small><b>${esc(t('shop'))}</b></div></div>
    <table><thead><tr><th>${t('sku')}</th><th>${t('item')}</th><th class="n">${t('qty')}</th><th class="n">${t('unit')}</th><th class="n">${t('line')}</th></tr></thead>
    <tbody>${p.lines.map(l => `<tr><td>${esc(l.sku)}</td><td>${esc(l.name)}</td><td class="n">${l.qty}</td><td class="n">${usd(l.unit_cost)}</td><td class="n">${usd(l.cost)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th colspan="4">${t('total')} (USD)</th><th class="n">${usd(p.total)}</th></tr></tfoot></table>
    <p class="note">${esc(t('note'))}</p>`;
}

function renderPos() {
  const d = drafts();
  let h = d.length ? d.map((p, i) => `<section class="card po" data-i="${i}">${poHtml({ ...p, date: today() }, nextId(i))}
    <div class="acts"><button class="primary" data-export="${i}">${t('exportCsv')}</button><button data-print="d${i}">${t('print')}</button></div></section>`).join('')
    : `<p class="empty">${esc(t('noPos'))}</p>`;
  const hist = pos();
  h += `<h2>${esc(t('history'))}</h2>` + (hist.length ? `<table class="hist"><thead><tr><th>${t('poNo')}</th><th>${t('date')}</th><th>${t('from')}</th>
    <th class="n">#</th><th class="n">${t('total')}</th><th></th></tr></thead><tbody>${hist.map((p, i) => `<tr>
    <td>${esc(p.id)}</td><td>${esc(p.date)}</td><td>${esc(p.supplier)}</td><td class="n">${p.lines.length}</td><td class="n">${usd(p.total)}</td>
    <td class="n"><button class="sm" data-print="h${i}">${t('print')}</button></td></tr>`).join('')}</tbody></table>` : `<p class="empty">${esc(t('noHistory'))}</p>`);
  $('pos').innerHTML = h;
}

function render() {
  $('tab-order').setAttribute('aria-selected', tab === 'order');
  $('tab-pos').setAttribute('aria-selected', tab === 'pos');
  $('order-view').hidden = tab !== 'order';
  $('pos-view').hidden = tab !== 'pos';
  $('banner').hidden = !state.sample;
  $('banner').textContent = t('sample');
  $('status').textContent = state.error ? t('loadErr', { e: state.error }) : state.sample || !state.at ? '' : t('live', { time: new Date(state.at).toLocaleTimeString() });
  $('count-order').textContent = open().length || '';
  $('count-pos').textContent = drafts().length || '';
  tab === 'order' ? renderOrder() : renderPos();
  glance();
}

function printPo(html) {
  $('print').innerHTML = `<div class="po">${html}</div>`;
  document.body.classList.add('printing');
  setTimeout(() => window.print(), 50);
}
addEventListener('afterprint', () => document.body.classList.remove('printing'));

document.addEventListener('input', e => {
  if (!e.target.classList.contains('qty')) return;
  setQty(e.target.dataset.sku, e.target.value);
  const tr = e.target.closest('tr'), l = state.lines.find(x => x.sku === e.target.dataset.sku);
  tr.querySelector('.line').textContent = usd(lineCost(l));
  clearTimeout(render.tm); render.tm = setTimeout(() => { const f = document.activeElement?.dataset?.sku; render(); if (f) { const el = document.querySelector(`.qty[data-sku="${f}"]`); el && el.focus(); } }, 900);
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'tab-order' || b.id === 'tab-pos') { tab = b.id === 'tab-order' ? 'order' : 'pos'; forge.kv.set('tab', tab); render(); }
  else if (b.id === 'refresh') refresh();
  else if (b.dataset.export != null) { const p = exportPo(drafts()[+b.dataset.export]); forge.toast(t('exported', { id: p.id })); render(); }
  else if (b.dataset.print) {
    const k = b.dataset.print;
    if (k[0] === 'd') { const i = +k.slice(1); printPo(poHtml({ ...drafts()[i], date: today() }, nextId(i))); }
    else { const p = pos()[+k.slice(1)]; printPo(poHtml(p, p.id)); }
  }
});
$('group').addEventListener('change', e => { settings.group = e.target.checked; saveSettings(); render(); });
$('cover').addEventListener('change', e => {
  settings.coverDays = Math.max(1, Math.floor(+e.target.value || 14)); saveSettings(); refresh();
});

async function refresh() { $('refresh').disabled = true; await load(); $('refresh').disabled = false; render(); }

theme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palmtop-theme'] });
labels();
render();
refresh();
setInterval(() => { if (!document.hidden && !document.querySelector('.qty:focus')) refresh(); }, 60000);
