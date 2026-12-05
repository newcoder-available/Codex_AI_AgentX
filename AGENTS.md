# Repository Guidelines

## Project Structure

- `server.js` starts Express, serves `public/`, mounts API routers, and serves printable invoices.
- `routes/` contains API handlers for products, orders, customers, and reports. Keep request handling here and put reusable business rules in `lib/`.
- `public/index.html`, `public/js/app.js`, and `public/css/style.css` make up the browser UI. `config.js` holds shop settings, GST slabs, and coupon rules.
- `lib/store.js` reads and rewrites `data/db.json`, which holds orders, stock, Khata records, and audit entries. See [the architecture diagram](docs/architecture.svg) for the order flow.

## Local Development

- `npm install` installs Express and body-parser. Run it from the directory containing `package.json`.
- `npm start` serves the app at `http://localhost:3000` by default. Set `PORT` to use another port. The browser assets are served directly.
- Set `SHOPLEDGER_ADMIN_KEY` to enable admin export.
- `npm test` is a placeholder that exits with status 1. The project has no build or lint script.

## Coding Style

Use two-space indentation, single quotes for JavaScript strings, semicolons, and camelCase for functions and variables. Follow the existing CommonJS style with `require()` and `exports`. Keep changes focused and match the surrounding file. The repository has no configured formatter.

## Verification

There is no test suite or coverage threshold in this checkout. For manual verification, run the app in a disposable copy because placing orders and recording settlements modifies `data/db.json`. For billing changes, verify the cart preview, saved order, printable invoice, and GST reconciliation report with mixed GST slabs and a capped coupon. For stock or Khata changes, verify the resulting stock and customer balance after placing and cancelling an order.

## Commits and Pull Requests

Git history is unavailable in this checkout, so use a short imperative subject such as `Fix coupon rounding on invoices`. In pull requests, explain the behavior change, link the issue when available, and record what you verified. Include screenshots for visible UI or invoice changes. Use sample customer data in screenshots and keep local database changes out of the diff.
