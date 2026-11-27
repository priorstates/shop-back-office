import { t, applyLabels } from './i18n.js';
import { DEFAULTS, data, load } from './data.js';
import { usd, day, esc, badge } from './fmt.js';
import { showCustomer, showSummary } from './views.js';

const $ = id => document.getElementById(id);

// ---- light and dark (Studio's attribute, then the hub's shared choice, then the system)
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

// ---- list state (kept so a reload opens the same way)
const view = Object.assign({ sort: 'last', dir: -1, kind: 'all', q: '' }, forge.kv.getJSON('view', {}));
let limit = DEFAULTS.pageRows;
const save = () => forge.kv.setJSON('view', { sort: view.sort, dir: view.dir, kind: view.kind });

function rows() {
  const q = view.q.trim().toLowerCase();
  let list = data.customers;
  if (view.kind !== 'all') list = list.filter(c => (c.orders > 1) === (view.kind === 'repeat'));
  if (q) list = list.filter(c => (c.name + ' ' + c.email).toLowerCase().includes(q)
    || (data.byCustomer.get(c.id) || []).some(o => String(o.order_id).toLowerCase().includes(q)));
  const k = view.sort, d = view.dir;
  const val = c => k === 'repeat' ? c.orders > 1 : c[k];
  return [...list].sort((a, b) => {
    const x = val(a), y = val(b);
    const r = typeof x === 'string' ? x.localeCompare(y) : (x > y) - (x < y);
    return r * d || b.last - a.last;
  });
}

function renderList() {
  const all = rows();
  const shown = all.slice(0, limit);
  $('list').querySelector('tbody').innerHTML = shown.map(c => `
    <tr data-id="${esc(c.id)}" tabindex="0">
      <td class="cu-name">${esc(c.name)}</td>
      <td class="cu-email">${esc(c.email)}</td>
      <td class="num">${c.orders}</td>
      <td class="num">${usd(c.net)}</td>
      <td>${day(c.last)}</td>
      <td>${badge(c)}</td>
    </tr>`).join('');
  for (const th of $('list').querySelectorAll('th')) {
    th.classList.toggle('on', th.dataset.k === view.sort);
    th.dataset.dir = th.dataset.k === view.sort ? (view.dir > 0 ? '▲' : '▼') : '';
  }
  for (const b of $('kind').children) b.classList.toggle('on', b.dataset.v === view.kind);
  $('count').textContent = all.length === data.customers.length ? t('count', { n: all.length })
    : t('shown', { n: all.length, m: data.customers.length });
  $('empty').hidden = all.length > 0;
  $('empty').textContent = data.customers.length ? t('none') : t('noData');
  $('more').hidden = all.length <= limit;
}

// ---- screens: #list, #summary, #c=<customer id>
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  const id = h.startsWith('c=') ? h.slice(2) : null;
  const scr = id ? 'customer' : h === 'summary' ? 'summary' : 'list';
  $('vList').hidden = scr !== 'list';
  $('vCustomer').hidden = scr !== 'customer';
  $('vSummary').hidden = scr !== 'summary';
  $('tabList').classList.toggle('on', scr !== 'summary');
  $('tabSummary').classList.toggle('on', scr === 'summary');
  if (scr === 'list') renderList();
  if (scr === 'customer') showCustomer($('vCustomer'), id);
  if (scr === 'summary') showSummary($('vSummary'));
  if (scr !== 'customer') window.scrollTo(0, 0);
}

$('tabList').onclick = () => { location.hash = 'list'; };
$('tabSummary').onclick = () => { location.hash = 'summary'; };
$('q').value = view.q;
$('q').oninput = e => { view.q = e.target.value; limit = DEFAULTS.pageRows; renderList(); };
$('kind').onclick = e => { const v = e.target.dataset.v; if (v) { view.kind = v; save(); renderList(); } };
$('more').onclick = () => { limit += DEFAULTS.pageRows; renderList(); };
$('list').querySelector('thead').onclick = e => {
  const th = e.target.closest('th'); if (!th) return;
  const k = th.dataset.k;
  if (view.sort === k) view.dir = -view.dir;
  else { view.sort = k; view.dir = (k === 'name' || k === 'email') ? 1 : -1; }
  save(); renderList();
};
const open = tr => { if (tr) location.hash = 'c=' + encodeURIComponent(tr.dataset.id); };
$('list').querySelector('tbody').onclick = e => open(e.target.closest('tr'));
$('list').querySelector('tbody').onkeydown = e => { if (e.key === 'Enter') open(e.target.closest('tr')); };
addEventListener('hashchange', route);

function glance() {
  if (!window.kit || !kit.glance) return;
  const n = data.customers.length;
  if (!n || data.sample) { kit.glance(null); return; }
  const p = Math.round(100 * data.customers.filter(c => c.orders > 1).length / n);
  kit.glance(t('glance', { n: n.toLocaleString(), p }));
}

async function refresh(first) {
  if (first) $('note').textContent = t('loading');
  try {
    await load();
    $('note').textContent = data.sample ? t('sampleNote') : data.customers.length ? t('liveNote') : '';
    $('note').classList.toggle('warn', data.sample);
    $('sampleTag').hidden = !data.sample;
    glance();
    if (first) route();
    else if (!$('vList').hidden) renderList();
    else if (!$('vSummary').hidden) showSummary($('vSummary'));
  } catch (e) {
    forge.log('load failed', String(e), e && e.traceback);
    $('note').textContent = t('failed', { e: e.message || e });
    $('note').classList.add('warn');
  }
}

await refresh(true);
setInterval(() => refresh(false), DEFAULTS.refreshSec * 1000);
