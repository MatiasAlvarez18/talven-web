/**
 * Controlador interactivo del catálogo comercial de ejemplo — Casa Sur (Demo TALVEN).
 * Gestiona búsqueda en vivo, filtrado por categoría, ordenamiento, detalle en modal,
 * presupuesto/carrito persistente, exportación a PDF y armado de pedido para WhatsApp.
 */

import { exportToPdf } from './dataTransfer.js';
import { loadDemoState, saveDemoState } from './storage.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_KEY = 'web_catalogo_casasur';
const FREE_SHIPPING_THRESHOLD = 280000;
const STANDARD_SHIPPING_COST = 18500;

export const CATALOG_PRODUCTS = Object.freeze([
  {
    id: 'cs-ilu-01',
    sku: 'CS-ILU-01',
    name: 'Lámpara de Mesa Arco Bruma',
    category: 'Iluminación',
    price: 148500,
    stock: 9,
    featuredRank: 1,
    tag: 'Destacado',
    shortDesc: 'Luminaria de mesa con pantalla metálica satinada y brazo curvo en acero pintado al horno.',
    longDesc:
      'Diseñada para escritorios y mesas de lectura, combina iluminación cálida direccional con base contrapesada en hierro macizo y cable textil trenzado.',
    specs: [
      { label: 'Dimensiones', value: '42 cm alto x 24 cm diámetro' },
      { label: 'Materiales', value: 'Acero carbono y difusor opal' },
      { label: 'Terminación', value: 'Petróleo mate / latón cepillado' },
      { label: 'Portalámpara', value: 'E27 LED cálida 2700K incluida' },
      { label: 'Despacho', value: '48 h hábiles desde CABA' }
    ],
    svgType: 'lamp-arc'
  },
  {
    id: 'cs-mob-04',
    sku: 'CS-MOB-04',
    name: 'Mesa Auxiliar Trama Roble',
    category: 'Mobiliario',
    price: 264000,
    stock: 5,
    featuredRank: 2,
    tag: 'Edición de línea',
    shortDesc: 'Mesa baja de apoyo con tapa en roble americano hidrolaqueado y estructura tubular fina.',
    longDesc:
      'Pieza versátil para livings o salas de espera profesionales. La tapa conserva veta natural protegida con laca poliuretánica mate de alta resistencia.',
    specs: [
      { label: 'Dimensiones', value: '55 x 55 x 48 cm' },
      { label: 'Materiales', value: 'Roble macizo 28 mm y acero 15x15' },
      { label: 'Terminación', value: 'Hidrolaca mate natural' },
      { label: 'Peso aprox.', value: '11,4 kg (se entrega armada)' },
      { label: 'Garantía', value: '24 meses por defectos estructurales' }
    ],
    svgType: 'table-side'
  },
  {
    id: 'cs-esc-07',
    sku: 'CS-ESC-07',
    name: 'Bandeja Organizadora Cuero y Chapa',
    category: 'Escritorio',
    price: 58900,
    stock: 14,
    featuredRank: 3,
    tag: 'Más elegido',
    shortDesc: 'Bandeja modular para documentos, cuadernos y accesorios con base revestida en cuero vacuno.',
    longDesc:
      'Resuelve el orden diario sobre el escritorio sin ruido visual. El plegado en chapa calibre 18 evita deformaciones y la base antideslizante protege la superficie.',
    specs: [
      { label: 'Dimensiones', value: '32 x 23 x 4 cm' },
      { label: 'Materiales', value: 'Chapa microtexturada y cuero crudo' },
      { label: 'Capacidad', value: 'Hojas A4, agenda y periféricos' },
      { label: 'Terminación', value: 'Pintura epoxi arena / negro' },
      { label: 'Despacho', value: 'Inmediato (24 h hábiles)' }
    ],
    svgType: 'desk-tray'
  },
  {
    id: 'cs-tex-09',
    sku: 'CS-TEX-09',
    name: 'Manta Tejida Algodón Crudo 140x200',
    category: 'Textiles',
    price: 89000,
    stock: 7,
    featuredRank: 4,
    tag: 'Línea textil',
    shortDesc: 'Tejido de punto jacquard en algodón peinado de gramaje medio con terminación fleco corto.',
    longDesc:
      'Confeccionada en telar nacional con hilado 100% algodón sin blanqueadores ópticos. Aporta textura cálida a sillones y dormitorios durante todo el año.',
    specs: [
      { label: 'Dimensiones', value: '140 x 200 cm' },
      { label: 'Composición', value: '100% algodón peinado 480 g/m2' },
      { label: 'Color', value: 'Crudo natural con ribete arena' },
      { label: 'Cuidados', value: 'Lavado suave en frío, secado plano' },
      { label: 'Origen', value: 'Tejeduría Buenos Aires, Argentina' }
    ],
    svgType: 'textile-throw'
  },
  {
    id: 'cs-ilu-02',
    sku: 'CS-ILU-02',
    name: 'Aplique Lineal Petróleo 90 cm',
    category: 'Iluminación',
    price: 112000,
    stock: 4,
    featuredRank: 5,
    tag: 'Últimas unidades',
    shortDesc: 'Luminaria de pared con perfil extruido minimalista y luz rasante indirecta regulable.',
    longDesc:
      'Pensada para pasillos, cabeceras o estudios de arquitectura. Incluye driver dimerizable interno y soporte oculto para instalación limpia sobre caja estándar.',
    specs: [
      { label: 'Dimensiones', value: '90 x 4,5 x 6 cm' },
      { label: 'Potencia', value: '18 W LED integrado (3000K)' },
      { label: 'Materiales', value: 'Aluminio anodizado y policarbonato' },
      { label: 'Montaje', value: 'Vertical u horizontal con anclaje oculto' },
      { label: 'Garantía', value: '18 meses sobre módulo LED' }
    ],
    svgType: 'lamp-linear'
  },
  {
    id: 'cs-mob-06',
    sku: 'CS-MOB-06',
    name: 'Estantería Modular 3 Niveles',
    category: 'Mobiliario',
    price: 315000,
    stock: 2,
    featuredRank: 6,
    tag: 'Envío bonificado',
    shortDesc: 'Sistema autoportante de tres estantes en chapa plegada con parantes metálicos regulables.',
    longDesc:
      'Estructura liviana a la vista pero rígida para libros, archivos y objetos pesados. Incluye regatones niveladores para corregir desniveles de piso.',
    specs: [
      { label: 'Dimensiones', value: '110 cm ancho x 34 cm prof x 118 cm alto' },
      { label: 'Carga máxima', value: '35 kg distribuidos por estante' },
      { label: 'Materiales', value: 'Acero estructural y chapa 2 mm' },
      { label: 'Armado', value: 'Encastre con llave Allen incluida' },
      { label: 'Despacho', value: '72 h hábiles con embalaje reforzado' }
    ],
    svgType: 'shelf-modular'
  },
  {
    id: 'cs-esc-08',
    sku: 'CS-ESC-08',
    name: 'Soporte Elevador Notebook Aluminio',
    category: 'Escritorio',
    price: 74500,
    stock: 8,
    featuredRank: 7,
    tag: 'Ergonomía',
    shortDesc: 'Elevador monolítico en aluminio plegado de 4 mm con apoyos de silicona de alta densidad.',
    longDesc:
      'Eleva la pantalla 13 cm para mejorar postura cervical y disipación térmica. Permite guardar teclado compacto debajo cuando no está en uso.',
    specs: [
      { label: 'Compatibilidad', value: 'Equipos de 13 a 16 pulgadas' },
      { label: 'Materiales', value: 'Aluminio anodizado 4 mm' },
      { label: 'Altura libre', value: '13 cm con ángulo ergonómico 16°' },
      { label: 'Protección', value: 'Bandas de apoyo antideslizantes' },
      { label: 'Despacho', value: 'Inmediato (24 h hábiles)' }
    ],
    svgType: 'laptop-stand'
  },
  {
    id: 'cs-ilu-03',
    sku: 'CS-ILU-03',
    name: 'Lámpara Colgante Cúpula Arena',
    category: 'Iluminación',
    price: 195000,
    stock: 6,
    featuredRank: 8,
    tag: 'Nuevo ingreso',
    shortDesc: 'Colgante de aluminio repujado con interior blanco reflectivo y florón metálico al tono.',
    longDesc:
      'Proyecta luz concentrada sin deslumbramiento sobre mesas de comedor o reuniones. Cable regulable hasta 150 cm con tensor metálico de precisión.',
    specs: [
      { label: 'Dimensiones', value: '38 cm diámetro x 22 cm altura campana' },
      { label: 'Cable', value: 'Textil crudo regulable hasta 150 cm' },
      { label: 'Terminación', value: 'Pintura poliéster arena texturada' },
      { label: 'Portalámpara', value: 'E27 apto LED hasta 20 W' },
      { label: 'Despacho', value: '48 h hábiles desde CABA' }
    ],
    svgType: 'lamp-pendant'
  },
  {
    id: 'cs-mob-05',
    sku: 'CS-MOB-05',
    name: 'Banqueta Baja Estructura Acero',
    category: 'Mobiliario',
    price: 138000,
    stock: 11,
    featuredRank: 9,
    tag: 'Stock inmediato',
    shortDesc: 'Asiento auxiliar o pie de cama con almohadón tapizado en lino piedra y base soldada.',
    longDesc:
      'Aporta un punto de apoyo sobrio en recepciones, vestidores o escritorios. Espuma de alta densidad 28 kg/m3 que mantiene la geometría con el uso diario.',
    specs: [
      { label: 'Dimensiones', value: '48 x 38 x 45 cm' },
      { label: 'Tapizado', value: 'Lino mezcla antimanchas desmontable' },
      { label: 'Estructura', value: 'Caño estructural 20x20 pintura horneada' },
      { label: 'Peso soportado', value: 'Hasta 130 kg' },
      { label: 'Despacho', value: '48 h hábiles' }
    ],
    svgType: 'stool-steel'
  },
  {
    id: 'cs-tex-10',
    sku: 'CS-TEX-10',
    name: 'Almohadón Lino Pesado Piedra 50x50',
    category: 'Textiles',
    price: 42500,
    stock: 16,
    featuredRank: 10,
    tag: 'Esencial',
    shortDesc: 'Funda en lino prelavado con cierre invisible y relleno de vellón siliconado de alta recuperación.',
    longDesc:
      'Terminación de pestaña perimetral de 1,5 cm con costura pespunteada. Ideal para combinar con mantas en tonos crudo, arena y petróleo.',
    specs: [
      { label: 'Dimensiones', value: '50 x 50 cm' },
      { label: 'Funda', value: 'Lino lavado 340 g/m2 desmontable' },
      { label: 'Relleno', value: 'Vellón siliconado en funda de lienzo' },
      { label: 'Color', value: 'Piedra cálido' },
      { label: 'Despacho', value: 'Inmediato (24 h hábiles)' }
    ],
    svgType: 'cushion-linen'
  }
]);

