const STORAGE_KEY = 'tbc_wardha_cart_v1';

const state = {
  menu: null,
  dietFilter: 'all', // 'all' | 'veg' | 'nonveg'
  searchQuery: '',
  activeCategoryId: '',
  orderMode: 'dine_in', // 'dine_in' | 'takeaway'
  tableNumber: '',
  guestName: '',
  orderNote: '',
  cart: [],
  sheetItem: null,
  sheetCategory: null,
  sheetDraft: null,
  deferredInstallPrompt: null,
  lastConfirmedOrder: null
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
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2500);
}

async function init() {
  parseQrTableParam();
  loadSavedCart();
  registerServiceWorker();
  setupPwaInstallPrompt();
  bindEvents();
  setup3dParallax();

  await loadAndRenderMenu();
}

async function loadAndRenderMenu() {
  const container = el('menuSectionsContainer');
  try {
    const res = await fetch('/api/menu', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !Array.isArray(data?.categories)) {
      throw new Error(data?.error || 'Menu data unavailable.');
    }

    state.menu = data;
    state.activeCategoryId = state.menu.categories[0]?.id || '';

    renderCategoryStrip();
    renderCategoryPills();
    renderMenuSections();
    renderCartState();
  } catch (err) {
    container.innerHTML = `
      <div class="empty-menu-state">
        <p style="margin:0 0 12px">Unable to load menu (${escapeHtml(err.message)}). Make sure the server is running.</p>
        <button type="button" id="retryMenuBtn" class="tbc-btn tbc-btn-yellow">Retry Loading Menu</button>
      </div>
    `;
    const retryBtn = document.getElementById('retryMenuBtn');
    if (retryBtn) retryBtn.addEventListener('click', loadAndRenderMenu);
  }
}

function parseQrTableParam() {
  const params = new URLSearchParams(window.location.search);
  const table = (params.get('table') || params.get('t') || '').trim();
  if (table) {
    state.orderMode = 'dine_in';
    state.tableNumber = table.slice(0, 16);
  }
}

function loadSavedCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.cart)) {
      state.cart = parsed.cart.filter(
        (item) => item && typeof item.itemId === 'string' && Number.isFinite(Number(item.unitPriceInr)) && Number.isInteger(item.quantity) && item.quantity > 0
      );
    }
    if (!state.tableNumber && parsed.tableNumber) state.tableNumber = String(parsed.tableNumber);
    if (parsed.guestName) state.guestName = String(parsed.guestName);
    if (parsed.orderMode === 'takeaway' && !new URLSearchParams(window.location.search).get('table')) {
      state.orderMode = 'takeaway';
    }
  } catch {
    state.cart = [];
  }
}

function saveCartState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      cart: state.cart,
      tableNumber: state.tableNumber,
      guestName: state.guestName,
      orderMode: state.orderMode
    }));
  } catch {
    // ignore quota issues
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  let hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      loadAndRenderMenu();
    }
    hadController = true;
  });
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .then((reg) => reg.update().catch(() => undefined))
    .catch(() => undefined);
}

function setupPwaInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    el('installPwaBtn').classList.remove('hidden');
  });

  el('installPwaBtn').addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    el('installPwaBtn').classList.add('hidden');
  });
}

