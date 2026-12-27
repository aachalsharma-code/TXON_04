/* NOVA Storefront Application
 * Vanilla ES6+ catalog using filter(), sort(), map(), find(), and reduce()
 */

const STORAGE_KEYS = {
  cart: 'nova_cart_v1',
  wishlist: 'nova_wishlist_v1',
};

const state = {
  products: [],
  searchQuery: '',
  selectedCategory: 'All',
  sortBy: 'featured',
  showSavedOnly: false,
  cart: loadFromStorage(STORAGE_KEYS.cart, []),
  wishlist: loadFromStorage(STORAGE_KEYS.wishlist, []),
  activeProductId: null,
  modalQuantity: 1,
  lastFocusedElement: null,
};

const elements = {
  header: document.getElementById('site-header'),
  mobileMenuBtn: document.getElementById('mobile-menu-btn'),
  mobileNav: document.getElementById('mobile-nav'),
  headerSearchBtn: document.getElementById('header-search-btn'),
  headerWishlistBtn: document.getElementById('header-wishlist-btn'),
  headerCartBtn: document.getElementById('header-cart-btn'),
  navNewArrivals: document.getElementById('nav-new-arrivals'),
  mobileNewArrivals: document.getElementById('mobile-new-arrivals'),
  footerNewArrivals: document.getElementById('footer-new-arrivals'),
  wishlistCount: document.getElementById('wishlist-count'),
  cartCount: document.getElementById('cart-count'),
  heroProductCount: document.getElementById('hero-product-count'),

  catalogHeading: document.getElementById('catalog-heading'),
  featuredGrid: document.getElementById('featured-grid'),
  productGrid: document.getElementById('product-grid'),
  resultCount: document.getElementById('result-count'),
  emptyState: document.getElementById('empty-state'),
  emptyCopy: document.getElementById('empty-copy'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),

  searchInput: document.getElementById('search-input'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  sortSelect: document.getElementById('sort-select'),
  categoryFilters: document.getElementById('category-filters'),
  savedFilterNotice: document.getElementById('saved-filter-notice'),
  exitSavedFilter: document.getElementById('exit-saved-filter'),

  modal: document.getElementById('product-modal'),
  modalClose: document.getElementById('modal-close'),
  modalImage: document.getElementById('modal-image'),
  modalCategory: document.getElementById('modal-category'),
  modalAvailability: document.getElementById('modal-availability'),
  modalTitle: document.getElementById('modal-title'),
  modalRatingValue: document.getElementById('modal-rating-value'),
  modalReviews: document.getElementById('modal-reviews'),
  modalPrice: document.getElementById('modal-price'),
  modalOriginalPrice: document.getElementById('modal-original-price'),
  modalDiscount: document.getElementById('modal-discount'),
  modalDescription: document.getElementById('modal-description'),
  qtyDecrease: document.getElementById('qty-decrease'),
  qtyIncrease: document.getElementById('qty-increase'),
  qtyValue: document.getElementById('qty-value'),
  modalAddToCart: document.getElementById('modal-add-to-cart'),
  modalWishlistBtn: document.getElementById('modal-wishlist-btn'),

  drawer: document.getElementById('cart-drawer'),
  drawerClose: document.getElementById('drawer-close'),
  drawerCount: document.getElementById('drawer-count'),
  cartItems: document.getElementById('cart-items'),
  cartFooter: document.getElementById('cart-footer'),
  cartSubtotal: document.getElementById('cart-subtotal'),
  checkoutDemoBtn: document.getElementById('checkout-demo-btn'),

  newsletterForm: document.getElementById('newsletter-form'),
  newsletterEmail: document.getElementById('newsletter-email'),
  newsletterFeedback: document.getElementById('newsletter-feedback'),
  backToTop: document.getElementById('back-to-top'),
  toastRegion: document.getElementById('toast-region'),
};

/* Helpers */
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function getDiscountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* Data Loading */
async function loadProducts() {
  try {
    const response = await fetch('data/products.json');
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    state.products = Array.isArray(data) ? data : [];

    // Keep only valid product IDs from persisted wishlist/cart
    const validIds = new Set(state.products.map((item) => item.id));
    state.wishlist = [...new Set(state.wishlist.filter((id) => validIds.has(id)))];
    state.cart = state.cart.filter((entry) => entry && validIds.has(entry.id) && entry.quantity > 0);
    saveToStorage(STORAGE_KEYS.wishlist, state.wishlist);
    saveToStorage(STORAGE_KEYS.cart, state.cart);

    if (elements.heroProductCount) {
      elements.heroProductCount.textContent = String(state.products.length).padStart(2, '0');
    }
    renderFeaturedProducts();
    renderCatalog();
    updateCounters();
  } catch (error) {
    elements.productGrid.innerHTML = '';
    elements.emptyState.hidden = false;
    elements.emptyCopy.textContent = 'Unable to load the product dataset. Please serve this folder over HTTP or refresh the page.';
    elements.resultCount.textContent = '0 / 0 items';
    console.error('Failed to load products.json:', error);
  }
}

/* Filtering & Sorting Pipeline using filter(), sort(), map(), find() */
function getFilteredAndSortedProducts() {
  const query = state.searchQuery.trim().toLowerCase();

  const filtered = state.products.filter((product) => {
    const matchesSaved = !state.showSavedOnly || state.wishlist.includes(product.id);
    const matchesCategory =
      state.selectedCategory === 'All' || product.category === state.selectedCategory;
    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query);

    return matchesSaved && matchesCategory && matchesSearch;
  });

  // Shallow copy before sorting to avoid mutating source arrays
  return [...filtered].sort((a, b) => {
    switch (state.sortBy) {
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'rating-desc':
        return b.rating - a.rating || b.reviews - a.reviews;
      case 'newest':
        return Number(b.newArrival) - Number(a.newArrival) || b.rating - a.rating;
      case 'featured':
      default:
        return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
    }
  });
}

