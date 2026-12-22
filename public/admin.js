const ADMIN_PIN_STORAGE_KEY = 'tbc_admin_pin';

const adminState = {
  pin: '',
  orders: [],
  sales: null,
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
  bindEvents();

  const savedPin = sessionStorage.getItem(ADMIN_PIN_STORAGE_KEY) || '';
  if (savedPin) {
    const ok = await attemptUnlock(savedPin, { silent: true });
    if (!ok) {
      lockDashboard();
    }
  } else {
    lockDashboard();
  }
}

function bindEvents() {
  el('pinLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const candidate = el('adminPinInput').value.trim();
    if (!candidate) {
      showPinError('Please enter your Kitchen PIN.');
      return;
    }
    await attemptUnlock(candidate);
  });

  el('pinKeypad').addEventListener('click', (e) => {
    const btn = e.target.closest('.pin-key');
    if (!btn) return;
    const input = el('adminPinInput');
    if (btn.dataset.key) {
      if (input.value.length < 12) {
        input.value += btn.dataset.key;
      }
    } else if (btn.dataset.action === 'clear') {
      input.value = '';
    } else if (btn.dataset.action === 'back') {
      input.value = input.value.slice(0, -1);
    }
    el('pinErrorBox').classList.add('hidden');
  });

  el('logoutAdminBtn').addEventListener('click', () => {
    lockDashboard();
    showToast('Kitchen Dashboard locked');
  });

  el('refreshAdminBtn').addEventListener('click', fetchAdminData);

  el('adminFilterBar').addEventListener('click', (e) => {
    const btn = e.target.closest('.admin-filter-btn');
    if (!btn) return;
    adminState.filter = btn.dataset.filter;
    document.querySelectorAll('.admin-filter-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderDashboard();
  });
}

function showPinError(message) {
  const errBox = el('pinErrorBox');
  errBox.textContent = message;
  errBox.classList.remove('hidden');
}

function lockDashboard() {
  if (adminState.eventSource) {
    adminState.eventSource.close();
    adminState.eventSource = null;
  }
  adminState.pin = '';
  adminState.orders = [];
  adminState.sales = null;
  sessionStorage.removeItem(ADMIN_PIN_STORAGE_KEY);

  el('adminPinInput').value = '';
  el('pinErrorBox').classList.add('hidden');
  el('adminPinScreen').classList.remove('hidden');
  el('adminDashboard').classList.add('hidden');
  el('sseStatusPill').classList.add('hidden');
  el('refreshAdminBtn').classList.add('hidden');
  el('logoutAdminBtn').classList.add('hidden');
}

function showUnlockedDashboard() {
  el('adminPinScreen').classList.add('hidden');
  el('adminDashboard').classList.remove('hidden');
  el('sseStatusPill').classList.remove('hidden');
  el('refreshAdminBtn').classList.remove('hidden');
  el('logoutAdminBtn').classList.remove('hidden');
}

