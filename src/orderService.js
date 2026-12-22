import crypto from 'node:crypto';
import {
  STORE_INFO,
  TBC_CUSTOMIZATIONS,
  getBurgerItem,
  getUpsellItem,
  getTbcItem,
  getTbcAddon,
  getTbcTopping
} from './menuCatalog.js';

export class OrderValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OrderValidationError';
  }
}

/**
 * Validates a single custom burger build against the authoritative menu catalog,
 * computes its exact price in INR and paise, and builds an ordered layer stack for the kitchen.
 */
export function normalizeBurgerBuild(rawBurger, index = 0) {
  if (!rawBurger || typeof rawBurger !== 'object') {
    throw new OrderValidationError(`Burger #${index + 1} is invalid.`);
  }

  const bunItem = getBurgerItem(rawBurger.bun);
  if (!bunItem || bunItem.categoryId !== 'bun') {
    throw new OrderValidationError(`Burger #${index + 1} must select a valid bun.`);
  }

  const quantity = Number.isInteger(rawBurger.quantity) && rawBurger.quantity > 0 && rawBurger.quantity <= 20
    ? rawBurger.quantity
    : 1;

  const patties = normalizeQuantityMap(rawBurger.patties, 'patty', 1, 4, `Burger #${index + 1}`);
  const cheeses = normalizeQuantityMap(rawBurger.cheeses || {}, 'cheese', 0, 3, `Burger #${index + 1}`);
  const greens = normalizeUniqueList(rawBurger.greens || [], 'greens', `Burger #${index + 1}`);
  const toppings = normalizeUniqueList(rawBurger.toppings || [], 'toppings', `Burger #${index + 1}`);
  const sauces = normalizeUniqueList(rawBurger.sauces || [], 'sauces', `Burger #${index + 1}`);

  const modifiers = [
    { ...bunItem, quantity: 1, group: 'Bun' },
    ...patties,
    ...cheeses,
    ...greens,
    ...toppings,
    ...sauces
  ];

  const unitPriceInr = modifiers.reduce((sum, mod) => sum + mod.priceInr * mod.quantity, 0);
  const lineTotalInr = unitPriceInr * quantity;

  const kitchenLayers = buildKitchenLayerStack({ bunItem, patties, cheeses, greens, toppings, sauces });
  const customNote = typeof rawBurger.note === 'string' ? rawBurger.note.trim().slice(0, 140) : '';

  const pattyCount = patties.reduce((sum, p) => sum + p.quantity, 0);
  const primaryPatty = patties[0]?.name.replace(/\s+Patty$/i, '') || 'Custom';
  const title = pattyCount > 1
    ? `Custom ${pattyCount}x ${primaryPatty} Stack`
    : `Custom ${primaryPatty} Burger`;

  return {
    id: rawBurger.id || `burger-${index + 1}`,
    title,
    quantity,
    unitPriceInr,
    unitPricePaise: unitPriceInr * 100,
    lineTotalInr,
    lineTotalPaise: lineTotalInr * 100,
    note: customNote,
    modifiers: modifiers.map((m) => ({
      id: m.id,
      name: m.name,
      group: m.group,
      quantity: m.quantity,
      unitPriceInr: m.priceInr,
      unitPricePaise: m.priceInr * 100,
      squareCatalogId: m.squareCatalogId,
      color: m.color
    })),
    kitchenLayers
  };
}

function normalizeQuantityMap(rawMap, expectedCategory, minTotal, maxTotal, label) {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) {
    throw new OrderValidationError(`${label} has an invalid ${expectedCategory} selection.`);
  }

  const groupLabel = expectedCategory === 'patty' ? 'Patty' : 'Cheese';
  const results = [];
  let total = 0;

  for (const [id, qty] of Object.entries(rawMap)) {
    if (!Number.isInteger(qty) || qty < 0) {
      throw new OrderValidationError(`${label} has invalid quantity for ${id}.`);
    }
    if (qty === 0) continue;

    const item = getBurgerItem(id);
    if (!item || item.categoryId !== expectedCategory) {
      throw new OrderValidationError(`${label} includes unknown ${expectedCategory}: ${id}.`);
    }
    total += qty;
    results.push({ ...item, quantity: qty, group: groupLabel });
  }

  if (total < minTotal) {
    throw new OrderValidationError(`${label} requires at least ${minTotal} ${expectedCategory}.`);
  }
  if (total > maxTotal) {
    throw new OrderValidationError(`${label} supports at most ${maxTotal} ${expectedCategory} items.`);
  }

  return results;
}

