// What the page reads: the shop's streams, through Studio. Read only.
export const DEFAULTS = {
  days: 56,            // days of recorded orders to study
  minPairOrders: 3,    // a pair needs at least this many orders to be shown
  serviceLevel: 95,    // % of reorders that should arrive before the shelf is empty
  lowBelow: 0.9,       // 7-day level ÷ needed level below this: "too low"
  highAbove: 1.5,      // above this: "too high"
  sampleDays: 56,      // length of the made-up sample, when nothing is recorded
  limit: 5000,         // rows Studio gives a page per read
};
const SIM = 'shop-simulator', STOCK = 'stock-keeper';

export function settings() {
  return Object.assign({}, DEFAULTS, forge.kv.getJSON('settings', {}));
}
export function saveSettings(s) { forge.kv.setJSON('settings', s); }

async function names(app) {
  try { return ((await forge.stream.list(app)) || []).map(x => x.name); } catch (e) { return []; }
}
async function read(app, stream, since, s) {
  try { return (await forge.stream.read(app, stream, { since, limit: s.limit })) || []; }
  catch (e) { forge.log('stream read failed', app, stream, String(e)); return []; }
}

// Rows from the recorded streams, or null when the Simulator has recorded no orders yet.
export async function recorded(s) {
  if (!forge.stream) return null;
  const sim = await names(SIM);
  if (!sim.includes('orders')) return null;
  const since = Date.now() / 1000 - s.days * 86400;
  const orders = await read(SIM, 'orders', since, s);
  if (!orders.length) return null;
  const [returns, supplier_prices, stock] = await Promise.all([
    sim.includes('returns') ? read(SIM, 'returns', since, s) : [],
    sim.includes('supplier_prices') ? read(SIM, 'supplier_prices', 0, s) : [],
    (await names(STOCK)).includes('stock') ? read(STOCK, 'stock', since, s) : [],
  ]);
  return { orders, returns, supplier_prices, stock };
}

export async function runStudies(s) {
  const rows = await recorded(s);
  return forge.py('run', { source: rows ? 'streams' : 'sample', rows: rows || {}, settings: s });
}
export const lastRun = () => forge.py('last', {});