const state = {
  search: '',
  category: 'Todas',
  sort: 'featured',
  cart: loadDemoState(STORAGE_KEY, () => []),
  clientName: '',
  activeModalProductId: null,
  modalQty: 1
};

let toastTimer = null;

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatArs(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}

function getProductById(id) {
  return CATALOG_PRODUCTS.find((item) => item.id === id) || null;
}

/**
 * Genera una ilustración vectorial arquitectónica (alzado técnico sobrio) para cada producto.
 *
 * Precondiciones:
 * - `product` contiene `svgType`, `sku` y `category`.
 *
 * Postcondiciones:
 * - Devuelve una cadena SVG limpia sin recursos externos ni rutas de imagen que puedan romperse.
 */
export function buildProductBlueprintSvg(product) {
  const shapes = {
    'lamp-arc': `
      <line x1="115" y1="168" x2="225" y2="168" stroke="#0D2630" stroke-width="3" />
      <path d="M145 168 V74 C145 48 195 44 218 68" fill="none" stroke="#0D2630" stroke-width="2.4" />
      <path d="M192 84 C196 63 238 63 244 84 Z" fill="#C9BA9B" stroke="#0D2630" stroke-width="2" />
      <line x1="218" y1="88" x2="218" y2="122" stroke="#A89674" stroke-width="1.2" stroke-dasharray="3 3" />
      <circle cx="218" cy="84" r="5" fill="#F4F1EA" stroke="#0D2630" stroke-width="1.4" />
    `,
    'table-side': `
      <rect x="96" y="72" width="168" height="14" fill="#C9BA9B" stroke="#0D2630" stroke-width="2" />
      <line x1="110" y1="86" x2="110" y2="168" stroke="#0D2630" stroke-width="2.4" />
      <line x1="250" y1="86" x2="250" y2="168" stroke="#0D2630" stroke-width="2.4" />
      <line x1="110" y1="146" x2="250" y2="146" stroke="#0D2630" stroke-width="1.5" />
      <line x1="136" y1="86" x2="136" y2="146" stroke="#0D2630" stroke-width="1.2" stroke-dasharray="3 3" />
      <line x1="224" y1="86" x2="224" y2="146" stroke="#0D2630" stroke-width="1.2" stroke-dasharray="3 3" />
    `,
    'desk-tray': `
      <polygon points="86,126 126,90 274,90 234,126" fill="#C9BA9B" stroke="#0D2630" stroke-width="2" />
      <polygon points="86,126 234,126 234,144 86,144" fill="#0D2630" />
      <polygon points="234,126 274,90 274,108 234,144" fill="#1C4454" stroke="#0D2630" stroke-width="1.5" />
      <polygon points="108,118 136,96 248,96 220,118" fill="#F4F1EA" stroke="#0D2630" stroke-width="1.2" />
    `,
    'textile-throw': `
      <rect x="104" y="64" width="152" height="100" fill="#F4F1EA" stroke="#0D2630" stroke-width="2" />
      <rect x="116" y="76" width="128" height="76" fill="none" stroke="#C9BA9B" stroke-width="2" />
      <path d="M116 96 H244 M116 114 H244 M116 132 H244" stroke="#0D2630" stroke-width="1" opacity="0.35" />
      <path d="M148 76 V152 M180 76 V152 M212 76 V152" stroke="#0D2630" stroke-width="1" opacity="0.25" />
      <path d="M104 164 V174 M120 164 V174 M136 164 V174 M152 164 V174 M168 164 V174 M184 164 V174 M200 164 V174 M216 164 V174 M232 164 V174 M248 164 V174" stroke="#0D2630" stroke-width="1.2" />
    `,
    'lamp-linear': `
      <rect x="70" y="98" width="220" height="14" fill="#0D2630" />
      <rect x="78" y="112" width="204" height="6" fill="#C9BA9B" />
      <line x1="90" y1="126" x2="270" y2="126" stroke="#A89674" stroke-width="1.2" stroke-dasharray="4 4" />
      <line x1="115" y1="138" x2="245" y2="138" stroke="#A89674" stroke-width="1" stroke-dasharray="3 5" />
      <line x1="110" y1="84" x2="110" y2="98" stroke="#0D2630" stroke-width="1.5" />
      <line x1="250" y1="84" x2="250" y2="98" stroke="#0D2630" stroke-width="1.5" />
    `,
    'shelf-modular': `
      <line x1="102" y1="48" x2="102" y2="174" stroke="#0D2630" stroke-width="2.4" />
      <line x1="258" y1="48" x2="258" y2="174" stroke="#0D2630" stroke-width="2.4" />
      <rect x="96" y="64" width="168" height="8" fill="#C9BA9B" stroke="#0D2630" stroke-width="1.6" />
      <rect x="96" y="108" width="168" height="8" fill="#C9BA9B" stroke="#0D2630" stroke-width="1.6" />
      <rect x="96" y="152" width="168" height="8" fill="#C9BA9B" stroke="#0D2630" stroke-width="1.6" />
      <rect x="122" y="84" width="28" height="24" fill="#0D2630" opacity="0.85" />
      <rect x="206" y="128" width="34" height="24" fill="#F4F1EA" stroke="#0D2630" stroke-width="1.4" />
    `,
    'laptop-stand': `
      <path d="M104 162 L248 162 L248 156 L124 156 L176 92 L254 114 L256 108 L172 84 L104 162 Z" fill="#0D2630" />
      <line x1="176" y1="80" x2="258" y2="103" stroke="#C9BA9B" stroke-width="3" />
      <line x1="110" y1="168" x2="250" y2="168" stroke="#A89674" stroke-width="1.2" stroke-dasharray="3 3" />
    `,
    'lamp-pendant': `
      <line x1="180" y1="24" x2="180" y2="86" stroke="#0D2630" stroke-width="1.8" />
      <rect x="164" y="24" width="32" height="6" fill="#0D2630" />
      <path d="M118 134 C122 86 238 86 242 134 Z" fill="#C9BA9B" stroke="#0D2630" stroke-width="2" />
      <ellipse cx="180" cy="134" rx="62" ry="7" fill="#F4F1EA" stroke="#0D2630" stroke-width="1.6" />
      <line x1="146" y1="148" x2="136" y2="174" stroke="#A89674" stroke-width="1.2" stroke-dasharray="3 3" />
      <line x1="214" y1="148" x2="224" y2="174" stroke="#A89674" stroke-width="1.2" stroke-dasharray="3 3" />
    `,
    'stool-steel': `
      <rect x="112" y="76" width="136" height="26" rx="2" fill="#C9BA9B" stroke="#0D2630" stroke-width="2" />
      <line x1="122" y1="102" x2="122" y2="168" stroke="#0D2630" stroke-width="2.4" />
      <line x1="238" y1="102" x2="238" y2="168" stroke="#0D2630" stroke-width="2.4" />
      <line x1="122" y1="144" x2="238" y2="144" stroke="#0D2630" stroke-width="1.8" />
    `,
    'cushion-linen': `
      <rect x="122" y="54" width="116" height="116" fill="#F4F1EA" stroke="#0D2630" stroke-width="2" />
      <rect x="132" y="64" width="96" height="96" fill="#E6DFCF" stroke="#0D2630" stroke-width="1.2" stroke-dasharray="4 3" />
      <line x1="132" y1="112" x2="228" y2="112" stroke="#0D2630" stroke-width="1" opacity="0.25" />
    `
  };

  const figure = shapes[product.svgType] || shapes['table-side'];

  return `
    <svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Esquema técnico de ${escapeHtml(product.name)}">
      <defs>
        <pattern id="grid-${escapeHtml(product.id)}" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(13, 38, 48, 0.08)" stroke-width="1" />
        </pattern>
      </defs>
      <rect width="360" height="210" fill="#ECE7DC" />
      <rect width="360" height="210" fill="url(#grid-${escapeHtml(product.id)})" />
      <line x1="24" y1="186" x2="336" y2="186" stroke="rgba(13, 38, 48, 0.24)" stroke-width="1" />
      <line x1="24" y1="182" x2="24" y2="190" stroke="rgba(13, 38, 48, 0.35)" stroke-width="1" />
      <line x1="336" y1="182" x2="336" y2="190" stroke="rgba(13, 38, 48, 0.35)" stroke-width="1" />
      ${figure}
      <text x="336" y="199" text-anchor="end" fill="#596970" font-family="IBM Plex Mono, monospace" font-size="9.5" letter-spacing="1.2">
        ${escapeHtml(product.sku)}
      </text>
    </svg>
  `;
}

