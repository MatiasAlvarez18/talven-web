/**
 * Controlador de la tienda comercial adaptable por rubro (Demo Web 01 — TALVEN).
 * Gestiona cuatro formatos comerciales distintos, búsqueda, modal de producto,
 * carrito off-canvas persistido por rubro y envío de pedido por WhatsApp.
 */

import { RUBRO_CATALOGS } from './data/catalogos.js';
import { loadDemoState, saveDemoState } from './storage.js';
import { escapeHtml, showToast, animateNumber } from './ui.js';
import { formatARS } from '../utils/format.js';
import { initScrollChrome } from '../utils/scrollEffects.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_catalogo_rubro_v3_';
const ACTIVE_RUBRO_KEY = 'web_catalogo_active_rubro_v3';
const DEFAULT_RUBRO_ID = 'hogar';

const state = {
  rubroId: DEFAULT_RUBRO_ID,
  search: '',
  category: 'Todas',
  sort: 'featured',
  cart: {},
  customerName: '',
  customerNote: '',
  lastConfirmedOrder: null,
  modalProductId: null,
  modalQty: 1,
  drawerOpen: false
};

let lastFocusedElement = null;
let prevSubtotal = 0;
let prevTotal = 0;

function getActiveRubro() {
  return RUBRO_CATALOGS[state.rubroId] || RUBRO_CATALOGS[DEFAULT_RUBRO_ID];
}

function notify(message) {
  showToast(document.getElementById('demo-toast'), message, 2600);
}

/**
 * Carga el estado persistido del carrito y notas del cliente para el rubro indicado.
 *
 * Precondiciones:
 * - `rubroId` existe en `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza `state.cart`, `state.customerName`, `state.customerNote` y `state.lastConfirmedOrder`.
 */
function loadRubroState(rubroId) {
  const rubro = RUBRO_CATALOGS[rubroId] || RUBRO_CATALOGS[DEFAULT_RUBRO_ID];
  const saved = loadDemoState(STORAGE_PREFIX + rubro.id, () => ({
    cart: {},
    customerName: '',
    customerNote: '',
    lastConfirmedOrder: null
  }));

  const validCart = {};
  if (saved.cart && typeof saved.cart === 'object') {
    Object.entries(saved.cart).forEach(([productId, qty]) => {
      const product = rubro.products.find((p) => p.id === productId);
      const parsed = Math.floor(Number(qty));
      if (product && parsed > 0) validCart[productId] = Math.min(parsed, product.stock);
    });
  }

  state.cart = validCart;
  state.customerName = typeof saved.customerName === 'string' ? saved.customerName : '';
  state.customerNote = typeof saved.customerNote === 'string' ? saved.customerNote : '';
  state.lastConfirmedOrder =
    saved.lastConfirmedOrder && typeof saved.lastConfirmedOrder === 'object' ? saved.lastConfirmedOrder : null;
}

function persistRubroState() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, {
    cart: state.cart,
    customerName: state.customerName,
    customerNote: state.customerNote,
    lastConfirmedOrder: state.lastConfirmedOrder
  });
}

/**
 * Calcula los totales del carrito activo, unidades y umbral de envío bonificado.
 *
 * Precondiciones:
 * - `state.cart` contiene cantidades positivas de productos válidos del rubro activo.
 *
 * Postcondiciones:
 * - Devuelve `{ items, totalUnits, subtotal, shipping, total, remainingForFree, freeProgressPct }`.
 */
function computeCartMetrics() {
  const rubro = getActiveRubro();
  const items = [];
  let totalUnits = 0;
  let subtotal = 0;

  Object.entries(state.cart).forEach(([productId, qty]) => {
    const product = rubro.products.find((p) => p.id === productId);
    if (!product || qty <= 0) return;
    const lineTotal = product.price * qty;
    totalUnits += qty;
    subtotal += lineTotal;
    items.push({ product, qty, lineTotal });
  });

  const shipping = subtotal === 0 ? 0 : subtotal >= rubro.freeShippingThreshold ? 0 : rubro.standardShippingCost;
  const total = subtotal + shipping;
  const remainingForFree = Math.max(0, rubro.freeShippingThreshold - subtotal);
  const freeProgressPct = Math.min(100, Math.round((subtotal / rubro.freeShippingThreshold) * 100));

  return { items, totalUnits, subtotal, shipping, total, remainingForFree, freeProgressPct };
}

/**
 * Construye el mensaje estructurado de pedido para enviar por WhatsApp.
 *
 * Precondiciones:
 * - `metrics` proviene de `computeCartMetrics()`.
 *
 * Postcondiciones:
 * - Devuelve el texto listo para codificar con `buildWhatsAppUrl`.
 */
