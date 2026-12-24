/**
 * Reglas de negocio compartidas por Gestión Web y Gestión App.
 * No accede al DOM: recibe datos y devuelve datos, por eso se prueba de forma aislada.
 */

import { RUBRO_PRESETS, cloneRubroPreset } from './presets.js';

const DEFAULT_RUBRO = 'ferreteria';
const COST_RATIO_WHEN_MISSING = 0.65;
const DEFAULT_MIN_STOCK = 5;

export const PAYMENT_METHODS = Object.freeze([
  'Efectivo',
  'Transferencia',
  'Tarjeta débito',
  'Tarjeta crédito',
  'Cuenta corriente'
]);

/** Crea un estado nuevo con los datos de ejemplo de todos los rubros. */
export function createInitialState() {
  return ensureValidState(null);
}

/**
 * Normaliza un estado leído de localStorage.
 * Los rubros ausentes o dañados se reemplazan por sus datos de ejemplo; el resto se conserva.
 */
export function ensureValidState(candidate) {
  const savedRubros = candidate?.rubros ?? {};
  const rubros = {};

  Object.keys(RUBRO_PRESETS).forEach((key) => {
    const saved = savedRubros[key];
    const isUsable =
      Array.isArray(saved?.products) && Array.isArray(saved?.contacts) && Array.isArray(saved?.sales);
    rubros[key] = isUsable ? saved : cloneRubroPreset(key);
  });

  return {
    activeRubro: RUBRO_PRESETS[candidate?.activeRubro] ? candidate.activeRubro : DEFAULT_RUBRO,
    rubros,
    lastSavedAt:
      typeof candidate?.lastSavedAt === 'string' ? candidate.lastSavedAt : new Date().toISOString()
  };
}

/**
 * Convierte texto con formato argentino (`$ 1.250,50`) en número.
 * Devuelve `fallback` si el texto está vacío o no representa un número.
 */
export function parseNumericInput(value, fallback = 0) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;

  const cleaned = raw
    .replace(/\$/g, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Devuelve la fecha local de hoy como `AAAA-MM-DD`. */
export function formatTodayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Genera el identificador siguiente al mayor existente, por ejemplo `VTA-1043`. */
export function generateNextId(items, prefix, baseNumber) {
  const highest = items.reduce((max, item) => {
    const match = String(item.id || '').match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, baseNumber);
  return `${prefix}-${highest + 1}`;
}

/** Reúne sin repetir las categorías del rubro y las usadas por sus productos. */
export function getAllCategories(rubro) {
  const used = rubro.products.map((product) => product.categoria).filter(Boolean);
  return [...new Set([...(rubro.categories || []), ...used])];
}

/**
 * Devuelve al stock las unidades de una venta anulada y retorna cuántas repuso.
 * Las ventas de ejemplo no tienen `items`, por lo que se interpretan desde el texto
 * del detalle: `Producto (x2), Otro (x1)`.
 */
export function restoreStockFromSale(rubro, sale) {
  let restoredUnits = 0;

  const restore = (product, quantity) => {
    if (!product || !(quantity > 0)) return;
    product.stock += quantity;
    restoredUnits += quantity;
  };

  if (Array.isArray(sale.items) && sale.items.length > 0) {
    sale.items.forEach((item) => {
      const product = rubro.products.find(
        (p) => p.id === item.productId || (item.sku && p.sku.toLowerCase() === item.sku.toLowerCase())
      );
      restore(product, Number(item.cantidad));
    });
    return restoredUnits;
  }

  for (const [, rawLabel, rawQuantity] of (sale.detalle || '').matchAll(/([^,]+?)\s*\(x(\d+)\)/gi)) {
    const label = rawLabel.trim().toLowerCase();
    if (!label) continue;
    const product = rubro.products.find((p) => {
      const name = p.nombre.toLowerCase();
      return name.includes(label) || label.includes(name);
    });
    restore(product, Number(rawQuantity));
  }
  return restoredUnits;
}

/** Traduce una fila importada, con sus alias de columnas, a un producto. */
function readImportedProduct(record, fallbackSku) {
  const toAmount = (value, fallback) => Math.max(0, Math.round(parseNumericInput(value, fallback)));
  const nombre = String(record.nombre || record.articulo || record.producto || record.descripcion || '').trim();
  const sku = String(record.sku || record.codigo || '').trim().toUpperCase();
  if (!nombre && !sku) return null;

  const precio = toAmount(record.precio ?? record.precio_venta, 0);
  return {
    sku: sku || fallbackSku,
    nombre,
    categoria: String(record.categoria || record.rubro || 'General').trim() || 'General',
    proveedor: String(record.proveedor || 'Importado desde archivo').trim(),
    precio,
    costo: toAmount(record.costo, Math.round(precio * COST_RATIO_WHEN_MISSING)),
    stock: toAmount(record.stock ?? record.cantidad ?? record.existencia, 0),
    minimo: toAmount(record.minimo ?? record.stock_minimo, DEFAULT_MIN_STOCK)
  };
}

/**
 * Incorpora filas importadas al catálogo del rubro, usando el SKU como clave.
 *
 * Un SKU existente se actualiza (sin pisar nombre, precio ni costo con valores vacíos)
 * y uno nuevo se agrega al inicio. Las filas sin nombre ni SKU se omiten.
 *
 * @returns {{added: number, updated: number, skipped: number, changes: Array<{action: string, product: object}>}}
 */
export function mergeImportedProducts(rubro, records) {
  const result = { added: 0, updated: 0, skipped: 0, changes: [] };

  records.forEach((record, index) => {
    const fallbackSku = `IMP-${String(rubro.products.length + index + 1).padStart(3, '0')}`;
    const incoming = readImportedProduct(record, fallbackSku);
    if (!incoming) {
      result.skipped += 1;
      return;
    }

    if (!rubro.categories.includes(incoming.categoria)) rubro.categories.push(incoming.categoria);

    const existing = rubro.products.find((p) => p.sku.toLowerCase() === incoming.sku.toLowerCase());
    if (existing) {
      Object.assign(existing, incoming, {
        sku: existing.sku,
        nombre: incoming.nombre || existing.nombre,
        precio: incoming.precio || existing.precio,
        costo: incoming.costo || existing.costo
      });
      result.updated += 1;
      result.changes.push({ action: 'Actualizado', product: existing });
      return;
    }

    const created = {
      id: generateNextId(rubro.products, 'PRD', 700),
      ...incoming,
      nombre: incoming.nombre || `Artículo ${incoming.sku}`
    };
    rubro.products.unshift(created);
    result.added += 1;
    result.changes.push({ action: 'Nuevo', product: created });
  });

  return result;
}
