/**
 * Lógica interactiva de la Suite de Automatización con IA — TALVEN.
 * Incluye clasificador NLP determinístico para WhatsApp Business, registro persistente en CRM/Tickets
 * y simulador paso a paso de flujos operativos automatizados con exportación JSON, CSV y PDF.
 */

import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';
import { loadDemoState, saveDemoState, resetDemoState } from './storage.js';
import { exportToCsv, exportToJson, exportToPdf } from './dataTransfer.js';
import { formatARS } from './presets.js';

const STORAGE_KEY = 'ia_suite_v1';

const INITIAL_GREETING =
  'Hola, bienvenido al canal comercial de Ferretería Técnica del Sur. Soy el asistente automático conectado al stock y lista de precios. Podés consultarme disponibilidad, pedir un presupuesto con cantidades, consultar horarios y envíos, informar un inconveniente con un pedido o coordinar una reunión comercial.';

const QUICK_PROMPTS = Object.freeze([
  'Hola, tenés stock de taladro percutor y cuánto sale?',
  'Necesito presupuesto por 15 rollos de cable 2.5mm',
  'Qué horarios tienen y hacen envíos?',
  'Tuve un problema con el pedido #1042, llegó incompleto',
  'Quiero coordinar una reunión comercial'
]);

const CATALOG = Object.freeze([
  {
    sku: 'FER-001',
    nombre: 'Taladro percutor 750W',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 98500,
    stock: 14,
    minimo: 5,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['taladro', 'percutor', '750w', 'agujereadora', 'fer-001']
  },
  {
    sku: 'FER-002',
    nombre: 'Amoladora angular 115mm',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 76200,
    stock: 3,
    minimo: 6,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['amoladora', 'angular', 'moladora', 'fer-002']
  },
  {
    sku: 'ELE-014',
    nombre: 'Cable unipolar 2.5mm (rollo 100m)',
    unidad: 'rollo',
    unidadPlural: 'rollos',
    precio: 62400,
    stock: 22,
    minimo: 10,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['cable', 'unipolar', '2.5mm', '2,5mm', '2.5', 'rollo', 'rollos', 'ele-014']
  },
  {
    sku: 'ELE-022',
    nombre: 'Llave térmica bipolar 20A',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 11800,
    stock: 4,
    minimo: 12,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['termica', 'bipolar', '20a', 'disyuntor', 'llave termica', 'ele-022']
  },
  {
    sku: 'FIJ-008',
    nombre: 'Caja tornillos autoperforantes x500',
    unidad: 'caja',
    unidadPlural: 'cajas',
    precio: 14900,
    stock: 38,
    minimo: 15,
    proveedor: 'Metalmecánica Litoral',
    keywords: ['tornillo', 'tornillos', 'autoperforante', 'autoperforantes', 'fijacion', 'fij-008']
  },
  {
    sku: 'PIN-031',
    nombre: 'Látex interior lavable 20L blanco',
    unidad: 'balde',
    unidadPlural: 'baldes',
    precio: 84000,
    stock: 9,
    minimo: 6,
    proveedor: 'Pinturas del Plata',
    keywords: ['latex', 'pintura', 'lavable', '20l', 'balde', 'pin-031']
  },
  {
    sku: 'PLO-019',
    nombre: 'Llave esférica bronce 3/4',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 16500,
    stock: 2,
    minimo: 8,
    proveedor: 'Sanitarios Roca Sur',
    keywords: ['esferica', 'bronce', '3/4', 'plomeria', 'valvula', 'plo-019']
  },
  {
    sku: 'DIS-040',
    nombre: 'Disco de corte metal 115mm (pack x10)',
    unidad: 'pack',
    unidadPlural: 'packs',
    precio: 19600,
    stock: 27,
    minimo: 10,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['disco', 'discos', 'corte', 'metal', 'dis-040']
  }
]);

const INTENT_LABELS = Object.freeze({
  consulta_stock: 'Consulta de stock y precio',
  pedido_presupuesto: 'Solicitud de presupuesto',
  info_comercial: 'Información comercial y envíos',
  reclamo_derivacion: 'Reclamo / Derivación prioritaria',
  agenda_reunion: 'Coordinación de reunión comercial',
  consulta_general: 'Consulta comercial general'
});

const SPANISH_NUMBERS = Object.freeze({
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  doce: 12,
  quince: 15,
  veinte: 20,
  treinta: 30,
  cincuenta: 50
});

