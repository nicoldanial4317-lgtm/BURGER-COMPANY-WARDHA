import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { prepareOrder, OrderValidationError } from '../src/orderService.js';
import { createApp } from '../src/app.js';
import { submitOrderToSquare } from '../src/squareClient.js';

test('prepareOrder computes exact INR & paise totals for 2 patties, cheese, rocket, peppers, coleslaw + upsells', () => {
  const prepared = prepareOrder({
    orderMode: 'dine_in',
    tableNumber: '7',
    guestName: 'Meera',
    burgers: [
      {
        bun: 'bun-brioche', // 60
        patties: { 'patty-beef': 2 }, // 140 * 2 = 280
        cheeses: { 'cheese-cheddar': 1 }, // 45
        greens: ['green-rocket', 'green-coleslaw'], // 30 + 40 = 70
        toppings: ['top-peppers'], // 35
        sauces: ['sauce-chipotle'] // 0
      }
    ],
    upsells: [
      { id: 'side-masala-fries', quantity: 1 }, // 119
      { id: 'dessert-choco-lava', quantity: 1 }, // 149
      { id: 'drink-lime-cooler', quantity: 2 } // 99 * 2 = 198
    ]
  }, { locationId: 'LOC_TEST_1' });

  // Burger: 60 + 280 + 45 + 70 + 35 + 0 = 490 INR
  assert.equal(prepared.pricing.burgersSubtotalInr, 490);
  // Upsells: 119 + 149 + 198 = 466 INR
  assert.equal(prepared.pricing.upsellsSubtotalInr, 466);
  // Total: 956 INR = 95600 paise
  assert.equal(prepared.pricing.totalInr, 956);
  assert.equal(prepared.pricing.totalPaise, 95600);
  assert.equal(prepared.pricing.currency, 'INR');

  // Verify Square Orders API v2 payload structure
  const sqOrder = prepared.squareRequest.order;
  assert.equal(sqOrder.location_id, 'LOC_TEST_1');
  assert.equal(sqOrder.line_items.length, 4); // 1 custom burger + 3 upsell line items

  const burgerLineItem = sqOrder.line_items[0];
  assert.equal(burgerLineItem.base_price_money.amount, 6000);
  assert.equal(burgerLineItem.base_price_money.currency, 'INR');
  assert.ok(burgerLineItem.note.includes('2x Smashed Tenderloin Patty'));
  assert.ok(burgerLineItem.note.includes('Wild Rocket'));
  assert.ok(burgerLineItem.note.includes('House Coleslaw'));
  assert.ok(burgerLineItem.note.includes('Roasted Bell Peppers'));

  const pattyModifier = burgerLineItem.modifiers.find((m) => m.name === 'Smashed Tenderloin Patty');
  assert.equal(pattyModifier.quantity, '2');
  assert.equal(pattyModifier.base_price_money.amount, 14000);
});

test('prepareOrder rejects invalid patty counts, unknown items, and missing dine-in table', () => {
  assert.throws(
    () => prepareOrder({
      orderMode: 'dine_in',
      tableNumber: '',
      burgers: [{ bun: 'bun-brioche', patties: { 'patty-beef': 1 } }]
    }, { locationId: 'LOC' }),
    OrderValidationError
  );

  assert.throws(
    () => prepareOrder({
      orderMode: 'kiosk',
      burgers: [{ bun: 'bun-brioche', patties: {} }]
    }, { locationId: 'LOC' }),
    /at least 1 patty/
  );

  assert.throws(
    () => prepareOrder({
      orderMode: 'kiosk',
      burgers: [{ bun: 'bun-brioche', patties: { 'patty-beef': 5 } }]
    }, { locationId: 'LOC' }),
    /at most 4 patty/
  );

  assert.throws(
    () => prepareOrder({
      orderMode: 'kiosk',
      burgers: [{ bun: 'bun-brioche', patties: { 'patty-beef': 1 }, greens: ['fake-green'] }]
    }, { locationId: 'LOC' }),
    /unknown greens/
  );
});