function bindEvents() {
  el('qrTableBadge').addEventListener('click', openCheckoutDrawer);
  el('openCartDrawerBtn').addEventListener('click', openCheckoutDrawer);
  el('closeCheckoutBtn').addEventListener('click', closeCheckoutDrawer);

  if (el('headerCartBtn')) {
    el('headerCartBtn').addEventListener('click', openCheckoutDrawer);
  }
  if (el('headerTrackOrderBtn')) {
    el('headerTrackOrderBtn').addEventListener('click', openCheckoutDrawer);
  }
  if (el('headerOrderOnlineBtn')) {
    el('headerOrderOnlineBtn').addEventListener('click', () => {
      if (state.cart.length > 0) {
        openCheckoutDrawer();
      } else {
        const catalog = el('menuCatalog');
        if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
  if (el('headerSearchBtn')) {
    el('headerSearchBtn').addEventListener('click', () => {
      const catalog = el('menuCatalog');
      if (catalog) catalog.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => el('menuSearchInput')?.focus(), 250);
    });
  }
  if (el('heroWhatsappBtn')) {
    el('heroWhatsappBtn').addEventListener('click', () => {
      if (state.cart.length > 0 && state.guestName.trim() && (state.orderMode === 'takeaway' || state.tableNumber.trim())) {
        sendOrderOnWhatsapp();
      } else {
        const phone = state.menu?.store?.whatsappPhone || '919366585338';
        window.open(`https://wa.me/${phone}`, '_blank', 'noopener');
      }
    });
  }
  if (el('heroBestSellerBtn')) {
    el('heroBestSellerBtn').addEventListener('click', () => {
      const volcanoCat = state.menu?.categories?.find((c) => c.id === 'cheese-volcano');
      const texasItem = volcanoCat?.items?.find((i) => i.id === 'texas-cheese-volcano');
      if (volcanoCat && texasItem) {
        openCustomizerSheet(texasItem, volcanoCat);
      } else {
        scrollToCategory('cheese-volcano');
      }
    });
  }
  document.querySelectorAll('[data-nav-cat]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToCategory(link.dataset.navCat);
    });
  });

  el('menuSearchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    renderMenuSections();
  });

  document.querySelectorAll('.diet-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.dietFilter = btn.dataset.diet;
      document.querySelectorAll('.diet-pill').forEach((b) => b.classList.toggle('active', b === btn));
      renderMenuSections();
    });
  });

  el('closeSheetBtn').addEventListener('click', closeCustomizerSheet);
  el('customizerBackdrop').addEventListener('click', (e) => {
    if (e.target === el('customizerBackdrop')) closeCustomizerSheet();
  });
  el('checkoutBackdrop').addEventListener('click', (e) => {
    if (e.target === el('checkoutBackdrop')) closeCheckoutDrawer();
  });

  el('sheetQtyDec').addEventListener('click', () => {
    if (!state.sheetDraft) return;
    state.sheetDraft.quantity = Math.max(1, state.sheetDraft.quantity - 1);
    updateSheetFooterPrice();
  });

  el('sheetQtyInc').addEventListener('click', () => {
    if (!state.sheetDraft) return;
    state.sheetDraft.quantity = Math.min(20, state.sheetDraft.quantity + 1);
    updateSheetFooterPrice();
  });

  el('sheetAddToCartBtn').addEventListener('click', addSheetItemToCart);

  el('checkoutModeDineIn').addEventListener('click', () => setOrderMode('dine_in'));
  el('checkoutModeTakeaway').addEventListener('click', () => setOrderMode('takeaway'));

  el('checkoutNameInput').addEventListener('input', (e) => {
    state.guestName = e.target.value;
    saveCartState();
  });
  el('checkoutTableInput').addEventListener('input', (e) => {
    state.tableNumber = e.target.value;
    renderTableBadge();
    saveCartState();
  });
  el('checkoutNotesInput').addEventListener('input', (e) => {
    state.orderNote = e.target.value;
  });

  el('placeServerOrderBtn').addEventListener('click', placeOrderToServer);
  el('sendWhatsappOrderBtn').addEventListener('click', sendOrderOnWhatsapp);
}

/* ==================== 3D PARALLAX & SCROLL DEPTH ==================== */
function setup3dParallax() {
  const hero3d = el('hero3dCard');
  if (hero3d) {
    const updateTilt = (clientX, clientY) => {
      const rect = hero3d.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
      hero3d.style.setProperty('--rx', `${(-ny * 10).toFixed(2)}deg`);
      hero3d.style.setProperty('--ry', `${(nx * 12).toFixed(2)}deg`);
    };
    hero3d.addEventListener('pointermove', (e) => updateTilt(e.clientX, e.clientY));
    hero3d.addEventListener('pointerleave', () => {
      hero3d.style.setProperty('--rx', '0deg');
      hero3d.style.setProperty('--ry', '0deg');
    });
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking || !hero3d) return;
    ticking = true;
    requestAnimationFrame(() => {
      const offset = Math.min(28, window.scrollY * 0.12);
      hero3d.style.setProperty('--scroll-offset', `${offset.toFixed(1)}px`);
      ticking = false;
    });
  }, { passive: true });
}

/* ==================== MENU RENDERING ==================== */
const PNG_IMAGE_BY_ITEM_ID = {
  'veg-rockstar': '/images/veg-burger.png',
  'veg-snacker': '/images/veg-burger.png',
  'veg-makhani': '/images/veg-burger.png',
  'punjabi-gabru': '/images/veg-burger.png',
  'mexican-marvel': '/images/veg-burger.png',
  'veg-mighty-cheese': '/images/volcano-burger.png',
  'tandoori-paneer': '/images/tandoori-paneer.png',
  'korean-king': '/images/korean-king.png',

  'texas-cheese-volcano': '/images/volcano-burger.png',
  'fiery-cheese-volcano': '/images/volcano-burger.png',

  'crispy-chicken': '/images/nonveg-burger.png',
  'butter-chicken-burger': '/images/nonveg-burger.png',
  'fried-chicken-snacker': '/images/nonveg-burger.png',
  'korean-bbq-chicken': '/images/korean-king.png',
  'tandoori-grilled-chicken': '/images/nonveg-burger.png',
  'chicken-mighty-cheese': '/images/nonveg-burger.png',

  'mr-crunchos': '/images/crunchos.png',
  'cheese-chicken-crunchos': '/images/crunchos.png',

  'margherita-pizza': '/images/pizza.png',
  'veg-overloaded-pizza': '/images/pizza.png',
  'peppy-paneer-pizza': '/images/pizza.png',
  'cheesy-chicken-pizza': '/images/pizza.png',
  'tandoori-chicken-pizza': '/images/pizza.png',

  'salted-fries': '/images/fries.png',
  'peri-peri-fries': '/images/fries.png',
  'tbc-cheese-loaded-fries': '/images/fries.png',

  'pizza-pockets': '/images/appetizers.png',
  'cheese-garlic-breads': '/images/appetizers.png',
  'chicken-nuggets': '/images/appetizers.png',
  'onion-rings': '/images/appetizers.png',

  'chicken-popcorn': '/images/fried-chicken.png',
  'chicken-strips': '/images/fried-chicken.png',
  'wings-peri-peri': '/images/fried-chicken.png',
  'wings-korean-bbq': '/images/fried-chicken.png'
};

