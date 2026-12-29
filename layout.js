/* =========================================================
   Medwell Pharmacy — Shared Multipage Chrome (Header, Drawers,
   Modals, Footer). Works over file:// and HTTP with zero build.
   ========================================================= */

(() => {
  const PAGE = document.body.dataset.page || "home";

  const NAV_ITEMS = [
    { id: "home", label: "Home", href: "index.html" },
    { id: "shop", label: "Shop", href: "shop.html" },
    { id: "rx", label: "Upload Rx", href: "rx.html" },
    { id: "services", label: "Services", href: "services.html" },
    { id: "about", label: "About", href: "about.html" },
    { id: "journal", label: "Health Notes", href: "journal.html" },
    { id: "contact", label: "Contact", href: "contact.html" },
  ];

  const desktopLinks = NAV_ITEMS.map(
    (item) =>
      `<a href="${item.href}" class="nav-link${PAGE === item.id ? " active" : ""}"${
        PAGE === item.id ? ' aria-current="page"' : ""
      }>${item.label}</a>`
  ).join("");

  const mobileLinks = NAV_ITEMS.map(
    (item) =>
      `<a href="${item.href}" class="${PAGE === item.id ? "active" : ""}"${
        PAGE === item.id ? ' aria-current="page"' : ""
      }>${item.label}</a>`
  ).join("");

  const topChrome = `
  <!-- Top Announcement Utility Bar -->
  <div class="utility-bar">
    <div class="container utility-inner">
      <p class="utility-msg">
        <span class="utility-dot" aria-hidden="true"></span>
        Free express delivery on orders above <strong>₹499</strong> &middot; 2-hour dispatch in city limits
      </p>
      <div class="utility-links">
        <a class="utility-link" href="rx.html">Upload Prescription</a>
        <span class="utility-sep" aria-hidden="true">|</span>
        <a class="utility-link" href="tel:+918041234567">Helpline: +91 80 4123 4567</a>
        <span class="utility-sep" aria-hidden="true">|</span>
        <button class="utility-link" data-open-orders>My Orders</button>
      </div>
    </div>
  </div>

  <!-- Sticky Header -->
  <header class="site-header" id="siteHeader">
    <div class="scroll-progress" id="scrollProgress" aria-hidden="true"></div>
    <div class="container header-inner">
      <a href="index.html" class="brand" aria-label="Medwell Pharmacy Home">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="36" height="36" rx="10" fill="currentColor" />
            <path d="M15.2 9.5h5.6v5.7h5.7v5.6h-5.7v5.7h-5.6v-5.7H9.5v-5.6h5.7V9.5Z" fill="#FBF6EC" />
            <path d="M11 18h3.7l1.5-2.8 2.4 5.6 1.7-2.8H25" stroke="#174D43" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </span>
        <span class="brand-text">
          <span class="brand-name">Medwell</span>
          <span class="brand-sub">Pharmacy &amp; Wellness</span>
        </span>
      </a>

      <nav class="primary-nav" aria-label="Primary navigation">
        ${desktopLinks}
      </nav>

      <div class="header-actions">
        <button class="icon-btn" id="searchToggleBtn" aria-label="Search products" aria-expanded="false" aria-controls="searchBarPanel">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        </button>

        <button class="icon-btn badge-btn" id="wishlistBtn" aria-label="Saved items">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12.6 12 20l-7.5-7.4a5 5 0 0 1 7.1-7.1l.4.4.4-.4a5 5 0 0 1 7.1 7.1Z" /></svg>
          <span class="count-badge hidden" id="wishlistCount">0</span>
        </button>

        <button class="cart-btn" id="cartBtn" aria-label="Open shopping cart">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 13H5L6 7Z" /><path d="M9 7V6a3 3 0 0 1 6 0v1" /></svg>
          <span class="cart-btn-label">Cart</span>
          <span class="cart-count" id="cartCount">0</span>
        </button>

        <button class="icon-btn mobile-menu-btn" id="mobileMenuBtn" aria-label="Open menu" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </div>
    </div>

    <!-- Expandable Live Search Panel -->
    <div class="search-panel" id="searchBarPanel" hidden>
      <div class="container search-panel-inner">
        <div class="search-input-wrap">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input type="search" id="liveSearchInput" placeholder="Search medicines, vitamins, BP monitors, skincare, ORS..." autocomplete="off" />
          <button class="search-clear" id="searchClearBtn" aria-label="Clear search" hidden>&times;</button>
        </div>
        <div class="search-quick-tags">
          <span>Popular:</span>
          <button type="button" class="quick-tag" data-quick-search="Vitamin D3">Vitamin D3</button>
          <button type="button" class="quick-tag" data-quick-search="BP Monitor">BP Monitor</button>
          <button type="button" class="quick-tag" data-quick-search="Paracetamol">Paracetamol</button>
          <button type="button" class="quick-tag" data-quick-search="First-Aid">First Aid</button>
          <button type="button" class="quick-tag" data-quick-search="ORS">ORS</button>
        </div>
        <div class="live-results" id="liveSearchResults"></div>
      </div>
    </div>
  </header>

  <!-- Mobile Navigation Drawer -->
  <div class="mobile-nav-backdrop" id="mobileNavBackdrop" hidden></div>
  <aside class="mobile-nav" id="mobileNav" aria-label="Mobile menu" hidden>
    <div class="mobile-nav-head">
      <span class="brand-name">Medwell</span>
      <button class="icon-btn" id="mobileNavClose" aria-label="Close menu">&times;</button>
    </div>
    <nav class="mobile-nav-links">
      ${mobileLinks}
    </nav>
    <div class="mobile-nav-cta">
      <a href="rx.html" class="btn btn-primary btn-full">Upload Prescription</a>
      <button type="button" class="btn btn-outline btn-full" data-open-consult>Ask a Pharmacist</button>
      <button type="button" class="btn btn-ghost btn-full" data-open-orders>View My Orders</button>
    </div>
  </aside>`;

  const bottomChrome = `
  <!-- Footer -->
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand-col">
          <a href="index.html" class="brand brand-light">
            <span class="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="36" height="36" rx="10" fill="#1F6054" />
                <path d="M15.2 9.5h5.6v5.7h5.7v5.6h-5.7v5.7h-5.6v-5.7H9.5v-5.6h5.7V9.5Z" fill="#FBF6EC" />
                <path d="M11 18h3.7l1.5-2.8 2.4 5.6 1.7-2.8H25" stroke="#1D241F" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </span>
            <span class="brand-text">
              <span class="brand-name">Medwell</span>
              <span class="brand-sub">Pharmacy &amp; Wellness</span>
            </span>
          </a>
          <p class="footer-desc">
            Licensed neighborhood medical shop &amp; online pharmacy serving families with genuine medicines, certified devices, and personal pharmacist guidance.
          </p>
          <p class="footer-license">
            DL No: KA-B2/20B/18492 &amp; 21B/18493<br />
            GSTIN: 29AABCM1234F1Z5
          </p>
        </div>

        <div>
          <h4>Shop Aisles</h4>
          <ul class="footer-links">
            <li><a href="shop.html?category=Pain%20%26%20Fever">Pain &amp; Fever</a></li>
            <li><a href="shop.html?category=Vitamins%20%26%20Immunity">Vitamins &amp; Immunity</a></li>
            <li><a href="shop.html?category=Medical%20Devices">Medical Devices</a></li>
            <li><a href="shop.html?category=First%20Aid%20%26%20Wound">First Aid &amp; Wound</a></li>
            <li><a href="shop.html?category=Skin%20%26%20Derma">Skin &amp; Derma</a></li>
            <li><a href="shop.html?category=Mother%20%26%20Baby">Mother &amp; Baby</a></li>
          </ul>
        </div>

        <div>
          <h4>Pages &amp; Services</h4>
          <ul class="footer-links">
            <li><a href="rx.html">Upload Prescription</a></li>
            <li><a href="services.html">Care Services &amp; Callbacks</a></li>
            <li><a href="about.html">About Our Pharmacy</a></li>
            <li><a href="journal.html">Pharmacist&rsquo;s Health Notes</a></li>
            <li><a href="contact.html">Store Hours &amp; Contact</a></li>
            <li><button type="button" data-open-orders>Track My Orders</button></li>
          </ul>
        </div>

        <div>
          <h4>Store &amp; Payments</h4>
          <p class="footer-address">
            42 Parkview Avenue, Indiranagar<br />
            Bengaluru 560038<br />
            Daily: 8:00 AM &ndash; 11:00 PM
          </p>
          <div class="payment-pills" aria-label="Accepted payment methods">
            <span>UPI</span>
            <span>Visa</span>
            <span>Mastercard</span>
            <span>RuPay</span>
            <span>COD</span>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <p>&copy; 2026 Medwell Pharmacy. All rights reserved.</p>
        <p class="footer-disclaimer">
          Medical Disclaimer: Product descriptions are for general reference and do not replace advice from your physician. Prescription medicines are dispensed strictly against a valid doctor&rsquo;s prescription.
        </p>
      </div>
    </div>
  </footer>

  <!-- Slide-Over Backdrop -->
  <div class="drawer-backdrop" id="drawerBackdrop" hidden></div>

  <!-- Cart Drawer -->
  <aside class="drawer" id="cartDrawer" role="dialog" aria-modal="true" aria-label="Shopping cart" hidden>
    <div class="drawer-head">
      <div>
        <h3>Your Cart</h3>
        <p class="drawer-sub" id="cartDrawerSubtitle">0 items selected</p>
      </div>
      <button class="icon-btn" data-close-drawers aria-label="Close cart">&times;</button>
    </div>

    <div class="delivery-progress" id="deliveryProgressWrap">
      <p id="deliveryProgressText">Add ₹499 more for free express delivery</p>
      <div class="progress-track"><div class="progress-fill" id="deliveryProgressFill" style="width:0%"></div></div>
    </div>

    <div class="drawer-body" id="cartItemsContainer"></div>

    <div class="drawer-foot" id="cartFooter" hidden>
      <div class="coupon-row">
        <input type="text" id="couponInput" placeholder="Coupon code (try CARE10)" aria-label="Coupon code" />
        <button type="button" class="btn btn-outline btn-sm" id="applyCouponBtn">Apply</button>
      </div>
      <p class="coupon-feedback" id="couponFeedback" aria-live="polite"></p>
      <dl class="cart-totals">
        <div><dt>Subtotal</dt><dd id="cartSubtotal">₹0</dd></div>
        <div id="discountRow" class="hidden"><dt>Discount (<span id="discountCodeLabel"></span>)</dt><dd class="text-success" id="cartDiscount">-₹0</dd></div>
        <div><dt>Express Delivery</dt><dd id="cartShipping">₹49</dd></div>
        <div class="total-line"><dt>Total</dt><dd id="cartTotal">₹0</dd></div>
      </dl>
      <button type="button" class="btn btn-primary btn-full btn-lg" id="checkoutBtn">Proceed to Checkout</button>
    </div>
  </aside>

  <!-- Wishlist Drawer -->
  <aside class="drawer" id="wishlistDrawer" role="dialog" aria-modal="true" aria-label="Saved items" hidden>
    <div class="drawer-head">
      <div>
        <h3>Saved Items</h3>
        <p class="drawer-sub" id="wishlistDrawerSubtitle">Your bookmarked essentials</p>
      </div>
      <button class="icon-btn" data-close-drawers aria-label="Close saved items">&times;</button>
    </div>
    <div class="drawer-body" id="wishlistItemsContainer"></div>
  </aside>

  <!-- Orders & Prescriptions History Drawer -->
  <aside class="drawer" id="ordersDrawer" role="dialog" aria-modal="true" aria-label="Orders and prescription history" hidden>
    <div class="drawer-head">
      <div>
        <h3>Orders &amp; Prescriptions</h3>
        <p class="drawer-sub">Saved locally in this browser</p>
      </div>
      <button class="icon-btn" data-close-drawers aria-label="Close orders">&times;</button>
    </div>
    <div class="drawer-body" id="ordersItemsContainer"></div>
  </aside>

  <!-- Shared Modal Backdrop -->
  <div class="modal-backdrop" id="modalBackdrop" hidden></div>

  <!-- Product Detail Modal -->
  <div class="modal modal-lg" id="productModal" role="dialog" aria-modal="true" aria-label="Product details" hidden>
    <button class="modal-close" data-close-modals aria-label="Close product details">&times;</button>
    <div id="productModalBody"></div>
  </div>

  <!-- Quick Upload Prescription Modal -->
  <div class="modal" id="rxModal" role="dialog" aria-modal="true" aria-label="Upload prescription" hidden>
    <button class="modal-close" data-close-modals aria-label="Close prescription upload">&times;</button>
    <div class="modal-inner" id="rxModalContent">
      <p class="kicker">Secure Rx Verification</p>
      <h3 class="modal-title">Upload your prescription</h3>
      <p class="modal-sub">Attach a photo or PDF of your valid doctor&rsquo;s prescription. Our licensed pharmacist calls within 15 minutes before billing.</p>

      <form id="rxForm" class="modal-form">
        <label class="upload-zone" id="rxDropZone" for="rxFileInput">
          <input type="file" id="rxFileInput" accept="image/png,image/jpeg,image/webp,application/pdf" hidden />
          <div id="rxUploadPlaceholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
            <strong>Click to upload or drag file here</strong>
            <span>JPG, PNG, WEBP, or PDF &middot; Max 10 MB</span>
          </div>
          <div id="rxFilePreview" class="rx-preview" hidden></div>
        </label>

        <div class="field-row">
          <div class="field">
            <label for="rxPatientName">Patient Name</label>
            <input id="rxPatientName" type="text" placeholder="Full name on prescription" required />
          </div>
          <div class="field">
            <label for="rxPhone">Mobile Number</label>
            <input id="rxPhone" type="tel" placeholder="+91 98XXX XXXXX" required />
          </div>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="rxSlot">Preferred Delivery Window</label>
            <select id="rxSlot">
              <option>Express (Within 2 Hours)</option>
              <option>Evening (6:00 PM &ndash; 9:00 PM)</option>
              <option>Tomorrow Morning (8:00 AM &ndash; 11:00 AM)</option>
              <option>In-Store Counter Pickup</option>
            </select>
          </div>
          <div class="field">
            <label for="rxAddress">Area / PIN Code</label>
            <input id="rxAddress" type="text" placeholder="e.g. Indiranagar, 560038" required />
          </div>
        </div>

        <label class="checkbox-field">
          <input type="checkbox" id="rxAllowGeneric" />
          <span>Please suggest identical lower-cost generic options during the confirmation call</span>
        </label>

        <div class="field">
          <label for="rxNotes">Notes for pharmacist (optional)</label>
          <textarea id="rxNotes" rows="2" placeholder="e.g. Pack 30 days only, call after 5 PM..."></textarea>
        </div>

        <button type="submit" class="btn btn-primary btn-full btn-lg">Submit Prescription for Review</button>
      </form>
      <div id="rxSuccess" class="success-state" hidden></div>
    </div>
  </div>

  <!-- Consultation Booking Modal -->
  <div class="modal" id="consultModal" role="dialog" aria-modal="true" aria-label="Book pharmacist consultation" hidden>
    <button class="modal-close" data-close-modals aria-label="Close consultation modal">&times;</button>
    <div class="modal-inner">
      <p class="kicker">Complimentary Guidance</p>
      <h3 class="modal-title">Talk to a registered pharmacist</h3>
      <p class="modal-sub">Choose a topic and preferred time &mdash; one of our senior pharmacists will call you back directly.</p>

      <form id="consultForm" class="modal-form">
        <div class="field">
          <label for="consultTopic">Consultation Topic</label>
          <select id="consultTopic">
            <option>Dosage &amp; Safety Query</option>
            <option>Monthly Chronic Refill Plan</option>
            <option>Device Calibration &amp; Setup</option>
            <option>Drug Interaction Check</option>
            <option>General Inquiry</option>
          </select>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="consultName">Your Name</label>
            <input id="consultName" type="text" required placeholder="Full name" />
          </div>
          <div class="field">
            <label for="consultPhone">Phone Number</label>
            <input id="consultPhone" type="tel" required placeholder="+91 98XXX XXXXX" />
          </div>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="consultDate">Preferred Date</label>
            <input id="consultDate" type="date" required />
          </div>
          <div class="field">
            <label for="consultSlot">Time Slot</label>
            <select id="consultSlot">
              <option>As soon as possible (15 min)</option>
              <option>Morning (9:00 AM &ndash; 12:00 PM)</option>
              <option>Afternoon (12:00 PM &ndash; 4:00 PM)</option>
              <option>Evening (4:00 PM &ndash; 8:00 PM)</option>
            </select>
          </div>
        </div>
        <button type="submit" class="btn btn-primary btn-full btn-lg">Request Callback</button>
      </form>
      <div id="consultSuccess" class="success-state" hidden></div>
    </div>
  </div>

  <!-- Checkout Modal -->
  <div class="modal" id="checkoutModal" role="dialog" aria-modal="true" aria-label="Checkout" hidden>
    <button class="modal-close" data-close-modals aria-label="Close checkout">&times;</button>
    <div class="modal-inner">
      <p class="kicker">Express Checkout</p>
      <h3 class="modal-title">Complete your order</h3>
      <div class="checkout-summary-pill" id="checkoutSummaryPill"></div>

      <form id="checkoutForm" class="modal-form">
        <div class="field-row">
          <div class="field">
            <label for="coName">Recipient Name</label>
            <input id="coName" type="text" required placeholder="Full name" />
          </div>
          <div class="field">
            <label for="coPhone">Mobile Number</label>
            <input id="coPhone" type="tel" required placeholder="+91 98XXX XXXXX" />
          </div>
        </div>
        <div class="field">
          <label for="coAddress">Delivery Address</label>
          <textarea id="coAddress" rows="2" required placeholder="Flat / House No., Street, Landmark, PIN Code"></textarea>
        </div>
        <div class="field-row">
          <div class="field">
            <label for="coSlot">Delivery Slot</label>
            <select id="coSlot">
              <option>Express (Within 2 Hours)</option>
              <option>Evening (6:00 PM &ndash; 9:00 PM)</option>
              <option>Tomorrow Morning (8:00 AM &ndash; 11:00 AM)</option>
              <option>Store Pickup (Ready in 20 mins)</option>
            </select>
          </div>
          <div class="field">
            <label for="coPayment">Payment Method</label>
            <select id="coPayment">
              <option>UPI / Google Pay / PhonePe</option>
              <option>Cash / Card on Delivery</option>
              <option>Credit / Debit Card</option>
            </select>
          </div>
        </div>
        <p class="demo-note">Demo storefront: clicking Place Order records a mock order locally without charging any payment.</p>
        <button type="submit" class="btn btn-primary btn-full btn-lg">Place Order</button>
      </form>
      <div id="checkoutSuccess" class="success-state" hidden></div>
    </div>
  </div>

  <!-- Health Article Reader Modal -->
  <div class="modal" id="articleModal" role="dialog" aria-modal="true" aria-label="Health note article" hidden>
    <button class="modal-close" data-close-modals aria-label="Close article">&times;</button>
    <div class="modal-inner" id="articleModalBody"></div>
  </div>

  <!-- Toast Stack -->
  <div class="toast-region" id="toastRegion" aria-live="polite" aria-atomic="true"></div>`;

  const topSlot = document.getElementById("siteTop");
  const bottomSlot = document.getElementById("siteBottom");
  if (topSlot) topSlot.outerHTML = topChrome;
  if (bottomSlot) bottomSlot.outerHTML = bottomChrome;

  // Block pinch-zoom, Ctrl/Cmd wheel zoom, and Ctrl/Cmd +/-/0 keyboard zoom
  const preventMultiTouch = (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  };
  document.addEventListener("touchstart", preventMultiTouch, { passive: false });
  document.addEventListener("touchmove", preventMultiTouch, { passive: false });

  ["gesturestart", "gesturechange", "gestureend"].forEach((evt) => {
    document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
  });

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    },
    { passive: false }
  );

  window.addEventListener(
    "keydown",
    (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        ["+", "-", "=", "_", "0"].includes(e.key)
      ) {
        e.preventDefault();
      }
    },
    { passive: false }
  );
})();
