// Every label in five languages: English, 简体中文, 繁體中文, Español, Português.
const T = {
  title: ['Shop Today', '今日店铺', '今日店鋪', 'La tienda hoy', 'Loja hoje'],
  sub: ['Harbor & Pine, today so far. Sample data only.', 'Harbor & Pine 今日至今。仅为示例数据。', 'Harbor & Pine 今日至今。僅為示例資料。', 'Harbor & Pine, hoy hasta ahora. Solo datos de ejemplo.', 'Harbor & Pine, hoje até agora. Só dados de exemplo.'],
  sales: ['Sales', '销售额', '銷售額', 'Ventas', 'Vendas'],
  salesNote: ['net of returns', '扣除退货', '扣除退貨', 'menos devoluciones', 'menos devoluções'],
  orders: ['Orders', '订单', '訂單', 'Pedidos', 'Pedidos'],
  avg: ['Average order', '平均订单额', '平均訂單額', 'Pedido medio', 'Pedido médio'],
  margin: ['Margin', '毛利', '毛利', 'Margen', 'Margem'],
  vsWeek: ['vs same time last week', '对比上周同一时间', '對比上週同一時間', 'vs. misma hora la semana pasada', 'vs. mesma hora na semana passada'],
  noWeek: ['nothing to compare last week', '上周无可比数据', '上週無可比資料', 'sin datos la semana pasada', 'sem dados na semana passada'],
  days14: ['last 14 days', '最近 14 天', '最近 14 天', 'últimos 14 días', 'últimos 14 dias'],
  top: ['Top products today', '今日热销商品', '今日熱銷商品', 'Productos más vendidos hoy', 'Produtos mais vendidos hoje'],
  units: ['units', '件', '件', 'uds.', 'un.'],
  noTop: ['No sales yet today.', '今天还没有销售。', '今天還沒有銷售。', 'Aún no hay ventas hoy.', 'Ainda sem vendas hoje.'],
  hours: ['Orders by hour', '每小时订单', '每小時訂單', 'Pedidos por hora', 'Pedidos por hora'],
  today: ['Today', '今天', '今天', 'Hoy', 'Hoje'],
  yesterday: ['Yesterday', '昨天', '昨天', 'Ayer', 'Ontem'],
  preview: ['Preview with made-up orders: the Shop Simulator is not sending orders yet. Real numbers appear here as soon as it does.',
    '预览（虚构订单）：店铺模拟器尚未发送订单。一旦开始发送，这里会显示真实数字。',
    '預覽（虛構訂單）：店鋪模擬器尚未傳送訂單。一旦開始傳送，這裡會顯示真實數字。',
    'Vista previa con pedidos inventados: el Simulador de tienda aún no envía pedidos. Las cifras reales aparecerán en cuanto lo haga.',
    'Prévia com pedidos inventados: o Simulador da loja ainda não envia pedidos. Os números reais aparecem assim que enviar.'],
  missing: ['No supplier price for: {s}. Their cost counts as 0.', '以下商品没有供应商价格：{s}，成本按 0 计。', '以下商品沒有供應商價格：{s}，成本按 0 計。', 'Sin precio de proveedor para: {s}. Su coste cuenta como 0.', 'Sem preço de fornecedor para: {s}. O custo conta como 0.'],
  failed: ['Could not work out the numbers: {e}', '无法计算：{e}', '無法計算：{e}', 'No se pudieron calcular las cifras: {e}', 'Não foi possível calcular: {e}'],
  updated: ['Updated {t} · {z}', '更新于 {t} · {z}', '更新於 {t} · {z}', 'Actualizado {t} · {z}', 'Atualizado {t} · {z}'],
  glance: ['{s} today, {n} orders', '今日 {s}，{n} 单', '今日 {s}，{n} 單', '{s} hoy, {n} pedidos', '{s} hoje, {n} pedidos'],
  loading: ['Loading…', '加载中…', '載入中…', 'Cargando…', 'Carregando…'],
};

const tag = (navigator.language || 'en').toLowerCase();
export const COL = tag.startsWith('zh') ? ((/tw|hk|mo|hant/.test(tag)) ? 2 : 1)
  : tag.startsWith('es') ? 3 : tag.startsWith('pt') ? 4 : 0;
export const LOCALE = ['en-US', 'zh-CN', 'zh-TW', 'es', 'pt-BR'][COL];

export function t(key, vars = {}) {
  let s = (T[key] || [key])[COL] || T[key][0];
  for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v);
  return s;
}

export function applyLabels() {
  document.documentElement.lang = ['en', 'zh-Hans', 'zh-Hant', 'es', 'pt'][COL];
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
}
