import { RUBRO_PRESETS, cloneRubroPreset, formatARS } from './presets.js';
import { loadDemoState, saveDemoState, resetDemoState } from './storage.js';
import {
  importRecordsFromFile,
  exportToCsv,
  exportToExcel,
  exportToJson,
  exportToPdf,
  downloadImportTemplate
} from './dataTransfer.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_KEY = 'gestion_app';
const PAYMENT_METHODS = [
  'Efectivo',
  'Transferencia',
  'Tarjeta débito',
  'Tarjeta crédito',
  'Cuenta corriente'
];

const uiState = {
  activeMode: 'mostrador',
  posSearch: '',
  posCategory: 'Todas',
  abmSearch: '',
  editingProductId: null,
  historySearch: '',
  lastImportPreview: null,
  lastTicketProductId: null,
  lastTicketActionType: null,
  lastTicketSubtotal: 0,
  lastTicketTotal: 0,
  flashAbmProductIds: new Set(),
  ticket: {
    cliente: 'Consumidor Final',
    medioPago: 'Efectivo',
    descuentoPct: 0,
    items: []
  }
};

let appState = null;
let toastTimer = null;
const activeAnimations = new WeakMap();

const dom = {
  rubroSelect: document.getElementById('app-rubro-select'),
  resetBtn: document.getElementById('app-reset-btn'),
  whatsappCta: document.getElementById('app-whatsapp-cta'),
  windowTitle: document.getElementById('app-window-title'),
  modeTabs: Array.from(document.querySelectorAll('.app-mode-tab')),
  tabCountAbm: document.getElementById('tab-count-abm'),
  tabCountHistorial: document.getElementById('tab-count-historial'),
  modeContent: document.getElementById('app-mode-content'),
  ticketNextId: document.getElementById('ticket-next-id'),
  ticketClearBtn: document.getElementById('ticket-clear-btn'),
  ticketClient: document.getElementById('ticket-client'),
  ticketPayment: document.getElementById('ticket-payment'),
  ticketDiscount: document.getElementById('ticket-discount'),
  ticketItemsList: document.getElementById('ticket-items-list'),
  ticketSubtotal: document.getElementById('ticket-subtotal'),
  ticketDiscountRow: document.getElementById('ticket-discount-row'),
  ticketDiscountLabel: document.getElementById('ticket-discount-label'),
  ticketDiscountAmount: document.getElementById('ticket-discount-amount'),
  ticketTotal: document.getElementById('ticket-total'),
  ticketConfirmPdfBtn: document.getElementById('ticket-confirm-pdf-btn'),
  ticketConfirmBtn: document.getElementById('ticket-confirm-btn'),
  statusRubro: document.getElementById('status-rubro'),
  statusSkus: document.getElementById('status-skus'),
  statusLow: document.getElementById('status-low'),
  statusSaved: document.getElementById('status-saved'),
  modalRoot: document.getElementById('app-modal-root'),
  toast: document.getElementById('app-toast')
};

/**
 * Construye el estado inicial independiente para los tres rubros del punto de venta.
 *
 * Precondiciones:
 * - `RUBRO_PRESETS` provee las configuraciones de `ferreteria`, `indumentaria` y `distribuidora`.
 *
 * Postcondiciones:
 * - Devuelve un estado mutable con `activeRubro`, `rubros` y marca temporal `lastSavedAt`.
 */
function createInitialState() {
  const rubros = {};
  Object.keys(RUBRO_PRESETS).forEach((key) => {
    rubros[key] = cloneRubroPreset(key);
  });

  return {
    activeRubro: 'ferreteria',
    rubros,
    lastSavedAt: new Date().toISOString()
  };
}

/**
 * Verifica la integridad del estado cargado desde localStorage antes de inicializar la UI.
 *
 * Precondiciones:
 * - `candidate` es el resultado retornado por `loadDemoState`.
 *
 * Postcondiciones:
 * - Devuelve un objeto de estado completo y seguro, completando cualquier rubro faltante.
 */
function ensureValidState(candidate) {
  const fallback = createInitialState();
  if (!candidate || typeof candidate !== 'object' || !candidate.rubros) {
    return fallback;
  }

  const rubros = {};
  Object.keys(RUBRO_PRESETS).forEach((key) => {
    const saved = candidate.rubros[key];
    if (saved && Array.isArray(saved.products) && Array.isArray(saved.contacts) && Array.isArray(saved.sales)) {
      rubros[key] = saved;
    } else {
      rubros[key] = cloneRubroPreset(key);
    }
  });

  const activeRubro = RUBRO_PRESETS[candidate.activeRubro] ? candidate.activeRubro : 'ferreteria';
  const lastSavedAt = typeof candidate.lastSavedAt === 'string' ? candidate.lastSavedAt : new Date().toISOString();
  return { activeRubro, rubros, lastSavedAt };
}

function getCurrentRubro() {
  return appState.rubros[appState.activeRubro];
}