const WORKFLOW_TEMPLATES = Object.freeze([
  {
    id: 'leads_web',
    code: 'FLUJO 01',
    title: 'Calificación de consultas web -> CRM -> Aviso WhatsApp',
    shortDesc: 'Clasifica consultas entrantes, calcula prioridad comercial, crea la oportunidad en CRM y avisa al vendedor.',
    weeklyHoursSaved: 6.5,
    hoursBasis: 'Base: 45 consultas web semanales (~8,5 min/consulta)',
    primaryLabel: 'Nombre / Empresa',
    secondaryLabel: 'Canal de origen',
    secondaryOptions: ['Formulario web', 'Campaña de búsqueda', 'Correo comercial'],
    payloadLabel: 'Mensaje recibido del potencial cliente',
    samples: [
      {
        primary: 'Constructora Delta S.R.L.',
        secondary: 'Formulario web',
        payload:
          'Hola, somos una constructora de Zona Norte. Necesitamos cotizar 40 rollos de cable 2.5mm y 10 taladros percutores con entrega urgente antes del viernes. Contacto: compras@deltaconstructora.com.ar / Tel 11 5842-9910.'
      },
      {
        primary: 'Estudio Arq. Méndez y Asoc.',
        secondary: 'Campaña de búsqueda',
        payload:
          'Buen día, queremos abrir cuenta corriente mayorista para compras mensuales de pintura látex 20L y fijaciones para tres obras en CABA. Nos pueden llamar hoy a la tarde al 11 4390-2214?'
      },
      {
        primary: 'Martín Pereyra',
        secondary: 'Correo comercial',
        payload:
          'Quisiera consultar lista de precios actualizada y horarios de retiro en sucursal para comprar 2 amoladoras angulares la semana próxima.'
      }
    ],
    nodes: [
      {
        id: 'ingest',
        title: 'Recepción y normalización',
        desc: 'Captura el webhook del formulario, limpia espacios y estandariza datos de contacto.',
        optional: false,
        delayMs: 360
      },
      {
        id: 'classify',
        title: 'Clasificación y scoring IA',
        desc: 'Evalúa intención, urgencia, volumen estimado y asigna puntaje comercial (0-100).',
        optional: false,
        delayMs: 520
      },
      {
        id: 'crm',
        title: 'Alta automática en CRM',
        desc: 'Crea la ficha de oportunidad, asigna ejecutivo responsable y fija SLA de respuesta.',
        optional: false,
        delayMs: 410
      },
      {
        id: 'email',
        title: 'Enviar copia por correo',
        desc: 'Remite ficha resumida a gerencia comercial con el historial del canal.',
        optional: true,
        delayMs: 320
      },
      {
        id: 'whatsapp',
        title: 'Notificar por WhatsApp',
        desc: 'Dispara alerta al celular del vendedor asignado con enlace directo de contacto.',
        optional: true,
        delayMs: 340
      }
    ]
  },
  {
    id: 'comprobantes',
    code: 'FLUJO 02',
    title: 'Lectura de comprobante / pedido -> Carga en Gestión -> Alerta de vencimiento',
    shortDesc: 'Extrae datos fiscales y montos desde comprobantes recibidos, los impacta en Gestión y programa avisos de pago.',
    weeklyHoursSaved: 9.0,
    hoursBasis: 'Base: 60 comprobantes y órdenes semanales (~9 min/doc)',
    primaryLabel: 'Proveedor / Emisor',
    secondaryLabel: 'Tipo de comprobante',
    secondaryOptions: ['Factura A', 'Orden de compra', 'Remito valorizado'],
    payloadLabel: 'Texto extraído o pegado del comprobante',
    samples: [
      {
        primary: 'ElectroNorte Distribuidora',
        secondary: 'Factura A',
        payload:
          'Factura A Nro 0004-00018422 | CUIT 30-71458920-4 | Emisión: 19/12/2026 | Vencimiento: 29/12/2026 | Detalle: 20 rollos cable unipolar 2.5mm + 15 llaves térmicas 20A | Subtotal: $ 1.177.685 | IVA 21%: $ 247.315 | Total: $ 1.425.000'
      },
      {
        primary: 'Obras Civiles Berazategui SRL',
        secondary: 'Orden de compra',
        payload:
          'OC Nro 0009-00004118 | CUIT 30-70981234-9 | Emisión: 19/12/2026 | Vencimiento: 24/12/2026 | Detalle: 8 baldes látex lavable 20L + 12 cajas tornillos autoperforantes | Total: $ 850.800 | Condición: Cuenta corriente 15 días'
      },
      {
        primary: 'Herramientas Andinas S.A.',
        secondary: 'Remito valorizado',
        payload:
          'Remito R Nro 0002-00009310 | CUIT 30-68224110-2 | Fecha: 19/12/2026 | Vencimiento: 05/01/2027 | Detalle: 6 taladros percutores 750W + 5 amoladoras 115mm | Total: $ 972.000'
      }
    ],
    nodes: [
      {
        id: 'ingest',
        title: 'Ingesta de comprobante',
        desc: 'Recibe el texto o adjunto desde casilla dedicada y verifica integridad documental.',
        optional: false,
        delayMs: 340
      },
      {
        id: 'extract',
        title: 'Extracción estructurada (OCR + IA)',
        desc: 'Identifica número de comprobante, CUIT, fecha de vencimiento e importe total.',
        optional: false,
        delayMs: 560
      },
      {
        id: 'erp',
        title: 'Validación y carga en Gestión',
        desc: 'Controla duplicados por número y CUIT, y registra el movimiento en cuentas a pagar/cobrar.',
        optional: false,
        delayMs: 430
      },
      {
        id: 'email',
        title: 'Enviar copia por correo',
        desc: 'Reenvía respaldo estructurado al estudio contable y carpeta mensual de administración.',
        optional: true,
        delayMs: 310
      },
      {
        id: 'whatsapp',
        title: 'Notificar por WhatsApp',
        desc: 'Agenda alerta automática 48 hs antes del vencimiento para tesorería.',
        optional: true,
        delayMs: 350
      }
    ]
  },
  {
    id: 'reposicion_stock',
    code: 'FLUJO 03',
    title: 'Detección de stock bajo mínimo -> Cálculo de reposición -> Orden al proveedor',
    shortDesc: 'Audita niveles de inventario, calcula lotes óptimos de compra y emite órdenes agrupadas por proveedor.',
    weeklyHoursSaved: 5.5,
    hoursBasis: 'Base: control diario de inventario y armado de órdenes',
    primaryLabel: 'Depósito / Sucursal',
    secondaryLabel: 'Política de reposición',
    secondaryOptions: ['Cobertura 15 días (x2 mínimo)', 'Cobertura 30 días (x3 mínimo)', 'Reposición exacta al mínimo'],
    payloadLabel: 'Lectura de artículos (SKU | Nombre | Stock | Min | Costo | Proveedor)',
    samples: [
      {
        primary: 'Depósito Central — Avellaneda',
        secondary: 'Cobertura 15 días (x2 mínimo)',
        payload:
          'FER-002 | Amoladora angular 115mm | Stock: 3 | Min: 6 | Costo: 49500 | Prov: Herramientas Andinas S.A.\nELE-022 | Llave térmica bipolar 20A | Stock: 4 | Min: 12 | Costo: 7200 | Prov: ElectroNorte Distribuidora\nPLO-019 | Llave esférica bronce 3/4 | Stock: 2 | Min: 8 | Costo: 10200 | Prov: Sanitarios Roca Sur'
      },
      {
        primary: 'Sucursal Zona Norte — Munro',
        secondary: 'Cobertura 30 días (x3 mínimo)',
        payload:
          'PIN-031 | Látex interior lavable 20L blanco | Stock: 3 | Min: 6 | Costo: 56000 | Prov: Pinturas del Plata\nELE-014 | Cable unipolar 2.5mm rollo 100m | Stock: 5 | Min: 10 | Costo: 43000 | Prov: ElectroNorte Distribuidora\nFER-001 | Taladro percutor 750W | Stock: 14 | Min: 5 | Costo: 64000 | Prov: Herramientas Andinas S.A.'
      },
      {
        primary: 'Centro de Distribución Mayorista',
        secondary: 'Reposición exacta al mínimo',
        payload:
          'ALM-014 | Yerba mate 500g pack x10 | Stock: 9 | Min: 18 | Costo: 20400 | Prov: Cooperativa Misionera\nLIM-205 | Detergente concentrado 5L bidón x4 | Stock: 6 | Min: 12 | Costo: 22800 | Prov: Química Oeste SRL\nDES-408 | Bandeja térmica 103 bolsa x200 | Stock: 4 | Min: 15 | Costo: 12700 | Prov: Envases Sur S.A.'
      }
    ],
    nodes: [
      {
        id: 'scan',
        title: 'Escaneo de inventario',
        desc: 'Procesa el corte actual de existencias y separa artículos por debajo del stock mínimo.',
        optional: false,
        delayMs: 370
      },
      {
        id: 'calc',
        title: 'Cálculo de reposición',
        desc: 'Aplica la política de cobertura seleccionada y estima inversión neta por artículo.',
        optional: false,
        delayMs: 490
      },
      {
        id: 'order',
        title: 'Generación de orden al proveedor',
        desc: 'Agrupa ítems críticos por proveedor y emite órdenes de compra en borrador aprobado.',
        optional: false,
        delayMs: 440
      },
      {
        id: 'email',
        title: 'Enviar copia por correo',
        desc: 'Despacha el detalle de cada orden de compra a las casillas de los proveedores.',
        optional: true,
        delayMs: 320
      },
      {
        id: 'whatsapp',
        title: 'Notificar por WhatsApp',
        desc: 'Envía resumen ejecutivo al encargado de compras con monto total a autorizar.',
        optional: true,
        delayMs: 340
      }
    ]
  }
]);

function createDefaultState() {
  return {
    activeTab: 'whatsapp',
    chatMessages: [
      {
        id: 'msg-init',
        sender: 'assistant',
        text: INITIAL_GREETING,
        time: formatCurrentTime(),
        escalated: false
      }
    ],
    records: [],
    lastInspection: null,
    counters: {
      quote: 310,
      ticket: 1043,
      lead: 520,
      workflowRuns: 0
    },
    workflow: {
      selectedId: 'leads_web',
      sampleIndex: 0,
      toggles: {
        email: true,
        whatsapp: true
      },
      lastRun: null
    }
  };
}

let state = loadDemoState(STORAGE_KEY, createDefaultState);
let isSendingChat = false;
let isRunningWorkflow = false;
let workflowRunToken = 0;
let toastTimer = null;

/* ==========================================================================
 * Utilidades generales
 * ========================================================================== */

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

