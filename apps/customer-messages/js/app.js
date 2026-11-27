import { t, applyWords, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DEFAULTS = { thank_you_after_days: 2, discount_pct: 10, sending_on: true };
let rows = [];

function theme() {
  const pref = localStorage.getItem('desk:theme') || 'system';
  const host = document.documentElement.getAttribute('data-palmtop-theme');
  const dark = pref === 'dark' || (pref === 'system' && (host ? host === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

async function settings() {
  let s = {};
  try { s = (await forge.services.settings()) || {}; } catch (e) { /* not deployed yet */ }
  const v = { ...DEFAULTS, ...(s.values || s) };
  $('#settingsLine').textContent = t('settings', {
    d: v.thank_you_after_days, p: v.discount_pct, on: (v.sending_on === false || v.sending_on === 'false') ? t('off') : t('on'),
  });
  return v;
}

// The first mailer looked for the address in the wrong place and logged "no email address" for every order
// (Nov 27). Those orders were read again with the fix, so the old rows are left out.
const keep = list => list.filter(r => r.error !== 'the order has no email address');

async function load() {
  try {
    rows = keep(await forge.stream.read('', 'messages', { since: Date.now() / 1000 - 30 * 86400, limit: 50000 }) || []);
  } catch (e) {
    rows = [];
    forge.log('messages stream:', String(e));
  }
  render();
}

function render() {
  const f = $('#filter').value;
  const list = rows.filter(r => !f || (f === 'fail' ? !r.ok : r.template === f)).slice().reverse();
  const ok = rows.filter(r => r.ok).length;
  const codes = rows.filter(r => r.ok && r.code).length;
  $('#stats').innerHTML =
    `<span class="stat"><b>${ok}</b>${esc(t('statSent'))}</span>` +
    `<span class="stat"><b>${rows.length - ok}</b>${esc(t('statFail'))}</span>` +
    `<span class="stat"><b>${codes}</b>${esc(t('statCodes'))}</span>`;
  const fmt = new Intl.DateTimeFormat(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  $('#log tbody').innerHTML = list.map(r => `<tr>
      <td>${esc(fmt.format(new Date(r.t * 1000)))}</td>
      <td>${esc(r.order_id)}</td>
      <td>${esc(r.to)}</td>
      <td>${esc(t(r.template))}<br><span class="muted">${esc(r.subject)}</span></td>
      <td class="code">${esc(r.code || '')}</td>
      <td>${r.ok ? `<span class="ok">✓ ${esc(t('sent'))}</span>` : `<span class="bad">${esc(t('notSent'))}: ${esc(r.error)}</span>`}</td>
    </tr>`).join('');
  $('#empty').hidden = list.length > 0;
  $('#empty').textContent = t('empty');
  const n = rows.filter(r => r.ok).length;
  kitGlance(n ? `${n} ${t('statSent')}` : null);
}

function kitGlance(text) {
  try { if (window.kit && kit.glance) kit.glance(text); } catch (e) { /* no kit */ }
}

function parse(text) {
  const s = text.replace(/\r\n/g, '\n');
  const i = s.indexOf('\n');
  const first = i < 0 ? s : s.slice(0, i);
  if (/^subject:/i.test(first)) return [first.slice(8).trim(), s.slice(i + 1).replace(/^\n+/, '')];
  return ['', s];
}

function fill(s, v) {
  return s.replace(/\{([a-z_]+)\}/g, (m, k) => (k in v ? v[k] : m));
}

function templates(v) {
  const sample = { name: 'Ana', order_id: 'HP-1042', items: t('sampleItems'), code: `HP${v.discount_pct}-7KQ3`, pct: v.discount_pct };
  $('#tpls').innerHTML = ['shipped', 'thank_you'].map(name => {
    let text;
    try { text = forge.files.read(`remote/templates/${name}.txt`); } catch (e) { text = null; }
    if (text == null) return `<div class="tpl"><div class="head"><b>${esc(t(name))}</b></div><pre class="bad">${esc(t('tplMissing'))}</pre></div>`;
    const [subj, body] = parse(text);
    return `<div class="tpl"><div class="head"><b>${esc(t(name))}</b>
        <small>${esc(t('subject'))}: ${esc(fill(subj, sample))}</small></div>
        <pre>${esc(fill(body, sample))}</pre></div>`;
  }).join('');
}

async function start() {
  theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  if (forge.onTheme) forge.onTheme(theme);
  applyWords();
  try { forge.services.panel($('#panel')); } catch (e) { forge.log('panel:', String(e)); }
  const v = await settings();
  templates(v);
  $('#filter').addEventListener('change', render);
  $('#refresh').addEventListener('click', load);
  await load();
  try {
    forge.stream.subscribe('', 'messages', batch => {
      const last = rows.length ? rows[rows.length - 1].t : 0;
      const fresh = keep(batch || []).filter(r => r.t > last);
      if (fresh.length) { rows = rows.concat(fresh); render(); }
    }, { every: 5000 });
  } catch (e) { /* older Studio: Refresh still works */ }
}

start();