async function attemptUnlock(candidatePin, { silent = false } = {}) {
  const submitBtn = el('pinSubmitBtn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Checking PIN…';

  try {
    const headers = { 'x-admin-pin': candidatePin };
    const [salesRes, ordersRes] = await Promise.all([
      fetch('/api/admin/sales', { headers }),
      fetch('/api/orders', { headers })
    ]);

    if (salesRes.status === 401 || ordersRes.status === 401) {
      if (!silent) showPinError('Incorrect Kitchen PIN. Please try again.');
      return false;
    }
    if (!salesRes.ok || !ordersRes.ok) {
      if (!silent) showPinError('Unable to reach server. Try again.');
      return false;
    }

    adminState.pin = candidatePin;
    sessionStorage.setItem(ADMIN_PIN_STORAGE_KEY, candidatePin);
    adminState.sales = await salesRes.json();
    const ordersJson = await ordersRes.json();
    adminState.orders = ordersJson.orders || [];

    showUnlockedDashboard();
    renderDashboard();
    connectSse();
    return true;
  } catch {
    if (!silent) showPinError('Network error. Check server connection.');
    return false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Unlock Kitchen Dashboard';
  }
}

async function fetchAdminData() {
  if (!adminState.pin) return;
  const headers = { 'x-admin-pin': adminState.pin };

  const [salesRes, ordersRes] = await Promise.all([
    fetch('/api/admin/sales', { headers }),
    fetch('/api/orders', { headers })
  ]);

  if (salesRes.status === 401 || ordersRes.status === 401) {
    lockDashboard();
    showPinError('Session expired or PIN changed. Enter PIN again.');
    return;
  }

  adminState.sales = await salesRes.json();
  const ordersData = await ordersRes.json();
  adminState.orders = ordersData.orders || [];
  renderDashboard();
}

async function refreshSalesSummary() {
  if (!adminState.pin) return;
  const res = await fetch('/api/admin/sales', {
    headers: { 'x-admin-pin': adminState.pin }
  });
  if (res.status === 401) {
    lockDashboard();
    return;
  }
  if (res.ok) {
    adminState.sales = await res.json();
    renderSalesCard();
  }
}

function connectSse() {
  if (adminState.eventSource) adminState.eventSource.close();
  const es = new EventSource(`/api/kitchen/stream?pin=${encodeURIComponent(adminState.pin)}`);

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
    refreshSalesSummary();
  });

  es.addEventListener('order_created', (e) => {
    const order = JSON.parse(e.data);
    upsertOrder(order);
    renderDashboard();
    refreshSalesSummary();
    showToast(`New Order #${order.ticketNumber}!`);
  });

  es.addEventListener('order_updated', (e) => {
    const order = JSON.parse(e.data);
    upsertOrder(order);
    renderDashboard();
    refreshSalesSummary();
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

function renderSalesCard() {
  const s = adminState.sales || {
    date: new Date().toLocaleDateString('en-CA'),
    totalOrders: 0,
    subtotalInr: 0,
    gstInr: 0,
    totalSalesInr: 0
  };

  el('adminSalesSummaryCard').innerHTML = `
    <div class="sales-hero-head">
      <div>
        <span class="drawer-eyebrow">STAFF EYES ONLY · ${escapeHtml(s.date)}</span>
        <h2>Today's Total Sales</h2>
      </div>
      <div class="sales-grand-val">${formatInr(s.totalSalesInr)}</div>
    </div>
    <div class="sales-metrics-grid">
      <div class="sales-metric">
        <span>Today's Orders</span>
        <strong>${s.totalOrders}</strong>
      </div>
      <div class="sales-metric">
        <span>Subtotal (excl. GST)</span>
        <strong>${formatInr(s.subtotalInr)}</strong>
      </div>
      <div class="sales-metric">
        <span>5% GST Collected</span>
        <strong>${formatInr(s.gstInr)}</strong>
      </div>
    </div>
  `;
}

function renderDashboard() {
  renderSalesCard();

  const orders = adminState.orders;
  const counts = { pending: 0, preparing: 0, ready: 0, completed: 0 };

  for (const o of orders) {
    const s = normalizeDisplayStatus(o.kitchenStatus);
    if (s in counts) counts[s] += 1;
  }

  el('adminStatsBar').innerHTML = `
    <div class="stat-card"><div class="stat-label">Pending</div><div class="stat-val">${counts.pending}</div></div>
    <div class="stat-card"><div class="stat-label">Preparing</div><div class="stat-val">${counts.preparing}</div></div>
    <div class="stat-card"><div class="stat-label">Ready</div><div class="stat-val">${counts.ready}</div></div>
    <div class="stat-card"><div class="stat-label">Completed</div><div class="stat-val">${counts.completed}</div></div>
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
        ${renderActionButtons(normStatus)}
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

function renderActionButtons(normStatus) {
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
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': adminState.pin
    },
    body: JSON.stringify({ status })
  });
  if (res.status === 401) {
    lockDashboard();
    showPinError('Session expired. Enter PIN again.');
    return;
  }
  if (!res.ok) {
    showToast('Failed to update status');
    return;
  }
  const data = await res.json();
  upsertOrder(data.order);
  renderDashboard();
  refreshSalesSummary();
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