/**
 * Filtra y ordena los productos del catálogo según búsqueda textual, categoría y criterio de orden.
 *
 * Precondiciones:
 * - `products` es un arreglo de objetos de catálogo con `name`, `sku`, `category`, `price` y `specs`.
 * - `filters` incluye `{ search, category, sort }`.
 *
 * Postcondiciones:
 * - Devuelve un nuevo arreglo filtrado y ordenado sin mutar el catálogo original.
 */
export function filterAndSortProducts(products, filters) {
  const term = String(filters.search || '').trim().toLowerCase();
  const category = filters.category || 'Todas';
  const sort = filters.sort || 'featured';

  const filtered = products.filter((item) => {
    const matchesCat = category === 'Todas' || item.category === category;
    if (!matchesCat) return false;
    if (!term) return true;

    const specsText = item.specs.map((s) => `${s.label} ${s.value}`).join(' ');
    const haystack = `${item.name} ${item.sku} ${item.category} ${item.shortDesc} ${specsText}`.toLowerCase();
    return haystack.includes(term);
  });

  const sorted = [...filtered];
  if (sort === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (sort === 'name-asc') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'es-AR'));
  } else {
    sorted.sort((a, b) => a.featuredRank - b.featuredRank);
  }
  return sorted;
}

/**
 * Calcula subtotal, costo de envío, avance hacia envío bonificado y total del pedido.
 *
 * Precondiciones:
 * - `cartItems` es un arreglo de entradas `{ productId, qty }` con cantidades positivas.
 *
 * Postcondiciones:
 * - Devuelve `{ items, totalUnits, subtotal, shippingCost, freeShippingRemaining, freeShippingProgress, total }`.
 */
