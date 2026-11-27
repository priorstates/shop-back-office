# Shop back office

The back office of a small online shop, built in [PriorStates Studio](https://priorstates.com/hub.html) by asking for
it. Open it in your own Studio, point it at your own server, and change it by asking.

Your AI builds it; Studio runs it. It was built with Claude Code, and any AI Studio works with does the same: Codex,
Gemini CLI, Qwen Code, Antigravity, your own key with any service, or an open model on your own machine.

**Harbor & Pine** is a made-up home-goods shop (mugs, candles, linen, plants; about 30 products). **Everything is sample
data:** a simulator plays the web shop, all customers are made up, nothing takes money, and mail goes only to a test
inbox on test addresses (`.test`, `example.com`). Swap the simulator for your real shop's orders by asking.

![The shop in Studio: eleven apps in five groups on one drawing, each card live](img/drawing.jpg)

## What is in it

| Group | App | Runs | What it does |
|---|---|---|---|
| Orders | 🛍️ Shop Simulator | service on your server | Plays the web shop: about 120 orders a day, busier at lunch and in the evening, repeat customers, bundles, returns now and then, packing and shipping in warehouse hours, three suppliers with lead times and changing prices. On first start it fills in the last 30 days. Publishes the streams every other app reads. |
| | 📦 Order Board | in Studio | Every order from new to packed to shipped or returned, with a printable packing slip. |
| Stock | 📦 Stock Keeper | service on your server | Keeps stock from orders, returns and deliveries, and raises a reorder alert when an item falls below 7 days of sales. |
| | 📦 Reorder List | in Studio | What to order now, from which supplier, how many and what it costs; purchase orders as CSV. |
| | 🏷️ Supplier Prices | in Studio | Each supplier's price per item over time, the cheapest marked, changes flagged. |
| Customers | 👥 Customers | in Studio | Every customer: orders, total spent, last order, new or repeat. |
| | ✉️ Customer Messages | service on your server | "Your order is on its way" and "thank you, 10% off your next order" emails from templates, to the test inbox, with a log. |
| Money and reports | 📈 Shop Today | in Studio | Today's sales, orders, average order and margin, with trends, top products and orders by hour. |
| | 📈 Daily Sales Report | service on your server | Emails the owner every evening (8 pm New York time): sales, margin, top products, low stock, returns. **Send a test report now** on its page. |
| | 🗂️ Month-end Pack | in Studio | For the accountant: sales, returns, cost of goods and margin by month, as CSV and a printable page. |
| Research | 🔬 Shop Research | in Studio | A notebook on the recorded orders: what sells together, which hours and days sell most, what a reorder level should be. |

The services use only the Python standard library. Three shared components (`shop_model`, `shop_margin`,
`test_mailer`) are in the `components/` library, with their tests; each app keeps a pinned copy of the ones it uses.
`test_mailer` refuses any address outside the test domains, so "never mail a real person" holds in code. Studio adds the
`components/` library by itself when it opens the space (from the release after 0.5.84); with 0.5.84, add it once on
the **Components** page → **Add a folder…** → the space's `components` folder, so the drawing's component cards find it.

## Open it in Studio

1. Download and install [PriorStates Studio](https://priorstates.com/hub.html) for your computer (0.5.84 or later).
2. In Studio: **Add a space** → **From a git repository** → `https://github.com/priorstates/shop-back-office` →
   **Clone and open**.
3. The space opens with its drawing: eleven apps in five groups, how the data flows between them, and the decisions
   made so far in its notes.

The viewer apps fill in once the services run on a server.

## Run it on your server

The services expect a Linux server you reach over ssh, with `python3`. Open **Services**: each of the four services is
listed with **Deploy to…**, because every app carries how to deploy it in its `deploy.json`. Press it, name your server
(Studio suggests the general name *server*; type your own ssh name), check what it will copy and run there, and press
**Deploy**. Start with **Shop Simulator**, then Stock Keeper, Customer Messages and Daily Sales Report. From then on
Services has **Deploy**, **Start**, **Stop**, **Check** and **Log** for each, and the apps' pages fill in within
seconds. Mark the server as production in Studio, and every deploy and stop asks you first.

**The test inbox:** the mail services send to SMTP `localhost:1025` with no login. Run a mail catcher such as
[Mailpit](https://mailpit.axllent.org/) on the server to read them, or change the host in each service's settings on
the Services page. Only test addresses are ever mailed.

## Change it by asking

Studio's AI works on these apps with you. Some things to try:

- On the Order Board: *"Add gift wrap as an option on the packing slip."*
- On Shop Today: *"Show this week against last week."*
- On the Reorder List: *"Group the order by supplier and email each supplier its purchase order (test inbox)."*
- In Shop Research: *"Which customers have not ordered for 60 days?"*
- In the space's Discuss: *"How would I feed my real shop's orders in instead of the simulator?"*

## How it was made

The space was designed by Studio's AI from a one-paragraph goal (✦ Design with AI): it wrote the notes, the groups,
a card for each app and the arrows. Each app was then built from its card by asking, the four services were deployed
from Services, and every app was checked with live sample data; the few problems found were fixed by asking the app's
own Build. The whole system was built with Claude Opus in an afternoon.

Licensed under Apache-2.0. Sample data only.
