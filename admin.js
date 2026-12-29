/* =========================================================
   Medwell Pharmacy — Demo Admin Console (localStorage only)
   No links or hints exposed on the public storefront.
   ========================================================= */

(() => {
  const DEMO_USER = "admin";
  const DEMO_PASS = "medwell@2026";

  const KEYS = {
    session: "medwell_admin_session_v1",
    orders: "medwell_orders_v1",
    rx: "medwell_rx_v1",
    products: "medwell_products_v1",
  };

  const ORDER_STATUSES = [
    "Confirmed — Packing",
    "Pharmacist Verified",
    "Out for Delivery",
    "Delivered",
    "Cancelled",
  ];

  const RX_STATUSES = [
    "Pending Review",
    "Verified — Called",
    "Packed",
    "Dispatched",
    "Completed",
  ];

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      toast("Storage limit reached");
    }
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function formatINR(n) {
    return "₹" + Number(n || 0).toLocaleString("en-IN");
  }

  function toast(msg) {
    const region = document.getElementById("toastRegion");
    if (!region) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }

  function getOrders() {
    return loadJSON(KEYS.orders, []);
  }

  function getRx() {
    return loadJSON(KEYS.rx, []);
  }

  function getCatalog() {
    const custom = loadJSON(KEYS.products, null);
    return Array.isArray(custom) && custom.length ? custom : structuredClone(PRODUCTS);
  }

  function saveCatalog(list) {
    saveJSON(KEYS.products, list);
  }

  /* -------------------- Auth Gate -------------------- */
  function isAuthed() {
    return localStorage.getItem(KEYS.session) === "ok";
  }

  function showView() {
    const loginView = document.getElementById("adminLoginView");
    const appView = document.getElementById("adminAppView");
    if (isAuthed()) {
      loginView.hidden = true;
      appView.hidden = false;
      renderAll();
    } else {
      loginView.hidden = false;
      appView.hidden = true;
    }
  }

  /* -------------------- Rendering -------------------- */
  function renderOverview() {
    const orders = getOrders();
    const rx = getRx();
    const catalog = getCatalog();
    const revenue = orders
      .filter((o) => o.status !== "Cancelled")
      .reduce((sum, o) => sum + Number(o.total || 0), 0);

    document.getElementById("kpiOrders").textContent = orders.length;
    document.getElementById("kpiRevenue").textContent = formatINR(revenue);
    document.getElementById("kpiRx").textContent = rx.length;
    document.getElementById("kpiProducts").textContent = catalog.length;

    document.getElementById("navOrderCount").textContent = orders.length;
    document.getElementById("navRxCount").textContent = rx.length;
    document.getElementById("navProdCount").textContent = catalog.length;

    const ovOrders = document.getElementById("overviewOrders");
    ovOrders.innerHTML = orders.length
      ? orders
          .slice(0, 4)
          .map(
            (o) => `
          <div class="history-card" style="margin-bottom:8px;">
            <div class="history-card-head">
              <strong>${escapeHTML(o.ref)}</strong>
              <span class="status-chip">${escapeHTML(o.status || "Confirmed")}</span>
            </div>
            <p>${o.itemCount} items &middot; ${formatINR(o.total)} &middot; ${escapeHTML(o.slot)}</p>
          </div>`
          )
          .join("")
      : `<p style="font-size:13px;color:var(--ink-subtle);margin:0;">No orders yet. Place a test order on the storefront or click <em>+ Add Sample Order</em>.</p>`;

    const ovRx = document.getElementById("overviewRx");
    ovRx.innerHTML = rx.length
      ? rx
          .slice(0, 4)
          .map(
            (r) => `
          <div class="history-card" style="margin-bottom:8px;">
            <div class="history-card-head">
              <strong>${escapeHTML(r.ref)}</strong>
              <span class="status-chip">${escapeHTML(r.status || "Pending Review")}</span>
            </div>
            <p>${escapeHTML(r.patient)} &middot; ${escapeHTML(r.fileName)}</p>
          </div>`
          )
          .join("")
      : `<p style="font-size:13px;color:var(--ink-subtle);margin:0;">No prescriptions uploaded yet.</p>`;
  }

  function renderOrders() {
    const q = (document.getElementById("orderSearchInput").value || "").trim().toLowerCase();
    const orders = getOrders().filter(
      (o) =>
        !q ||
        String(o.ref).toLowerCase().includes(q) ||
        String(o.slot).toLowerCase().includes(q) ||
        String(o.payment).toLowerCase().includes(q)
    );
    const tbody = document.getElementById("ordersTableBody");
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--ink-subtle);text-align:center;padding:24px;">No orders found in localStorage.</td></tr>`;
      return;
    }

    tbody.innerHTML = orders
      .map((o) => {
        const opts = ORDER_STATUSES.map(
          (s) => `<option value="${escapeHTML(s)}"${o.status === s ? " selected" : ""}>${escapeHTML(s)}</option>`
        ).join("");
        return `
        <tr>
          <td data-label="Order Ref"><div><strong>${escapeHTML(o.ref)}</strong><br><span style="font-size:11px;color:var(--ink-subtle);">${escapeHTML(o.createdAt || "")}</span></div></td>
          <td data-label="Items">${Number(o.itemCount || 0)}</td>
          <td data-label="Total"><strong>${formatINR(o.total)}</strong></td>
          <td data-label="Slot / Pay"><div>${escapeHTML(o.slot)}<br><span style="font-size:11px;color:var(--ink-subtle);">${escapeHTML(o.payment)}</span></div></td>
          <td data-label="Status"><select data-order-status="${escapeHTML(o.ref)}">${opts}</select></td>
          <td data-label="Action"><button type="button" class="admin-btn-danger" data-del-order="${escapeHTML(o.ref)}">Delete</button></td>
        </tr>`;
      })
      .join("");
  }

  function renderRx() {
    const list = getRx();
    const tbody = document.getElementById("rxTableBody");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="color:var(--ink-subtle);text-align:center;padding:24px;">No prescriptions uploaded yet.</td></tr>`;
      return;
    }
    tbody.innerHTML = list
      .map((r) => {
        const status = r.status || "Pending Review";
        const opts = RX_STATUSES.map(
          (s) => `<option value="${escapeHTML(s)}"${status === s ? " selected" : ""}>${escapeHTML(s)}</option>`
        ).join("");
        return `
        <tr>
          <td data-label="Ref ID"><div><strong>${escapeHTML(r.ref)}</strong><br><span style="font-size:11px;color:var(--ink-subtle);">${escapeHTML(r.createdAt || "")}</span></div></td>
          <td data-label="Patient">${escapeHTML(r.patient)}</td>
          <td data-label="File">${escapeHTML(r.fileName)}</td>
          <td data-label="Slot">${escapeHTML(r.slot)}</td>
          <td data-label="Status"><select data-rx-status="${escapeHTML(r.ref)}">${opts}</select></td>
          <td data-label="Action"><button type="button" class="admin-btn-danger" data-del-rx="${escapeHTML(r.ref)}">Delete</button></td>
        </tr>`;
      })
      .join("");
  }

  function renderProducts() {
    const catalog = getCatalog();
    const tbody = document.getElementById("productsTableBody");
    tbody.innerHTML = catalog
      .map((p) => {
        const v = p.variants[0];
        return `
        <tr>
          <td data-label="Product">
            <div class="admin-prod-cell">
              <img src="${escapeHTML(p.image)}" alt="" />
              <div>
                <strong>${escapeHTML(p.name)}</strong><br>
                <span style="font-size:11.5px;color:var(--ink-subtle);">${escapeHTML(p.brand)}</span>
              </div>
            </div>
          </td>
          <td data-label="Category">${escapeHTML(p.category)}</td>
          <td data-label="Pack">${escapeHTML(v.label)}</td>
          <td data-label="Price (₹)"><input class="admin-inline-input" style="width:86px;" type="number" min="1" value="${v.price}" data-edit-price="${escapeHTML(p.id)}" /></td>
          <td data-label="MRP (₹)"><input class="admin-inline-input" style="width:86px;" type="number" min="1" value="${v.mrp}" data-edit-mrp="${escapeHTML(p.id)}" /></td>
          <td data-label="Action"><button type="button" class="admin-btn-danger" data-del-prod="${escapeHTML(p.id)}">Remove</button></td>
        </tr>`;
      })
      .join("");
  }

  function populateCategorySelect() {
    const sel = document.getElementById("npCategory");
    sel.innerHTML = CATEGORIES.map(
      (c) => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`
    ).join("");
  }

  function renderAll() {
    renderOverview();
    renderOrders();
    renderRx();
    renderProducts();
  }

  /* -------------------- Sample Seed Helpers -------------------- */
  function addSampleOrder() {
    const orders = getOrders();
    const ref = `MW-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    orders.unshift({
      ref,
      itemCount: 3,
      total: 1087,
      slot: "Express (Within 2 Hours)",
      payment: "UPI / Google Pay / PhonePe",
      status: "Confirmed — Packing",
      createdAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    });
    saveJSON(KEYS.orders, orders);
    renderAll();
    toast(`Sample order ${ref} added`);
  }

  function addSampleRx() {
    const rx = getRx();
    const ref = `RX-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    rx.unshift({
      ref,
      patient: "Demo Patient",
      fileName: "sample-prescription.pdf",
      slot: "Evening (6:00 PM – 9:00 PM)",
      status: "Pending Review",
      createdAt: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
    });
    saveJSON(KEYS.rx, rx);
    renderAll();
    toast(`Sample Rx ${ref} added`);
  }

  function exportBackup() {
    const payload = {
      exportedAt: new Date().toISOString(),
      orders: getOrders(),
      prescriptions: getRx(),
      products: getCatalog(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "medwell-local-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    toast("Backup JSON downloaded");
  }

  /* -------------------- Events -------------------- */
  function bindEvents() {
    // Password toggle
    const pwToggle = document.getElementById("togglePwBtn");
    const pwInput = document.getElementById("adminPass");
    pwToggle.addEventListener("click", () => {
      const showing = pwInput.type === "text";
      pwInput.type = showing ? "password" : "text";
      pwToggle.textContent = showing ? "Show" : "Hide";
    });

    // Login
    document.getElementById("adminLoginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const u = document.getElementById("adminUser").value.trim();
      const p = document.getElementById("adminPass").value;
      const err = document.getElementById("loginError");
      if (u === DEMO_USER && p === DEMO_PASS) {
        err.textContent = "";
        localStorage.setItem(KEYS.session, "ok");
        showView();
        toast("Signed in to demo admin console");
      } else {
        err.textContent = "Invalid username or password.";
      }
    });

    // Logout
    document.getElementById("adminLogoutBtn").addEventListener("click", () => {
      localStorage.removeItem(KEYS.session);
      document.getElementById("adminLoginForm").reset();
      showView();
    });

    // Tabs
    const titles = {
      overview: "Dashboard Overview",
      orders: "Orders Manager",
      rx: "Prescription Queue",
      products: "Catalog Products",
      data: "Backup & Reset",
    };
    document.querySelectorAll(".admin-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;
        document.querySelectorAll(".admin-nav-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.querySelectorAll(".admin-tab").forEach((sec) => {
          sec.hidden = sec.id !== `tab-${tab}`;
        });
        document.getElementById("tabHeading").textContent = titles[tab] || "Dashboard";
      });
    });

    // Search orders
    document.getElementById("orderSearchInput").addEventListener("input", renderOrders);

    // Seed buttons
    document.getElementById("seedOrderBtn").addEventListener("click", addSampleOrder);
    document.getElementById("seedOrderBtn2").addEventListener("click", addSampleOrder);
    document.getElementById("seedRxBtn").addEventListener("click", addSampleRx);
    document.getElementById("seedRxBtn2").addEventListener("click", addSampleRx);

    // Export / Reset
    document.getElementById("exportDataBtn").addEventListener("click", exportBackup);
    document.getElementById("exportDataBtn2").addEventListener("click", exportBackup);
    document.getElementById("resetCatalogBtn").addEventListener("click", () => {
      if (!confirm("Restore default 15-item catalog?")) return;
      localStorage.removeItem(KEYS.products);
      renderAll();
      toast("Default catalog restored");
    });
    document.getElementById("clearOrdersBtn").addEventListener("click", () => {
      if (!confirm("Clear all demo orders and prescriptions from localStorage?")) return;
      localStorage.removeItem(KEYS.orders);
      localStorage.removeItem(KEYS.rx);
      renderAll();
      toast("Orders and prescriptions cleared");
    });

    // Delegated table changes
    document.addEventListener("change", (e) => {
      const orderSel = e.target.closest("[data-order-status]");
      if (orderSel) {
        const orders = getOrders();
        const found = orders.find((o) => o.ref === orderSel.dataset.orderStatus);
        if (found) {
          found.status = orderSel.value;
          saveJSON(KEYS.orders, orders);
          renderOverview();
          toast(`${found.ref} → ${found.status}`);
        }
        return;
      }

      const rxSel = e.target.closest("[data-rx-status]");
      if (rxSel) {
        const rx = getRx();
        const found = rx.find((r) => r.ref === rxSel.dataset.rxStatus);
        if (found) {
          found.status = rxSel.value;
          saveJSON(KEYS.rx, rx);
          renderOverview();
          toast(`${found.ref} → ${found.status}`);
        }
        return;
      }

      const priceIn = e.target.closest("[data-edit-price]");
      if (priceIn) {
        const list = getCatalog();
        const found = list.find((p) => p.id === priceIn.dataset.editPrice);
        const val = Math.max(1, Number(priceIn.value) || 1);
        if (found) {
          found.variants[0].price = val;
          saveCatalog(list);
          toast(`Updated price for ${found.name}`);
        }
        return;
      }

      const mrpIn = e.target.closest("[data-edit-mrp]");
      if (mrpIn) {
        const list = getCatalog();
        const found = list.find((p) => p.id === mrpIn.dataset.editMrp);
        const val = Math.max(1, Number(mrpIn.value) || 1);
        if (found) {
          found.variants[0].mrp = val;
          saveCatalog(list);
          toast(`Updated MRP for ${found.name}`);
        }
      }
    });

    // Delegated delete buttons
    document.addEventListener("click", (e) => {
      const delOrder = e.target.closest("[data-del-order]");
      if (delOrder) {
        const orders = getOrders().filter((o) => o.ref !== delOrder.dataset.delOrder);
        saveJSON(KEYS.orders, orders);
        renderAll();
        toast("Order removed");
        return;
      }
      const delRx = e.target.closest("[data-del-rx]");
      if (delRx) {
        const rx = getRx().filter((r) => r.ref !== delRx.dataset.delRx);
        saveJSON(KEYS.rx, rx);
        renderAll();
        toast("Prescription removed");
        return;
      }
      const delProd = e.target.closest("[data-del-prod]");
      if (delProd) {
        const list = getCatalog().filter((p) => p.id !== delProd.dataset.delProd);
        if (!list.length) {
          toast("Keep at least 1 product in catalog");
          return;
        }
        saveCatalog(list);
        renderAll();
        toast("Product removed from catalog");
      }
    });

    // Add new product
    document.getElementById("addProductForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("npName").value.trim();
      const category = document.getElementById("npCategory").value;
      const brand = document.getElementById("npBrand").value.trim() || "Medwell Care";
      const label = document.getElementById("npPack").value.trim();
      const price = Math.max(1, Number(document.getElementById("npPrice").value));
      const mrp = Math.max(price, Number(document.getElementById("npMrp").value));
      const benefit = document.getElementById("npBenefit").value.trim();
      const image = document.getElementById("npImage").value;
      const list = getCatalog();

      const id =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        Math.floor(100 + Math.random() * 900);

      list.unshift({
        id,
        name,
        category,
        type: category === "Medical Devices" ? "Device" : "OTC",
        brand,
        benefit,
        badge: "New",
        badgeStyle: "",
        image,
        rating: 4.8,
        reviews: 1,
        featuredRank: 0,
        description: benefit,
        ingredients: "Added via local catalog console.",
        usage: "Follow label or pharmacist advice.",
        safety: "Store in a cool, dry place.",
        variants: [{ label, price, mrp }],
      });

      saveCatalog(list);
      e.target.reset();
      document.getElementById("npBrand").value = "Medwell Care";
      renderAll();
      toast(`Added "${name}" to catalog`);
    });
  }

  populateCategorySelect();
  bindEvents();
  showView();
})();