function formatIsoStamp() {
  const now = new Date();
  return now.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showToast(message) {
  const el = document.getElementById('demo-toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

function persistState() {
  saveDemoState(STORAGE_KEY, state);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ==========================================================================
 * Motor NLP determinístico para el Asistente de WhatsApp (Pestaña 1)
 * ========================================================================== */

/**
 * Busca el producto del catálogo con mayor coincidencia sobre el texto normalizado.
 *
 * Precondiciones:
 * - `normalized` es una cadena en minúsculas sin tildes.
 *
 * Postcondiciones:
 * - Devuelve el objeto de producto con mayor puntaje de coincidencia o `null` si no hay coincidencias.
 */
function matchCatalogProduct(normalized) {
  let bestProduct = null;
  let bestScore = 0;

  CATALOG.forEach((product) => {
    let score = 0;
    product.keywords.forEach((kw) => {
      const cleanKw = normalizeText(kw);
      if (normalized.includes(cleanKw)) {
        score += cleanKw.length >= 6 ? 3 : 2;
      }
    });
    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  });

  return bestScore > 0 ? bestProduct : null;
}

/**
 * Extrae una cantidad entera solicitada ignorando especificaciones técnicas y números de pedido.
 *
 * Precondiciones:
 * - `rawText` es el mensaje original ingresado por el usuario.
 *
 * Postcondiciones:
 * - Devuelve un entero positivo (entre 1 y 9999) o `null` si no se especificó una cantidad.
 */
function extractRequestedQuantity(rawText) {
  const cleaned = normalizeText(rawText)
    .replace(/#\s*[a-z0-9-]+/g, ' ')
    .replace(/pedido\s*(?:n[°ºo.]?|num(?:ero)?)?\s*\d+/g, ' ')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:mm|cm|m|w|a|v|l|kg|gr|ml)\b/g, ' ')
    .replace(/\b3\/4\b|\b1\/2\b|\bx\s*500\b|\bx\s*10\b/g, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ');

  const digitMatch = cleaned.match(
    /(?:por|de|x|quiero|necesito|cotizar|pedir|encargar|dame|pasame)?\s*\b(\d{1,4})\b(?:\s*(?:unidades?|rollos?|cajas?|baldes?|packs?|bultos?|piezas?|juegos?))?/
  );
  if (digitMatch) {
    const qty = Number.parseInt(digitMatch[1], 10);
    if (Number.isFinite(qty) && qty > 0 && qty <= 9999) {
      return qty;
    }
  }

  const tokens = cleaned.split(/[^a-z]+/).filter(Boolean);
  const nonItemNouns = new Set([
    'problema',
    'inconveniente',
    'reclamo',
    'pedido',
    'presupuesto',
    'cotizacion',
    'reunion',
    'llamada',
    'visita',
    'operador',
    'asesor',
    'vendedor',
    'humano',
    'persona',
    'consulta',
    'envio',
    'descuento',
    'cuenta',
    'factura',
    'correo',
    'mail'
  ]);

  for (let i = 0; i < tokens.length; i += 1) {
    const word = tokens[i];
    if (SPANISH_NUMBERS[word]) {
      const nextWord = tokens[i + 1] || '';
      if ((word === 'un' || word === 'una') && nonItemNouns.has(nextWord)) {
        continue;
      }
      return SPANISH_NUMBERS[word];
    }
  }

  return null;
}

/**
 * Clasifica un mensaje comercial en español argentino, extrae entidades y resuelve respuesta y registro CRM.
 *
 * Precondiciones:
 * - `rawText` es una cadena no vacía enviada desde el simulador de chat.
 *
 * Postcondiciones:
 * - Devuelve `{ intent, intentLabel, confidence, action, escalated, latencyMs, entities, replyText, crmRecord, technicalPayload }`.
 */
function classifyCustomerMessage(rawText) {
  const text = String(rawText || '').trim();
  const norm = normalizeText(text);

  const product = matchCatalogProduct(norm);
  const quantity = extractRequestedQuantity(text);
  const orderMatch = text.match(/#\s*([A-Za-z0-9-]{3,12})|pedido\s*(?:n[°ºo.]?|num(?:ero)?)?\s*#?\s*([0-9]{3,8})/i);
  const orderNumber = orderMatch ? `#${(orderMatch[1] || orderMatch[2]).toUpperCase()}` : null;
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/\b(?:\+?54\s*9?\s*)?11[\s-]?\d{4}[\s-]?\d{4}\b/);

  const countHits = (words) => words.reduce((acc, w) => (norm.includes(w) ? acc + 1 : acc), 0);

  const scores = {
    reclamo_derivacion:
      countHits([
        'problema',
        'incompleto',
        'roto',
        'falla',
        'reclamo',
        'queja',
        'demora',
        'no llego',
        'faltante',
        'equivocado',
        'devolucion',
        'cancelar',
        'mal estado',
        'operador',
        'humano',
        'persona',
        'reembolso'
      ]) *
        3 +
      (orderNumber ? 3 : 0),
    agenda_reunion:
      countHits([
        'reunion',
        'coordinar',
        'agendar',
        'llamada',
        'visita',
        'vendedor',
        'asesor comercial',
        'cuenta corriente',
        'mayorista',
        'entrevista',
        'presentacion'
      ]) * 3,
    pedido_presupuesto:
      countHits([
        'presupuesto',
        'cotizacion',
        'cotizar',
        'presupuestar',
        'necesito',
        'quiero',
        'comprar',
        'encargar',
        'factura',
        'orden'
      ]) *
        2 +
      (product && quantity ? 4 : 0),
    consulta_stock:
      countHits([
        'stock',
        'disponible',
        'disponibilidad',
        'tenes',
        'tienen',
        'hay',
        'cuanto sale',
        'precio',
        'valor',
        'cuesta',
        'sale',
        'catalogo'
      ]) *
        2 +
      (product && !quantity ? 3 : 0),
    info_comercial:
      countHits([
        'horario',
        'horarios',
        'envio',
        'envios',
        'flete',
        'entrega',
        'direccion',
        'ubicacion',
        'donde estan',
        'pago',
        'pagos',
        'transferencia',
        'tarjeta',
        'cuotas',
        'sabado',
        'retiro',
        'sucursal',
        'abierto'
      ]) * 2.5
  };

  let intent = 'consulta_general';
  let topScore = 0;
  Object.entries(scores).forEach(([key, val]) => {
    if (val > topScore) {
      topScore = val;
      intent = key;
    }
  });

  // Regla de prioridad: reclamos y escalamiento humano siempre prevalecen si hay señales fuertes.
  if (scores.reclamo_derivacion >= 4) {
    intent = 'reclamo_derivacion';
    topScore = scores.reclamo_derivacion;
  }

  const confidence =
    intent === 'consulta_general'
      ? 68
      : Math.min(98, Math.round(76 + Math.min(topScore, 10) * 2.1));

  const latencyMs = 310 + ((text.length * 17) % 340);
  const entities = {};
  if (product) {
    entities.producto = product.nombre;
    entities.sku = product.sku;
  }
  if (quantity && (product || intent === 'pedido_presupuesto')) {
    entities.cantidad = quantity;
  }
  if (orderNumber) entities.pedido = orderNumber;
  if (emailMatch) entities.correo = emailMatch[0];
  if (phoneMatch) entities.telefono = phoneMatch[0];

  let action = 'Respuesta informativa';
  let escalated = false;
  let replyText = '';
  let crmRecord = null;
  let quoteSummary = null;

  if (intent === 'reclamo_derivacion') {
    action = 'Derivación a operador';
    escalated = true;
    state.counters.ticket += 1;
    const ticketId = `TKT-${state.counters.ticket}`;
    entities.prioridad = 'Alta';
    entities.ticket = ticketId;

    const orderRef = orderNumber ? ` asociado al pedido ${orderNumber}` : '';
    replyText =
      `Lamentamos el inconveniente${orderRef}. Ya generamos el ticket prioritario ${ticketId} y derivamos tu caso al equipo de Postventa.\n\n` +
      `Un operador se va a comunicar con vos en los próximos 15 minutos con el detalle del despacho para resolverlo hoy mismo.`;

    crmRecord = {
      code: ticketId,
      time: formatCurrentTime(),
      type: 'Ticket Postventa',
      intent,
      detail: orderNumber ? `Reclamo pedido ${orderNumber}: ${text.slice(0, 65)}` : `Derivación manual: ${text.slice(0, 68)}`,
      amount: 0,
      status: 'Derivado a operador',
      statusTone: 'danger'
    };
  } else if (intent === 'pedido_presupuesto') {
    action = product && quantity ? 'Cálculo de cotización' : 'Registro en CRM';
    state.counters.quote += 1;
    const quoteId = `PRE-${state.counters.quote}`;
    entities.cotizacion = quoteId;

    if (product && quantity) {
      const subtotal = product.precio * quantity;
      const hasDiscount = quantity >= 10 || subtotal >= 500000;
      const discount = hasDiscount ? Math.round(subtotal * 0.05) : 0;
      const total = subtotal - discount;
      const stockStatus =
        quantity <= product.stock
          ? `Stock inmediato disponible (${product.stock} en depósito).`
          : `Disponemos de ${product.stock} para entrega inmediata y el saldo restante (${quantity - product.stock}) ingresa en 48 hs hábiles.`;

      entities.monto_estimado = formatARS(total);
      if (hasDiscount) entities.bonificacion = '5% por volumen';

      quoteSummary = {
        codigo: quoteId,
        sku: product.sku,
        cantidad: quantity,
        precio_unitario: product.precio,
        descuento: discount,
        total
      };

      const unitWord = quantity === 1 ? product.unidad : product.unidadPlural;
      replyText =
        `Presupuesto preliminar ${quoteId}:\n` +
        `- Artículo: ${product.nombre} (${product.sku})\n` +
        `- Cantidad: ${quantity} ${unitWord} x ${formatARS(product.precio)}\n` +
        (hasDiscount ? `- Bonificación volumen (5%): -${formatARS(discount)}\n` : '') +
        `- Total estimado: ${formatARS(total)}\n\n` +
        `${stockStatus} Si me confirmás razón social o CUIT, te emitimos la proforma formal para transferencia o cuenta corriente.`;

      crmRecord = {
        code: quoteId,
        time: formatCurrentTime(),
        type: 'Cotización',
        intent,
        detail: `${quantity} x ${product.nombre}`,
        amount: total,
        status: 'Cotizado',
        statusTone: 'ok'
      };
    } else if (product) {
      entities.precio_unitario = formatARS(product.precio);
      replyText =
        `Para cotizarte ${product.nombre} (${product.sku}), el precio unitario de lista es ${formatARS(product.precio)} y actualmente contamos con ${product.stock} ${product.unidadPlural} en stock.\n\n` +
        `Indicame cuántas unidades necesitás y si requerís envío para calcular el total y la bonificación por volumen.`;

      crmRecord = {
        code: quoteId,
        time: formatCurrentTime(),
        type: 'Oportunidad',
        intent,
        detail: `Solicitud de cotización sin cantidad: ${product.nombre}`,
        amount: product.precio,
        status: 'En seguimiento',
        statusTone: 'warn'
      };
    } else {
      replyText =
        `Con gusto te armamos el presupuesto (${quoteId}). Indicame qué artículo y cantidad necesitás — por ejemplo: "10 rollos de cable 2.5mm" o "4 taladros percutores" — y te calculo el total en el acto.`;

      crmRecord = {
        code: quoteId,
        time: formatCurrentTime(),
        type: 'Oportunidad',
        intent,
        detail: `Pedido de presupuesto general: ${text.slice(0, 65)}`,
        amount: 0,
        status: 'Pendiente detalle',
        statusTone: 'warn'
      };
    }
  } else if (intent === 'consulta_stock') {
    action = 'Consulta de stock';
    state.counters.lead += 1;
    const leadId = `CRM-${state.counters.lead}`;

    if (product) {
      const levelNote =
        product.stock <= product.minimo
          ? `Últimas ${product.stock} ${product.unidadPlural} disponibles (stock ajustado).`
          : `Sí, tenemos ${product.stock} ${product.unidadPlural} en stock para entrega inmediata.`;
      entities.stock_actual = `${product.stock} ${product.unidadPlural}`;
      entities.precio_unitario = formatARS(product.precio);

      replyText =
        `${levelNote}\n\n` +
        `- Artículo: ${product.nombre} (${product.sku})\n` +
        `- Precio de lista: ${formatARS(product.precio)}\n\n` +
        `Si querés que te reserve unidades o arme un presupuesto por cantidad, decime cuántas necesitás.`;

      crmRecord = {
        code: leadId,
        time: formatCurrentTime(),
        type: 'Consulta stock',
        intent,
        detail: `${product.nombre} (${product.sku})`,
        amount: product.precio,
        status: 'Respondido',
        statusTone: 'ok'
      };
    } else {
      replyText =
        `Consulté nuestro catálogo conectado (herramientas eléctricas, cableado, llaves térmicas, fijaciones, pinturería y plomería). Decime el nombre del artículo o SKU — podés abrir "Ver catálogo" arriba — y te confirmo stock y precio al instante.`;

      crmRecord = {
        code: leadId,
        time: formatCurrentTime(),
        type: 'Consulta stock',
        intent,
        detail: `Consulta sin SKU exacto: ${text.slice(0, 65)}`,
        amount: 0,
        status: 'Respondido',
        statusTone: 'ok'
      };
    }
  } else if (intent === 'agenda_reunion') {
    action = 'Registro en CRM';
    state.counters.lead += 1;
    const leadId = `CRM-${state.counters.lead}`;
    entities.motivo = 'Reunión comercial / cuenta empresas';
    entities.lead_crm = leadId;

    replyText =
      `Registramos tu solicitud comercial bajo la referencia ${leadId}. Podemos coordinar una reunión breve (20 minutos) por videollamada o presencial:\n` +
      `- Opción A: Mañana a las 10:00 hs\n` +
      `- Opción B: Mañana a las 15:30 hs\n\n` +
      `Decime qué franja te queda mejor y el nombre de tu empresa para enviarte la confirmación.`;

    crmRecord = {
      code: leadId,
      time: formatCurrentTime(),
      type: 'Reunión comercial',
      intent,
      detail: `Solicitud de agenda comercial: ${text.slice(0, 64)}`,
      amount: 0,
      status: 'Agendar',
      statusTone: 'warn'
    };
  } else if (intent === 'info_comercial') {
    action = 'Respuesta informativa';
    state.counters.lead += 1;
    const leadId = `CRM-${state.counters.lead}`;
    entities.tema = 'Horarios, envíos y medios de pago';

    replyText =
      `Estos son nuestros horarios y condiciones de entrega:\n` +
      `- Atención en depósito y WhatsApp: Lunes a Viernes de 8:30 a 18:00 hs | Sábados de 9:00 a 13:00 hs.\n` +
      `- Envíos: Entrega en el día en CABA y GBA para pedidos confirmados antes de las 13:00 hs. Despachos al interior por expreso en 24-48 hs.\n` +
      `- Pagos: Transferencia bancaria, débito, crédito y cuenta corriente habilitada para empresas.\n\n` +
      `Si necesitás cotizar un envío, indicame tu localidad y los artículos.`;

    crmRecord = {
      code: leadId,
      time: formatCurrentTime(),
      type: 'Info comercial',
      intent,
      detail: 'Consulta sobre horarios, envíos o medios de pago',
      amount: 0,
      status: 'Respondido',
      statusTone: 'ok'
    };
  } else {
    action = 'Respuesta informativa';
    state.counters.lead += 1;
    const leadId = `CRM-${state.counters.lead}`;
    entities.resolucion = 'Guía inicial / disponible escalamiento';

    replyText =
      `Recibí tu consulta ("${text.slice(0, 70)}"). Para ayudarte más rápido podés escribirme:\n` +
      `- Un artículo para ver stock y precio (ej: "tenés taladro percutor?")\n` +
      `- Cantidad y producto para presupuestar al instante (ej: "15 rollos de cable 2.5mm")\n` +
      `- "Hablar con un operador" si preferís atención humana directa.`;

    crmRecord = {
      code: leadId,
      time: formatCurrentTime(),
      type: 'Consulta general',
      intent,
      detail: text.slice(0, 72),
      amount: 0,
      status: 'Respondido',
      statusTone: 'ok'
    };
  }

  const technicalPayload = {
    motor: 'talven-nlp-comercial-v1',
    marca_horaria: formatIsoStamp(),
    intencion: intent,
    confianza: Number((confidence / 100).toFixed(2)),
    accion: action,
    derivacion_humana: escalated,
    latencia_ms: latencyMs,
    entidades: entities,
    ...(quoteSummary ? { cotizacion: quoteSummary } : {})
  };

  return {
    intent,
    intentLabel: INTENT_LABELS[intent],
    confidence,
    action,
    escalated,
    latencyMs,
    timestamp: formatCurrentTime(),
    entities,
    replyText,
    crmRecord,
    technicalPayload
  };
}

/* ==========================================================================
 * Motor de transformación real para el Simulador de Flujos (Pestaña 2)
 * ========================================================================== */

/**
 * Ejecuta la transformación de datos de un nodo específico según la plantilla y el payload editado.
 *
 * Precondiciones:
 * - `templateId` corresponde a una plantilla válida de `WORKFLOW_TEMPLATES`.
 * - `nodeId` es el identificador del paso actual y `input` contiene `{ primary, secondary, payload }`.
 *
 * Postcondiciones:
 * - Devuelve un objeto JSON estructurado que representa la salida real de ese nodo y actualiza `context`.
 */
function executeWorkflowNode(templateId, nodeId, input, context) {
  const rawPayload = String(input.payload || '').trim();
  const normPayload = normalizeText(rawPayload);

  if (templateId === 'leads_web') {
    if (nodeId === 'ingest') {
      const email = (rawPayload.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/) || [null])[0];
      const phone = (rawPayload.match(/\b(?:\+?54\s*9?\s*)?11[\s-]?\d{4}[\s-]?\d{4}\b/) || [null])[0];
      context.email = email || 'sin-correo-detectado';
      context.phone = phone || 'sin-telefono-detectado';
      return {
        evento: 'webhook.consulta_web',
        origen: input.secondary,
        remitente: input.primary || 'Sin razón social',
        contacto_detectado: { correo: context.email, telefono: context.phone },
        longitud_mensaje: rawPayload.length,
        estado_validacion: 'payload_normalizado'
      };
    }

    if (nodeId === 'classify') {
      const urgent = /urgente|hoy|viernes|inmediat|obra|mayorista/.test(normPayload);
      const corporate = /s\.?r\.?l|s\.?a\.?|constructora|estudio|empresa|cuenta corriente|mayorista/.test(normPayload);
      const product = matchCatalogProduct(normPayload);
      const qty = extractRequestedQuantity(rawPayload);
      const score = Math.min(99, 52 + (urgent ? 20 : 0) + (corporate ? 16 : 0) + (qty && qty >= 10 ? 11 : 5));
      const priority = score >= 82 ? 'Alta' : score >= 68 ? 'Media' : 'Normal';

      context.score = score;
      context.priority = priority;
      context.productName = product ? product.nombre : 'Consulta multiproducto';
      context.estimatedTicket = product && qty ? formatARS(product.precio * qty) : 'A relevar';

      return {
        intencion: corporate ? 'cotizacion_corporativa' : 'consulta_comercial',
        perfil_cliente: corporate ? 'Empresa / B2B' : 'Consumidor / Minorista',
        urgencia_detectada: urgent ? 'Alta' : 'Estándar',
        articulo_principal: context.productName,
        volumen_estimado: context.estimatedTicket,
        puntaje_ia: score,
        prioridad: priority
      };
    }

    if (nodeId === 'crm') {
      const leadId = `LEAD-${Math.floor(4100 + Math.random() * 800)}`;
      const owner = context.priority === 'Alta' ? 'Ejecutivo Cuentas Empresas' : 'Mesa Comercial General';
      const sla = context.priority === 'Alta' ? '15 minutos' : '2 horas hábiles';
      context.leadId = leadId;
      context.owner = owner;
      return {
        registro_crm: leadId,
        empresa: input.primary || 'Sin especificar',
        etapa_inicial: 'Calificado por IA',
        responsable_asignado: owner,
        sla_primera_respuesta: sla,
        prioridad: context.priority
      };
    }

    if (nodeId === 'email') {
      return {
        accion: 'correo_enviado',
        destinatario: 'comercial@empresa-demo.com.ar',
        asunto: `[${context.priority}] Nuevo lead ${context.leadId} - ${input.primary}`,
        adjunto_ficha: true,
        estado_entrega: 'aceptado_smtp'
      };
    }

    if (nodeId === 'whatsapp') {
      return {
        accion: 'aviso_whatsapp_enviado',
        destinatario: context.owner,
        mensaje: `Nuevo lead ${context.leadId} (${input.primary}) | Prioridad ${context.priority} | Score ${context.score}/100 | Contacto: ${context.phone}`,
        estado_api: 'entregado'
      };
    }
  }

  if (templateId === 'comprobantes') {
    if (nodeId === 'ingest') {
      context.docType = input.secondary;
      return {
        canal: 'casilla-comprobantes@empresa-demo.com.ar',
        emisor_declarado: input.primary || 'Emisor sin identificar',
        tipo_documento: input.secondary,
        caracteres_analizados: rawPayload.length,
        estado: 'listo_para_extraccion'
      };
    }

    if (nodeId === 'extract') {
      const cuit = (rawPayload.match(/\b\d{2}-\d{8}-\d\b/) || ['30-00000000-0'])[0];
      const compNum = (rawPayload.match(/\b\d{4}-\d{8}\b/) || ['0001-00000000'])[0];
      const dueMatch = rawPayload.match(/vencimiento\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i);
      const allDates = rawPayload.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || [];
      const dueDate = dueMatch ? dueMatch[1] : allDates[1] || allDates[0] || '30/12/2026';
      const totalMatch = rawPayload.match(/total\s*[:\-]?\s*\$\s*([\d.,]+)/i);
      const anyMoney = rawPayload.match(/\$\s*([\d.,]+)/g) || [];
      const totalRaw = totalMatch
        ? `$ ${totalMatch[1]}`
        : anyMoney.length > 0
          ? anyMoney[anyMoney.length - 1]
          : '$ 0';

      context.cuit = cuit;
      context.compNum = compNum;
      context.dueDate = dueDate;
      context.totalRaw = totalRaw;

      return {
        tipo: input.secondary,
        numero_comprobante: compNum,
        cuit_emisor: cuit,
        razon_social: input.primary || 'Sin especificar',
        fecha_vencimiento: dueDate,
        importe_total: totalRaw,
        confianza_extraccion: 0.96
      };
    }

    if (nodeId === 'erp') {
      const entryId = `COMP-${Math.floor(7200 + Math.random() * 700)}`;
      context.entryId = entryId;
      return {
        asiento_gestion: entryId,
        control_duplicados: 'sin_duplicados',
        comprobante: `${input.secondary} ${context.compNum}`,
        cuit: context.cuit,
        importe_imputado: context.totalRaw,
        estado_cuenta: 'Pendiente de vencimiento'
      };
    }

    if (nodeId === 'email') {
      return {
        accion: 'respaldo_contable_enviado',
        destinatario: 'administracion@empresa-demo.com.ar',
        asunto: `Comprobante registrado ${context.entryId} - ${input.primary} (${context.totalRaw})`,
        carpeta_archivo: '2026/12/Comprobantes-Imputados'
      };
    }

    if (nodeId === 'whatsapp') {
      return {
        accion: 'alerta_vencimiento_programada',
        canal: 'WhatsApp Tesorería',
        fecha_vencimiento: context.dueDate,
        aviso_previo: '48 hs antes del vencimiento',
        resumen: `${input.secondary} ${context.compNum} (${input.primary}) por ${context.totalRaw}`
      };
    }
  }

  // Plantilla 3: reposicion_stock
  if (nodeId === 'scan') {
    const lines = rawPayload.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsedItems = lines.map((line, index) => {
      const parts = line.split('|').map((p) => p.trim());
      const sku = parts[0] || `SKU-00${index + 1}`;
      const nombre = parts[1] || `Artículo ${index + 1}`;
      const stockVal = Number((line.match(/stock\s*:\s*(\d+)/i) || [0, 0])[1]);
      const minVal = Number((line.match(/min(?:imo)?\s*:\s*(\d+)/i) || [0, 5])[1]);
      const costVal = Number((line.match(/costo\s*:\s*(\d+)/i) || [0, 15000])[1]);
      const provVal = (line.match(/prov(?:eedor)?\s*:\s*([^|]+)$/i) || [null, 'Proveedor General'])[1].trim();
      return { sku, nombre, stock: stockVal, minimo: minVal, costo: costVal, proveedor: provVal };
    });

    const critical = parsedItems.filter((item) => item.stock < item.minimo);
    context.parsedCount = parsedItems.length;
    context.criticalItems = critical;

    return {
      deposito: input.primary || 'Depósito Central',
      articulos_evaluados: parsedItems.length,
      articulos_bajo_minimo: critical.length,
      criticos: critical.map((item) => ({
        sku: item.sku,
        nombre: item.nombre,
        stock_actual: item.stock,
        minimo: item.minimo
      }))
    };
  }

  if (nodeId === 'calc') {
    const multiplier = input.secondary.includes('x3') ? 3 : input.secondary.includes('x2') ? 2 : 1;
    const plan = (context.criticalItems || []).map((item) => {
      const target = item.minimo * multiplier;
      const qtyToOrder = Math.max(1, target - item.stock);
      return {
        sku: item.sku,
        nombre: item.nombre,
        proveedor: item.proveedor,
        cantidad_a_pedir: qtyToOrder,
        costo_unitario: item.costo,
        subtotal_estimado: qtyToOrder * item.costo
      };
    });

    const totalCost = plan.reduce((acc, row) => acc + row.subtotal_estimado, 0);
    context.replenishmentPlan = plan;
    context.totalCost = totalCost;

    return {
      politica_aplicada: input.secondary,
      total_unidades_a_reponer: plan.reduce((acc, row) => acc + row.cantidad_a_pedir, 0),
      inversion_estimada: formatARS(totalCost),
      detalle_calculo: plan.map((p) => ({
        sku: p.sku,
        pedir: p.cantidad_a_pedir,
        subtotal: formatARS(p.subtotal_estimado)
      }))
    };
  }

  if (nodeId === 'order') {
    const bySupplier = {};
    (context.replenishmentPlan || []).forEach((item) => {
      if (!bySupplier[item.proveedor]) {
        bySupplier[item.proveedor] = { items: 0, total: 0 };
      }
      bySupplier[item.proveedor].items += 1;
      bySupplier[item.proveedor].total += item.subtotal_estimado;
    });

    const orders = Object.entries(bySupplier).map(([prov, info], idx) => ({
      orden_compra: `OC-2026-${810 + idx}`,
      proveedor: prov,
      renglones: info.items,
      total: formatARS(info.total),
      estado: 'Borrador aprobado'
    }));

    context.orders = orders;
    return {
      ordenes_generadas: orders.length,
      monto_total_comprometido: formatARS(context.totalCost || 0),
      ordenes: orders
    };
  }

  if (nodeId === 'email') {
    return {
      accion: 'ordenes_enviadas_por_correo',
      proveedores_notificados: (context.orders || []).map((o) => o.proveedor),
      cantidad_correos: (context.orders || []).length,
      estado: 'enviado_con_pdf_adjunto'
    };
  }

  return {
    accion: 'resumen_whatsapp_compras',
    destinatario: 'Responsable de Compras',
    mensaje: `Se emitieron ${(context.orders || []).length} órdenes de reposición para ${input.primary} por un total estimado de ${formatARS(context.totalCost || 0)}.`,
    estado: 'notificado'
  };
}

/* ==========================================================================
 * Renderizado de interfaz — Pestaña 1 (WhatsApp + Inspector + Registro)
 * ========================================================================== */

function renderHeaderStats() {
  const userQueries = state.chatMessages.filter((m) => m.sender === 'user').length;
  document.getElementById('stat-queries').textContent = String(userQueries);
  document.getElementById('stat-records').textContent = String(state.records.length);
  document.getElementById('stat-workflows').textContent = String(state.counters.workflowRuns || 0);
}

function renderCatalogReference() {
  const tbody = document.getElementById('catalog-table-body');
  if (!tbody) return;
  tbody.innerHTML = CATALOG.map(
    (item) => `
      <tr>
        <td><code>${escapeHtml(item.sku)}</code></td>
        <td>${escapeHtml(item.nombre)}</td>
        <td>${item.stock} ${escapeHtml(item.unidadPlural)}</td>
        <td>${escapeHtml(formatARS(item.precio))}</td>
      </tr>
    `
  ).join('');
}

function renderQuickPrompts() {
  const container = document.getElementById('wa-quick-prompts');
  if (!container) return;
  container.innerHTML = QUICK_PROMPTS.map(
    (prompt, index) => `
      <button type="button" class="wa-prompt-btn" data-quick-prompt="${index}">
        ${escapeHtml(prompt)}
      </button>
    `
  ).join('');
}

function renderChatMessages() {
  const container = document.getElementById('wa-messages');
  if (!container) return;

  container.innerHTML = state.chatMessages
    .map((msg) => {
      const isUser = msg.sender === 'user';
      const bubbleClass = [
        'wa-bubble',
        isUser ? 'wa-bubble--user' : 'wa-bubble--assistant',
        msg.escalated ? 'wa-bubble--escalated' : ''
      ]
        .filter(Boolean)
        .join(' ');

      const senderLabel = isUser
        ? 'Cliente (Vos)'
        : msg.escalated
          ? 'Asistente IA — Derivado a Operador'
          : 'Asistente Comercial IA';

      const tickIcon = isUser
        ? '<svg width="14" height="10" aria-hidden="true"><use href="#icon-check-double"></use></svg>'
        : '';

      return `
        <article class="${bubbleClass}">
          <div class="wa-bubble__sender">
            <span>${escapeHtml(senderLabel)}</span>
          </div>
          <div>${escapeHtml(msg.text)}</div>
          <div class="wa-bubble__meta">
            <span>${escapeHtml(msg.time)}</span>
            ${tickIcon}
          </div>
        </article>
      `;
    })
    .join('');

  if (isSendingChat) {
    const typingEl = document.createElement('div');
    typingEl.className = 'wa-typing';
    typingEl.textContent = 'Analizando intención y consultando catálogo...';
    container.appendChild(typingEl);
  }

  container.scrollTop = container.scrollHeight;
}

function renderInspector() {
  const insp = state.lastInspection;
  const pill = document.getElementById('inspector-mode-pill');
  const intentEl = document.getElementById('insp-intent');
  const intentCodeEl = document.getElementById('insp-intent-code');
  const confEl = document.getElementById('insp-confidence');
  const confBar = document.getElementById('insp-confidence-bar');
  const actionEl = document.getElementById('insp-action');
  const escEl = document.getElementById('insp-escalation');
  const latencyEl = document.getElementById('insp-latency');
  const timeEl = document.getElementById('insp-timestamp');
  const entitiesEl = document.getElementById('insp-entities');
  const jsonEl = document.getElementById('insp-json');

  if (!insp) {
    pill.className = 'pill-status pill-status--warn';
    pill.textContent = 'En espera';
    intentEl.textContent = 'Sin consultas aún';
    intentCodeEl.textContent = 'codigo: pendiente';
    confEl.textContent = '--';
    confBar.style.width = '0%';
    actionEl.textContent = 'Esperando entrada';
    escEl.textContent = 'Escalamiento: no requerido';
    latencyEl.textContent = '--';
    timeEl.textContent = 'Sin marca horaria';
    entitiesEl.innerHTML =
      '<span class="entity-chip"><span class="entity-chip__key">Estado</span><span>Enviá un mensaje para inspeccionar entidades</span></span>';
    jsonEl.textContent = JSON.stringify(
      { estado: 'esperando_mensaje', motor: 'talven-nlp-comercial-v1' },
      null,
      2
    );
    return;
  }

  pill.className = insp.escalated
    ? 'pill-status pill-status--danger'
    : 'pill-status pill-status--ok';
  pill.textContent = insp.escalated ? 'Derivación humana' : 'Resuelto automático';

  intentEl.textContent = insp.intentLabel;
  intentCodeEl.textContent = `codigo: ${insp.intent}`;
  confEl.textContent = `${insp.confidence}%`;
  confBar.style.width = `${insp.confidence}%`;
  actionEl.textContent = insp.action;
  escEl.textContent = insp.escalated
    ? 'Escalamiento: ticket prioritario asignado'
    : 'Escalamiento: no requerido';
  latencyEl.textContent = `${insp.latencyMs} ms`;
  timeEl.textContent = `Procesado a las ${insp.timestamp}`;

  const entries = Object.entries(insp.entities || {});
  if (entries.length === 0) {
    entitiesEl.innerHTML =
      '<span class="entity-chip"><span class="entity-chip__key">Entidades</span><span>Sin entidades estructuradas</span></span>';
  } else {
    entitiesEl.innerHTML = entries
      .map(
        ([k, v]) => `
          <span class="entity-chip">
            <span class="entity-chip__key">${escapeHtml(k)}</span>
            <span>${escapeHtml(v)}</span>
          </span>
        `
      )
      .join('');
  }

  jsonEl.textContent = JSON.stringify(insp.technicalPayload, null, 2);
}

function renderCrmLog() {
  const emptyEl = document.getElementById('crm-log-empty');
  const wrapEl = document.getElementById('crm-log-table-wrap');
  const tbody = document.getElementById('crm-log-tbody');

  if (!state.records.length) {
    emptyEl.hidden = false;
    wrapEl.hidden = true;
    tbody.innerHTML = '';
    return;
  }

  emptyEl.hidden = true;
  wrapEl.hidden = false;
  tbody.innerHTML = state.records
    .map((rec) => {
      const toneClass =
        rec.statusTone === 'danger'
          ? 'pill-status--danger'
          : rec.statusTone === 'warn'
            ? 'pill-status--warn'
            : 'pill-status--ok';
      return `
        <tr>
          <td><code>${escapeHtml(rec.code)}</code></td>
          <td>${escapeHtml(rec.type)}</td>
          <td>${escapeHtml(rec.detail)}</td>
          <td>${rec.amount > 0 ? escapeHtml(formatARS(rec.amount)) : '--'}</td>
          <td><span class="pill-status ${toneClass}">${escapeHtml(rec.status)}</span></td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Envía un mensaje del usuario en el simulador de chat, anima latencia y actualiza Inspector y registro CRM.
 *
 * Precondiciones:
 * - `rawMessage` es una cadena no vacía y no hay otra consulta en proceso.
 *
 * Postcondiciones:
 * - Agrega el mensaje del usuario y la respuesta del asistente al historial, registra la oportunidad o ticket
 *   en `state.records` y persiste el estado en `localStorage`.
 */
async function handleSendMessage(rawMessage) {
  const clean = String(rawMessage || '').trim();
  if (!clean || isSendingChat) return;

  isSendingChat = true;
  state.chatMessages.push({
    id: `msg-${Date.now()}-u`,
    sender: 'user',
    text: clean,
    time: formatCurrentTime(),
    escalated: false
  });
  renderChatMessages();
  renderHeaderStats();

  const analysis = classifyCustomerMessage(clean);
  await sleep(analysis.latencyMs);

  state.chatMessages.push({
    id: `msg-${Date.now()}-a`,
    sender: 'assistant',
    text: analysis.replyText,
    time: formatCurrentTime(),
    escalated: analysis.escalated
  });

  state.lastInspection = analysis;
  if (analysis.crmRecord) {
    state.records.unshift(analysis.crmRecord);
  }

  isSendingChat = false;
  persistState();
  renderChatMessages();
  renderInspector();
  renderCrmLog();
  renderHeaderStats();
}

/* ==========================================================================
 * Renderizado y ejecución — Pestaña 2 (Simulador de Flujos Automatizados)
 * ========================================================================== */

function getActiveWorkflowTemplate() {
  return (
    WORKFLOW_TEMPLATES.find((tpl) => tpl.id === state.workflow.selectedId) || WORKFLOW_TEMPLATES[0]
  );
}

function renderWorkflowSelector() {
  const container = document.getElementById('wf-template-selector');
  if (!container) return;
  const activeId = state.workflow.selectedId;

  container.innerHTML = WORKFLOW_TEMPLATES.map((tpl) => {
    const isActive = tpl.id === activeId;
    return `
      <button
        type="button"
        class="wf-template-card ${isActive ? 'is-active' : ''}"
        data-wf-select="${tpl.id}"
        aria-pressed="${isActive ? 'true' : 'false'}"
      >
        <div>
          <div class="wf-template-card__kicker">${escapeHtml(tpl.code)}</div>
          <div class="wf-template-card__title">${escapeHtml(tpl.title)}</div>
          <p class="wf-template-card__desc">${escapeHtml(tpl.shortDesc)}</p>
        </div>
        <div class="wf-template-card__saving">
          Ahorro estimado: ${tpl.weeklyHoursSaved.toFixed(1).replace('.', ',')} hs / semana
        </div>
      </button>
    `;
  }).join('');
}

function populateWorkflowInputs(sampleIdx = state.workflow.sampleIndex) {
  const tpl = getActiveWorkflowTemplate();
  const safeIdx = sampleIdx % tpl.samples.length;
  state.workflow.sampleIndex = safeIdx;
  const sample = tpl.samples[safeIdx];

  document.getElementById('wf-label-primary').textContent = tpl.primaryLabel;
  document.getElementById('wf-label-secondary').textContent = tpl.secondaryLabel;
  document.getElementById('wf-label-payload').textContent = tpl.payloadLabel;

  const primaryInput = document.getElementById('wf-field-primary');
  const secondarySelect = document.getElementById('wf-field-secondary');
  const payloadInput = document.getElementById('wf-field-payload');

  primaryInput.value = sample.primary;
  secondarySelect.innerHTML = tpl.secondaryOptions
    .map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`)
    .join('');
  secondarySelect.value = sample.secondary;
  payloadInput.value = sample.payload;

  updateWorkflowImpactSummary();
}

function updateWorkflowImpactSummary() {
  const tpl = getActiveWorkflowTemplate();
  const lastRun =
    state.workflow.lastRun && state.workflow.lastRun.templateId === tpl.id
      ? state.workflow.lastRun
      : null;

  const activeNodes = tpl.nodes.filter(
    (node) => !node.optional || state.workflow.toggles[node.id] !== false
  ).length;

  document.getElementById('wf-hours-week').textContent =
    `${tpl.weeklyHoursSaved.toFixed(1).replace('.', ',')} hs`;
  document.getElementById('wf-hours-basis').textContent = tpl.hoursBasis;
  document.getElementById('wf-hours-month').textContent =
    `${(tpl.weeklyHoursSaved * 4.3).toFixed(0)} hs / mes`;
  document.getElementById('wf-run-nodes').textContent =
    `Nodos activos: ${activeNodes} de ${tpl.nodes.length}`;

  if (!lastRun) {
    document.getElementById('wf-run-status').textContent = 'Sin ejecutar';
    document.getElementById('wf-run-duration').textContent = '--';
    document.getElementById('wf-run-timestamp').textContent = 'Ejecutá el flujo para medir';
    return;
  }

  document.getElementById('wf-run-status').textContent = 'Completado';
  document.getElementById('wf-run-duration').textContent = `${lastRun.totalMs} ms`;
  document.getElementById('wf-run-timestamp').textContent = `Última corrida: ${lastRun.executedAt}`;
}

function renderWorkflowPipeline(stepStates = null) {
  const tpl = getActiveWorkflowTemplate();
  const listEl = document.getElementById('wf-pipeline-list');
  const badgeEl = document.getElementById('wf-pipeline-badge');
  if (!listEl) return;

  const lastRun =
    !stepStates && state.workflow.lastRun && state.workflow.lastRun.templateId === tpl.id
      ? state.workflow.lastRun
      : null;

  const resolvedStates =
    stepStates ||
    tpl.nodes.map((node) => {
      if (lastRun) {
        const savedStep = lastRun.steps.find((s) => s.id === node.id);
        if (savedStep) return savedStep;
      }
      const isEnabled = !node.optional || state.workflow.toggles[node.id] !== false;
      return {
        id: node.id,
        status: isEnabled ? 'waiting' : 'disabled',
        durationMs: null,
        output: null
      };
    });

  if (isRunningWorkflow) {
    badgeEl.className = 'pill-status pill-status--warn';
    badgeEl.textContent = 'Ejecutando';
  } else if (resolvedStates.some((s) => s.status === 'done')) {
    badgeEl.className = 'pill-status pill-status--ok';
    badgeEl.textContent = 'Completado';
  } else {
    badgeEl.className = 'pill-status pill-status--warn';
    badgeEl.textContent = 'En espera';
  }

  listEl.innerHTML = tpl.nodes
    .map((node, index) => {
      const st = resolvedStates[index] || { status: 'waiting', durationMs: null, output: null };
      const isChecked = !node.optional || state.workflow.toggles[node.id] !== false;

      let nodeClass = 'wf-node';
      let pillClass = 'pill-status pill-status--warn';
      let pillText = 'En espera';

      if (st.status === 'running') {
        nodeClass += ' is-running';
        pillClass = 'pill-status pill-status--warn';
        pillText = 'Ejecutando';
      } else if (st.status === 'done') {
        nodeClass += ' is-done';
        pillClass = 'pill-status pill-status--ok';
        pillText = 'Completado';
      } else if (st.status === 'skipped' || (!isChecked && st.status === 'disabled')) {
        nodeClass += ' is-skipped';
        pillClass = 'pill-status pill-status--warn';
        pillText = st.status === 'skipped' ? 'Omitido' : 'Desactivado';
      }

      const toggleMarkup = node.optional
        ? `
          <label class="wf-toggle">
            <input
              type="checkbox"
              data-wf-toggle="${node.id}"
              ${isChecked ? 'checked' : ''}
              ${isRunningWorkflow ? 'disabled' : ''}
            />
            <span>Opcional</span>
          </label>
        `
        : '';

      const outputMarkup =
        st.output !== null
          ? `<pre class="json-preview">${escapeHtml(JSON.stringify(st.output, null, 2))}</pre>`
          : '';

      return `
        <div class="wf-node-wrap">
          <article class="${nodeClass}">
            <div class="wf-node__head">
              <div class="wf-node__title-group">
                <span class="wf-node__step">0${index + 1}</span>
                <div>
                  <h3 class="wf-node__title">${escapeHtml(node.title)}</h3>
                  <p class="wf-node__desc">${escapeHtml(node.desc)}</p>
                </div>
              </div>
              <div class="wf-node__controls">
                ${toggleMarkup}
                ${st.durationMs !== null ? `<span class="wf-node__ms">${st.durationMs} ms</span>` : ''}
                <span class="${pillClass}">${pillText}</span>
              </div>
            </div>
            ${outputMarkup}
          </article>
        </div>
      `;
    })
    .join('');
}

/**
 * Ejecuta secuencialmente los nodos de la plantilla seleccionada con animación de estados y salidas JSON reales.
 *
 * Precondiciones:
 * - Existe una plantilla seleccionada y no hay otra ejecución activa simultáneamente.
 *
 * Postcondiciones:
 * - Actualiza cada nodo de `En espera` a `Ejecutando` y luego a `Completado` o `Omitido`.
 * - Guarda el reporte completo en `state.workflow.lastRun` para exportación JSON o PDF.
 */
async function runSelectedWorkflow() {
  if (isRunningWorkflow) return;

  const tpl = getActiveWorkflowTemplate();
  const input = {
    primary: document.getElementById('wf-field-primary').value.trim(),
    secondary: document.getElementById('wf-field-secondary').value,
    payload: document.getElementById('wf-field-payload').value.trim()
  };

  if (!input.payload) {
    showToast('Ingresá un contenido de entrada antes de ejecutar el flujo.');
    return;
  }

  isRunningWorkflow = true;
  workflowRunToken += 1;
  const currentToken = workflowRunToken;

  const runBtn = document.getElementById('btn-wf-run');
  runBtn.disabled = true;
  runBtn.textContent = 'Ejecutando flujo...';

  const stepStates = tpl.nodes.map((node) => ({
    id: node.id,
    title: node.title,
    optional: node.optional,
    status: 'waiting',
    durationMs: null,
    output: null
  }));

  renderWorkflowPipeline(stepStates);

  const context = {};
  let totalMs = 0;

  for (let i = 0; i < tpl.nodes.length; i += 1) {
    if (currentToken !== workflowRunToken) return;

    const node = tpl.nodes[i];
    const isEnabled = !node.optional || state.workflow.toggles[node.id] !== false;

    if (!isEnabled) {
      stepStates[i].status = 'skipped';
      stepStates[i].durationMs = 0;
      stepStates[i].output = {
        estado: 'nodo_omitido_por_configuracion',
        motivo: 'El usuario desactivó este nodo opcional antes de ejecutar.'
      };
      renderWorkflowPipeline(stepStates);
      await sleep(160);
      continue;
    }

    stepStates[i].status = 'running';
    renderWorkflowPipeline(stepStates);

    const actualDelay = node.delayMs + ((i * 47 + input.payload.length * 3) % 120);
    await sleep(actualDelay);
    if (currentToken !== workflowRunToken) return;

    const output = executeWorkflowNode(tpl.id, node.id, input, context);
    totalMs += actualDelay;
    stepStates[i].status = 'done';
    stepStates[i].durationMs = actualDelay;
    stepStates[i].output = output;
    renderWorkflowPipeline(stepStates);
  }

  state.workflow.lastRun = {
    templateId: tpl.id,
    templateTitle: tpl.title,
    executedAt: formatIsoStamp(),
    weeklyHoursSaved: tpl.weeklyHoursSaved,
    totalMs,
    input,
    steps: stepStates
  };
  state.counters.workflowRuns = (state.counters.workflowRuns || 0) + 1;

  isRunningWorkflow = false;
  runBtn.disabled = false;
  runBtn.textContent = 'Ejecutar flujo paso a paso';

  persistState();
  renderWorkflowPipeline(stepStates);
  updateWorkflowImpactSummary();
  renderHeaderStats();
  showToast(`Flujo completado en ${totalMs} ms.`);
}

/* ==========================================================================
 * Exportaciones (CSV, JSON y PDF) y navegación de pestañas
 * ========================================================================== */

function exportChatLog(format) {
  if (!state.records.length) {
    showToast('Enviá al menos una consulta en el chat antes de exportar registros.');
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'json') {
    exportToJson(
      {
        entorno: 'Suite de Automatizacion con IA - TALVEN',
        exportado: formatIsoStamp(),
        total_registros: state.records.length,
        registros: state.records
      },
      `talven-ia-registros-${stamp}`
    );
    showToast('Archivo JSON de registros descargado.');
    return;
  }

  const columns = [
    { key: 'code', label: 'Codigo', widthRatio: 0.9 },
    { key: 'time', label: 'Hora', widthRatio: 0.65 },
    { key: 'type', label: 'Tipo', widthRatio: 1.1 },
    { key: 'detail', label: 'Detalle capturado', widthRatio: 2.2 },
    {
      key: 'amount',
      label: 'Monto est.',
      widthRatio: 1.0,
      format: (val) => (val > 0 ? formatARS(val) : '-')
    },
    { key: 'status', label: 'Estado', widthRatio: 1.15 }
  ];

  if (format === 'csv') {
    exportToCsv(state.records, columns, `talven-ia-registros-${stamp}`);
    showToast('Archivo CSV de registros descargado.');
    return;
  }

  const totalQuoted = state.records.reduce((acc, rec) => acc + (rec.amount || 0), 0);
  const escalatedCount = state.records.filter((rec) => rec.statusTone === 'danger').length;
  exportToPdf({
    title: 'TALVEN - Registro Automatico de Oportunidades y Tickets',
    subtitle: `Asistente Comercial WhatsApp | Exportado: ${formatIsoStamp()}`,
    rows: state.records,
    columns,
    filename: `talven-ia-registros-${stamp}`,
    summaryLines: [
      `Total de interacciones registradas: ${state.records.length}`,
      `Derivaciones prioritarias a operador: ${escalatedCount}`,
      `Volumen estimado en cotizaciones/consultas: ${formatARS(totalQuoted)}`
    ]
  });
  showToast('Reporte PDF de registros descargado.');
}

function exportWorkflowReport(format) {
  const tpl = getActiveWorkflowTemplate();
  const run =
    state.workflow.lastRun && state.workflow.lastRun.templateId === tpl.id
      ? state.workflow.lastRun
      : null;

  if (!run) {
    showToast('Ejecutá el flujo paso a paso antes de exportar el reporte.');
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'json') {
    exportToJson(run, `talven-flujo-${tpl.id}-${stamp}`);
    showToast('Reporte JSON del flujo descargado.');
    return;
  }

  const rows = run.steps.map((step, idx) => ({
    paso: `0${idx + 1}`,
    nodo: step.title,
    estado: step.status === 'done' ? 'Completado' : 'Omitido',
    duracion: `${step.durationMs ?? 0} ms`,
    resumen: JSON.stringify(step.output || {})
  }));

  exportToPdf({
    title: 'TALVEN - Reporte de Ejecucion de Flujo Automatizado',
    subtitle: `${tpl.title} | Ejecutado: ${run.executedAt}`,
    rows,
    columns: [
      { key: 'paso', label: 'Paso', widthRatio: 0.45 },
      { key: 'nodo', label: 'Nodo del flujo', widthRatio: 1.55 },
      { key: 'estado', label: 'Estado', widthRatio: 0.85 },
      { key: 'duracion', label: 'Tiempo', widthRatio: 0.7 },
      { key: 'resumen', label: 'Salida generada (JSON)', widthRatio: 2.65 }
    ],
    filename: `talven-flujo-${tpl.id}-${stamp}`,
    summaryLines: [
      `Origen: ${run.input.primary} | Parametro: ${run.input.secondary}`,
      `Tiempo total de ejecucion: ${run.totalMs} ms`,
      `Ahorro operativo estimado: ${tpl.weeklyHoursSaved.toFixed(1)} hs/semana (${(tpl.weeklyHoursSaved * 4.3).toFixed(0)} hs/mes)`
    ]
  });
  showToast('Reporte PDF del flujo descargado.');
}

function switchTab(tabId) {
  state.activeTab = tabId === 'workflows' ? 'workflows' : 'whatsapp';
  persistState();

  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    const isMatch = btn.getAttribute('data-tab-target') === state.activeTab;
    btn.classList.toggle('is-active', isMatch);
    btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
  });

  document.querySelectorAll('[data-tab-panel]').forEach((panel) => {
    const isMatch = panel.getAttribute('data-tab-panel') === state.activeTab;
    panel.hidden = !isMatch;
  });
}

/* ==========================================================================
 * Inicialización y enlace de eventos
 * ========================================================================== */

/**
 * Inicializa ambos módulos de la Suite de Automatización con IA y enlaza todos los controles del DOM.
 *
 * Precondiciones:
 * - El documento `demos/ia-automatizacion.html` está cargado con todos sus nodos objetivo.
 *
 * Postcondiciones:
 * - Hidrata enlaces de WhatsApp, restaura el estado persistido y deja operativos el chat y el simulador de flujos.
 */
function initIaSuite() {
  hydrateStaticWhatsAppLinks();

  renderCatalogReference();
  renderQuickPrompts();
  renderChatMessages();
  renderInspector();
  renderCrmLog();

  renderWorkflowSelector();
  populateWorkflowInputs(state.workflow.sampleIndex || 0);
  renderWorkflowPipeline();
  renderHeaderStats();
  switchTab(state.activeTab || 'whatsapp');

  // Navegación entre pestañas
  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-tab-target'));
    });
  });

  // Toggle catálogo interno de referencia
  const catalogBtn = document.getElementById('btn-toggle-catalog');
  const catalogDrawer = document.getElementById('wa-catalog-drawer');
  catalogBtn.addEventListener('click', () => {
    const willOpen = catalogDrawer.hidden;
    catalogDrawer.hidden = !willOpen;
    catalogBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    catalogBtn.textContent = willOpen ? 'Ocultar catálogo' : 'Ver catálogo';
  });

  // Consultas rápidas en 1 clic
  document.getElementById('wa-quick-prompts').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quick-prompt]');
    if (!btn) return;
    const idx = Number.parseInt(btn.getAttribute('data-quick-prompt'), 10);
    if (QUICK_PROMPTS[idx]) {
      handleSendMessage(QUICK_PROMPTS[idx]);
    }
  });

  // Entrada libre del chat
  const composerForm = document.getElementById('wa-composer-form');
  const chatInput = document.getElementById('wa-input');
  composerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    handleSendMessage(text);
  });

  // Exportación y reinicio del registro CRM / Tickets
  document.getElementById('btn-export-log-csv').addEventListener('click', () => exportChatLog('csv'));
  document.getElementById('btn-export-log-json').addEventListener('click', () => exportChatLog('json'));
  document.getElementById('btn-export-log-pdf').addEventListener('click', () => exportChatLog('pdf'));
  document.getElementById('btn-reset-chat').addEventListener('click', () => {
    if (isSendingChat) return;
    const preservedTab = state.activeTab;
    const preservedWorkflow = state.workflow;
    const preservedRuns = state.counters.workflowRuns || 0;
    state = resetDemoState(STORAGE_KEY, createDefaultState);
    state.activeTab = preservedTab;
    state.workflow = preservedWorkflow;
    state.counters.workflowRuns = preservedRuns;
    persistState();
    renderChatMessages();
    renderInspector();
    renderCrmLog();
    renderHeaderStats();
    showToast('Conversación y registro de oportunidades reiniciados.');
  });

  // Selector de plantillas de flujo
  document.getElementById('wf-template-selector').addEventListener('click', (event) => {
    const card = event.target.closest('[data-wf-select]');
    if (!card) return;
    const nextId = card.getAttribute('data-wf-select');
    if (nextId === state.workflow.selectedId) return;

    workflowRunToken += 1;
    isRunningWorkflow = false;
    const runBtn = document.getElementById('btn-wf-run');
    runBtn.disabled = false;
    runBtn.textContent = 'Ejecutar flujo paso a paso';

    state.workflow.selectedId = nextId;
    state.workflow.sampleIndex = 0;
    persistState();
    renderWorkflowSelector();
    populateWorkflowInputs(0);
    renderWorkflowPipeline();
  });

  // Cargar ejemplo alternativo
  document.getElementById('btn-wf-alt-sample').addEventListener('click', () => {
    const tpl = getActiveWorkflowTemplate();
    const nextIdx = ((state.workflow.sampleIndex || 0) + 1) % tpl.samples.length;
    populateWorkflowInputs(nextIdx);
    persistState();
    showToast(`Ejemplo alternativo ${nextIdx + 1} de ${tpl.samples.length} cargado.`);
  });

  // Toggles de nodos opcionales
  document.getElementById('wf-pipeline-list').addEventListener('change', (event) => {
    const checkbox = event.target.closest('[data-wf-toggle]');
    if (!checkbox || isRunningWorkflow) return;
    const nodeId = checkbox.getAttribute('data-wf-toggle');
    state.workflow.toggles[nodeId] = checkbox.checked;
    if (state.workflow.lastRun && state.workflow.lastRun.templateId === state.workflow.selectedId) {
      state.workflow.lastRun = null;
    }
    persistState();
    renderWorkflowPipeline();
    updateWorkflowImpactSummary();
  });

  // Ejecución y reinicio de flujo
  document.getElementById('btn-wf-run').addEventListener('click', runSelectedWorkflow);
  document.getElementById('btn-wf-reset').addEventListener('click', () => {
    workflowRunToken += 1;
    isRunningWorkflow = false;
    const runBtn = document.getElementById('btn-wf-run');
    runBtn.disabled = false;
    runBtn.textContent = 'Ejecutar flujo paso a paso';

    if (state.workflow.lastRun && state.workflow.lastRun.templateId === state.workflow.selectedId) {
      state.workflow.lastRun = null;
      persistState();
    }
    renderWorkflowPipeline();
    updateWorkflowImpactSummary();
    showToast('Estado del pipeline restablecido.');
  });

  // Exportación del reporte de flujo
  document.getElementById('btn-wf-export-json').addEventListener('click', () => exportWorkflowReport('json'));
  document.getElementById('btn-wf-export-pdf').addEventListener('click', () => exportWorkflowReport('pdf'));
}

document.addEventListener('DOMContentLoaded', initIaSuite);