function normalizeUniqueList(rawList, expectedCategory, label) {
  if (!Array.isArray(rawList)) {
    throw new OrderValidationError(`${label} has an invalid ${expectedCategory} list.`);
  }

  const groupLabelMap = {
    greens: 'Greens & Slaw',
    toppings: 'Toppings',
    sauces: 'Sauce'
  };

  const seen = new Set();
  const results = [];
  for (const id of rawList) {
    if (typeof id !== 'string' || seen.has(id)) continue;
    const item = getBurgerItem(id);
    if (!item || item.categoryId !== expectedCategory) {
      throw new OrderValidationError(`${label} includes unknown ${expectedCategory}: ${id}.`);
    }
    seen.add(id);
    results.push({ ...item, quantity: 1, group: groupLabelMap[expectedCategory] });
  }

  return results;
}

function buildKitchenLayerStack({ bunItem, patties, cheeses, greens, toppings, sauces }) {
  const isLettuceWrap = bunItem.id === 'bun-lettuce';
  const layers = [];

  layers.push({ slot: 'TOP', label: isLettuceWrap ? 'Outer Lettuce Leaf' : `${bunItem.name} (Crown)`, color: bunItem.color, qty: 1 });
  for (const s of sauces) layers.push({ slot: 'SAUCE', label: s.name, color: s.color, qty: 1 });
  for (const t of toppings) layers.push({ slot: 'TOPPING', label: t.name, color: t.color, qty: 1 });
  for (const g of greens) layers.push({ slot: 'GREENS', label: g.name, color: g.color, qty: 1 });
  for (const c of cheeses) layers.push({ slot: 'CHEESE', label: c.name, color: c.color, qty: c.quantity });
  for (const p of patties) layers.push({ slot: 'PATTY', label: p.name, color: p.color, qty: p.quantity });
  layers.push({ slot: 'BASE', label: isLettuceWrap ? 'Crisp Lettuce Base' : `${bunItem.name} (Heel)`, color: bunItem.color, qty: 1 });

  return layers;
}

/**
 * Validates upsell items (sides, desserts, drinks) against catalog.
 */
export function normalizeUpsells(rawUpsells = []) {
  if (!Array.isArray(rawUpsells)) {
    throw new OrderValidationError('Upsells payload must be an array.');
  }

  const aggregated = new Map();
  for (const entry of rawUpsells) {
    if (!entry || typeof entry !== 'object') continue;
    const item = getUpsellItem(entry.id);
    if (!item) {
      throw new OrderValidationError(`Unknown add-on item: ${entry.id}`);
    }
    const qty = entry.quantity;
    if (!Number.isInteger(qty) || qty < 0 || qty > 30) {
      throw new OrderValidationError(`Invalid quantity for add-on ${item.name}.`);
    }
    if (qty === 0) continue;

    const existing = aggregated.get(item.id);
    if (existing) {
      existing.quantity += qty;
      existing.lineTotalInr = existing.quantity * item.priceInr;
      existing.lineTotalPaise = existing.lineTotalInr * 100;
    } else {
      aggregated.set(item.id, {
        id: item.id,
        name: item.name,
        categoryId: item.categoryId,
        quantity: qty,
        unitPriceInr: item.priceInr,
        unitPricePaise: item.priceInr * 100,
        lineTotalInr: qty * item.priceInr,
        lineTotalPaise: qty * item.priceInr * 100,
        squareCatalogId: item.squareCatalogId
      });
    }
  }

  return Array.from(aggregated.values());
}

/**
 * Validates a TBC Wardha catalog item with variant, add-ons, combo, spice level, and extra toppings.
 */