/* Rendering */
function renderFeaturedProducts() {
  const featured = state.products.filter((product) => product.featured).slice(0, 3);
  elements.featuredGrid.innerHTML = featured
    .map(
      (product) => `
      <button type="button" class="featured-card" data-open-modal="${escapeHTML(product.id)}">
        <span class="featured-thumb">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" decoding="async">
        </span>
        <span class="featured-info">
          <span class="featured-category">${escapeHTML(product.category)}</span>
          <span class="featured-name">${escapeHTML(product.name)}</span>
          <span class="featured-price">${formatINR(product.price)}</span>
        </span>
      </button>
    `
    )
    .join('');
}

function renderCatalog() {
  const items = getFilteredAndSortedProducts();
  const total = state.products.length;

  elements.resultCount.textContent = state.showSavedOnly
    ? `${items.length} ${items.length === 1 ? 'liked item' : 'liked items'}`
    : `${items.length} / ${total} items`;
  elements.savedFilterNotice.hidden = !state.showSavedOnly;
  if (elements.catalogHeading) {
    elements.catalogHeading.textContent = state.showSavedOnly ? 'Liked items' : 'All products';
  }
  elements.headerWishlistBtn.classList.toggle('is-active', state.showSavedOnly);
  elements.headerWishlistBtn.setAttribute('aria-pressed', String(state.showSavedOnly));

  if (items.length === 0) {
    elements.productGrid.innerHTML = '';
    elements.emptyState.hidden = false;
    if (state.showSavedOnly) {
      elements.emptyCopy.textContent = 'You have not saved any products yet. Tap the heart icon on any item to keep it here.';
    } else if (state.searchQuery.trim()) {
      elements.emptyCopy.textContent = `No products matched "${state.searchQuery.trim()}". Try another name or category.`;
    } else {
      elements.emptyCopy.textContent = 'No products match the current filters.';
    }
    return;
  }

  elements.emptyState.hidden = true;
  elements.productGrid.innerHTML = items.map(createProductCardMarkup).join('');
}