function buildOrderWhatsAppMessage(metrics) {
  const rubro = getActiveRubro();
  const lines = [`Hola ${rubro.brandName}, armé este pedido desde el catálogo online:`];

  if (state.lastConfirmedOrder && state.lastConfirmedOrder.code) {
    lines.push(`Código de referencia: ${state.lastConfirmedOrder.code}`);
  }
  lines.push('');

  metrics.items.forEach(({ product, qty, lineTotal }) => {
    lines.push(`- ${qty}x ${product.name} (${product.sku}): ${formatARS(lineTotal)}`);
  });

  lines.push('');
  lines.push(`Subtotal: ${formatARS(metrics.subtotal)}`);
  lines.push(`Envío estimado: ${metrics.shipping === 0 ? 'Bonificado' : formatARS(metrics.shipping)}`);
  lines.push(`Total estimado: ${formatARS(metrics.total)}`);

  if (state.customerName.trim()) lines.push(`Nombre: ${state.customerName.trim()}`);
  if (state.customerNote.trim()) lines.push(`Notas / entrega: ${state.customerNote.trim()}`);

  lines.push('');
  lines.push('(Pedido generado desde la demo interactiva de TALVEN)');
  return lines.join('\n');
}

function triggerCartPulse(delta = 1) {
  const btn = document.getElementById('nav-cart-btn');
  const fly = document.getElementById('nav-cart-fly');
  if (btn) {
    btn.classList.remove('is-cart-pulse');
    void btn.offsetWidth;
    btn.classList.add('is-cart-pulse');
  }
  if (fly && delta > 0) {
    fly.textContent = `+${delta}`;
    fly.classList.remove('is-flying');
    void fly.offsetWidth;
    fly.classList.add('is-flying');
  }
}

/**
 * Abre o cierra el panel deslizable del carrito gestionando foco y bloqueo de scroll.
 *
 * Precondiciones:
 * - Existen `#cart-drawer` y `#cart-drawer-backdrop` en el DOM.
 *
 * Postcondiciones:
 * - Sincroniza clases `.is-open`, atributos ARIA y foco accesible.
 */
function setDrawerOpen(isOpen) {
  const drawer = document.getElementById('cart-drawer');
  const backdrop = document.getElementById('cart-drawer-backdrop');
  const triggerBtn = document.getElementById('nav-cart-btn');
  if (!drawer || !backdrop) return;

  state.drawerOpen = Boolean(isOpen);
  drawer.classList.toggle('is-open', state.drawerOpen);
  backdrop.classList.toggle('is-open', state.drawerOpen);
  drawer.setAttribute('aria-hidden', String(!state.drawerOpen));
  backdrop.setAttribute('aria-hidden', String(!state.drawerOpen));
  if (triggerBtn) triggerBtn.setAttribute('aria-expanded', String(state.drawerOpen));

  document.body.style.overflow = state.drawerOpen || state.modalProductId ? 'hidden' : '';

  if (state.drawerOpen) {
    lastFocusedElement = document.activeElement;
    const closeBtn = document.getElementById('drawer-close-btn');
    if (closeBtn) window.setTimeout(() => closeBtn.focus(), 60);
  } else if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && !state.modalProductId) {
    lastFocusedElement.focus();
  }
}

