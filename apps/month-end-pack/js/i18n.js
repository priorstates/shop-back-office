// Labels in five languages.
const T = {
  en: {
    title: 'Month-end Pack', months: 'Months', month: 'Month', orders: 'Orders', returns: 'Returns',
    sales: 'Sales', discounts: 'Discounts', shipping: 'Shipping charged', refunds: 'Returns / refunds',
    net: 'Net sales', cogs: 'Cost of goods', margin: 'Gross margin', pct: 'Margin %', purchases: 'Purchases',
    qty: 'Units', category: 'Category', product: 'Product', total: 'All months',
    byCat: 'By category', byProd: 'By product', back: 'All months',
    csvSummary: 'Export summary CSV', csvLines: 'Export order lines CSV', print: 'Print for accountant',
    refresh: 'Refresh', loading: 'Reading the shop’s orders…',
    sampleNote: 'Example figures: Shop Simulator has not written any orders yet. They change to the shop’s own once it runs.',
    liveNote: 'Read the Shop Simulator’s whole history: {o} orders and {r} returns since {from}.',
    noCost: 'No supplier price for: {s}. Their cost counts as 0.',
    error: 'Could not read the shop’s data: {e}',
    footer: 'Sample data. Not real sales. All amounts in USD.', prepared: 'Prepared {d}',
    totals: 'Totals', pack: 'Month-end pack', open: 'Open',
    shipInNet: 'Count shipping charged in net sales', settings: 'Settings',
    howNote: 'Net sales = sales − discounts − returns. Cost of goods = cheapest supplier price on the day of sale; a return reverses its sale’s cost in the month it comes back.',
    saved: 'Saved'
  },
  'zh-Hans': {
    title: '月末报表', months: '月份', month: '月份', orders: '订单', returns: '退货',
    sales: '销售额', discounts: '折扣', shipping: '运费收入', refunds: '退货 / 退款',
    net: '净销售额', cogs: '销货成本', margin: '毛利', pct: '毛利率', purchases: '采购',
    qty: '件数', category: '类别', product: '商品', total: '全部月份',
    byCat: '按类别', byProd: '按商品', back: '全部月份',
    csvSummary: '导出汇总 CSV', csvLines: '导出订单明细 CSV', print: '打印给会计',
    refresh: '刷新', loading: '正在读取店铺订单…',
    sampleNote: '示例数据：店铺模拟器还没有写入订单。它运行后会换成店铺自己的数据。',
    liveNote: '已读取店铺模拟器的全部记录：自 {from} 起 {o} 个订单、{r} 个退货。',
    noCost: '没有供应商价格：{s}。其成本按 0 计。',
    error: '无法读取店铺数据：{e}',
    footer: '示例数据，非真实销售。金额均为美元。', prepared: '制表日期 {d}',
    totals: '合计', pack: '月末报表', open: '打开',
    shipInNet: '把运费收入计入净销售额', settings: '设置',
    howNote: '净销售额 = 销售额 − 折扣 − 退货。销货成本 = 销售当天最便宜的供应商价格；退货在退回的月份冲回原销售的成本。',
    saved: '已保存'
  },
  'zh-Hant': {
    title: '月結報表', months: '月份', month: '月份', orders: '訂單', returns: '退貨',
    sales: '銷售額', discounts: '折扣', shipping: '運費收入', refunds: '退貨 / 退款',
    net: '淨銷售額', cogs: '銷貨成本', margin: '毛利', pct: '毛利率', purchases: '採購',
    qty: '件數', category: '類別', product: '商品', total: '全部月份',
    byCat: '按類別', byProd: '按商品', back: '全部月份',
    csvSummary: '匯出彙總 CSV', csvLines: '匯出訂單明細 CSV', print: '列印給會計',
    refresh: '重新整理', loading: '正在讀取店鋪訂單…',
    sampleNote: '範例數據：店鋪模擬器尚未寫入訂單。它執行後會換成店鋪自己的數據。',
    liveNote: '已讀取店鋪模擬器的全部紀錄：自 {from} 起 {o} 筆訂單、{r} 筆退貨。',
    noCost: '沒有供應商價格：{s}。其成本按 0 計。',
    error: '無法讀取店鋪數據：{e}',
    footer: '範例數據，非真實銷售。金額均為美元。', prepared: '製表日期 {d}',
    totals: '合計', pack: '月結報表', open: '開啟',
    shipInNet: '把運費收入計入淨銷售額', settings: '設定',
    howNote: '淨銷售額 = 銷售額 − 折扣 − 退貨。銷貨成本 = 銷售當天最便宜的供應商價格；退貨在退回的月份沖回原銷售的成本。',
    saved: '已儲存'
  },
  es: {
    title: 'Cierre de mes', months: 'Meses', month: 'Mes', orders: 'Pedidos', returns: 'Devoluciones',
    sales: 'Ventas', discounts: 'Descuentos', shipping: 'Envío cobrado', refunds: 'Devoluciones / reembolsos',
    net: 'Ventas netas', cogs: 'Costo de ventas', margin: 'Margen bruto', pct: 'Margen %', purchases: 'Compras',
    qty: 'Unidades', category: 'Categoría', product: 'Producto', total: 'Todos los meses',
    byCat: 'Por categoría', byProd: 'Por producto', back: 'Todos los meses',
    csvSummary: 'Exportar resumen CSV', csvLines: 'Exportar líneas de pedido CSV', print: 'Imprimir para el contador',
    refresh: 'Actualizar', loading: 'Leyendo los pedidos de la tienda…',
    sampleNote: 'Cifras de ejemplo: el simulador de la tienda aún no ha escrito pedidos. Cambiarán a las de la tienda cuando funcione.',
    liveNote: 'Leído todo el historial del simulador de la tienda: {o} pedidos y {r} devoluciones desde el {from}.',
    noCost: 'Sin precio de proveedor para: {s}. Su costo cuenta como 0.',
    error: 'No se pudieron leer los datos de la tienda: {e}',
    footer: 'Datos de ejemplo. No son ventas reales. Importes en USD.', prepared: 'Preparado el {d}',
    totals: 'Totales', pack: 'Cierre de mes', open: 'Abrir',
    shipInNet: 'Incluir el envío cobrado en las ventas netas', settings: 'Ajustes',
    howNote: 'Ventas netas = ventas − descuentos − devoluciones. Costo = precio más barato del proveedor el día de la venta; una devolución revierte el costo de su venta en el mes en que vuelve.',
    saved: 'Guardado'
  },
  pt: {
    title: 'Fecho do mês', months: 'Meses', month: 'Mês', orders: 'Pedidos', returns: 'Devoluções',
    sales: 'Vendas', discounts: 'Descontos', shipping: 'Frete cobrado', refunds: 'Devoluções / reembolsos',
    net: 'Vendas líquidas', cogs: 'Custo das mercadorias', margin: 'Margem bruta', pct: 'Margem %', purchases: 'Compras',
    qty: 'Unidades', category: 'Categoria', product: 'Produto', total: 'Todos os meses',
    byCat: 'Por categoria', byProd: 'Por produto', back: 'Todos os meses',
    csvSummary: 'Exportar resumo CSV', csvLines: 'Exportar linhas de pedido CSV', print: 'Imprimir para o contador',
    refresh: 'Atualizar', loading: 'Lendo os pedidos da loja…',
    sampleNote: 'Números de exemplo: o simulador da loja ainda não gravou pedidos. Mudam para os da loja quando ele rodar.',
    liveNote: 'Lido todo o histórico do simulador da loja: {o} pedidos e {r} devoluções desde {from}.',
    noCost: 'Sem preço de fornecedor para: {s}. O custo conta como 0.',
    error: 'Não foi possível ler os dados da loja: {e}',
    footer: 'Dados de exemplo. Não são vendas reais. Valores em USD.', prepared: 'Preparado em {d}',
    totals: 'Totais', pack: 'Fecho do mês', open: 'Abrir',
    shipInNet: 'Contar o frete cobrado nas vendas líquidas', settings: 'Ajustes',
    howNote: 'Vendas líquidas = vendas − descontos − devoluções. Custo = preço mais barato do fornecedor no dia da venda; uma devolução estorna o custo da sua venda no mês em que volta.',
    saved: 'Salvo'
  }
};

function pickLang() {
  const l = (localStorage.getItem('desk:lang') || navigator.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-Hant' : 'zh-Hans';
  if (l.startsWith('es')) return 'es';
  if (l.startsWith('pt')) return 'pt';
  return 'en';
}

export const LANG = pickLang();
export function t(k, vars) {
  let s = (T[LANG] && T[LANG][k]) || T.en[k] || k;
  for (const [a, b] of Object.entries(vars || {})) s = s.replace('{' + a + '}', b);
  return s;
}
