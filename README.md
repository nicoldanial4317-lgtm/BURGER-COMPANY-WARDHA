# The Burger Company (Wardha) — QR Menu PWA & Kitchen Dashboard

Mobile-first, QR-ready Progressive Web App (PWA) for **The Burger Company (Wardha)** featuring a 3D floating food cutout UI, bottom-sheet menu customizer, automatic **5% GST** cart calculation, instant **Server/Kitchen** + **WhatsApp** ordering, and a live `/admin` Kitchen Dashboard.

## Store Details
- **Name**: The Burger Company (Wardha)
- **Address**: N/S Sewagram Petroleum, Near Wardha Railway Station, Shastri Chowk, Wardha 442001
- **WhatsApp / Order Phone**: `919366585338` · Alternate: `9322122502`
- **Tax**: `5% GST` calculated automatically in cart and backend

## Features
- **QR Table Deep-Linking**: Open `/?table=5` to auto-select Dine-In and pre-fill Table `5`.
- **3D Floating Cutout UI**: GPU-accelerated CSS perspective, pointer/scroll tilt parallax, and layered drop shadows using transparent SVG placeholders in `public/images/` (swap with PNG cutouts anytime).
- **Bottom-Sheet Customizer**: Variants/sizes, Cheese Slice (+₹20), Dips (+₹30), Whipped Cream (+₹29), Make It a Meal Combo (+₹99), Spice Level, Extra Toppings, and Special Notes.
- **Dual Checkout**:
  - **Place Order (Save to Server & Kitchen)**: Validates prices server-side, records Square Orders API v2 payload (Mock or live Sandbox/Production), and pushes live to `/admin` via SSE.
  - **Send Order on WhatsApp**: Opens `wa.me/919366585338` with formatted items, customizations, table/takeaway, 5% GST, and Grand Total.
- **Live Kitchen Dashboard (`/admin`)**: Real-time order feed with `Pending` → `Preparing` → `Ready` → `Completed` controls.
- **PWA Support**: Includes `public/manifest.json`, `public/sw.js`, and PNG icons (`icon-192.png`, `icon-512.png`).

## Quick Start

```bash
pnpm start
```

- Customer QR Menu: `http://localhost:3000/?table=5`
- Kitchen Dashboard: `http://localhost:3000/admin`

### Run Syntax Checks & Tests

```bash
node --check server.js && node --check public/app.js && node --check public/admin.js && pnpm test
```
