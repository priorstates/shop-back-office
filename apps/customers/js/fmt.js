import { t, locale } from './i18n.js';

const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' });
export const usd = n => money.format(Number(n) || 0);
const sec = x => { const n = Number(x) || 0; return n > 1e12 ? n : n * 1000; };
export const day = s => s ? new Date(sec(s)).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
export const monthName = s => new Date(sec(s)).toLocaleDateString(locale, { year: 'numeric', month: 'long' });
export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const badge = c => c.orders > 1
  ? `<span class="cu-badge rep">${t('repeat')}</span>` : `<span class="cu-badge new">${t('new')}</span>`;
