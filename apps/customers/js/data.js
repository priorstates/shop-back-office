// Reads the shop's streams and rolls them up per customer (main.py, with the shop_model component).
export const DEFAULTS = {
  shopApp: 'shop-simulator',    // writes the streams orders and returns
  msgApp: 'customer-messages',  // writes the stream messages (the "thank you, 10% off" emails)
  days: 365,                    // how far back orders are read
  readLimit: 50000,             // most rows read per stream
  refreshSec: 60,               // how often new orders are picked up
  pageRows: 200,                // customers shown before "Show more"
};

export const data = { orders: [], returns: [], messages: [], customers: [], refunds: {}, names: {},
  sample: false, byCustomer: new Map(), at: 0 };

const sec = r => { const t = Number(r && r.t) || 0; return t > 1e12 ? t / 1000 : t; };
export const tsOf = sec;
export const keyOf = o => String(o.customer_id || (o.email || '').toLowerCase() || '?');

async function read(app, name, since) {
  try { return (await forge.stream.read(app, name, { since, limit: DEFAULTS.readLimit })) || []; }
  catch (e) { forge.log('stream', app, name, String(e)); return []; }
}

export async function load() {
  const now = Date.now() / 1000;
  const since = now - DEFAULTS.days * 86400;
  const wantSample = /[?&]try=sample/.test(location.search);
  let orders = wantSample ? [] : await read(DEFAULTS.shopApp, 'orders', since);
  let returns = [], messages = [];
  if (orders.length) {
    [returns, messages] = await Promise.all([read(DEFAULTS.shopApp, 'returns', since),
      read(DEFAULTS.msgApp, 'messages', since)]);
    data.sample = false;
  } else if (!/[?&]try=empty/.test(location.search)) {
    const s = await forge.py('sample', {});
    ({ orders, returns, messages } = s);
    data.sample = true;
  }
  const r = orders.length ? await forge.py('rollup', { orders, returns, messages })
    : { customers: [], refunds: {}, names: {} };
  Object.assign(data, { orders, returns, messages, customers: r.customers, refunds: r.refunds,
    names: r.names, at: now });
  const by = new Map();
  for (const o of orders) {
    const k = keyOf(o);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(o);
  }
  data.byCustomer = by;
  return data;
}

// Messages that carry a 10% code, for one customer.
export function codeMessages(c) {
  const ids = new Set((data.byCustomer.get(c.id) || []).map(o => o.order_id));
  const mail = (c.email || '').toLowerCase();
  return data.messages.filter(m => {
    const s = ((m.template || '') + ' ' + (m.subject || '')).toLowerCase();
    if (!(s.includes('thank') || s.includes('10%'))) return false;
    return ids.has(m.order_id) || (mail && (m.to || '').toLowerCase() === mail);
  }).sort((a, b) => sec(b) - sec(a));
}

// New vs repeat in the calendar month (this computer's time) that holds `when` (a Date).
export function monthStats(when) {
  const lo = new Date(when.getFullYear(), when.getMonth(), 1).getTime() / 1000;
  const hi = new Date(when.getFullYear(), when.getMonth() + 1, 1).getTime() / 1000;
  const first = new Map(data.customers.map(c => [c.id, c.first]));
  const active = new Set();
  for (const o of data.orders) { const t = sec(o); if (t >= lo && t < hi) active.add(keyOf(o)); }
  let fresh = 0;
  for (const k of active) { const f = first.get(k); if (f >= lo && f < hi) fresh++; }
  const n = active.size;
  return { from: lo, newN: fresh, repeat: n - fresh, active: n, share: n ? (n - fresh) / n : 0 };
}