test('submitOrderToSquare produces realistic mock order when unconfigured', async () => {
  const prepared = prepareOrder({
    orderMode: 'kiosk',
    guestName: 'Rohan',
    burgers: [{ bun: 'bun-sesame', patties: { 'patty-paneer': 2 }, greens: ['green-rocket'] }],
    upsells: [{ id: 'drink-peach-tea', quantity: 1 }]
  }, { locationId: 'MOCK_LOC_INR_01' });

  const result = await submitOrderToSquare(prepared.squareRequest, {
    config: { configured: false, mode: 'mock_square', locationId: 'MOCK_LOC_INR_01' },
    totalPaise: prepared.pricing.totalPaise
  });

  assert.equal(result.mode, 'mock_square');
  assert.match(result.order.id, /^sq_mock_/);
  assert.equal(result.order.total_money.amount, prepared.pricing.totalPaise);
  assert.equal(result.order.total_money.currency, 'INR');
});

test('HTTP API flow: menu, create order, kitchen status transitions, and static UI', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'burger-test-'));
  const persistFilePath = path.join(tmpDir, 'orders.json');
  const { server } = await createApp({ persistFilePath });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Static HTML page serves
    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.ok(html.includes('The Burger Company'));

    // 2. Menu endpoint
    const menuRes = await fetch(`${baseUrl}/api/menu`);
    assert.equal(menuRes.status, 200);
    const menu = await menuRes.json();
    assert.equal(menu.currency, 'INR');
    assert.ok(menu.burgerCategories.length >= 6);
    assert.equal(menu.upsellCategories.length, 3);

    // 3. Create custom burger order with upsells
    const createRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderMode: 'dine_in',
        tableNumber: '12',
        guestName: 'Kabir',
        burgers: [
          {
            bun: 'bun-brioche',
            patties: { 'patty-beef': 2 },
            cheeses: { 'cheese-cheddar': 1 },
            greens: ['green-rocket', 'green-coleslaw'],
            toppings: ['top-peppers'],
            sauces: ['sauce-chipotle']
          }
        ],
        upsells: [{ id: 'side-masala-fries', quantity: 1 }]
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.order.pricing.totalInr, 609);
    assert.equal(created.order.kitchenStatus, 'new');
    assert.equal(created.order.tableNumber, '12');

    const orderId = created.order.id;

    // 4. Unauthenticated access to admin routes returns 401
    const unauthList = await fetch(`${baseUrl}/api/orders`);
    assert.equal(unauthList.status, 401);

    const wrongPinPatch = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': '9999'
      },
      body: JSON.stringify({ status: 'preparing' })
    });
    assert.equal(wrongPinPatch.status, 401);

    // 5. Kitchen status transition with valid default PIN (1234)
    const patchRes = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': '1234'
      },
      body: JSON.stringify({ status: 'preparing' })
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.order.kitchenStatus, 'preparing');

    // 6. Invalid status returns 400
    const badPatch = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': '1234'
      },
      body: JSON.stringify({ status: 'burnt' })
    });
    assert.equal(badPatch.status, 400);

    // 7. List orders includes created order when PIN provided
    const listRes = await fetch(`${baseUrl}/api/orders`, {
      headers: { 'x-admin-pin': '1234' }
    });
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.orders.length, 1);
    assert.equal(listData.orders[0].id, orderId);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('TBC Wardha full menu order calculates variants, add-ons, meal combo, and 5% GST accurately', () => {
  const prepared = prepareOrder({
    orderMode: 'dine_in',
    tableNumber: '5',
    guestName: 'Ananya',
    items: [
      {
        itemId: 'texas-cheese-volcano', // 159
        quantity: 1,
        addons: ['addon-cheese-slice', 'addon-tandoori-dip'], // +20 + 30 = 50
        combo: true, // +99
        spiceLevel: 'Fiery',
        extraToppings: ['extra-jalapenos'], // +20
        notes: 'Extra crispy bun'
      },
      {
        itemId: 'peri-peri-fries',
        variantId: 'regular', // 109
        quantity: 2,
        addons: ['addon-cheese-dip'] // +30 => 139 * 2 = 278
      },
      {
        itemId: 'choco-oreo-shake', // 159
        quantity: 1,
        addons: ['addon-whipped-cream'] // +29 => 188
      }
    ]
  }, { locationId: 'TBC_WARDHA_LOC' });

  // Item 1: 159 + 50 + 99 + 20 = 328
  // Item 2: (109 + 30) * 2 = 278
  // Item 3: 159 + 29 = 188
  // Subtotal = 328 + 278 + 188 = 794 INR
  // 5% GST = 39.70 INR (3970 paise)
  // Grand Total = 833.70 INR (83370 paise)
  assert.equal(prepared.pricing.subtotalInr, 794);
  assert.equal(prepared.pricing.gstRate, 0.05);
  assert.equal(prepared.pricing.gstInr, 39.7);
  assert.equal(prepared.pricing.totalInr, 833.7);
  assert.equal(prepared.pricing.totalPaise, 83370);
  assert.equal(prepared.tableNumber, '5');
  assert.equal(prepared.squareRequest.order.taxes[0].percentage, '5.0');
});

