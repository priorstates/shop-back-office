# Stock Keeper (service `keeper`, shop1 ~/stock-keeper)

Sample data only. Reads the Shop Simulator's streams on the same machine (`~/shop-simulator/streams/`) and keeps a
stock ledger in `data/keeper.db` (sqlite). Sends nothing anywhere.

    python3 keeper.py            run (Studio's runner does this)
    python3 keeper.py --once     one pass, print the stock
    python3 test_keeper.py       tests on made-up sample data

## What it reads (shop-simulator streams)
| Stream | Used fields | Effect |
|---|---|---|
| catalog | sku, name, category, active, opening_stock? | opening stock (else the `opening_stock` setting) |
| supplier_prices | supplier, sku, unit_cost, lead_days | lead time of the cheapest supplier |
| orders | order_id, items [{sku, qty}] | stock out, reason `order`, ref order_id |
| returns | order_id, items [{sku, qty}] | stock back, reason `return`, ref `order_id@t` |
| deliveries | po_id, items [{sku, qty}] | stock in, reason `delivery`, ref po_id; closes the item's alert |

Before the Simulator writes a catalog, the opening stock comes from shop_model's 30-item catalog.

## Streams it writes
| Stream | Fields | When |
|---|---|---|
| stock | sku, name, category, active, on_hand, on_order, reorder_level, sold_7d, lead_days, supplier, below | every 60 s, one row per item |
| reorder_alerts | sku, name, on_hand, reorder_level, suggested_qty, sold_7d, lead_days, supplier | when an item drops below its level |
| ledger | sku, change, reason (opening, order, return, delivery), ref | each movement (kept 30 days) |

## The rule (owner, 2026-11-27)
- sold_7d = units ordered in the last 7 days (rolling; returns don't count against it); daily = sold_7d / 7.
- lead = the cheapest supplier's lead_days, else the `lead_days` setting.
- reorder_level = max(min_level, daily × (lead + reorder_days)): sales over the lead time plus 7 days.
- on_order = the quantity of the item's open alert (asked for, not delivered yet).
- below = on_hand + on_order < reorder_level → one alert, open until a delivery of that item, or lead + 3 days
  pass (then raised again).
- suggested_qty = daily × (lead + reorder_days + cover_days) − (on_hand + on_order), at least min_level: once it
  arrives the shelf holds the 7-day reserve plus 14 days of sales.
- The stock stream also carries on_order, lead_days and supplier. The Simulator never sells what is not on the shelf,
  so on_hand stays at zero or more; its catalog gives each item's opening stock (about five weeks of sales).

## Settings (config.json, from Studio's form; no restart)
reorder_days 7, cover_days 14, min_level 3, lead_days 5, opening_stock 40.

## Heartbeat
status/keeper.json every second: {t, ok, last, lag, error, note}.
