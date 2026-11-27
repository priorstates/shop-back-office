import { t, usd, when, esc } from './i18n.js';
import { view, itemName } from './data.js';

export function renderDetail(el, id) {
  const v = view(id);
  if (!v) { el.innerHTML = `<p><a href="#/">${esc(t('back'))}</a></p><p>${esc(t('notFound'))}</p>`; return; }
  const o = v.o;
  const lines = v.items.map(i => `<tr><td>${esc(itemName(i.sku))}</td><td>${esc(i.sku)}</td>
    <td class="n">${+i.qty || 0}</td><td class="n">${usd(i.unit_price)}</td><td class="n">${usd((+i.qty || 0) * (+i.unit_price || 0))}</td></tr>`).join('');
  const sub = o.subtotal ?? v.items.reduce((s, i) => s + (+i.qty || 0) * (+i.unit_price || 0), 0);
  const steps = v.ev.length ? v.ev : [{ t: o.t, status: 'new' }];
  const ret = v.ret ? `<h3>${esc(t('returned'))}</h3><table><tbody>
      ${(v.ret.items || []).map(i => `<tr><td>${esc(itemName(i.sku))}</td><td>${esc(i.sku)}</td><td class="n">${+i.qty || 0}</td></tr>`).join('')}
      <tr><td>${esc(t('refund'))}</td><td></td><td class="n">${usd(v.ret.refund)}</td></tr>
      ${v.ret.reason ? `<tr><td>${esc(t('reason'))}</td><td colspan="2">${esc(v.ret.reason)}</td></tr>` : ''}</tbody></table>` : '';
  el.innerHTML = `
    <p class="no-print"><a href="#/">${esc(t('back'))}</a></p>
    <article class="detail">
      <h1>${esc(v.id)} <span class="badge">${esc(t(v.status))}${v.status === 'delivered' ? ' ✓' : ''}</span></h1>
      <div class="sub">${esc(t('customer'))}: ${esc(v.name || '—')} · ${esc(t('placed'))} ${esc(when(v.placed))}</div>
      <div class="grid2">
        <div>
          <table><thead><tr><th>${esc(t('item'))}</th><th>${esc(t('sku'))}</th><th class="n">${esc(t('qty'))}</th>
            <th class="n">${esc(t('price'))}</th><th class="n">${esc(t('amount'))}</th></tr></thead><tbody>${lines}</tbody></table>
          <table class="sums"><tbody>
            <tr><td>${esc(t('subtotal'))}</td><td class="n">${usd(sub)}</td></tr>
            ${o.bundle ? `<tr><td>${esc(t('bundle'))}</td><td class="n">${esc(o.bundle)}</td></tr>` : ''}
            ${+o.discount ? `<tr><td>${esc(t('discount'))}${o.discount_code ? ' (' + esc(o.discount_code) + ')' : ''}</td><td class="n">−${usd(Math.abs(o.discount))}</td></tr>` : ''}
            <tr><td>${esc(t('shipping'))}</td><td class="n">${usd(o.shipping)}</td></tr>
            <tr class="total"><td>${esc(t('total'))}</td><td class="n">${usd(o.total)}</td></tr>
          </tbody></table>
          ${ret}
        </div>
        <div>
          <h3 style="margin-top:0">${esc(t('timeline'))}</h3>
          <ol class="timeline">${steps.map(e => `<li><b>${esc(t(e.status))}</b><span>${esc(when(e.t))}</span></li>`).join('')}</ol>
        </div>
      </div>
      <div class="actions"><a href="#/slip/${encodeURIComponent(v.id)}"><button class="primary" id="slipBtn">🧾 ${esc(t('slip'))}</button></a></div>
    </article>`;
}
