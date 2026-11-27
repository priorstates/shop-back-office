const T = {
  en: { title: 'Shop Simulator', sub: 'Plays the Harbor & Pine sample shop on shop1: orders, the warehouse, returns and suppliers. Sample data only.',
    service: 'The service', settingsHint: 'Orders per day, return rate, repeat share, speed and pause are set on the Services page (Settings).',
    latest: 'Latest orders', streams: 'What it writes', none: 'No orders yet. Deploy the service, then they appear here.',
    orders24: 'Orders, last 24 h', sales24: 'Sales, last 24 h', perHour: 'Orders, last hour', returns7: 'Returns, last 7 days',
    deliv7: 'Deliveries, last 7 days', when: 'When', order: 'Order', customer: 'Customer', items: 'Items', bundle: 'Bundle',
    total: 'Total', status: 'Status', ago: 'ago', never: 'nothing yet',
    st: { new: 'new', packed: 'packed', shipped: 'shipped', delivered: 'delivered', returned: 'returned' } },
  zh: { title: '商店模拟器', sub: '在 shop1 上模拟 Harbor & Pine 示例商店：订单、仓库、退货和供应商。仅示例数据。',
    service: '服务', settingsHint: '每日订单数、退货率、回头客比例、速度和暂停在“服务”页面的设置中修改。',
    latest: '最新订单', streams: '写入的数据', none: '还没有订单。部署服务后会显示在这里。',
    orders24: '订单（24 小时）', sales24: '销售额（24 小时）', perHour: '订单（最近 1 小时）', returns7: '退货（7 天）',
    deliv7: '到货（7 天）', when: '时间', order: '订单', customer: '客户', items: '件数', bundle: '组合',
    total: '合计', status: '状态', ago: '前', never: '暂无',
    st: { new: '新订单', packed: '已打包', shipped: '已发货', delivered: '已送达', returned: '已退货' } },
  'zh-hant': { title: '商店模擬器', sub: '在 shop1 上模擬 Harbor & Pine 範例商店：訂單、倉庫、退貨和供應商。僅範例資料。',
    service: '服務', settingsHint: '每日訂單數、退貨率、回頭客比例、速度和暫停在「服務」頁面的設定中修改。',
    latest: '最新訂單', streams: '寫入的資料', none: '還沒有訂單。部署服務後會顯示在這裡。',
    orders24: '訂單（24 小時）', sales24: '銷售額（24 小時）', perHour: '訂單（最近 1 小時）', returns7: '退貨（7 天）',
    deliv7: '到貨（7 天）', when: '時間', order: '訂單', customer: '客戶', items: '件數', bundle: '組合',
    total: '合計', status: '狀態', ago: '前', never: '暫無',
    st: { new: '新訂單', packed: '已打包', shipped: '已出貨', delivered: '已送達', returned: '已退貨' } },
  es: { title: 'Simulador de tienda', sub: 'Simula la tienda de ejemplo Harbor & Pine en shop1: pedidos, almacén, devoluciones y proveedores. Solo datos de ejemplo.',
    service: 'El servicio', settingsHint: 'Pedidos al día, tasa de devolución, clientes que repiten, velocidad y pausa se ajustan en la página Servicios (Ajustes).',
    latest: 'Últimos pedidos', streams: 'Lo que escribe', none: 'Aún no hay pedidos. Despliega el servicio y aparecerán aquí.',
    orders24: 'Pedidos, 24 h', sales24: 'Ventas, 24 h', perHour: 'Pedidos, última hora', returns7: 'Devoluciones, 7 días',
    deliv7: 'Entregas, 7 días', when: 'Cuándo', order: 'Pedido', customer: 'Cliente', items: 'Artículos', bundle: 'Lote',
    total: 'Total', status: 'Estado', ago: 'hace', never: 'nada aún',
    st: { new: 'nuevo', packed: 'empacado', shipped: 'enviado', delivered: 'entregado', returned: 'devuelto' } },
  pt: { title: 'Simulador de loja', sub: 'Simula a loja de exemplo Harbor & Pine no shop1: pedidos, armazém, devoluções e fornecedores. Apenas dados de exemplo.',
    service: 'O serviço', settingsHint: 'Pedidos por dia, taxa de devolução, clientes que voltam, velocidade e pausa ficam na página Serviços (Ajustes).',
    latest: 'Últimos pedidos', streams: 'O que ele grava', none: 'Ainda não há pedidos. Implante o serviço e eles aparecem aqui.',
    orders24: 'Pedidos, 24 h', sales24: 'Vendas, 24 h', perHour: 'Pedidos, última hora', returns7: 'Devoluções, 7 dias',
    deliv7: 'Entregas, 7 dias', when: 'Quando', order: 'Pedido', customer: 'Cliente', items: 'Itens', bundle: 'Kit',
    total: 'Total', status: 'Status', ago: 'atrás', never: 'nada ainda',
    st: { new: 'novo', packed: 'embalado', shipped: 'enviado', delivered: 'entregue', returned: 'devolvido' } },
};

function pick() {
  const l = (localStorage.getItem('desk:lang') || navigator.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return /hant|tw|hk|mo/.test(l) ? 'zh-hant' : 'zh';
  if (l.startsWith('es')) return 'es';
  if (l.startsWith('pt')) return 'pt';
  return 'en';
}

export const lang = pick();
export const t = T[lang];
