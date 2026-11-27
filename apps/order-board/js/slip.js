import { t, when, esc } from './i18n.js';
import { view, itemName } from './data.js';

// A packing slip: no prices.
export function renderSlip(el, id) {
  const v = view(id);
  if (!v) { el.innerHTML = `<p><a href="#/">${esc(t('back'))}</a></p><p>${esc(t('notFound'))}</p>`; return; }
  el.innerHTML = `
    <div class="slip-actions">
      <a href="#/order/${encodeURIComponent(v.id)}"><button>←</button></a>
      <button class="primary" id="printBtn">🖨 ${esc(t('print'))}</button>
    </div>
    <article class="slip">
      <header>
        <div class="shop">Harbor &amp; Pine</div>
        <div class="ordno">${esc(t('slip'))}<b>${esc(v.id)}</b>${esc(when(v.placed))}</div>
      </header>
      <p class="lbl">${esc(t('shipTo'))}</p>
      <div class="shipto">${esc(v.name || '—')}</div>
      <table><thead><tr><th>${esc(t('item'))}</th><th>${esc(t('sku'))}</th><th class="n">${esc(t('qty'))}</th><th class="n">${esc(t('packed_chk'))}</th></tr></thead>
        <tbody>${v.items.map(i => `<tr><td>${esc(itemName(i.sku))}</td><td>${esc(i.sku)}</td><td class="n">${+i.qty || 0}</td><td class="n"><span class="box"></span></td></tr>`).join('')}</tbody></table>
      ${v.o.bundle ? `<p>${esc(t('bundle'))}: ${esc(v.o.bundle)}</p>` : ''}
      <div class="gift"><p class="lbl">${esc(t('giftNote'))}</p></div>
      <p class="foot">${esc(t('thanks'))}</p>
    </article>`;
  el.querySelector('#printBtn').addEventListener('click', () => window.print());
}