function persistState() {
  appState.lastSavedAt = new Date().toISOString();
  saveDemoState(STORAGE_KEY, appState);
  updateStatusBar();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseNumericInput(value, fallback = 0) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const cleaned = String(value ?? '')
    .replace(/\$/g, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeFromIso(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--:--:--';
  return date.toLocaleTimeString('es-AR', { hour12: false });
}

function generateNextId(items, prefix, baseNumber) {
  let maxNum = baseNumber;
  items.forEach((item) => {
    const match = String(item.id || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  });
  return `${prefix}-${maxNum + 1}`;
}

function getAllCategories(rubro) {
  const set = new Set(rubro.categories || []);
  rubro.products.forEach((p) => {
    if (p.categoria) set.add(p.categoria);
  });
  return Array.from(set);
}

function getProductStatus(product) {
  if (product.stock <= 0) {
    return { label: 'Sin stock', className: 'pill-status--danger' };
  }
  if (product.stock <= product.minimo) {
    return { label: `Bajo (${product.stock})`, className: 'pill-status--warn' };
  }
  return { label: `Stock: ${product.stock}`, className: 'pill-status--ok' };
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 3200);
}

function triggerViewAnimate(element) {
  if (!element) return;
  element.classList.remove('view-animate');
  void element.offsetWidth;
  element.classList.add('view-animate');
}

function triggerElementFlash(element, className) {
  if (!element) return;
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
}

/**
 * Anima la transición numérica de un elemento del DOM (moneda o entero) cancelando animaciones previas.
 *
 * Precondiciones:
 * - `element` es un nodo válido del DOM; `fromValue` y `toValue` son números finitos.
 *
 * Postcondiciones:
 * - Actualiza el texto de `element` con interpolación cúbica hasta fijar `toValue` (o al instante
 *   si `prefers-reduced-motion` está activo).
 */
function animateNumericValue(element, fromValue, toValue, { format = 'currency', duration = 260 } = {}) {
  if (!element) return;
  const startVal = Number(fromValue) || 0;
  const endVal = Number(toValue) || 0;
  const formatVal = (v) => (format === 'currency' ? formatARS(v) : String(Math.round(v)));

  const prevFrame = activeAnimations.get(element);
  if (prevFrame) {
    cancelAnimationFrame(prevFrame);
    activeAnimations.delete(element);
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || duration <= 0 || startVal === endVal) {
    element.textContent = formatVal(endVal);
    return;
  }

  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (endVal - startVal) * eased;
    element.textContent = formatVal(progress < 1 ? current : endVal);
    if (progress < 1) {
      const frameId = requestAnimationFrame(step);
      activeAnimations.set(element, frameId);
    } else {
      activeAnimations.delete(element);
    }
  };

  const frameId = requestAnimationFrame(step);
  activeAnimations.set(element, frameId);
}

function syncWhatsAppLink() {
  const rubro = getCurrentRubro();
  const msg = `Hola TALVEN, probé la Aplicación de Gestión Operativa / POS en el rubro ${rubro.label} y quiero evaluar cómo implementarla en mi negocio.`;
  dom.whatsappCta.setAttribute('data-whatsapp-message', msg);
  dom.whatsappCta.setAttribute('href', buildWhatsAppUrl(msg));
}

function updateStatusBar() {
  const rubro = getCurrentRubro();
  const lowCount = rubro.products.filter((p) => p.stock <= p.minimo).length;

  dom.statusRubro.textContent = `Rubro: ${rubro.label} · ${rubro.businessName}`;
  dom.statusSkus.textContent = `SKUs: ${rubro.products.length}`;
  dom.statusLow.textContent = `Bajo mínimo: ${lowCount}`;
  dom.statusSaved.textContent = `Guardado local: ${formatTimeFromIso(appState.lastSavedAt)}`;
}

function updateWindowChrome() {
  const rubro = getCurrentRubro();
  dom.rubroSelect.value = appState.activeRubro;
  dom.windowTitle.textContent = `TALVEN POS — ${rubro.businessName}`;
  dom.tabCountAbm.textContent = String(rubro.products.length);
  dom.tabCountHistorial.textContent = String(rubro.sales.length);

  dom.modeTabs.forEach((tab) => {
    const active = tab.dataset.mode === uiState.activeMode;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  updateStatusBar();
  syncWhatsAppLink();
}

/* ==========================================================================
   Panel Derecho: Ticket / Comprobante en curso
   ========================================================================== */

function populateTicketControls() {
  const rubro = getCurrentRubro();
  const clients = rubro.contacts.filter((c) => c.tipo === 'Cliente');
  const validClientNames = ['Consumidor Final', ...clients.map((c) => c.nombre)];
  if (!validClientNames.includes(uiState.ticket.cliente)) {
    uiState.ticket.cliente = 'Consumidor Final';
  }

  dom.ticketClient.innerHTML = validClientNames
    .map(
      (name) =>
        `<option value="${escapeHtml(name)}" ${uiState.ticket.cliente === name ? 'selected' : ''}>${escapeHtml(name)}</option>`
    )
    .join('');

  dom.ticketPayment.innerHTML = PAYMENT_METHODS.map(
    (method) =>
      `<option value="${escapeHtml(method)}" ${uiState.ticket.medioPago === method ? 'selected' : ''}>${escapeHtml(method)}</option>`
  ).join('');

  dom.ticketDiscount.value = String(uiState.ticket.descuentoPct);
}

/**
 * Calcula subtotal, monto de descuento y total final del ticket activo.
 *
 * Precondiciones:
 * - `uiState.ticket.items` contiene líneas con `precio` y `cantidad` numéricos.
 *
 * Postcondiciones:
 * - Devuelve `{ subtotal, descuentoPct, descuentoMonto, total }` redondeados en pesos.
 */
function computeTicketTotals() {
  const subtotal = uiState.ticket.items.reduce((acc, item) => acc + item.precio * item.cantidad, 0);
  const descuentoPct = Math.min(100, Math.max(0, Number(uiState.ticket.descuentoPct) || 0));
  const descuentoMonto = Math.round((subtotal * descuentoPct) / 100);
  const total = Math.max(0, subtotal - descuentoMonto);
  return { subtotal, descuentoPct, descuentoMonto, total };
}

function renderTicketPane() {
  const rubro = getCurrentRubro();
  const nextSaleId = generateNextId(rubro.sales, 'VTA', 2040);
  dom.ticketNextId.textContent = `Comprobante ${nextSaleId}`;

  // Sincroniza precios/nombres actuales y elimina ítems cuyo producto ya no exista
  uiState.ticket.items = uiState.ticket.items
    .map((line) => {
      const prod = rubro.products.find((p) => p.id === line.productId);
      if (!prod || prod.stock <= 0) return null;
      const clampedQty = Math.min(line.cantidad, prod.stock);
      return {
        productId: prod.id,
        sku: prod.sku,
        nombre: prod.nombre,
        precio: prod.precio,
        cantidad: clampedQty
      };
    })
    .filter(Boolean);

  const animatedId = uiState.lastTicketProductId;
  const animatedType = uiState.lastTicketActionType;
  uiState.lastTicketProductId = null;
  uiState.lastTicketActionType = null;

  if (uiState.ticket.items.length === 0) {
    dom.ticketItemsList.innerHTML = `
      <div class="ticket-empty">
        <p>El ticket está vacío.</p>
        <p style="margin-top: 0.35rem;">Hacé clic en un artículo del mostrador o presioná <strong>Ctrl+K</strong> para buscar y sumar.</p>
      </div>
    `;
  } else {
    dom.ticketItemsList.innerHTML = uiState.ticket.items
      .map((item) => {
        const rowAnimClass =
          item.productId === animatedId
            ? animatedType === 'new'
              ? ' ticket-row--new'
              : ' ticket-row--updated'
            : '';
        return `
        <div class="ticket-row${rowAnimClass}">
          <div class="ticket-row__top">
            <div>
              <p class="ticket-row__name">${escapeHtml(item.nombre)}</p>
              <span class="ticket-row__sku">${escapeHtml(item.sku)} · ${escapeHtml(formatARS(item.precio))} c/u</span>
            </div>
            <button type="button" class="action-link action-link--danger" data-ticket-action="remove" data-id="${escapeHtml(item.productId)}" aria-label="Quitar ${escapeHtml(item.nombre)}">
              Quitar
            </button>
          </div>
          <div class="ticket-row__bottom">
            <div class="qty-stepper">
              <button type="button" class="qty-stepper__btn" data-ticket-action="dec" data-id="${escapeHtml(item.productId)}" aria-label="Restar unidad">-</button>
              <span class="qty-stepper__val">${item.cantidad}</span>
              <button type="button" class="qty-stepper__btn" data-ticket-action="inc" data-id="${escapeHtml(item.productId)}" aria-label="Sumar unidad">+</button>
            </div>
            <span class="ticket-row__subtotal">${escapeHtml(formatARS(item.precio * item.cantidad))}</span>
          </div>
        </div>
      `;
      })
      .join('');

    if (animatedType === 'new') {
      dom.ticketItemsList.scrollTop = dom.ticketItemsList.scrollHeight;
    }
  }

  const totals = computeTicketTotals();
  const prevSubtotal = uiState.lastTicketSubtotal;
  const prevTotal = uiState.lastTicketTotal;
  const subtotalChanged = totals.subtotal !== prevSubtotal;
  const totalChanged = totals.total !== prevTotal;
  uiState.lastTicketSubtotal = totals.subtotal;
  uiState.lastTicketTotal = totals.total;

  if (subtotalChanged) {
    animateNumericValue(dom.ticketSubtotal, prevSubtotal, totals.subtotal, { format: 'currency', duration: 240 });
  } else {
    dom.ticketSubtotal.textContent = formatARS(totals.subtotal);
  }

  if (totals.descuentoPct > 0) {
    dom.ticketDiscountRow.hidden = false;
    dom.ticketDiscountLabel.textContent = `Descuento (${totals.descuentoPct}%)`;
    dom.ticketDiscountAmount.textContent = `- ${formatARS(totals.descuentoMonto)}`;
  } else {
    dom.ticketDiscountRow.hidden = true;
  }

  if (totalChanged) {
    animateNumericValue(dom.ticketTotal, prevTotal, totals.total, { format: 'currency', duration: 280 });
  } else {
    dom.ticketTotal.textContent = formatARS(totals.total);
  }

  if (subtotalChanged && totals.subtotal > 0) {
    triggerElementFlash(dom.ticketSubtotal, 'ticket-total-flash');
  }
  if (totalChanged && totals.total > 0) {
    triggerElementFlash(dom.ticketTotal, 'ticket-total-flash');
  }

  const hasItems = uiState.ticket.items.length > 0;
  dom.ticketConfirmPdfBtn.disabled = !hasItems;
  dom.ticketConfirmBtn.disabled = !hasItems;
}

/**
 * Agrega una unidad de un artículo al ticket activo verificando disponibilidad en stock.
 *
 * Precondiciones:
 * - `productId` corresponde a un producto existente en el rubro activo.
 *
 * Postcondiciones:
 * - Incrementa la cantidad en el ticket si hay stock disponible y re-renderiza el panel derecho;
 *   de lo contrario informa el límite mediante una notificación.
 */
function addProductToTicket(productId) {
  const rubro = getCurrentRubro();
  const product = rubro.products.find((p) => p.id === productId);
  if (!product) return;

  if (product.stock <= 0) {
    showToast(`${product.nombre} no tiene stock disponible.`);
    return;
  }

  const existing = uiState.ticket.items.find((item) => item.productId === productId);
  if (existing) {
    if (existing.cantidad + 1 > product.stock) {
      showToast(`Stock máximo alcanzado para ${product.sku} (${product.stock} u. disponibles).`);
      return;
    }
    existing.cantidad += 1;
    uiState.lastTicketProductId = product.id;
    uiState.lastTicketActionType = 'updated';
  } else {
    uiState.ticket.items.push({
      productId: product.id,
      sku: product.sku,
      nombre: product.nombre,
      precio: product.precio,
      cantidad: 1
    });
    uiState.lastTicketProductId = product.id;
    uiState.lastTicketActionType = 'new';
  }

  renderTicketPane();
  showToast(`Sumado al ticket: ${product.nombre}.`);
}

function clearTicket(silent = false) {
  uiState.ticket.items = [];
  uiState.ticket.cliente = 'Consumidor Final';
  uiState.ticket.medioPago = 'Efectivo';
  uiState.ticket.descuentoPct = 0;
  populateTicketControls();
  renderTicketPane();
  if (!silent) {
    showToast('Nuevo ticket listo para cargar.');
  }
}

/**
 * Genera y descarga el comprobante en PDF de una venta emitida.
 *
 * Precondiciones:
 * - `sale` es un objeto de venta válido y `rubro` es el rubro al que pertenece.
 *
 * Postcondiciones:
 * - Invoca `exportToPdf` con el detalle de ítems, cliente, medio de pago y totales.
 */
function exportSaleReceiptPdf(sale, rubro) {
  const rows =
    Array.isArray(sale.items) && sale.items.length > 0
      ? sale.items.map((item) => ({
          sku: item.sku || '-',
          nombre: item.nombre,
          cantidad: item.cantidad,
          precio: formatARS(item.precio),
          subtotal: formatARS(item.precio * item.cantidad)
        }))
      : [
          {
            sku: sale.id,
            nombre: sale.detalle,
            cantidad: 1,
            precio: formatARS(sale.total),
            subtotal: formatARS(sale.total)
          }
        ];

  const summaryLines = [
    `Comprobante: ${sale.id} | Fecha: ${sale.fecha}${sale.hora ? ` ${sale.hora}` : ''}`,
    `Cliente: ${sale.cliente} | Medio de pago: ${sale.medioPago}`
  ];

  if (sale.descuentoPct && sale.descuentoPct > 0) {
    summaryLines.push(
      `Subtotal: ${formatARS(sale.subtotal)} | Descuento (${sale.descuentoPct}%): -${formatARS(sale.descuentoMonto)} | Total: ${formatARS(sale.total)}`
    );
  } else {
    summaryLines.push(`Total a pagar: ${formatARS(sale.total)}`);
  }

  exportToPdf({
    title: `Comprobante ${sale.id} - ${rubro.businessName}`,
    subtitle: `Rubro: ${rubro.label} | Emitido desde TALVEN POS`,
    rows,
    columns: [
      { key: 'sku', label: 'SKU', widthRatio: 0.9 },
      { key: 'nombre', label: 'Artículo', widthRatio: 2.5 },
      { key: 'cantidad', label: 'Cant.', widthRatio: 0.6 },
      { key: 'precio', label: 'Unitario', widthRatio: 1 },
      { key: 'subtotal', label: 'Subtotal', widthRatio: 1 }
    ],
    filename: `comprobante-${sale.id.toLowerCase()}`,
    summaryLines
  });
}

/**
 * Confirma el ticket en curso, descuenta stock, guarda el comprobante y opcionalmente emite PDF.
 *
 * Precondiciones:
 * - `uiState.ticket.items` contiene al menos un artículo con stock suficiente.
 *
 * Postcondiciones:
 * - Deduce las unidades del catálogo, registra la venta en `rubro.sales`, persiste el estado,
 *   limpia el ticket activo y descarga el recibo PDF cuando `withPdf` es verdadero.
 */
function confirmActiveTicket(withPdf) {
  const rubro = getCurrentRubro();
  if (uiState.ticket.items.length === 0) {
    showToast('Agregá al menos un artículo antes de confirmar la venta.');
    return;
  }

  for (const line of uiState.ticket.items) {
    const product = rubro.products.find((p) => p.id === line.productId);
    if (!product || product.stock < line.cantidad) {
      showToast(`Stock insuficiente para ${line.nombre}. Revisá las cantidades.`);
      renderTicketPane();
      return;
    }
  }

  uiState.ticket.items.forEach((line) => {
    const product = rubro.products.find((p) => p.id === line.productId);
    if (product) product.stock -= line.cantidad;
  });

  const totals = computeTicketTotals();
  const detalle = uiState.ticket.items.map((item) => `${item.nombre} (x${item.cantidad})`).join(', ');
  const sale = {
    id: generateNextId(rubro.sales, 'VTA', 2040),
    fecha: formatTodayIso(),
    hora: new Date().toLocaleTimeString('es-AR', { hour12: false }),
    cliente: uiState.ticket.cliente || 'Consumidor Final',
    detalle,
    medioPago: uiState.ticket.medioPago || 'Efectivo',
    subtotal: totals.subtotal,
    descuentoPct: totals.descuentoPct,
    descuentoMonto: totals.descuentoMonto,
    total: totals.total,
    items: uiState.ticket.items.map((item) => ({ ...item }))
  };

  rubro.sales.unshift(sale);
  persistState();

  if (withPdf) {
    exportSaleReceiptPdf(sale, rubro);
  }

  clearTicket(true);
  renderActiveMode();
  showToast(
    withPdf
      ? `Venta ${sale.id} confirmada (${formatARS(sale.total)}) y PDF descargado.`
      : `Venta ${sale.id} confirmada por ${formatARS(sale.total)}.`
  );
}

/* ==========================================================================
   Modo 1: Mostrador / Venta Rápida
   ========================================================================== */

function getFilteredPosProducts() {
  const rubro = getCurrentRubro();
  const query = uiState.posSearch.trim().toLowerCase();

  return rubro.products.filter((p) => {
    if (uiState.posCategory !== 'Todas' && p.categoria !== uiState.posCategory) {
      return false;
    }
    if (query) {
      const haystack = `${p.sku} ${p.nombre} ${p.categoria}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function buildPosGridMarkup(products) {
  if (!products.length) {
    return '<p class="empty-state">No hay artículos que coincidan con la búsqueda actual.</p>';
  }

  const cards = products
    .map((p) => {
      const status = getProductStatus(p);
      const isOut = p.stock <= 0;
      return `
        <button
          type="button"
          class="pos-card ${isOut ? 'is-out' : ''}"
          data-pos-add="${escapeHtml(p.id)}"
          aria-label="Sumar ${escapeHtml(p.nombre)} al ticket por ${escapeHtml(formatARS(p.precio))}"
        >
          <div>
            <div class="pos-card__top">
              <span class="pos-card__sku">${escapeHtml(p.sku)}</span>
              <span class="pill-status ${status.className}">${status.label}</span>
            </div>
            <p class="pos-card__name" style="margin-top: 0.45rem;">${escapeHtml(p.nombre)}</p>
            <p class="pos-card__cat">${escapeHtml(p.categoria)}</p>
          </div>
          <div class="pos-card__foot">
            <span class="pos-card__price">${escapeHtml(formatARS(p.precio))}</span>
            <span class="pos-card__add">${isOut ? 'Agotado' : '+ Sumar'}</span>
          </div>
        </button>
      `;
    })
    .join('');

  return `<div class="pos-grid">${cards}</div>`;
}

function refreshPosGridOnly() {
  const gridContainer = document.getElementById('pos-grid-container');
  const countEl = document.getElementById('pos-match-count');
  if (!gridContainer) return;
  const filtered = getFilteredPosProducts();
  gridContainer.innerHTML = buildPosGridMarkup(filtered);
  if (countEl) {
    countEl.textContent = `${filtered.length} artículo${filtered.length === 1 ? '' : 's'}`;
  }
}

function renderMostradorMode() {
  const rubro = getCurrentRubro();
  const categories = ['Todas', ...getAllCategories(rubro)];
  if (!categories.includes(uiState.posCategory)) {
    uiState.posCategory = 'Todas';
  }
  const filtered = getFilteredPosProducts();

  const pillsHtml = categories
    .map(
      (cat) => `
      <button
        type="button"
        class="cat-pill ${uiState.posCategory === cat ? 'is-active' : ''}"
        data-pos-cat="${escapeHtml(cat)}"
      >
        ${escapeHtml(cat)}
      </button>
    `
    )
    .join('');

  dom.modeContent.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 0.85rem;">
      <div class="pos-search-bar">
        <div class="pos-search-wrap">
          <input
            type="search"
            id="pos-search"
            class="field__input"
            placeholder="Buscá por código SKU o nombre (Enter suma coincidencia exacta)..."
            value="${escapeHtml(uiState.posSearch)}"
            aria-label="Buscar artículo por SKU o nombre"
          />
          <span class="pos-search-kbd">Ctrl+K</span>
        </div>
        <span id="pos-match-count" class="cell-mono">${filtered.length} artículo${filtered.length === 1 ? '' : 's'}</span>
      </div>

      <div class="cat-pills" role="group" aria-label="Filtrar por categoría">
        ${pillsHtml}
      </div>

      <div id="pos-grid-container">
        ${buildPosGridMarkup(filtered)}
      </div>
    </div>
  `;

  const searchInput = document.getElementById('pos-search');
  searchInput.addEventListener('input', (e) => {
    uiState.posSearch = e.target.value;
    refreshPosGridOnly();
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = uiState.posSearch.trim().toLowerCase();
    if (!q) return;
    const matches = getFilteredPosProducts();
    const exactSku = matches.find((p) => p.sku.toLowerCase() === q);
    const chosen = exactSku || (matches.length === 1 ? matches[0] : null);
    if (chosen) {
      addProductToTicket(chosen.id);
      searchInput.select();
    }
  });

  dom.modeContent.querySelectorAll('[data-pos-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.posCategory = btn.dataset.posCat;
      dom.modeContent.querySelectorAll('[data-pos-cat]').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.posCat === uiState.posCategory);
      });
      refreshPosGridOnly();
    });
  });
}