test('HTTP API serves TBC Wardha menu, PWA assets, PIN-protected /admin routes, and Today sales summary', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'tbc-test-'));
  const persistFilePath = path.join(tmpDir, 'orders.json');
  const { server } = await createApp({ persistFilePath, adminPin: '5678' });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const [menuRes, adminRes, manifestRes, swRes, unauthSales, unauthStream] = await Promise.all([
      fetch(`${baseUrl}/api/menu`),
      fetch(`${baseUrl}/admin`),
      fetch(`${baseUrl}/manifest.json`),
      fetch(`${baseUrl}/sw.js`),
      fetch(`${baseUrl}/api/admin/sales`),
      fetch(`${baseUrl}/api/kitchen/stream`)
    ]);

    assert.equal(menuRes.status, 200);
    const menu = await menuRes.json();
    assert.equal(menu.store.name, 'The Burger Company (Wardha)');
    assert.equal(menu.store.whatsappPhone, '919366585338');
    assert.equal(menu.categories.length, 17);

    assert.equal(adminRes.status, 200);
    const adminHtml = await adminRes.text();
    assert.ok(adminHtml.includes('Enter Kitchen PIN'));

    assert.equal(manifestRes.status, 200);
    const manifest = await manifestRes.json();
    assert.equal(manifest.short_name, 'TBC Wardha');

    assert.equal(swRes.status, 200);
    assert.equal(unauthSales.status, 401);
    assert.equal(unauthStream.status, 401);

    const createRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderMode: 'takeaway',
        guestName: 'Siddharth',
        items: [
          { itemId: 'tandoori-paneer', quantity: 1, combo: true }, // 199 + 99 = 298
          { itemId: 'nutella-waffle', quantity: 1 } // 179
        ]
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.order.kitchenStatus, 'pending');
    assert.equal(created.order.pricing.subtotalInr, 477);
    assert.equal(created.order.pricing.gstInr, 23.85);
    assert.equal(created.order.pricing.totalInr, 500.85);

    const orderId = created.order.id;
    for (const nextStatus of ['preparing', 'ready', 'completed']) {
      const patchRes = await fetch(`${baseUrl}/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': '5678'
        },
        body: JSON.stringify({ status: nextStatus })
      });
      assert.equal(patchRes.status, 200);
      const patched = await patchRes.json();
      assert.equal(patched.order.kitchenStatus, nextStatus);
    }

    const salesRes = await fetch(`${baseUrl}/api/admin/sales`, {
      headers: { 'x-admin-pin': '5678' }
    });
    assert.equal(salesRes.status, 200);
    const sales = await salesRes.json();
    assert.equal(sales.totalOrders, 1);
    assert.equal(sales.subtotalInr, 477);
    assert.equal(sales.gstInr, 23.85);
    assert.equal(sales.totalSalesInr, 500.85);
    assert.equal(sales.statusCounts.completed, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
