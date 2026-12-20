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

const STORAGE_KEY = 'gestion_web';
const PAYMENT_METHODS = [
  'Efectivo',
  'Transferencia',
  'Tarjeta débito',
  'Tarjeta crédito',
  'Cuenta corriente'
];

const uiState = {
  activeModule: 'resumen',
  stockSearch: '',
  stockCategory: 'Todas',
  stockOnlyLow: false,
  salesSearch: '',
  salesPayment: 'Todos',
  contactsSearch: '',
  contactsType: 'Todos',
  flashProductIds: new Set(),
  flashSaleIds: new Set(),
  flashContactIds: new Set(),
  flashResumenKpi: false,
  saleDraft: {
    cliente: 'Consumidor Final',
    productId: '',
    cantidad: 1,
    medioPago: 'Efectivo'
  }
};

let appState = null;
let toastTimer = null;

const dom = {
  rubroSelect: document.getElementById('web-rubro-select'),
  resetBtn: document.getElementById('web-reset-btn'),
  whatsappCta: document.getElementById('web-whatsapp-cta'),
  businessName: document.getElementById('web-business-name'),
  rubroLabel: document.getElementById('web-rubro-label'),
  unitNote: document.getElementById('web-unit-note'),
  navButtons: Array.from(document.querySelectorAll('.workspace-nav__btn')),
  navCountResumen: document.getElementById('nav-count-resumen'),
  navCountStock: document.getElementById('nav-count-stock'),
  navCountVentas: document.getElementById('nav-count-ventas'),
  navCountContactos: document.getElementById('nav-count-contactos'),
  main: document.getElementById('workspace-main'),
  modalRoot: document.getElementById('web-modal-root'),
  toast: document.getElementById('web-toast')
};

/**
 * Construye el estado inicial completo con los tres rubros preconfigurados.
 *
 * Precondiciones:
 * - `RUBRO_PRESETS` expone las claves `ferreteria`, `indumentaria` y `distribuidora`.
 *
 * Postcondiciones:
 * - Devuelve un objeto mutable e independiente listo para persistencia local.
 */
function createInitialState() {
  const rubros = {};
  Object.keys(RUBRO_PRESETS).forEach((key) => {
    rubros[key] = cloneRubroPreset(key);
  });

  return {
    activeRubro: 'ferreteria',
    rubros
  };
}

/**
 * Valida y normaliza un estado recuperado de almacenamiento local.
 *
 * Precondiciones:
 * - `candidate` es el objeto deserializado desde `loadDemoState`.
 *
 * Postcondiciones:
 * - Devuelve un estado garantizado con rubro activo válido y los tres rubros inicializados.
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
  return { activeRubro, rubros };
}

function getCurrentRubro() {
  return appState.rubros[appState.activeRubro];
}

function persistState() {
  saveDemoState(STORAGE_KEY, appState);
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
    return { label: 'Bajo mínimo', className: 'pill-status--warn' };
  }
  return { label: 'Óptimo', className: 'pill-status--ok' };
}

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 3400);
}

function triggerViewAnimate(element) {
  if (!element) return;
  element.classList.remove('view-animate');
  void element.offsetWidth;
  element.classList.add('view-animate');
}

function syncWhatsAppLink() {
  const rubro = getCurrentRubro();
  const msg = `Hola TALVEN, probé el Sistema de Gestión Web en el rubro ${rubro.label} y quiero evaluar cómo adaptarlo a mi negocio.`;
  dom.whatsappCta.setAttribute('data-whatsapp-message', msg);
  dom.whatsappCta.setAttribute('href', buildWhatsAppUrl(msg));
}

function updateSidebarChrome() {
  const rubro = getCurrentRubro();
  const lowCount = rubro.products.filter((p) => p.stock <= p.minimo).length;

  dom.rubroSelect.value = appState.activeRubro;
  dom.businessName.textContent = rubro.businessName;
  dom.rubroLabel.textContent = rubro.label;
  dom.unitNote.textContent = `Unidad base del rubro: ${rubro.unitLabel}`;

  dom.navCountResumen.textContent = lowCount > 0 ? `${lowCount} alerta${lowCount === 1 ? '' : 's'}` : 'OK';
  dom.navCountStock.textContent = String(rubro.products.length);
  dom.navCountVentas.textContent = String(rubro.sales.length);
  dom.navCountContactos.textContent = String(rubro.contacts.length);

  dom.navButtons.forEach((btn) => {
    const isActive = btn.dataset.module === uiState.activeModule;
    btn.classList.toggle('is-active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  syncWhatsAppLink();
}

/**
 * Calcula las métricas clave del rubro activo para KPIs y gráficos.
 *
 * Precondiciones:
 * - `rubro` contiene los arreglos `products`, `sales` y `contacts`.
 *
 * Postcondiciones:
 * - Devuelve un objeto con totales de facturación, valorización de inventario,
 *   artículos a reponer, conteos de contactos y desglose por categoría.
 */
function computeMetrics(rubro) {
  const totalSales = rubro.sales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
  const inventoryValue = rubro.products.reduce(
    (acc, p) => acc + (Number(p.precio) || 0) * Math.max(0, Number(p.stock) || 0),
    0
  );
  const inventoryCost = rubro.products.reduce(
    (acc, p) => acc + (Number(p.costo) || 0) * Math.max(0, Number(p.stock) || 0),
    0
  );
  const totalUnits = rubro.products.reduce((acc, p) => acc + Math.max(0, Number(p.stock) || 0), 0);
  const lowStockItems = rubro.products.filter((p) => p.stock <= p.minimo);
  const clientsCount = rubro.contacts.filter((c) => c.tipo === 'Cliente').length;
  const suppliersCount = rubro.contacts.filter((c) => c.tipo === 'Proveedor').length;

  const byCategoryMap = new Map();
  rubro.products.forEach((p) => {
    const cat = p.categoria || 'General';
    const current = byCategoryMap.get(cat) || { categoria: cat, value: 0, count: 0, units: 0 };
    current.value += (Number(p.precio) || 0) * Math.max(0, Number(p.stock) || 0);
    current.count += 1;
    current.units += Math.max(0, Number(p.stock) || 0);
    byCategoryMap.set(cat, current);
  });

  const byCategory = Array.from(byCategoryMap.values()).sort((a, b) => b.value - a.value);

  return {
    totalSales,
    inventoryValue,
    inventoryCost,
    totalUnits,
    lowStockItems,
    clientsCount,
    suppliersCount,
    byCategory
  };
}

/**
 * Genera un gráfico SVG horizontal con la valorización de inventario por categoría.
 *
 * Precondiciones:
 * - `byCategory` es un arreglo de `{ categoria, value, count, units }` ordenado por valor.
 *
 * Postcondiciones:
 * - Devuelve el marcado SVG listo para incrustar sin librerías externas.
 */
