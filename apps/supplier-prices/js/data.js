// What the page reads: shop-simulator's streams, through Studio. Read only.
export const DEFAULTS = {
  source: 'shop-simulator',   // the app whose services write the streams
  prices: 'supplier_prices',  // rows: supplier, sku, unit_cost, lead_days
  catalog: 'catalog',         // rows: sku, name, category, price, active
  flagDays: 7,                // a price changed within this many days gets an arrow
  historyDays: 120,           // how far back prices are read
  refreshMs: 15000,           // how often new rows are looked for
};

const err = (what, e) => forge.log(what, String(e && e.message || e));

async function readAll(stream, since) {
  const out = [];
  for (let i = 0; i < 20; i++) {
    const rows = (await forge.stream.read(DEFAULTS.source, stream, { since, limit: 5000 })) || [];
    out.push(...rows);
    if (rows.length < 5000) break;
    since = rows[rows.length - 1].t;
  }
  return out;
}

// {prices, catalog, sample}. Made-up rows when the streams are not there yet (or ?try=sample).
export async function load() {
  const since = Date.now() / 1000 - DEFAULTS.historyDays * 86400;
  let prices = [], catalog = [];
  if (!/try=sample/.test(location.search)) {
    try {
      const names = ((await forge.stream.list(DEFAULTS.source)) || []).map(x => x.name);
      if (names.includes(DEFAULTS.prices)) prices = await readAll(DEFAULTS.prices, since);
      if (names.includes(DEFAULTS.catalog)) catalog = await readAll(DEFAULTS.catalog, 0);
    } catch (e) { err('streams', e); }
  }
  if (!prices.length) {
    const s = await forge.py('sample', {});
    return { prices: s.prices, catalog: s.catalog, sample: true };
  }
  return { prices, catalog, sample: false };
}

export const view = d => forge.py('view', { prices: d.prices, catalog: d.catalog, days: DEFAULTS.flagDays });