/* ==========================================================================
   Modo 2: ABM de Artículos
   ========================================================================== */

function getFilteredAbmProducts() {
  const rubro = getCurrentRubro();
  const q = uiState.abmSearch.trim().toLowerCase();
  if (!q) return rubro.products;
  return rubro.products.filter((p) =>
    `${p.sku} ${p.nombre} ${p.categoria} ${p.proveedor || ''}`.toLowerCase().includes(q)
  );
}

function buildAbmTableMarkup(products) {
  if (!products.length) {
    uiState.flashAbmProductIds.clear();
    return '<p class="empty-state">No se encontraron artículos en el catálogo.</p>';
  }

  const rows = products
    .map((p) => {
      const status = getProductStatus(p);
      const flashAttr = uiState.flashAbmProductIds.has(p.id) ? ' class="row-flash"' : '';
      return `
        <tr${flashAttr}>
          <td class="cell-mono">${escapeHtml(p.sku)}</td>
          <td>
            <strong>${escapeHtml(p.nombre)}</strong>
            <span class="cell-sub">${escapeHtml(p.categoria)} · ${escapeHtml(p.proveedor || 'Sin proveedor')}</span>
          </td>
          <td class="cell-mono">${escapeHtml(formatARS(p.precio))}</td>
          <td>
            <div class="qty-stepper">
              <button type="button" class="qty-stepper__btn" data-abm-action="step" data-id="${escapeHtml(p.id)}" data-delta="-1" aria-label="Restar 1">-</button>
              <span class="qty-stepper__val">${p.stock}</span>
              <button type="button" class="qty-stepper__btn" data-abm-action="step" data-id="${escapeHtml(p.id)}" data-delta="1" aria-label="Sumar 1">+</button>
            </div>
          </td>
          <td><span class="pill-status ${status.className}">${status.label}</span></td>
          <td>
            <div class="cell-actions">
              <button type="button" class="action-link" data-abm-action="edit" data-id="${escapeHtml(p.id)}">Editar</button>
              <button type="button" class="action-link action-link--danger" data-abm-action="delete" data-id="${escapeHtml(p.id)}">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  uiState.flashAbmProductIds.clear();

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Artículo</th>
            <th>Precio</th>
            <th>Stock</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function refreshAbmTableOnly() {
  const container = document.getElementById('abm-table-container');
  const countEl = document.getElementById('abm-count');
  if (!container) return;
  const filtered = getFilteredAbmProducts();
  container.innerHTML = buildAbmTableMarkup(filtered);
  if (countEl) {
    countEl.textContent = `${filtered.length} de ${getCurrentRubro().products.length} artículos`;
  }
}

function renderAbmMode() {
  const rubro = getCurrentRubro();
  const categories = getAllCategories(rubro);
  const editing = uiState.editingProductId
    ? rubro.products.find((p) => p.id === uiState.editingProductId) || null
    : null;
  if (uiState.editingProductId && !editing) {
    uiState.editingProductId = null;
  }

  const filtered = getFilteredAbmProducts();

  dom.modeContent.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <section class="panel-box" aria-labelledby="abm-form-title">
        <div class="panel-box__head">
          <h3 id="abm-form-title" class="panel-box__title">
            ${editing ? `Modificar artículo (${escapeHtml(editing.sku)})` : 'Alta rápida de artículo (F4)'}
          </h3>
          ${
            editing
              ? '<button type="button" id="abm-cancel-edit" class="action-link">Cancelar edición</button>'
              : '<span class="cell-mono">Creación instantánea en catálogo</span>'
          }
        </div>

        <form id="abm-product-form" novalidate>
          <div class="field-grid field-grid--three">
            <div class="field">
              <label class="field__label" for="abm-sku">SKU</label>
              <input id="abm-sku" class="field__input" required value="${escapeHtml(editing ? editing.sku : '')}" placeholder="Ej: FER-050" />
            </div>
            <div class="field" style="grid-column: span 2;">
              <label class="field__label" for="abm-name">Nombre del artículo</label>
              <input id="abm-name" class="field__input" required value="${escapeHtml(editing ? editing.nombre : '')}" placeholder="Ej: Sierra circular 1400W" />
            </div>
            <div class="field">
              <label class="field__label" for="abm-cat">Categoría</label>
              <input id="abm-cat" list="abm-cat-list" class="field__input" value="${escapeHtml(
                editing ? editing.categoria : categories[0] || 'General'
              )}" />
              <datalist id="abm-cat-list">
                ${categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}
              </datalist>
            </div>
            <div class="field">
              <label class="field__label" for="abm-price">Precio venta ($)</label>
              <input id="abm-price" type="number" min="0" step="1" class="field__input" required value="${editing ? editing.precio : ''}" placeholder="0" />
            </div>
            <div class="field">
              <label class="field__label" for="abm-cost">Costo ($)</label>
              <input id="abm-cost" type="number" min="0" step="1" class="field__input" value="${editing ? editing.costo : ''}" placeholder="0" />
            </div>
            <div class="field">
              <label class="field__label" for="abm-stock">Stock actual</label>
              <input id="abm-stock" type="number" min="0" step="1" class="field__input" required value="${editing ? editing.stock : 10}" />
            </div>
            <div class="field">
              <label class="field__label" for="abm-min">Stock mínimo</label>
              <input id="abm-min" type="number" min="0" step="1" class="field__input" required value="${editing ? editing.minimo : 5}" />
            </div>
            <div class="field">
              <label class="field__label" for="abm-supplier">Proveedor</label>
              <input id="abm-supplier" class="field__input" value="${escapeHtml(editing ? editing.proveedor : '')}" placeholder="Proveedor habitual" />
            </div>
          </div>

          <div id="abm-form-error" class="form-error" hidden></div>

          <div style="margin-top: 0.9rem; display: flex; justify-content: flex-end; gap: 0.55rem;">
            <button type="submit" class="btn btn--dark btn--sm">
              ${editing ? 'Guardar cambios' : 'Agregar artículo'}
            </button>
          </div>
        </form>
      </section>

      <section class="panel-box">
        <div class="panel-box__head">
          <input
            type="search"
            id="abm-search"
            class="field__input"
            style="max-width: 280px;"
            placeholder="Filtrar listado por SKU o nombre..."
            value="${escapeHtml(uiState.abmSearch)}"
            aria-label="Filtrar artículos del ABM"
          />
          <span id="abm-count" class="cell-mono">${filtered.length} de ${rubro.products.length} artículos</span>
        </div>

        <div id="abm-table-container">
          ${buildAbmTableMarkup(filtered)}
        </div>
      </section>
    </div>
  `;

  document.getElementById('abm-product-form').addEventListener('submit', handleAbmFormSubmit);

  const cancelBtn = document.getElementById('abm-cancel-edit');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      uiState.editingProductId = null;
      renderAbmMode();
    });
  }

  document.getElementById('abm-search').addEventListener('input', (e) => {
    uiState.abmSearch = e.target.value;
    refreshAbmTableOnly();
  });
}

