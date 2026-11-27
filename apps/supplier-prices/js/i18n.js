// Every label in five languages: English, 简体中文, 繁體中文, Español, Português.
const T = {
  title: ['Supplier Prices', '供应商价格', '供應商價格', 'Precios de proveedores', 'Preços de fornecedores'],
  usd: ['USD', '美元', '美元', 'USD', 'USD'],
  tGrid: ['Grid', '价格表', '價格表', 'Tabla', 'Tabela'],
  tHistory: ['Item history', '商品价格走势', '商品價格走勢', 'Historial del artículo', 'Histórico do item'],
  tChanges: ['Changes', '价格变动', '價格變動', 'Cambios', 'Alterações'],
  sample: ['Sample data: the Shop Simulator is not sending prices yet, so these are made-up figures.', '示例数据：商店模拟器尚未发送价格，以下为虚构数字。', '範例資料：商店模擬器尚未傳送價格，以下為虛構數字。', 'Datos de ejemplo: el simulador de la tienda aún no envía precios; son cifras inventadas.', 'Dados de exemplo: o simulador da loja ainda não envia preços; são números inventados.'],
  loading: ['Loading prices…', '正在读取价格…', '正在讀取價格…', 'Cargando precios…', 'Carregando preços…'],
  failed: ['Could not work out the prices: {e}', '无法计算价格：{e}', '無法計算價格：{e}', 'No se pudieron calcular los precios: {e}', 'Não foi possível calcular os preços: {e}'],
  search: ['Find an item', '查找商品', '尋找商品', 'Buscar artículo', 'Procurar item'],
  item: ['Item', '商品', '商品', 'Artículo', 'Item'],
  price: ['Sells at', '售价', '售價', 'Precio de venta', 'Preço de venda'],
  margin: ['Margin', '毛利率', '毛利率', 'Margen', 'Margem'],
  cheapest: ['Cheapest', '最便宜', '最便宜', 'Más barato', 'Mais barato'],
  legend: ['Cheapest price highlighted. Arrows: change in the last {d} days.', '最便宜的价格已高亮。箭头：最近 {d} 天的变动。', '最便宜的價格已標示。箭頭：最近 {d} 天的變動。', 'El precio más barato está resaltado. Flechas: cambio en los últimos {d} días.', 'O preço mais barato está destacado. Setas: alteração nos últimos {d} dias.'],
  was: ['was {p}', '原价 {p}', '原價 {p}', 'antes {p}', 'antes {p}'],
  lead: ['{n} days to deliver', '{n} 天到货', '{n} 天到貨', '{n} días de entrega', '{n} dias de entrega'],
  none: ['No items match.', '没有匹配的商品。', '沒有符合的商品。', 'Ningún artículo coincide.', 'Nenhum item corresponde.'],
  pick: ['Item', '商品', '商品', 'Artículo', 'Item'],
  nowAt: ['Now', '当前', '目前', 'Ahora', 'Agora'],
  noHist: ['No prices recorded for this item yet.', '此商品尚无价格记录。', '此商品尚無價格記錄。', 'Aún no hay precios para este artículo.', 'Ainda não há preços para este item.'],
  when: ['When', '时间', '時間', 'Cuándo', 'Quando'],
  supplier: ['Supplier', '供应商', '供應商', 'Proveedor', 'Fornecedor'],
  oldNew: ['Old → new', '旧 → 新', '舊 → 新', 'Antes → ahora', 'Antes → agora'],
  change: ['Change', '变动', '變動', 'Cambio', 'Alteração'],
  weekOnly: ['Last 7 days only', '仅最近 7 天', '僅最近 7 天', 'Solo últimos 7 días', 'Só últimos 7 dias'],
  noChanges: ['No price changes.', '没有价格变动。', '沒有價格變動。', 'Sin cambios de precio.', 'Sem alterações de preço.'],
  glance: ['{n} price changes this week', '本周 {n} 次价格变动', '本週 {n} 次價格變動', '{n} cambios de precio esta semana', '{n} alterações de preço esta semana'],
  glance1: ['1 price change this week', '本周 1 次价格变动', '本週 1 次價格變動', '1 cambio de precio esta semana', '1 alteração de preço esta semana'],
  foot: ['Cost of goods in every shop app is the cheapest supplier price shown here. All prices in USD.', '所有商店应用的商品成本都取此处最便宜的供应商价格。所有价格以美元计。', '所有商店應用的商品成本都取此處最便宜的供應商價格。所有價格以美元計。', 'El costo de la mercancía en todas las apps de la tienda es el precio de proveedor más barato que se ve aquí. Precios en USD.', 'O custo das mercadorias em todos os apps da loja é o preço de fornecedor mais barato mostrado aqui. Preços em USD.'],
  updated: ['Updated {t}', '更新于 {t}', '更新於 {t}', 'Actualizado {t}', 'Atualizado {t}'],
};

const tag = (navigator.language || 'en').toLowerCase();
export const col = tag.startsWith('zh') ? (/tw|hk|mo|hant/.test(tag) ? 2 : 1)
  : tag.startsWith('es') ? 3 : tag.startsWith('pt') ? 4 : 0;

export function t(key, vars = {}) {
  let s = (T[key] || [key])[col] || (T[key] || [key])[0];
  for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}

export function applyLabels() {
  document.documentElement.lang = ['en', 'zh-Hans', 'zh-Hant', 'es', 'pt'][col];
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-tp]')) { el.placeholder = t(el.dataset.tp); el.setAttribute("aria-label", t(el.dataset.tp)); }
}
