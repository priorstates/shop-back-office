# Daily Sales Report (service)

Sample data only. Mail goes only to the test inbox (localhost:1025, no login); `test_mailer` refuses any other address.

Runs on shop1 in `~/daily-sales-report` as the service **reporter** (`python3 reporter.py`).

| File | What |
|---|---|
| reporter.py | the loop: heartbeat each second, the evening send at `send_at`, test sends, retries |
| report.py | builds one day's numbers |
| render.py | subject, plain-text and HTML parts |
| sources.py | reads other services' streams (read only) |
| conf.py | settings, paths, time zone helpers |
| test_report.py | `python3 -m unittest test_report` on made-up streams |

`python3 reporter.py --print` prints today's report so far and sends nothing.

## Reads
- `~/shop-simulator/streams/orders`, `returns`, `supplier_prices`
- `~/stock-keeper/streams/stock` (sku, on_hand, reorder_level, sold_7d, below)

## Writes
- stream **reports** (kept 90 days), one row per send attempt:
  `id` (daily-YYYY-MM-DD or test-<request>), `date`, `kind` (daily | test), `sent_to`, `sales`, `orders`, `margin`,
  `returns`, `low` (items below their reorder level), `warnings`, `ok`, `error`, `tries`
- `status/reporter.json` heartbeat; its note gives the next send time
- `state/state.json`: what was sent and what is waiting

## Settings (config.json, through Studio)
send_at (HH:MM), timezone, owner_email, sender, mail_host, mail_port, top_n, test_request (set by the page's button).
