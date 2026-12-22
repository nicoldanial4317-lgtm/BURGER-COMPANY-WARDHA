import fs from 'node:fs/promises';
import path from 'node:path';

export const VALID_KITCHEN_STATUSES = [
  'pending',
  'new',
  'preparing',
  'ready',
  'completed',
  'served'
];

/**
 * Persists kitchen tickets and broadcasts live SSE events to connected Kitchen Dashboards.
 */
export class OrderStore {
  constructor({ persistFilePath = null } = {}) {
    this.persistFilePath = persistFilePath;
    this.orders = [];
    this.subscribers = new Set();
  }

  async init() {
    if (!this.persistFilePath) return;
    try {
      const raw = await fs.readFile(this.persistFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.orders = parsed;
      }
    } catch (err) {
      if (err.code !== 'ENOENT') {
        throw err;
      }
    }
  }

  list() {
    return [...this.orders];
  }

  getById(id) {
    return this.orders.find((o) => o.id === id) || null;
  }

  async add(orderRecord) {
    this.orders.unshift(orderRecord);
    if (this.orders.length > 150) {
      this.orders = this.orders.slice(0, 150);
    }
    await this.#persist();
    this.#broadcast('order_created', orderRecord);
    return orderRecord;
  }

  async updateStatus(id, kitchenStatus) {
    if (!VALID_KITCHEN_STATUSES.includes(kitchenStatus)) {
      return null;
    }
    const order = this.getById(id);
    if (!order) return null;

    order.kitchenStatus = kitchenStatus;
    order.updatedAt = new Date().toISOString();
    await this.#persist();
    this.#broadcast('order_updated', order);
    return order;
  }

  subscribe(res) {
    this.subscribers.add(res);
    return () => {
      this.subscribers.delete(res);
    };
  }

  #broadcast(eventName, payload) {
    const chunk = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of this.subscribers) {
      try {
        res.write(chunk);
      } catch {
        this.subscribers.delete(res);
      }
    }
  }

  async #persist() {
    if (!this.persistFilePath) return;
    await fs.mkdir(path.dirname(this.persistFilePath), { recursive: true });
    await fs.writeFile(this.persistFilePath, JSON.stringify(this.orders, null, 2), 'utf8');
  }
}