export function normalizeTbcOrderItem(rawItem, index = 0) {
  if (!rawItem || typeof rawItem !== 'object') {
    throw new OrderValidationError(`Item #${index + 1} is invalid.`);
  }

  const catalogItem = getTbcItem(rawItem.itemId);
  if (!catalogItem) {
    throw new OrderValidationError(`Unknown menu item: ${rawItem.itemId}`);
  }

  const quantity = Number.isInteger(rawItem.quantity) && rawItem.quantity > 0 && rawItem.quantity <= 30
    ? rawItem.quantity
    : 1;

  let basePriceInr = catalogItem.priceInr;
  let variantLabel = null;
  let veg = catalogItem.veg;

  if (Array.isArray(catalogItem.variants) && catalogItem.variants.length > 0) {
    const chosenVariant = rawItem.variantId
      ? catalogItem.variants.find((v) => v.id === rawItem.variantId)
      : catalogItem.variants[0];
    if (!chosenVariant) {
      throw new OrderValidationError(`Invalid variant "${rawItem.variantId}" for ${catalogItem.name}.`);
    }
    basePriceInr = chosenVariant.priceInr;
    variantLabel = chosenVariant.label;
    if (typeof chosenVariant.veg === 'boolean') veg = chosenVariant.veg;
  }

  const addonIds = Array.isArray(rawItem.addons) ? [...new Set(rawItem.addons)] : [];
  const addons = addonIds.map((id) => {
    const addon = getTbcAddon(id);
    if (!addon) throw new OrderValidationError(`Unknown add-on: ${id}`);
    return { id: addon.id, name: addon.name, priceInr: addon.priceInr };
  });

  const combo = Boolean(rawItem.combo);
  const comboPriceInr = combo ? TBC_CUSTOMIZATIONS.combo.priceInr : 0;

  const toppingIds = Array.isArray(rawItem.extraToppings) ? [...new Set(rawItem.extraToppings)] : [];
  const extraToppings = toppingIds.map((id) => {
    const top = getTbcTopping(id);
    if (!top) throw new OrderValidationError(`Unknown extra topping: ${id}`);
    return { id: top.id, name: top.name, priceInr: top.priceInr };
  });

  const spiceLevel = typeof rawItem.spiceLevel === 'string' && TBC_CUSTOMIZATIONS.spiceLevels.includes(rawItem.spiceLevel)
    ? rawItem.spiceLevel
    : null;

  const notes = typeof rawItem.notes === 'string' ? rawItem.notes.trim().slice(0, 140) : '';

  const modifiersPriceInr =
    addons.reduce((s, a) => s + a.priceInr, 0) +
    extraToppings.reduce((s, t) => s + t.priceInr, 0) +
    comboPriceInr;

  const unitPriceInr = basePriceInr + modifiersPriceInr;
  const lineTotalInr = unitPriceInr * quantity;

  const displayName = variantLabel ? `${catalogItem.name} (${variantLabel})` : catalogItem.name;

  return {
    itemId: catalogItem.id,
    name: displayName,
    baseName: catalogItem.name,
    categoryId: catalogItem.categoryId,
    categoryName: catalogItem.categoryName,
    variantId: rawItem.variantId || null,
    variantLabel,
    veg,
    quantity,
    basePriceInr,
    unitPriceInr,
    unitPricePaise: unitPriceInr * 100,
    lineTotalInr,
    lineTotalPaise: lineTotalInr * 100,
    addons,
    combo,
    comboName: combo ? TBC_CUSTOMIZATIONS.combo.name : null,
    comboPriceInr,
    spiceLevel,
    extraToppings,
    notes
  };
}

/**
 * Prepares a full TBC Wardha order with 5% GST and Square v2 payload.
 */
export function prepareTbcOrder(payload, { locationId }) {
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new OrderValidationError('Your cart is empty. Add at least one item to place an order.');
  }
  if (payload.items.length > 40) {
    throw new OrderValidationError('Maximum 40 line items per order.');
  }

  const orderMode = payload.orderMode === 'takeaway' || payload.orderMode === 'kiosk' ? 'takeaway' : 'dine_in';
  const tableNumber = typeof payload.tableNumber === 'string' ? payload.tableNumber.trim().slice(0, 16) : '';
  const guestName = typeof payload.guestName === 'string' ? payload.guestName.trim().slice(0, 60) : '';
  const orderNote = typeof payload.orderNote === 'string' ? payload.orderNote.trim().slice(0, 200) : '';

  if (orderMode === 'dine_in' && !tableNumber) {
    throw new OrderValidationError('Please enter your Table Number or switch to Takeaway.');
  }
  if (!guestName) {
    throw new OrderValidationError('Please enter your Name so our kitchen can call out your order.');
  }

  const items = payload.items.map((item, idx) => normalizeTbcOrderItem(item, idx));
  const subtotalInr = items.reduce((sum, i) => sum + i.lineTotalInr, 0);
  const subtotalPaise = subtotalInr * 100;
  const gstPaise = Math.round(subtotalPaise * STORE_INFO.gstRate);
  const gstInr = Number((gstPaise / 100).toFixed(2));
  const totalPaise = subtotalPaise + gstPaise;
  const totalInr = Number((totalPaise / 100).toFixed(2));

  const ticketNumber = generateTicketNumber();
  const referenceId = orderMode === 'dine_in'
    ? `TBC-TBL-${tableNumber.toUpperCase()}-${ticketNumber}`
    : `TBC-TAKEAWAY-${ticketNumber}`;

  const idempotencyKey = crypto.randomUUID();
  const squareRequest = buildSquareTbcOrderPayload({
    idempotencyKey,
    locationId,
    referenceId,
    orderMode,
    tableNumber,
    guestName,
    orderNote,
    items,
    gstPaise
  });

  return {
    orderSource: 'tbc_wardha',
    ticketNumber,
    referenceId,
    idempotencyKey,
    orderMode,
    tableNumber: orderMode === 'dine_in' ? tableNumber : null,
    guestName,
    orderNote,
    items,
    burgers: [],
    upsells: [],
    pricing: {
      currency: 'INR',
      subtotalInr,
      gstRate: STORE_INFO.gstRate,
      gstInr,
      gstPaise,
      totalInr,
      totalPaise
    },
    squareRequest
  };
}

