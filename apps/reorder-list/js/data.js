// Reads the streams, asks main.py for the order lines, keeps quantities and POs in kv.
export const DEFAULTS = {
  stockApp: 'stock-keeper', simApp: 'shop-simulator',
  coverDays: 14,      // a suggested quantity tops stock up to this many days of sales
  onOrderDays: 7,     // an item on a PO exported this recently counts as already ordered
  group: true,        // group the To order list by supplier
};
export const settings = Object.assign({}, DEFAULTS, forge.kv.getJSON('settings', {}));
export function saveSettings() {
  forge.kv.setJSON('settings', { coverDays: settings.coverDays, group: settings.group, onOrderDays: settings.onOrderDays });
}

export const state = { lines: [], sample: false, at: 0, error: '' };
let edits = forge.kv.getJSON('qty', {});

async function read(app, name, days) {
  try {
    const since = Math.floor(Date.now() / 1000) - days * 86400;
    return (await forge.stream.read(app, name, { since, limit: 20000 })) || [];
  } catch (e) { forge.log('stream ' + app + '/' + name, String(e.message || e)); return []; }
}

export async function load() {
  state.error = '';
  try {
    let src = {
      stock: await read(DEFAULTS.stockApp, 'stock', 3),
      reorder_alerts: await read(DEFAULTS.stockApp, 'reorder_alerts', 3),
      supplier_prices: await read(DEFAULTS.simApp, 'supplier_prices', 60),
      catalog: await read(DEFAULTS.simApp, 'catalog', 60),
    };
    state.sample = !src.stock.length && !src.reorder_alerts.length;
    if (state.sample) src = await forge.py('sample', {});
    const r = await forge.py('plan', Object.assign(src, { cover_days: settings.coverDays }));
    state.lines = r.lines || [];
    state.at = Date.now();
  } catch (e) { state.error = String(e.message || e); }
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const pos = () => forge.kv.getJSON('pos', []);

export function onOrder(sku) {
  const cut = Date.now() - settings.onOrderDays * 86400000;
  return pos().find(p => new Date(p.date + 'T00:00:00').getTime() >= cut && p.lines.some(l => l.sku === sku)) || null;
}

export const qtyOf = l => (l.sku in edits ? edits[l.sku] : l.suggested);
export function setQty(sku, n) {
  edits[sku] = Math.max(0, Math.floor(Number(n) || 0));
  forge.kv.setJSON('qty', edits);
}

const cents = n => Math.round(n * 100) / 100;
export const lineCost = l => (l.unit_cost == null ? null : cents(qtyOf(l) * l.unit_cost));

// Lines still to order: below level, not on a recent PO.
export const open = () => state.lines.filter(l => !onOrder(l.sku));

// One draft PO per supplier from the open lines with a quantity and a price.
export function drafts() {
  const by = {};
  for (const l of open()) {
    if (!l.supplier || l.unit_cost == null || qtyOf(l) <= 0) continue;
    (by[l.supplier] = by[l.supplier] || []).push({
      sku: l.sku, name: l.name, qty: qtyOf(l), unit_cost: l.unit_cost, cost: lineCost(l),
    });
  }
  return Object.keys(by).sort().map(s => ({
    supplier: s, lines: by[s], total: cents(by[s].reduce((a, x) => a + x.cost, 0)),
  }));
}

export function nextId(k = 0) {
  const seq = Number(forge.kv.get('po_seq') || 0) + 1 + k;
  return `PO-${today().replace(/-/g, '')}-${String(seq).padStart(3, '0')}`;
}

export function csv(po) {
  const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = [['PO number', 'Date', 'Supplier', 'SKU', 'Item', 'Qty', 'Unit cost (USD)', 'Line total (USD)']];
  for (const l of po.lines) rows.push([po.id, po.date, po.supplier, l.sku, l.name, l.qty, l.unit_cost.toFixed(2), l.cost.toFixed(2)]);
  rows.push([po.id, po.date, po.supplier, '', 'Total', '', '', po.total.toFixed(2)]);
  return rows.map(r => r.map(q).join(',')).join('\n') + '\n';
}

// Fix the number, save the CSV, keep it in history.
export function exportPo(draft) {
  const seq = Number(forge.kv.get('po_seq') || 0) + 1;
  forge.kv.set('po_seq', String(seq));
  const po = { id: `PO-${today().replace(/-/g, '')}-${String(seq).padStart(3, '0')}`, supplier: draft.supplier,
    date: today(), lines: draft.lines, total: draft.total };
  forge.kv.setJSON('pos', [po, ...pos()]);
  for (const l of po.lines) delete edits[l.sku];
  forge.kv.setJSON('qty', edits);
  forge.files.save(`${po.id}-${draft.supplier.replace(/[^\w]+/g, '-')}.csv`, csv(po), 'text/csv');
  if (window.kit && kit.flow) kit.flow({ from: DEFAULTS.stockApp, n: po.lines.length, what: 'items' });
  return po;
}
