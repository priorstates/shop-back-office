// Labels in five languages.
const W = {
  en: {
    title: 'Reorder List', toOrder: 'To order', pos: 'Purchase orders', refresh: 'Refresh',
    sample: 'Sample data: Stock Keeper has not written any stock yet. Nothing is sent to suppliers; the CSV is the hand-off.',
    live: 'From Stock Keeper and Shop Simulator · updated {time}',
    item: 'Item', onHand: 'On hand', level: 'Level', sold7: '7-day sales', qty: 'Order qty',
    supplier: 'Cheapest supplier', unit: 'Unit cost', line: 'Line cost', total: 'Total',
    group: 'Group by supplier', cover: 'Order enough for', days: 'days of sales',
    noPrice: 'No supplier price', none: 'Nothing is below its level. 🎉',
    onPo: 'On {id}', lead: '{n}-day lead', items: '{n} items', items1: '1 item',
    poNo: 'PO number', date: 'Date', sku: 'SKU', exportCsv: 'Export CSV', print: 'Print',
    nextPo: 'Next number', noPos: 'No items to order. Set a quantity on the To order screen.',
    history: 'Exported purchase orders', noHistory: 'None exported yet.',
    exported: '{id} saved as CSV', glance: 'Reorder {n} items', from: 'From', shipTo: 'Ship to',
    shop: 'Harbor & Pine (sample)', note: 'Sample purchase order. Prices in USD.', loadErr: 'Could not read the data: {e}',
  },
  zh: {
    title: '补货清单', toOrder: '待订货', pos: '采购单', refresh: '刷新',
    sample: '示例数据：库存服务还没有写入库存。不会向供应商发送任何内容，CSV 就是交接文件。',
    live: '来自库存服务和商店模拟器 · 更新于 {time}',
    item: '商品', onHand: '现有', level: '补货线', sold7: '7 天销量', qty: '订货量',
    supplier: '最便宜的供应商', unit: '单价', line: '小计', total: '合计',
    group: '按供应商分组', cover: '订货量够卖', days: '天',
    noPrice: '没有供应商报价', none: '没有低于补货线的商品。🎉',
    onPo: '已在 {id}', lead: '交货 {n} 天', items: '{n} 项',
    poNo: '采购单号', date: '日期', sku: '货号', exportCsv: '导出 CSV', print: '打印',
    nextPo: '下一个单号', noPos: '没有要订的商品。请在“待订货”里填写数量。',
    history: '已导出的采购单', noHistory: '还没有导出。',
    exported: '{id} 已存为 CSV', glance: '补货 {n} 项', from: '供应商', shipTo: '送货至',
    shop: 'Harbor & Pine（示例）', note: '示例采购单。价格以美元计。', loadErr: '无法读取数据：{e}',
  },
  'zh-hant': {
    title: '補貨清單', toOrder: '待訂貨', pos: '採購單', refresh: '重新整理',
    sample: '範例資料：庫存服務還沒有寫入庫存。不會向供應商傳送任何內容，CSV 就是交接檔案。',
    live: '來自庫存服務和商店模擬器 · 更新於 {time}',
    item: '商品', onHand: '現有', level: '補貨線', sold7: '7 天銷量', qty: '訂貨量',
    supplier: '最便宜的供應商', unit: '單價', line: '小計', total: '合計',
    group: '依供應商分組', cover: '訂貨量夠賣', days: '天',
    noPrice: '沒有供應商報價', none: '沒有低於補貨線的商品。🎉',
    onPo: '已在 {id}', lead: '交貨 {n} 天', items: '{n} 項',
    poNo: '採購單號', date: '日期', sku: '貨號', exportCsv: '匯出 CSV', print: '列印',
    nextPo: '下一個單號', noPos: '沒有要訂的商品。請在「待訂貨」裡填寫數量。',
    history: '已匯出的採購單', noHistory: '還沒有匯出。',
    exported: '{id} 已存為 CSV', glance: '補貨 {n} 項', from: '供應商', shipTo: '送貨至',
    shop: 'Harbor & Pine（範例）', note: '範例採購單。價格以美元計。', loadErr: '無法讀取資料：{e}',
  },
  es: {
    title: 'Lista de reposición', toOrder: 'Por pedir', pos: 'Órdenes de compra', refresh: 'Actualizar',
    sample: 'Datos de ejemplo: el control de stock aún no ha escrito existencias. No se envía nada a los proveedores; el CSV es la entrega.',
    live: 'Del control de stock y el simulador · actualizado {time}',
    item: 'Artículo', onHand: 'En stock', level: 'Nivel', sold7: 'Ventas 7 días', qty: 'Cantidad',
    supplier: 'Proveedor más barato', unit: 'Coste unit.', line: 'Coste línea', total: 'Total',
    group: 'Agrupar por proveedor', cover: 'Pedir para', days: 'días de ventas',
    noPrice: 'Sin precio de proveedor', none: 'Nada está por debajo de su nivel. 🎉',
    onPo: 'En {id}', lead: 'entrega {n} días', items: '{n} artículos', items1: '1 artículo',
    poNo: 'Nº de orden', date: 'Fecha', sku: 'SKU', exportCsv: 'Exportar CSV', print: 'Imprimir',
    nextPo: 'Próximo número', noPos: 'Nada que pedir. Indique una cantidad en «Por pedir».',
    history: 'Órdenes exportadas', noHistory: 'Ninguna exportada todavía.',
    exported: '{id} guardada como CSV', glance: 'Reponer {n} artículos', from: 'Proveedor', shipTo: 'Enviar a',
    shop: 'Harbor & Pine (ejemplo)', note: 'Orden de compra de ejemplo. Precios en USD.', loadErr: 'No se pudieron leer los datos: {e}',
  },
  pt: {
    title: 'Lista de reposição', toOrder: 'A pedir', pos: 'Pedidos de compra', refresh: 'Atualizar',
    sample: 'Dados de exemplo: o controle de estoque ainda não gravou estoque. Nada é enviado aos fornecedores; o CSV é a entrega.',
    live: 'Do controle de estoque e do simulador · atualizado {time}',
    item: 'Item', onHand: 'Em estoque', level: 'Nível', sold7: 'Vendas 7 dias', qty: 'Quantidade',
    supplier: 'Fornecedor mais barato', unit: 'Custo unit.', line: 'Custo linha', total: 'Total',
    group: 'Agrupar por fornecedor', cover: 'Pedir para', days: 'dias de vendas',
    noPrice: 'Sem preço de fornecedor', none: 'Nada está abaixo do nível. 🎉',
    onPo: 'No {id}', lead: 'entrega {n} dias', items: '{n} itens', items1: '1 item',
    poNo: 'Nº do pedido', date: 'Data', sku: 'SKU', exportCsv: 'Exportar CSV', print: 'Imprimir',
    nextPo: 'Próximo número', noPos: 'Nada a pedir. Informe uma quantidade em «A pedir».',
    history: 'Pedidos exportados', noHistory: 'Nenhum exportado ainda.',
    exported: '{id} salvo como CSV', glance: 'Repor {n} itens', from: 'Fornecedor', shipTo: 'Entregar em',
    shop: 'Harbor & Pine (exemplo)', note: 'Pedido de compra de exemplo. Preços em USD.', loadErr: 'Não foi possível ler os dados: {e}',
  },
};
const tag = (navigator.language || 'en').toLowerCase();
export const lang = tag.startsWith('zh') ? (/(tw|hk|mo|hant)/.test(tag) ? 'zh-hant' : 'zh')
  : tag.startsWith('es') ? 'es' : tag.startsWith('pt') ? 'pt' : 'en';
export function t(k, v = {}) {
  if (v.n === 1 && W[lang] && W[lang][k + '1']) k += '1';
  const s = (W[lang] && W[lang][k]) || W.en[k] || k;
  return s.replace(/\{(\w+)\}/g, (_, n) => (v[n] ?? ''));
}
export const usd = n => (n == null ? '–' : '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
