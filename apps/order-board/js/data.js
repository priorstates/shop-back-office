// Reads the Shop Simulator's streams and folds them into one record per order.
export const DEFAULTS = {
  app: 'shop-simulator',   // the app whose services write the streams
  days: 7,                 // how far back the board reads
  packAlertHours: 2,       // a New order older than this needs attention
  every: 3000,             // ms between checks for new rows
  limit: 5000,
};

const S = { orders: new Map(), events: new Map(), returns: new Map(), names: new Map(), sample: false, error: '' };
export const state = S;

const now = () => Date.now() / 1000;

function addOrders(rows) {
  for (const r of rows || []) if (r && r.order_id != null) S.orders.set(String(r.order_id), r);
}
function addEvents(rows) {
  for (const r of rows || []) {
    if (!r || r.order_id == null || !r.status) continue;
    const id = String(r.order_id), list = S.events.get(id) || [];
    if (!list.some(e => e.t === r.t && e.status === r.status)) list.push({ t: r.t, status: String(r.status) });
    list.sort((a, b) => a.t - b.t);
    S.events.set(id, list);
  }
}
function addReturns(rows) { for (const r of rows || []) if (r && r.order_id != null) S.returns.set(String(r.order_id), r); }
function addCatalog(rows) { for (const r of rows || []) if (r && r.sku) S.names.set(r.sku, r.name || r.sku); }

export function itemName(sku) { return S.names.get(sku) || sku; }

// One order as the board sees it.
export function view(id) {
  const o = S.orders.get(id);
  if (!o) return null;
  const ev = S.events.get(id) || [];
  const ret = S.returns.get(id) || null;
  let status = ev.length ? ev[ev.length - 1].status : 'new';
  if (ret) status = 'returned';
  const col = status === 'delivered' ? 'shipped' : (['new', 'packed', 'shipped', 'returned'].includes(status) ? status : 'new');
  const items = Array.isArray(o.items) ? o.items : [];
  const count = items.reduce((n, i) => n + (+i.qty || 0), 0);
  const name = String(o.customer_name || '').trim();
  const sinceNew = col === 'new' ? (ev.filter(e => e.status === 'new').pop()?.t || o.t) : null;
  return { id, o, ev, ret, status, col, items, count, first: name.split(/\s+/)[0] || '—', name, placed: o.t, sinceNew };
}

export function all() { return [...S.orders.keys()].map(view).filter(Boolean).sort((a, b) => b.placed - a.placed); }

export async function load(onChange) {
  const A = DEFAULTS.app, since = now() - DEFAULTS.days * 86400 - 3600, lim = { since, limit: DEFAULTS.limit };
  try {
    const [o, e, r, c] = await Promise.all([
      forge.stream.read(A, 'orders', lim), forge.stream.read(A, 'order_events', lim),
      forge.stream.read(A, 'returns', lim), forge.stream.read(A, 'catalog', { since: 0, limit: 500 }).catch(() => []),
    ]);
    addCatalog(c); addOrders(o); addEvents(e); addReturns(r);
  } catch (err) {
    S.error = String(err && err.message || err);
    forge.log('stream read', S.error);
  }
  if (!S.orders.size) { sample(); S.sample = true; }
  try {
    forge.stream.subscribe(A, 'orders', rows => { if (rows && rows.length) { real(); addOrders(rows); onChange(); } }, { every: DEFAULTS.every });
    forge.stream.subscribe(A, 'order_events', rows => { if (rows && rows.length && !S.sample) { addEvents(rows); onChange(); } }, { every: DEFAULTS.every });
    forge.stream.subscribe(A, 'returns', rows => { if (rows && rows.length && !S.sample) { addReturns(rows); onChange(); } }, { every: DEFAULTS.every * 3 });
  } catch (err) { forge.log('subscribe', String(err)); }
}

// The first real order replaces the examples.
function real() {
  if (!S.sample) return;
  S.sample = false; S.orders.clear(); S.events.clear(); S.returns.clear();
}

// Example orders, shown only while the Simulator has written none.
function sample() {
  const cat = [
    ['MUG-STN-12', 'Stoneware Mug, Sand', 18], ['MUG-ESP-02', 'Espresso Cups, Pair', 24], ['CND-CDR-08', 'Cedar & Pine Candle', 32],
    ['CND-SEA-08', 'Sea Salt Candle', 32], ['LIN-NAP-04', 'Linen Napkins, Set of 4', 38], ['LIN-TWL-01', 'Linen Tea Towel', 16],
    ['PLT-POT-SM', 'Terracotta Pot, Small', 14], ['PLT-PTH-01', 'Pothos in Ceramic Pot', 29], ['LIN-THR-01', 'Linen Throw', 120],
    ['MUG-TRV-01', 'Travel Mug, Moss', 28],
  ];
  for (const [sku, name] of cat) S.names.set(sku, name);
  const people = ['Avery Cole', 'Jordan Pike', 'Maya Ortiz', 'Sam Lee', 'Priya Nair', 'Leo Brandt', 'Nora Quinn', 'Eli Park',
    'Rosa Lima', 'Tom Hale', 'Iris Wong', 'Ben Fox', 'Clara Diaz', 'Omar Haddad', 'June Kim', 'Will Reyes'];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const t0 = now();
  const ages = [0.2, 0.6, 1.1, 2.6, 3.4, 4.5, 6, 9, 20, 27, 30, 45, 52, 70, 76, 95, 110, 130, 150, 160];
  ages.forEach((h, i) => {
    const id = `HP-${10420 + ages.length - i}`, t = t0 - h * 3600;
    const n = 1 + Math.floor(rnd() * 3), items = [];
    for (let k = 0; k < n; k++) {
      const [sku, , p] = cat[Math.floor(rnd() * cat.length)];
      if (!items.some(x => x.sku === sku)) items.push({ sku, qty: 1 + Math.floor(rnd() * 2), unit_price: p });
    }
    const subtotal = items.reduce((s, x) => s + x.qty * x.unit_price, 0);
    const bundle = i % 7 === 3 ? 'Table Set' : '';
    const discount = i % 5 === 2 ? Math.round(subtotal * 10) / 100 : 0;
    const shipping = subtotal >= 75 ? 0 : 6.95;
    const name = people[i % people.length];
    S.orders.set(id, { t, order_id: id, customer_id: `C-${100 + (i % people.length)}`, customer_name: name,
      email: name.split(' ')[0].toLowerCase() + '@example.test', items, bundle, subtotal,
      discount_code: discount ? 'WELCOME10' : '', discount, shipping, total: Math.round((subtotal - discount + shipping) * 100) / 100 });
    const ev = [{ t, status: 'new' }];
    if (h > 1) ev.push({ t: t + 1.5 * 3600, status: 'packed' });
    if (h > 5) ev.push({ t: t + 4 * 3600, status: 'shipped' });
    if (h > 48) ev.push({ t: t + 46 * 3600, status: 'delivered' });
    if (i === 4) ev.splice(1);              // one order still waiting past the alert time
    if (h === 95 || h === 150) { ev.push({ t: t + 90 * 3600, status: 'returned' });
      S.returns.set(id, { t: t + 90 * 3600, order_id: id, items: [{ sku: items[0].sku, qty: 1 }], refund: items[0].unit_price, reason: 'Arrived chipped' }); }
    S.events.set(id, ev);
  });
}