function handleAbmFormSubmit(event) {
  event.preventDefault();
  const rubro = getCurrentRubro();
  const errorBox = document.getElementById('abm-form-error');

  const sku = document.getElementById('abm-sku').value.trim().toUpperCase();
  const nombre = document.getElementById('abm-name').value.trim();
  const categoria = document.getElementById('abm-cat').value.trim() || 'General';
  const proveedor = document.getElementById('abm-supplier').value.trim() || 'Sin proveedor';
  const precio = Math.max(0, Math.round(parseNumericInput(document.getElementById('abm-price').value, -1)));
  const costo = Math.max(0, Math.round(parseNumericInput(document.getElementById('abm-cost').value, 0)));
  const stock = Math.max(0, Math.round(parseNumericInput(document.getElementById('abm-stock').value, 0)));
  const minimo = Math.max(0, Math.round(parseNumericInput(document.getElementById('abm-min').value, 5)));

  if (!sku || !nombre) {
    errorBox.textContent = 'Completá el código SKU y el nombre del artículo.';
    errorBox.hidden = false;
    return;
  }
  if (precio < 0 || Number.isNaN(precio)) {
    errorBox.textContent = 'Ingresá un precio de venta válido.';
    errorBox.hidden = false;
    return;
  }

  const editing = uiState.editingProductId
    ? rubro.products.find((p) => p.id === uiState.editingProductId)
    : null;

  const duplicate = rubro.products.some(
    (p) => p.sku.toLowerCase() === sku.toLowerCase() && (!editing || p.id !== editing.id)
  );
  if (duplicate) {
    errorBox.textContent = `Ya existe otro artículo registrado con el SKU ${sku}.`;
    errorBox.hidden = false;
    return;
  }

  if (!rubro.categories.includes(categoria)) {
    rubro.categories.push(categoria);
  }

  if (editing) {
    editing.sku = sku;
    editing.nombre = nombre;
    editing.categoria = categoria;
    editing.proveedor = proveedor;
    editing.precio = precio;
    editing.costo = costo;
    editing.stock = stock;
    editing.minimo = minimo;
    uiState.editingProductId = null;
    uiState.flashAbmProductIds.add(editing.id);
    showToast(`Artículo ${sku} actualizado.`);
  } else {
    const createdId = generateNextId(rubro.products, 'PRD', 600);
    rubro.products.unshift({
      id: createdId,
      sku,
      nombre,
      categoria,
      proveedor,
      precio,
      costo,
      stock,
      minimo
    });
    uiState.flashAbmProductIds.add(createdId);
    showToast(`Artículo ${sku} agregado al catálogo.`);
  }

  persistState();
  updateWindowChrome();
  renderTicketPane();
  renderAbmMode();
}

