// Labels in five languages, from the person's choice in Studio (falls back to the browser's language).
const L = {
  en: {
    title: 'Daily Sales Report', sub: "Every evening, the day's sales by email to the test inbox. Sample data only.",
    next: 'Next report', to: 'to {e}', testTitle: 'Test report', testBtn: 'Send a test report now',
    testHelp: 'One report for today so far, marked TEST.', testWait: 'Asked. The service sends it within a few seconds…',
    testDone: 'Test sent {s}', testFail: 'Test failed: {e}', settings: 'Settings', sendAt: 'Send at', email: 'Send to',
    save: 'Save', tzNote: '{tz} time', last: 'Last reports', empty: 'No report sent yet.',
    cDate: 'Day', cKind: 'Kind', cWhen: 'Sent', cTo: 'To', cSales: 'Sales', cOrders: 'Orders', cStatus: 'Result',
    daily: 'Daily', test: 'Test', sent: 'Sent', failed: 'Failed', service: 'The service on shop1',
    saved: 'Saved. The service uses it from now on.', asked: 'Test report asked for.', saveFail: 'Could not save: {e}',
    badEmail: 'Use a test address (for example name@harborandpine.test).',
    gNone: 'No report sent yet', gLast: 'Last report {s}', gFail: 'Last report failed',
  },
  zh: {
    title: '销售日报', sub: '每天晚上把当天的销售情况发到测试邮箱。仅示例数据。',
    next: '下一份报告', to: '发给 {e}', testTitle: '测试报告', testBtn: '立即发送测试报告',
    testHelp: '一份截至现在的今日报告,标为 TEST。', testWait: '已请求,服务会在几秒内发送…',
    testDone: '测试已发送 {s}', testFail: '测试失败:{e}', settings: '设置', sendAt: '发送时间', email: '发给',
    save: '保存', tzNote: '{tz} 时间', last: '最近的报告', empty: '还没有发送过报告。',
    cDate: '日期', cKind: '类型', cWhen: '发送时间', cTo: '收件人', cSales: '销售额', cOrders: '订单', cStatus: '结果',
    daily: '每日', test: '测试', sent: '已发送', failed: '失败', service: 'shop1 上的服务',
    saved: '已保存,服务从现在起使用。', asked: '已请求测试报告。', saveFail: '无法保存:{e}',
    badEmail: '请使用测试地址(例如 name@harborandpine.test)。',
    gNone: '还没有报告', gLast: '最近报告 {s}', gFail: '最近的报告发送失败',
  },
  'zh-hant': {
    title: '銷售日報', sub: '每天晚上把當天的銷售情況寄到測試信箱。僅範例資料。',
    next: '下一份報告', to: '寄給 {e}', testTitle: '測試報告', testBtn: '立即寄送測試報告',
    testHelp: '一份截至現在的今日報告,標為 TEST。', testWait: '已請求,服務會在幾秒內寄出…',
    testDone: '測試已寄出 {s}', testFail: '測試失敗:{e}', settings: '設定', sendAt: '寄送時間', email: '寄給',
    save: '儲存', tzNote: '{tz} 時間', last: '最近的報告', empty: '還沒有寄出過報告。',
    cDate: '日期', cKind: '類型', cWhen: '寄出時間', cTo: '收件人', cSales: '銷售額', cOrders: '訂單', cStatus: '結果',
    daily: '每日', test: '測試', sent: '已寄出', failed: '失敗', service: 'shop1 上的服務',
    saved: '已儲存,服務從現在起使用。', asked: '已請求測試報告。', saveFail: '無法儲存:{e}',
    badEmail: '請使用測試地址(例如 name@harborandpine.test)。',
    gNone: '還沒有報告', gLast: '最近報告 {s}', gFail: '最近的報告寄送失敗',
  },
  es: {
    title: 'Informe de ventas', sub: 'Cada noche, las ventas del día por correo al buzón de prueba. Solo datos de ejemplo.',
    next: 'Próximo informe', to: 'a {e}', testTitle: 'Informe de prueba', testBtn: 'Enviar un informe de prueba ahora',
    testHelp: 'Un informe de hoy hasta ahora, marcado TEST.', testWait: 'Pedido. El servicio lo envía en unos segundos…',
    testDone: 'Prueba enviada {s}', testFail: 'La prueba falló: {e}', settings: 'Ajustes', sendAt: 'Enviar a las', email: 'Enviar a',
    save: 'Guardar', tzNote: 'hora de {tz}', last: 'Últimos informes', empty: 'Aún no se ha enviado ningún informe.',
    cDate: 'Día', cKind: 'Tipo', cWhen: 'Enviado', cTo: 'Para', cSales: 'Ventas', cOrders: 'Pedidos', cStatus: 'Resultado',
    daily: 'Diario', test: 'Prueba', sent: 'Enviado', failed: 'Falló', service: 'El servicio en shop1',
    saved: 'Guardado. El servicio lo usa desde ahora.', asked: 'Informe de prueba pedido.', saveFail: 'No se pudo guardar: {e}',
    badEmail: 'Use una dirección de prueba (por ejemplo nombre@harborandpine.test).',
    gNone: 'Aún sin informes', gLast: 'Último informe {s}', gFail: 'El último informe falló',
  },
  pt: {
    title: 'Relatório de vendas', sub: 'Toda noite, as vendas do dia por e-mail para a caixa de teste. Só dados de exemplo.',
    next: 'Próximo relatório', to: 'para {e}', testTitle: 'Relatório de teste', testBtn: 'Enviar um relatório de teste agora',
    testHelp: 'Um relatório de hoje até agora, marcado TEST.', testWait: 'Pedido. O serviço envia em alguns segundos…',
    testDone: 'Teste enviado {s}', testFail: 'O teste falhou: {e}', settings: 'Ajustes', sendAt: 'Enviar às', email: 'Enviar para',
    save: 'Salvar', tzNote: 'hora de {tz}', last: 'Últimos relatórios', empty: 'Nenhum relatório enviado ainda.',
    cDate: 'Dia', cKind: 'Tipo', cWhen: 'Enviado', cTo: 'Para', cSales: 'Vendas', cOrders: 'Pedidos', cStatus: 'Resultado',
    daily: 'Diário', test: 'Teste', sent: 'Enviado', failed: 'Falhou', service: 'O serviço no shop1',
    saved: 'Salvo. O serviço usa a partir de agora.', asked: 'Relatório de teste pedido.', saveFail: 'Não foi possível salvar: {e}',
    badEmail: 'Use um endereço de teste (por exemplo nome@harborandpine.test).',
    gNone: 'Nenhum relatório ainda', gLast: 'Último relatório {s}', gFail: 'O último relatório falhou',
  },
};

function pick() {
  let l = '';
  try { l = localStorage.getItem('desk:lang') || localStorage.getItem('palmtop:lang') || ''; } catch (e) { /* none */ }
  l = (l || navigator.language || 'en').toLowerCase();
  if (l.startsWith('zh')) return /hant|tw|hk|mo/.test(l) ? 'zh-hant' : 'zh';
  return L[l.slice(0, 2)] ? l.slice(0, 2) : 'en';
}
export const lang = pick();
export function t(key, vars = {}) {
  const s = (L[lang] && L[lang][key]) || L.en[key] || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
export function applyLabels() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  document.title = t('title');
}
