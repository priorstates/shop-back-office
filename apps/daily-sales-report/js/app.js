import { t, lang, applyLabels } from './i18n.js';

// The same defaults as the service's (remote/conf.py) and the deployment's settings.
const DEFAULTS = { send_at: '20:00', timezone: 'America/New_York', owner_email: 'owner@harborandpine.test',
  sender: 'reports@harborandpine.test', mail_host: 'localhost', mail_port: 1025, top_n: 5, test_request: '' };
const TEST_ADDR = /^[^@\s<>]+@([a-z0-9-]+\.)*([a-z0-9-]+\.(test|example|invalid|localhost)|example\.(com|net|org))$/i;
const $ = id => document.getElementById(id);
let settings = { ...DEFAULTS }, rows = [], waitingFor = null, formTouched = false;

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

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd = n => new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD' }).format(Number(n) || 0);
const tz = () => settings.timezone || DEFAULTS.timezone;
const when = (ms, opts = {}) => new Date(ms).toLocaleString(lang, { timeZone: tz(), month: 'short', day: 'numeric',
  hour: '2-digit', minute: '2-digit', ...opts });

// ---- the next send: send_at in the shop's time zone, today or tomorrow
function partsIn(ms, zone) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms))) p[x.type] = +x.value;
  return p;
}
function zoned(y, mo, d, h, mi, zone) {           // the instant when the clock in `zone` shows y-mo-d h:mi
  let guess = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) {
    const p = partsIn(guess, zone);
    guess -= Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - Date.UTC(y, mo - 1, d, h, mi);
  }
  return guess;
}
function nextSend() {
  const [h, m] = String(settings.send_at || '20:00').split(':').map(Number);
  const now = Date.now(), p = partsIn(now, tz());
  let at = zoned(p.year, p.month, p.day, h || 0, m || 0, tz());
  if (at <= now) at = zoned(p.year, p.month, p.day + 1, h || 0, m || 0, tz());
  return at;
}

// ---- drawing
function latestPerReport() {
  const by = new Map();
  for (const r of rows) by.set(r.id || r.t, r);           // a retried send: its newest row
  return [...by.values()].sort((a, b) => b.t - a.t);
}
function render() {
  $('next').textContent = when(nextSend(), { weekday: 'short', timeZoneName: 'short' });
  $('nextTo').textContent = t('to', { e: settings.owner_email });
  $('tzNote').textContent = t('tzNote', { tz: tz().split('/').pop().replace(/_/g, ' ') });

  const list = latestPerReport();
  $('empty').hidden = list.length > 0;
  $('reports').hidden = list.length === 0;
  $('reports').tBodies[0].innerHTML = list.slice(0, 30).map(r => `<tr>
    <td>${esc(r.date)}</td>
    <td><span class="chip${r.kind === 'test' ? ' warn' : ''}">${esc(t(r.kind === 'test' ? 'test' : 'daily'))}</span></td>
    <td>${esc(when(r.t * 1000))}</td><td>${esc(r.sent_to)}</td>
    <td class="num">${usd(r.sales)}</td><td class="num">${esc(r.orders)}</td>
    <td class="wrap">${r.ok ? `<span class="chip ok">✓ ${esc(t('sent'))}</span>`
      : `<span class="chip bad">${esc(t('failed'))}</span><span class="err">${esc(r.error)}</span>`}</td></tr>`).join('');

  const mine = waitingFor && list.find(r => r.id === waitingFor);
  if (mine) waitingFor = null;
  $('test').disabled = !!waitingFor;
  const lastTest = list.find(r => r.kind === 'test');
  $('testResult').textContent = waitingFor ? t('testWait')
    : mine || lastTest ? ((mine || lastTest).ok ? t('testDone', { s: when((mine || lastTest).t * 1000) })
      : t('testFail', { e: (mine || lastTest).error })) : t('testHelp');

  if (!formTouched) {
    $('settings').send_at.value = settings.send_at;
    $('settings').owner_email.value = settings.owner_email;
  }
  const daily = list.find(r => r.kind === 'daily');
  if (window.kit && kit.glance) kit.glance(!daily ? t('gNone')
    : { text: (daily.ok ? t('gLast', { s: daily.date }) : t('gFail')).slice(0, 60), attention: !daily.ok });
}

// ---- settings go to the service through Studio (config.json on shop1)
async function save(values) {
  const next = { ...settings, ...values };
  await forge.services.setSettings(next);
  settings = next;
}
$('settings').addEventListener('input', () => { formTouched = true; });
$('settings').addEventListener('submit', async e => {
  e.preventDefault();
  const email = e.target.owner_email.value.trim();
  if (!TEST_ADDR.test(email)) return forge.toast(t('badEmail'));
  try {
    await save({ send_at: e.target.send_at.value, owner_email: email });
    formTouched = false;
    forge.toast(t('saved'));
  } catch (err) { forge.toast(t('saveFail', { e: err && err.message || err })); }
  render();
});
$('test').addEventListener('click', async () => {
  const id = Date.now().toString(36);
  waitingFor = 'test-' + id;
  render();
  try {
    await save({ test_request: id });
    forge.toast(t('asked'));
  } catch (err) {
    waitingFor = null;
    forge.toast(t('saveFail', { e: err && err.message || err }));
  }
  render();
});

// ---- data: the reports stream, read through Studio
function add(batch) {
  if (batch && batch.length) rows = rows.concat(batch.filter(r => r && r.date)).sort((a, b) => a.t - b.t);
  render();
}
async function loadSettings() {
  try {
    const v = await forge.services.settings();
    const vals = v && typeof v === 'object' && v.values && typeof v.values === 'object' ? v.values : v;
    if (vals && typeof vals === 'object') {
      for (const k of Object.keys(DEFAULTS)) if (vals[k] !== undefined && vals[k] !== null && vals[k] !== '') settings[k] = vals[k];
    }
  } catch (e) { forge.log('settings', String(e)); }
}
async function start() {
  applyLabels();
  render();
  try { forge.services.panel($('services')); } catch (e) { forge.log('services panel', String(e)); }
  await loadSettings();
  render();
  try {
    add(await forge.stream.read('', 'reports', { since: Date.now() / 1000 - 90 * 86400, limit: 1000 }));
    let newest = rows.length ? rows[rows.length - 1].t : 0;
    forge.stream.subscribe('', 'reports', batch => {
      add((batch || []).filter(r => r.t > newest));
      if (rows.length) newest = rows[rows.length - 1].t;
    }, { every: 3000 });
  } catch (e) { forge.log('stream', String(e)); }
  setInterval(render, 30000);
}
start();
