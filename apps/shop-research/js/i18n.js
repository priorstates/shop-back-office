import { W } from './words.js';
import { S } from './say.js';

const T = Object.assign({}, W, S);
const tag = (navigator.language || 'en').toLowerCase();
export const col = tag.startsWith('zh') ? (/tw|hk|mo|hant/.test(tag) ? 2 : 1)
  : tag.startsWith('es') ? 3 : tag.startsWith('pt') ? 4 : 0;
export const locale = ['en-US', 'zh-CN', 'zh-TW', 'es', 'pt-BR'][col];

export function t(key, vars = {}) {
  let s = (T[key] || [key])[col] || (T[key] || [key])[0];
  for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

export function applyLabels() {
  document.documentElement.lang = ['en', 'zh-Hans', 'zh-Hant', 'es', 'pt'][col];
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
}
