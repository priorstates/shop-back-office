# Shop Simulator (service `simulator`, shop1 ~/shop-simulator)

Sample data only. Plays Harbor & Pine, a small online home-goods shop (USD): the customers, the warehouse and three
suppliers. No payment, no email, no outside network. The catalog comes from the `shop_model` component.

    python3 simulator.py                                   run (Studio's runner does this)
    python3 simulator.py --ticks 48 --speed 3600 --fast    a quick try: 48 simulated hours at once
    python3 test_sim.py                                    checks on made-up data

## What it plays
- **Orders** all day, New York time: quiet at night, peaks at lunch (12–14) and evening (19–22); `orders_per_day` on
  average. Customers come from a growing pool (`C00001…`, made-up names, `@example.test`); `repeat_share` of orders
  are from someone who ordered before. 1–3 items, cheaper things more often. About 14% are bundles (`BUNDLE10`: 10%
  off the bundle's items). A returning customer uses `THANKS10` (10% off) about 30% of the time.
  Shipping $6.95, free when the goods after discount are $75 or more. total = subtotal − discount + shipping.
- **Warehouse:** new → packed (1–5 h) → shipped (1–6 h), both only 8:00–18:00 New York → delivered 2–5 days later.
- **Returns:** `return_rate` of delivered orders come back 2–14 days after delivery (one line, all or part of it).
  Refund = the items' price less their share of the discount; shipping is not refunded.
- **Suppliers:** Northwind Goods (9 days), Coastal Supply Co. (5 days, dearer), Pinecrest Wholesale (14 days,
  cheaper). Each carries every product. Prices drift a few percent now and then (mostly up), kept between 22% and
  70% of the retail price.
- **The shelf:** each item starts with about five weeks of its expected sales (the catalog's `opening_stock`, which
  the Stock Keeper takes as its opening). An order takes only what is on the shelf, so stock never goes below zero:
  the customer takes fewer, picks another item of the same kind (60%) or leaves that line out; a bundle with a
  missing item is sold as single items at full price; an order with nothing left is not placed.
- **Deliveries:** it reads the Stock Keeper's `reorder_alerts` (`~/stock-keeper/streams/reorder_alerts/` on this
  machine). For an item not already on order, the alert's supplier (else the cheapest) delivers `suggested_qty`
  (5–1000) after its lead time.

## The first start: the last 30 days
When the orders stream is empty and it has never done so (`backfilled` in data/state.json), it first plays the last
30 days under the same rules, in about a few seconds, and writes every row with its real past time (t = at). The
heartbeat says "filling in the last 30 days: day N" meanwhile. As no Stock Keeper ran then, restocks in the past
follow its rule, played here (warehouse.py): reorder when on hand + on order falls below the sales over the
cheapest supplier's lead time + 7 days, for enough to hold 7 + 14 days of sales once it arrives. Live, the real
Stock Keeper's alerts drive them. `--past-days 0` turns it off. To fill again: stop, remove streams/ and
data/state.json, start.

## Streams it writes (keep_days 400)
Every row has `t` (when it was written, unix seconds) and `at` (the simulated time it happened; the same as `t`
when speed is 1, ahead of it when speed is higher).

| Stream | Fields | When |
|---|---|---|
| catalog | sku, name, category, price, active, opening_stock | on start and each New York day, all 30 products |
| orders | order_id (HP-000001), customer_id, customer_name, email, items [{sku, qty, unit_price}], bundle (its name, or ""), subtotal, discount_code ("", BUNDLE10, THANKS10), discount, shipping, total | each order |
| order_events | order_id, status (new, packed, shipped, delivered, returned) | each step |
| returns | order_id, items [{sku, qty}], refund, reason | each return (also an order_events `returned`) |
| supplier_prices | supplier, sku, unit_cost, lead_days | the full list on start and each day; a row when a price changes |
| deliveries | po_id (PO-00001), supplier, items [{sku, qty, unit_cost}] | when a delivery arrives |

## Settings (config.json from Studio's form; no restart)
orders_per_day 120, return_rate 0.03, repeat_share 0.35, speed 1 (simulated seconds per real second), paused false.

## Its own files
`data/state.json` (the clock, customers, open orders, prices, deliveries on the way, where it has read the alerts up
to), saved every 10 s. `status/simulator.json` every second: {t, ok, last, lag, error, note: orders/hour, open
orders, deliveries due}.