export function computeCartSummary(cartItems) {
  const items = [];
  let totalUnits = 0;
  let subtotal = 0;

  cartItems.forEach((entry) => {
    const product = getProductById(entry.productId);
    if (!product || entry.qty <= 0) return;
    const clampedQty = Math.min(entry.qty, product.stock);
    const lineTotal = product.price * clampedQty;
    items.push({
      product,
      qty: clampedQty,
      lineTotal
    });
    totalUnits += clampedQty;
    subtotal += lineTotal;
  });

  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = items.length === 0 ? 0 : isFreeShipping ? 0 : STANDARD_SHIPPING_COST;
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  return {
    items,
    totalUnits,
    subtotal,
    shippingCost,
    isFreeShipping,
    freeShippingRemaining,
    freeShippingProgress,
    total: subtotal + shippingCost
  };
}

/**
 * Construye el mensaje estructurado de pedido para WhatsApp a partir del carrito actual.
 *
 * Precondiciones:
 * - `summary` fue generado por `computeCartSummary` y contiene al menos un producto.
 *
 * Postcondiciones:
 * - Devuelve una URL válida de WhatsApp mediante `buildWhatsAppUrl` con SKUs, cantidades y total.
 */
export function buildOrderWhatsAppUrl(summary, clientName = '') {
  const lines = ['Hola Casa Sur (demo web TALVEN), quiero consultar por el siguiente pedido:'];
  if (clientName.trim()) {
    lines.push(`Cliente / Empresa: ${clientName.trim()}`);
  }
  lines.push('');

  summary.items.forEach(({ product, qty, lineTotal }) => {
    lines.push(`- ${qty}x ${product.name} (${product.sku}): ${formatArs(lineTotal)}`);
  });

  lines.push('');
  lines.push(`Subtotal: ${formatArs(summary.subtotal)}`);
  lines.push(
    `Envío: ${summary.isFreeShipping ? 'Bonificado (supera mínimo)' : formatArs(summary.shippingCost)}`
  );
  lines.push(`Total estimado: ${formatArs(summary.total)}`);

  return buildWhatsAppUrl(lines.join('\n'));
}

