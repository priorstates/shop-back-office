## Added in a discussion, 2026-11-27

Harbor & Pine back office: decisions (from the owner)
- Sample data only. No real customers, payments or shipments. Nothing here may take real money or send to real people.
- All mail goes to the test inbox: SMTP host localhost, port 1025, no login. Customer and owner addresses are made-up ones on test domains (e.g. @example.test).
- Services run on the server shop1 (Linux, python3, reached over ssh). One folder per app there (~/<app id>).
- Reorder level for each item = 7 days of its sales.
- Margins come from the supplier prices (cost of goods = the supplier price per item).
- All prices and money are in USD.
- The shop: home goods (mugs, candles, linen, plants), about 30 products.
