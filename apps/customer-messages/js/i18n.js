const T = {
  en: {
    title: 'Customer Messages', sub: 'Mail to customers when an order ships, and a thank-you with a discount code after delivery. Test inbox only.',
    service: 'Mailer on shop1', log: 'Message log', all: 'All messages', shipped: 'Order shipped', thank_you: 'Thank-you with discount',
    failed: 'Not sent', refresh: 'Refresh', when: 'When', order: 'Order', to: 'To', message: 'Message', code: 'Code', result: 'Result',
    sent: 'Sent', notSent: 'Not sent', empty: 'No messages yet. They appear here once the mailer runs and orders ship.',
    noStream: 'No messages yet: the mailer has not written any.', templates: 'Templates',
    tplHelp: 'How each message looks, filled with a sample order. Fields: {name}, {order_id}, {items}, {code}.',
    statSent: 'sent', statFail: 'not sent', statCodes: 'codes given', settings: 'Thank-you {d} days after delivery · {p}% off · sending {on}',
    on: 'on', off: 'off', tplMissing: 'Template not found', sampleItems: '2 x Stoneware Mug, 1 x Linen Napkins', subject: 'Subject',
  },
  'zh-Hans': {
    title: '客户邮件', sub: '订单发货时通知客户，送达后发送带折扣码的感谢信。仅发往测试邮箱。',
    service: 'shop1 上的发信服务', log: '邮件记录', all: '全部邮件', shipped: '订单已发货', thank_you: '感谢信与折扣',
    failed: '未发送', refresh: '刷新', when: '时间', order: '订单', to: '收件人', message: '邮件', code: '折扣码', result: '结果',
    sent: '已发送', notSent: '未发送', empty: '还没有邮件。发信服务运行并有订单发货后，会显示在这里。',
    noStream: '还没有邮件：发信服务尚未写入记录。', templates: '模板',
    tplHelp: '每封邮件的样子，用示例订单填充。字段：{name}、{order_id}、{items}、{code}。',
    statSent: '已发送', statFail: '未发送', statCodes: '已发折扣码', settings: '送达 {d} 天后发感谢信 · 优惠 {p}% · 发送{on}',
    on: '开启', off: '关闭', tplMissing: '找不到模板', sampleItems: '2 x 陶瓷杯，1 x 亚麻餐巾', subject: '主题',
  },
  'zh-Hant': {
    title: '客戶郵件', sub: '訂單出貨時通知客戶，送達後寄出附折扣碼的感謝信。僅寄往測試信箱。',
    service: 'shop1 上的寄信服務', log: '郵件紀錄', all: '全部郵件', shipped: '訂單已出貨', thank_you: '感謝信與折扣',
    failed: '未寄出', refresh: '重新整理', when: '時間', order: '訂單', to: '收件人', message: '郵件', code: '折扣碼', result: '結果',
    sent: '已寄出', notSent: '未寄出', empty: '還沒有郵件。寄信服務執行且有訂單出貨後，會顯示在這裡。',
    noStream: '還沒有郵件：寄信服務尚未寫入紀錄。', templates: '範本',
    tplHelp: '每封郵件的樣子，以範例訂單填入。欄位：{name}、{order_id}、{items}、{code}。',
    statSent: '已寄出', statFail: '未寄出', statCodes: '已發折扣碼', settings: '送達 {d} 天後寄感謝信 · 優惠 {p}% · 寄送{on}',
    on: '開啟', off: '關閉', tplMissing: '找不到範本', sampleItems: '2 x 陶瓷杯，1 x 亞麻餐巾', subject: '主旨',
  },
  es: {
    title: 'Mensajes a clientes', sub: 'Correo al cliente cuando se envía un pedido y un agradecimiento con código de descuento tras la entrega. Solo buzón de prueba.',
    service: 'Envío de correo en shop1', log: 'Registro de mensajes', all: 'Todos', shipped: 'Pedido enviado', thank_you: 'Agradecimiento con descuento',
    failed: 'No enviado', refresh: 'Actualizar', when: 'Cuándo', order: 'Pedido', to: 'Para', message: 'Mensaje', code: 'Código', result: 'Resultado',
    sent: 'Enviado', notSent: 'No enviado', empty: 'Aún no hay mensajes. Aparecerán cuando el servicio funcione y se envíen pedidos.',
    noStream: 'Aún no hay mensajes: el servicio no ha escrito ninguno.', templates: 'Plantillas',
    tplHelp: 'Cómo se ve cada mensaje, con un pedido de ejemplo. Campos: {name}, {order_id}, {items}, {code}.',
    statSent: 'enviados', statFail: 'no enviados', statCodes: 'códigos dados', settings: 'Agradecimiento {d} días tras la entrega · {p}% · envío {on}',
    on: 'activado', off: 'desactivado', tplMissing: 'Plantilla no encontrada', sampleItems: '2 x Taza de gres, 1 x Servilletas de lino', subject: 'Asunto',
  },
  pt: {
    title: 'Mensagens a clientes', sub: 'E-mail ao cliente quando o pedido é enviado e um agradecimento com código de desconto após a entrega. Só caixa de teste.',
    service: 'Envio de e-mail no shop1', log: 'Registro de mensagens', all: 'Todas', shipped: 'Pedido enviado', thank_you: 'Agradecimento com desconto',
    failed: 'Não enviado', refresh: 'Atualizar', when: 'Quando', order: 'Pedido', to: 'Para', message: 'Mensagem', code: 'Código', result: 'Resultado',
    sent: 'Enviado', notSent: 'Não enviado', empty: 'Ainda sem mensagens. Elas aparecem quando o serviço roda e pedidos são enviados.',
    noStream: 'Ainda sem mensagens: o serviço não registrou nenhuma.', templates: 'Modelos',
    tplHelp: 'Como cada mensagem fica, com um pedido de exemplo. Campos: {name}, {order_id}, {items}, {code}.',
    statSent: 'enviadas', statFail: 'não enviadas', statCodes: 'códigos dados', settings: 'Agradecimento {d} dias após a entrega · {p}% · envio {on}',
    on: 'ligado', off: 'desligado', tplMissing: 'Modelo não encontrado', sampleItems: '2 x Caneca de grés, 1 x Guardanapos de linho', subject: 'Assunto',
  },
};

function pick() {
  const l = (localStorage.getItem('desk:lang') || navigator.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return /tw|hk|mo|hant/.test(l) ? 'zh-Hant' : 'zh-Hans';
  if (l.startsWith('es')) return 'es';
  if (l.startsWith('pt')) return 'pt';
  return 'en';
}
export const lang = pick();
export function t(k, vars) {
  let s = (T[lang] && T[lang][k]) || T.en[k] || k;
  for (const [a, b] of Object.entries(vars || {})) s = s.replace('{' + a + '}', b);
  return s;
}
export function applyWords(root = document) {
  root.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  document.documentElement.lang = lang;
}
