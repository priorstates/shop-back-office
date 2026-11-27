// Reads the shop-simulator streams and asks main.py for the month pack.
const SRC = 'shop-simulator';
const PAGE = 5000;
// Studio reads since: 0 as "recent rows only" (about two days), so the whole
// history starts from 1 second after 1970 instead.
const FROM_START = 1;

async function readAll(name) {
  const out = [], seen = new Set();
  let since = FROM_START;
  for (let i = 0; i < 200; i++) {
    let rows;
    try { rows = await forge.stream.read(SRC, name, { since, limit: PAGE }); }
    catch (e) { if (i === 0) return []; throw e; }
    if (!Array.isArray(rows) || !rows.length) break;
    let added = 0;
    for (const r of rows) {
      const k = JSON.stringify(r);
      if (!seen.has(k)) { seen.add(k); out.push(r); added++; }
    }
    if (rows.length < PAGE || !added) break;
    since = rows[rows.length - 1].t;
  }
  return out;
}

let raw = null;   // the stream rows of the last read (null: example figures)

export async function load(settings) {
  const [orders, returns, prices, deliveries, catalog] = await Promise.all(
    ['orders', 'returns', 'supplier_prices', 'deliveries', 'catalog'].map(readAll));
  const base = { tz: settings.tz, shipInNet: settings.shipInNet };
  if (!orders.length) {
    raw = null;
    return { ...(await forge.py('sample', { ...base, months: settings.sampleMonths })), counts: null };
  }
  raw = { orders, returns, prices, deliveries, catalog };
  const pack = await forge.py('pack', { ...raw, ...base, money: true });
  const first = Math.min(...orders.map(o => +o.t || Infinity));
  return { ...pack, counts: { o: orders.length, r: returns.length, from: isFinite(first) ? first : null } };
}

// Per-order lines for one month ('YYYY-MM') or all (true).
export async function lines(settings, month) {
  const base = { tz: settings.tz, shipInNet: settings.shipInNet, lines: month || true };
  const res = raw ? await forge.py('pack', { ...raw, ...base })
                  : await forge.py('sample', { ...base, months: settings.sampleMonths });
  return res.lines || [];
}
