/* =========================================================
   Medwell Pharmacy — Multipage Storefront & Shared Workflows
   Cart, Wishlist, Live Search, Rx Upload, Consultations,
   Orders, 3D Hover Cards & Smooth Motion Graphics
   ========================================================= */

(() => {
  const STORAGE_KEYS = {
    cart: "medwell_cart_v1",
    wishlist: "medwell_wishlist_v1",
    orders: "medwell_orders_v1",
    rx: "medwell_rx_v1",
    coupon: "medwell_coupon_v1",
    products: "medwell_products_v1",
  };

  // Load local catalog overrides when modified via demo console
  const savedCatalog = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.products);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length ? parsed : null;
    } catch {
      return null;
    }
  })();
  const CATALOG = savedCatalog || PRODUCTS;

  const urlParams = new URLSearchParams(window.location.search);
  const currentPage = document.body.dataset.page || "home";

  const state = {
    activeCategory: urlParams.get("category") || "All",
    sortBy: "featured",
    searchQuery: urlParams.get("q") || "",
    cart: loadJSON(STORAGE_KEYS.cart, []),
    wishlist: loadJSON(STORAGE_KEYS.wishlist, []),
    orders: loadJSON(STORAGE_KEYS.orders, []),
    prescriptions: loadJSON(STORAGE_KEYS.rx, []),
    couponCode: loadJSON(STORAGE_KEYS.coupon, null),
    activeProductId: null,
    activeVariantIdx: 0,
    uploadedRxFile: null,
    uploadedInlineRxFile: null,
  };

  // Validate query category against real categories
  const validCategories = new Set(["All", ...CATALOG.map((p) => p.category)]);
  if (!validCategories.has(state.activeCategory)) {
    state.activeCategory = "All";
  }

  /* -------------------- Utilities -------------------- */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function formatINR(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN");
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function getProduct(id) {
    return CATALOG.find((p) => p.id === id);
  }

  function getVariant(product, idx = 0) {
    return product.variants[idx] || product.variants[0];
  }

  function toast(message) {
    const region = document.getElementById("toastRegion");
    if (!region) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      el.style.transition = "all 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function generateRef(prefix) {
    const rnd = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-2026-${rnd}`;
  }

  /* -------------------- Calculations -------------------- */
  function cartTotals() {
    let subtotal = 0;
    let totalItems = 0;
    for (const item of state.cart) {
      const product = getProduct(item.productId);
      if (!product) continue;
      const variant = getVariant(product, item.variantIdx);
      subtotal += variant.price * item.qty;
      totalItems += item.qty;
    }

    let discount = 0;
    if (state.couponCode && COUPONS[state.couponCode]) {
      const c = COUPONS[state.couponCode];
      if (c.percent) {
        discount = Math.round((subtotal * c.percent) / 100);
      } else if (c.flat && subtotal >= (c.minOrder || 0)) {
        discount = c.flat;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const shipping =
      totalItems === 0 ? 0 : afterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const total = afterDiscount + shipping;

    return { subtotal, discount, shipping, total, totalItems, afterDiscount };
  }

  /* -------------------- Card Builder Helper -------------------- */
  function buildProductCardHTML(p) {
    const v = p.variants[0];
    const inCartEntry = state.cart.find((c) => c.productId === p.id && c.variantIdx === 0);
    const saved = state.wishlist.includes(p.id);
    const badgeHTML = p.badge
      ? `<span class="product-badge ${p.badgeStyle}">${escapeHTML(p.badge)}</span>`
      : "";
    const actionHTML = inCartEntry
      ? `
        <div class="qty-stepper" aria-label="Quantity for ${escapeHTML(p.name)}">
          <button type="button" data-dec="${p.id}" data-vidx="0" aria-label="Decrease quantity">&minus;</button>
          <span>${inCartEntry.qty}</span>
          <button type="button" data-inc="${p.id}" data-vidx="0" aria-label="Increase quantity">+</button>
        </div>`
      : `<button type="button" class="add-btn" data-add="${p.id}" data-vidx="0">+ Add</button>`;

    return `
    <article class="product-card">
      <div class="product-media" data-open-product="${p.id}">
        <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy" />
        ${badgeHTML}
        <button type="button" class="wish-btn ${saved ? "saved" : ""}" data-wish="${p.id}"
          aria-label="${saved ? "Remove from saved" : "Save item"}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 0 1 7.1 7.1Z" /></svg>
        </button>
      </div>
      <div class="product-body">
        <span class="product-meta">${escapeHTML(p.type)} &middot; ${escapeHTML(v.label)}</span>
        <h3 class="product-title" data-open-product="${p.id}">${escapeHTML(p.name)}</h3>
        <p class="product-benefit">${escapeHTML(p.benefit)}</p>
        <div class="product-rating">
          <span class="star" aria-hidden="true">&#9733;</span>
          <strong>${p.rating.toFixed(1)}</strong>
          <span>(${p.reviews})</span>
        </div>
        <div class="product-foot">
          <div class="price-block">
            <span class="price-current">${formatINR(v.price)}</span>
            ${v.mrp > v.price ? `<span class="price-mrp">${formatINR(v.mrp)}</span>` : ""}
          </div>
          ${actionHTML}
        </div>
      </div>
    </article>`;
  }

  /* -------------------- Rendering: Categories -------------------- */
  function renderCategories() {
    const grid = document.getElementById("categoryGrid");
    if (!grid) return;
    grid.innerHTML = CATEGORIES.map((cat) => {
      const count = CATALOG.filter((p) => p.category === cat.id).length;
      const thumb = cat.image
        ? `<img src="${escapeHTML(cat.image)}" alt="" loading="lazy" />`
        : cat.icon;
      const href = `shop.html?category=${encodeURIComponent(cat.id)}`;
      return `
        <a class="cat-card" href="${href}">
          <span class="cat-thumb">${thumb}</span>
          <span>
            <span class="cat-name">${escapeHTML(cat.name)}</span>
            <span class="cat-count">${count} ${count === 1 ? "item" : "items"}</span>
          </span>
        </a>
      `;
    }).join("");
  }

  /* -------------------- Rendering: Home Featured Products -------------------- */
  function renderFeaturedProducts() {
    const grid = document.getElementById("featuredProductGrid");
    if (!grid) return;
    const featured = [...CATALOG].sort((a, b) => a.featuredRank - b.featuredRank).slice(0, 8);
    grid.innerHTML = featured.map(buildProductCardHTML).join("");
  }

  /* -------------------- Rendering: Shop Page Filter Pills & Grid -------------------- */
  function renderFilterPills() {
    const wrap = document.getElementById("categoryFilterPills");
    if (!wrap) return;
    const uniqueCats = ["All", ...new Set(CATALOG.map((p) => p.category))];
    wrap.innerHTML = uniqueCats
      .map(
        (cat) => `
      <button type="button" role="tab" aria-selected="${state.activeCategory === cat}"
        class="filter-pill ${state.activeCategory === cat ? "active" : ""}"
        data-filter-pill="${escapeHTML(cat)}">
        ${escapeHTML(cat)}
      </button>`
      )
      .join("");
  }

  function getFilteredProducts() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = CATALOG.filter((p) => {
      const matchCat = state.activeCategory === "All" || p.category === state.activeCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.benefit.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    switch (state.sortBy) {
      case "price-asc":
        list = [...list].sort((a, b) => a.variants[0].price - b.variants[0].price);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.variants[0].price - a.variants[0].price);
        break;
      case "rating":
        list = [...list].sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
        break;
      default:
        list = [...list].sort((a, b) => a.featuredRank - b.featuredRank);
    }
    return list;
  }

  function renderProducts() {
    renderFeaturedProducts();

    const grid = document.getElementById("productGrid");
    if (!grid) return;

    const empty = document.getElementById("emptyCatalog");
    const countEl = document.getElementById("productResultCount");
    const resetBtn = document.getElementById("resetFiltersBtn");
    const activeQueryTag = document.getElementById("activeSearchNotice");

    const list = getFilteredProducts();
    if (countEl) {
      countEl.textContent = `${list.length} ${list.length === 1 ? "item" : "items"}`;
    }
    const isFiltered = state.activeCategory !== "All" || state.searchQuery.trim() !== "";
    if (resetBtn) resetBtn.classList.toggle("hidden", !isFiltered);
    if (activeQueryTag) {
      if (state.searchQuery.trim()) {
        activeQueryTag.classList.remove("hidden");
        activeQueryTag.textContent = `Showing results for "${state.searchQuery.trim()}"`;
      } else {
        activeQueryTag.classList.add("hidden");
      }
    }

    if (!list.length) {
      grid.innerHTML = "";
      if (empty) empty.classList.remove("hidden");
      return;
    }

    if (empty) empty.classList.add("hidden");
    grid.innerHTML = list.map(buildProductCardHTML).join("");
  }

  /* -------------------- Rendering: Journal -------------------- */
  function renderJournal() {
    const grid = document.getElementById("journalGrid");
    if (!grid) return;
    grid.innerHTML = HEALTH_NOTES.map(
      (n) => `
      <button type="button" class="journal-card reveal" data-open-article="${n.id}">
        <div class="journal-media">
          <img src="${escapeHTML(n.image)}" alt="${escapeHTML(n.title)}" loading="lazy" />
        </div>
        <div class="journal-body">
          <span class="journal-tag">${escapeHTML(n.tag)} &middot; ${escapeHTML(n.readTime)}</span>
          <h3>${escapeHTML(n.title)}</h3>
          <p>${escapeHTML(n.excerpt)}</p>
          <span class="journal-read">Read note &rarr;</span>
        </div>
      </button>`
    ).join("");
  }

  /* -------------------- Rendering: Rx Inline History (rx.html) -------------------- */
  function renderRxHistoryInline() {
    const wrap = document.getElementById("rxHistoryList");
    if (!wrap) return;
    if (!state.prescriptions.length) {
      wrap.innerHTML = `<p style="font-size:13px;color:var(--ink-subtle);margin:0;">No prescriptions uploaded yet on this device. Submitted requests will appear here immediately.</p>`;
      return;
    }
    wrap.innerHTML = state.prescriptions
      .slice(0, 5)
      .map(
        (rx) => `
      <div class="history-card">
        <div class="history-card-head">
          <strong>${escapeHTML(rx.ref)}</strong>
          <span class="status-chip">In Review</span>
        </div>
        <p>${escapeHTML(rx.fileName)} &middot; ${escapeHTML(rx.patient)}</p>
        <p>${escapeHTML(rx.slot)} &middot; ${escapeHTML(rx.createdAt)}</p>
      </div>`
      )
      .join("");
  }

  /* -------------------- Flying Bubble & Badge Pop -------------------- */
  function bounceCartBadge() {
    const btn = document.getElementById("cartBtn");
    const count = document.getElementById("cartCount");
    [btn, count].forEach((el) => {
      if (!el) return;
      el.classList.remove("pop");
      void el.offsetWidth;
      el.classList.add("pop");
    });
  }

  function flyToCart(rect) {
    if (!rect || (!rect.width && !rect.height) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cartBtn = document.getElementById("cartBtn");
    if (!cartBtn) return;
    const end = cartBtn.getBoundingClientRect();
    const sx = rect.left + rect.width / 2;
    const sy = rect.top + rect.height / 2;
    const ex = end.left + end.width / 2;
    const ey = end.top + end.height / 2;

    const dot = document.createElement("span");
    dot.className = "fly-bubble";
    dot.style.left = `${sx}px`;
    dot.style.top = `${sy}px`;
    document.body.appendChild(dot);

    const midX = (sx + ex) / 2;
    const midY = Math.min(sy, ey) - 70;
    const anim = dot.animate(
      [
        { left: `${sx}px`, top: `${sy}px`, transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
        { left: `${midX}px`, top: `${midY}px`, transform: "translate(-50%, -50%) scale(1.25)", opacity: 0.95 },
        { left: `${ex}px`, top: `${ey}px`, transform: "translate(-50%, -50%) scale(0.45)", opacity: 0.25 },
      ],
      { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
    anim.onfinish = () => {
      dot.remove();
      bounceCartBadge();
    };
  }

  /* -------------------- Cart & Wishlist Logic -------------------- */
  function addToCart(productId, variantIdx = 0, qty = 1, triggerEl = null) {
    const product = getProduct(productId);
    if (!product) return;
    const originRect = triggerEl ? triggerEl.getBoundingClientRect() : null;
    const existing = state.cart.find((c) => c.productId === productId && c.variantIdx === variantIdx);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ productId, variantIdx, qty });
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    syncBadges();
    renderProducts();
    renderCartDrawer();
    if (originRect) {
      flyToCart(originRect);
    } else {
      bounceCartBadge();
    }
    const variant = getVariant(product, variantIdx);
    toast(`Added ${product.name} (${variant.label})`);
  }

  function updateQty(productId, variantIdx, delta) {
    const idx = state.cart.findIndex((c) => c.productId === productId && c.variantIdx === variantIdx);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveJSON(STORAGE_KEYS.cart, state.cart);
    syncBadges();
    renderProducts();
    renderCartDrawer();
  }

  function removeFromCart(productId, variantIdx) {
    state.cart = state.cart.filter((c) => !(c.productId === productId && c.variantIdx === variantIdx));
    saveJSON(STORAGE_KEYS.cart, state.cart);
    syncBadges();
    renderProducts();
    renderCartDrawer();
  }

  function toggleWishlist(productId) {
    const exists = state.wishlist.includes(productId);
    if (exists) {
      state.wishlist = state.wishlist.filter((id) => id !== productId);
      toast("Removed from saved items");
    } else {
      state.wishlist.push(productId);
      toast("Saved for later");
    }
    saveJSON(STORAGE_KEYS.wishlist, state.wishlist);
    syncBadges();
    renderProducts();
    renderWishlistDrawer();
  }

  function syncBadges() {
    const { totalItems } = cartTotals();
    const cartCount = document.getElementById("cartCount");
    if (cartCount) cartCount.textContent = totalItems;
    const wishCount = document.getElementById("wishlistCount");
    if (wishCount) {
      wishCount.textContent = state.wishlist.length;
      wishCount.classList.toggle("hidden", state.wishlist.length === 0);
    }
  }

  function renderCartDrawer() {
    const container = document.getElementById("cartItemsContainer");
    if (!container) return;
    const footer = document.getElementById("cartFooter");
    const sub = document.getElementById("cartDrawerSubtitle");
    const progressText = document.getElementById("deliveryProgressText");
    const progressFill = document.getElementById("deliveryProgressFill");

    const t = cartTotals();
    sub.textContent = `${t.totalItems} ${t.totalItems === 1 ? "item" : "items"} selected`;

    if (t.totalItems === 0) {
      progressText.textContent = `Add ${formatINR(FREE_DELIVERY_THRESHOLD)} for free express delivery`;
      progressFill.style.width = "0%";
      footer.hidden = true;
      container.innerHTML = `
        <div class="drawer-empty">
          <strong>Your cart is empty</strong>
          <p>Browse OTC essentials, vitamins, and certified medical devices — or upload a prescription.</p>
          <a href="shop.html" class="btn btn-primary btn-sm">Browse Shop</a>
        </div>`;
      return;
    }

    const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - t.afterDiscount);
    const pct = Math.min(100, (t.afterDiscount / FREE_DELIVERY_THRESHOLD) * 100);
    progressFill.style.width = `${pct}%`;
    progressText.textContent =
      remaining === 0
        ? "You have unlocked free 2-hour express delivery."
        : `Add ${formatINR(remaining)} more for free express delivery`;

    container.innerHTML = state.cart
      .map((item) => {
        const p = getProduct(item.productId);
        if (!p) return "";
        const v = getVariant(p, item.variantIdx);
        return `
        <div class="cart-item">
          <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />
          <div>
            <p class="cart-item-title">${escapeHTML(p.name)}</p>
            <p class="cart-item-variant">${escapeHTML(v.label)}</p>
            <div class="cart-item-row">
              <div class="qty-stepper">
                <button type="button" data-dec="${p.id}" data-vidx="${item.variantIdx}" aria-label="Decrease">&minus;</button>
                <span>${item.qty}</span>
                <button type="button" data-inc="${p.id}" data-vidx="${item.variantIdx}" aria-label="Increase">+</button>
              </div>
              <span class="cart-item-price">${formatINR(v.price * item.qty)}</span>
            </div>
            <button type="button" class="remove-link" data-remove="${p.id}" data-vidx="${item.variantIdx}">Remove</button>
          </div>
        </div>`;
      })
      .join("");

    footer.hidden = false;
    document.getElementById("cartSubtotal").textContent = formatINR(t.subtotal);
    const discRow = document.getElementById("discountRow");
    if (t.discount > 0 && state.couponCode) {
      discRow.classList.remove("hidden");
      document.getElementById("discountCodeLabel").textContent = state.couponCode;
      document.getElementById("cartDiscount").textContent = `-${formatINR(t.discount)}`;
    } else {
      discRow.classList.add("hidden");
    }
    document.getElementById("cartShipping").textContent = t.shipping === 0 ? "Free" : formatINR(t.shipping);
    document.getElementById("cartTotal").textContent = formatINR(t.total);
  }

  function renderWishlistDrawer() {
    const container = document.getElementById("wishlistItemsContainer");
    if (!container) return;
    const sub = document.getElementById("wishlistDrawerSubtitle");
    sub.textContent = `${state.wishlist.length} saved ${state.wishlist.length === 1 ? "item" : "items"}`;

    if (!state.wishlist.length) {
      container.innerHTML = `
        <div class="drawer-empty">
          <strong>No saved items yet</strong>
          <p>Tap the heart icon on any medicine or wellness item to keep it handy for quick reorders.</p>
        </div>`;
      return;
    }

    container.innerHTML = state.wishlist
      .map((id) => {
        const p = getProduct(id);
        if (!p) return "";
        const v = p.variants[0];
        return `
        <div class="cart-item">
          <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />
          <div>
            <p class="cart-item-title">${escapeHTML(p.name)}</p>
            <p class="cart-item-variant">${escapeHTML(v.label)} &middot; ${formatINR(v.price)}</p>
            <div class="cart-item-row">
              <button type="button" class="add-btn" data-add="${p.id}" data-vidx="0">Add to Cart</button>
              <button type="button" class="remove-link" data-wish="${p.id}">Remove</button>
            </div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderOrdersDrawer() {
    const container = document.getElementById("ordersItemsContainer");
    if (!container) return;
    const hasAny = state.orders.length > 0 || state.prescriptions.length > 0;
    if (!hasAny) {
      container.innerHTML = `
        <div class="drawer-empty">
          <strong>No orders yet</strong>
          <p>Your completed orders and uploaded prescriptions will appear here for easy tracking.</p>
        </div>`;
      return;
    }

    const rxCards = state.prescriptions
      .map(
        (rx) => `
      <div class="history-card">
        <div class="history-card-head">
          <strong>${escapeHTML(rx.ref)}</strong>
          <span class="status-chip">Under Pharmacist Review</span>
        </div>
        <p><strong>Prescription:</strong> ${escapeHTML(rx.fileName)} (${escapeHTML(rx.patient)})</p>
        <p><strong>Slot:</strong> ${escapeHTML(rx.slot)}</p>
        <p>${escapeHTML(rx.createdAt)}</p>
      </div>`
      )
      .join("");

    const orderCards = state.orders
      .map(
        (o) => `
      <div class="history-card">
        <div class="history-card-head">
          <strong>${escapeHTML(o.ref)}</strong>
          <span class="status-chip">${escapeHTML(o.status)}</span>
        </div>
        <p><strong>${o.itemCount} items</strong> &middot; ${formatINR(o.total)} (${escapeHTML(o.payment)})</p>
        <p><strong>Delivery:</strong> ${escapeHTML(o.slot)}</p>
        <p>${escapeHTML(o.createdAt)}</p>
      </div>`
      )
      .join("");

    container.innerHTML = rxCards + orderCards;
  }

  /* -------------------- Drawers & Modals Management -------------------- */
  function closeDrawers() {
    const backdrop = document.getElementById("drawerBackdrop");
    if (backdrop) backdrop.hidden = true;
    ["cartDrawer", "wishlistDrawer", "ordersDrawer"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    document.body.style.overflow = "";
  }

  function openDrawer(drawerId) {
    closeModals();
    closeDrawers();
    closeMobileNav();
    const backdrop = document.getElementById("drawerBackdrop");
    const target = document.getElementById(drawerId);
    if (!backdrop || !target) return;
    backdrop.hidden = false;
    target.hidden = false;
    document.body.style.overflow = "hidden";
    if (drawerId === "cartDrawer") renderCartDrawer();
    if (drawerId === "wishlistDrawer") renderWishlistDrawer();
    if (drawerId === "ordersDrawer") renderOrdersDrawer();
  }

  function closeModals() {
    const backdrop = document.getElementById("modalBackdrop");
    if (backdrop) backdrop.hidden = true;
    ["productModal", "rxModal", "consultModal", "checkoutModal", "articleModal"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.hidden = true;
    });
    document.body.style.overflow = "";
  }

  function openModal(modalId) {
    closeDrawers();
    closeModals();
    closeMobileNav();
    const backdrop = document.getElementById("modalBackdrop");
    const target = document.getElementById(modalId);
    if (!backdrop || !target) return;
    backdrop.hidden = false;
    target.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeMobileNav() {
    const nav = document.getElementById("mobileNav");
    const backdrop = document.getElementById("mobileNavBackdrop");
    const btn = document.getElementById("mobileMenuBtn");
    if (nav) nav.hidden = true;
    if (backdrop) backdrop.hidden = true;
    if (btn) btn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  /* -------------------- Product Detail Modal -------------------- */
  function openProductModal(productId, variantIdx = 0) {
    const p = getProduct(productId);
    if (!p) return;
    state.activeProductId = productId;
    state.activeVariantIdx = variantIdx;
    renderProductModalContent();
    openModal("productModal");
  }

  function renderProductModalContent() {
    const p = getProduct(state.activeProductId);
    const body = document.getElementById("productModalBody");
    if (!p || !body) return;
    const v = getVariant(p, state.activeVariantIdx);
    const savePct = v.mrp > v.price ? Math.round(((v.mrp - v.price) / v.mrp) * 100) : 0;
    const saved = state.wishlist.includes(p.id);

    const variantsHTML =
      p.variants.length > 1
        ? `<div class="pd-variants">${p.variants
            .map(
              (opt, idx) => `
          <button type="button" class="variant-chip ${idx === state.activeVariantIdx ? "active" : ""}"
            data-variant-idx="${idx}">${escapeHTML(opt.label)}</button>`
            )
            .join("")}</div>`
        : `<p class="cart-item-variant">Pack size: <strong>${escapeHTML(v.label)}</strong></p>`;

    body.innerHTML = `
      <div class="pd-grid">
        <div class="pd-image">
          <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" />
        </div>
        <div>
          <span class="product-meta">${escapeHTML(p.brand)} &middot; ${escapeHTML(p.category)}</span>
          <h3 class="pd-title">${escapeHTML(p.name)}</h3>
          <div class="product-rating">
            <span class="star" aria-hidden="true">&#9733;</span>
            <strong>${p.rating.toFixed(1)}</strong>
            <span>(${p.reviews} verified reviews) &middot; In stock</span>
          </div>
          <p class="pd-desc">${escapeHTML(p.description)}</p>
          ${variantsHTML}
          <div class="pd-price-row">
            <span class="pd-price">${formatINR(v.price)}</span>
            ${v.mrp > v.price ? `<span class="pd-mrp">${formatINR(v.mrp)}</span>` : ""}
            ${savePct > 0 ? `<span class="pd-save">Save ${savePct}%</span>` : ""}
          </div>
          <div class="pd-actions">
            <button type="button" class="btn btn-primary btn-lg" style="flex:1"
              data-add="${p.id}" data-vidx="${state.activeVariantIdx}">
              Add to Cart &middot; ${formatINR(v.price)}
            </button>
            <button type="button" class="btn btn-outline btn-lg" data-wish="${p.id}" aria-label="Save item">
              ${saved ? "Saved" : "Save"}
            </button>
          </div>
          <dl class="pd-specs">
            <div><dt>Composition / Includes</dt><dd>${escapeHTML(p.ingredients)}</dd></div>
            <div><dt>Suggested Use</dt><dd>${escapeHTML(p.usage)}</dd></div>
            <div><dt>Safety Note</dt><dd>${escapeHTML(p.safety)}</dd></div>
          </dl>
        </div>
      </div>`;
  }

  /* -------------------- Article Modal -------------------- */
  function openArticleModal(articleId) {
    const a = HEALTH_NOTES.find((n) => n.id === articleId);
    const body = document.getElementById("articleModalBody");
    if (!a || !body) return;
    body.innerHTML = `
      <p class="kicker">${escapeHTML(a.tag)} &middot; ${escapeHTML(a.readTime)}</p>
      <h3 class="modal-title">${escapeHTML(a.title)}</h3>
      <p class="modal-sub">Reviewed by ${escapeHTML(a.author)}</p>
      <img class="article-hero-img" src="${escapeHTML(a.image)}" alt="${escapeHTML(a.title)}" />
      <div class="article-content">
        ${a.paragraphs.map((para) => `<p>${escapeHTML(para)}</p>`).join("")}
      </div>
      <div style="margin-top: 22px; display: flex; gap: 10px; flex-wrap: wrap;">
        <a href="services.html" class="btn btn-primary btn-sm">Ask our pharmacist</a>
        <button type="button" class="btn btn-outline btn-sm" data-close-modals>Close article</button>
      </div>`;
    openModal("articleModal");
  }

  /* -------------------- Live Search -------------------- */
  function renderLiveSearch(query) {
    const results = document.getElementById("liveSearchResults");
    const clearBtn = document.getElementById("searchClearBtn");
    if (!results || !clearBtn) return;
    const q = query.trim().toLowerCase();
    clearBtn.hidden = !q;

    if (!q) {
      results.innerHTML = "";
      return;
    }

    const matches = CATALOG.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.benefit.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
    ).slice(0, 6);

    if (!matches.length) {
      results.innerHTML = `<p style="font-size:13.5px;color:var(--ink-subtle);margin:4px 0;">No exact OTC match for &ldquo;${escapeHTML(query)}&rdquo;. Try <a href="rx.html" style="color:var(--primary);font-weight:700;text-decoration:underline;">uploading a prescription</a> so our pharmacist can check stock.</p>`;
      return;
    }

    results.innerHTML = matches
      .map(
        (p) => `
      <button type="button" class="live-result-item" data-open-product="${p.id}">
        <img src="${escapeHTML(p.image)}" alt="" />
        <span>
          <span class="live-result-title">${escapeHTML(p.name)}</span>
          <span class="live-result-meta">${escapeHTML(p.category)} &middot; ${formatINR(p.variants[0].price)}</span>
        </span>
      </button>`
      )
      .join("");
  }

  /* -------------------- Prescription Upload Preview Helper -------------------- */
  function bindRxUploader(inputId, zoneId, placeholderId, previewId, formId, successId, isInline) {
    const input = document.getElementById(inputId);
    const zone = document.getElementById(zoneId);
    const placeholder = document.getElementById(placeholderId);
    const preview = document.getElementById(previewId);
    const form = document.getElementById(formId);
    const success = document.getElementById(successId);
    if (!input || !zone || !form) return;

    const handleFile = (file) => {
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) {
        toast("Please choose a file under 10 MB");
        return;
      }
      if (isInline) state.uploadedInlineRxFile = file;
      else state.uploadedRxFile = file;

      placeholder.hidden = true;
      preview.hidden = false;
      const sizeKB = Math.max(1, Math.round(file.size / 1024));
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          preview.innerHTML = `
            <img src="${ev.target.result}" alt="Prescription preview" />
            <div style="flex:1;min-width:0;">
              <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(file.name)}</strong>
              <span>${sizeKB} KB &middot; Ready for pharmacist review</span>
            </div>`;
        };
        reader.readAsDataURL(file);
      } else {
        preview.innerHTML = `
          <span class="rx-preview-badge">PDF</span>
          <div style="flex:1;min-width:0;">
            <strong style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(file.name)}</strong>
            <span>${sizeKB} KB &middot; PDF ready for review</span>
          </div>`;
      }
    };

    input.addEventListener("change", () => {
      if (input.files && input.files[0]) handleFile(input.files[0]);
    });
    ["dragenter", "dragover"].forEach((evName) => {
      zone.addEventListener(evName, (ev) => {
        ev.preventDefault();
        zone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evName) => {
      zone.addEventListener(evName, (ev) => {
        ev.preventDefault();
        zone.classList.remove("dragover");
      });
    });
    zone.addEventListener("drop", (ev) => {
      const f = ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) handleFile(f);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const file = isInline ? state.uploadedInlineRxFile : state.uploadedRxFile;
      if (!file) {
        toast("Please attach a prescription image or PDF first");
        return;
      }
      const ref = generateRef("RX");
      const patientInput = form.querySelector("[data-rx-name]") || document.getElementById("rxPatientName");
      const slotInput = form.querySelector("[data-rx-slot]") || document.getElementById("rxSlot");
      const patient = patientInput ? patientInput.value.trim() : "Customer";
      const slot = slotInput ? slotInput.value : "Express (Within 2 Hours)";
      state.prescriptions.unshift({
        ref,
        patient,
        slot,
        fileName: file.name,
        createdAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
      });
      saveJSON(STORAGE_KEYS.rx, state.prescriptions);
      renderRxHistoryInline();

      form.hidden = true;
      success.hidden = false;
      success.innerHTML = `
        <div class="success-icon">&#10003;</div>
        <h4>Prescription received (${escapeHTML(ref)})</h4>
        <p>Thank you, <strong>${escapeHTML(patient)}</strong>. A licensed pharmacist will review <em>${escapeHTML(file.name)}</em> and call you within 15 minutes before dispatch.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          ${isInline ? `<button type="button" class="btn btn-outline btn-sm" id="uploadAnotherRxBtn">Upload another</button>` : `<button type="button" class="btn btn-primary" data-close-modals>Back to Store</button>`}
          <a href="shop.html" class="btn btn-primary btn-sm">Browse OTC Shop</a>
        </div>`;
      if (isInline) {
        const anotherBtn = document.getElementById("uploadAnotherRxBtn");
        if (anotherBtn) {
          anotherBtn.addEventListener("click", () => {
            form.hidden = false;
            success.hidden = true;
          });
        }
      }
      toast(`Prescription ${ref} submitted`);

      if (isInline) state.uploadedInlineRxFile = null;
      else state.uploadedRxFile = null;
      form.reset();
      placeholder.hidden = false;
      preview.hidden = true;
    });
  }

  /* -------------------- Scroll Progress, Reveals & Count-Up Metrics -------------------- */
  function animateMetric(el) {
    const text = el.textContent.trim();
    const match = text.match(/^([\d,]+)(.*)$/);
    if (!match) return;
    const target = Number(match[1].replace(/,/g, ""));
    const suffix = match[2] || "";
    const duration = 1150;
    const startTime = performance.now();
    const useCommas = match[1].includes(",");

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.textContent = (useCommas ? current.toLocaleString("en-IN") : String(current)) + suffix;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function initObservers() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

    // Staggered subtle entrance for card grids
    document
      .querySelectorAll(".category-grid > *, .product-grid > *, .services-grid > *, .reviews-grid > *, .journal-grid > *")
      .forEach((el, idx) => {
        if (prefersReduced) return;
        const delay = Math.min((idx % 4) * 55, 220);
        el.style.setProperty("--stagger", `${delay}ms`);
        if (!el.classList.contains("reveal")) {
          el.classList.add("stagger-item");
          observer.observe(el);
        }
      });

    // Smooth count-up on metrics
    if (!prefersReduced) {
      const metricObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.querySelectorAll(".metric-value").forEach(animateMetric);
              metricObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.3 }
      );
      document.querySelectorAll(".metrics-grid").forEach((grid) => metricObserver.observe(grid));
    }

    // Top scroll progress bar + sticky header shadow
    const header = document.getElementById("siteHeader");
    const progressBar = document.getElementById("scrollProgress");
    let scrollTick = false;
    window.addEventListener(
      "scroll",
      () => {
        if (scrollTick) return;
        scrollTick = true;
        requestAnimationFrame(() => {
          scrollTick = false;
          const y = window.scrollY;
          if (header) header.classList.toggle("scrolled", y > 12);
          if (progressBar) {
            const docHeight = document.documentElement.scrollHeight - window.innerHeight;
            const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
            progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
          }
        });
      },
      { passive: true }
    );
  }

  /* -------------------- Interactive 3D Hover Tilt & Shadow -------------------- */
  function init3DCards() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const CARD_SELECTOR =
      ".product-card, .cat-card, .service-card, .review-card, .journal-card, .rx-dropzone-cta, .contact-card, .hero-float-card";
    let activeCard = null;
    let rafId = null;
    let lastEvent = null;

    function applyTilt() {
      rafId = null;
      if (!activeCard || !lastEvent) return;
      const rect = activeCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = Math.min(1, Math.max(0, (lastEvent.clientX - rect.left) / rect.width));
      const y = Math.min(1, Math.max(0, (lastEvent.clientY - rect.top) / rect.height));
      const maxTilt = activeCard.classList.contains("cat-card")
        ? 14
        : activeCard.classList.contains("contact-card")
        ? 7
        : 16;

      const ry = ((x - 0.5) * 2 * maxTilt).toFixed(2);
      const rx = ((0.5 - y) * 2 * maxTilt).toFixed(2);
      const sx = ((0.5 - x) * 26).toFixed(1);
      const sy = ((0.5 - y) * 18).toFixed(1);

      activeCard.style.setProperty("--rx", `${rx}deg`);
      activeCard.style.setProperty("--ry", `${ry}deg`);
      activeCard.style.setProperty("--sx", sx);
      activeCard.style.setProperty("--sy", sy);
      activeCard.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      activeCard.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
      activeCard.style.setProperty("--glare", "1");
    }

    function resetCard(card) {
      if (!card) return;
      card.classList.remove("is-tilting");
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--sx", "0");
      card.style.setProperty("--sy", "0");
      card.style.setProperty("--glare", "0");
    }

    document.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const card = e.target.closest(CARD_SELECTOR);
      if (card !== activeCard) {
        resetCard(activeCard);
        activeCard = card;
        if (activeCard) activeCard.classList.add("is-tilting");
      }
      if (!activeCard) return;
      lastEvent = e;
      if (!rafId) rafId = requestAnimationFrame(applyTilt);
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
      resetCard(activeCard);
      activeCard = null;
    });

    window.addEventListener("scroll", () => {
      if (activeCard) {
        resetCard(activeCard);
        activeCard = null;
      }
    }, { passive: true });
  }

  /* -------------------- Mobile 3D Cover-Flow Rails & Hero Parallax -------------------- */
  function initMobile3DMotion() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const rails = Array.from(
      document.querySelectorAll(".category-grid, .services-grid, .reviews-grid, .journal-grid")
    );
    const heroFrame = document.querySelector(".hero-image-frame");

    function updateRail3D(rail) {
      const isMobile = window.innerWidth <= 640;
      const cards = Array.from(rail.children);
      if (!isMobile) {
        cards.forEach((c) => {
          c.style.removeProperty("--m3d");
          if (!c.classList.contains("is-tilting")) c.style.transform = "";
        });
        return;
      }

      const railRect = rail.getBoundingClientRect();
      const centerX = railRect.left + railRect.width / 2;

      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const norm = Math.max(-1, Math.min(1, (cardCenter - centerX) / (railRect.width * 0.65)));
        const absNorm = Math.abs(norm);
        const rotateY = (-norm * 11).toFixed(2);
        const scale = (1 - absNorm * 0.055).toFixed(3);
        const translateY = (absNorm * 4).toFixed(1);
        card.style.transform = `perspective(850px) rotateY(${rotateY}deg) scale(${scale}) translateY(${translateY}px)`;
      });
    }

    rails.forEach((rail) => {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          updateRail3D(rail);
        });
      };
      rail.addEventListener("scroll", onScroll, { passive: true });
      // Initial pass after layout paints
      requestAnimationFrame(() => updateRail3D(rail));
    });

    // Subtle vertical scroll 3D parallax tilt on Hero image (mobile & tablet)
    if (heroFrame) {
      let heroTick = false;
      window.addEventListener(
        "scroll",
        () => {
          if (heroTick) return;
          heroTick = true;
          requestAnimationFrame(() => {
            heroTick = false;
            if (window.innerWidth > 768) {
              heroFrame.style.transform = "";
              return;
            }
            const y = Math.min(360, Math.max(0, window.scrollY));
            const progress = y / 360;
            const rotX = (progress * 7).toFixed(2);
            const ty = (progress * 18).toFixed(1);
            const sc = (1 - progress * 0.03).toFixed(3);
            heroFrame.style.transform = `perspective(900px) rotateX(${rotX}deg) translateY(${ty}px) scale(${sc})`;
          });
        },
        { passive: true }
      );
    }

    window.addEventListener(
      "resize",
      () => {
        rails.forEach(updateRail3D);
        if (heroFrame && window.innerWidth > 768) heroFrame.style.transform = "";
      },
      { passive: true }
    );
  }

  /* -------------------- Event Binding -------------------- */
  function bindEvents() {
    document.addEventListener("click", (e) => {
      const target = e.target;

      const openRx = target.closest("[data-open-rx]");
      if (openRx) {
        const f = document.getElementById("rxForm");
        const s = document.getElementById("rxSuccess");
        if (f && s) {
          f.hidden = false;
          s.hidden = true;
          openModal("rxModal");
        }
        return;
      }

      const openConsult = target.closest("[data-open-consult]");
      if (openConsult) {
        const topic = openConsult.dataset.openConsult;
        const select = document.getElementById("consultTopic");
        if (select && topic && Array.from(select.options).some((o) => o.value === topic || o.text === topic)) {
          select.value = topic;
        }
        const f = document.getElementById("consultForm");
        const s = document.getElementById("consultSuccess");
        if (f && s) {
          f.hidden = false;
          s.hidden = true;
          openModal("consultModal");
        }
        return;
      }

      if (target.closest("[data-open-orders]")) {
        openDrawer("ordersDrawer");
        return;
      }

      if (target.closest("[data-close-drawers]")) {
        closeDrawers();
        return;
      }

      if (target.closest("[data-close-modals]")) {
        closeModals();
        return;
      }

      const filterPill = target.closest("[data-filter-pill]");
      if (filterPill) {
        state.activeCategory = filterPill.dataset.filterPill;
        renderFilterPills();
        renderProducts();
        return;
      }

      const wishBtn = target.closest("[data-wish]");
      if (wishBtn) {
        e.stopPropagation();
        toggleWishlist(wishBtn.dataset.wish);
        const pm = document.getElementById("productModal");
        if (pm && !pm.hidden) renderProductModalContent();
        return;
      }

      const addBtn = target.closest("[data-add]");
      if (addBtn) {
        e.stopPropagation();
        addToCart(addBtn.dataset.add, Number(addBtn.dataset.vidx || 0), 1, addBtn);
        return;
      }

      const incBtn = target.closest("[data-inc]");
      if (incBtn) {
        e.stopPropagation();
        updateQty(incBtn.dataset.inc, Number(incBtn.dataset.vidx || 0), 1);
        return;
      }

      const decBtn = target.closest("[data-dec]");
      if (decBtn) {
        e.stopPropagation();
        updateQty(decBtn.dataset.dec, Number(decBtn.dataset.vidx || 0), -1);
        return;
      }

      const remBtn = target.closest("[data-remove]");
      if (remBtn) {
        removeFromCart(remBtn.dataset.remove, Number(remBtn.dataset.vidx || 0));
        return;
      }

      const variantChip = target.closest("[data-variant-idx]");
      if (variantChip) {
        state.activeVariantIdx = Number(variantChip.dataset.variantIdx);
        renderProductModalContent();
        return;
      }

      const prodOpen = target.closest("[data-open-product]");
      if (prodOpen) {
        const sp = document.getElementById("searchBarPanel");
        const st = document.getElementById("searchToggleBtn");
        if (sp) sp.hidden = true;
        if (st) st.setAttribute("aria-expanded", "false");
        openProductModal(prodOpen.dataset.openProduct);
        return;
      }

      const articleOpen = target.closest("[data-open-article]");
      if (articleOpen) {
        openArticleModal(articleOpen.dataset.openArticle);
        return;
      }

      const quickTag = target.closest("[data-quick-search]");
      if (quickTag) {
        const input = document.getElementById("liveSearchInput");
        if (input) {
          input.value = quickTag.dataset.quickSearch;
          renderLiveSearch(input.value);
          input.focus();
        }
      }
    });

    // Header actions
    const cartBtn = document.getElementById("cartBtn");
    const wishlistBtn = document.getElementById("wishlistBtn");
    const drawerBackdrop = document.getElementById("drawerBackdrop");
    const modalBackdrop = document.getElementById("modalBackdrop");
    if (cartBtn) cartBtn.addEventListener("click", () => openDrawer("cartDrawer"));
    if (wishlistBtn) wishlistBtn.addEventListener("click", () => openDrawer("wishlistDrawer"));
    if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawers);
    if (modalBackdrop) modalBackdrop.addEventListener("click", closeModals);

    // Shop page controls
    const sortSelect = document.getElementById("sortSelect");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        state.sortBy = e.target.value;
        renderProducts();
      });
    }

    const resetShop = () => {
      state.activeCategory = "All";
      state.searchQuery = "";
      renderFilterPills();
      renderProducts();
      if (window.history && window.history.replaceState && currentPage === "shop") {
        window.history.replaceState({}, "", "shop.html");
      }
    };
    const resetBtn = document.getElementById("resetFiltersBtn");
    const emptyResetBtn = document.getElementById("emptyResetBtn");
    if (resetBtn) resetBtn.addEventListener("click", resetShop);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetShop);

    // Search panel
    const searchToggle = document.getElementById("searchToggleBtn");
    const searchPanel = document.getElementById("searchBarPanel");
    const searchInput = document.getElementById("liveSearchInput");
    const searchClearBtn = document.getElementById("searchClearBtn");
    if (searchToggle && searchPanel && searchInput) {
      searchToggle.addEventListener("click", () => {
        const opening = searchPanel.hidden;
        searchPanel.hidden = !opening;
        searchToggle.setAttribute("aria-expanded", String(opening));
        if (opening) setTimeout(() => searchInput.focus(), 60);
      });
      searchInput.addEventListener("input", (e) => renderLiveSearch(e.target.value));
      searchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && searchInput.value.trim()) {
          const q = searchInput.value.trim();
          if (currentPage === "shop") {
            state.searchQuery = q;
            state.activeCategory = "All";
            renderFilterPills();
            renderProducts();
            searchPanel.hidden = true;
            searchToggle.setAttribute("aria-expanded", "false");
          } else {
            window.location.href = `shop.html?q=${encodeURIComponent(q)}`;
          }
        }
      });
      if (searchClearBtn) {
        searchClearBtn.addEventListener("click", () => {
          searchInput.value = "";
          renderLiveSearch("");
          searchInput.focus();
        });
      }
    }

    // Mobile drawer
    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const mobileNavClose = document.getElementById("mobileNavClose");
    const mobileNavBackdrop = document.getElementById("mobileNavBackdrop");
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener("click", () => {
        document.getElementById("mobileNav").hidden = false;
        document.getElementById("mobileNavBackdrop").hidden = false;
        mobileMenuBtn.setAttribute("aria-expanded", "true");
        document.body.style.overflow = "hidden";
      });
    }
    if (mobileNavClose) mobileNavClose.addEventListener("click", closeMobileNav);
    if (mobileNavBackdrop) mobileNavBackdrop.addEventListener("click", closeMobileNav);

    // Coupon apply
    const applyCouponBtn = document.getElementById("applyCouponBtn");
    if (applyCouponBtn) {
      applyCouponBtn.addEventListener("click", () => {
        const raw = document.getElementById("couponInput").value.trim().toUpperCase();
        const fb = document.getElementById("couponFeedback");
        if (!raw) {
          state.couponCode = null;
          saveJSON(STORAGE_KEYS.coupon, null);
          fb.textContent = "";
          renderCartDrawer();
          return;
        }
        const coupon = COUPONS[raw];
        const { subtotal } = cartTotals();
        if (!coupon) {
          fb.classList.add("error");
          fb.textContent = "Invalid code. Try CARE10 or FIRST50.";
          return;
        }
        if (coupon.minOrder && subtotal < coupon.minOrder) {
          fb.classList.add("error");
          fb.textContent = `Minimum order of ${formatINR(coupon.minOrder)} required.`;
          return;
        }
        state.couponCode = raw;
        saveJSON(STORAGE_KEYS.coupon, raw);
        fb.classList.remove("error");
        fb.textContent = `Applied: ${coupon.label}`;
        renderCartDrawer();
        toast(`Coupon ${raw} applied`);
      });
    }

    // Checkout button & form
    const checkoutBtn = document.getElementById("checkoutBtn");
    if (checkoutBtn) {
      checkoutBtn.addEventListener("click", () => {
        const t = cartTotals();
        document.getElementById("checkoutSummaryPill").textContent =
          `${t.totalItems} ${t.totalItems === 1 ? "item" : "items"} • Payable total: ${formatINR(t.total)} (${t.shipping === 0 ? "Free Express Delivery" : "incl. ₹49 delivery"})`;
        document.getElementById("checkoutForm").hidden = false;
        document.getElementById("checkoutSuccess").hidden = true;
        openModal("checkoutModal");
      });
    }

    const checkoutForm = document.getElementById("checkoutForm");
    if (checkoutForm) {
      checkoutForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const t = cartTotals();
        const ref = generateRef("MW");
        const order = {
          ref,
          itemCount: t.totalItems,
          total: t.total,
          slot: document.getElementById("coSlot").value,
          payment: document.getElementById("coPayment").value,
          status: "Confirmed — Packing",
          createdAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        };
        state.orders.unshift(order);
        saveJSON(STORAGE_KEYS.orders, state.orders);
        state.cart = [];
        state.couponCode = null;
        saveJSON(STORAGE_KEYS.cart, state.cart);
        saveJSON(STORAGE_KEYS.coupon, null);
        syncBadges();
        renderProducts();

        e.target.hidden = true;
        const success = document.getElementById("checkoutSuccess");
        success.hidden = false;
        success.innerHTML = `
          <div class="success-icon">&#10003;</div>
          <h4>Order ${escapeHTML(ref)} placed</h4>
          <p>Thank you! Our pharmacist is verifying and packing your items for <strong>${escapeHTML(order.slot)}</strong>. Track it anytime under <em>My Orders</em>.</p>
          <button type="button" class="btn btn-primary" data-close-modals>Done</button>`;
        toast(`Order ${ref} confirmed`);
      });
    }

    // Bind quick modal Rx uploader & optional dedicated rx.html inline uploader
    bindRxUploader("rxFileInput", "rxDropZone", "rxUploadPlaceholder", "rxFilePreview", "rxForm", "rxSuccess", false);
    bindRxUploader("rxInlineFileInput", "rxInlineDropZone", "rxInlinePlaceholder", "rxInlinePreview", "rxInlineForm", "rxInlineSuccess", true);

    // Consultation modal form & optional dedicated services.html inline form
    const bindConsultForm = (formId, successId, dateId) => {
      const form = document.getElementById(formId);
      const success = document.getElementById(successId);
      const dateInput = document.getElementById(dateId);
      if (dateInput) {
        dateInput.valueAsDate = new Date();
        dateInput.min = new Date().toISOString().split("T")[0];
      }
      if (!form || !success) return;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = (form.querySelector("[data-consult-name]") || {}).value || "Customer";
        const slot = (form.querySelector("[data-consult-slot]") || {}).value || "Preferred Slot";
        const topic = (form.querySelector("[data-consult-topic]") || {}).value || "Pharmacy Query";
        form.hidden = true;
        success.hidden = false;
        success.innerHTML = `
          <div class="success-icon">&#10003;</div>
          <h4>Callback scheduled</h4>
          <p>We&rsquo;ve noted your request, <strong>${escapeHTML(name.trim())}</strong>, for <em>${escapeHTML(topic)}</em> during <strong>${escapeHTML(slot)}</strong>. Our pharmacist will reach out shortly.</p>
          <button type="button" class="btn btn-primary btn-sm" ${formId === "consultForm" ? "data-close-modals" : `onclick="document.getElementById('${formId}').hidden=false;document.getElementById('${successId}').hidden=true;"`}>Done</button>`;
        form.reset();
        if (dateInput) dateInput.valueAsDate = new Date();
        toast("Pharmacist callback requested");
      });
    };
    bindConsultForm("consultForm", "consultSuccess", "consultDate");
    bindConsultForm("consultInlineForm", "consultInlineSuccess", "consultInlineDate");

    // Contact form (contact.html)
    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
      contactForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = document.getElementById("contactName").value.trim();
        document.getElementById("contactFeedback").textContent =
          `Thanks, ${name}. Our counter team received your message and will reply shortly.`;
        contactForm.reset();
        toast("Message sent to Medwell Pharmacy");
      });
    }

    // Newsletter form (contact.html)
    const newsletterForm = document.getElementById("newsletterForm");
    if (newsletterForm) {
      newsletterForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("newsletterEmail").value.trim();
        document.getElementById("newsletterFeedback").textContent =
          `Subscribed ${email} — welcome to Medwell health notes.`;
        newsletterForm.reset();
        toast("Subscribed to monthly reminders");
      });
    }

    // Escape closes active overlays
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDrawers();
        closeModals();
        closeMobileNav();
        if (searchPanel && searchToggle) {
          searchPanel.hidden = true;
          searchToggle.setAttribute("aria-expanded", "false");
        }
      }
    });
  }

  /* -------------------- Init -------------------- */
  function init() {
    renderCategories();
    renderFilterPills();
    renderProducts();
    renderJournal();
    renderRxHistoryInline();
    syncBadges();
    bindEvents();
    initObservers();
    init3DCards();
    initMobile3DMotion();

    // Auto-open article reader if journal.html?article=<id>
    const articleParam = urlParams.get("article");
    if (articleParam && currentPage === "journal") {
      openArticleModal(articleParam);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
