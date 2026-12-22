import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPublicMenu } from './menuCatalog.js';
import { OrderValidationError, prepareOrder } from './orderService.js';
import { getSquareConfig, submitOrderToSquare } from './squareClient.js';
import { OrderStore, VALID_KITCHEN_STATUSES } from './orderStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PUBLIC_DIR = path.resolve(__dirname, '../public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

export async function createApp({
  persistFilePath = null,
  publicDir = DEFAULT_PUBLIC_DIR,
  squareConfig = getSquareConfig(),
  squareSubmitter = submitOrderToSquare
} = {}) {
  const store = new OrderStore({ persistFilePath });
  await store.init();

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;

      if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          squareMode: squareConfig.mode,
          squareConfigured: squareConfig.configured,
          environment: squareConfig.environment,
          locationId: squareConfig.locationId
        });
      }

      if (pathname === '/api/menu' && req.method === 'GET') {
        return sendJson(res, 200, getPublicMenu());
      }

      if (pathname === '/api/orders' && req.method === 'GET') {
        return sendJson(res, 200, { orders: store.list() });
      }

      if (pathname === '/api/orders' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const prepared = prepareOrder(body, { locationId: squareConfig.locationId });

        const squareResult = await squareSubmitter(prepared.squareRequest, {
          config: squareConfig,
          totalPaise: prepared.pricing.totalPaise
        });

        const now = new Date().toISOString();
        const initialStatus = prepared.orderSource === 'tbc_wardha' ? 'pending' : 'new';

        const orderRecord = {
          id: squareResult.order.id,
          orderSource: prepared.orderSource,
          ticketNumber: prepared.ticketNumber,
          referenceId: prepared.referenceId,
          orderMode: prepared.orderMode,
          tableNumber: prepared.tableNumber,
          guestName: prepared.guestName,
          orderNote: prepared.orderNote,
          items: prepared.items,
          burgers: prepared.burgers,
          upsells: prepared.upsells,
          pricing: prepared.pricing,
          kitchenStatus: initialStatus,
          squareMode: squareResult.mode,
          squareOrder: squareResult.order,
          squareRequest: prepared.squareRequest,
          createdAt: now,
          updatedAt: now
        };

        await store.add(orderRecord);
        return sendJson(res, 201, { order: orderRecord });
      }

      const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)$/);
      if (orderMatch && req.method === 'GET') {
        const order = store.getById(decodeURIComponent(orderMatch[1]));
        if (!order) return sendJson(res, 404, { error: 'Order not found.' });
        return sendJson(res, 200, { order });
      }

      const statusMatch = pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
      if (statusMatch && req.method === 'PATCH') {
        const body = await readJsonBody(req);
        const nextStatus = typeof body?.status === 'string' ? body.status.trim().toLowerCase() : '';
        if (!VALID_KITCHEN_STATUSES.includes(nextStatus)) {
          return sendJson(res, 400, {
            error: `Invalid status. Expected one of: ${VALID_KITCHEN_STATUSES.join(', ')}`
          });
        }

        const updated = await store.updateStatus(decodeURIComponent(statusMatch[1]), nextStatus);
        if (!updated) return sendJson(res, 404, { error: 'Order not found.' });
        return sendJson(res, 200, { order: updated });
      }

      if (pathname === '/api/kitchen/stream' && req.method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive'
        });
        res.write(`event: snapshot\ndata: ${JSON.stringify({ orders: store.list() })}\n\n`);

        const heartbeat = setInterval(() => {
          res.write(': keepalive\n\n');
        }, 20000);

        const unsubscribe = store.subscribe(res);
        req.on('close', () => {
          clearInterval(heartbeat);
          unsubscribe();
        });
        return;
      }

      if (req.method === 'GET' || req.method === 'HEAD') {
        return await serveStatic(publicDir, pathname, res, req.method === 'HEAD');
      }

      return sendJson(res, 404, { error: 'Not found.' });
    } catch (err) {
      if (err instanceof OrderValidationError || err.name === 'PayloadError') {
        return sendJson(res, 400, { error: err.message });
      }
      if (err.squareErrors) {
        return sendJson(res, 502, {
          error: `Square API error: ${err.message}`,
          squareErrors: err.squareErrors
        });
      }
      console.error('Unhandled request error:', err);
      return sendJson(res, 500, { error: 'Internal server error.' });
    }
  });

  return { server, store, squareConfig };
}

async function serveStatic(publicDir, requestPath, res, headOnly) {
  let safeRelative = requestPath === '/' ? 'index.html' : requestPath.replace(/^\/+/, '');
  if (safeRelative === 'admin' || safeRelative === 'admin/') {
    safeRelative = 'admin.html';
  }
  const resolved = path.resolve(publicDir, safeRelative);

  if (!resolved.startsWith(publicDir + path.sep) && resolved !== publicDir) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }

  let filePath = resolved;
  try {
    const stat = await fs.stat(filePath);
    if (stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
  } catch {
    if (!path.extname(safeRelative)) {
      filePath = path.join(publicDir, 'index.html');
    } else {
      return sendJson(res, 404, { error: 'File not found.' });
    }
  }

  try {
    const content = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const headers = { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' };
    if (safeRelative === 'sw.js') {
      headers['Cache-Control'] = 'no-cache';
    }
    res.writeHead(200, headers);
    res.end(headOnly ? undefined : content);
  } catch {
    sendJson(res, 404, { error: 'File not found.' });
  }
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  const maxBytes = 256 * 1024;

  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > maxBytes) {
      const err = new Error('Request payload too large.');
      err.name = 'PayloadError';
      throw err;
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON request body.');
    err.name = 'PayloadError';
    throw err;
  }
}