const PNG_IMAGE_BY_CATEGORY_ID = {
  'veg-burgers': '/images/veg-burger.png',
  'cheese-volcano': '/images/volcano-burger.png',
  'nonveg-burgers': '/images/nonveg-burger.png',
  'crunchos': '/images/crunchos.png',
  'pizzas': '/images/pizza.png',
  'fries': '/images/fries.png',
  'appetizers': '/images/appetizers.png',
  'fried-chicken': '/images/fried-chicken.png'
};

const SVG_FALLBACK_BY_CATEGORY_ID = {
  'veg-burgers': '/images/veg-burger.svg',
  'cheese-volcano': '/images/volcano-burger.svg',
  'nonveg-burgers': '/images/nonveg-burger.svg',
  'crunchos': '/images/crunchos.svg',
  'pizzas': '/images/pizza.svg',
  'fries': '/images/fries.svg',
  'appetizers': '/images/appetizers.svg',
  'fried-chicken': '/images/fried-chicken.svg',
  'pastas': '/images/pasta.svg',
  'sandwiches': '/images/sandwich.svg',
  'momos': '/images/momos.svg',
  'coolers': '/images/coolers.svg',
  'injectors': '/images/injectors.svg',
  'cold-coffee': '/images/cold-coffee.svg',
  'milkshakes': '/images/milkshakes.svg',
  'desserts': '/images/desserts.svg',
  'hot-beverages': '/images/hot-coffee.svg'
};

function resolveDishImage(item, cat) {
  const fallback =
    (item && item.fallbackImage) ||
    (cat && cat.fallbackImage) ||
    (cat && SVG_FALLBACK_BY_CATEGORY_ID[cat.id]) ||
    '/images/veg-burger.svg';
  const mappedPng =
    (item && PNG_IMAGE_BY_ITEM_ID[item.id]) ||
    (item && item.image) ||
    (cat && PNG_IMAGE_BY_CATEGORY_ID[cat.id]) ||
    (cat && cat.image) ||
    null;
  return {
    src: mappedPng || fallback,
    fallback
  };
}

function attachImageFallback(imgEl) {
  if (!imgEl) return;
  imgEl.onerror = () => {
    const fallback = imgEl.dataset.fallback;
    imgEl.onerror = null;
    if (fallback && imgEl.getAttribute('src') !== fallback) {
      imgEl.src = fallback;
    }
  };
}

function renderCategoryStrip() {
  const strip = el('category3dStrip');
  strip.innerHTML = '';

  for (const cat of state.menu.categories) {
    const { src, fallback } = resolveDishImage(null, cat);
    const isHotCat = HOT_STEAM_CATEGORIES.has(cat.id);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `cat-3d-card${cat.id === state.activeCategoryId ? ' active' : ''}`;
    card.dataset.cat = cat.id;
    card.innerHTML = `
      <div class="dish-3d-wrap${isHotCat ? ' is-hot-dish' : ''}">
        <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallback)}" alt="${escapeHtml(cat.name)}" class="dish-3d-img cat-3d-img" loading="lazy" />
      </div>
      <div class="cat-3d-title">${escapeHtml(cat.name)}</div>
      <div class="cat-3d-count">${cat.items.length} items</div>
    `;
    attachImageFallback(card.querySelector('.dish-3d-img'));
    card.addEventListener('click', () => scrollToCategory(cat.id));
    strip.appendChild(card);
  }
}