function buildSquareTbcOrderPayload({
  idempotencyKey,
  locationId,
  referenceId,
  orderMode,
  tableNumber,
  guestName,
  orderNote,
  items
}) {
  const lineItems = items.map((item) => {
    const modifiers = [];
    for (const addon of item.addons) {
      modifiers.push({
        name: addon.name,
        quantity: '1',
        base_price_money: { amount: addon.priceInr * 100, currency: 'INR' }
      });
    }
    if (item.combo) {
      modifiers.push({
        name: item.comboName,
        quantity: '1',
        base_price_money: { amount: item.comboPriceInr * 100, currency: 'INR' }
      });
    }
    for (const top of item.extraToppings) {
      modifiers.push({
        name: top.name,
        quantity: '1',
        base_price_money: { amount: top.priceInr * 100, currency: 'INR' }
      });
    }

    const noteParts = [];
    if (item.spiceLevel) noteParts.push(`Spice: ${item.spiceLevel}`);
    if (item.notes) noteParts.push(`Note: ${item.notes}`);

    return {
      name: item.name,
      quantity: String(item.quantity),
      item_type: 'ITEM',
      base_price_money: {
        amount: item.basePriceInr * 100,
        currency: 'INR'
      },
      ...(modifiers.length > 0 ? { modifiers } : {}),
      ...(noteParts.length > 0 ? { note: noteParts.join(' · ') } : {})
    };
  });

  return {
    idempotency_key: idempotencyKey,
    order: {
      location_id: locationId,
      reference_id: referenceId,
      line_items: lineItems,
      taxes: [
        {
          uid: 'gst-5',
          name: 'GST 5%',
          percentage: '5.0',
          scope: 'ORDER'
        }
      ],
      fulfillments: [
        {
          type: 'PICKUP',
          state: 'PROPOSED',
          pickup_details: {
            recipient: { display_name: guestName },
            schedule_type: 'ASAP',
            note: [
              orderMode === 'dine_in' ? `Dine-In Table ${tableNumber}` : 'Takeaway Counter Pickup',
              orderNote || null
            ].filter(Boolean).join(' · ')
          }
        }
      ],
      metadata: {
        source: 'tbc_wardha_pwa',
        order_mode: orderMode,
        table_number: tableNumber || ''
      }
    }
  };
}

/**
 * Validates a full order request (either TBC Wardha `items` or legacy custom `burgers`).
 */
