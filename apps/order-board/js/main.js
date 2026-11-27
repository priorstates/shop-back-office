import { t, esc } from './i18n.js';
import { load, all, state, DEFAULTS } from './data.js';
import { renderBoard } from './board.js';
import { renderDetail } from './detail.js';
import { renderSlip } from './slip.js';

// Theme: Studio sets data-palmtop-theme; fall back to the shared desk:theme choice.
const pref = localStorage.getItem('desk:theme');
if (pref === 'light' || pref === 'dark') document.documentElement.dataset.theme = pref;

document.title = t('title');
document.querySelectorAll('[data-t]').forEach(n => { n.textContent = t(n.dataset.t); });

const view = document.getElementById('view');
const banner = document.getElementById('banner');

function route() {
  const [, kind, id] = (location.hash || '#/').split('?')[0].split('/');
  const dec = id ? decodeURIComponent(id) : '';
  if (kind === 'order' && dec) renderDetail(view, dec);
  else if (kind === 'slip' && dec) renderSlip(view, dec);
  else renderBoard(view);
}

function glance() {
  if (!(window.kit && kit.glance)) return;
  if (state.sample) { kit.glance(null); return; }
  const now = Date.now() / 1000, waiting = all().filter(v => v.col === 'new');
  const late = waiting.some(v => now - v.sinceNew > DEFAULTS.packAlertHours * 3600);
  kit.glance({ text: t('toPack', waiting.length), attention: late });
}

function refresh() {
  banner.hidden = !state.sample && !state.error;
  // With example orders on screen, the reason is simply that the Simulator has written none yet.
  banner.textContent = state.sample ? t('sample') : `${t('loadErr')} ${state.error}`;
  glance();
  // Don't redraw the board under the person's typing on detail/slip pages.
  const [, kind] = (location.hash || '#/').split('/');
  if (!kind || kind === '') route();
}

window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

try { forge.services.panel(document.getElementById('services'), { controls: false, app: DEFAULTS.app }); }
catch (e) { forge.log('services panel', String(e)); }

view.innerHTML = '<p class="note">…</p>';
await load(refresh);
refresh();
route();
// Ages move on even with no new rows.
setInterval(() => { const [, k] = (location.hash || '#/').split('/'); if (!k && document.activeElement?.id !== 'q') route(); glance(); }, 60000);
