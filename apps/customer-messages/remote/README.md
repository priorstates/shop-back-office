# Customer Messages: service `mailer` on shop1 (~/customer-messages)

`python3 mailer.py` reads Shop Simulator's order events and mails customers through the test inbox
(SMTP localhost:1025, no login), using the test_mailer component, which refuses any address outside the test domains.

## What it reads

Shop Simulator's streams on the same machine, `~/shop-simulator/streams/<name>/*.jsonl`:

| stream | fields used |
|---|---|
| orders | order_id, customer_name, email (`@example.test`), items [{sku, qty}], at (placed) |
| catalog | sku, name (item names for {items}) |
| order_events | order_id, status (`shipped`, `delivered` start a message), at (simulated time) |

Also accepted: `customer.name` / `customer.email` on an order, `event`/`type` for status.

## What it sends

- `shipped` -> `templates/shipped.txt` at once.
- `delivered` -> `templates/thank_you.txt`, `thank_you_after_days` later, with a code `HP<discount_pct>-XXXX`.
- Each order gets each message once (`data/mailer.db`, table `sent`; codes in table `codes`).
- A failed send (inbox down) is tried again after 60 s; a refused address is not tried again.
- No flood of old mail: a message due more than a day ago is skipped. Starting after a stop of over 10 minutes
  (or for the first time), what is already owed for orders older than a day is skipped too.

Templates: first line `Subject: ...`, a blank line, then the body. Fields `{name}`, `{order_id}`, `{items}`, `{code}`, `{pct}`.

## Stream it writes

`messages` (kept 30 days): `order_id, to, template (shipped|thank_you), subject, code, ok, error`.

## Settings (config.json, no restart)

`thank_you_after_days` (2), `discount_pct` (10), `sending_on` (true; while off, messages are held and go when it is on).

Heartbeat: `status/mailer.json`.
