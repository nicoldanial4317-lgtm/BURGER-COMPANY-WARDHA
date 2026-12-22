const adminState = {
  orders: [],
  filter: 'all',
  eventSource: null
};

const el = (id) => document.getElementById(id);

function formatInr(val) {
  const num = Number(val || 0);
  return Number.isInteger(num)
    ? `₹${num.toLocaleString('en-IN')}`
    : `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function showToast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2400);
}

async function init() {
  el('refreshAdminBtn').addEventListener('click', fetchOrders);
  el('adminFilterBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.admin-filter-btn');
    if (!btn) return;
    adminState.filter = btn.dataset.filter;
    document.querySelectorAll('.admin-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderDashboard();
  });

  await fetchOrders();
  connectSse();
}

async function fetchOrders() {
  const res = await fetch('/api/orders');
  const data = await res.json();
  adminState.orders = data.orders || [];
  renderDashboard();
}

function connectSse() {
  if (adminState.eventSource) adminState.eventSource.close();
  const es = new EventSource('/api/kitchen/stream');

  es.onopen = () => {
    el('sseStatusPill').textContent = '● Live Sync';
  };
  es.onerror = () => {
    el('sseStatusPill').textContent = '○ Reconnecting…';
  };

  es.addEventListener('snapshot', (e) => {
    const data = JSON.parse(e.data);
    adminState.orders = data.orders || [];
    renderDashboard();
  });

  es.addEventListener('order_created', (e) => {
    const order = JSON.parse(e.data);
    upsertOrder(order);
    renderDashboard();
    showToast(`New Order #${order.ticketNumber}!`);
  });

  es.addEventListener('order_updated', (e) => {
    const order = JSON.parse(e.data);
    upsertOrder(order);
    renderDashboard();
  });

  adminState.eventSource = es;
}

function upsertOrder(order) {
  const idx = adminState.orders.findIndex((o) => o.id === order.id);
  if (idx >= 0) adminState.orders[idx] = order;
  else adminState.orders.unshift(order);
}

function normalizeDisplayStatus(status) {
  if (status === 'new') return 'pending';
  if (status === 'served') return 'completed';
  return status;
}

function renderDashboard() {
  const orders = adminState.orders;
  const counts = { pending: 0, preparing: 0, ready: 0, completed: 0 };
  let revenue = 0;

  for (const o of orders) {
    const s = normalizeDisplayStatus(o.kitchenStatus);
    if (s in counts) counts[s] += 1;
    revenue += Number(o.pricing?.totalInr || 0);
  }

  el('adminStatsBar').innerHTML = `
    <div class="stat-card"><div class="stat-label">Pending</div><div class="stat-val">${counts.pending}</div></div>
    <div class="stat-card"><div class="stat-label">Preparing</div><div class="stat-val">${counts.preparing}</div></div>
    <div class="stat-card"><div class="stat-label">Ready</div><div class="stat-val">${counts.ready}</div></div>
    <div class="stat-card"><div class="stat-label">Completed</div><div class="stat-val">${counts.completed}</div></div>
    <div class="stat-card"><div class="stat-label">Total Sales</div><div class="stat-val">${formatInr(revenue)}</div></div>
  `;

  const filtered = adminState.filter === 'all'
    ? orders
    : orders.filter((o) => normalizeDisplayStatus(o.kitchenStatus) === adminState.filter);

  const grid = el('adminOrdersGrid');
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-menu-state" style="grid-column:1/-1">No orders in "${escapeHtml(adminState.filter)}" right now.</div>`;
    return;
  }

  grid.innerHTML = '';
  for (const order of filtered) {
    const normStatus = normalizeDisplayStatus(order.kitchenStatus);
    const modeLabel = order.orderMode === 'dine_in'
      ? `Table ${order.tableNumber || '?'}`
      : 'Takeaway';
    const timeStr = new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const card = document.createElement('article');
    card.className = 'admin-order-card';

    card.innerHTML = `
      <div class="admin-card-head">
        <div>
          <div class="ticket-title">#${escapeHtml(order.ticketNumber)} · ${escapeHtml(modeLabel)}</div>
          <div class="ticket-sub">${escapeHtml(order.guestName)} · ${timeStr} · <strong>${formatInr(order.pricing?.totalInr)}</strong></div>
        </div>
        <span class="status-pill status-${normStatus}">${escapeHtml(normStatus)}</span>
      </div>

      <div class="admin-items-list">
        ${renderOrderItemsHtml(order)}
      </div>

      ${order.orderNote ? `<div class="admin-item-row" style="border:1px dashed var(--tbc-yellow)"><strong>Order Note:</strong> ${escapeHtml(order.orderNote)}</div>` : ''}

      <div class="admin-actions-row">
        ${renderActionButtons(order.id, normStatus)}
      </div>
    `;

    card.querySelectorAll('[data-next-status]').forEach((btn) => {
      btn.addEventListener('click', () => updateStatus(order.id, btn.dataset.nextStatus));
    });

    grid.appendChild(card);
  }
}

