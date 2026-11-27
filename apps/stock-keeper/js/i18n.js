// Labels in five languages; the person's choice comes from Studio (forge.lang / navigator), English otherwise.
const L = {
  en: {
    title: 'Stock Keeper', sub: 'Stock on hand from the Shop Simulator\'s orders, returns and deliveries. Sample data only.',
    service: 'Service on shop1', items: 'Items', below: 'Below reorder level', open: 'Reorder alerts (7 days)',
    updated: 'Updated', stock: 'Stock', all: 'All', onlyBelow: 'Below level only', search: 'Find an item',
    sku: 'SKU', item: 'Item', cat: 'Category', onHand: 'On hand', level: 'Reorder level', sold: 'Sold, 7 days',
    status: 'Status', ok: 'OK', low: 'Reorder', alerts: 'Reorder alerts', when: 'When', suggest: 'Suggested',
    supplier: 'Cheapest supplier', lead: 'Lead time', days: '{n} d', ledger: 'Ledger', change: 'Change',
    reason: 'Reason', ref: 'Reference', r_opening: 'Opening', r_order: 'Order', r_return: 'Return',
    r_delivery: 'Delivery', noStock: 'No stock yet: the service writes it about every minute once it runs on shop1.',
    noAlerts: 'No reorder alerts in the last 7 days.', noLedger: 'No movements yet.',
    rule: 'Reorder when on hand + on order falls below the sales over the supplier\'s lead time + {r} days (at least {m}). A reorder holds {r} + {c} days of sales once it arrives. Change these on the Services page.',
    glance: '{n} items below reorder level', glanceOk: 'Stock above reorder level', ago: '{s} ago', more: 'Show more',
  },
  'zh-CN': {
    title: '库存管家', sub: '根据商店模拟器的订单、退货和到货计算现有库存。仅为示例数据。',
    service: 'shop1 上的服务', items: '商品', below: '低于补货点', open: '补货提醒（7 天）', updated: '更新于',
    stock: '库存', all: '全部', onlyBelow: '只看低于补货点', search: '查找商品', sku: '货号', item: '商品', cat: '类别',
    onHand: '现有', level: '补货点', sold: '7 天销量', status: '状态', ok: '正常', low: '需补货', alerts: '补货提醒',
    when: '时间', suggest: '建议数量', supplier: '最便宜的供应商', lead: '交货期', days: '{n} 天', ledger: '库存流水',
    change: '变动', reason: '原因', ref: '单号', r_opening: '期初', r_order: '订单', r_return: '退货', r_delivery: '到货',
    noStock: '还没有库存数据：服务在 shop1 运行后约每分钟写一次。', noAlerts: '最近 7 天没有补货提醒。', noLedger: '还没有变动。',
    rule: '现有 + 在途低于“供应商交货期 + {r} 天”的销量时补货（至少 {m}）。到货后可供 {r} + {c} 天的销量。可在“服务”页面修改。',
    glance: '{n} 件商品低于补货点', glanceOk: '库存都在补货点以上', ago: '{s}前', more: '显示更多',
  },
  'zh-TW': {
    title: '庫存管家', sub: '根據商店模擬器的訂單、退貨和到貨計算現有庫存。僅為範例資料。',
    service: 'shop1 上的服務', items: '商品', below: '低於補貨點', open: '補貨提醒（7 天）', updated: '更新於',
    stock: '庫存', all: '全部', onlyBelow: '只看低於補貨點', search: '尋找商品', sku: '貨號', item: '商品', cat: '類別',
    onHand: '現有', level: '補貨點', sold: '7 天銷量', status: '狀態', ok: '正常', low: '需補貨', alerts: '補貨提醒',
    when: '時間', suggest: '建議數量', supplier: '最便宜的供應商', lead: '交貨期', days: '{n} 天', ledger: '庫存流水',
    change: '變動', reason: '原因', ref: '單號', r_opening: '期初', r_order: '訂單', r_return: '退貨', r_delivery: '到貨',
    noStock: '還沒有庫存資料：服務在 shop1 執行後約每分鐘寫一次。', noAlerts: '最近 7 天沒有補貨提醒。', noLedger: '還沒有變動。',
    rule: '現有 + 在途低於「供應商交貨期 + {r} 天」的銷量時補貨（至少 {m}）。到貨後可供 {r} + {c} 天的銷量。可在「服務」頁面修改。',
    glance: '{n} 件商品低於補貨點', glanceOk: '庫存都在補貨點以上', ago: '{s}前', more: '顯示更多',
  },
  es: {
    title: 'Control de stock', sub: 'Existencias a partir de los pedidos, devoluciones y entregas del Simulador de tienda. Solo datos de ejemplo.',
    service: 'Servicio en shop1', items: 'Artículos', below: 'Bajo el punto de pedido', open: 'Avisos de pedido (7 días)',
    updated: 'Actualizado', stock: 'Existencias', all: 'Todos', onlyBelow: 'Solo bajo el punto', search: 'Buscar artículo',
    sku: 'SKU', item: 'Artículo', cat: 'Categoría', onHand: 'En stock', level: 'Punto de pedido', sold: 'Vendido, 7 días',
    status: 'Estado', ok: 'Bien', low: 'Pedir', alerts: 'Avisos de pedido', when: 'Cuándo', suggest: 'Sugerido',
    supplier: 'Proveedor más barato', lead: 'Plazo', days: '{n} d', ledger: 'Movimientos', change: 'Cambio',
    reason: 'Motivo', ref: 'Referencia', r_opening: 'Inicial', r_order: 'Pedido', r_return: 'Devolución', r_delivery: 'Entrega',
    noStock: 'Aún no hay existencias: el servicio las escribe cada minuto cuando funciona en shop1.',
    noAlerts: 'Sin avisos de pedido en los últimos 7 días.', noLedger: 'Aún no hay movimientos.',
    rule: 'Se repone cuando lo que hay más lo pedido baja de las ventas del plazo del proveedor + {r} días (mínimo {m}). Al llegar cubre {r} + {c} días de ventas. Se cambia en la página Servicios.',
    glance: '{n} artículos bajo el punto de pedido', glanceOk: 'Existencias sobre el punto de pedido', ago: 'hace {s}', more: 'Ver más',
  },
  pt: {
    title: 'Controle de estoque', sub: 'Estoque a partir dos pedidos, devoluções e entregas do Simulador de loja. Apenas dados de exemplo.',
    service: 'Serviço no shop1', items: 'Itens', below: 'Abaixo do ponto de pedido', open: 'Alertas de reposição (7 dias)',
    updated: 'Atualizado', stock: 'Estoque', all: 'Todos', onlyBelow: 'Só abaixo do ponto', search: 'Procurar item',
    sku: 'SKU', item: 'Item', cat: 'Categoria', onHand: 'Em estoque', level: 'Ponto de pedido', sold: 'Vendido, 7 dias',
    status: 'Situação', ok: 'OK', low: 'Repor', alerts: 'Alertas de reposição', when: 'Quando', suggest: 'Sugerido',
    supplier: 'Fornecedor mais barato', lead: 'Prazo', days: '{n} d', ledger: 'Movimentos', change: 'Mudança',
    reason: 'Motivo', ref: 'Referência', r_opening: 'Inicial', r_order: 'Pedido', r_return: 'Devolução', r_delivery: 'Entrega',
    noStock: 'Ainda sem estoque: o serviço grava a cada minuto quando roda no shop1.',
    noAlerts: 'Nenhum alerta de reposição nos últimos 7 dias.', noLedger: 'Ainda sem movimentos.',
    rule: 'Repõe quando o estoque mais o pedido fica abaixo das vendas do prazo do fornecedor + {r} dias (mínimo {m}). Ao chegar cobre {r} + {c} dias de vendas. Altere na página Serviços.',
    glance: '{n} itens abaixo do ponto de pedido', glanceOk: 'Estoque acima do ponto de pedido', ago: 'há {s}', more: 'Ver mais',
  },
};

function pick() {
  const want = ((window.forge && forge.lang) || localStorage.getItem('desk:lang') || navigator.language || 'en').toLowerCase();
  if (want.startsWith('zh')) return /tw|hk|hant/.test(want) ? 'zh-TW' : 'zh-CN';
  if (want.startsWith('es')) return 'es';
  if (want.startsWith('pt')) return 'pt';
  return 'en';
}
export const lang = pick();
export function t(k, v = {}) {
  const s = (L[lang] && L[lang][k]) || L.en[k] || k;
  return s.replace(/\{(\w+)\}/g, (_, n) => (v[n] ?? ''));
}
export function applyLabels(root = document) {
  root.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  root.querySelectorAll('[data-tp]').forEach(el => { el.placeholder = t(el.dataset.tp); });
  document.documentElement.lang = lang;
}
