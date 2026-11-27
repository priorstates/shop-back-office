// Labels in five languages.
const T = {
  en: {
    title: 'Order Board', search: 'Search order, name or SKU', today: 'Today', week: '7 days',
    new: 'New', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', returned: 'Returned',
    none: 'No orders', items: n => n === 1 ? '1 item' : `${n} items`, orders: n => n === 1 ? '1 order' : `${n} orders`,
    back: '← Board', slip: 'Packing slip', print: 'Print', item: 'Item', sku: 'SKU', qty: 'Qty',
    price: 'Price', amount: 'Amount', subtotal: 'Subtotal', bundle: 'Bundle', discount: 'Discount',
    shipping: 'Shipping', total: 'Total', timeline: 'Status', customer: 'Customer', refund: 'Refund',
    reason: 'Reason', notFound: 'This order is not in the last days of orders.', shipTo: 'Ship to',
    packed_chk: 'Packed', giftNote: 'Gift note', thanks: 'Thank you for shopping with Harbor & Pine.',
    sample: 'Showing example orders: the Shop Simulator has not written any orders yet. Sample data only.',
    toPack: n => `${n} to pack`, waiting: 'waiting', placed: 'Placed', viewOnly: 'Orders move on their own as the Simulator packs and ships them.',
    loadErr: 'Could not read the Shop Simulator’s orders:',
  },
  'zh-CN': {
    title: '订单看板', search: '搜索订单号、姓名或 SKU', today: '今天', week: '7 天',
    new: '新订单', packed: '已打包', shipped: '已发货', delivered: '已送达', returned: '已退货',
    none: '没有订单', items: n => `${n} 件`, orders: n => `${n} 个订单`,
    back: '← 看板', slip: '装箱单', print: '打印', item: '商品', sku: 'SKU', qty: '数量',
    price: '单价', amount: '金额', subtotal: '小计', bundle: '套装', discount: '折扣',
    shipping: '运费', total: '合计', timeline: '状态', customer: '顾客', refund: '退款',
    reason: '原因', notFound: '最近的订单里没有这个订单。', shipTo: '收货人',
    packed_chk: '已装', giftNote: '礼品留言', thanks: '感谢您在 Harbor & Pine 购物。',
    sample: '正在显示示例订单：店铺模拟器还没有写入订单。仅为示例数据。',
    toPack: n => `${n} 单待打包`, waiting: '等待', placed: '下单', viewOnly: '订单由模拟器打包和发货，会自动移动。',
    loadErr: '无法读取店铺模拟器的订单：',
  },
  'zh-TW': {
    title: '訂單看板', search: '搜尋訂單號、姓名或 SKU', today: '今天', week: '7 天',
    new: '新訂單', packed: '已打包', shipped: '已出貨', delivered: '已送達', returned: '已退貨',
    none: '沒有訂單', items: n => `${n} 件`, orders: n => `${n} 筆訂單`,
    back: '← 看板', slip: '裝箱單', print: '列印', item: '商品', sku: 'SKU', qty: '數量',
    price: '單價', amount: '金額', subtotal: '小計', bundle: '組合', discount: '折扣',
    shipping: '運費', total: '合計', timeline: '狀態', customer: '顧客', refund: '退款',
    reason: '原因', notFound: '最近的訂單裡沒有這筆訂單。', shipTo: '收件人',
    packed_chk: '已裝', giftNote: '禮品留言', thanks: '感謝您在 Harbor & Pine 購物。',
    sample: '正在顯示範例訂單：商店模擬器還沒有寫入訂單。僅為範例資料。',
    toPack: n => `${n} 筆待打包`, waiting: '等待', placed: '下單', viewOnly: '訂單由模擬器打包和出貨，會自動移動。',
    loadErr: '無法讀取商店模擬器的訂單：',
  },
  es: {
    title: 'Tablero de pedidos', search: 'Buscar pedido, nombre o SKU', today: 'Hoy', week: '7 días',
    new: 'Nuevos', packed: 'Empacados', shipped: 'Enviados', delivered: 'Entregado', returned: 'Devueltos',
    none: 'Sin pedidos', items: n => n === 1 ? '1 artículo' : `${n} artículos`, orders: n => `${n} pedidos`,
    back: '← Tablero', slip: 'Albarán', print: 'Imprimir', item: 'Artículo', sku: 'SKU', qty: 'Cant.',
    price: 'Precio', amount: 'Importe', subtotal: 'Subtotal', bundle: 'Paquete', discount: 'Descuento',
    shipping: 'Envío', total: 'Total', timeline: 'Estado', customer: 'Cliente', refund: 'Reembolso',
    reason: 'Motivo', notFound: 'Este pedido no está entre los pedidos recientes.', shipTo: 'Enviar a',
    packed_chk: 'Empacado', giftNote: 'Nota de regalo', thanks: 'Gracias por comprar en Harbor & Pine.',
    sample: 'Pedidos de ejemplo: el Simulador de tienda aún no ha escrito pedidos. Solo datos de muestra.',
    toPack: n => `${n} por empacar`, waiting: 'esperando', placed: 'Realizado', viewOnly: 'Los pedidos avanzan solos cuando el Simulador los empaca y envía.',
    loadErr: 'No se pudieron leer los pedidos del Simulador:',
  },
  pt: {
    title: 'Quadro de pedidos', search: 'Buscar pedido, nome ou SKU', today: 'Hoje', week: '7 dias',
    new: 'Novos', packed: 'Embalados', shipped: 'Enviados', delivered: 'Entregue', returned: 'Devolvidos',
    none: 'Sem pedidos', items: n => n === 1 ? '1 item' : `${n} itens`, orders: n => `${n} pedidos`,
    back: '← Quadro', slip: 'Guia de remessa', print: 'Imprimir', item: 'Item', sku: 'SKU', qty: 'Qtd.',
    price: 'Preço', amount: 'Valor', subtotal: 'Subtotal', bundle: 'Kit', discount: 'Desconto',
    shipping: 'Frete', total: 'Total', timeline: 'Status', customer: 'Cliente', refund: 'Reembolso',
    reason: 'Motivo', notFound: 'Este pedido não está entre os pedidos recentes.', shipTo: 'Enviar para',
    packed_chk: 'Embalado', giftNote: 'Mensagem de presente', thanks: 'Obrigado por comprar na Harbor & Pine.',
    sample: 'Pedidos de exemplo: o Simulador da loja ainda não gravou pedidos. Apenas dados de amostra.',
    toPack: n => `${n} para embalar`, waiting: 'esperando', placed: 'Feito', viewOnly: 'Os pedidos avançam sozinhos quando o Simulador embala e envia.',
    loadErr: 'Não foi possível ler os pedidos do Simulador:',
  },
};

function pick() {
  let l = '';
  try { l = (window.kit && (typeof kit.lang === 'function' ? kit.lang() : kit.lang)) || ''; } catch (e) {}
  l = String(l || localStorage.getItem('desk:lang') || navigator.language || 'en');
  if (/^zh/i.test(l)) return /tw|hk|hant/i.test(l) ? 'zh-TW' : 'zh-CN';
  if (/^es/i.test(l)) return 'es';
  if (/^pt/i.test(l)) return 'pt';
  return 'en';
}
export const lang = pick();
const L = T[lang];
export function t(k, ...a) { const v = L[k] ?? T.en[k] ?? k; return typeof v === 'function' ? v(...a) : v; }
export const locale = { en: 'en-US', 'zh-CN': 'zh-CN', 'zh-TW': 'zh-TW', es: 'es-US', pt: 'pt-BR' }[lang];
export const usd = n => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(+n || 0);
export function age(sec) {
  const s = Math.max(0, sec);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`.replace(' 0 min', '');
  return `${Math.floor(s / 86400)} d`;
}
export const when = ts => new Date(ts * 1000).toLocaleString(locale, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
