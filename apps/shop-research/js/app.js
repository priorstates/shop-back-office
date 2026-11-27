import { t, applyLabels, locale } from './i18n.js';
import { settings, saveSettings, runStudies, lastRun } from './data.js';
import * as V from './views.js';
import * as F from './findings.js';

const $ = id => document.getElementById(id);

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

const day = s => new Date(s * 1000).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
const when = s => new Date(s * 1000).toLocaleString(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const say = lines => lines.map(l => `<p>${V.esc(l)}</p>`).join('');

function render(r) {
  $('err').hidden = true;
  $('source').textContent = t(r.source === 'sample' ? 'fromSample' : 'fromStreams',
    { orders: V.num(r.counts.orders), from: day(r.from), to: day(r.to) });
  $('source').className = 'sr-source' + (r.source === 'sample' ? ' sr-is-sample' : '');
  $('sampleTag').hidden = r.source !== 'sample';
  $('ran').textContent = t('lastRun', { when: when(r.ran) });
  $('f1').innerHTML = say(F.basket(r.basket));
  $('c1').innerHTML = V.pairs(r.basket);
  $('f2').innerHTML = say(F.hours(r.hours));
  $('c2').innerHTML = V.heatmap(r.hours);
  $('f3').innerHTML = say(F.reorder(r.reorder));
  $('c3').innerHTML = V.reorder(r.reorder) + V.bySupplier(r.reorder);
  if (window.kit && kit.glance) kit.glance(t('glance', { date: day(r.ran) }));
  const go = new URLSearchParams(location.search).get('study');      // ?study=2 shows that study alone
  if (go && $('study' + go)) for (const n of [1, 2, 3]) $('study' + n).hidden = String(n) !== go;
}

async function run() {
  const b = $('run');
  b.disabled = true; b.textContent = t('running');
  try { render(await runStudies(settings())); }
  catch (e) {
    $('err').hidden = false;
    $('err').textContent = t('failed', { e: e.message || e });
    forge.log('run failed', String(e), e.traceback || '');
  } finally { b.disabled = false; b.textContent = t('run'); }
}

// ---- settings form
const FIELDS = { days: 'sDays', minPairOrders: 'sPair', serviceLevel: 'sService', lowBelow: 'sLow', highAbove: 'sHigh' };
function fillForm() {
  const s = settings();
  $('fields').innerHTML = Object.entries(FIELDS).map(([k, w]) =>
    `<label>${V.esc(t(w))}<input type="number" step="any" min="0" name="${k}" value="${s[k]}"></label>`).join('');
}
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const s = settings();
  for (const k in FIELDS) { const v = parseFloat(e.target.elements[k].value); if (isFinite(v) && v > 0) s[k] = v; }
  saveSettings(s);
  $('setbox').open = false;
  run();
});
fillForm();
$('run').addEventListener('click', run);

(async () => {
  let r = null;
  try { r = await lastRun(); } catch (e) { forge.log('last failed', String(e)); }
  if (r) render(r);
  // first open, or recorded orders have arrived since the sample run: run now
  let recordedNow = false;
  try { recordedNow = ((await forge.stream.list('shop-simulator')) || []).some(x => x.name === 'orders'); } catch (e) { /* none yet */ }
  if (!r || (r.source === 'sample' && recordedNow)) run();
})();
