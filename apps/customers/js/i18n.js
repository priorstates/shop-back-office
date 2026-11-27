// Every label in five languages: English, 简体中文, 繁體中文, Español, Português.
const T = {
  title: ['Customers', '顾客', '顧客', 'Clientes', 'Clientes'],
  sampleTag: ['Sample data', '示例数据', '示例資料', 'Datos de ejemplo', 'Dados de exemplo'],
  tabList: ['Customers', '顾客', '顧客', 'Clientes', 'Clientes'],
  tabSummary: ['This month', '本月', '本月', 'Este mes', 'Este mês'],
  search: ['Search name, email or order', '搜索姓名、邮箱或订单', '搜尋姓名、電郵或訂單', 'Buscar nombre, correo o pedido', 'Procurar nome, email ou encomenda'],
  name: ['Name', '姓名', '姓名', 'Nombre', 'Nome'],
  email: ['Email', '邮箱', '電郵', 'Correo', 'Email'],
  orders: ['Orders', '订单', '訂單', 'Pedidos', 'Encomendas'],
  net: ['Spent, net of returns', '消费(扣除退货)', '消費(扣除退貨)', 'Gastado, sin devoluciones', 'Gasto, sem devoluções'],
  last: ['Last order', '最近订单', '最近訂單', 'Último pedido', 'Última encomenda'],
  type: ['Type', '类型', '類型', 'Tipo', 'Tipo'],
  new: ['New', '新顾客', '新顧客', 'Nuevo', 'Novo'],
  repeat: ['Repeat', '回头客', '回頭客', 'Recurrente', 'Recorrente'],
  all: ['All', '全部', '全部', 'Todos', 'Todos'],
  count: ['{n} customers', '{n} 位顾客', '{n} 位顧客', '{n} clientes', '{n} clientes'],
  shown: ['{n} of {m} shown', '显示 {n} / {m}', '顯示 {n} / {m}', '{n} de {m}', '{n} de {m}'],
  more: ['Show more', '显示更多', '顯示更多', 'Mostrar más', 'Mostrar mais'],
  none: ['No customers match.', '没有匹配的顾客。', '沒有符合的顧客。', 'Ningún cliente coincide.', 'Nenhum cliente corresponde.'],
  noData: ['No orders yet. Customers appear here once the Shop Simulator sends orders.', '还没有订单。商店模拟器发出订单后,顾客会显示在这里。', '還沒有訂單。商店模擬器送出訂單後,顧客會顯示在這裡。', 'Aún no hay pedidos. Los clientes aparecen cuando el Simulador de tienda envíe pedidos.', 'Ainda não há encomendas. Os clientes aparecem quando o Simulador da loja enviar encomendas.'],
  sampleNote: ['The Shop Simulator isn\'t sending orders yet, so this is a made-up preview. It switches to the simulator\'s orders by itself.', '商店模拟器还没有发出订单,这里是虚构的预览。有订单后会自动切换。', '商店模擬器還沒有送出訂單,這裡是虛構的預覽。有訂單後會自動切換。', 'El Simulador de tienda aún no envía pedidos: esto es una vista previa inventada. Cambiará sola a sus pedidos.', 'O Simulador da loja ainda não envia encomendas: isto é uma pré-visualização inventada. Muda sozinha para as encomendas dele.'],
  liveNote: ['Sample people from the Shop Simulator. No real customers.', '来自商店模拟器的示例顾客,并非真实顾客。', '來自商店模擬器的示例顧客,並非真實顧客。', 'Personas de ejemplo del Simulador de tienda. Ningún cliente real.', 'Pessoas de exemplo do Simulador da loja. Nenhum cliente real.'],
  loading: ['Loading…', '加载中…', '載入中…', 'Cargando…', 'A carregar…'],
  failed: ['Couldn\'t read the orders: {e}', '无法读取订单:{e}', '無法讀取訂單:{e}', 'No se pudieron leer los pedidos: {e}', 'Não foi possível ler as encomendas: {e}'],
  back: ['← All customers', '← 全部顾客', '← 全部顧客', '← Todos los clientes', '← Todos os clientes'],
  gross: ['Paid', '已付', '已付', 'Pagado', 'Pago'],
  refunds: ['Refunded', '已退款', '已退款', 'Reembolsado', 'Reembolsado'],
  first: ['First order', '首次订单', '首次訂單', 'Primer pedido', 'Primeira encomenda'],
  codes: ['10% codes', '9折优惠码', '9折優惠碼', 'Códigos del 10%', 'Códigos de 10%'],
  codesLine: ['{s} sent · {u} used', '已发送 {s} · 已使用 {u}', '已寄出 {s} · 已使用 {u}', '{s} enviados · {u} usados', '{s} enviados · {u} usados'],
  hisOrders: ['Orders', '订单', '訂單', 'Pedidos', 'Encomendas'],
  date: ['Date', '日期', '日期', 'Fecha', 'Data'],
  order: ['Order', '订单', '訂單', 'Pedido', 'Encomenda'],
  items: ['Items', '件数', '件數', 'Artículos', 'Artigos'],
  code: ['Code used', '使用的优惠码', '使用的優惠碼', 'Código usado', 'Código usado'],
  total: ['Total', '合计', '合計', 'Total', 'Total'],
  refund: ['Refund', '退款', '退款', 'Reembolso', 'Reembolso'],
  lines: ['Lines of {o}', '{o} 的明细', '{o} 的明細', 'Líneas de {o}', 'Linhas de {o}'],
  product: ['Product', '商品', '商品', 'Producto', 'Produto'],
  qty: ['Qty', '数量', '數量', 'Cant.', 'Qtd.'],
  price: ['Price', '单价', '單價', 'Precio', 'Preço'],
  amount: ['Amount', '金额', '金額', 'Importe', 'Valor'],
  subtotal: ['Subtotal', '小计', '小計', 'Subtotal', 'Subtotal'],
  discount: ['Discount', '折扣', '折扣', 'Descuento', 'Desconto'],
  shipping: ['Shipping', '运费', '運費', 'Envío', 'Envio'],
  sent: ['Codes sent', '已发送的优惠码', '已寄出的優惠碼', 'Códigos enviados', 'Códigos enviados'],
  noSent: ['No 10% code sent yet.', '还没有发送 9 折优惠码。', '還沒有寄出 9 折優惠碼。', 'Aún no se ha enviado ningún código.', 'Ainda não foi enviado nenhum código.'],
  subject: ['Message', '消息', '訊息', 'Mensaje', 'Mensagem'],
  failedSend: ['not sent', '未发送', '未寄出', 'no enviado', 'não enviado'],
  newMonth: ['New customers', '新顾客', '新顧客', 'Clientes nuevos', 'Clientes novos'],
  repeatMonth: ['Repeat customers', '回头客', '回頭客', 'Clientes recurrentes', 'Clientes recorrentes'],
  share: ['Repeat share', '回头客占比', '回頭客佔比', 'Proporción recurrente', 'Proporção recorrente'],
  activeLine: ['{n} customers ordered in {m}', '{m} 有 {n} 位顾客下单', '{m} 有 {n} 位顧客下單', '{n} clientes compraron en {m}', '{n} clientes compraram em {m}'],
  months: ['Last six months', '最近六个月', '最近六個月', 'Últimos seis meses', 'Últimos seis meses'],
  month: ['Month', '月份', '月份', 'Mes', 'Mês'],
  overall: ['All customers: {n}, of whom {p} came back', '全部顾客 {n} 位,其中 {p} 回头', '全部顧客 {n} 位,其中 {p} 回頭', 'Todos los clientes: {n}, de los que {p} volvieron', 'Todos os clientes: {n}, dos quais {p} voltaram'],
  howNew: ['New = their first order was this month. Repeat = they had ordered before.', '新顾客 = 首次订单在本月。回头客 = 之前下过单。', '新顧客 = 首次訂單在本月。回頭客 = 之前下過單。', 'Nuevo = su primer pedido fue este mes. Recurrente = ya había comprado antes.', 'Novo = primeira encomenda neste mês. Recorrente = já tinha comprado antes.'],
  glance: ['{n} customers, {p}% repeat', '{n} 位顾客,{p}% 回头', '{n} 位顧客,{p}% 回頭', '{n} clientes, {p}% recurrentes', '{n} clientes, {p}% recorrentes'],
};

const tag = (navigator.language || 'en').toLowerCase();
const col = tag.startsWith('zh') ? (/tw|hk|mo|hant/.test(tag) ? 2 : 1)
  : tag.startsWith('es') ? 3 : tag.startsWith('pt') ? 4 : 0;
export const locale = ['en-US', 'zh-CN', 'zh-TW', 'es', 'pt'][col];

export function t(key, vars = {}) {
  let s = (T[key] || [key])[col] || (T[key] || [key])[0];
  for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
  return s;
}

export function applyLabels() {
  document.documentElement.lang = ['en', 'zh-Hans', 'zh-Hant', 'es', 'pt'][col];
  document.title = t('title');
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-tp]')) el.placeholder = t(el.dataset.tp);
}