export function prepareOrder(payload, { locationId }) {
  if (!payload || typeof payload !== 'object') {
    throw new OrderValidationError('Order payload is required.');
  }

  if (Array.isArray(payload.items)) {
    return prepareTbcOrder(payload, { locationId });
  }

  if (!Array.isArray(payload.burgers) || payload.burgers.length === 0) {
    throw new OrderValidationError('Add at least one custom burger to place an order.');
  }
  if (payload.burgers.length > 15) {
    throw new OrderValidationError('Maximum 15 custom burgers per order.');
  }

  const orderMode = payload.orderMode === 'kiosk' ? 'kiosk' : 'dine_in';
  const tableNumber = typeof payload.tableNumber === 'string'
    ? payload.tableNumber.trim().slice(0, 16)
    : '';
  const guestName = typeof payload.guestName === 'string'
    ? payload.guestName.trim().slice(0, 60)
    : '';
  const orderNote = typeof payload.orderNote === 'string'
    ? payload.orderNote.trim().slice(0, 200)
    : '';

  if (orderMode === 'dine_in' && !tableNumber) {
    throw new OrderValidationError('Please enter or select a Table Number for Dine-In orders.');
  }

  const burgers = payload.burgers.map((b, idx) => normalizeBurgerBuild(b, idx));
  const upsells = normalizeUpsells(payload.upsells || []);

  const burgersSubtotalInr = burgers.reduce((sum, b) => sum + b.lineTotalInr, 0);
  const upsellsSubtotalInr = upsells.reduce((sum, u) => sum + u.lineTotalInr, 0);
  const totalInr = burgersSubtotalInr + upsellsSubtotalInr;
  const totalPaise = totalInr * 100;

  const ticketNumber = generateTicketNumber();
  const referenceId = orderMode === 'dine_in'
    ? `TBL-${tableNumber.toUpperCase()}-${ticketNumber}`
    : `KIOSK-${ticketNumber}`;

  const idempotencyKey = crypto.randomUUID();
  const squareRequest = buildSquareCreateOrderPayload({
    idempotencyKey,
    locationId,
    referenceId,
    orderMode,
    tableNumber,
    guestName,
    orderNote,
    burgers,
    upsells
  });

  return {
    orderSource: 'legacy_custom_burger',
    ticketNumber,
    referenceId,
    idempotencyKey,
    orderMode,
    tableNumber: orderMode === 'dine_in' ? tableNumber : null,
    guestName: guestName || (orderMode === 'dine_in' ? `Table ${tableNumber}` : 'Walk-in Guest'),
    orderNote,
    items: [],
    burgers,
    upsells,
    pricing: {
      currency: 'INR',
      burgersSubtotalInr,
      upsellsSubtotalInr,
      totalInr,
      totalPaise
    },
    squareRequest
  };
}

/**
 * Constructs a valid Square Orders API v2 CreateOrder payload for custom burger builds.
 */
export function buildSquareCreateOrderPayload({
  idempotencyKey,
  locationId,
  referenceId,
  orderMode,
  tableNumber,
  guestName,
  orderNote,
  burgers,
  upsells
}) {
  const lineItems = [];

  for (const burger of burgers) {
    const stackSummary = burger.kitchenLayers
      .map((l) => (l.qty > 1 ? `${l.qty}x ${l.label}` : l.label))
      .join(' | ');

    const noteParts = [`STACK: ${stackSummary}`];
    if (burger.note) noteParts.push(`GUEST NOTE: ${burger.note}`);

    const bunMod = burger.modifiers.find((m) => m.group === 'Bun');
    const nonBunMods = burger.modifiers.filter((m) => m.group !== 'Bun');

    lineItems.push({
      name: burger.title,
      quantity: String(burger.quantity),
      item_type: 'ITEM',
      base_price_money: {
        amount: bunMod ? bunMod.unitPricePaise : 0,
        currency: 'INR'
      },
      modifiers: nonBunMods.map((mod) => ({
        name: mod.name,
        quantity: String(mod.quantity),
        base_price_money: {
          amount: mod.unitPricePaise,
          currency: 'INR'
        }
      })),
      note: noteParts.join(' — ')
    });
  }

  for (const addOn of upsells) {
    lineItems.push({
      name: addOn.name,
      quantity: String(addOn.quantity),
      item_type: 'ITEM',
      base_price_money: {
        amount: addOn.unitPricePaise,
        currency: 'INR'
      },
      note: `Upsell (${addOn.categoryId})`
    });
  }

  const fulfillmentDisplayName = guestName || (orderMode === 'dine_in' ? `Table ${tableNumber}` : 'Kiosk Guest');

  return {
    idempotency_key: idempotencyKey,
    order: {
      location_id: locationId,
      reference_id: referenceId,
      line_items: lineItems,
      fulfillments: [
        {
          type: 'PICKUP',
          state: 'PROPOSED',
          pickup_details: {
            recipient: {
              display_name: fulfillmentDisplayName
            },
            schedule_type: 'ASAP',
            note: [
              orderMode === 'dine_in' ? `Dine-In Table ${tableNumber}` : 'Counter Kiosk Pickup',
              orderNote || null
            ].filter(Boolean).join(' · ')
          }
        }
      ],
      metadata: {
        source: 'stackcraft_burger_app',
        order_mode: orderMode,
        table_number: tableNumber || '',
        has_upsells: String(upsells.length > 0)
      }
    }
  };
}

function generateTicketNumber() {
  const num = crypto.randomInt(100, 999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `${num}${suffix}`;
}