/* ==========================================================================
   Modo 3: Historial de Comprobantes
   ========================================================================== */

function getFilteredHistory() {
  const rubro = getCurrentRubro();
  const q = uiState.historySearch.trim().toLowerCase();
  if (!q) return rubro.sales;
  return rubro.sales.filter((s) =>
    `${s.id} ${s.fecha} ${s.cliente} ${s.detalle} ${s.medioPago}`.toLowerCase().includes(q)
  );
}

function buildHistoryTableMarkup(sales) {
  if (!sales.length) {
    return '<p class="empty-state">No se encontraron comprobantes emitidos.</p>';
  }

  const rows = sales
    .map(
      (s) => `
      <tr>
        <td class="cell-mono">${escapeHtml(s.id)}</td>
        <td class="cell-mono">${escapeHtml(s.fecha)}${s.hora ? `<span class="cell-sub">${escapeHtml(s.hora)}</span>` : ''}</td>
        <td>
          <strong>${escapeHtml(s.cliente)}</strong>
          <span class="cell-sub">${escapeHtml(s.detalle)}</span>
        </td>
        <td>${escapeHtml(s.medioPago)}</td>
        <td class="cell-mono"><strong>${escapeHtml(formatARS(s.total))}</strong></td>
        <td>
          <div class="cell-actions">
            <button type="button" class="action-link" data-history-action="pdf" data-id="${escapeHtml(s.id)}">PDF</button>
            <button type="button" class="action-link action-link--danger" data-history-action="annul" data-id="${escapeHtml(s.id)}">Anular</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Comprobante</th>
            <th>Fecha</th>
            <th>Cliente y detalle</th>
            <th>Pago</th>
            <th>Total</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function refreshHistoryTableOnly() {
  const container = document.getElementById('history-table-container');
  if (!container) return;
  container.innerHTML = buildHistoryTableMarkup(getFilteredHistory());
}

function renderHistorialMode() {
  const rubro = getCurrentRubro();
  const totalAmount = rubro.sales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
  const avgTicket = rubro.sales.length ? Math.round(totalAmount / rubro.sales.length) : 0;
  const filtered = getFilteredHistory();

  dom.modeContent.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div class="history-kpis">
        <div class="kpi-card">
          <p class="kpi-card__label">Comprobantes emitidos</p>
          <p class="kpi-card__value" id="history-kpi-count">${rubro.sales.length}</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-card__label">Total facturado</p>
          <p class="kpi-card__value" id="history-kpi-total">${escapeHtml(formatARS(totalAmount))}</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-card__label">Ticket promedio</p>
          <p class="kpi-card__value" id="history-kpi-avg">${escapeHtml(formatARS(avgTicket))}</p>
        </div>
      </div>

      <section class="panel-box">
        <div class="panel-box__head">
          <input
            type="search"
            id="history-search"
            class="field__input"
            style="max-width: 300px;"
            placeholder="Buscá por número, cliente o artículo..."
            value="${escapeHtml(uiState.historySearch)}"
            aria-label="Buscar en historial de comprobantes"
          />
          <span class="cell-mono">${filtered.length} comprobante${filtered.length === 1 ? '' : 's'}</span>
        </div>

        <div id="history-table-container">
          ${buildHistoryTableMarkup(filtered)}
        </div>
      </section>
    </div>
  `;

  animateNumericValue(document.getElementById('history-kpi-count'), 0, rubro.sales.length, { format: 'integer', duration: 420 });
  animateNumericValue(document.getElementById('history-kpi-total'), 0, totalAmount, { format: 'currency', duration: 480 });
  animateNumericValue(document.getElementById('history-kpi-avg'), 0, avgTicket, { format: 'currency', duration: 480 });

  document.getElementById('history-search').addEventListener('input', (e) => {
    uiState.historySearch = e.target.value;
    refreshHistoryTableOnly();
  });
}

function restoreStockFromSale(rubro, sale) {
  let restoredUnits = 0;

  if (Array.isArray(sale.items) && sale.items.length > 0) {
    sale.items.forEach((item) => {
      const product = rubro.products.find(
        (p) => p.id === item.productId || (item.sku && p.sku.toLowerCase() === item.sku.toLowerCase())
      );
      if (product && item.cantidad > 0) {
        product.stock += Number(item.cantidad);
        restoredUnits += Number(item.cantidad);
      }
    });
    return restoredUnits;
  }

  const pattern = /([^,]+?)\s*\(x(\d+)\)/gi;
  let match;
  while ((match = pattern.exec(sale.detalle || '')) !== null) {
    const label = match[1].trim().toLowerCase();
    const qty = parseInt(match[2], 10) || 0;
    if (!label || qty <= 0) continue;
    const product = rubro.products.find(
      (p) => p.nombre.toLowerCase().includes(label) || label.includes(p.nombre.toLowerCase())
    );
    if (product) {
      product.stock += qty;
      restoredUnits += qty;
    }
  }
  return restoredUnits;
}

/* ==========================================================================
   Modo 4: Importar / Exportar Archivos
   ========================================================================== */

/**
 * Procesa e incorpora registros CSV/JSON importados en el inventario del POS.
 *
 * Precondiciones:
 * - `records` es un arreglo de objetos con claves normalizadas devuelto por `importRecordsFromFile`.
 *
 * Postcondiciones:
 * - Actualiza o agrega artículos en el rubro activo, guarda en localStorage y retorna un resumen
 *   con cantidades y muestra de filas procesadas para previsualización inmediata.
 */
function mergeImportedCatalog(records) {
  const rubro = getCurrentRubro();
  let added = 0;
  let updated = 0;
  const previewRows = [];

  records.forEach((rec, index) => {
    const nombre = String(rec.nombre || rec.articulo || rec.producto || rec.descripcion || '').trim();
    const rawSku = String(rec.sku || rec.codigo || '').trim().toUpperCase();
    if (!nombre && !rawSku) return;

    const sku = rawSku || `IMP-${String(rubro.products.length + index + 1).padStart(3, '0')}`;
    const categoria = String(rec.categoria || rec.rubro || 'General').trim() || 'General';
    const proveedor = String(rec.proveedor || 'Importado desde archivo').trim();
    const precio = Math.max(0, Math.round(parseNumericInput(rec.precio ?? rec.precio_venta, 0)));
    const costo = Math.max(0, Math.round(parseNumericInput(rec.costo, Math.round(precio * 0.65))));
    const stock = Math.max(0, Math.round(parseNumericInput(rec.stock ?? rec.cantidad ?? rec.existencia, 0)));
    const minimo = Math.max(0, Math.round(parseNumericInput(rec.minimo ?? rec.stock_minimo, 5)));

    if (!rubro.categories.includes(categoria)) {
      rubro.categories.push(categoria);
    }

    const existing = rubro.products.find((p) => p.sku.toLowerCase() === sku.toLowerCase());
    if (existing) {
      if (nombre) existing.nombre = nombre;
      existing.categoria = categoria;
      existing.proveedor = proveedor;
      if (precio > 0) existing.precio = precio;
      if (costo > 0) existing.costo = costo;
      existing.stock = stock;
      existing.minimo = minimo;
      updated += 1;
      previewRows.push({ action: 'Actualizado', sku, nombre: existing.nombre, precio: existing.precio, stock });
    } else {
      const created = {
        id: generateNextId(rubro.products, 'PRD', 700),
        sku,
        nombre: nombre || `Artículo ${sku}`,
        categoria,
        proveedor,
        precio,
        costo,
        stock,
        minimo
      };
      rubro.products.unshift(created);
      added += 1;
      previewRows.push({ action: 'Nuevo', sku, nombre: created.nombre, precio: created.precio, stock });
    }
  });

  if (added > 0 || updated > 0) {
    persistState();
  }

  return { added, updated, previewRows: previewRows.slice(0, 6) };
}

function renderArchivosMode() {
  const rubro = getCurrentRubro();
  const preview = uiState.lastImportPreview;

  const previewHtml = preview
    ? `
      <div class="import-preview">
        <strong>Última importación (${escapeHtml(preview.format)} · ${escapeHtml(preview.filename)}):</strong>
        ${preview.added} artículos nuevos, ${preview.updated} actualizados.
        ${
          preview.previewRows.length
            ? `
          <div class="import-preview__list">
            ${preview.previewRows
              .map(
                (row) =>
                  `<span>[${escapeHtml(row.action)}] ${escapeHtml(row.sku)} · ${escapeHtml(row.nombre)} · ${escapeHtml(formatARS(row.precio))} · Stock ${row.stock}</span>`
              )
              .join('')}
          </div>
        `
            : ''
        }
      </div>
    `
    : '';

  dom.modeContent.innerHTML = `
    <div class="transfer-grid">
      <section class="panel-box" aria-labelledby="pos-import-title">
        <div class="panel-box__head">
          <h3 id="pos-import-title" class="panel-box__title">Importar catálogo masivo (CSV / JSON)</h3>
          <div class="toolbar-group">
            <button type="button" id="pos-tpl-csv" class="action-link">Plantilla CSV</button>
            <button type="button" id="pos-tpl-json" class="action-link">Plantilla JSON</button>
          </div>
        </div>

        <p style="font-size: 0.875rem; color: #cbd5e1; margin-bottom: 0.85rem;">
          Cargá listas de precios o existencias desde Excel (CSV) o JSON. Los SKU repetidos se actualizan y los nuevos se incorporan al mostrador al instante.
        </p>

        <div id="pos-dropzone" class="dropzone" tabindex="0" role="button" aria-label="Arrastrar o elegir archivo CSV o JSON">
          <p style="font-weight: 600; color: #f8fafc;">Arrastrá tu archivo .csv o .json acá, o hacé clic para seleccionarlo</p>
          <p style="font-size: 0.8125rem; color: #94a3b8; margin-top: 0.25rem;">
            Columnas aceptadas: sku, nombre, categoria, precio, costo, stock, minimo, proveedor
          </p>
          <input id="pos-import-file" type="file" accept=".csv,.json,.txt" hidden />
        </div>

        <div id="pos-import-error" class="form-error" hidden></div>
        ${previewHtml}
      </section>

      <section class="panel-box" aria-labelledby="pos-export-title">
        <div class="panel-box__head">
          <h3 id="pos-export-title" class="panel-box__title">Exportar datos en el formato que elijas</h3>
          <span class="cell-mono">Descarga inmediata</span>
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.7rem;">
          <div class="export-row">
            <div>
              <strong>Stock e inventario actual</strong>
              <span class="cell-sub">${rubro.products.length} artículos en ${escapeHtml(rubro.businessName)}</span>
            </div>
            <div class="toolbar-group">
              <button type="button" class="action-link" data-export-dataset="stock" data-export-format="csv">CSV</button>
              <button type="button" class="action-link" data-export-dataset="stock" data-export-format="xls">Excel .xls</button>
              <button type="button" class="action-link" data-export-dataset="stock" data-export-format="json">JSON</button>
              <button type="button" class="action-link" data-export-dataset="stock" data-export-format="pdf">PDF</button>
            </div>
          </div>

          <div class="export-row">
            <div>
              <strong>Historial de comprobantes y ventas</strong>
              <span class="cell-sub">${rubro.sales.length} operaciones registradas</span>
            </div>
            <div class="toolbar-group">
              <button type="button" class="action-link" data-export-dataset="ventas" data-export-format="csv">CSV</button>
              <button type="button" class="action-link" data-export-dataset="ventas" data-export-format="xls">Excel .xls</button>
              <button type="button" class="action-link" data-export-dataset="ventas" data-export-format="json">JSON</button>
              <button type="button" class="action-link" data-export-dataset="ventas" data-export-format="pdf">PDF</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  const dropzone = document.getElementById('pos-dropzone');
  const fileInput = document.getElementById('pos-import-file');
  const errorBox = document.getElementById('pos-import-error');

  document.getElementById('pos-tpl-csv').addEventListener('click', () => {
    downloadImportTemplate('csv');
    showToast('Plantilla CSV descargada.');
  });
  document.getElementById('pos-tpl-json').addEventListener('click', () => {
    downloadImportTemplate('json');
    showToast('Plantilla JSON descargada.');
  });

  const handleFile = async (file) => {
    errorBox.hidden = true;
    try {
      const { records, format } = await importRecordsFromFile(file);
      const result = mergeImportedCatalog(records);
      uiState.lastImportPreview = {
        filename: file.name,
        format,
        added: result.added,
        updated: result.updated,
        previewRows: result.previewRows
      };
      updateWindowChrome();
      renderArchivosMode();
      showToast(`Importación ${format}: ${result.added} nuevos, ${result.updated} actualizados.`);
    } catch (err) {
      errorBox.textContent = err.message || 'No se pudo procesar el archivo.';
      errorBox.hidden = false;
    }
  };

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-dragover');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('is-dragover');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
      fileInput.value = '';
    }
  });
}

function handleExportDataset(dataset, format) {
  const rubro = getCurrentRubro();
  const dateStr = formatTodayIso();

  if (dataset === 'stock') {
    const rows = rubro.products;
    const filename = `pos-stock-${rubro.id}-${dateStr}`;
    const columns = [
      { key: 'sku', label: 'SKU', widthRatio: 0.9 },
      { key: 'nombre', label: 'Artículo', widthRatio: 2.3 },
      { key: 'categoria', label: 'Categoría', widthRatio: 1.1 },
      { key: 'precio', label: 'Precio', numeric: true, widthRatio: 1, format: (v) => formatARS(v) },
      { key: 'costo', label: 'Costo', numeric: true, widthRatio: 1, format: (v) => formatARS(v) },
      { key: 'stock', label: 'Stock', numeric: true, widthRatio: 0.65 },
      { key: 'minimo', label: 'Mínimo', numeric: true, widthRatio: 0.65 }
    ];

    if (format === 'csv') exportToCsv(rows, columns, filename);
    else if (format === 'xls') exportToExcel(rows, columns, filename, 'Stock');
    else if (format === 'json') exportToJson(rows, filename);
    else if (format === 'pdf') {
      const totalVal = rows.reduce((acc, p) => acc + p.precio * p.stock, 0);
      exportToPdf({
        title: `Stock POS - ${rubro.businessName}`,
        subtitle: `Rubro: ${rubro.label} | Fecha: ${dateStr}`,
        rows,
        columns,
        filename,
        summaryLines: [
          `Artículos en catálogo: ${rows.length}`,
          `Valorización total: ${formatARS(totalVal)}`
        ]
      });
    }
    showToast(`Stock exportado en formato ${format.toUpperCase()}.`);
    return;
  }

  if (dataset === 'ventas') {
    const rows = rubro.sales;
    const filename = `pos-ventas-${rubro.id}-${dateStr}`;
    const columns = [
      { key: 'id', label: 'Comprobante', widthRatio: 0.95 },
      { key: 'fecha', label: 'Fecha', widthRatio: 0.9 },
      { key: 'cliente', label: 'Cliente', widthRatio: 1.5 },
      { key: 'detalle', label: 'Detalle', widthRatio: 2.1 },
      { key: 'medioPago', label: 'Medio de pago', widthRatio: 1.1 },
      { key: 'total', label: 'Total', numeric: true, widthRatio: 1, format: (v) => formatARS(v) }
    ];

    if (format === 'csv') exportToCsv(rows, columns, filename);
    else if (format === 'xls') exportToExcel(rows, columns, filename, 'Ventas');
    else if (format === 'json') exportToJson(rows, filename);
    else if (format === 'pdf') {
      const sum = rows.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
      exportToPdf({
        title: `Historial de Ventas - ${rubro.businessName}`,
        subtitle: `Rubro: ${rubro.label} | Fecha: ${dateStr}`,
        rows,
        columns,
        filename,
        summaryLines: [
          `Comprobantes emitidos: ${rows.length}`,
          `Facturación acumulada: ${formatARS(sum)}`
        ]
      });
    }
    showToast(`Ventas exportadas en formato ${format.toUpperCase()}.`);
  }
}

/* ==========================================================================
   Modal de confirmación accesible
   ========================================================================== */

function closeModal() {
  dom.modalRoot.innerHTML = '';
  dom.modalRoot.hidden = true;
}

function openConfirmModal(title, message, confirmLabel, onConfirm) {
  dom.modalRoot.innerHTML = `
    <div class="demo-modal-backdrop" id="app-modal-backdrop">
      <div class="demo-modal" role="dialog" aria-modal="true" aria-labelledby="app-modal-title">
        <div class="demo-modal__head">
          <h3 id="app-modal-title" style="font-size: 1.1rem; color: #f8fafc; font-weight: 600;">${escapeHtml(title)}</h3>
          <button type="button" class="action-link" data-modal-close>Cerrar</button>
        </div>
        <p style="font-size: 0.9375rem; color: #cbd5e1;">${escapeHtml(message)}</p>
        <div class="demo-modal__foot">
          <button type="button" class="btn btn--ghost-dark btn--sm" data-modal-close>Cancelar</button>
          <button type="button" id="app-modal-confirm" class="btn btn--dark btn--sm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>
  `;
  dom.modalRoot.hidden = false;

  const backdrop = document.getElementById('app-modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });

  const confirmBtn = document.getElementById('app-modal-confirm');
  confirmBtn.focus();
  confirmBtn.addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

/* ==========================================================================
   Renderizado de modo activo, delegación de eventos y atajos de teclado
   ========================================================================== */

function renderActiveMode(animate = false) {
  updateWindowChrome();
  if (uiState.activeMode === 'mostrador') renderMostradorMode();
  else if (uiState.activeMode === 'abm') renderAbmMode();
  else if (uiState.activeMode === 'historial') renderHistorialMode();
  else if (uiState.activeMode === 'archivos') renderArchivosMode();
  if (animate) {
    triggerViewAnimate(dom.modeContent);
  }
}

function switchMode(mode) {
  uiState.activeMode = mode;
  renderActiveMode(true);
}

function handleModeContentClick(event) {
  const rubro = getCurrentRubro();

  const posCard = event.target.closest('[data-pos-add]');
  if (posCard) {
    if (!posCard.classList.contains('is-out')) {
      posCard.classList.remove('is-clicked');
      void posCard.offsetWidth;
      posCard.classList.add('is-clicked');
      setTimeout(() => posCard.classList.remove('is-clicked'), 420);
    }
    addProductToTicket(posCard.dataset.posAdd);
    return;
  }

  const abmBtn = event.target.closest('[data-abm-action]');
  if (abmBtn) {
    const action = abmBtn.dataset.abmAction;
    const id = abmBtn.dataset.id;
    const product = rubro.products.find((p) => p.id === id);
    if (!product) return;

    if (action === 'step') {
      const delta = parseInt(abmBtn.dataset.delta, 10) || 0;
      const next = Math.max(0, product.stock + delta);
      if (next === product.stock) return;
      product.stock = next;
      uiState.flashAbmProductIds.add(product.id);
      persistState();
      updateWindowChrome();
      renderTicketPane();
      refreshAbmTableOnly();
      showToast(`Stock de ${product.sku} actualizado a ${product.stock} u.`);
      return;
    }

    if (action === 'edit') {
      uiState.editingProductId = id;
      renderAbmMode();
      const skuField = document.getElementById('abm-sku');
      if (skuField) skuField.focus();
      return;
    }

    if (action === 'delete') {
      openConfirmModal(
        'Eliminar artículo',
        `¿Confirmás eliminar "${product.nombre}" (${product.sku}) del catálogo?`,
        'Eliminar artículo',
        () => {
          rubro.products = rubro.products.filter((p) => p.id !== id);
          if (uiState.editingProductId === id) uiState.editingProductId = null;
          persistState();
          renderTicketPane();
          renderActiveMode();
          showToast(`Artículo ${product.sku} eliminado.`);
        }
      );
      return;
    }
  }

  const histBtn = event.target.closest('[data-history-action]');
  if (histBtn) {
    const action = histBtn.dataset.historyAction;
    const id = histBtn.dataset.id;
    const sale = rubro.sales.find((s) => s.id === id);
    if (!sale) return;

    if (action === 'pdf') {
      exportSaleReceiptPdf(sale, rubro);
      showToast(`Comprobante ${sale.id} descargado en PDF.`);
      return;
    }

    if (action === 'annul') {
      openConfirmModal(
        'Anular comprobante',
        `¿Confirmás anular el comprobante ${sale.id} por ${formatARS(sale.total)}? Si los artículos coinciden con el catálogo, se repondrá el stock.`,
        'Anular comprobante',
        () => {
          const restored = restoreStockFromSale(rubro, sale);
          rubro.sales = rubro.sales.filter((s) => s.id !== id);
          persistState();
          renderTicketPane();
          renderActiveMode();
          showToast(
            restored > 0
              ? `Comprobante ${sale.id} anulado. Se repusieron ${restored} u. al stock.`
              : `Comprobante ${sale.id} anulado del historial.`
          );
        }
      );
      return;
    }
  }

  const exportBtn = event.target.closest('[data-export-dataset]');
  if (exportBtn) {
    handleExportDataset(exportBtn.dataset.exportDataset, exportBtn.dataset.exportFormat);
  }
}

function handleTicketListClick(event) {
  const btn = event.target.closest('[data-ticket-action]');
  if (!btn) return;

  const action = btn.dataset.ticketAction;
  const id = btn.dataset.id;
  const rubro = getCurrentRubro();
  const item = uiState.ticket.items.find((line) => line.productId === id);
  if (!item) return;

  if (action === 'remove') {
    uiState.ticket.items = uiState.ticket.items.filter((line) => line.productId !== id);
    renderTicketPane();
    return;
  }

  if (action === 'dec') {
    if (item.cantidad <= 1) {
      uiState.ticket.items = uiState.ticket.items.filter((line) => line.productId !== id);
    } else {
      item.cantidad -= 1;
      uiState.lastTicketProductId = id;
      uiState.lastTicketActionType = 'updated';
    }
    renderTicketPane();
    return;
  }

  if (action === 'inc') {
    const product = rubro.products.find((p) => p.id === id);
    if (product && item.cantidad + 1 > product.stock) {
      showToast(`Stock máximo disponible para ${product.sku}: ${product.stock} u.`);
      return;
    }
    item.cantidad += 1;
    uiState.lastTicketProductId = id;
    uiState.lastTicketActionType = 'updated';
    renderTicketPane();
  }
}

/**
 * Maneja los atajos de teclado operativos de la aplicación de escritorio.
 *
 * Precondiciones:
 * - `event` es un evento `KeyboardEvent` capturado a nivel de documento.
 *
 * Postcondiciones:
 * - Ejecuta `Ctrl+K` (buscar), `F2` (nuevo ticket), `F4` (alta artículo) o `Escape` (cerrar modal / cancelar).
 */
function handleKeyboardShortcuts(event) {
  const key = event.key;

  if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!dom.modalRoot.hidden) closeModal();
    if (uiState.activeMode !== 'mostrador') {
      switchMode('mostrador');
    }
    const search = document.getElementById('pos-search');
    if (search) {
      search.focus();
      search.select();
    }
    return;
  }

  if (key === 'F2') {
    event.preventDefault();
    if (!dom.modalRoot.hidden) closeModal();
    clearTicket(false);
    if (uiState.activeMode !== 'mostrador') {
      switchMode('mostrador');
    }
    const search = document.getElementById('pos-search');
    if (search) search.focus();
    return;
  }

  if (key === 'F4') {
    event.preventDefault();
    if (!dom.modalRoot.hidden) closeModal();
    uiState.editingProductId = null;
    switchMode('abm');
    const skuInput = document.getElementById('abm-sku');
    if (skuInput) skuInput.focus();
    return;
  }

  if (key === 'Escape') {
    if (!dom.modalRoot.hidden) {
      closeModal();
      return;
    }
    if (uiState.activeMode === 'abm' && uiState.editingProductId) {
      uiState.editingProductId = null;
      renderAbmMode();
      showToast('Edición cancelada.');
    }
  }
}

/**
 * Inicializa la Aplicación de Gestión Operativa / POS y enlaza todos sus controles.
 *
 * Precondiciones:
 * - El documento `demos/gestion-app.html` está cargado en el navegador.
 *
 * Postcondiciones:
 * - Recupera el estado persistido, hidrata los enlaces de WhatsApp, renderiza el mostrador
 *   y el ticket activo, y activa todos los atajos de teclado operativos.
 */
function init() {
  appState = ensureValidState(loadDemoState(STORAGE_KEY, createInitialState));
  hydrateStaticWhatsAppLinks();

  dom.modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      switchMode(tab.dataset.mode);
    });
  });

  dom.rubroSelect.addEventListener('change', (e) => {
    const nextRubro = e.target.value;
    if (!RUBRO_PRESETS[nextRubro]) return;
    appState.activeRubro = nextRubro;
    uiState.posSearch = '';
    uiState.posCategory = 'Todas';
    uiState.abmSearch = '';
    uiState.editingProductId = null;
    uiState.historySearch = '';
    uiState.lastImportPreview = null;
    clearTicket(true);
    persistState();
    renderActiveMode(true);
    showToast(`Rubro cambiado a ${getCurrentRubro().label}.`);
  });

  dom.resetBtn.addEventListener('click', () => {
    openConfirmModal(
      'Restaurar datos de demostración',
      'Se restablecerán el catálogo, stock e historial de comprobantes iniciales en todos los rubros.',
      'Restaurar datos',
      () => {
        const currentRubroId = appState.activeRubro;
        appState = resetDemoState(STORAGE_KEY, createInitialState);
        appState.activeRubro = currentRubroId;
        uiState.posSearch = '';
        uiState.posCategory = 'Todas';
        uiState.abmSearch = '';
        uiState.editingProductId = null;
        uiState.historySearch = '';
        uiState.lastImportPreview = null;
        clearTicket(true);
        persistState();
        renderActiveMode(true);
        showToast('Datos de demostración restaurados.');
      }
    );
  });

  dom.ticketClearBtn.addEventListener('click', () => clearTicket(false));

  dom.ticketClient.addEventListener('change', (e) => {
    uiState.ticket.cliente = e.target.value;
  });

  dom.ticketPayment.addEventListener('change', (e) => {
    uiState.ticket.medioPago = e.target.value;
  });

  dom.ticketDiscount.addEventListener('input', (e) => {
    const val = Math.min(100, Math.max(0, Math.round(parseNumericInput(e.target.value, 0))));
    uiState.ticket.descuentoPct = val;
    renderTicketPane();
  });

  dom.ticketConfirmPdfBtn.addEventListener('click', () => confirmActiveTicket(true));
  dom.ticketConfirmBtn.addEventListener('click', () => confirmActiveTicket(false));

  dom.ticketItemsList.addEventListener('click', handleTicketListClick);
  dom.modeContent.addEventListener('click', handleModeContentClick);
  document.addEventListener('keydown', handleKeyboardShortcuts);

  populateTicketControls();
  renderTicketPane();
  renderActiveMode(false);
}

init();