function createProductCardMarkup(product) {
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const isSaved = state.wishlist.includes(product.id);
  const tagLabel = product.newArrival ? 'New arrival' : product.featured ? 'Featured' : '';

  return `
    <article class="product-card" data-product-id="${escapeHTML(product.id)}">
      <div class="product-media" data-open-modal="${escapeHTML(product.id)}">
        <img
          src="${escapeHTML(product.image)}"
          alt="${escapeHTML(product.name)}"
          decoding="async"
          class="product-image"
        >
        ${tagLabel ? `<span class="product-tag">${tagLabel}</span>` : ''}
        <button
          type="button"
          class="wishlist-btn ${isSaved ? 'is-saved' : ''}"
          data-toggle-wishlist="${escapeHTML(product.id)}"
          aria-label="${isSaved ? 'Remove' : 'Save'} ${escapeHTML(product.name)} ${isSaved ? 'from' : 'to'} wishlist"
          aria-pressed="${isSaved}"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          </svg>
        </button>
        <button
          type="button"
          class="quick-view-btn"
          data-open-modal="${escapeHTML(product.id)}"
          aria-label="Quick view ${escapeHTML(product.name)}"
        >
          Quick view
        </button>
      </div>

      <div class="product-body">
        <div class="product-meta-row">
          <span class="product-category">${escapeHTML(product.category)}</span>
          <span class="product-rating" aria-label="Rated ${product.rating} out of 5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
            </svg>
            ${product.rating.toFixed(1)}
          </span>
        </div>

        <h3 class="product-name">
          <button type="button" class="product-name-btn" data-open-modal="${escapeHTML(product.id)}">
            ${escapeHTML(product.name)}
          </button>
        </h3>

        <div class="product-footer">
          <div class="price-group">
            <span class="product-price">${formatINR(product.price)}</span>
            ${discount > 0 ? `<span class="product-original-price">${formatINR(product.originalPrice)}</span>` : ''}
            ${discount > 0 ? `<span class="product-discount">-${discount}%</span>` : ''}
          </div>
          <button
            type="button"
            class="card-add-btn"
            data-add-cart="${escapeHTML(product.id)}"
            aria-label="Add ${escapeHTML(product.name)} to bag"
          >
            Add
          </button>
        </div>
      </div>
    </article>
  `;
}

/* Counters & Persistence */
function updateCounters() {
  const totalItems = state.cart.reduce((sum, entry) => sum + entry.quantity, 0);
  elements.cartCount.textContent = String(totalItems);
  elements.headerCartBtn.classList.toggle('has-items', totalItems > 0);

  const savedCount = state.wishlist.length;
  elements.wishlistCount.textContent = String(savedCount);
  elements.wishlistCount.hidden = savedCount === 0;
}

function addToCart(productId, quantity = 1) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const existing = state.cart.find((entry) => entry.id === productId);
  if (existing) {
    existing.quantity += quantity;
  } else {
    state.cart.push({ id: productId, quantity });
  }

  saveToStorage(STORAGE_KEYS.cart, state.cart);
  updateCounters();
  renderCartDrawer();
  showToast(`Added ${product.name} to bag`);
}

function updateCartQuantity(productId, delta) {
  const entry = state.cart.find((item) => item.id === productId);
  if (!entry) return;

  entry.quantity += delta;
  if (entry.quantity <= 0) {
    state.cart = state.cart.filter((item) => item.id !== productId);
  }

  saveToStorage(STORAGE_KEYS.cart, state.cart);
  updateCounters();
  renderCartDrawer();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.id !== productId);
  saveToStorage(STORAGE_KEYS.cart, state.cart);
  updateCounters();
  renderCartDrawer();
}

function toggleWishlist(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  const exists = state.wishlist.includes(productId);
  if (exists) {
    state.wishlist = state.wishlist.filter((id) => id !== productId);
    showToast(`Removed ${product.name} from liked items`);
  } else {
    state.wishlist = [...state.wishlist, productId];
    showToast(`Added ${product.name} to liked items`);
  }

  saveToStorage(STORAGE_KEYS.wishlist, state.wishlist);
  updateCounters();
  renderCatalog();

  if (state.activeProductId === productId) {
    syncModalWishlistButton(productId);
  }
}