function renderOrderItemsHtml(order) {
  const parts = [];

  if (Array.isArray(order.items) && order.items.length > 0) {
    for (const item of order.items) {
      const mods = [];
      if (item.combo) mods.push(item.comboName || 'Meal Combo');
      if (Array.isArray(item.addons)) mods.push(...item.addons.map((a) => a.name));
      if (Array.isArray(item.extraToppings)) mods.push(...item.extraToppings.map((t) => t.name));
      if (item.spiceLevel) mods.push(`Spice: ${item.spiceLevel}`);
      if (item.notes) mods.push(`Note: "${item.notes}"`);

      parts.push(`
        <div class="admin-item-row">
          <div><strong>${item.quantity}× ${escapeHtml(item.name)}</strong> — ${formatInr(item.lineTotalInr)}</div>
          ${mods.length ? `<div class="admin-item-mods">${escapeHtml(mods.join(' · '))}</div>` : ''}
        </div>
      `);
    }
  }

  if (Array.isArray(order.burgers) && order.burgers.length > 0) {
    for (const b of order.burgers) {
      parts.push(`
        <div class="admin-item-row">
          <div><strong>${b.quantity}× ${escapeHtml(b.title)}</strong> — ${formatInr(b.lineTotalInr)}</div>
          <div class="admin-item-mods">${b.kitchenLayers.map((l) => (l.qty > 1 ? `${l.qty}× ${escapeHtml(l.label)}` : escapeHtml(l.label))).join(' → ')}</div>
        </div>
      `);
    }
  }

  if (Array.isArray(order.upsells) && order.upsells.length > 0) {
    for (const u of order.upsells) {
      parts.push(`
        <div class="admin-item-row">
          <div><strong>${u.quantity}× ${escapeHtml(u.name)}</strong> — ${formatInr(u.lineTotalInr)}</div>
        </div>
      `);
    }
  }

  return parts.join('');
}

function renderActionButtons(orderId, normStatus) {
  if (normStatus === 'pending') {
    return `<button type="button" class="tbc-btn tbc-btn-yellow full-width" data-next-status="preparing">Start Preparing</button>`;
  }
  if (normStatus === 'preparing') {
    return `<button type="button" class="tbc-btn tbc-btn-yellow full-width" data-next-status="ready">Mark Ready</button>`;
  }
  if (normStatus === 'ready') {
    return `<button type="button" class="tbc-btn tbc-btn-yellow full-width" data-next-status="completed">Mark Completed</button>`;
  }
  return `<button type="button" class="tbc-btn tbc-btn-dark full-width" data-next-status="preparing">Re-open Order</button>`;
}

async function updateStatus(orderId, status) {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status })
  });
  if (!res.ok) {
    showToast('Failed to update status');
    return;
  }
  const data = await res.json();
  upsertOrder(data.order);
  renderDashboard();
  showToast(`Order #${data.order.ticketNumber} → ${status}`);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

init();
