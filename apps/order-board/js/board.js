import { t, usd, age, esc } from './i18n.js';
import { all, itemName, DEFAULTS } from './data.js';

const COLS = ['new', 'packed', 'shipped', 'returned'];
const ui = { q: '', range: forge.kv.get('range') || '7d' };

function startOfToday() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() / 1000; }

function matches(v, q) {
  if (!q) return true;
  const hay = [v.id, v.name, ...v.items.map(i => i.sku + ' ' + itemName(i.sku))].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).every(w => hay.includes(w));
}

function card(v, now) {
  const late = v.col === 'new' && now - v.sinceNew > DEFAULTS.packAlertHours * 3600;
  const tick = v.status === 'delivered' ? ` <span class="tick" title="${esc(t('delivered'))}">✓</span>` : '';
  return `<a class="oc${late ? ' late' : ''}" href="#/order/${encodeURIComponent(v.id)}" data-id="${esc(v.id)}">
    <div class="r1"><span class="num">${esc(v.id)}${tick}</span><span>${usd(v.o.total)}</span></div>
    <div class="r2"><span>${esc(v.first)} · ${esc(t('items', v.count))}</span><span>${age(now - v.placed)}</span></div></a>`;
}

export function renderBoard(el) {
  const now = Date.now() / 1000, from = ui.range === 'today' ? startOfToday() : now - 7 * 86400;
  const list = all().filter(v => v.placed >= from && matches(v, ui.q));
  el.innerHTML = `
    <div class="toolbar">
      <input type="search" id="q" placeholder="${esc(t('search'))}" value="${esc(ui.q)}">
      <div class="seg" role="group">
        <button data-range="today" class="${ui.range === 'today' ? 'on' : ''}">${esc(t('today'))}</button>
        <button data-range="7d" class="${ui.range === '7d' ? 'on' : ''}">${esc(t('week'))}</button>
      </div>
      <span class="count">${esc(t('orders', list.length))}</span>
    </div>
    <div class="board">${COLS.map(c => {
      const cs = list.filter(v => v.col === c);
      return `<section class="col" data-col="${c}"><h2><span>${esc(t(c))}</span><span>${cs.length}</span></h2>
        <div class="ocs">${cs.map(v => card(v, now)).join('') || `<div class="empty">${esc(t('none'))}</div>`}</div></section>`;
    }).join('')}</div>
    <p class="note">${esc(t('viewOnly'))}</p>`;
  const q = el.querySelector('#q');
  if (ui.focus != null) { q.focus(); q.setSelectionRange(ui.focus, ui.focus); }
  q.addEventListener('input', () => { ui.q = q.value; ui.focus = q.selectionStart; renderBoard(el); });
  q.addEventListener('focus', () => { ui.focus = q.selectionStart; });
  q.addEventListener('keyup', () => { ui.focus = q.selectionStart; });
  q.addEventListener('blur', () => { setTimeout(() => { if (!q.isConnected) return; ui.focus = null; }); });
  el.querySelectorAll('[data-range]').forEach(b => b.addEventListener('click', () => {
    ui.range = b.dataset.range; forge.kv.set('range', ui.range); renderBoard(el);
  }));
}