/* Modal */
function openProductModal(productId) {
  const product = state.products.find((item) => item.id === productId);
  if (!product) return;

  state.lastFocusedElement = document.activeElement;
  state.activeProductId = productId;
  state.modalQuantity = 1;

  const discount = getDiscountPercent(product.price, product.originalPrice);

  elements.modalImage.src = product.image;
  elements.modalImage.alt = product.name;
  elements.modalCategory.textContent = product.category;
  elements.modalAvailability.textContent = product.availability;
  elements.modalAvailability.classList.toggle('is-limited', product.availability !== 'In stock');
  elements.modalTitle.textContent = product.name;
  elements.modalRatingValue.textContent = product.rating.toFixed(1);
  elements.modalReviews.textContent = `(${product.reviews} reviews)`;
  elements.modalPrice.textContent = formatINR(product.price);

  if (discount > 0) {
    elements.modalOriginalPrice.textContent = formatINR(product.originalPrice);
    elements.modalOriginalPrice.hidden = false;
    elements.modalDiscount.textContent = `Save ${discount}%`;
    elements.modalDiscount.hidden = false;
  } else {
    elements.modalOriginalPrice.hidden = true;
    elements.modalDiscount.hidden = true;
  }

  elements.modalDescription.textContent = product.description;
  elements.qtyValue.textContent = '1';
  syncModalWishlistButton(productId);

  elements.modal.hidden = false;
  document.body.classList.add('scroll-locked');
  requestAnimationFrame(() => {
    elements.modal.classList.add('is-open');
    elements.modalClose.focus();
  });
}

function syncModalWishlistButton(productId) {
  const isSaved = state.wishlist.includes(productId);
  elements.modalWishlistBtn.classList.toggle('is-saved', isSaved);
  elements.modalWishlistBtn.setAttribute('aria-pressed', String(isSaved));
  elements.modalWishlistBtn.setAttribute('aria-label', isSaved ? 'Remove from wishlist' : 'Save to wishlist');
}

function closeProductModal() {
  if (elements.modal.hidden) return;
  elements.modal.classList.remove('is-open');
  document.body.classList.remove('scroll-locked');
  state.activeProductId = null;

  setTimeout(() => {
    elements.modal.hidden = true;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
    }
  }, 220);
}

/* Cart Drawer */
function renderCartDrawer() {
  const totalQty = state.cart.reduce((sum, entry) => sum + entry.quantity, 0);
  elements.drawerCount.textContent = `${totalQty} ${totalQty === 1 ? 'item' : 'items'}`;

  if (state.cart.length === 0) {
    elements.cartItems.innerHTML = `
      <div class="cart-empty">
        <p>Your bag is currently empty.</p>
        <button type="button" class="btn btn-secondary" id="drawer-browse-btn">Browse collection</button>
      </div>
    `;
    elements.cartFooter.hidden = true;
    const browseBtn = document.getElementById('drawer-browse-btn');
    if (browseBtn) {
      browseBtn.addEventListener('click', () => {
        closeCartDrawer();
        document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
      });
    }
    return;
  }

  let subtotal = 0;
  elements.cartItems.innerHTML = state.cart
    .map((entry) => {
      const product = state.products.find((item) => item.id === entry.id);
      if (!product) return '';
      const lineTotal = product.price * entry.quantity;
      subtotal += lineTotal;

      return `
        <div class="cart-item">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" class="cart-item-img">
          <div class="cart-item-info">
            <div class="cart-item-top">
              <h3 class="cart-item-name">${escapeHTML(product.name)}</h3>
              <button type="button" class="cart-remove-btn" data-remove-cart="${escapeHTML(product.id)}" aria-label="Remove ${escapeHTML(product.name)}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18"></path>
                  <path d="m6 6 12 12"></path>
                </svg>
              </button>
            </div>
            <p class="cart-item-cat">${escapeHTML(product.category)}</p>
            <div class="cart-item-bottom">
              <div class="cart-qty">
                <button type="button" data-cart-dec="${escapeHTML(product.id)}" aria-label="Decrease quantity">-</button>
                <span>${entry.quantity}</span>
                <button type="button" data-cart-inc="${escapeHTML(product.id)}" aria-label="Increase quantity">+</button>
              </div>
              <span class="cart-item-price">${formatINR(lineTotal)}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  elements.cartSubtotal.textContent = formatINR(subtotal);
  elements.cartFooter.hidden = false;
}

function openCartDrawer() {
  state.lastFocusedElement = document.activeElement;
  renderCartDrawer();
  elements.drawer.hidden = false;
  document.body.classList.add('scroll-locked');
  requestAnimationFrame(() => {
    elements.drawer.classList.add('is-open');
    elements.drawerClose.focus();
  });
}

function closeCartDrawer() {
  if (elements.drawer.hidden) return;
  elements.drawer.classList.remove('is-open');
  document.body.classList.remove('scroll-locked');

  setTimeout(() => {
    elements.drawer.hidden = true;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus();
    }
  }, 220);
}

/* Toast Notification */
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${escapeHTML(message)}</span>`;
  elements.toastRegion.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));

  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 260);
  }, 2800);
}