function buildCategoryChartSvg(byCategory) {
  if (!byCategory.length) {
    return '<p class="empty-state">Todavía no hay artículos cargados para graficar.</p>';
  }

  const maxValue = Math.max(...byCategory.map((item) => item.value), 1);
  const rowHeight = 46;
  const topPad = 12;
  const chartHeight = topPad + byCategory.length * rowHeight + 8;
  const labelWidth = 132;
  const barMaxWidth = 310;
  const valueStartX = labelWidth + barMaxWidth + 16;

  const rowsMarkup = byCategory
    .map((item, idx) => {
      const y = topPad + idx * rowHeight;
      const barWidth = Math.max(4, Math.round((item.value / maxValue) * barMaxWidth));
      const fill = idx === 0 ? '#0d2630' : idx % 2 === 1 ? '#1c4454' : '#a89674';
      const shortCat = item.categoria.length > 18 ? `${item.categoria.slice(0, 17)}.` : item.categoria;

      return `
        <g transform="translate(0, ${y})">
          <text x="0" y="16" fill="#11232b" font-family="Inter, sans-serif" font-size="12.5" font-weight="500">${escapeHtml(shortCat)}</text>
          <text x="0" y="31" fill="#596970" font-family="IBM Plex Mono, monospace" font-size="10.5">${item.count} SKU · ${item.units} u.</text>
          <rect x="${labelWidth}" y="8" width="${barMaxWidth}" height="16" rx="3" fill="#eae5d9" />
          <rect class="chart-bar-animate" style="animation-delay: ${idx * 75}ms" x="${labelWidth}" y="8" width="${barWidth}" height="16" rx="3" fill="${fill}" />
          <text x="${valueStartX}" y="20" fill="#11232b" font-family="IBM Plex Mono, monospace" font-size="12" font-weight="500">${escapeHtml(formatARS(item.value))}</text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-container">
      <svg
        class="chart-svg"
        viewBox="0 0 600 ${chartHeight}"
        role="img"
        aria-label="Valorización de inventario por categoría"
      >
        ${rowsMarkup}
      </svg>
    </div>
  `;
}

/* ==========================================================================
   Módulo 1: Resumen y Reportes
   ========================================================================== */

function renderResumenModule() {
  const rubro = getCurrentRubro();
  const metrics = computeMetrics(rubro);

  const lowStockRows = metrics.lowStockItems
    .map((product) => {
      const status = getProductStatus(product);
      const flashClass = uiState.flashProductIds.has(product.id) ? ' class="row-flash"' : '';
      return `
        <tr${flashClass}>
          <td class="cell-mono">${escapeHtml(product.sku)}</td>
          <td>
            <strong>${escapeHtml(product.nombre)}</strong>
            <span class="cell-sub">${escapeHtml(product.categoria)} · ${escapeHtml(product.proveedor || 'Sin proveedor')}</span>
          </td>
          <td class="cell-mono">${product.stock} / mín. ${product.minimo}</td>
          <td><span class="pill-status ${status.className}">${status.label}</span></td>
          <td>
            <button type="button" class="action-link" data-action="restock-10" data-id="${escapeHtml(product.id)}">
              Reponer +10
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  const recentSalesRows = rubro.sales
    .slice(0, 5)
    .map(
      (sale) => `
      <tr${uiState.flashSaleIds.has(sale.id) ? ' class="row-flash"' : ''}>
        <td class="cell-mono">${escapeHtml(sale.id)}</td>
        <td class="cell-mono">${escapeHtml(sale.fecha)}</td>
        <td>${escapeHtml(sale.cliente)}</td>
        <td>${escapeHtml(sale.detalle)}</td>
        <td>${escapeHtml(sale.medioPago)}</td>
        <td class="cell-mono"><strong>${escapeHtml(formatARS(sale.total))}</strong></td>
      </tr>
    `
    )
    .join('');

  const flashKpiClass = uiState.flashResumenKpi ? ' row-flash' : '';
  uiState.flashProductIds.clear();
  uiState.flashSaleIds.clear();
  uiState.flashResumenKpi = false;

  dom.main.innerHTML = `
    <header class="workspace-header">
      <div>
        <h2 class="workspace-header__title">Resumen y Reportes</h2>
        <p class="workspace-header__sub">
          ${escapeHtml(rubro.businessName)} · Estado operativo actualizado al ${escapeHtml(formatTodayIso())}
        </p>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn--ghost-dark btn--sm" data-action="go-new-product">
          Nuevo artículo
        </button>
        <button type="button" class="btn btn--dark btn--sm" data-action="go-new-sale">
          Registrar venta
        </button>
      </div>
    </header>

    <section class="kpi-grid" aria-label="Indicadores principales">
      <article class="kpi-card">
        <p class="kpi-card__label">Facturación registrada</p>
        <p class="kpi-card__value">${escapeHtml(formatARS(metrics.totalSales))}</p>
        <p class="kpi-card__note">${rubro.sales.length} operaciones en historial</p>
      </article>

      <article class="kpi-card${flashKpiClass}">
        <p class="kpi-card__label">Valorización de inventario</p>
        <p class="kpi-card__value">${escapeHtml(formatARS(metrics.inventoryValue))}</p>
        <p class="kpi-card__note">Costo: ${escapeHtml(formatARS(metrics.inventoryCost))} · ${metrics.totalUnits} u.</p>
      </article>

      <article class="kpi-card${flashKpiClass}">
        <p class="kpi-card__label">Artículos a reponer</p>
        <p class="kpi-card__value">${metrics.lowStockItems.length}</p>
        <p class="kpi-card__note">${
          metrics.lowStockItems.length > 0
            ? `De ${rubro.products.length} artículos activos`
            : 'Todo el stock por encima del mínimo'
        }</p>
      </article>

      <article class="kpi-card">
        <p class="kpi-card__label">Clientes y proveedores</p>
        <p class="kpi-card__value">${rubro.contacts.length}</p>
        <p class="kpi-card__note">${metrics.clientsCount} clientes · ${metrics.suppliersCount} proveedores</p>
      </article>
    </section>

    <div class="overview-grid">
      <section class="panel-box" aria-labelledby="chart-cat-title">
        <div class="panel-box__head">
          <h3 id="chart-cat-title" class="panel-box__title">Valorización por categoría</h3>
          <span class="cell-mono">${metrics.byCategory.length} categorías</span>
        </div>
        ${buildCategoryChartSvg(metrics.byCategory)}
      </section>

      <section class="panel-box" aria-labelledby="low-stock-title">
        <div class="panel-box__head">
          <h3 id="low-stock-title" class="panel-box__title">Artículos bajo stock mínimo</h3>
          <button type="button" class="action-link" data-action="go-low-stock">Ver en inventario</button>
        </div>
        ${
          metrics.lowStockItems.length > 0
            ? `
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Artículo</th>
                  <th>Stock</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>${lowStockRows}</tbody>
            </table>
          </div>
        `
            : '<p class="empty-state">No hay artículos por debajo del stock mínimo. El inventario está cubierto.</p>'
        }
      </section>
    </div>

    <section class="panel-box" aria-labelledby="recent-sales-title">
      <div class="panel-box__head">
        <h3 id="recent-sales-title" class="panel-box__title">Últimos movimientos de venta</h3>
        <button type="button" class="action-link" data-action="go-module" data-target="ventas">Ver historial completo</button>
      </div>
      ${
        rubro.sales.length > 0
          ? `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Comprobante</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Detalle</th>
                <th>Medio de pago</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>${recentSalesRows}</tbody>
          </table>
        </div>
      `
          : '<p class="empty-state">Todavía no hay ventas registradas en este rubro.</p>'
      }
    </section>
  `;
}

/* ==========================================================================
   Módulo 2: Stock e Inventario (ABM + Importar / Exportar)
   ========================================================================== */

function getFilteredProducts() {
  const rubro = getCurrentRubro();
  const query = uiState.stockSearch.trim().toLowerCase();

  return rubro.products.filter((p) => {
    if (uiState.stockCategory !== 'Todas' && p.categoria !== uiState.stockCategory) {
      return false;
    }
    if (uiState.stockOnlyLow && p.stock > p.minimo) {
      return false;
    }
    if (query) {
      const haystack = `${p.sku} ${p.nombre} ${p.categoria} ${p.proveedor || ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function buildStockTableMarkup(products) {
  if (!products.length) {
    uiState.flashProductIds.clear();
    return '<p class="empty-state">No se encontraron artículos con los filtros aplicados.</p>';
  }

  const rows = products
    .map((p) => {
      const status = getProductStatus(p);
      const flashAttr = uiState.flashProductIds.has(p.id) ? ' class="row-flash"' : '';
      return `
        <tr${flashAttr}>
          <td class="cell-mono">${escapeHtml(p.sku)}</td>
          <td>
            <strong>${escapeHtml(p.nombre)}</strong>
            <span class="cell-sub">${escapeHtml(p.proveedor || 'Sin proveedor asignado')}</span>
          </td>
          <td>${escapeHtml(p.categoria)}</td>
          <td class="cell-mono">${escapeHtml(formatARS(p.precio))}</td>
          <td class="cell-mono">${escapeHtml(formatARS(p.costo))}</td>
          <td>
            <div class="stock-stepper">
              <button type="button" class="stock-stepper__btn" data-action="stock-step" data-id="${escapeHtml(p.id)}" data-delta="-1" aria-label="Restar 1 unidad a ${escapeHtml(p.nombre)}">-</button>
              <span class="stock-stepper__val">${p.stock}</span>
              <button type="button" class="stock-stepper__btn" data-action="stock-step" data-id="${escapeHtml(p.id)}" data-delta="1" aria-label="Sumar 1 unidad a ${escapeHtml(p.nombre)}">+</button>
            </div>
            <span class="stock-meta">Mín. ${p.minimo}</span>
          </td>
          <td><span class="pill-status ${status.className}">${status.label}</span></td>
          <td>
            <div class="cell-actions">
              <button type="button" class="action-link" data-action="edit-product" data-id="${escapeHtml(p.id)}">Editar</button>
              <button type="button" class="action-link action-link--danger" data-action="delete-product" data-id="${escapeHtml(p.id)}">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  uiState.flashProductIds.clear();

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Artículo</th>
            <th>Categoría</th>
            <th>Precio</th>
            <th>Costo</th>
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

function refreshStockTableOnly() {
  const container = document.getElementById('stock-table-container');
  const countEl = document.getElementById('stock-result-count');
  if (!container) return;
  const filtered = getFilteredProducts();
  container.innerHTML = buildStockTableMarkup(filtered);
  if (countEl) {
    countEl.textContent = `${filtered.length} de ${getCurrentRubro().products.length} artículos`;
  }
}

function renderStockModule() {
  const rubro = getCurrentRubro();
  const categories = getAllCategories(rubro);
  if (uiState.stockCategory !== 'Todas' && !categories.includes(uiState.stockCategory)) {
    uiState.stockCategory = 'Todas';
  }
  const filtered = getFilteredProducts();

  const categoryOptions = ['Todas', ...categories]
    .map(
      (cat) =>
        `<option value="${escapeHtml(cat)}" ${uiState.stockCategory === cat ? 'selected' : ''}>${escapeHtml(
          cat === 'Todas' ? 'Todas las categorías' : cat
        )}</option>`
    )
    .join('');

  dom.main.innerHTML = `
    <header class="workspace-header">
      <div>
        <h2 class="workspace-header__title">Stock e Inventario</h2>
        <p class="workspace-header__sub">
          Alta, modificación, baja, ajustes rápidos, importación desde CSV/JSON y exportación multiformato.
        </p>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn--ghost-dark btn--sm" data-action="open-import-modal">
          Importar CSV / JSON
        </button>
        <button type="button" class="btn btn--dark btn--sm" data-action="new-product">
          Nuevo artículo
        </button>
      </div>
    </header>

    <section class="panel-box">
      <div class="toolbar-row" style="margin-bottom: 1rem;">
        <div class="toolbar-group" style="flex: 1; min-width: 240px;">
          <input
            type="search"
            id="stock-search-input"
            class="field__input"
            style="max-width: 290px;"
            placeholder="Buscá por SKU, nombre o proveedor..."
            value="${escapeHtml(uiState.stockSearch)}"
            aria-label="Buscar artículos en inventario"
          />
          <select id="stock-cat-select" class="field__select" style="width: auto; min-width: 185px;" aria-label="Filtrar por categoría">
            ${categoryOptions}
          </select>
          <button
            type="button"
            id="stock-low-toggle"
            class="toggle-chip ${uiState.stockOnlyLow ? 'is-active' : ''}"
            aria-pressed="${uiState.stockOnlyLow ? 'true' : 'false'}"
          >
            Solo bajo mínimo
          </button>
        </div>

        <div class="export-bar" aria-label="Exportar inventario">
          <span class="export-bar__label">Exportar:</span>
          <button type="button" class="action-link" data-action="export-stock" data-format="csv">CSV</button>
          <button type="button" class="action-link" data-action="export-stock" data-format="xls">Excel .xls</button>
          <button type="button" class="action-link" data-action="export-stock" data-format="json">JSON</button>
          <button type="button" class="action-link" data-action="export-stock" data-format="pdf">PDF</button>
        </div>
      </div>

      <div class="panel-box__head">
        <h3 class="panel-box__title">Catálogo activo</h3>
        <span id="stock-result-count" class="cell-mono">${filtered.length} de ${rubro.products.length} artículos</span>
      </div>

      <div id="stock-table-container">
        ${buildStockTableMarkup(filtered)}
      </div>
    </section>
  `;

  const searchInput = document.getElementById('stock-search-input');
  const catSelect = document.getElementById('stock-cat-select');
  const lowToggle = document.getElementById('stock-low-toggle');

  searchInput.addEventListener('input', (e) => {
    uiState.stockSearch = e.target.value;
    refreshStockTableOnly();
  });

  catSelect.addEventListener('change', (e) => {
    uiState.stockCategory = e.target.value;
    refreshStockTableOnly();
  });

  lowToggle.addEventListener('click', () => {
    uiState.stockOnlyLow = !uiState.stockOnlyLow;
    lowToggle.classList.toggle('is-active', uiState.stockOnlyLow);
    lowToggle.setAttribute('aria-pressed', String(uiState.stockOnlyLow));
    refreshStockTableOnly();
  });
}

/* ==========================================================================
   Módulo 3: Ventas y Movimientos (ABM)
   ========================================================================== */

function getFilteredSales() {
  const rubro = getCurrentRubro();
  const query = uiState.salesSearch.trim().toLowerCase();

  return rubro.sales.filter((s) => {
    if (uiState.salesPayment !== 'Todos' && s.medioPago !== uiState.salesPayment) {
      return false;
    }
    if (query) {
      const haystack = `${s.id} ${s.fecha} ${s.cliente} ${s.detalle} ${s.medioPago}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function buildSalesTableMarkup(sales) {
  if (!sales.length) {
    uiState.flashSaleIds.clear();
    return '<p class="empty-state">No hay movimientos de venta que coincidan con el filtro.</p>';
  }

  const rows = sales
    .map(
      (s) => `
      <tr${uiState.flashSaleIds.has(s.id) ? ' class="row-flash"' : ''}>
        <td class="cell-mono">${escapeHtml(s.id)}</td>
        <td class="cell-mono">${escapeHtml(s.fecha)}</td>
        <td>${escapeHtml(s.cliente)}</td>
        <td>${escapeHtml(s.detalle)}</td>
        <td>${escapeHtml(s.medioPago)}</td>
        <td class="cell-mono"><strong>${escapeHtml(formatARS(s.total))}</strong></td>
        <td>
          <div class="cell-actions">
            <button type="button" class="action-link" data-action="sale-pdf" data-id="${escapeHtml(s.id)}">PDF</button>
            <button type="button" class="action-link action-link--danger" data-action="delete-sale" data-id="${escapeHtml(s.id)}">Anular</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');

  uiState.flashSaleIds.clear();

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Comprobante</th>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Detalle</th>
            <th>Medio de pago</th>
            <th>Total</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function refreshSalesTableOnly() {
  const container = document.getElementById('sales-table-container');
  const countEl = document.getElementById('sales-result-count');
  if (!container) return;
  const filtered = getFilteredSales();
  container.innerHTML = buildSalesTableMarkup(filtered);
  if (countEl) {
    const sum = filtered.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
    countEl.textContent = `${filtered.length} ventas · ${formatARS(sum)}`;
  }
}

function updateSalePreview() {
  const rubro = getCurrentRubro();
  const productSelect = document.getElementById('sale-product');
  const qtyInput = document.getElementById('sale-qty');
  const previewEl = document.getElementById('sale-total-preview');
  const stockHintEl = document.getElementById('sale-stock-hint');
  if (!productSelect || !qtyInput || !previewEl) return;

  const product = rubro.products.find((p) => p.id === productSelect.value);
  const qty = Math.max(1, parseInt(qtyInput.value, 10) || 1);

  if (!product) {
    previewEl.textContent = formatARS(0);
    if (stockHintEl) stockHintEl.textContent = 'Seleccioná un artículo para calcular el importe.';
    return;
  }

  previewEl.textContent = formatARS(product.precio * qty);
  if (stockHintEl) {
    stockHintEl.textContent =
      product.stock >= qty
        ? `Disponible: ${product.stock} u. · Quedarán ${product.stock - qty} u. en stock.`
        : `Stock insuficiente: solo hay ${product.stock} u. disponibles.`;
  }
}

function renderVentasModule() {
  const rubro = getCurrentRubro();
  const clients = rubro.contacts.filter((c) => c.tipo === 'Cliente');
  const availableProducts = rubro.products;

  if (!uiState.saleDraft.productId || !availableProducts.some((p) => p.id === uiState.saleDraft.productId)) {
    const firstWithStock = availableProducts.find((p) => p.stock > 0) || availableProducts[0];
    uiState.saleDraft.productId = firstWithStock ? firstWithStock.id : '';
  }

  const clientOptions = [
    `<option value="Consumidor Final" ${uiState.saleDraft.cliente === 'Consumidor Final' ? 'selected' : ''}>Consumidor Final</option>`,
    ...clients.map(
      (c) =>
        `<option value="${escapeHtml(c.nombre)}" ${uiState.saleDraft.cliente === c.nombre ? 'selected' : ''}>${escapeHtml(c.nombre)}</option>`
    )
  ].join('');

  const productOptions = availableProducts.length
    ? availableProducts
        .map(
          (p) =>
            `<option value="${escapeHtml(p.id)}" ${uiState.saleDraft.productId === p.id ? 'selected' : ''}>${escapeHtml(
              `${p.nombre} (${p.sku}) — ${formatARS(p.precio)} · Stock: ${p.stock}`
            )}</option>`
        )
        .join('')
    : '<option value="">Sin artículos cargados</option>';

  const paymentOptions = PAYMENT_METHODS.map(
    (m) => `<option value="${escapeHtml(m)}" ${uiState.saleDraft.medioPago === m ? 'selected' : ''}>${escapeHtml(m)}</option>`
  ).join('');

  const paymentFilterOptions = ['Todos', ...PAYMENT_METHODS]
    .map(
      (m) =>
        `<option value="${escapeHtml(m)}" ${uiState.salesPayment === m ? 'selected' : ''}>${escapeHtml(
          m === 'Todos' ? 'Todos los medios de pago' : m
        )}</option>`
    )
    .join('');

  const filteredSales = getFilteredSales();
  const filteredTotal = filteredSales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);

  dom.main.innerHTML = `
    <header class="workspace-header">
      <div>
        <h2 class="workspace-header__title">Ventas y Movimientos</h2>
        <p class="workspace-header__sub">
          Registrá operaciones con descuento automático de stock y exportá el libro de ventas en el formato que necesites.
        </p>
      </div>
    </header>

    <section class="panel-box" aria-labelledby="new-sale-heading">
      <div class="panel-box__head">
        <h3 id="new-sale-heading" class="panel-box__title">Registrar nueva venta</h3>
        <span class="cell-mono">Descuenta stock automáticamente</span>
      </div>

      <form id="web-sale-form" novalidate>
        <div class="field-grid field-grid--three">
          <div class="field">
            <label class="field__label" for="sale-client">Cliente</label>
            <select id="sale-client" class="field__select">${clientOptions}</select>
          </div>

          <div class="field">
            <label class="field__label" for="sale-product">Artículo</label>
            <select id="sale-product" class="field__select">${productOptions}</select>
          </div>

          <div class="field">
            <label class="field__label" for="sale-payment">Medio de pago</label>
            <select id="sale-payment" class="field__select">${paymentOptions}</select>
          </div>

          <div class="field">
            <label class="field__label" for="sale-qty">Cantidad</label>
            <input id="sale-qty" type="number" min="1" step="1" class="field__input" value="${uiState.saleDraft.cantidad}" />
          </div>

          <div class="field" style="grid-column: span 2; justify-content: flex-end;">
            <span class="field__label">Disponibilidad</span>
            <p id="sale-stock-hint" style="font-size: 0.875rem; color: var(--color-ink-700); padding-block: 0.55rem;"></p>
          </div>
        </div>

        <div id="sale-form-error" class="form-error" hidden></div>

        <div class="sale-preview">
          <div>
            <span class="field__label" style="display:block;">Importe de la operación</span>
            <span id="sale-total-preview" class="sale-preview__total">$ 0</span>
          </div>
          <button type="submit" class="btn btn--dark btn--sm" ${availableProducts.length === 0 ? 'disabled' : ''}>
            Confirmar venta
          </button>
        </div>
      </form>
    </section>

    <section class="panel-box" aria-labelledby="sales-ledger-heading">
      <div class="toolbar-row" style="margin-bottom: 1rem;">
        <div class="toolbar-group" style="flex: 1; min-width: 240px;">
          <input
            type="search"
            id="sales-search-input"
            class="field__input"
            style="max-width: 290px;"
            placeholder="Buscá por comprobante, cliente o detalle..."
            value="${escapeHtml(uiState.salesSearch)}"
            aria-label="Buscar ventas"
          />
          <select id="sales-payment-select" class="field__select" style="width: auto; min-width: 205px;" aria-label="Filtrar por medio de pago">
            ${paymentFilterOptions}
          </select>
        </div>

        <div class="export-bar" aria-label="Exportar ventas">
          <span class="export-bar__label">Exportar:</span>
          <button type="button" class="action-link" data-action="export-sales" data-format="csv">CSV</button>
          <button type="button" class="action-link" data-action="export-sales" data-format="xls">Excel .xls</button>
          <button type="button" class="action-link" data-action="export-sales" data-format="json">JSON</button>
          <button type="button" class="action-link" data-action="export-sales" data-format="pdf">PDF</button>
        </div>
      </div>

      <div class="panel-box__head">
        <h3 id="sales-ledger-heading" class="panel-box__title">Historial de ventas</h3>
        <span id="sales-result-count" class="cell-mono">${filteredSales.length} ventas · ${escapeHtml(formatARS(filteredTotal))}</span>
      </div>

      <div id="sales-table-container">
        ${buildSalesTableMarkup(filteredSales)}
      </div>
    </section>
  `;

  updateSalePreview();

  const saleForm = document.getElementById('web-sale-form');
  const productSelect = document.getElementById('sale-product');
  const qtyInput = document.getElementById('sale-qty');
  const clientSelect = document.getElementById('sale-client');
  const paymentSelect = document.getElementById('sale-payment');

  productSelect.addEventListener('change', (e) => {
    uiState.saleDraft.productId = e.target.value;
    updateSalePreview();
  });
  qtyInput.addEventListener('input', (e) => {
    uiState.saleDraft.cantidad = Math.max(1, parseInt(e.target.value, 10) || 1);
    updateSalePreview();
  });
  clientSelect.addEventListener('change', (e) => {
    uiState.saleDraft.cliente = e.target.value;
  });
  paymentSelect.addEventListener('change', (e) => {
    uiState.saleDraft.medioPago = e.target.value;
  });

  saleForm.addEventListener('submit', handleCreateSale);

  document.getElementById('sales-search-input').addEventListener('input', (e) => {
    uiState.salesSearch = e.target.value;
    refreshSalesTableOnly();
  });

  document.getElementById('sales-payment-select').addEventListener('change', (e) => {
    uiState.salesPayment = e.target.value;
    refreshSalesTableOnly();
  });
}

/**
 * Valida y registra una nueva venta descontando automáticamente el stock del artículo.
 *
 * Precondiciones:
 * - El formulario `#web-sale-form` está montado con un artículo válido y cantidad entera positiva.
 *
 * Postcondiciones:
 * - Deduce `cantidad` del stock del artículo, agrega la operación al inicio de `rubro.sales`,
 *   persiste en localStorage y actualiza métricas y tabla.
 */
function handleCreateSale(event) {
  event.preventDefault();
  const rubro = getCurrentRubro();
  const errorBox = document.getElementById('sale-form-error');
  const client = document.getElementById('sale-client').value;
  const productId = document.getElementById('sale-product').value;
  const medioPago = document.getElementById('sale-payment').value;
  const cantidad = parseInt(document.getElementById('sale-qty').value, 10);

  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.hidden = false;
  };

  const product = rubro.products.find((p) => p.id === productId);
  if (!product) {
    showError('Elegí un artículo válido antes de confirmar la venta.');
    return;
  }
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    showError('Ingresá una cantidad válida mayor o igual a 1.');
    return;
  }
  if (cantidad > product.stock) {
    showError(`Stock insuficiente para ${product.nombre}: solo quedan ${product.stock} unidades disponibles.`);
    return;
  }

  errorBox.hidden = true;
  product.stock -= cantidad;

  const total = product.precio * cantidad;
  const sale = {
    id: generateNextId(rubro.sales, 'VTA', 2040),
    fecha: formatTodayIso(),
    cliente: client || 'Consumidor Final',
    detalle: `${product.nombre} (x${cantidad})`,
    medioPago: medioPago || 'Efectivo',
    total,
    items: [
      {
        productId: product.id,
        sku: product.sku,
        nombre: product.nombre,
        cantidad,
        precio: product.precio
      }
    ]
  };

  rubro.sales.unshift(sale);
  uiState.saleDraft.cantidad = 1;
  uiState.flashSaleIds.add(sale.id);
  persistState();
  updateSidebarChrome();
  renderVentasModule();
  showToast(`Venta ${sale.id} registrada por ${formatARS(total)}. Stock actualizado.`);
}

/**
 * Intenta restaurar el stock de los artículos asociados a una venta anulada.
 *
 * Precondiciones:
 * - `rubro` es el rubro activo y `sale` es la venta que se va a eliminar.
 *
 * Postcondiciones:
 * - Suma nuevamente las unidades al inventario si encuentra coincidencias exactas o por detalle,
 *   y devuelve la cantidad total de unidades repuestas.
 */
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
   Módulo 4: Clientes y Proveedores (ABM)
   ========================================================================== */

function getFilteredContacts() {
  const rubro = getCurrentRubro();
  const query = uiState.contactsSearch.trim().toLowerCase();

  return rubro.contacts.filter((c) => {
    if (uiState.contactsType !== 'Todos' && c.tipo !== uiState.contactsType) {
      return false;
    }
    if (query) {
      const haystack = `${c.id} ${c.nombre} ${c.tipo} ${c.telefono || ''} ${c.correo || ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

function formatContactBalance(saldo) {
  const num = Number(saldo) || 0;
  if (num > 0) {
    return `<span class="balance-pos">A cobrar ${escapeHtml(formatARS(num))}</span>`;
  }
  if (num < 0) {
    return `<span class="balance-neg">A pagar ${escapeHtml(formatARS(Math.abs(num)))}</span>`;
  }
  return '<span class="balance-zero">Al día ($ 0)</span>';
}

function buildContactsTableMarkup(contacts) {
  if (!contacts.length) {
    uiState.flashContactIds.clear();
    return '<p class="empty-state">No hay clientes ni proveedores que coincidan con el filtro.</p>';
  }

  const rows = contacts
    .map((c) => {
      const badgeClass = c.tipo === 'Cliente' ? 'pill-status--ok' : 'pill-status--warn';
      const flashAttr = uiState.flashContactIds.has(c.id) ? ' class="row-flash"' : '';
      return `
        <tr${flashAttr}>
          <td class="cell-mono">${escapeHtml(c.id)}</td>
          <td><strong>${escapeHtml(c.nombre)}</strong></td>
          <td><span class="pill-status ${badgeClass}">${escapeHtml(c.tipo)}</span></td>
          <td class="cell-mono">${escapeHtml(c.telefono || '-')}</td>
          <td>${escapeHtml(c.correo || '-')}</td>
          <td>${formatContactBalance(c.saldo)}</td>
          <td>
            <div class="cell-actions">
              <button type="button" class="action-link" data-action="edit-contact" data-id="${escapeHtml(c.id)}">Editar</button>
              <button type="button" class="action-link action-link--danger" data-action="delete-contact" data-id="${escapeHtml(c.id)}">Eliminar</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  uiState.flashContactIds.clear();

  return `
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Razón social / Nombre</th>
            <th>Tipo</th>
            <th>Teléfono</th>
            <th>Correo</th>
            <th>Saldo cuenta corriente</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function refreshContactsTableOnly() {
  const container = document.getElementById('contacts-table-container');
  const countEl = document.getElementById('contacts-result-count');
  if (!container) return;
  const filtered = getFilteredContacts();
  container.innerHTML = buildContactsTableMarkup(filtered);
  if (countEl) {
    countEl.textContent = `${filtered.length} de ${getCurrentRubro().contacts.length} registros`;
  }
}

function renderContactosModule() {
  const rubro = getCurrentRubro();
  const filtered = getFilteredContacts();

  dom.main.innerHTML = `
    <header class="workspace-header">
      <div>
        <h2 class="workspace-header__title">Clientes y Proveedores</h2>
        <p class="workspace-header__sub">
          Administrá tu agenda comercial, saldos de cuenta corriente y exportá nóminas al instante.
        </p>
      </div>
      <div class="toolbar-group">
        <button type="button" class="btn btn--dark btn--sm" data-action="new-contact">
          Nuevo contacto
        </button>
      </div>
    </header>

    <section class="panel-box">
      <div class="toolbar-row" style="margin-bottom: 1rem;">
        <div class="toolbar-group" style="flex: 1; min-width: 240px;">
          <div class="filter-tabs" role="tablist" aria-label="Filtrar por tipo de contacto">
            <button type="button" class="filter-tabs__btn ${uiState.contactsType === 'Todos' ? 'is-active' : ''}" data-contact-filter="Todos">Todos</button>
            <button type="button" class="filter-tabs__btn ${uiState.contactsType === 'Cliente' ? 'is-active' : ''}" data-contact-filter="Cliente">Clientes</button>
            <button type="button" class="filter-tabs__btn ${uiState.contactsType === 'Proveedor' ? 'is-active' : ''}" data-contact-filter="Proveedor">Proveedores</button>
          </div>

          <input
            type="search"
            id="contacts-search-input"
            class="field__input"
            style="max-width: 280px;"
            placeholder="Buscá por nombre, teléfono o correo..."
            value="${escapeHtml(uiState.contactsSearch)}"
            aria-label="Buscar contactos"
          />
        </div>

        <div class="export-bar" aria-label="Exportar contactos">
          <span class="export-bar__label">Exportar:</span>
          <button type="button" class="action-link" data-action="export-contacts" data-format="csv">CSV</button>
          <button type="button" class="action-link" data-action="export-contacts" data-format="xls">Excel .xls</button>
          <button type="button" class="action-link" data-action="export-contacts" data-format="json">JSON</button>
          <button type="button" class="action-link" data-action="export-contacts" data-format="pdf">PDF</button>
        </div>
      </div>

      <div class="panel-box__head">
        <h3 class="panel-box__title">Agenda comercial</h3>
        <span id="contacts-result-count" class="cell-mono">${filtered.length} de ${rubro.contacts.length} registros</span>
      </div>

      <div id="contacts-table-container">
        ${buildContactsTableMarkup(filtered)}
      </div>
    </section>
  `;

  document.getElementById('contacts-search-input').addEventListener('input', (e) => {
    uiState.contactsSearch = e.target.value;
    refreshContactsTableOnly();
  });

  dom.main.querySelectorAll('[data-contact-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.contactsType = btn.dataset.contactFilter;
      dom.main.querySelectorAll('[data-contact-filter]').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.contactFilter === uiState.contactsType);
      });
      refreshContactsTableOnly();
    });
  });
}

/* ==========================================================================
   Modales accesibles (ABM Artículo, ABM Contacto, Importar, Confirmación)
   ========================================================================== */

function closeModal() {
  dom.modalRoot.innerHTML = '';
  dom.modalRoot.hidden = true;
}

function openModal(title, bodyHtml, footerHtml) {
  dom.modalRoot.innerHTML = `
    <div class="demo-modal-backdrop" id="web-modal-backdrop">
      <div class="demo-modal" role="dialog" aria-modal="true" aria-labelledby="web-modal-title">
        <div class="demo-modal__head">
          <h3 id="web-modal-title" style="font-size: 1.15rem; color: var(--color-ink-900);">${escapeHtml(title)}</h3>
          <button type="button" class="action-link" data-modal-close aria-label="Cerrar ventana">Cerrar</button>
        </div>
        <div class="demo-modal__body">${bodyHtml}</div>
        ${footerHtml ? `<div class="demo-modal__foot">${footerHtml}</div>` : ''}
      </div>
    </div>
  `;
  dom.modalRoot.hidden = false;

  const backdrop = document.getElementById('web-modal-backdrop');
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
      closeModal();
    }
  });
}

function openProductModal(productId = null) {
  const rubro = getCurrentRubro();
  const existing = productId ? rubro.products.find((p) => p.id === productId) : null;
  const categories = getAllCategories(rubro);
  const suppliers = rubro.contacts.filter((c) => c.tipo === 'Proveedor').map((c) => c.nombre);

  const bodyHtml = `
    <form id="modal-product-form" novalidate>
      <div class="field-grid">
        <div class="field">
          <label class="field__label" for="prod-sku">Código SKU</label>
          <input id="prod-sku" class="field__input" required value="${escapeHtml(existing ? existing.sku : '')}" placeholder="Ej: FER-099" />
        </div>
        <div class="field">
          <label class="field__label" for="prod-cat">Categoría</label>
          <input id="prod-cat" list="prod-cat-datalist" class="field__input" required value="${escapeHtml(
            existing ? existing.categoria : categories[0] || 'General'
          )}" placeholder="Elegí o escribí una categoría" />
          <datalist id="prod-cat-datalist">
            ${categories.map((c) => `<option value="${escapeHtml(c)}"></option>`).join('')}
          </datalist>
        </div>
        <div class="field field--full">
          <label class="field__label" for="prod-name">Nombre del artículo</label>
          <input id="prod-name" class="field__input" required value="${escapeHtml(existing ? existing.nombre : '')}" placeholder="Ej: Taladro inalámbrico 18V" />
        </div>
        <div class="field field--full">
          <label class="field__label" for="prod-supplier">Proveedor habitual</label>
          <input id="prod-supplier" list="prod-sup-datalist" class="field__input" value="${escapeHtml(existing ? existing.proveedor : '')}" placeholder="Nombre del proveedor" />
          <datalist id="prod-sup-datalist">
            ${suppliers.map((s) => `<option value="${escapeHtml(s)}"></option>`).join('')}
          </datalist>
        </div>
        <div class="field">
          <label class="field__label" for="prod-price">Precio de venta ($)</label>
          <input id="prod-price" type="number" min="0" step="1" class="field__input" required value="${existing ? existing.precio : ''}" placeholder="0" />
        </div>
        <div class="field">
          <label class="field__label" for="prod-cost">Costo unitario ($)</label>
          <input id="prod-cost" type="number" min="0" step="1" class="field__input" required value="${existing ? existing.costo : ''}" placeholder="0" />
        </div>
        <div class="field">
          <label class="field__label" for="prod-stock">Stock actual</label>
          <input id="prod-stock" type="number" min="0" step="1" class="field__input" required value="${existing ? existing.stock : 0}" />
        </div>
        <div class="field">
          <label class="field__label" for="prod-min">Stock mínimo de alerta</label>
          <input id="prod-min" type="number" min="0" step="1" class="field__input" required value="${existing ? existing.minimo : 5}" />
        </div>
      </div>
      <div id="prod-form-error" class="form-error" hidden></div>
      <div class="demo-modal__foot">
        <button type="button" class="btn btn--ghost-dark btn--sm" data-modal-close>Cancelar</button>
        <button type="submit" class="btn btn--dark btn--sm">${existing ? 'Guardar cambios' : 'Crear artículo'}</button>
      </div>
    </form>
  `;

  openModal(existing ? `Editar artículo · ${existing.sku}` : 'Nuevo artículo en inventario', bodyHtml, '');

  const form = document.getElementById('modal-product-form');
  const skuInput = document.getElementById('prod-sku');
  skuInput.focus();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('prod-form-error');
    const sku = skuInput.value.trim().toUpperCase();
    const nombre = document.getElementById('prod-name').value.trim();
    const categoria = document.getElementById('prod-cat').value.trim() || 'General';
    const proveedor = document.getElementById('prod-supplier').value.trim() || 'Sin proveedor';
    const precio = Math.max(0, Math.round(parseNumericInput(document.getElementById('prod-price').value, -1)));
    const costo = Math.max(0, Math.round(parseNumericInput(document.getElementById('prod-cost').value, 0)));
    const stock = Math.max(0, Math.round(parseNumericInput(document.getElementById('prod-stock').value, -1)));
    const minimo = Math.max(0, Math.round(parseNumericInput(document.getElementById('prod-min').value, 0)));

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

    const duplicatedSku = rubro.products.some(
      (p) => p.sku.toLowerCase() === sku.toLowerCase() && (!existing || p.id !== existing.id)
    );
    if (duplicatedSku) {
      errorBox.textContent = `Ya existe otro artículo con el SKU ${sku}.`;
      errorBox.hidden = false;
      return;
    }

    if (!rubro.categories.includes(categoria)) {
      rubro.categories.push(categoria);
    }

    if (existing) {
      existing.sku = sku;
      existing.nombre = nombre;
      existing.categoria = categoria;
      existing.proveedor = proveedor;
      existing.precio = precio;
      existing.costo = costo;
      existing.stock = stock;
      existing.minimo = minimo;
      uiState.flashProductIds.add(existing.id);
      showToast(`Artículo ${sku} actualizado correctamente.`);
    } else {
      const createdId = generateNextId(rubro.products, 'PRD', 400);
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
      uiState.flashProductIds.add(createdId);
      showToast(`Artículo ${sku} agregado al inventario.`);
    }

    persistState();
    closeModal();
    renderCurrentModule();
  });
}

function openContactModal(contactId = null) {
  const rubro = getCurrentRubro();
  const existing = contactId ? rubro.contacts.find((c) => c.id === contactId) : null;

  const bodyHtml = `
    <form id="modal-contact-form" novalidate>
      <div class="field-grid">
        <div class="field field--full">
          <label class="field__label" for="cnt-name">Razón social o nombre</label>
          <input id="cnt-name" class="field__input" required value="${escapeHtml(existing ? existing.nombre : '')}" placeholder="Ej: Constructora Norte SRL" />
        </div>
        <div class="field">
          <label class="field__label" for="cnt-type">Tipo de contacto</label>
          <select id="cnt-type" class="field__select">
            <option value="Cliente" ${!existing || existing.tipo === 'Cliente' ? 'selected' : ''}>Cliente</option>
            <option value="Proveedor" ${existing && existing.tipo === 'Proveedor' ? 'selected' : ''}>Proveedor</option>
          </select>
        </div>
        <div class="field">
          <label class="field__label" for="cnt-balance">Saldo ($ positivo a cobrar / negativo a pagar)</label>
          <input id="cnt-balance" type="number" step="1" class="field__input" value="${existing ? existing.saldo : 0}" />
        </div>
        <div class="field">
          <label class="field__label" for="cnt-phone">Teléfono</label>
          <input id="cnt-phone" class="field__input" value="${escapeHtml(existing ? existing.telefono : '')}" placeholder="11 4500-0000" />
        </div>
        <div class="field">
          <label class="field__label" for="cnt-email">Correo electrónico</label>
          <input id="cnt-email" type="email" class="field__input" value="${escapeHtml(existing ? existing.correo : '')}" placeholder="contacto@empresa.com.ar" />
        </div>
      </div>
      <div id="cnt-form-error" class="form-error" hidden></div>
      <div class="demo-modal__foot">
        <button type="button" class="btn btn--ghost-dark btn--sm" data-modal-close>Cancelar</button>
        <button type="submit" class="btn btn--dark btn--sm">${existing ? 'Guardar cambios' : 'Crear contacto'}</button>
      </div>
    </form>
  `;

  openModal(existing ? `Editar contacto · ${existing.id}` : 'Nuevo cliente o proveedor', bodyHtml, '');

  const form = document.getElementById('modal-contact-form');
  const nameInput = document.getElementById('cnt-name');
  nameInput.focus();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const errorBox = document.getElementById('cnt-form-error');
    const nombre = nameInput.value.trim();
    const tipo = document.getElementById('cnt-type').value;
    const telefono = document.getElementById('cnt-phone').value.trim();
    const correo = document.getElementById('cnt-email').value.trim();
    const saldo = Math.round(parseNumericInput(document.getElementById('cnt-balance').value, 0));

    if (!nombre) {
      errorBox.textContent = 'Ingresá el nombre o razón social del contacto.';
      errorBox.hidden = false;
      return;
    }

    if (existing) {
      existing.nombre = nombre;
      existing.tipo = tipo;
      existing.telefono = telefono;
      existing.correo = correo;
      existing.saldo = saldo;
      uiState.flashContactIds.add(existing.id);
      showToast(`Contacto ${nombre} actualizado.`);
    } else {
      const createdContactId = generateNextId(rubro.contacts, 'CNT', 40);
      rubro.contacts.unshift({
        id: createdContactId,
        nombre,
        tipo,
        telefono,
        correo,
        saldo
      });
      uiState.flashContactIds.add(createdContactId);
      showToast(`${tipo} ${nombre} agregado a la agenda.`);
    }

    persistState();
    closeModal();
    renderCurrentModule();
  });
}

function openConfirmModal(title, message, confirmLabel, onConfirm) {
  const bodyHtml = `<p style="font-size: 0.9375rem; color: var(--color-ink-700);">${escapeHtml(message)}</p>`;
  const footerHtml = `
    <button type="button" class="btn btn--ghost-dark btn--sm" data-modal-close>Cancelar</button>
    <button type="button" id="modal-confirm-btn" class="btn btn--dark btn--sm">${escapeHtml(confirmLabel)}</button>
  `;
  openModal(title, bodyHtml, footerHtml);

  const confirmBtn = document.getElementById('modal-confirm-btn');
  confirmBtn.focus();
  confirmBtn.addEventListener('click', () => {
    closeModal();
    onConfirm();
  });
}

/**
 * Fusiona registros importados desde CSV o JSON en el catálogo del rubro activo.
 *
 * Precondiciones:
 * - `records` es un arreglo de objetos normalizados provenientes de `importRecordsFromFile`.
 *
 * Postcondiciones:
 * - Actualiza artículos existentes por SKU o crea nuevos artículos, registra categorías nuevas,
 *   persiste en localStorage y devuelve `{ added, updated, skipped }`.
 */
function mergeImportedProducts(records) {
  const rubro = getCurrentRubro();
  let added = 0;
  let updated = 0;
  let skipped = 0;

  records.forEach((rec, index) => {
    const nombre = String(rec.nombre || rec.articulo || rec.producto || rec.descripcion || '').trim();
    const rawSku = String(rec.sku || rec.codigo || '').trim().toUpperCase();
    if (!nombre && !rawSku) {
      skipped += 1;
      return;
    }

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
      uiState.flashProductIds.add(existing.id);
      updated += 1;
    } else {
      const importedId = generateNextId(rubro.products, 'PRD', 500);
      rubro.products.unshift({
        id: importedId,
        sku,
        nombre: nombre || `Artículo ${sku}`,
        categoria,
        proveedor,
        precio,
        costo,
        stock,
        minimo
      });
      uiState.flashProductIds.add(importedId);
      added += 1;
    }
  });

  if (added > 0 || updated > 0) {
    persistState();
  }
  return { added, updated, skipped };
}

function openImportModal() {
  const bodyHtml = `
    <p style="font-size: 0.875rem; color: var(--color-ink-700); margin-bottom: 1rem;">
      Subí un archivo <strong>.csv</strong> o <strong>.json</strong> con tu lista de artículos. Si el código SKU ya existe, se actualiza; si es nuevo, se agrega al catálogo.
    </p>

    <div class="toolbar-group" style="margin-bottom: 1rem;">
      <button type="button" id="tpl-csv-btn" class="btn btn--ghost-dark btn--sm">Descargar plantilla CSV</button>
      <button type="button" id="tpl-json-btn" class="btn btn--ghost-dark btn--sm">Descargar plantilla JSON</button>
    </div>

    <div id="web-dropzone" class="dropzone" tabindex="0" role="button" aria-label="Seleccionar o arrastrar archivo CSV o JSON">
      <p style="font-weight: 500; color: var(--color-ink-900);">Arrastrá tu archivo acá o hacé clic para elegirlo</p>
      <p style="font-size: 0.8125rem; color: var(--color-ink-500); margin-top: 0.25rem;">
        Columnas sugeridas: sku, nombre, categoria, precio, costo, stock, minimo, proveedor
      </p>
      <input id="web-import-file" type="file" accept=".csv,.json,.txt" hidden />
    </div>

    <div id="import-error-box" class="form-error" hidden></div>
    <div id="import-result-box" class="import-summary" hidden></div>
  `;

  const footerHtml = `<button type="button" class="btn btn--dark btn--sm" data-modal-close>Listo</button>`;
  openModal('Importar artículos desde archivo', bodyHtml, footerHtml);

  const dropzone = document.getElementById('web-dropzone');
  const fileInput = document.getElementById('web-import-file');
  const errorBox = document.getElementById('import-error-box');
  const resultBox = document.getElementById('import-result-box');

  document.getElementById('tpl-csv-btn').addEventListener('click', () => {
    downloadImportTemplate('csv');
    showToast('Plantilla CSV descargada.');
  });

  document.getElementById('tpl-json-btn').addEventListener('click', () => {
    downloadImportTemplate('json');
    showToast('Plantilla JSON descargada.');
  });

  const processFile = async (file) => {
    errorBox.hidden = true;
    resultBox.hidden = true;
    try {
      const { records, format } = await importRecordsFromFile(file);
      const summary = mergeImportedProducts(records);
      resultBox.innerHTML = `
        <strong>Importación ${escapeHtml(format)} completada (${escapeHtml(file.name)}):</strong>
        ${summary.added} agregados, ${summary.updated} actualizados${summary.skipped ? `, ${summary.skipped} omitidos` : ''}.
      `;
      resultBox.hidden = false;
      renderCurrentModule();
      showToast(`Importación ${format}: ${summary.added} nuevos, ${summary.updated} actualizados.`);
    } catch (err) {
      errorBox.textContent = err.message || 'No se pudo leer el archivo seleccionado.';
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
      processFile(e.dataTransfer.files[0]);
    }
  });
  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
      fileInput.value = '';
    }
  });
}

/* ==========================================================================
   Exportaciones multiformato (CSV / Excel .xls / JSON / PDF)
   ========================================================================== */

function handleExportStock(format) {
  const rubro = getCurrentRubro();
  const rows = getFilteredProducts();
  const filename = `inventario-${rubro.id}-${formatTodayIso()}`;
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
  else if (format === 'xls') exportToExcel(rows, columns, filename, 'Inventario');
  else if (format === 'json') exportToJson(rows, filename);
  else if (format === 'pdf') {
    const totalVal = rows.reduce((acc, p) => acc + p.precio * p.stock, 0);
    exportToPdf({
      title: `Inventario - ${rubro.businessName}`,
      subtitle: `Rubro: ${rubro.label} | Fecha: ${formatTodayIso()}`,
      rows,
      columns,
      filename,
      summaryLines: [
        `Artículos exportados: ${rows.length}`,
        `Valorización total a precio de venta: ${formatARS(totalVal)}`
      ]
    });
  }

  showToast(`Inventario exportado en formato ${format.toUpperCase()}.`);
}

function handleExportSales(format) {
  const rubro = getCurrentRubro();
  const rows = getFilteredSales();
  const filename = `ventas-${rubro.id}-${formatTodayIso()}`;
  const columns = [
    { key: 'id', label: 'Comprobante', widthRatio: 0.95 },
    { key: 'fecha', label: 'Fecha', widthRatio: 0.95 },
    { key: 'cliente', label: 'Cliente', widthRatio: 1.5 },
    { key: 'detalle', label: 'Detalle', widthRatio: 2.1 },
    { key: 'medioPago', label: 'Medio de pago', widthRatio: 1.1 },
    { key: 'total', label: 'Total', numeric: true, widthRatio: 1, format: (v) => formatARS(v) }
  ];

  if (format === 'csv') exportToCsv(rows, columns, filename);
  else if (format === 'xls') exportToExcel(rows, columns, filename, 'Ventas');
  else if (format === 'json') exportToJson(rows, filename);
  else if (format === 'pdf') {
    const total = rows.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
    exportToPdf({
      title: `Libro de Ventas - ${rubro.businessName}`,
      subtitle: `Rubro: ${rubro.label} | Fecha: ${formatTodayIso()}`,
      rows,
      columns,
      filename,
      summaryLines: [
        `Operaciones incluidas: ${rows.length}`,
        `Total facturado: ${formatARS(total)}`
      ]
    });
  }

  showToast(`Ventas exportadas en formato ${format.toUpperCase()}.`);
}

function handleExportSingleSalePdf(saleId) {
  const rubro = getCurrentRubro();
  const sale = rubro.sales.find((s) => s.id === saleId);
  if (!sale) return;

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

  exportToPdf({
    title: `Comprobante ${sale.id} - ${rubro.businessName}`,
    subtitle: `Fecha: ${sale.fecha} | Cliente: ${sale.cliente}`,
    rows,
    columns: [
      { key: 'sku', label: 'Código', widthRatio: 0.9 },
      { key: 'nombre', label: 'Concepto', widthRatio: 2.5 },
      { key: 'cantidad', label: 'Cant.', widthRatio: 0.6 },
      { key: 'precio', label: 'Unitario', widthRatio: 1 },
      { key: 'subtotal', label: 'Subtotal', widthRatio: 1 }
    ],
    filename: `comprobante-${sale.id.toLowerCase()}`,
    summaryLines: [
      `Cliente: ${sale.cliente}`,
      `Medio de pago: ${sale.medioPago}`,
      `Total abonado: ${formatARS(sale.total)}`
    ]
  });
  showToast(`Comprobante ${sale.id} descargado en PDF.`);
}

function handleExportContacts(format) {
  const rubro = getCurrentRubro();
  const rows = getFilteredContacts();
  const filename = `contactos-${rubro.id}-${formatTodayIso()}`;
  const columns = [
    { key: 'id', label: 'ID', widthRatio: 0.7 },
    { key: 'nombre', label: 'Nombre / Razón social', widthRatio: 2.0 },
    { key: 'tipo', label: 'Tipo', widthRatio: 0.85 },
    { key: 'telefono', label: 'Teléfono', widthRatio: 1.1 },
    { key: 'correo', label: 'Correo', widthRatio: 1.6 },
    { key: 'saldo', label: 'Saldo', numeric: true, widthRatio: 1.0, format: (v) => formatARS(v) }
  ];

  if (format === 'csv') exportToCsv(rows, columns, filename);
  else if (format === 'xls') exportToExcel(rows, columns, filename, 'Contactos');
  else if (format === 'json') exportToJson(rows, filename);
  else if (format === 'pdf') {
    exportToPdf({
      title: `Agenda Comercial - ${rubro.businessName}`,
      subtitle: `Rubro: ${rubro.label} | Filtro: ${uiState.contactsType}`,
      rows,
      columns,
      filename,
      summaryLines: [`Total de registros exportados: ${rows.length}`]
    });
  }

  showToast(`Contactos exportados en formato ${format.toUpperCase()}.`);
}

/* ==========================================================================
   Enrutamiento interno y delegación de eventos
   ========================================================================== */

function renderCurrentModule(animate = false) {
  updateSidebarChrome();
  if (uiState.activeModule === 'resumen') renderResumenModule();
  else if (uiState.activeModule === 'stock') renderStockModule();
  else if (uiState.activeModule === 'ventas') renderVentasModule();
  else if (uiState.activeModule === 'contactos') renderContactosModule();
  if (animate) {
    triggerViewAnimate(dom.main);
  }
}

function switchModule(moduleName) {
  uiState.activeModule = moduleName;
  renderCurrentModule(true);
}

function handleMainClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;

  const { action, id, format, delta } = target.dataset;
  const rubro = getCurrentRubro();

  if (action === 'go-module') {
    switchModule(target.dataset.target);
    return;
  }

  if (action === 'go-new-product') {
    switchModule('stock');
    openProductModal(null);
    return;
  }

  if (action === 'go-new-sale') {
    switchModule('ventas');
    const productField = document.getElementById('sale-product');
    if (productField) productField.focus();
    return;
  }

  if (action === 'go-low-stock') {
    uiState.stockOnlyLow = true;
    switchModule('stock');
    return;
  }

  if (action === 'restock-10') {
    const product = rubro.products.find((p) => p.id === id);
    if (!product) return;
    product.stock += 10;
    uiState.flashProductIds.add(product.id);
    uiState.flashResumenKpi = true;
    persistState();
    renderCurrentModule();
    showToast(`Reposición registrada: ${product.nombre} (+10 u., stock actual: ${product.stock}).`);
    return;
  }

  if (action === 'stock-step') {
    const product = rubro.products.find((p) => p.id === id);
    if (!product) return;
    const step = parseInt(delta, 10) || 0;
    const nextStock = Math.max(0, product.stock + step);
    if (nextStock === product.stock) return;
    product.stock = nextStock;
    uiState.flashProductIds.add(product.id);
    persistState();
    updateSidebarChrome();
    refreshStockTableOnly();
    showToast(`Stock de ${product.sku} ajustado a ${product.stock} u.`);
    return;
  }

  if (action === 'new-product') {
    openProductModal(null);
    return;
  }

  if (action === 'edit-product') {
    openProductModal(id);
    return;
  }

  if (action === 'delete-product') {
    const product = rubro.products.find((p) => p.id === id);
    if (!product) return;
    openConfirmModal(
      'Eliminar artículo',
      `¿Confirmás eliminar "${product.nombre}" (${product.sku}) del inventario?`,
      'Eliminar artículo',
      () => {
        rubro.products = rubro.products.filter((p) => p.id !== id);
        persistState();
        renderCurrentModule();
        showToast(`Artículo ${product.sku} eliminado.`);
      }
    );
    return;
  }

  if (action === 'open-import-modal') {
    openImportModal();
    return;
  }

  if (action === 'export-stock') {
    handleExportStock(format);
    return;
  }

  if (action === 'export-sales') {
    handleExportSales(format);
    return;
  }

  if (action === 'sale-pdf') {
    handleExportSingleSalePdf(id);
    return;
  }

  if (action === 'delete-sale') {
    const sale = rubro.sales.find((s) => s.id === id);
    if (!sale) return;
    openConfirmModal(
      'Anular operación de venta',
      `¿Confirmás anular el comprobante ${sale.id} (${formatARS(sale.total)})? Si coincide con artículos del catálogo, se repondrá el stock.`,
      'Anular venta',
      () => {
        const restored = restoreStockFromSale(rubro, sale);
        rubro.sales = rubro.sales.filter((s) => s.id !== id);
        persistState();
        renderCurrentModule();
        showToast(
          restored > 0
            ? `Venta ${sale.id} anulada. Se repusieron ${restored} u. al inventario.`
            : `Venta ${sale.id} anulada del historial.`
        );
      }
    );
    return;
  }

  if (action === 'new-contact') {
    openContactModal(null);
    return;
  }

  if (action === 'edit-contact') {
    openContactModal(id);
    return;
  }

  if (action === 'delete-contact') {
    const contact = rubro.contacts.find((c) => c.id === id);
    if (!contact) return;
    openConfirmModal(
      'Eliminar contacto',
      `¿Confirmás eliminar a "${contact.nombre}" de tu agenda comercial?`,
      'Eliminar contacto',
      () => {
        rubro.contacts = rubro.contacts.filter((c) => c.id !== id);
        persistState();
        renderCurrentModule();
        showToast(`Contacto ${contact.nombre} eliminado.`);
      }
    );
    return;
  }

  if (action === 'export-contacts') {
    handleExportContacts(format);
  }
}

/**
 * Inicializa el Sistema de Gestión Web, hidrata enlaces de WhatsApp y enlaza eventos globales.
 *
 * Precondiciones:
 * - El DOM de `demos/gestion-web.html` se encuentra cargado con sus controles principales.
 *
 * Postcondiciones:
 * - Restaura el estado guardado (o inicial), renderiza el módulo activo y habilita navegación,
 *   cambio de rubro, restauración de datos demo y cierre de modales con Escape.
 */
function init() {
  appState = ensureValidState(loadDemoState(STORAGE_KEY, createInitialState));
  hydrateStaticWhatsAppLinks();

  dom.navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      switchModule(btn.dataset.module);
    });
  });

  dom.rubroSelect.addEventListener('change', (e) => {
    const nextRubro = e.target.value;
    if (!RUBRO_PRESETS[nextRubro]) return;
    appState.activeRubro = nextRubro;
    uiState.stockSearch = '';
    uiState.stockCategory = 'Todas';
    uiState.stockOnlyLow = false;
    uiState.salesSearch = '';
    uiState.salesPayment = 'Todos';
    uiState.contactsSearch = '';
    uiState.contactsType = 'Todos';
    uiState.saleDraft = {
      cliente: 'Consumidor Final',
      productId: '',
      cantidad: 1,
      medioPago: 'Efectivo'
    };
    persistState();
    renderCurrentModule(true);
    showToast(`Rubro cambiado a ${getCurrentRubro().label}.`);
  });

  dom.resetBtn.addEventListener('click', () => {
    openConfirmModal(
      'Restaurar datos de demostración',
      'Se restablecerán los artículos, ventas y contactos iniciales en todos los rubros.',
      'Restaurar datos',
      () => {
        const currentRubroId = appState.activeRubro;
        appState = resetDemoState(STORAGE_KEY, createInitialState);
        appState.activeRubro = currentRubroId;
        persistState();
        uiState.stockSearch = '';
        uiState.stockCategory = 'Todas';
        uiState.stockOnlyLow = false;
        uiState.salesSearch = '';
        uiState.salesPayment = 'Todos';
        uiState.contactsSearch = '';
        uiState.contactsType = 'Todos';
        renderCurrentModule(true);
        showToast('Datos de demostración restaurados.');
      }
    );
  });

  dom.main.addEventListener('click', handleMainClick);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.modalRoot.hidden) {
      closeModal();
    }
  });

  renderCurrentModule(false);
}

init();
