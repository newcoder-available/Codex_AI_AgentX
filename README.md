# ShopLedger

ShopLedger is a browser-based point of sale for a retail or wholesale shop. It tracks sellable stock, records orders and customer credit (Khata), and prints GST invoices. Express serves the UI and API, and a local JSON file stores the data.

## Run locally

You’ll need Git, Node.js, and npm. The tests have been verified on Node.js 24.

```sh
git clone https://github.com/newcoder-available/Codex_AI_AgentX.git
cd Codex_AI_AgentX
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). The included database has a sample product catalog and an empty order and customer ledger. No frontend build or separate database server is needed.

## Try a sale

1. In **Product Catalog & Stock**, add an item to the bill. The preview shows the subtotal, any coupon discount, GST, and the total.
2. Select **Cash Counter** or **UPI / QR Scan** and place the order. These options record the payment method.
3. Open **Invoice** from the order confirmation or order history. Use **Print Invoice** to print from the browser.
4. In **Order History**, filter by date or status. Cancelling an order restores its physical stock and preserves units reserved for wholesale quotes.

The **Khata** screen shows balances and records settlements for existing customer accounts. The starter database contains no customer accounts, and the UI has no customer creation form. The GST reconciliation report compares printable invoice figures with recorded order totals.

## Configuration and data

| Setting | Purpose |
| --- | --- |
| `PORT` | HTTP port. Defaults to `3000`. |
| `SHOPLEDGER_ADMIN_KEY` | Optional key for database export. Export is disabled when this variable is unset. |
| [`config.js`](config.js) | Shop identity, HSN-to-GST mappings, coupon rules, and inventory defaults. |
| [`data/db.json`](data/db.json) | Product stock, orders, Khata accounts, settlements, and audit records. |

The app writes to `data/db.json` when you place or cancel orders or record settlements. Use a disposable copy for experiments and keep real customer data out of Git. Run the app on a trusted network because the UI and most API routes have no sign-in.

## Development

```sh
node --test
```

The tests cover invoice pricing, order dates, Khata settlements, and stock restoration using in-memory fixtures. Run `node --test` directly because `npm test` is still a placeholder.

- [`server.js`](server.js) starts Express and serves the printable invoice route.
- [`routes/`](routes/) contains API handlers. [`lib/`](lib/) contains pricing, inventory, order, ledger, and storage logic.
- [`public/`](public/) contains the browser UI.

See the [architecture diagram](docs/architecture.svg) for the order flow.