/* Category helper */
function setCategory(category) {
  state.selectedCategory = category;
  state.showSavedOnly = false;
  const buttons = elements.categoryFilters.querySelectorAll('.filter-btn');
  buttons.forEach((btn) => {
    const isActive = btn.dataset.category === category;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
  renderCatalog();
}

function resetAllFilters() {
  state.searchQuery = '';
  state.sortBy = 'featured';
  state.showSavedOnly = false;
  elements.searchInput.value = '';
  elements.clearSearchBtn.hidden = true;
  elements.sortSelect.value = 'featured';
  setCategory('All');
}

function jumpToNewArrivals(event) {
  event.preventDefault();
  closeMobileMenu();
  state.sortBy = 'newest';
  elements.sortSelect.value = 'newest';
  setCategory('All');
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

function closeMobileMenu() {
  elements.mobileNav.hidden = true;
  elements.mobileMenuBtn.setAttribute('aria-expanded', 'false');
}

/* Event Listeners */
function bindEvents() {
  window.addEventListener(
    'scroll',
    () => {
      elements.header.classList.toggle('is-scrolled', window.scrollY > 12);
    },
    { passive: true }
  );

  elements.mobileMenuBtn.addEventListener('click', () => {
    const expanded = elements.mobileMenuBtn.getAttribute('aria-expanded') === 'true';
    elements.mobileMenuBtn.setAttribute('aria-expanded', String(!expanded));
    elements.mobileNav.hidden = expanded;
  });

  elements.mobileNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => closeMobileMenu());
  });

  elements.headerSearchBtn.addEventListener('click', () => {
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => elements.searchInput.focus(), 300);
  });

  elements.headerWishlistBtn.addEventListener('click', () => {
    state.showSavedOnly = !state.showSavedOnly;
    if (state.showSavedOnly) {
      // Clear category and search filters so every liked product is visible
      state.searchQuery = '';
      state.selectedCategory = 'All';
      elements.searchInput.value = '';
      elements.clearSearchBtn.hidden = true;
      elements.categoryFilters.querySelectorAll('.filter-btn').forEach((btn) => {
        const isAll = btn.dataset.category === 'All';
        btn.classList.toggle('is-active', isAll);
        btn.setAttribute('aria-selected', String(isAll));
      });
    }
    renderCatalog();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  elements.exitSavedFilter.addEventListener('click', () => {
    state.showSavedOnly = false;
    renderCatalog();
  });

  elements.headerCartBtn.addEventListener('click', openCartDrawer);
  elements.drawerClose.addEventListener('click', closeCartDrawer);
  elements.drawer.addEventListener('click', (event) => {
    if (event.target === elements.drawer) closeCartDrawer();
  });

  elements.cartItems.addEventListener('click', (event) => {
    const removeBtn = event.target.closest('[data-remove-cart]');
    const decBtn = event.target.closest('[data-cart-dec]');
    const incBtn = event.target.closest('[data-cart-inc]');

    if (removeBtn) removeFromCart(removeBtn.dataset.removeCart);
    if (decBtn) updateCartQuantity(decBtn.dataset.cartDec, -1);
    if (incBtn) updateCartQuantity(incBtn.dataset.cartInc, 1);
  });

  elements.checkoutDemoBtn.addEventListener('click', () => {
    closeCartDrawer();
    showToast('Demo storefront — no payment is processed');
  });

  elements.navNewArrivals.addEventListener('click', jumpToNewArrivals);
  elements.mobileNewArrivals.addEventListener('click', jumpToNewArrivals);
  elements.footerNewArrivals.addEventListener('click', jumpToNewArrivals);

  document.querySelectorAll('[data-hero-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setCategory(btn.dataset.heroCat);
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-footer-cat]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      setCategory(link.dataset.footerCat);
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Live search
  elements.searchInput.addEventListener('input', (event) => {
    state.searchQuery = event.target.value;
    elements.clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderCatalog();
  });

  elements.clearSearchBtn.addEventListener('click', () => {
    state.searchQuery = '';
    elements.searchInput.value = '';
    elements.clearSearchBtn.hidden = true;
    elements.searchInput.focus();
    renderCatalog();
  });

  // Sort
  elements.sortSelect.addEventListener('change', (event) => {
    state.sortBy = event.target.value;
    renderCatalog();
  });

  // Category filter buttons
  elements.categoryFilters.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    setCategory(btn.dataset.category);
  });

  elements.resetFiltersBtn.addEventListener('click', resetAllFilters);

  // Featured cards click delegation
  elements.featuredGrid.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-modal]');
    if (trigger) openProductModal(trigger.dataset.openModal);
  });

  // Product grid click delegation
  elements.productGrid.addEventListener('click', (event) => {
    const wishBtn = event.target.closest('[data-toggle-wishlist]');
    if (wishBtn) {
      event.stopPropagation();
      toggleWishlist(wishBtn.dataset.toggleWishlist);
      return;
    }

    const addBtn = event.target.closest('[data-add-cart]');
    if (addBtn) {
      event.stopPropagation();
      addToCart(addBtn.dataset.addCart, 1);
      return;
    }

    const modalTrigger = event.target.closest('[data-open-modal]');
    if (modalTrigger) {
      openProductModal(modalTrigger.dataset.openModal);
    }
  });

  // Modal controls
  elements.modalClose.addEventListener('click', closeProductModal);
  elements.modal.addEventListener('click', (event) => {
    if (event.target === elements.modal) closeProductModal();
  });

  elements.qtyDecrease.addEventListener('click', () => {
    if (state.modalQuantity > 1) {
      state.modalQuantity -= 1;
      elements.qtyValue.textContent = String(state.modalQuantity);
    }
  });

  elements.qtyIncrease.addEventListener('click', () => {
    if (state.modalQuantity < 10) {
      state.modalQuantity += 1;
      elements.qtyValue.textContent = String(state.modalQuantity);
    }
  });

  elements.modalAddToCart.addEventListener('click', () => {
    if (!state.activeProductId) return;
    addToCart(state.activeProductId, state.modalQuantity);
    closeProductModal();
  });

  elements.modalWishlistBtn.addEventListener('click', () => {
    if (!state.activeProductId) return;
    toggleWishlist(state.activeProductId);
  });

  // Escape key closes modal or drawer
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!elements.modal.hidden) closeProductModal();
      if (!elements.drawer.hidden) closeCartDrawer();
    }
  });

  // Newsletter validation
  elements.newsletterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const email = elements.newsletterEmail.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    elements.newsletterFeedback.classList.remove('is-error', 'is-success');

    if (!email || !emailRegex.test(email)) {
      elements.newsletterFeedback.textContent = 'Please enter a valid email address.';
      elements.newsletterFeedback.classList.add('is-error');
      elements.newsletterEmail.focus();
      return;
    }

    elements.newsletterFeedback.textContent = `Subscribed ${email} to the monthly dispatch.`;
    elements.newsletterFeedback.classList.add('is-success');
    elements.newsletterForm.reset();
  });

  // Back to top
  elements.backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

bindEvents();
loadProducts();
