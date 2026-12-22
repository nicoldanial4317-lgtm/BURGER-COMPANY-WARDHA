import crypto from 'node:crypto';

const SQUARE_VERSION = '2025-01-23';

export function getSquareConfig(env = process.env) {
  const accessToken = (env.SQUARE_ACCESS_TOKEN || '').trim();
  const locationId = (env.SQUARE_LOCATION_ID || '').trim();
  const environment = (env.SQUARE_ENVIRONMENT || 'sandbox').trim().toLowerCase() === 'production'
    ? 'production'
    : 'sandbox';

  const configured = Boolean(accessToken && locationId);
  const baseUrl = environment === 'production'
    ? 'https://connect.squareup.com'
    : 'https://connect.squareupsandbox.com';

  return {
    configured,
    mode: configured ? `square_${environment}` : 'mock_square',
    environment,
    baseUrl,
    locationId: configured ? locationId : 'MOCK_LOC_INR_01',
    accessToken
  };
}

/**
 * Submits a Square Orders API v2 CreateOrder request.
 * Uses the live Square Sandbox/Production API when credentials are present,
 * or returns a realistic Square Order response in Mock mode so the full flow works offline.
 */
export async function submitOrderToSquare(squareRequest, { config = getSquareConfig(), totalPaise }) {
  if (!config.configured) {
    return createMockSquareResponse(squareRequest, totalPaise);
  }

  const response = await fetch(`${config.baseUrl}/v2/orders`, {
    method: 'POST',
    headers: {
      'Square-Version': SQUARE_VERSION,
      'Authorization': `Bearer ${config.accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(squareRequest)
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(data.errors) && data.errors.length > 0
      ? data.errors.map((e) => e.detail || e.code).join('; ')
      : `Square API returned HTTP ${response.status}`;
    const err = new Error(detail);
    err.statusCode = response.status;
    err.squareErrors = data.errors || [];
    throw err;
  }

  return {
    mode: config.mode,
    order: data.order,
    rawResponse: data
  };
}

function createMockSquareResponse(squareRequest, totalPaise) {
  const now = new Date().toISOString();
  const mockOrderId = `sq_mock_${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

  const enrichedLineItems = squareRequest.order.line_items.map((item, idx) => {
    const qty = Number(item.quantity) || 1;
    const modSum = (item.modifiers || []).reduce(
      (sum, m) => sum + (m.base_price_money?.amount || 0) * (Number(m.quantity) || 1),
      0
    );
    const unitTotal = (item.base_price_money?.amount || 0) + modSum;

    return {
      uid: `li_${idx + 1}_${crypto.randomBytes(3).toString('hex')}`,
      ...item,
      modifiers: (item.modifiers || []).map((mod, mIdx) => ({
        uid: `mod_${idx + 1}_${mIdx + 1}`,
        ...mod,
        total_price_money: {
          amount: (mod.base_price_money?.amount || 0) * (Number(mod.quantity) || 1) * qty,
          currency: 'INR'
        }
      })),
      gross_sales_money: { amount: unitTotal * qty, currency: 'INR' },
      total_money: { amount: unitTotal * qty, currency: 'INR' }
    };
  });

  const order = {
    id: mockOrderId,
    location_id: squareRequest.order.location_id,
    reference_id: squareRequest.order.reference_id,
    source: { name: 'StackCraft Burger App (Mock Square)' },
    line_items: enrichedLineItems,
    fulfillments: (squareRequest.order.fulfillments || []).map((f, idx) => ({
      uid: `ful_${idx + 1}`,
      ...f
    })),
    metadata: squareRequest.order.metadata,
    created_at: now,
    updated_at: now,
    state: 'OPEN',
    version: 1,
    total_money: { amount: totalPaise, currency: 'INR' },
    net_amounts: {
      total_money: { amount: totalPaise, currency: 'INR' },
      tax_money: { amount: 0, currency: 'INR' },
      discount_money: { amount: 0, currency: 'INR' }
    }
  };

  return {
    mode: 'mock_square',
    order,
    rawResponse: { order }
  };
}