function showToast(message) {
  const el = document.getElementById('demo-toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

function persistCart() {
  saveDemoState(STORAGE_KEY, state.cart);
}

function addToCart(productId, qtyToAdd = 1) {
  const product = getProductById(productId);
  if (!product) return;

  const existing = state.cart.find((item) => item.productId === productId);
  const currentQty = existing ? existing.qty : 0;
  const nextQty = Math.min(product.stock, currentQty + qtyToAdd);

  if (nextQty === currentQty) {
    showToast(`Alcanzaste el stock disponible (${product.stock} u.) para ${product.name}.`);
    return;
  }

  if (existing) {
    existing.qty = nextQty;
  } else {
    state.cart.push({ productId, qty: nextQty });
  }

  persistCart();
  renderCart();
  showToast(`Agregado al presupuesto: ${product.name} (${nextQty} u.).`);
}

function updateCartQty(productId, delta) {
  const product = getProductById(productId);
  const entry = state.cart.find((item) => item.productId === productId);
  if (!product || !entry) return;

  const nextQty = entry.qty + delta;
  if (nextQty <= 0) {
    state.cart = state.cart.filter((item) => item.productId !== productId);
  } else if (nextQty > product.stock) {
    showToast(`Stock máximo disponible: ${product.stock} u.`);
    return;
  } else {
    entry.qty = nextQty;
  }

  persistCart();
  renderCart();
}

function removeCartItem(productId) {
  state.cart = state.cart.filter((item) => item.productId !== productId);
  persistCart();
  renderCart();
}

function renderCategories() {
  const container = document.getElementById('category-filters');
  if (!container) return;

  const categories = ['Todas', ...new Set(CATALOG_PRODUCTS.map((p) => p.category))];
  container.innerHTML = categories
    .map((cat) => {
      const count =
        cat === 'Todas'
          ? CATALOG_PRODUCTS.length
          : CATALOG_PRODUCTS.filter((p) => p.category === cat).length;
      const activeClass = state.category === cat ? ' is-active' : '';
      return `
        <button
          type="button"
          class="cat-pill${activeClass}"
          data-category="${escapeHtml(cat)}"
          aria-pressed="${state.category === cat ? 'true' : 'false'}"
        >
          <span>${escapeHtml(cat)}</span>
          <span class="cat-pill__count">${count}</span>
        </button>
      `;
    })
    .join('');
}

function renderProductGrid() {
  const grid = document.getElementById('product-grid');
  const meta = document.getElementById('results-meta');
  if (!grid || !meta) return;

  const visible = filterAndSortProducts(CATALOG_PRODUCTS, state);
  meta.textContent = `Mostrando ${visible.length} de ${CATALOG_PRODUCTS.length} piezas`;

  if (visible.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3 class="empty-state__title">No encontramos piezas con ese criterio</h3>
        <p class="empty-state__text">Probá limpiando la búsqueda o seleccionando otra categoría del catálogo.</p>
        <button id="btn-reset-filters" type="button" class="btn btn--dark btn--sm" style="margin-top: 1rem">
          Ver catálogo completo
        </button>
      </div>
    `;
    const resetBtn = document.getElementById('btn-reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.search = '';
        state.category = 'Todas';
        state.sort = 'featured';
        document.getElementById('catalog-search').value = '';
        document.getElementById('catalog-sort').value = 'featured';
        document.getElementById('catalog-search-clear').hidden = true;
        renderCategories();
        renderProductGrid();
      });
    }
    return;
  }

  grid.innerHTML = visible
    .map((product) => {
      const stockClass = product.stock <= 4 ? 'pill-status--warn' : 'pill-status--ok';
      const stockLabel = product.stock <= 4 ? `Últimas ${product.stock} u.` : `Stock: ${product.stock} u.`;

      return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
          <div class="product-card__visual" data-open-modal="${escapeHtml(product.id)}" role="button" tabindex="0" aria-label="Ver ficha técnica de ${escapeHtml(product.name)}">
            ${buildProductBlueprintSvg(product)}
            <span class="product-card__tag">${escapeHtml(product.tag)}</span>
          </div>
          <div class="product-card__body">
            <div class="product-card__meta">
              <span>${escapeHtml(product.category)}</span>
              <span>${escapeHtml(product.sku)}</span>
            </div>
            <h3 class="product-card__title">${escapeHtml(product.name)}</h3>
            <p class="product-card__desc">${escapeHtml(product.shortDesc)}</p>
            <div class="product-card__price-row">
              <span class="product-card__price">${formatArs(product.price)}</span>
              <span class="pill-status ${stockClass}">${escapeHtml(stockLabel)}</span>
            </div>
            <div class="product-card__actions">
              <button type="button" class="btn btn--dark btn--sm" data-add-cart="${escapeHtml(product.id)}">
                Agregar al pedido
              </button>
              <button type="button" class="btn btn--ghost-dark btn--sm" data-open-modal="${escapeHtml(product.id)}">
                Ficha
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderCart() {
  const summary = computeCartSummary(state.cart);
  const itemsWrap = document.getElementById('quote-items');
  const countBadge = document.getElementById('quote-count-badge');
  const mobileCount = document.getElementById('mobile-cart-count');
  const meterLabel = document.getElementById('shipping-meter-label');
  const meterPct = document.getElementById('shipping-meter-pct');
  const meterFill = document.getElementById('shipping-meter-fill');
  const subtotalEl = document.getElementById('quote-subtotal');
  const shippingEl = document.getElementById('quote-shipping');
  const totalEl = document.getElementById('quote-total');

  countBadge.textContent = `${summary.totalUnits} u.`;
  if (mobileCount) mobileCount.textContent = String(summary.totalUnits);

  meterPct.textContent = `${summary.freeShippingProgress}%`;
  meterFill.style.width = `${summary.freeShippingProgress}%`;
  meterFill.classList.toggle('is-free', summary.isFreeShipping);

  if (summary.items.length === 0) {
    meterLabel.textContent = `Envío bonificado desde ${formatArs(FREE_SHIPPING_THRESHOLD)}`;
  } else if (summary.isFreeShipping) {
    meterLabel.textContent = 'Envío bonificado incluido en este pedido';
  } else {
    meterLabel.textContent = `Te faltan ${formatArs(summary.freeShippingRemaining)} para envío bonificado`;
  }

  subtotalEl.textContent = formatArs(summary.subtotal);
  shippingEl.textContent =
    summary.items.length === 0
      ? '-'
      : summary.isFreeShipping
        ? 'Bonificado'
        : formatArs(summary.shippingCost);
  totalEl.textContent = formatArs(summary.total);

  if (summary.items.length === 0) {
    itemsWrap.innerHTML = `
      <div class="quote-empty">
        Todavía no sumaste productos.<br />
        Elegí piezas del catálogo para armar tu presupuesto al instante.
      </div>
    `;
    return;
  }

  itemsWrap.innerHTML = summary.items
    .map(
      ({ product, qty, lineTotal }) => `
        <div class="quote-item">
          <div class="quote-item__top">
            <div>
              <div class="quote-item__name">${escapeHtml(product.name)}</div>
              <div class="quote-item__sku">${escapeHtml(product.sku)} · ${formatArs(product.price)} c/u</div>
            </div>
            <button type="button" class="action-link action-link--danger" data-remove-item="${escapeHtml(product.id)}" aria-label="Quitar ${escapeHtml(product.name)}">
              Quitar
            </button>
          </div>
          <div class="quote-item__bottom">
            <div class="qty-stepper" aria-label="Cantidad de ${escapeHtml(product.name)}">
              <button type="button" class="qty-stepper__btn" data-qty-dec="${escapeHtml(product.id)}" aria-label="Disminuir cantidad">-</button>
              <span class="qty-stepper__val">${qty}</span>
              <button type="button" class="qty-stepper__btn" data-qty-inc="${escapeHtml(product.id)}" ${qty >= product.stock ? 'disabled' : ''} aria-label="Aumentar cantidad">+</button>
            </div>
            <span class="quote-item__subtotal">${formatArs(lineTotal)}</span>
          </div>
        </div>
      `
    )
    .join('');
}

function openProductModal(productId) {
  const product = getProductById(productId);
  if (!product) return;

  state.activeModalProductId = product.id;
  state.modalQty = 1;

  document.getElementById('modal-product-meta').innerHTML = `
    <span>${escapeHtml(product.category)}</span>
    <span>${escapeHtml(product.sku)}</span>
  `;
  document.getElementById('modal-product-title').textContent = product.name;
  document.getElementById('modal-product-preview').innerHTML = buildProductBlueprintSvg(product);
  document.getElementById('modal-product-desc').textContent = product.longDesc;
  document.getElementById('modal-product-price').textContent = formatArs(product.price);
  document.getElementById('modal-product-stock').textContent = `Disponibilidad inmediata: ${product.stock} unidades`;
  document.getElementById('modal-qty-val').textContent = '1';

  document.getElementById('modal-product-specs').innerHTML = product.specs
    .map(
      (spec) => `
        <div class="modal-specs__row">
          <span class="modal-specs__k">${escapeHtml(spec.label)}</span>
          <span class="modal-specs__v">${escapeHtml(spec.value)}</span>
        </div>
      `
    )
    .join('');

  const backdrop = document.getElementById('product-modal-backdrop');
  backdrop.hidden = false;
  document.getElementById('modal-close-btn').focus();
}

function closeProductModal() {
  const backdrop = document.getElementById('product-modal-backdrop');
  backdrop.hidden = true;
  state.activeModalProductId = null;
}

function handleExportPdf() {
  const summary = computeCartSummary(state.cart);
  if (summary.items.length === 0) {
    showToast('Agregá al menos un producto para exportar el presupuesto en PDF.');
    return;
  }

  const clientLabel = state.clientName.trim() || 'Consumidor Final / Consulta Web';
  const rows = summary.items.map(({ product, qty, lineTotal }) => ({
    sku: product.sku,
    name: product.name,
    category: product.category,
    qty: `${qty} u.`,
    unitPrice: formatArs(product.price),
    lineTotal: formatArs(lineTotal)
  }));

  exportToPdf({
    title: 'Presupuesto Casa Sur - Equipamiento y Objetos',
    subtitle: `Emitido el ${new Date().toLocaleDateString('es-AR')} | Validez orientativa: 7 dias`,
    filename: `presupuesto-casa-sur-${new Date().toISOString().slice(0, 10)}`,
    summaryLines: [
      `Cliente / Referencia: ${clientLabel}`,
      `Piezas seleccionadas: ${summary.totalUnits} unidades en ${summary.items.length} articulos`,
      `Subtotal: ${formatArs(summary.subtotal)} | Envio: ${summary.isFreeShipping ? 'Bonificado' : formatArs(summary.shippingCost)}`,
      `Total estimado del pedido: ${formatArs(summary.total)}`
    ],
    columns: [
      { key: 'sku', label: 'SKU', widthRatio: 1.1 },
      { key: 'name', label: 'Producto', widthRatio: 2.5 },
      { key: 'qty', label: 'Cant.', widthRatio: 0.7 },
      { key: 'unitPrice', label: 'Unitario', widthRatio: 1.1 },
      { key: 'lineTotal', label: 'Subtotal', widthRatio: 1.2 }
    ],
    rows
  });

  showToast('Presupuesto PDF generado y descargado.');
}

function handleSendWhatsApp() {
  const summary = computeCartSummary(state.cart);
  if (summary.items.length === 0) {
    showToast('Sumá al menos un producto antes de enviar el pedido por WhatsApp.');
    return;
  }

  const url = buildOrderWhatsAppUrl(summary, state.clientName);
  window.open(url, '_blank', 'noopener,noreferrer');
}

function bindEvents() {
  const searchInput = document.getElementById('catalog-search');
  const clearSearchBtn = document.getElementById('catalog-search-clear');
  const sortSelect = document.getElementById('catalog-sort');
  const categoryFilters = document.getElementById('category-filters');
  const productGrid = document.getElementById('product-grid');
  const quoteItems = document.getElementById('quote-items');
  const clientNameInput = document.getElementById('quote-client-name');

  searchInput.addEventListener('input', (event) => {
    state.search = event.target.value;
    clearSearchBtn.hidden = state.search.trim().length === 0;
    renderProductGrid();
  });

  clearSearchBtn.addEventListener('click', () => {
    state.search = '';
    searchInput.value = '';
    clearSearchBtn.hidden = true;
    renderProductGrid();
    searchInput.focus();
  });

  sortSelect.addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderProductGrid();
  });

  categoryFilters.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.getAttribute('data-category');
    renderCategories();
    renderProductGrid();
  });

  productGrid.addEventListener('click', (event) => {
    const addBtn = event.target.closest('[data-add-cart]');
    if (addBtn) {
      addToCart(addBtn.getAttribute('data-add-cart'), 1);
      return;
    }

    const modalTrigger = event.target.closest('[data-open-modal]');
    if (modalTrigger) {
      openProductModal(modalTrigger.getAttribute('data-open-modal'));
    }
  });

  productGrid.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const modalTrigger = event.target.closest('.product-card__visual[data-open-modal]');
    if (!modalTrigger) return;
    event.preventDefault();
    openProductModal(modalTrigger.getAttribute('data-open-modal'));
  });

  quoteItems.addEventListener('click', (event) => {
    const decBtn = event.target.closest('[data-qty-dec]');
    if (decBtn) {
      updateCartQty(decBtn.getAttribute('data-qty-dec'), -1);
      return;
    }
    const incBtn = event.target.closest('[data-qty-inc]');
    if (incBtn) {
      updateCartQty(incBtn.getAttribute('data-qty-inc'), 1);
      return;
    }
    const removeBtn = event.target.closest('[data-remove-item]');
    if (removeBtn) {
      removeCartItem(removeBtn.getAttribute('data-remove-item'));
    }
  });

  clientNameInput.addEventListener('input', (event) => {
    state.clientName = event.target.value;
  });

  document.getElementById('btn-export-pdf').addEventListener('click', handleExportPdf);
  document.getElementById('btn-send-whatsapp').addEventListener('click', handleSendWhatsApp);
  document.getElementById('btn-clear-cart').addEventListener('click', () => {
    if (state.cart.length === 0) return;
    state.cart = [];
    persistCart();
    renderCart();
    showToast('Pedido vaciado.');
  });

  // Eventos del modal
  const backdrop = document.getElementById('product-modal-backdrop');
  document.getElementById('modal-close-btn').addEventListener('click', closeProductModal);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeProductModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !backdrop.hidden) closeProductModal();
  });

  document.getElementById('modal-qty-dec').addEventListener('click', () => {
    if (state.modalQty <= 1) return;
    state.modalQty -= 1;
    document.getElementById('modal-qty-val').textContent = String(state.modalQty);
  });

  document.getElementById('modal-qty-inc').addEventListener('click', () => {
    const product = getProductById(state.activeModalProductId);
    if (!product || state.modalQty >= product.stock) return;
    state.modalQty += 1;
    document.getElementById('modal-qty-val').textContent = String(state.modalQty);
  });

  document.getElementById('modal-add-btn').addEventListener('click', () => {
    if (!state.activeModalProductId) return;
    addToCart(state.activeModalProductId, state.modalQty);
    closeProductModal();
  });
}

function init() {
  hydrateStaticWhatsAppLinks();
  const totalItemsEl = document.getElementById('hero-total-items');
  if (totalItemsEl) totalItemsEl.textContent = `${CATALOG_PRODUCTS.length} piezas`;

  renderCategories();
  renderProductGrid();
  renderCart();
  bindEvents();
}

document.addEventListener('DOMContentLoaded', init);