function getFilteredProducts() {
  const rubro = getActiveRubro();
  const q = state.search.trim().toLowerCase();

  const filtered = rubro.products.filter((product) => {
    if (state.category !== 'Todas' && product.category !== state.category) return false;
    if (!q) return true;
    return [product.name, product.sku, product.category, product.shortDesc, product.tag, product.specBadge || '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const sorted = [...filtered];
  if (state.sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
  else if (state.sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
  else if (state.sort === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  else sorted.sort((a, b) => a.featuredRank - b.featuredRank);

  return sorted;
}

/**
 * Aplica identidad visual, textos del hero, menú lateral y controles según el rubro activo.
 *
 * Precondiciones:
 * - `state.rubroId` apunta a una entrada válida de `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Actualiza `data-theme`, fotografía del hero, barra lateral de gastronomía y enlaces de marca.
 */
function renderRubroIdentity() {
  const rubro = getActiveRubro();
  const stage = document.getElementById('site-stage');
  if (stage) stage.setAttribute('data-theme', rubro.theme);

  document.title = `${rubro.brandName} — ${rubro.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('store-brand-mark', rubro.brandMark);
  setText('store-brand-name', rubro.brandName);
  setText('store-brand-tagline', rubro.tagline);
  setText('hero-kicker', rubro.kicker);
  setText('hero-title', rubro.heroTitle);
  setText('hero-lead', rubro.heroLead);
  setText('hero-caption', rubro.heroCaption);
  setText('drawer-brand-kicker', `${rubro.brandName} · Pedido online`);

  const ctaPrimary = document.querySelector('#hero-cta-primary span');
  if (ctaPrimary) ctaPrimary.textContent = rubro.heroCtaPrimary;

  const heroPhoto = document.getElementById('hero-photo');
  if (heroPhoto) {
    heroPhoto.src = rubro.heroImage;
    heroPhoto.alt = rubro.heroImageAlt;
  }

  const highlightsEl = document.getElementById('hero-highlights');
  if (highlightsEl) {
    highlightsEl.innerHTML = rubro.highlights
      .map((item) => `<span class="store-hero__highlight-item">${escapeHtml(item)}</span>`)
      .join('');
  }

  const sidebar = document.getElementById('market-sidebar');
  const shippingNote = document.getElementById('market-shipping-note');
  if (sidebar) sidebar.hidden = rubro.layoutMode !== 'menu';
  if (shippingNote) {
    shippingNote.textContent = `Envío bonificado en CABA superando ${formatARS(rubro.freeShippingThreshold)}. Pedidos hasta las 15 h se entregan hoy.`;
  }

  const searchInput = document.getElementById('catalog-search');
  if (searchInput) searchInput.placeholder = rubro.searchPlaceholder;

  const nameInput = document.getElementById('customer-name');
  if (nameInput) nameInput.value = state.customerName;

  const noteInput = document.getElementById('customer-note');
  if (noteInput) {
    noteInput.placeholder = rubro.notePlaceholder;
    noteInput.value = state.customerNote;
  }

  const footerBrand = document.getElementById('store-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(rubro.brandName)}</strong> — Comercio ficticio de ejemplo (${escapeHtml(
      rubro.rubroLabel
    )}). Cambiá el rubro desde la barra superior para ver otro formato y arquitectura comercial.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo de tienda comercial con "${rubro.brandName}" (${rubro.rubroLabel}) y quiero una web así para mi negocio.`
      )
    );
  }

  renderWeeklySpotlight();
}

function renderWeeklySpotlight() {
  const section = document.getElementById('weekly-spotlight');
  if (!section) return;

  const rubro = getActiveRubro();
  if (!rubro.weeklySpotlight) {
    section.hidden = true;
    section.innerHTML = '';
    return;
  }

  const spot = rubro.weeklySpotlight;
  const product = rubro.products.find((p) => p.id === spot.productId);
  if (!product) {
    section.hidden = true;
    return;
  }

  section.hidden = false;
  section.innerHTML = `
    <article class="weekly-card">
      <div class="weekly-card__media">
        <img
          class="weekly-card__img"
          src="${escapeHtml(product.image)}"
          alt="${escapeHtml(product.name)}"
          style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="weekly-card__body">
        <span class="weekly-card__kicker">${escapeHtml(spot.kicker)}</span>
        <h3 class="weekly-card__title">${escapeHtml(spot.title)}</h3>
        <p class="weekly-card__desc">${escapeHtml(spot.desc)}</p>
        <div class="weekly-card__footer">
          <span class="weekly-card__price">${formatARS(product.price)}</span>
          <button class="store-btn store-btn--primary store-btn--sm" type="button" data-spotlight-add="${escapeHtml(product.id)}">
            + ${escapeHtml(spot.ctaLabel)}
          </button>
          <button class="store-btn store-btn--outline store-btn--sm" type="button" data-action="detail" data-product-id="${escapeHtml(product.id)}">
            Ver contenido
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderCategoryControls() {
  const rubro = getActiveRubro();
  const allCats = ['Todas', ...rubro.categories];

  const navLinks = document.getElementById('store-nav-categories');
  if (navLinks) {
    navLinks.innerHTML = allCats
      .map(
        (cat) => `
        <button type="button" class="store-nav__cat-btn ${state.category === cat ? 'is-active' : ''}" data-nav-category="${escapeHtml(cat)}">
          ${escapeHtml(cat === 'Todas' ? 'Todo' : cat)}
        </button>
      `
      )
      .join('');
  }

  const filterWrap = document.getElementById('category-filters');
  if (filterWrap) {
    filterWrap.innerHTML = allCats
      .map((cat) => {
        const count = cat === 'Todas' ? rubro.products.length : rubro.products.filter((p) => p.category === cat).length;
        const isActive = state.category === cat;
        return `
          <button type="button" class="cat-pill ${isActive ? 'is-active' : ''}" data-category="${escapeHtml(cat)}" aria-pressed="${isActive}">
            <span>${escapeHtml(cat)}</span>
            <span class="cat-pill__count">${count}</span>
          </button>
        `;
      })
      .join('');
  }

  const marketList = document.getElementById('market-category-list');
  if (marketList) {
    marketList.innerHTML = allCats
      .map((cat) => {
        const count = cat === 'Todas' ? rubro.products.length : rubro.products.filter((p) => p.category === cat).length;
        const isActive = state.category === cat;
        return `
          <button type="button" class="market-cat-btn ${isActive ? 'is-active' : ''}" data-category="${escapeHtml(cat)}" aria-pressed="${isActive}">
            <span>${escapeHtml(cat === 'Todas' ? 'Toda la carta' : cat)}</span>
            <span class="market-cat-btn__count">${count}</span>
          </button>
        `;
      })
      .join('');
  }
}

/**
 * Renderiza el catálogo usando filas horizontales tipo menú para Gastronomía
 * o tarjetas adaptadas por rubro para Hogar, Indumentaria y Tecnología.
 *
 * Precondiciones:
 * - Existen `#product-grid` y `#results-meta` en el DOM.
 *
 * Postcondiciones:
 * - Actualiza el listado con fotografía local real y acciones de suma/detalle.
 */
function renderProducts() {
  const grid = document.getElementById('product-grid');
  const meta = document.getElementById('results-meta');
  if (!grid) return;

  const rubro = getActiveRubro();
  const products = getFilteredProducts();

  if (meta) {
    const suffix = products.length === 1 ? 'producto' : 'productos';
    meta.textContent = `Mostrando ${products.length} de ${rubro.products.length} ${suffix}`;
  }

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">No encontramos coincidencias</h3>
        <p class="empty-state__text">
          Probá con otro término de búsqueda o volvé a mostrar todas las categorías de ${escapeHtml(rubro.brandName)}.
        </p>
        <button id="btn-reset-filters" class="store-btn store-btn--primary store-btn--sm" type="button">
          Ver todo el catálogo
        </button>
      </div>
    `;
    return;
  }

  if (rubro.layoutMode === 'menu') {
    grid.innerHTML = products
      .map((product) => {
        const inCart = state.cart[product.id] || 0;
        const reachedStock = inCart >= product.stock;
        return `
          <article class="menu-row" data-product-id="${escapeHtml(product.id)}">
            <div class="menu-row__thumb-wrap" data-action="detail" data-product-id="${escapeHtml(product.id)}">
              <img
                class="menu-row__img"
                src="${escapeHtml(product.image)}"
                alt="${escapeHtml(product.name)}"
                style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div class="menu-row__info">
              <div class="menu-row__top">
                <span class="menu-row__cat">${escapeHtml(product.category)}</span>
                ${product.specBadge ? `<span class="menu-row__spec">${escapeHtml(product.specBadge)}</span>` : ''}
                ${inCart > 0 ? `<span class="product-card__in-cart">${inCart} en pedido</span>` : ''}
              </div>
              <h3 class="menu-row__title" data-action="detail" data-product-id="${escapeHtml(product.id)}">
                ${escapeHtml(product.name)}
              </h3>
              <p class="menu-row__desc">${escapeHtml(product.shortDesc)}</p>
            </div>

            <div class="menu-row__aside">
              <span class="menu-row__price">${formatARS(product.price)}</span>
              <div class="menu-row__actions">
                <button type="button" class="menu-row__detail-link" data-action="detail" data-product-id="${escapeHtml(product.id)}">
                  Detalle
                </button>
                <button
                  type="button"
                  class="store-btn store-btn--primary store-btn--sm"
                  data-action="add"
                  data-product-id="${escapeHtml(product.id)}"
                  ${reachedStock ? 'disabled' : ''}
                >
                  ${reachedStock ? 'Tope stock' : '+ Sumar'}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
    return;
  }

  grid.innerHTML = products
    .map((product) => {
      const inCart = state.cart[product.id] || 0;
      const reachedStock = inCart >= product.stock;
      const showSpecLine = rubro.layoutMode === 'hardware' && product.specBadge;

      return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
          <div class="product-card__media" data-action="detail" data-product-id="${escapeHtml(product.id)}">
            <img
              class="product-card__img"
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.name)}"
              style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
              loading="lazy"
              decoding="async"
            />
            <div class="product-card__badges">
              <span class="product-card__tag">${escapeHtml(product.tag)}</span>
              ${inCart > 0 ? `<span class="product-card__in-cart">${inCart} en pedido</span>` : ''}
            </div>
            <div class="product-card__quickbar">
              <button
                type="button"
                class="quickbar-btn quickbar-btn--add"
                data-action="add"
                data-product-id="${escapeHtml(product.id)}"
                ${reachedStock ? 'disabled' : ''}
              >
                ${reachedStock ? 'Stock máximo' : '+ Sumar al pedido'}
              </button>
              <button
                type="button"
                class="quickbar-btn quickbar-btn--detail"
                data-action="detail"
                data-product-id="${escapeHtml(product.id)}"
              >
                Detalle
              </button>
            </div>
          </div>

          <div class="product-card__body">
            <div class="product-card__meta-row">
              <span>${escapeHtml(product.category)}</span>
              <span>${escapeHtml(product.sku)}</span>
            </div>
            <h3 class="product-card__title" data-action="detail" data-product-id="${escapeHtml(product.id)}">
              ${escapeHtml(product.name)}
            </h3>
            ${showSpecLine ? `<div class="product-card__spec">${escapeHtml(product.specBadge)}</div>` : ''}
            <p class="product-card__desc">${escapeHtml(product.shortDesc)}</p>
            <div class="product-card__foot">
              <span class="product-card__price">${formatARS(product.price)}</span>
              <button
                type="button"
                class="product-card__mobile-add"
                data-action="add"
                data-product-id="${escapeHtml(product.id)}"
                ${reachedStock ? 'disabled' : ''}
              >
                + Sumar
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

/**
 * Actualiza el contenido del carrito off-canvas, progreso de envío, totales animados y enlace WhatsApp.
 *
 * Precondiciones:
 * - Existen los elementos del drawer en `demos/web-catalogo.html`.
 *
 * Postcondiciones:
 * - Refleja ítems, subtotal/total animados con `animateNumber` y URL actualizada de WhatsApp.
 */
function renderCartDrawer(animateTotals = true) {
  const rubro = getActiveRubro();
  const metrics = computeCartMetrics();

  const navCount = document.getElementById('nav-cart-count');
  const drawerBadge = document.getElementById('drawer-count-badge');
  if (navCount) navCount.textContent = String(metrics.totalUnits);
  if (drawerBadge) drawerBadge.textContent = `${metrics.totalUnits} u.`;

  const meterLabel = document.getElementById('shipping-meter-label');
  const meterPct = document.getElementById('shipping-meter-pct');
  const meterFill = document.getElementById('shipping-meter-fill');
  if (meterLabel && meterPct && meterFill) {
    if (metrics.subtotal >= rubro.freeShippingThreshold) {
      meterLabel.textContent = 'Envío bonificado desbloqueado para este pedido';
      meterPct.textContent = '100%';
    } else {
      meterLabel.textContent = `Sumá ${formatARS(metrics.remainingForFree)} para envío bonificado`;
      meterPct.textContent = `${metrics.freeProgressPct}%`;
    }
    meterFill.style.width = `${metrics.freeProgressPct}%`;
  }

  const confirmBanner = document.getElementById('order-confirm-banner');
  const confirmCode = document.getElementById('confirm-order-code');
  const confirmSummary = document.getElementById('confirm-order-summary');
  if (confirmBanner && confirmCode && confirmSummary) {
    if (state.lastConfirmedOrder) {
      confirmBanner.hidden = false;
      confirmCode.textContent = `Código ${state.lastConfirmedOrder.code} · ${state.lastConfirmedOrder.timestamp}`;
      confirmSummary.textContent = `${state.lastConfirmedOrder.units} ${
        state.lastConfirmedOrder.units === 1 ? 'unidad' : 'unidades'
      } por ${formatARS(state.lastConfirmedOrder.total)}. Podés enviarlo ahora por WhatsApp o seguir editando el carrito.`;
    } else {
      confirmBanner.hidden = true;
    }
  }

  const itemsWrap = document.getElementById('order-items');
  if (itemsWrap) {
    if (metrics.items.length === 0) {
      itemsWrap.innerHTML = `
        <div class="drawer-empty">
          Todavía no sumaste productos a tu pedido en <strong>${escapeHtml(
            rubro.brandName
          )}</strong>. Elegí cualquier producto del catálogo para agregar en un clic.
        </div>
      `;
    } else {
      itemsWrap.innerHTML = metrics.items
        .map(
          ({ product, qty, lineTotal }) => `
          <div class="order-item">
            <img
              class="order-item__thumb"
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.name)}"
              style="object-position: ${escapeHtml(product.imagePos || 'center center')}"
            />
            <div>
              <div class="order-item__top">
                <div class="order-item__name">${escapeHtml(product.name)}</div>
                <button
                  type="button"
                  class="order-item__remove"
                  data-cart-action="remove"
                  data-product-id="${escapeHtml(product.id)}"
                  aria-label="Quitar ${escapeHtml(product.name)}"
                >
                  Quitar
                </button>
              </div>
              <div class="order-item__bottom">
                <div class="qty-stepper" aria-label="Cantidad de ${escapeHtml(product.name)}">
                  <button type="button" class="qty-stepper__btn" data-cart-action="dec" data-product-id="${escapeHtml(product.id)}" aria-label="Restar unidad">-</button>
                  <span class="qty-stepper__val">${qty}</span>
                  <button type="button" class="qty-stepper__btn" data-cart-action="inc" data-product-id="${escapeHtml(product.id)}" ${qty >= product.stock ? 'disabled' : ''} aria-label="Sumar unidad">+</button>
                </div>
                <span class="order-item__price">${formatARS(lineTotal)}</span>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    }
  }

  const subtotalEl = document.getElementById('order-subtotal');
  const shippingEl = document.getElementById('order-shipping');
  const totalEl = document.getElementById('order-total');

  animateNumber(subtotalEl, animateTotals ? prevSubtotal : metrics.subtotal, metrics.subtotal, formatARS, 280);
  animateNumber(totalEl, animateTotals ? prevTotal : metrics.total, metrics.total, formatARS, 280);
  prevSubtotal = metrics.subtotal;
  prevTotal = metrics.total;

  if (shippingEl) {
    shippingEl.textContent =
      metrics.subtotal === 0 ? '$ 0' : metrics.shipping === 0 ? 'Bonificado' : formatARS(metrics.shipping);
  }

  const hasItems = metrics.items.length > 0;
  const confirmBtn = document.getElementById('btn-confirm-order');
  const clearBtn = document.getElementById('btn-clear-order');
  const waBtn = document.getElementById('btn-send-whatsapp');

  if (confirmBtn) confirmBtn.disabled = !hasItems;
  if (clearBtn) clearBtn.disabled = !hasItems;
  if (waBtn) {
    waBtn.setAttribute('aria-disabled', String(!hasItems));
    waBtn.href = hasItems ? buildWhatsAppUrl(buildOrderWhatsAppMessage(metrics)) : '#catalogo-principal';
  }
}

function updateCartQuantity(productId, delta, sourceBtn = null) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  if (!product) return;

  const current = state.cart[productId] || 0;
  const next = Math.max(0, Math.min(product.stock, current + delta));

  if (next === 0) delete state.cart[productId];
  else state.cart[productId] = next;

  state.lastConfirmedOrder = null;
  persistRubroState();
  renderCartDrawer(true);
  renderProducts();

  if (delta > 0 && next > current) {
    triggerCartPulse(delta);
    notify(`Sumaste ${product.name} al pedido`);
    if (sourceBtn) {
      const original = sourceBtn.textContent;
      sourceBtn.classList.add('is-added');
      sourceBtn.textContent = 'Agregado';
      window.setTimeout(() => {
        sourceBtn.classList.remove('is-added');
        sourceBtn.textContent = original;
      }, 850);
    }
  } else if (delta > 0 && next === current) {
    notify(`Alcanzaste el stock disponible (${product.stock} u.)`);
  }
}

/**
 * Abre el modal Quick-View con fotografía real y especificaciones del producto.
 *
 * Precondiciones:
 * - `productId` existe en el rubro activo.
 *
 * Postcondiciones:
 * - Muestra `#product-modal-backdrop`, bloquea el scroll y mueve el foco al cierre.
 */
function openProductModal(productId) {
  const rubro = getActiveRubro();
  const product = rubro.products.find((p) => p.id === productId);
  const backdrop = document.getElementById('product-modal-backdrop');
  if (!product || !backdrop) return;

  lastFocusedElement = document.activeElement;
  state.modalProductId = product.id;
  state.modalQty = 1;

  const preview = document.getElementById('modal-product-preview');
  const skuEl = document.getElementById('modal-product-sku');
  const titleEl = document.getElementById('modal-product-title');
  const descEl = document.getElementById('modal-product-desc');
  const specsEl = document.getElementById('modal-product-specs');
  const priceEl = document.getElementById('modal-product-price');
  const qtyValEl = document.getElementById('modal-qty-val');

  if (preview) {
    preview.innerHTML = `<img class="site-modal__img" src="${escapeHtml(product.image)}" alt="${escapeHtml(
      product.name
    )}" style="object-position: ${escapeHtml(product.imagePos || 'center center')}" />`;
  }
  if (skuEl) skuEl.textContent = `${product.category} · ${product.sku} · Stock: ${product.stock} u.`;
  if (titleEl) titleEl.textContent = product.name;
  if (descEl) descEl.textContent = product.longDesc;
  if (priceEl) priceEl.textContent = formatARS(product.price);
  if (qtyValEl) qtyValEl.textContent = '1';

  if (specsEl) {
    specsEl.innerHTML = product.specs
      .map(
        (spec) => `
        <div class="modal-specs__row">
          <span class="modal-specs__k">${escapeHtml(spec.label)}</span>
          <span class="modal-specs__v">${escapeHtml(spec.value)}</span>
        </div>
      `
      )
      .join('');
  }

  backdrop.hidden = false;
  document.body.style.overflow = 'hidden';

  const closeBtn = document.getElementById('modal-close-btn');
  if (closeBtn) closeBtn.focus();
}

function closeProductModal() {
  const backdrop = document.getElementById('product-modal-backdrop');
  if (!backdrop) return;
  backdrop.hidden = true;
  state.modalProductId = null;
  document.body.style.overflow = state.drawerOpen ? 'hidden' : '';

  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && !state.drawerOpen) {
    lastFocusedElement.focus();
  }
}

function confirmDemoOrder() {
  const rubro = getActiveRubro();
  const metrics = computeCartMetrics();
  if (metrics.items.length === 0) return;

  const codeNumber = String(1000 + Math.floor(Math.random() * 8999));
  const timeStr = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  state.lastConfirmedOrder = {
    code: `${rubro.orderPrefix}-${codeNumber}`,
    units: metrics.totalUnits,
    total: metrics.total,
    timestamp: `${timeStr} h`
  };

  persistRubroState();
  renderCartDrawer(false);
  notify(`Pedido ${state.lastConfirmedOrder.code} confirmado`);
}

/**
 * Cambia el rubro activo transformando formato, grilla, identidad visual y carrito persistido.
 *
 * Precondiciones:
 * - `nextRubroId` existe en `RUBRO_CATALOGS`.
 *
 * Postcondiciones:
 * - Persiste la preferencia, restablece filtros y renderiza la tienda completa.
 */
function switchRubro(nextRubroId, announce = true) {
  if (!RUBRO_CATALOGS[nextRubroId]) return;

  closeProductModal();
  state.rubroId = nextRubroId;
  state.category = 'Todas';
  state.search = '';
  state.sort = 'featured';
  prevSubtotal = 0;
  prevTotal = 0;

  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });
  loadRubroState(nextRubroId);

  const rubroSelect = document.getElementById('rubro-select');
  const searchInput = document.getElementById('catalog-search');
  const clearBtn = document.getElementById('catalog-search-clear');
  const sortSelect = document.getElementById('catalog-sort');
  if (rubroSelect) rubroSelect.value = nextRubroId;
  if (searchInput) searchInput.value = '';
  if (clearBtn) clearBtn.hidden = true;
  if (sortSelect) sortSelect.value = 'featured';

  renderRubroIdentity();
  renderCategoryControls();
  renderProducts();
  renderCartDrawer(false);

  if (announce) {
    const rubro = getActiveRubro();
    notify(`Cambiaste el formato a ${rubro.brandName} (${rubro.rubroLabel})`);
  }
}

function bindEvents() {
  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) {
    rubroSelect.addEventListener('change', (e) => switchRubro(e.target.value, true));
  }

  const searchWrap = document.getElementById('nav-search-wrap');
  const searchToggle = document.getElementById('nav-search-toggle');
  const searchInput = document.getElementById('catalog-search');
  const searchClear = document.getElementById('catalog-search-clear');

  if (searchToggle && searchWrap && searchInput) {
    searchToggle.addEventListener('click', () => {
      const willExpand = !searchWrap.classList.contains('is-expanded');
      searchWrap.classList.toggle('is-expanded', willExpand);
      searchToggle.setAttribute('aria-expanded', String(willExpand));
      if (willExpand) searchInput.focus();
    });

    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      if (searchClear) searchClear.hidden = state.search.trim().length === 0;
      renderProducts();
    });

    searchInput.addEventListener('blur', () => {
      if (!state.search.trim()) {
        searchWrap.classList.remove('is-expanded');
        searchToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  if (searchClear && searchInput) {
    searchClear.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      searchClear.hidden = true;
      renderProducts();
      searchInput.focus();
    });
  }

  const navCats = document.getElementById('store-nav-categories');
  if (navCats) {
    navCats.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-nav-category]');
      if (!btn) return;
      state.category = btn.getAttribute('data-nav-category');
      renderCategoryControls();
      renderProducts();
      const target = document.getElementById('catalogo-principal');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const bindCategoryGroup = (containerId) => {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-category]');
      if (!btn) return;
      state.category = btn.getAttribute('data-category');
      renderCategoryControls();
      renderProducts();
    });
  };
  bindCategoryGroup('category-filters');
  bindCategoryGroup('market-category-list');

  const sortSelect = document.getElementById('catalog-sort');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
  }

  const spotlight = document.getElementById('weekly-spotlight');
  if (spotlight) {
    spotlight.addEventListener('click', (e) => {
      const addBtn = e.target.closest('[data-spotlight-add]');
      if (addBtn) {
        updateCartQuantity(addBtn.getAttribute('data-spotlight-add'), 1);
        return;
      }
      const detailBtn = e.target.closest('[data-action="detail"]');
      if (detailBtn) openProductModal(detailBtn.getAttribute('data-product-id'));
    });
  }

  const grid = document.getElementById('product-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      if (e.target.closest('#btn-reset-filters')) {
        state.category = 'Todas';
        state.search = '';
        if (searchInput) searchInput.value = '';
        if (searchClear) searchClear.hidden = true;
        renderCategoryControls();
        renderProducts();
        return;
      }

      const addBtn = e.target.closest('[data-action="add"]');
      if (addBtn) {
        e.stopPropagation();
        updateCartQuantity(addBtn.getAttribute('data-product-id'), 1, addBtn);
        return;
      }

      const detailTrigger = e.target.closest('[data-action="detail"]');
      if (detailTrigger) openProductModal(detailTrigger.getAttribute('data-product-id'));
    });
  }

  const cartBtn = document.getElementById('nav-cart-btn');
  const heroCartBtn = document.getElementById('hero-cta-secondary');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerBackdrop = document.getElementById('cart-drawer-backdrop');

  if (cartBtn) cartBtn.addEventListener('click', () => setDrawerOpen(true));
  if (heroCartBtn) heroCartBtn.addEventListener('click', () => setDrawerOpen(true));
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', () => setDrawerOpen(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

  const orderItems = document.getElementById('order-items');
  if (orderItems) {
    orderItems.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-cart-action');
      const productId = btn.getAttribute('data-product-id');
      if (action === 'inc') updateCartQuantity(productId, 1);
      if (action === 'dec') updateCartQuantity(productId, -1);
      if (action === 'remove') updateCartQuantity(productId, -999);
    });
  }

  const nameInput = document.getElementById('customer-name');
  if (nameInput) {
    nameInput.addEventListener('input', (e) => {
      state.customerName = e.target.value;
      persistRubroState();
      renderCartDrawer(false);
    });
  }

  const noteInput = document.getElementById('customer-note');
  if (noteInput) {
    noteInput.addEventListener('input', (e) => {
      state.customerNote = e.target.value;
      persistRubroState();
      renderCartDrawer(false);
    });
  }

  const confirmBtn = document.getElementById('btn-confirm-order');
  if (confirmBtn) confirmBtn.addEventListener('click', confirmDemoOrder);

  const clearBtn = document.getElementById('btn-clear-order');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.cart = {};
      state.lastConfirmedOrder = null;
      persistRubroState();
      renderCartDrawer(true);
      renderProducts();
      notify('Vaciaste el pedido actual');
    });
  }

  const modalBackdrop = document.getElementById('product-modal-backdrop');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalQtyDec = document.getElementById('modal-qty-dec');
  const modalQtyInc = document.getElementById('modal-qty-inc');
  const modalQtyVal = document.getElementById('modal-qty-val');
  const modalAddBtn = document.getElementById('modal-add-btn');

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeProductModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeProductModal();
    });
  }

  if (modalQtyDec && modalQtyVal) {
    modalQtyDec.addEventListener('click', () => {
      state.modalQty = Math.max(1, state.modalQty - 1);
      modalQtyVal.textContent = String(state.modalQty);
    });
  }

  if (modalQtyInc && modalQtyVal) {
    modalQtyInc.addEventListener('click', () => {
      const product = getActiveRubro().products.find((p) => p.id === state.modalProductId);
      const maxStock = product ? product.stock : 10;
      state.modalQty = Math.min(maxStock, state.modalQty + 1);
      modalQtyVal.textContent = String(state.modalQty);
    });
  }

  if (modalAddBtn) {
    modalAddBtn.addEventListener('click', () => {
      if (!state.modalProductId) return;
      const pid = state.modalProductId;
      const qty = state.modalQty;
      closeProductModal();
      updateCartQuantity(pid, qty);
      setDrawerOpen(true);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (state.modalProductId) closeProductModal();
    else if (state.drawerOpen) setDrawerOpen(false);
  });

}

function init() {
  hydrateStaticWhatsAppLinks();
  bindEvents();

  const urlRubro = new URLSearchParams(window.location.search).get('rubro');
  const savedPref = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    (urlRubro && RUBRO_CATALOGS[urlRubro] && urlRubro) ||
    (savedPref.rubroId && RUBRO_CATALOGS[savedPref.rubroId] && savedPref.rubroId) ||
    DEFAULT_RUBRO_ID;

  switchRubro(initialRubro, false);
  initScrollChrome();
}

init();