function renderCategoryPills() {
  const nav = el('categoryPillsNav');
  nav.innerHTML = '';

  for (const cat of state.menu.categories) {
    const { src, fallback } = resolveDishImage(null, cat);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-nav-pill${cat.id === state.activeCategoryId ? ' active' : ''}`;
    btn.dataset.cat = cat.id;
    btn.innerHTML = `
      <span class="cat-pill-thumb-wrap">
        <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallback)}" alt="" class="cat-pill-icon" loading="lazy" />
      </span>
      <span class="cat-pill-label">${escapeHtml(cat.name)}</span>
    `;
    attachImageFallback(btn.querySelector('.cat-pill-icon'));
    btn.addEventListener('click', () => scrollToCategory(cat.id));
    nav.appendChild(btn);
  }
}

function scrollToCategory(catId) {
  state.activeCategoryId = catId;
  document.querySelectorAll('.cat-nav-pill').forEach((p) => {
    const isActive = p.dataset.cat === catId;
    p.classList.toggle('active', isActive);
    if (isActive) {
      p.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  });
  document.querySelectorAll('.cat-3d-card').forEach((c) => {
    c.classList.toggle('active', c.dataset.cat === catId);
  });
  const target = document.getElementById(`cat-${catId}`);
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function itemMatchesFilter(item) {
  if (state.dietFilter === 'veg') {
    const hasVeg = item.variants ? item.variants.some((v) => v.veg !== false && (v.veg === true || item.veg)) : item.veg;
    if (!hasVeg) return false;
  } else if (state.dietFilter === 'nonveg') {
    const hasNonVeg = item.variants ? item.variants.some((v) => v.veg === false || !item.veg) : !item.veg;
    if (!hasNonVeg) return false;
  }

  if (state.searchQuery) {
    const hay = `${item.name} ${item.description} ${item.tag || ''}`.toLowerCase();
    if (!hay.includes(state.searchQuery)) return false;
  }
  return true;
}

const HOT_STEAM_CATEGORIES = new Set([
  'veg-burgers',
  'cheese-volcano',
  'nonveg-burgers',
  'crunchos',
  'pizzas',
  'fries',
  'appetizers',
  'fried-chicken',
  'pastas',
  'sandwiches',
  'momos',
  'hot-beverages'
]);

function renderMenuSections() {
  const container = el('menuSectionsContainer');
  container.innerHTML = '';
  let totalVisible = 0;

  for (const cat of state.menu.categories) {
    const visibleItems = cat.items.filter(itemMatchesFilter);
    if (visibleItems.length === 0) continue;
    totalVisible += visibleItems.length;
    const isHotCategory = HOT_STEAM_CATEGORIES.has(cat.id);

    const section = document.createElement('section');
    section.className = 'menu-category-section';
    section.id = `cat-${cat.id}`;

    section.innerHTML = `
      <div class="menu-cat-banner">
        <div>
          <h3>${escapeHtml(cat.name)}</h3>
          <p>${escapeHtml(cat.subtitle)}</p>
        </div>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'menu-items-grid';

    visibleItems.forEach((item, idx) => {
      const card = document.createElement('article');
      const tagLower = (item.tag || '').toLowerCase();
      const isHotTag = tagLower === 'bestseller' || tagLower === 'trending';
      card.className = `food-card${isHotTag ? ' is-featured-card' : ''}`;
      const priceLabel = item.variants
        ? `${formatInr(item.variants[0].priceInr)} – ${formatInr(item.variants[item.variants.length - 1].priceInr)}`
        : formatInr(item.priceInr);

      const tagBadgeText = tagLower === 'bestseller'
        ? `★ ${item.tag}`
        : tagLower === 'trending'
          ? `🔥 ${item.tag}`
          : item.tag;

      const { src, fallback } = resolveDishImage(item, cat);
      const floatDelay = `${-((idx % 5) * 0.75).toFixed(2)}s`;

      card.innerHTML = `
        <div class="food-card-visual">
          <div class="dish-3d-wrap${isHotCategory ? ' is-hot-dish' : ''}">
            <img src="${escapeHtml(src)}" data-fallback="${escapeHtml(fallback)}" alt="${escapeHtml(item.name)}" class="dish-3d-img food-cutout-img" style="animation-delay:${floatDelay}" loading="lazy" />
          </div>
        </div>
        <div class="food-card-info">
          <div class="food-card-meta">
            <span class="veg-indicator${item.veg ? '' : ' is-nonveg'}" title="${item.veg ? 'Veg' : 'Non-Veg'}" aria-label="${item.veg ? 'Vegetarian' : 'Non-Vegetarian'}"></span>
            <span class="diet-word ${item.veg ? 'is-veg' : 'is-nonveg'}">${item.veg ? 'VEG' : 'NON-VEG'}</span>
            ${item.tag ? `<span class="food-tag${isHotTag ? ' is-hot' : ''}">${escapeHtml(tagBadgeText)}</span>` : ''}
          </div>
          <h4 class="food-name">${escapeHtml(item.name)}</h4>
          <p class="food-desc">${escapeHtml(item.description)}</p>
          <div class="food-card-bottom">
            <span class="food-price">${priceLabel}</span>
            <button type="button" class="food-add-pill">+ ADD</button>
          </div>
        </div>
      `;
      attachImageFallback(card.querySelector('.dish-3d-img'));

      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        card.style.setProperty('--rx', `${(-ny * 4.5).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(nx * 5).toFixed(2)}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });

      card.addEventListener('click', () => openCustomizerSheet(item, cat));
      grid.appendChild(card);
    });

    section.appendChild(grid);
    container.appendChild(section);
  }

  if (totalVisible === 0) {
    container.innerHTML = `<div class="empty-menu-state">No menu items matched "${escapeHtml(state.searchQuery)}". Try clearing search or filters.</div>`;
  }
}

/* ==================== BOTTOM-SHEET CUSTOMIZER ==================== */
function openCustomizerSheet(item, cat) {
  state.sheetItem = item;
  state.sheetCategory = cat;
  state.sheetDraft = {
    variantId: item.variants ? item.variants[0].id : null,
    addons: [],
    combo: false,
    spiceLevel: ['burger', 'crunchos', 'pizza', 'pasta', 'sandwich', 'fries', 'fried-chicken', 'momos'].includes(cat.customizerType)
      ? 'Medium'
      : null,
    extraToppings: [],
    notes: '',
    quantity: 1
  };

  const sheetImg = el('sheetItemImage');
  const { src, fallback } = resolveDishImage(item, cat);
  sheetImg.dataset.fallback = fallback;
  attachImageFallback(sheetImg);
  sheetImg.src = src;
  sheetImg.alt = item.name;
  el('sheetCategoryName').textContent = cat.name;
  el('sheetItemTitle').textContent = item.name;
  el('sheetItemDesc').textContent = item.description;

  const badge = el('sheetDietBadge');
  badge.classList.toggle('is-nonveg', !item.veg);

  renderSheetBody();
  updateSheetFooterPrice();
  el('customizerBackdrop').classList.remove('hidden');
}

function closeCustomizerSheet() {
  el('customizerBackdrop').classList.add('hidden');
  state.sheetItem = null;
}

function renderSheetBody() {
  const body = el('sheetBody');
  body.innerHTML = '';
  const item = state.sheetItem;
  const type = state.sheetCategory.customizerType;
  const cust = state.menu.customizations;

  // 1. Variants (Sizes / Veg-Chicken / Pieces)
  if (Array.isArray(item.variants) && item.variants.length > 0) {
    const grp = document.createElement('div');
    grp.className = 'custom-group';
    grp.innerHTML = `<div class="custom-group-title">Choose Size / Option <span>Required</span></div>`;
    const chips = document.createElement('div');
    chips.className = 'option-chips';

    for (const v of item.variants) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-chip${state.sheetDraft.variantId === v.id ? ' selected' : ''}`;
      btn.textContent = `${v.label} · ${formatInr(v.priceInr)}`;
      btn.addEventListener('click', () => {
        state.sheetDraft.variantId = v.id;
        renderSheetBody();
        updateSheetFooterPrice();
      });
      chips.appendChild(btn);
    }
    grp.appendChild(chips);
    body.appendChild(grp);
  }

  // 2. Make It a Meal Combo (+₹99)
  if (cust.combo.appliesTo.includes(type)) {
    const comboBtn = document.createElement('button');
    comboBtn.type = 'button';
    comboBtn.className = `combo-banner-btn${state.sheetDraft.combo ? ' selected' : ''}`;
    comboBtn.innerHTML = `
      <div>
        <strong>🍟🥤 ${escapeHtml(cust.combo.name)}</strong>
        <div style="font-size:0.76rem;color:#d4d4d4;margin-top:2px">Add hot fries &amp; chilled Pepsi with your order</div>
      </div>
      <strong style="color:var(--tbc-yellow)">+${formatInr(cust.combo.priceInr)}</strong>
    `;
    comboBtn.addEventListener('click', () => {
      state.sheetDraft.combo = !state.sheetDraft.combo;
      renderSheetBody();
      updateSheetFooterPrice();
    });
    body.appendChild(comboBtn);
  }

  // 3. Add-ons (Cheese Slice +₹20, Dips +₹30, Whipped Cream +₹29)
  const applicableAddons = cust.addons.filter((a) => a.appliesTo.includes(type));
  if (applicableAddons.length > 0) {
    const grp = document.createElement('div');
    grp.className = 'custom-group';
    grp.innerHTML = `<div class="custom-group-title">Add-ons &amp; Dips <span>Optional</span></div>`;
    const chips = document.createElement('div');
    chips.className = 'option-chips';

    for (const addon of applicableAddons) {
      const selected = state.sheetDraft.addons.includes(addon.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-chip${selected ? ' selected' : ''}`;
      btn.textContent = `${selected ? '✓ ' : '+ '}${addon.name} (+${formatInr(addon.priceInr)})`;
      btn.addEventListener('click', () => {
        toggleInArray(state.sheetDraft.addons, addon.id);
        renderSheetBody();
        updateSheetFooterPrice();
      });
      chips.appendChild(btn);
    }
    grp.appendChild(chips);
    body.appendChild(grp);
  }

  // 4. Spice Level
  if (state.sheetDraft.spiceLevel !== null) {
    const grp = document.createElement('div');
    grp.className = 'custom-group';
    grp.innerHTML = `<div class="custom-group-title">Spice Level <span>Pick 1</span></div>`;
    const chips = document.createElement('div');
    chips.className = 'option-chips';

    for (const level of cust.spiceLevels) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-chip${state.sheetDraft.spiceLevel === level ? ' selected' : ''}`;
      btn.textContent = level === 'Fiery' ? '🌶️ Fiery' : level;
      btn.addEventListener('click', () => {
        state.sheetDraft.spiceLevel = level;
        renderSheetBody();
      });
      chips.appendChild(btn);
    }
    grp.appendChild(chips);
    body.appendChild(grp);
  }

  // 5. Extra Toppings (Pizza / Burger / Sandwich / Fries / Pasta)
  const applicableToppings = cust.extraToppings.filter((t) => t.appliesTo.includes(type));
  if (applicableToppings.length > 0) {
    const grp = document.createElement('div');
    grp.className = 'custom-group';
    grp.innerHTML = `<div class="custom-group-title">Extra Toppings <span>Optional</span></div>`;
    const chips = document.createElement('div');
    chips.className = 'option-chips';

    for (const top of applicableToppings) {
      const selected = state.sheetDraft.extraToppings.includes(top.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt-chip${selected ? ' selected' : ''}`;
      btn.textContent = `${selected ? '✓ ' : '+ '}${top.name} (+${formatInr(top.priceInr)})`;
      btn.addEventListener('click', () => {
        toggleInArray(state.sheetDraft.extraToppings, top.id);
        renderSheetBody();
        updateSheetFooterPrice();
      });
      chips.appendChild(btn);
    }
    grp.appendChild(chips);
    body.appendChild(grp);
  }

  // 6. Special Kitchen Notes
  const notesGrp = document.createElement('div');
  notesGrp.className = 'custom-group';
  notesGrp.innerHTML = `<div class="custom-group-title">Special Notes <span>Optional</span></div>`;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'sheet-notes-input';
  input.maxLength = 140;
  input.placeholder = 'e.g. Less spicy, no onion, extra crispy…';
  input.value = state.sheetDraft.notes;
  input.addEventListener('input', (e) => {
    state.sheetDraft.notes = e.target.value;
  });
  notesGrp.appendChild(input);
  body.appendChild(notesGrp);
}

function computeDraftUnitPrice() {
  const item = state.sheetItem;
  const cust = state.menu.customizations;
  let base = item.priceInr;
  if (item.variants && state.sheetDraft.variantId) {
    const v = item.variants.find((x) => x.id === state.sheetDraft.variantId);
    if (v) base = v.priceInr;
  }
  const addonsSum = state.sheetDraft.addons.reduce((s, id) => {
    const a = cust.addons.find((x) => x.id === id);
    return s + (a ? a.priceInr : 0);
  }, 0);
  const topsSum = state.sheetDraft.extraToppings.reduce((s, id) => {
    const t = cust.extraToppings.find((x) => x.id === id);
    return s + (t ? t.priceInr : 0);
  }, 0);
  const comboSum = state.sheetDraft.combo ? cust.combo.priceInr : 0;
  return base + addonsSum + topsSum + comboSum;
}

function updateSheetFooterPrice() {
  const unit = computeDraftUnitPrice();
  const qty = state.sheetDraft.quantity;
  el('sheetQtyVal').textContent = String(qty);
  el('sheetLivePrice').textContent = formatInr(unit * qty);
}

function addSheetItemToCart() {
  const item = state.sheetItem;
  const cust = state.menu.customizations;
  const variant = item.variants ? item.variants.find((v) => v.id === state.sheetDraft.variantId) : null;

  const entry = {
    cartKey: `${item.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    itemId: item.id,
    name: variant ? `${item.name} (${variant.label})` : item.name,
    variantId: variant ? variant.id : null,
    addons: [...state.sheetDraft.addons],
    addonLabels: state.sheetDraft.addons.map((id) => cust.addons.find((a) => a.id === id)?.name).filter(Boolean),
    combo: state.sheetDraft.combo,
    spiceLevel: state.sheetDraft.spiceLevel,
    extraToppings: [...state.sheetDraft.extraToppings],
    toppingLabels: state.sheetDraft.extraToppings.map((id) => cust.extraToppings.find((t) => t.id === id)?.name).filter(Boolean),
    notes: state.sheetDraft.notes.trim(),
    quantity: state.sheetDraft.quantity,
    unitPriceInr: computeDraftUnitPrice()
  };

  state.cart.push(entry);
  saveCartState();
  renderCartState();
  closeCustomizerSheet();
  showToast(`Added ${entry.quantity}× ${entry.name}`);
}

/* ==================== CART, GST & CHECKOUT ==================== */
function computeCartPricing() {
  const subtotalInr = state.cart.reduce((s, item) => s + item.unitPriceInr * item.quantity, 0);
  const gstInr = Math.round(subtotalInr * 5) / 100;
  const grandTotalInr = Math.round((subtotalInr + gstInr) * 100) / 100;
  const totalQty = state.cart.reduce((s, item) => s + item.quantity, 0);
  return { subtotalInr, gstInr, grandTotalInr, totalQty };
}

function renderTableBadge() {
  const textEl = el('qrTableBadgeText');
  if (!textEl) return;
  if (state.orderMode === 'takeaway') {
    textEl.textContent = 'Takeaway Order';
  } else if (state.tableNumber.trim()) {
    textEl.textContent = `Table ${state.tableNumber.trim()}`;
  } else {
    textEl.textContent = 'Wardha • Shastri Chowk';
  }
}

function renderCartState() {
  renderTableBadge();
  const { totalQty, grandTotalInr } = computeCartPricing();
  el('cartBarCount').textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'items'}`;
  el('cartBarMode').textContent = state.orderMode === 'takeaway'
    ? 'Takeaway'
    : (state.tableNumber.trim() ? `Table ${state.tableNumber.trim()}` : 'Dine-In');
  el('cartBarTotal').textContent = formatInr(grandTotalInr);
  el('stickyCartBar').classList.toggle('hidden', totalQty === 0);
  const headerCount = el('headerCartCount');
  if (headerCount) headerCount.textContent = String(totalQty);
}

function openCheckoutDrawer() {
  el('checkoutErrorBox').classList.add('hidden');
  el('orderConfirmedBox').classList.add('hidden');
  el('checkoutFooterActions').classList.remove('hidden');

  el('checkoutNameInput').value = state.guestName;
  el('checkoutTableInput').value = state.tableNumber;
  el('checkoutNotesInput').value = state.orderNote;
  setOrderMode(state.orderMode);
  renderCheckoutCart();
  el('checkoutBackdrop').classList.remove('hidden');
}

function closeCheckoutDrawer() {
  el('checkoutBackdrop').classList.add('hidden');
}

function setOrderMode(mode) {
  state.orderMode = mode === 'takeaway' ? 'takeaway' : 'dine_in';
  el('checkoutModeDineIn').classList.toggle('active', state.orderMode === 'dine_in');
  el('checkoutModeTakeaway').classList.toggle('active', state.orderMode === 'takeaway');
  el('checkoutTableWrap').classList.toggle('hidden', state.orderMode !== 'dine_in');
  renderCartState();
  saveCartState();
}

function renderCheckoutCart() {
  const list = el('checkoutCartList');
  list.innerHTML = '';

  if (state.cart.length === 0) {
    list.innerHTML = `<div class="empty-menu-state" style="padding:20px">Your cart is empty. Tap any item on the menu to customize &amp; add!</div>`;
  } else {
    for (const item of state.cart) {
      const mods = [];
      if (item.combo) mods.push('Meal Combo (Fries + Pepsi)');
      if (item.addonLabels.length) mods.push(...item.addonLabels);
      if (item.toppingLabels.length) mods.push(...item.toppingLabels);
      if (item.spiceLevel) mods.push(`Spice: ${item.spiceLevel}`);
      if (item.notes) mods.push(`Note: "${item.notes}"`);

      const row = document.createElement('div');
      row.className = 'cart-line-card';
      row.innerHTML = `
        <div class="cart-line-top">
          <span>${escapeHtml(item.name)}</span>
          <span>${formatInr(item.unitPriceInr * item.quantity)}</span>
        </div>
        ${mods.length ? `<div class="cart-line-mods">${escapeHtml(mods.join(' · '))}</div>` : ''}
        <div class="cart-line-actions">
          <div class="sheet-qty-box" style="padding:3px 7px">
            <button type="button" class="qty-step-btn" data-act="dec">−</button>
            <span style="font-weight:800;font-size:0.85rem">${item.quantity}</span>
            <button type="button" class="qty-step-btn" data-act="inc">+</button>
          </div>
          <button type="button" class="admin-link-btn" data-act="rm">Remove</button>
        </div>
      `;

      row.querySelector('[data-act="dec"]').addEventListener('click', () => {
        if (item.quantity <= 1) {
          state.cart = state.cart.filter((c) => c.cartKey !== item.cartKey);
        } else {
          item.quantity -= 1;
        }
        saveCartState();
        renderCheckoutCart();
        renderCartState();
      });

      row.querySelector('[data-act="inc"]').addEventListener('click', () => {
        item.quantity += 1;
        saveCartState();
        renderCheckoutCart();
        renderCartState();
      });

      row.querySelector('[data-act="rm"]').addEventListener('click', () => {
        state.cart = state.cart.filter((c) => c.cartKey !== item.cartKey);
        saveCartState();
        renderCheckoutCart();
        renderCartState();
      });

      list.appendChild(row);
    }
  }

  const { subtotalInr, gstInr, grandTotalInr } = computeCartPricing();
  el('checkoutSubtotal').textContent = formatInr(subtotalInr);
  el('checkoutGst').textContent = formatInr(gstInr);
  el('checkoutGrandTotal').textContent = formatInr(grandTotalInr);
}

function validateCheckoutFields() {
  const errBox = el('checkoutErrorBox');
  errBox.classList.add('hidden');

  if (state.cart.length === 0) {
    errBox.textContent = 'Add at least one item to your cart first.';
    errBox.classList.remove('hidden');
    return false;
  }
  if (!state.guestName.trim()) {
    errBox.textContent = 'Please enter your Name.';
    errBox.classList.remove('hidden');
    el('checkoutNameInput').focus();
    return false;
  }
  if (state.orderMode === 'dine_in' && !state.tableNumber.trim()) {
    errBox.textContent = 'Please enter your Table Number or select Takeaway.';
    errBox.classList.remove('hidden');
    el('checkoutTableInput').focus();
    return false;
  }
  return true;
}

async function placeOrderToServer() {
  if (!validateCheckoutFields()) return;

  const btn = el('placeServerOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Sending to Kitchen…';

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderMode: state.orderMode,
        tableNumber: state.tableNumber.trim(),
        guestName: state.guestName.trim(),
        orderNote: state.orderNote.trim(),
        items: state.cart.map((c) => ({
          itemId: c.itemId,
          variantId: c.variantId,
          quantity: c.quantity,
          addons: c.addons,
          combo: c.combo,
          spiceLevel: c.spiceLevel,
          extraToppings: c.extraToppings,
          notes: c.notes
        }))
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not save order.');

    state.lastConfirmedOrder = data.order;
    const whatsappHref = buildWhatsappUrl(data.order.ticketNumber);

    const box = el('orderConfirmedBox');
    box.innerHTML = `
      <strong style="color:#86efac;font-size:1rem">✅ Order Placed! Ticket #${escapeHtml(data.order.ticketNumber)}</strong>
      <p style="margin:6px 0">Sent straight to The Burger Company (Wardha) Kitchen.</p>
      <p style="margin:4px 0"><strong>Grand Total (incl. 5% GST):</strong> ${formatInr(data.order.pricing.totalInr)}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <a href="${whatsappHref}" target="_blank" rel="noopener" class="tbc-btn tbc-btn-whatsapp" style="padding:9px 14px;font-size:0.84rem">
          Also Send Copy on WhatsApp
        </a>
        <button type="button" id="startFreshAfterOrderBtn" class="tbc-btn tbc-btn-dark" style="padding:9px 14px;font-size:0.84rem">
          Order More Items
        </button>
      </div>
    `;
    box.classList.remove('hidden');
    el('checkoutFooterActions').classList.add('hidden');

    state.cart = [];
    saveCartState();
    renderCheckoutCart();
    renderCartState();

    el('startFreshAfterOrderBtn').addEventListener('click', closeCheckoutDrawer);
  } catch (err) {
    el('checkoutErrorBox').textContent = err.message;
    el('checkoutErrorBox').classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Place Order (Save to Server & Kitchen)';
  }
}

function buildWhatsappUrl(ticketNumber = null) {
  const phone = state.menu?.store?.whatsappPhone || '919366585338';
  const { subtotalInr, gstInr, grandTotalInr } = computeCartPricing();

  const lines = [
    `*THE BURGER COMPANY — WARDHA*`,
    ticketNumber ? `Ticket: #${ticketNumber}` : `New QR Menu Order`,
    `Name: ${state.guestName.trim()}`,
    state.orderMode === 'dine_in'
      ? `Order Type: Dine-In (Table ${state.tableNumber.trim()})`
      : `Order Type: Takeaway`,
    `-----------------------------`
  ];

  for (const item of state.cart) {
    lines.push(`${item.quantity}x ${item.name} — ${formatInr(item.unitPriceInr * item.quantity)}`);
    const mods = [];
    if (item.combo) mods.push('Make It a Meal (Fries + Pepsi)');
    if (item.addonLabels.length) mods.push(...item.addonLabels);
    if (item.toppingLabels.length) mods.push(...item.toppingLabels);
    if (item.spiceLevel) mods.push(`Spice: ${item.spiceLevel}`);
    if (item.notes) mods.push(`Note: ${item.notes}`);
    if (mods.length) lines.push(`   _${mods.join(', ')}_`);
  }

  if (state.orderNote.trim()) {
    lines.push(`Order Note: ${state.orderNote.trim()}`);
  }

  lines.push(`-----------------------------`);
  lines.push(`Subtotal: ${formatInr(subtotalInr)}`);
  lines.push(`5% GST: ${formatInr(gstInr)}`);
  lines.push(`*Grand Total: ${formatInr(grandTotalInr)}*`);

  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

function sendOrderOnWhatsapp() {
  if (!validateCheckoutFields()) return;
  const url = buildWhatsappUrl();
  window.open(url, '_blank', 'noopener');
}

function toggleInArray(arr, val) {
  const idx = arr.indexOf(val);
  if (idx >= 0) arr.splice(idx, 1);
  else arr.push(val);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
