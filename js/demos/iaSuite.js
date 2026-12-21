/**
 * Lógica interactiva del simulador de Asistente de WhatsApp y Tareas Automáticas — TALVEN.
 * Diseñado en lenguaje claro de negocio para demostrar atención automática por WhatsApp
 * y automatización paso a paso de tareas repetitivas sin código ni tecnicismos.
 */

import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';
import { loadDemoState, saveDemoState, resetDemoState } from './storage.js';
import { exportToCsv } from './dataTransfer.js';
import { formatARS } from './presets.js';

const STORAGE_KEY = 'ia_suite_v2';

const INITIAL_GREETING =
  'Hola, bienvenido al WhatsApp de Ferretería Técnica del Sur. Soy el asistente automático del negocio. Podés consultarme stock y precios, pedirme un presupuesto por cantidad, preguntar horarios y envíos, avisarme si tuviste un problema con un pedido o coordinar una reunión con un vendedor.';

const QUICK_PROMPTS = Object.freeze([
  'Hola, tenés stock de taladro percutor y cuánto sale?',
  'Necesito presupuesto por 15 rollos de cable 2.5mm',
  'Qué horarios tienen y hacen envíos?',
  'Tuve un problema con el pedido #1042, llegó incompleto',
  'Quiero coordinar una reunión comercial'
]);

const CATALOG = Object.freeze([
  {
    nombre: 'Taladro percutor 750W',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 98500,
    stock: 14,
    minimo: 5,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['taladro', 'percutor', '750w', 'agujereadora']
  },
  {
    nombre: 'Amoladora angular 115mm',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 76200,
    stock: 3,
    minimo: 6,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['amoladora', 'angular', 'moladora']
  },
  {
    nombre: 'Cable unipolar 2.5mm (rollo 100m)',
    unidad: 'rollo',
    unidadPlural: 'rollos',
    precio: 62400,
    stock: 22,
    minimo: 10,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['cable', 'unipolar', '2.5mm', '2,5mm', '2.5', 'rollo', 'rollos']
  },
  {
    nombre: 'Llave térmica bipolar 20A',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 11800,
    stock: 4,
    minimo: 12,
    proveedor: 'ElectroNorte Distribuidora',
    keywords: ['termica', 'bipolar', '20a', 'disyuntor', 'llave termica']
  },
  {
    nombre: 'Caja tornillos autoperforantes x500',
    unidad: 'caja',
    unidadPlural: 'cajas',
    precio: 14900,
    stock: 38,
    minimo: 15,
    proveedor: 'Metalmecánica Litoral',
    keywords: ['tornillo', 'tornillos', 'autoperforante', 'autoperforantes', 'fijacion']
  },
  {
    nombre: 'Látex interior lavable 20L blanco',
    unidad: 'balde',
    unidadPlural: 'baldes',
    precio: 84000,
    stock: 9,
    minimo: 6,
    proveedor: 'Pinturas del Plata',
    keywords: ['latex', 'pintura', 'lavable', '20l', 'balde']
  },
  {
    nombre: 'Llave esférica bronce 3/4',
    unidad: 'unidad',
    unidadPlural: 'unidades',
    precio: 16500,
    stock: 2,
    minimo: 8,
    proveedor: 'Sanitarios Roca Sur',
    keywords: ['esferica', 'bronce', '3/4', 'plomeria', 'valvula']
  },
  {
    nombre: 'Disco de corte metal 115mm (pack x10)',
    unidad: 'pack',
    unidadPlural: 'packs',
    precio: 19600,
    stock: 27,
    minimo: 10,
    proveedor: 'Herramientas Andinas S.A.',
    keywords: ['disco', 'discos', 'corte', 'metal']
  }
]);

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

const WORKFLOW_SCENARIOS = Object.freeze([
  {
    id: 'consultas_web',
    kicker: 'VENTAS Y SEGUIMIENTO',
    title: 'Consulta desde la web -> Seguimiento y aviso por WhatsApp',
    shortDesc:
      'Recibe el mensaje de un interesado, detecta si es urgente o compra grande, lo agenda para seguimiento y avisa al vendedor.',
    weeklyHoursSaved: 6.5,
    hoursBasis: 'Calculado sobre unas 45 consultas web por semana que hoy se responden y cargan a mano.',
    primaryLabel: 'Cliente o empresa',
    secondaryLabel: 'Por dónde llegó la consulta',
    secondaryOptions: ['Formulario de la web', 'Aviso en Google', 'Correo de ventas'],
    detailLabel: 'Consulta recibida',
    samples: [
      {
        primary: 'Constructora Delta S.R.L.',
        secondary: 'Formulario de la web',
        detail:
          'Hola, somos una constructora de Zona Norte. Necesitamos presupuesto por 40 rollos de cable 2.5mm y 10 taladros percutores con entrega urgente antes del viernes. Contacto: compras@deltaconstructora.com.ar / Tel 11 5842-9910.'
      },
      {
        primary: 'Estudio Arq. Méndez y Asoc.',
        secondary: 'Aviso en Google',
        detail:
          'Buen día, queremos abrir cuenta corriente para compras mensuales de pintura látex 20L y tornillos para tres obras en CABA. Nos pueden llamar hoy a la tarde al 11 4390-2214?'
      },
      {
        primary: 'Martín Pereyra',
        secondary: 'Correo de ventas',
        detail:
          'Quisiera consultar precios y horarios de retiro por el local para comprar 2 amoladoras angulares la semana que viene. Mi celular es 11 6112-4409.'
      }
    ],
    steps: [
      {
        id: 'receive',
        title: 'Recibe y ordena la consulta',
        desc: 'Toma el mensaje apenas llega y separa el nombre, teléfono y correo del cliente.',
        optional: false,
        delayMs: 380
      },
      {
        id: 'evaluate',
        title: 'Evalúa qué pide y qué tan urgente es',
        desc: 'Detecta si es un pedido grande, si pide entrega urgente y estima el valor aproximado.',
        optional: false,
        delayMs: 520
      },
      {
        id: 'followup',
        title: 'Agenda el seguimiento para tu equipo',
        desc: 'Deja el contacto guardado con responsable asignado para que nadie se olvide de responder.',
        optional: false,
        delayMs: 420
      },
      {
        id: 'email',
        title: 'Enviar también resumen por correo',
        desc: 'Manda una copia prolija de la consulta a la casilla de ventas o gerencia.',
        optional: true,
        toggleLabel: 'Activar correo',
        delayMs: 320
      },
      {
        id: 'whatsapp',
        title: 'Avisar por WhatsApp al encargado',
        desc: 'Envía un mensaje directo al celular del vendedor con el teléfono del cliente listo para llamar.',
        optional: true,
        toggleLabel: 'Activar WhatsApp',
        delayMs: 360
      }
    ]
  },
  {
    id: 'facturas_comprobantes',
    kicker: 'ADMINISTRACIÓN Y PAGOS',
    title: 'Comprobante o factura recibida -> Carga administrativa y recordatorio de pago',
    shortDesc:
      'Lee los datos principales de una factura o remito, evita cargas duplicadas y agenda un recordatorio antes de que venza.',
    weeklyHoursSaved: 9.0,
    hoursBasis: 'Calculado sobre unos 60 comprobantes por semana que hoy se tipean uno por uno.',
    primaryLabel: 'Proveedor',
    secondaryLabel: 'Tipo de comprobante',
    secondaryOptions: ['Factura A', 'Orden de compra', 'Remito valorizado'],
    detailLabel: 'Detalle del comprobante recibido',
    samples: [
      {
        primary: 'ElectroNorte Distribuidora',
        secondary: 'Factura A',
        detail:
          'Factura A Nro 0004-00018422 | CUIT 30-71458920-4 | Fecha: 19/12/2026 | Vencimiento: 29/12/2026 | Detalle: 20 rollos cable unipolar 2.5mm + 15 llaves térmicas 20A | Total: $ 1.425.000'
      },
      {
        primary: 'Obras Civiles Berazategui SRL',
        secondary: 'Orden de compra',
        detail:
          'Orden Nro 0009-00004118 | CUIT 30-70981234-9 | Fecha: 19/12/2026 | Vencimiento: 24/12/2026 | Detalle: 8 baldes látex lavable 20L + 12 cajas tornillos autoperforantes | Total: $ 850.800 | Cuenta corriente 15 días'
      },
      {
        primary: 'Herramientas Andinas S.A.',
        secondary: 'Remito valorizado',
        detail:
          'Remito R Nro 0002-00009310 | CUIT 30-68224110-2 | Fecha: 19/12/2026 | Vencimiento: 05/01/2027 | Detalle: 6 taladros percutores 750W + 5 amoladoras 115mm | Total: $ 972.000'
      }
    ],
    steps: [
      {
        id: 'receive',
        title: 'Recibe el comprobante del proveedor',
        desc: 'Toma el documento enviado por correo o foto y verifica que esté legible.',
        optional: false,
        delayMs: 360
      },
      {
        id: 'read',
        title: 'Lee número, CUIT, vencimiento y total',
        desc: 'Extrae los datos importantes sin que nadie tenga que copiarlos a mano.',
        optional: false,
        delayMs: 540
      },
      {
        id: 'register',
        title: 'Carga el movimiento en administración',
        desc: 'Controla que esa factura no esté repetida y la suma a tus pagos pendientes.',
        optional: false,
        delayMs: 430
      },
      {
        id: 'email',
        title: 'Enviar también resumen por correo',
        desc: 'Reenvía el comprobante ordenado al contador y lo guarda en la carpeta del mes.',
        optional: true,
        toggleLabel: 'Activar correo',
        delayMs: 320
      },
      {
        id: 'whatsapp',
        title: 'Avisar por WhatsApp al encargado',
        desc: 'Agenda un recordatorio automático 48 hs antes del vencimiento para evitar intereses.',
        optional: true,
        toggleLabel: 'Activar recordatorio',
        delayMs: 360
      }
    ]
  },
  {
    id: 'stock_minimo',
    kicker: 'STOCK Y COMPRAS',
    title: 'Stock por debajo del mínimo -> Borrador de pedido al proveedor',
    shortDesc:
      'Revisa qué productos se están quedando sin mercadería, calcula cuánto conviene reponer y arma el pedido separado por proveedor.',
    weeklyHoursSaved: 5.5,
    hoursBasis: 'Calculado sobre el control diario de faltantes y el armado semanal de pedidos a proveedores.',
    primaryLabel: 'Depósito o sucursal',
    secondaryLabel: 'Cuánto stock querés cubrir',
    secondaryOptions: [
      'Cubrir 15 días (el doble del mínimo)',
      'Cubrir 30 días (el triple del mínimo)',
      'Reponer justo hasta el mínimo'
    ],
    detailLabel: 'Productos con stock para revisar (podés cambiar números o nombres)',
    samples: [
      {
        primary: 'Depósito Central — Avellaneda',
        secondary: 'Cubrir 15 días (el doble del mínimo)',
        detail:
          'Amoladora angular 115mm — Quedan: 3 | Mínimo: 6 | Costo: $ 49.500 | Proveedor: Herramientas Andinas S.A.\nLlave térmica bipolar 20A — Quedan: 4 | Mínimo: 12 | Costo: $ 7.200 | Proveedor: ElectroNorte Distribuidora\nLlave esférica bronce 3/4 — Quedan: 2 | Mínimo: 8 | Costo: $ 10.200 | Proveedor: Sanitarios Roca Sur'
      },
      {
        primary: 'Sucursal Zona Norte — Munro',
        secondary: 'Cubrir 30 días (el triple del mínimo)',
        detail:
          'Látex interior lavable 20L blanco — Quedan: 3 | Mínimo: 6 | Costo: $ 56.000 | Proveedor: Pinturas del Plata\nCable unipolar 2.5mm (rollo 100m) — Quedan: 5 | Mínimo: 10 | Costo: $ 43.000 | Proveedor: ElectroNorte Distribuidora\nTaladro percutor 750W — Quedan: 14 | Mínimo: 5 | Costo: $ 64.000 | Proveedor: Herramientas Andinas S.A.'
      },
      {
        primary: 'Depósito Mayorista Sur',
        secondary: 'Reponer justo hasta el mínimo',
        detail:
          'Yerba mate 500g (pack x10) — Quedan: 9 | Mínimo: 18 | Costo: $ 20.400 | Proveedor: Cooperativa Misionera\nDetergente concentrado 5L (bidón x4) — Quedan: 6 | Mínimo: 12 | Costo: $ 22.800 | Proveedor: Química Oeste SRL\nBandeja térmica 103 (bolsa x200) — Quedan: 4 | Mínimo: 15 | Costo: $ 12.700 | Proveedor: Envases Sur S.A.'
      }
    ],
    steps: [
      {
        id: 'scan',
        title: 'Revisa los productos con poco stock',
        desc: 'Separa únicamente los artículos que bajaron del mínimo para no comprar de más.',
        optional: false,
        delayMs: 380
      },
      {
        id: 'calc',
        title: 'Calcula cuánto conviene pedir',
        desc: 'Aplica la cobertura que elegiste y suma el costo estimado de reposición.',
        optional: false,
        delayMs: 500
      },
      {
        id: 'draft',
        title: 'Prepara borrador de pedido por proveedor',
        desc: 'Agrupa los productos faltantes según cada proveedor para enviarlos en un clic.',
        optional: false,
        delayMs: 440
      },
      {
        id: 'email',
        title: 'Enviar también resumen por correo',
        desc: 'Deja listo y enviado el detalle del pedido a la casilla de compras o del proveedor.',
        optional: true,
        toggleLabel: 'Activar correo',
        delayMs: 320
      },
      {
        id: 'whatsapp',
        title: 'Avisar por WhatsApp al encargado',
        desc: 'Manda el resumen al responsable de compras con el monto total para que lo autorice.',
        optional: true,
        toggleLabel: 'Activar WhatsApp',
        delayMs: 360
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
    lastSummary: null,
    counters: {
      workflowRuns: 0
    },
    workflow: {
      selectedId: 'consultas_web',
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
let lastAnimatedMessageId = null;
let newlyRevealedStepId = null;
let prevHeaderStats = { queries: -1, records: -1, workflows: -1 };
const activeCounterFrames = new WeakMap();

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

function triggerViewAnimate(element) {
  if (!element) return;
  element.classList.remove('view-animate');
  void element.offsetWidth;
  element.classList.add('view-animate');
}

/**
 * Anima un valor numérico (decimal o entero) en un elemento del DOM respetando `prefers-reduced-motion`.
 *
 * Precondiciones:
 * - `element` es un nodo válido del DOM, `targetValue` es un número finito y `formatter` devuelve texto.
 *
 * Postcondiciones:
 * - Interpola el valor desde 0 hasta `targetValue` durante `duration` ms y fija el resultado exacto.
 */
function animateFormattedCounter(element, targetValue, formatter, duration = 520) {
  if (!element) return;
  const target = Number(targetValue) || 0;

  const prevFrame = activeCounterFrames.get(element);
  if (prevFrame) {
    cancelAnimationFrame(prevFrame);
    activeCounterFrames.delete(element);
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || duration <= 0 || target <= 0) {
    element.textContent = formatter(target);
    return;
  }

  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = formatter(progress < 1 ? target * eased : target);
    if (progress < 1) {
      const frameId = requestAnimationFrame(step);
      activeCounterFrames.set(element, frameId);
    } else {
      activeCounterFrames.delete(element);
    }
  };

  const frameId = requestAnimationFrame(step);
  activeCounterFrames.set(element, frameId);
}

/**
 * Resta una cantidad de días a una fecha argentina en formato DD/MM/AAAA.
 *
 * Precondiciones:
 * - `arDateStr` es una cadena con formato `DD/MM/AAAA` y `days` es un entero positivo.
 *
 * Postcondiciones:
 * - Devuelve la fecha resultante en formato `DD/MM/AAAA` o `null` si el texto no es una fecha válida.
 */
function subtractDaysFromArDate(arDateStr, days) {
  const match = String(arDateStr || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const year = Number.parseInt(match[3], 10);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return null;
  date.setDate(date.getDate() - days);
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/* ==========================================================================
 * Interpretación de mensajes del Asistente de WhatsApp (Pestaña 1)
 * ========================================================================== */

/**
 * Busca el producto de la lista de precios con mayor coincidencia sobre el texto normalizado.
 *
 * Precondiciones:
 * - `normalized` es una cadena en minúsculas sin tildes.
 *
 * Postcondiciones:
 * - Devuelve el producto encontrado o `null` si ningún término coincide.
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
 * Extrae una cantidad entera solicitada ignorando medidas técnicas y números de pedido.
 *
 * Precondiciones:
 * - `rawText` es el mensaje original escrito por el cliente.
 *
 * Postcondiciones:
 * - Devuelve un entero positivo (1 a 9999) o `null` si no se mencionó ninguna cantidad.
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
 * Interpreta un mensaje de cliente en español argentino y genera la respuesta de WhatsApp
 * junto con una explicación en lenguaje cotidiano para el dueño del negocio.
 *
 * Precondiciones:
 * - `rawText` es una cadena no vacía enviada desde el simulador de chat.
 *
 * Postcondiciones:
 * - Devuelve un objeto con título claro del pedido, datos detectados, 3 pasos resueltos,
 *   estado de derivación, texto de respuesta y fila para el historial guardado.
 */
function analyzeCustomerMessage(rawText) {
  const text = String(rawText || '').trim();
  const norm = normalizeText(text);

  const product = matchCatalogProduct(norm);
  const quantity = extractRequestedQuantity(text);
  const orderMatch = text.match(
    /#\s*([A-Za-z0-9-]{3,12})|pedido\s*(?:n[°ºo.]?|num(?:ero)?)?\s*#?\s*([0-9]{3,8})/i
  );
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
        'catalogo',
        'lista'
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

  // Regla de prioridad: ante reclamos o pedidos de hablar con una persona, se deriva siempre.
  if (scores.reclamo_derivacion >= 4) {
    intent = 'reclamo_derivacion';
  }

  const detectedItems = [];
  if (product) {
    detectedItems.push({ label: 'Producto', value: product.nombre });
  }
  if (quantity && (product || intent === 'pedido_presupuesto')) {
    const unitLabel = product
      ? quantity === 1
        ? product.unidad
        : product.unidadPlural
      : quantity === 1
        ? 'unidad'
        : 'unidades';
    detectedItems.push({ label: 'Cantidad', value: `${quantity} ${unitLabel}` });
  }
  if (orderNumber) {
    detectedItems.push({ label: 'Pedido', value: orderNumber });
  }
  if (phoneMatch) {
    detectedItems.push({ label: 'Teléfono', value: phoneMatch[0] });
  }
  if (emailMatch) {
    detectedItems.push({ label: 'Correo', value: emailMatch[0] });
  }

  const timeNow = formatCurrentTime();
  const simulatedWaitMs = 540;

  let requestTitle = 'Consulta general';
  let requestDesc = 'El cliente escribió una consulta abierta buscando orientación.';
  let steps = [];
  let escalated = false;
  let handoffLabel = 'Resuelto automáticamente';
  let handoffNote = 'El asistente respondió al instante sin interrumpir a nadie de tu equipo.';
  let replyText = '';
  let savedRecord = null;

  if (intent === 'reclamo_derivacion') {
    escalated = true;
    requestTitle = 'Reclamo que requiere atención personal';
    requestDesc = orderNumber
      ? `El cliente informó un inconveniente con el pedido ${orderNumber} y necesita una solución rápida.`
      : 'El cliente informó un problema o pidió hablar directamente con una persona.';
    detectedItems.push({ label: 'Prioridad', value: 'Alta (atención urgente)' });

    const orderRef = orderNumber ? ` con el pedido ${orderNumber}` : '';
    replyText =
      `Lamentamos mucho el inconveniente${orderRef}. Ya dejé tu reclamo marcado como prioritario y avisé a una persona de nuestro equipo de atención.\n\n` +
      `En menos de 15 minutos se van a comunicar con vos por este mismo WhatsApp para resolverlo hoy mismo.`;

    steps = [
      'Detectó que se trata de un reclamo que conviene atender personalmente.',
      orderNumber
        ? `Registró el número de pedido ${orderNumber} junto con el detalle del mensaje.`
        : 'Registró el motivo del reclamo para que no se pierda ningún dato.',
      'Avisó a un responsable de tu equipo para que tome el caso de inmediato.'
    ];

    handoffLabel = 'Derivado a una persona de tu equipo';
    handoffNote = 'Cuando hay un reclamo, el asistente no intenta taparlo: avisa rápido a tu equipo para cuidar al cliente.';

    savedRecord = {
      time: timeNow,
      motivo: 'Reclamo de pedido',
      resumen: orderNumber ? `Pedido ${orderNumber}: ${text.slice(0, 58)}` : text.slice(0, 68),
      estado: 'Derivado a equipo',
      statusTone: 'danger'
    };
  } else if (intent === 'pedido_presupuesto') {
    requestTitle = 'Pedido de presupuesto por cantidad';

    if (product && quantity) {
      const subtotal = product.precio * quantity;
      const hasDiscount = quantity >= 10 || subtotal >= 500000;
      const discount = hasDiscount ? Math.round(subtotal * 0.05) : 0;
      const total = subtotal - discount;
      const unitWord = quantity === 1 ? product.unidad : product.unidadPlural;

      detectedItems.push({ label: 'Total presupuestado', value: formatARS(total) });
      if (hasDiscount) {
        detectedItems.push({ label: 'Descuento aplicado', value: '5% por volumen' });
      }

      const stockStatus =
        quantity <= product.stock
          ? `Tenemos stock inmediato (${product.stock} ${product.unidadPlural} disponibles hoy).`
          : `Tenemos ${product.stock} ${product.unidadPlural} para entrega hoy y las ${quantity - product.stock} restantes ingresan en 48 hs hábiles.`;

      requestDesc = `Pidió cotizar ${quantity} ${unitWord} de ${product.nombre}.`;

      replyText =
        `Te paso el presupuesto estimado:\n` +
        `- Producto: ${product.nombre}\n` +
        `- Cantidad: ${quantity} ${unitWord} x ${formatARS(product.precio)}\n` +
        (hasDiscount ? `- Descuento por volumen (5%): -${formatARS(discount)}\n` : '') +
        `- Total estimado: ${formatARS(total)}\n\n` +
        `${stockStatus} Si me confirmás a nombre de quién facturamos, te lo dejamos reservado.`;

      steps = [
        `Consultó tu lista de precios y stock actual para ${product.nombre}.`,
        hasDiscount
          ? `Calculó el presupuesto con 5% de descuento por volumen (total ${formatARS(total)}).`
          : `Calculó el total por ${quantity} ${unitWord} según tu precio de lista (${formatARS(total)}).`,
        'Dejó el presupuesto guardado en tu registro para que puedas hacer seguimiento.'
      ];

      handoffNote = 'El cliente ya tiene el precio en mano. Solo intervenís si confirma la compra o pide condiciones especiales.';

      savedRecord = {
        time: timeNow,
        motivo: 'Presupuesto',
        resumen: `${quantity} ${unitWord} de ${product.nombre} (${formatARS(total)})`,
        estado: 'Presupuestado',
        statusTone: 'ok'
      };
    } else if (product) {
      detectedItems.push({ label: 'Precio vigente', value: formatARS(product.precio) });
      requestDesc = `Quiere un presupuesto de ${product.nombre}, pero todavía no indicó cuántas unidades necesita.`;

      replyText =
        `El precio de lista de ${product.nombre} es ${formatARS(product.precio)} y hoy tenemos ${product.stock} ${product.unidadPlural} disponibles.\n\n` +
        `Decime cuántas unidades necesitás y si es para retirar o con envío, así te calculo el total en el momento.`;

      steps = [
        `Buscó ${product.nombre} en tu lista de precios y confirmó el stock real.`,
        'Le informó el valor unitario y le preguntó la cantidad para cerrar el cálculo.',
        'Dejó la consulta anotada como pendiente de cantidad.'
      ];

      handoffNote = 'Apenas el cliente responda cuántas unidades quiere, el asistente calcula el total solo.';

      savedRecord = {
        time: timeNow,
        motivo: 'Presupuesto',
        resumen: `Pidió cotizar ${product.nombre} (falta indicar cantidad)`,
        estado: 'En seguimiento',
        statusTone: 'warn'
      };
    } else {
      requestDesc = 'Pidió un presupuesto sin indicar todavía qué producto ni cuántas unidades busca.';
      detectedItems.push({ label: 'Tema', value: 'Solicitud de presupuesto' });

      replyText =
        `Con gusto te paso el presupuesto en el momento. Decime qué producto y qué cantidad necesitás — por ejemplo: "15 rollos de cable 2.5mm" o "4 taladros percutores" — y te calculo el total enseguida.`;

      steps = [
        'Identificó que el cliente quiere cotizar una compra.',
        'Le pidió de forma clara el producto y la cantidad para poder calcular el precio.',
        'Guardó el pedido de presupuesto en tu listado de consultas.'
      ];

      handoffNote = 'El asistente guía al cliente para juntar los datos antes de molestar a un vendedor.';

      savedRecord = {
        time: timeNow,
        motivo: 'Presupuesto',
        resumen: text.slice(0, 68),
        estado: 'Pendiente detalle',
        statusTone: 'warn'
      };
    }
  } else if (intent === 'consulta_stock') {
    requestTitle = 'Consulta de stock y precio';

    if (product) {
      detectedItems.push({ label: 'Stock actual', value: `${product.stock} ${product.unidadPlural}` });
      detectedItems.push({ label: 'Precio vigente', value: formatARS(product.precio) });
      requestDesc = `Preguntó si hay stock y cuánto sale ${product.nombre}.`;

      const availabilityLine =
        product.stock <= product.minimo
          ? `Nos quedan las últimas ${product.stock} ${product.unidadPlural} disponibles para retirar hoy.`
          : `Sí, tenemos ${product.stock} ${product.unidadPlural} en stock para entrega inmediata.`;

      replyText =
        `${availabilityLine}\n\n` +
        `- Producto: ${product.nombre}\n` +
        `- Precio unitario: ${formatARS(product.precio)}\n\n` +
        `Si querés que te reserve unidades o te pase precio por cantidad, decime cuántas necesitás.`;

      steps = [
        `Consultó tu lista de precios y stock actual para ${product.nombre}.`,
        `Confirmó ${product.stock} ${product.unidadPlural} disponibles a ${formatARS(product.precio)} cada una.`,
        'Respondió en segundos y dejó la consulta registrada en tu listado.'
      ];

      handoffNote = 'Consulta resuelta al instante. Si el cliente pide reservar, podés seguirlo desde tu WhatsApp.';

      savedRecord = {
        time: timeNow,
        motivo: 'Stock y precio',
        resumen: `${product.nombre} — ${formatARS(product.precio)}`,
        estado: 'Respondido',
        statusTone: 'ok'
      };
    } else {
      detectedItems.push({ label: 'Tema', value: 'Consulta de lista de precios' });
      requestDesc = 'Preguntó por disponibilidad o precios sin nombrar un producto puntual.';

      replyText =
        `Trabajamos herramientas eléctricas, cableado, llaves térmicas, fijaciones, pintura y plomería. Decime qué producto estás buscando — podés ver nuestra lista arriba — y te confirmo stock y precio al instante.`;

      steps = [
        'Identificó una consulta general sobre productos y precios.',
        'Le mostró los rubros disponibles para que indique el artículo que busca.',
        'Guardó la consulta en tu historial del día.'
      ];

      savedRecord = {
        time: timeNow,
        motivo: 'Stock y precio',
        resumen: text.slice(0, 68),
        estado: 'Respondido',
        statusTone: 'ok'
      };
    }
  } else if (intent === 'agenda_reunion') {
    requestTitle = 'Coordinar reunión';
    requestDesc = 'El cliente quiere conversar con un vendedor o abrir cuenta comercial.';
    detectedItems.push({ label: 'Motivo', value: 'Reunión comercial o compras frecuentes' });

    replyText =
      `Perfecto, podemos coordinar una charla breve de 20 minutos por videollamada o en el local:\n` +
      `- Opción 1: Mañana a las 10:00 hs\n` +
      `- Opción 2: Mañana a las 15:30 hs\n\n` +
      `Decime qué horario te queda cómodo y tu nombre o empresa para dejarte confirmada la reunión.`;

    steps = [
      'Detectó interés en hablar con un vendedor o acordar compras frecuentes.',
      'Ofreció dos horarios disponibles para evitar idas y vueltas por mensaje.',
      'Dejó el contacto agendado para que tu equipo confirme la reunión.'
    ];

    handoffNote = 'El asistente ya propuso horarios; tu vendedor solo confirma el que elija el cliente.';

    savedRecord = {
      time: timeNow,
      motivo: 'Reunión comercial',
      resumen: 'Solicitó coordinar reunión comercial',
      estado: 'Por confirmar',
      statusTone: 'warn'
    };
  } else if (intent === 'info_comercial') {
    requestTitle = 'Horarios y envíos';
    requestDesc = 'Preguntó por horarios de atención, entregas o formas de pago del negocio.';
    detectedItems.push({ label: 'Tema', value: 'Horarios, envíos y medios de pago' });

    replyText =
      `Te paso nuestros horarios y condiciones:\n` +
      `- Atención en local y WhatsApp: Lunes a Viernes de 8:30 a 18:00 hs y Sábados de 9:00 a 13:00 hs.\n` +
      `- Envíos: Entregamos en el día en CABA y GBA si confirmás antes de las 13:00 hs. Al interior despachamos por expreso en 24 a 48 hs.\n` +
      `- Pagos: Transferencia, débito, crédito y cuenta corriente para empresas.\n\n` +
      `Si querés saber el costo de envío, decime tu localidad y qué productos necesitás.`;

    steps = [
      'Reconoció una pregunta frecuente sobre horarios, envíos y pagos.',
      'Respondió con la información oficial de tu negocio al instante.',
      'Dejó asentada la consulta sin ocupar tiempo de tu mostrador.'
    ];

    savedRecord = {
      time: timeNow,
      motivo: 'Horarios y envíos',
      resumen: 'Consultó horarios de atención, entregas o pagos',
      estado: 'Respondido',
      statusTone: 'ok'
    };
  } else {
    detectedItems.push({ label: 'Tema', value: 'Consulta abierta' });
    replyText =
      `Recibí tu mensaje. Para responderte más rápido podés escribirme:\n` +
      `- El nombre de un producto para ver stock y precio (por ejemplo: "tenés taladro percutor?").\n` +
      `- Producto y cantidad para pasarte un presupuesto en el acto (por ejemplo: "15 rollos de cable 2.5mm").\n` +
      `- "Hablar con una persona" si preferís que te atienda alguien del equipo.`;

    steps = [
      'Recibió el mensaje y dio una respuesta inmediata para que el cliente no quede esperando.',
      'Le ofreció opciones claras para pedir precios, presupuestos o atención personal.',
      'Guardó el mensaje en tu registro de consultas.'
    ];

    savedRecord = {
      time: timeNow,
      motivo: 'Consulta general',
      resumen: text.slice(0, 68),
      estado: 'Respondido',
      statusTone: 'ok'
    };
  }

  return {
    requestTitle,
    requestDesc,
    detectedItems,
    steps,
    escalated,
    handoffLabel,
    handoffNote,
    replyText,
    savedRecord,
    simulatedWaitMs
  };
}

/* ==========================================================================
 * Simulación en lenguaje claro de tareas repetitivas (Pestaña 2)
 * ========================================================================== */

/**
 * Ejecuta un paso concreto de la automatización seleccionada y devuelve un resumen en español cotidiano.
 *
 * Precondiciones:
 * - `scenarioId` pertenece a `WORKFLOW_SCENARIOS`, `stepId` pertenece a sus pasos y `input` contiene `{ primary, secondary, detail }`.
 *
 * Postcondiciones:
 * - Actualiza `context` con los datos calculados y devuelve `{ headline, items, quote? }` listo para mostrar sin código.
 */
function executeScenarioStep(scenarioId, stepId, input, context) {
  const rawDetail = String(input.detail || '').trim();
  const normDetail = normalizeText(rawDetail);
  const primaryName = input.primary || 'Sin especificar';

  if (scenarioId === 'consultas_web') {
    if (stepId === 'receive') {
      const email = (rawDetail.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/) || [null])[0];
      const phone = (rawDetail.match(/\b(?:\+?54\s*9?\s*)?11[\s-]?\d{4}[\s-]?\d{4}\b/) || [null])[0];
      context.email = email || 'No informó correo';
      context.phone = phone || 'No informó teléfono';
      return {
        headline: 'Consulta recibida y datos de contacto ordenados:',
        items: [
          `Cliente: ${primaryName} (llegó por ${input.secondary}).`,
          `Teléfono detectado: ${context.phone}.`,
          `Correo detectado: ${context.email}.`
        ]
      };
    }

    if (stepId === 'evaluate') {
      const urgent = /urgente|hoy|viernes|inmediat|obra|mayorista/.test(normDetail);
      const corporate = /s\.?r\.?l|s\.?a\.?|constructora|estudio|empresa|cuenta corriente|mayorista/.test(
        normDetail
      );
      const product = matchCatalogProduct(normDetail);
      const qty = extractRequestedQuantity(rawDetail);

      context.urgent = urgent;
      context.corporate = corporate;
      context.priorityText = urgent || (corporate && qty && qty >= 10)
        ? 'Alta — conviene responder hoy mismo'
        : corporate
          ? 'Media — cliente empresa'
          : 'Normal — consulta habitual';
      context.productSummary = product
        ? qty
          ? `${qty} ${qty === 1 ? product.unidad : product.unidadPlural} de ${product.nombre}`
          : product.nombre
        : 'Varios productos o consulta comercial';
      context.estimatedAmount = product && qty ? formatARS(product.precio * qty) : 'A definir con el cliente';

      return {
        headline: 'Clasificación automática del pedido:',
        items: [
          `Tipo de cliente: ${corporate ? 'Empresa o compra por volumen' : 'Cliente particular'}.`,
          `Prioridad sugerida: ${context.priorityText}.`,
          `Qué está buscando: ${context.productSummary} (monto estimado: ${context.estimatedAmount}).`
        ]
      };
    }

    if (stepId === 'followup') {
      const owner = context.urgent || context.corporate ? 'Vendedor de cuentas empresas' : 'Atención comercial general';
      const targetTime = context.urgent ? 'dentro de los próximos 15 minutos' : 'en las próximas 2 horas';
      context.owner = owner;
      return {
        headline: 'Seguimiento agendado en tu tablero de ventas:',
        items: [
          `Responsable asignado: ${owner}.`,
          `Sugerencia de respuesta: contactar ${targetTime}.`,
          `Estado inicial: Pendiente de primer contacto con ${primaryName}.`
        ]
      };
    }

    if (stepId === 'email') {
      return {
        headline: 'Resumen enviado por correo al equipo de ventas:',
        items: [
          `Asunto: Nueva consulta de ${primaryName} (${context.priorityText}).`,
          `Incluye el texto original del cliente y los datos de contacto listos para responder.`
        ]
      };
    }

    return {
      headline: 'Se preparó este aviso por WhatsApp para el vendedor:',
      items: [`Destinatario: ${context.owner || 'Encargado de ventas'}.`],
      quote: `Hola, entró una consulta de ${primaryName} por ${context.productSummary}. Prioridad: ${context.priorityText}. Teléfono: ${context.phone}.`
    };
  }

  if (scenarioId === 'facturas_comprobantes') {
    if (stepId === 'receive') {
      return {
        headline: 'Comprobante recibido correctamente:',
        items: [
          `Proveedor indicado: ${primaryName}.`,
          `Tipo de documento: ${input.secondary}.`,
          'El texto está completo y listo para extraer los importes y fechas.'
        ]
      };
    }

    if (stepId === 'read') {
      const cuit = (rawDetail.match(/\b\d{2}-\d{8}-\d\b/) || ['No figura en el texto'])[0];
      const compNum = (rawDetail.match(/\b\d{4}-\d{8}\b/) || ['Sin numeración'])[0];
      const dueMatch = rawDetail.match(/vencimiento\s*[:\-]?\s*(\d{2}\/\d{2}\/\d{4})/i);
      const allDates = rawDetail.match(/\b\d{2}\/\d{2}\/\d{4}\b/g) || [];
      const dueDate = dueMatch ? dueMatch[1] : allDates[1] || allDates[0] || '30/12/2026';
      const totalMatch = rawDetail.match(/total\s*[:\-]?\s*\$\s*([\d.,]+)/i);
      const anyMoney = rawDetail.match(/\$\s*([\d.,]+)/g) || [];
      const totalRaw = totalMatch
        ? `$ ${totalMatch[1]}`
        : anyMoney.length > 0
          ? anyMoney[anyMoney.length - 1]
          : 'Sin monto detectado';

      context.cuit = cuit;
      context.compNum = compNum;
      context.dueDate = dueDate;
      context.totalRaw = totalRaw;

      return {
        headline: 'Datos principales detectados sin tipear nada:',
        items: [
          `Comprobante: ${input.secondary} Nro ${compNum} (CUIT ${cuit}).`,
          `Importe total detectado: ${totalRaw}.`,
          `Fecha de vencimiento: ${dueDate}.`
        ]
      };
    }

    if (stepId === 'register') {
      return {
        headline: 'Cargado en cuentas por pagar de administración:',
        items: [
          `Control automático: no existe otra carga con el número ${context.compNum} para ${primaryName}.`,
          `Se sumó a tus pagos pendientes por ${context.totalRaw} con vencimiento el ${context.dueDate}.`
        ]
      };
    }

    if (stepId === 'email') {
      return {
        headline: 'Copia ordenada enviada por correo a administración:',
        items: [
          `Enviado a la casilla de administración y estudio contable.`,
          `Archivado en la carpeta mensual bajo "${primaryName} - ${input.secondary} ${context.compNum}".`
        ]
      };
    }

    const reminderDate = subtractDaysFromArDate(context.dueDate, 2);
    const reminderLine = reminderDate
      ? `Recordatorio agendado para el ${reminderDate} (48 hs antes del vencimiento del ${context.dueDate}).`
      : `Recordatorio agendado 48 hs antes del vencimiento (${context.dueDate}).`;

    return {
      headline: 'Aviso de vencimiento programado por WhatsApp:',
      items: [reminderLine],
      quote: `Recordatorio de pago: vence el ${context.dueDate} la ${input.secondary} ${context.compNum} de ${primaryName} por ${context.totalRaw}.`
    };
  }

  // Escenario 3: stock_minimo
  if (stepId === 'scan') {
    const lines = rawDetail
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsedItems = lines.map((line, index) => {
      const namePart = line.split(/[—|]/)[0].trim();
      const nombre = namePart || `Producto ${index + 1}`;
      const stockMatch = line.match(/(?:quedan|stock)\s*:\s*(\d+)/i);
      const minMatch = line.match(/m[ií]n(?:imo)?\s*:\s*(\d+)/i);
      const costMatch = line.match(/costo\s*:\s*\$?\s*([\d.,]+)/i);
      const provMatch = line.match(/prov(?:eedor)?\s*:\s*([^|]+)$/i);

      const stockVal = stockMatch ? Number.parseInt(stockMatch[1], 10) : 0;
      const minVal = minMatch ? Number.parseInt(minMatch[1], 10) : 5;
      const rawCost = costMatch ? costMatch[1].replace(/\./g, '').replace(',', '.') : '15000';
      const costVal = Math.round(Number.parseFloat(rawCost) || 15000);
      const provVal = provMatch ? provMatch[1].trim() : 'Proveedor habitual';

      return { nombre, stock: stockVal, minimo: minVal, costo: costVal, proveedor: provVal };
    });

    const critical = parsedItems.filter((item) => item.stock < item.minimo);
    context.parsedCount = parsedItems.length;
    context.criticalItems = critical;

    if (critical.length === 0) {
      return {
        headline: `Revisión completada en ${primaryName}:`,
        items: [
          `Se controlaron ${parsedItems.length} productos y todos están por encima del mínimo.`,
          'No hace falta generar ningún pedido de reposición por ahora.'
        ]
      };
    }

    return {
      headline: `Se encontraron ${critical.length} productos por debajo del stock mínimo en ${primaryName}:`,
      items: critical.map(
        (item) => `${item.nombre}: quedan ${item.stock} (el mínimo definido es ${item.minimo}).`
      )
    };
  }

  if (stepId === 'calc') {
    const multiplier = input.secondary.includes('triple')
      ? 3
      : input.secondary.includes('doble')
        ? 2
        : 1;

    const plan = (context.criticalItems || []).map((item) => {
      const target = item.minimo * multiplier;
      const qtyToOrder = Math.max(1, target - item.stock);
      return {
        nombre: item.nombre,
        proveedor: item.proveedor,
        cantidad: qtyToOrder,
        costo: item.costo,
        subtotal: qtyToOrder * item.costo
      };
    });

    const totalCost = plan.reduce((acc, row) => acc + row.subtotal, 0);
    const totalUnits = plan.reduce((acc, row) => acc + row.cantidad, 0);
    context.plan = plan;
    context.totalCost = totalCost;
    context.totalUnits = totalUnits;

    if (plan.length === 0) {
      return {
        headline: 'Sin reposición pendiente:',
        items: ['Todos los productos revisados tienen stock suficiente según el criterio elegido.']
      };
    }

    return {
      headline: `Cantidades sugeridas (${input.secondary.toLowerCase()}):`,
      items: [
        ...plan.map((p) => `Pedir ${p.cantidad} de ${p.nombre} (estimado: ${formatARS(p.subtotal)}).`),
        `Total estimado de compra: ${formatARS(totalCost)} (${totalUnits} unidades en total).`
      ]
    };
  }

  if (stepId === 'draft') {
    const bySupplier = {};
    (context.plan || []).forEach((item) => {
      if (!bySupplier[item.proveedor]) {
        bySupplier[item.proveedor] = { lines: [], total: 0 };
      }
      bySupplier[item.proveedor].lines.push(`${item.cantidad} x ${item.nombre}`);
      bySupplier[item.proveedor].total += item.subtotal;
    });

    const drafts = Object.entries(bySupplier).map(([prov, info]) => ({
      proveedor: prov,
      detalle: info.lines.join(', '),
      total: info.total
    }));
    context.drafts = drafts;

    if (drafts.length === 0) {
      return {
        headline: 'No se crearon borradores de pedido:',
        items: ['Como no hay faltantes críticos, no se preparó ningún pedido al proveedor.']
      };
    }

    return {
      headline: `Se armaron ${drafts.length} borradores de pedido separados por proveedor:`,
      items: drafts.map(
        (d) => `${d.proveedor}: ${d.detalle} — estimado ${formatARS(d.total)}.`
      )
    };
  }

  if (stepId === 'email') {
    const count = (context.drafts || []).length;
    if (count === 0) {
      return {
        headline: 'Sin correos para enviar:',
        items: ['No había borradores pendientes para despachar.']
      };
    }
    return {
      headline: 'Resumen de borradores enviado por correo:',
      items: [
        `Se prepararon ${count} correos listos para los proveedores: ${(context.drafts || []).map((d) => d.proveedor).join(', ')}.`,
        'Quedaron con copia a tu casilla de compras para que puedas revisarlos antes de confirmar.'
      ]
    };
  }

  const draftCount = (context.drafts || []).length;
  return {
    headline: 'Se preparó este aviso por WhatsApp para el encargado de compras:',
    items: ['Destinatario: Encargado de compras.'],
    quote:
      draftCount > 0
        ? `Hola, en ${primaryName} hay ${context.criticalItems.length} productos bajo mínimo. Dejé listos ${draftCount} borradores de pedido a proveedores por un total estimado de ${formatARS(context.totalCost || 0)} para tu aprobación.`
        : `Hola, se revisó el stock de ${primaryName} y hoy no hay faltantes por debajo del mínimo.`
  };
}

/* ==========================================================================
 * Renderizado de interfaz — Pestaña 1 (WhatsApp + Explicación + Guardadas)
 * ========================================================================== */

function updateStatBadge(el, nextValue, prevValue) {
  if (!el) return;
  el.textContent = String(nextValue);
  if (prevValue >= 0 && nextValue !== prevValue) {
    el.classList.remove('is-pop');
    void el.offsetWidth;
    el.classList.add('is-pop');
  }
}

function renderHeaderStats() {
  const userQueries = state.chatMessages.filter((m) => m.sender === 'user').length;
  const recordsCount = state.records.length;
  const workflowRuns = state.counters.workflowRuns || 0;

  updateStatBadge(document.getElementById('stat-queries'), userQueries, prevHeaderStats.queries);
  updateStatBadge(document.getElementById('stat-records'), recordsCount, prevHeaderStats.records);
  updateStatBadge(document.getElementById('stat-workflows'), workflowRuns, prevHeaderStats.workflows);

  prevHeaderStats = {
    queries: userQueries,
    records: recordsCount,
    workflows: workflowRuns
  };
}

function renderCatalogReference() {
  const tbody = document.getElementById('catalog-table-body');
  if (!tbody) return;
  tbody.innerHTML = CATALOG.map(
    (item) => `
      <tr>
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

  const animatedId = lastAnimatedMessageId;
  lastAnimatedMessageId = null;

  container.innerHTML = state.chatMessages
    .map((msg) => {
      const isUser = msg.sender === 'user';
      const bubbleClass = [
        'wa-bubble',
        isUser ? 'wa-bubble--user' : 'wa-bubble--assistant',
        msg.escalated ? 'wa-bubble--escalated' : '',
        msg.id === animatedId ? 'wa-bubble--animate' : ''
      ]
        .filter(Boolean)
        .join(' ');

      const senderLabel = isUser
        ? 'Cliente (Vos)'
        : msg.escalated
          ? 'Asistente — Aviso enviado a tu equipo'
          : 'Asistente de WhatsApp';

      const tickIcon = isUser
        ? '<svg class="wa-check-svg" width="16" height="11" viewBox="0 0 20 14" aria-hidden="true"><path d="M1.5 7.5 5 11l6.5-8M7.5 7.5 11 11l7.5-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>'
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
    const typingWrap = document.createElement('div');
    typingWrap.className = 'wa-typing-bubble';
    typingWrap.setAttribute('role', 'status');
    typingWrap.setAttribute('aria-label', 'Escribiendo respuesta');
    typingWrap.innerHTML = `
      <div class="typing-indicator">
        <span class="wa-typing-bubble__dots" aria-hidden="true">
          <span class="typing-indicator__dot"></span>
          <span class="typing-indicator__dot"></span>
          <span class="typing-indicator__dot"></span>
        </span>
        <span class="wa-typing-bubble__text">Escribiendo respuesta...</span>
      </div>
    `;
    container.appendChild(typingWrap);
  }

  container.scrollTop = container.scrollHeight;
}

function renderBehindTheScenes(animate = false) {
  const summary = state.lastSummary;
  const panelBox = document.getElementById('behind-panel-box');
  const statusPill = document.getElementById('behind-status-pill');
  const titleEl = document.getElementById('behind-request-title');
  const descEl = document.getElementById('behind-request-desc');
  const pillsEl = document.getElementById('behind-detected-pills');
  const stepsEl = document.getElementById('behind-steps-list');
  const handoffNoteEl = document.getElementById('behind-handoff-note');
  const handoffPillEl = document.getElementById('behind-handoff-pill');

  if (!summary) {
    statusPill.className = 'pill-status pill-status--warn';
    statusPill.textContent = 'Esperando mensaje';
    titleEl.textContent = 'Todavía no enviaste ningún mensaje';
    descEl.textContent =
      'Tocá una de las consultas de prueba o escribí tu propio mensaje en el chat para ver qué detecta y resuelve el asistente.';
    pillsEl.innerHTML = '<span class="detected-pill">Todavía sin datos para mostrar</span>';
    stepsEl.innerHTML = `
      <li class="behind-steps__item">
        <span class="behind-steps__num">1</span>
        <span>Lee el mensaje del cliente apenas llega a tu WhatsApp.</span>
      </li>
      <li class="behind-steps__item">
        <span class="behind-steps__num">2</span>
        <span>Busca stock, precios o condiciones en la información de tu negocio.</span>
      </li>
      <li class="behind-steps__item">
        <span class="behind-steps__num">3</span>
        <span>Responde en segundos y deja la consulta guardada para tu seguimiento.</span>
      </li>
    `;
    handoffNoteEl.textContent =
      'Enviá una consulta para ver si el asistente la cierra solo o avisa a una persona de tu equipo.';
    handoffPillEl.className = 'pill-status pill-status--warn';
    handoffPillEl.textContent = 'En espera';
    return;
  }

  const toneClass = summary.escalated ? 'pill-status--danger' : 'pill-status--ok';
  statusPill.className = `pill-status ${toneClass}`;
  statusPill.textContent = summary.escalated ? 'Derivado a equipo' : 'Resuelto solo';

  titleEl.textContent = summary.requestTitle;
  descEl.textContent = summary.requestDesc;

  const detected = summary.detectedItems || [];
  if (detected.length === 0) {
    pillsEl.innerHTML = '<span class="detected-pill">Consulta libre sin datos puntuales</span>';
  } else {
    pillsEl.innerHTML = detected
      .map(
        (item, idx) => `
          <span class="detected-pill${animate ? ' detected-pill--pop' : ''}"${
            animate ? ` style="animation-delay: ${idx * 75}ms"` : ''
          }>
            <span class="detected-pill__key">${escapeHtml(item.label)}:</span>
            <span>${escapeHtml(item.value)}</span>
          </span>
        `
      )
      .join('');
  }

  const checkSvg =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.2 8.4 6.5 11.7 13 4.8" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" /></svg>';

  stepsEl.innerHTML = (summary.steps || [])
    .map(
      (stepText, idx) => `
        <li class="behind-steps__item${animate ? ' behind-steps__item--pop' : ''}"${
          animate ? ` style="animation-delay: ${idx * 130}ms"` : ''
        }>
          <span class="behind-steps__num behind-steps__num--done" aria-hidden="true">${checkSvg}</span>
          <span>${escapeHtml(stepText)}</span>
        </li>
      `
    )
    .join('');

  handoffNoteEl.textContent = summary.handoffNote;
  handoffPillEl.className = `pill-status ${toneClass}`;
  handoffPillEl.textContent = summary.handoffLabel;

  if (animate) {
    triggerViewAnimate(panelBox);
  }
}

function renderSavedConsultations(flashFirst = false) {
  const emptyEl = document.getElementById('saved-log-empty');
  const wrapEl = document.getElementById('saved-log-table-wrap');
  const tbody = document.getElementById('saved-log-tbody');

  if (!state.records.length) {
    emptyEl.hidden = false;
    wrapEl.hidden = true;
    tbody.innerHTML = '';
    return;
  }

  emptyEl.hidden = true;
  wrapEl.hidden = false;
  tbody.innerHTML = state.records
    .map((rec, idx) => {
      const toneClass =
        rec.statusTone === 'danger'
          ? 'pill-status--danger'
          : rec.statusTone === 'warn'
            ? 'pill-status--warn'
            : 'pill-status--ok';
      const flashAttr = flashFirst && idx === 0 ? ' class="row-flash"' : '';
      return `
        <tr${flashAttr}>
          <td>${escapeHtml(rec.time)}</td>
          <td>${escapeHtml(rec.motivo)}</td>
          <td>${escapeHtml(rec.resumen)}</td>
          <td><span class="pill-status ${toneClass}">${escapeHtml(rec.estado)}</span></td>
        </tr>
      `;
    })
    .join('');
}

/**
 * Procesa un mensaje enviado en el simulador de WhatsApp, muestra la respuesta
 * y actualiza la explicación y el listado de consultas guardadas.
 *
 * Precondiciones:
 * - `rawMessage` es una cadena no vacía y no hay otro envío en curso.
 *
 * Postcondiciones:
 * - Agrega el mensaje del cliente y la respuesta del asistente al historial, guarda el registro
 *   en `state.records` y persiste los cambios en el navegador.
 */
async function handleSendMessage(rawMessage) {
  const clean = String(rawMessage || '').trim();
  if (!clean || isSendingChat) return;

  isSendingChat = true;
  const userMsgId = `msg-${Date.now()}-u`;
  lastAnimatedMessageId = userMsgId;
  state.chatMessages.push({
    id: userMsgId,
    sender: 'user',
    text: clean,
    time: formatCurrentTime(),
    escalated: false
  });
  renderChatMessages();
  renderHeaderStats();

  const analysis = analyzeCustomerMessage(clean);
  await sleep(analysis.simulatedWaitMs);

  const assistantMsgId = `msg-${Date.now()}-a`;
  lastAnimatedMessageId = assistantMsgId;
  state.chatMessages.push({
    id: assistantMsgId,
    sender: 'assistant',
    text: analysis.replyText,
    time: formatCurrentTime(),
    escalated: analysis.escalated
  });

  state.lastSummary = analysis;
  if (analysis.savedRecord) {
    state.records.unshift(analysis.savedRecord);
  }

  isSendingChat = false;
  persistState();
  renderChatMessages();
  renderBehindTheScenes(true);
  renderSavedConsultations(Boolean(analysis.savedRecord));
  renderHeaderStats();
}

/**
 * Descarga las consultas guardadas en una planilla CSV compatible con Excel.
 *
 * Precondiciones:
 * - Existe al menos una consulta guardada en `state.records`.
 *
 * Postcondiciones:
 * - Inicia la descarga del archivo `.csv` o muestra un aviso si el listado está vacío.
 */
function exportSavedConsultationsCsv() {
  if (!state.records.length) {
    showToast('Probá al menos una consulta en el chat antes de descargar la planilla.');
    return;
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const columns = [
    { key: 'time', label: 'Hora' },
    { key: 'motivo', label: 'Motivo' },
    { key: 'resumen', label: 'Resumen' },
    { key: 'estado', label: 'Estado' }
  ];

  exportToCsv(state.records, columns, `consultas-whatsapp-talven-${stamp}`);
  showToast('Planilla CSV descargada con tus consultas guardadas.');
}

/* ==========================================================================
 * Renderizado y ejecución — Pestaña 2 (Automatización de tareas repetitivas)
 * ========================================================================== */

function getActiveScenario() {
  return (
    WORKFLOW_SCENARIOS.find((sc) => sc.id === state.workflow.selectedId) || WORKFLOW_SCENARIOS[0]
  );
}

function renderScenarioSelector() {
  const container = document.getElementById('wf-scenario-selector');
  if (!container) return;
  const activeId = state.workflow.selectedId;

  container.innerHTML = WORKFLOW_SCENARIOS.map((sc) => {
    const isActive = sc.id === activeId;
    return `
      <button
        type="button"
        class="wf-template-card ${isActive ? 'is-active' : ''}"
        data-wf-select="${sc.id}"
        aria-pressed="${isActive ? 'true' : 'false'}"
      >
        <div>
          <div class="wf-template-card__kicker">${escapeHtml(sc.kicker)}</div>
          <div class="wf-template-card__title">${escapeHtml(sc.title)}</div>
          <p class="wf-template-card__desc">${escapeHtml(sc.shortDesc)}</p>
        </div>
        <div class="wf-template-card__saving">
          Ahorro estimado: ${sc.weeklyHoursSaved.toFixed(1).replace('.', ',')} hs por semana
        </div>
      </button>
    `;
  }).join('');
}

function populateScenarioInputs(sampleIdx = state.workflow.sampleIndex) {
  const sc = getActiveScenario();
  const safeIdx = sampleIdx % sc.samples.length;
  state.workflow.sampleIndex = safeIdx;
  const sample = sc.samples[safeIdx];

  document.getElementById('wf-label-primary').textContent = sc.primaryLabel;
  document.getElementById('wf-label-secondary').textContent = sc.secondaryLabel;
  document.getElementById('wf-label-detail').textContent = sc.detailLabel;

  const primaryInput = document.getElementById('wf-field-primary');
  const secondarySelect = document.getElementById('wf-field-secondary');
  const detailInput = document.getElementById('wf-field-detail');

  primaryInput.value = sample.primary;
  secondarySelect.innerHTML = sc.secondaryOptions
    .map((opt) => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`)
    .join('');
  secondarySelect.value = sample.secondary;
  detailInput.value = sample.detail;

  updateSavingsBox();
}

function updateSavingsBox(animateHours = false) {
  const sc = getActiveScenario();
  const lastRun =
    state.workflow.lastRun && state.workflow.lastRun.scenarioId === sc.id
      ? state.workflow.lastRun
      : null;

  const activeSteps = sc.steps.filter(
    (step) => !step.optional || state.workflow.toggles[step.id] !== false
  ).length;

  const monthlyHours = Math.round(sc.weeklyHoursSaved * 4.3);
  const workDays = (monthlyHours / 8).toFixed(1).replace('.', ',');

  const weekEl = document.getElementById('wf-hours-week');
  const monthEl = document.getElementById('wf-hours-month');
  const formatWeek = (v) => `${v.toFixed(1).replace('.', ',')} horas`;
  const formatMonth = (v) => `${Math.round(v)} hs / mes`;

  if (animateHours) {
    animateFormattedCounter(weekEl, sc.weeklyHoursSaved, formatWeek, 540);
    animateFormattedCounter(monthEl, monthlyHours, formatMonth, 540);
  } else {
    weekEl.textContent = formatWeek(sc.weeklyHoursSaved);
    monthEl.textContent = formatMonth(monthlyHours);
  }

  document.getElementById('wf-hours-basis').textContent = sc.hoursBasis;
  document.getElementById('wf-days-month').textContent =
    `Equivale a unas ${workDays} jornadas laborales libres por mes.`;
  document.getElementById('wf-run-steps').textContent =
    `Pasos activos: ${activeSteps} de ${sc.steps.length}`;

  if (isRunningWorkflow) {
    document.getElementById('wf-run-status').textContent = 'En proceso';
    document.getElementById('wf-run-time').textContent = 'Probando...';
    document.getElementById('wf-run-note').textContent = 'Ejecutando cada paso en orden.';
    return;
  }

  if (!lastRun) {
    document.getElementById('wf-run-status').textContent = 'Sin probar';
    document.getElementById('wf-run-time').textContent = '--';
    document.getElementById('wf-run-note').textContent = 'Tocá "Probar automatización" para verlo.';
    return;
  }

  document.getElementById('wf-run-status').textContent = 'Listo';
  document.getElementById('wf-run-time').textContent = lastRun.executedTime;
  document.getElementById('wf-run-note').textContent = 'Resultado visible paso a paso a la derecha.';
}

function renderOutcomeMarkup(stepState, shouldReveal = false) {
  if (!stepState.outcome) return '';
  const revealClass = shouldReveal ? ' wf-outcome--reveal' : '';

  if (stepState.status === 'disabled') {
    return `
      <div class="wf-outcome wf-outcome--muted${revealClass}">
        ${escapeHtml(stepState.outcome.headline)}
      </div>
    `;
  }

  const itemsMarkup =
    stepState.outcome.items && stepState.outcome.items.length
      ? `<ul class="wf-outcome__list">${stepState.outcome.items
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join('')}</ul>`
      : '';

  const quoteMarkup = stepState.outcome.quote
    ? `<div class="wf-outcome__quote">${escapeHtml(stepState.outcome.quote)}</div>`
    : '';

  return `
    <div class="wf-outcome${revealClass}">
      <div class="wf-outcome__headline">${escapeHtml(stepState.outcome.headline)}</div>
      ${itemsMarkup}
      ${quoteMarkup}
    </div>
  `;
}

/**
 * Actualiza la barra de progreso porcentual (0% a 100%) de los 5 pasos de automatización.
 *
 * Precondiciones:
 * - `resolvedStates` es un arreglo con el estado actual de cada paso del escenario activo.
 *
 * Postcondiciones:
 * - Refleja el porcentaje de avance, la etiqueta de estado y el atributo `aria-valuenow`.
 */
function updateWorkflowProgress(resolvedStates) {
  const fillEl = document.getElementById('wf-progress-fill');
  const pctEl = document.getElementById('wf-progress-pct');
  const labelEl = document.getElementById('wf-progress-label');
  const barEl = document.getElementById('wf-progress-bar');
  if (!fillEl || !pctEl || !labelEl || !barEl) return;

  const totalSteps = resolvedStates.length || 1;
  let unitsCompleted = 0;
  let hasRunning = false;
  let hasAnyDone = false;

  resolvedStates.forEach((st) => {
    if (st.status === 'done') {
      unitsCompleted += 1;
      hasAnyDone = true;
    } else if (st.status === 'disabled' && st.outcome) {
      unitsCompleted += 1;
    } else if (st.status === 'running') {
      unitsCompleted += 0.45;
      hasRunning = true;
    }
  });

  const pct = Math.min(100, Math.round((unitsCompleted / totalSteps) * 100));
  const isComplete = !isRunningWorkflow && hasAnyDone && pct >= 100;

  fillEl.style.width = `${pct}%`;
  fillEl.classList.toggle('is-complete', isComplete);
  pctEl.textContent = `${pct}%`;
  barEl.setAttribute('aria-valuenow', String(pct));

  if (isRunningWorkflow || hasRunning) {
    labelEl.textContent = 'Ejecutando pasos automáticamente...';
  } else if (isComplete) {
    labelEl.textContent = 'Automatización completada';
  } else {
    labelEl.textContent = 'Progreso de ejecución';
  }
}

function renderScenarioPipeline(stepStates = null) {
  const sc = getActiveScenario();
  const listEl = document.getElementById('wf-pipeline-list');
  const badgeEl = document.getElementById('wf-pipeline-badge');
  if (!listEl) return;

  const revealStepId = newlyRevealedStepId;
  newlyRevealedStepId = null;

  const lastRun =
    !stepStates && state.workflow.lastRun && state.workflow.lastRun.scenarioId === sc.id
      ? state.workflow.lastRun
      : null;

  const resolvedStates =
    stepStates ||
    sc.steps.map((step) => {
      if (lastRun) {
        const saved = lastRun.steps.find((s) => s.id === step.id);
        if (saved) return saved;
      }
      const isEnabled = !step.optional || state.workflow.toggles[step.id] !== false;
      return {
        id: step.id,
        status: isEnabled ? 'pending' : 'disabled',
        outcome: null
      };
    });

  updateWorkflowProgress(resolvedStates);

  if (isRunningWorkflow) {
    badgeEl.className = 'pill-status pill-status--warn';
    badgeEl.textContent = 'En proceso';
  } else if (resolvedStates.some((s) => s.status === 'done')) {
    badgeEl.className = 'pill-status pill-status--ok';
    badgeEl.textContent = 'Listo';
  } else {
    badgeEl.className = 'pill-status pill-status--warn';
    badgeEl.textContent = 'Pendiente';
  }

  listEl.innerHTML = sc.steps
    .map((step, index) => {
      const st = resolvedStates[index] || { status: 'pending', outcome: null };
      const isChecked = !step.optional || state.workflow.toggles[step.id] !== false;

      let wrapClass = 'wf-step-wrap';
      let stepClass = 'wf-step';
      let pillClass = 'pill-status pill-status--warn';
      let pillText = 'Pendiente';
      let nodeInner = `0${index + 1}`;

      if (st.status === 'running') {
        wrapClass += ' is-line-active';
        stepClass += ' is-running';
        pillClass = 'pill-status pill-status--warn';
        pillText = 'En proceso';
      } else if (st.status === 'done') {
        wrapClass += ' is-line-done';
        stepClass += ' is-done';
        pillClass = 'pill-status pill-status--ok';
        pillText = 'Listo';
        nodeInner =
          '<svg class="wf-step__check-svg" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.2 8.4 6.5 11.7 13 4.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>';
      } else if (st.status === 'disabled' || !isChecked) {
        stepClass += ' is-disabled';
        pillClass = 'pill-status pill-status--warn';
        pillText = 'Desactivado';
      }

      const toggleMarkup = step.optional
        ? `
          <label class="wf-toggle">
            <input
              type="checkbox"
              data-wf-toggle="${step.id}"
              ${isChecked ? 'checked' : ''}
              ${isRunningWorkflow ? 'disabled' : ''}
            />
            <span>${escapeHtml(step.toggleLabel || 'Opcional')}</span>
          </label>
        `
        : '';

      return `
        <div class="${wrapClass}">
          <article class="${stepClass}">
            <div class="wf-step__head">
              <div class="wf-step__title-group">
                <span class="wf-step__num">${nodeInner}</span>
                <div>
                  <h3 class="wf-step__title">${escapeHtml(step.title)}</h3>
                  <p class="wf-step__desc">${escapeHtml(step.desc)}</p>
                </div>
              </div>
              <div class="wf-step__controls">
                ${toggleMarkup}
                <span class="${pillClass}">${pillText}</span>
              </div>
            </div>
            ${renderOutcomeMarkup(st, step.id === revealStepId)}
          </article>
        </div>
      `;
    })
    .join('');
}

/**
 * Ejecuta secuencialmente los pasos del escenario elegido mostrando resultados en lenguaje cotidiano.
 *
 * Precondiciones:
 * - Existe un escenario activo, el campo de detalle no está vacío y no hay otra prueba corriendo.
 *
 * Postcondiciones:
 * - Recorre cada paso actualizando su estado (`Pendiente` -> `En proceso` -> `Listo` o `Desactivado`),
 *   guarda el último resultado en `state.workflow.lastRun` y actualiza los indicadores.
 */
async function runSelectedScenario() {
  if (isRunningWorkflow) return;

  const sc = getActiveScenario();
  const input = {
    primary: document.getElementById('wf-field-primary').value.trim(),
    secondary: document.getElementById('wf-field-secondary').value,
    detail: document.getElementById('wf-field-detail').value.trim()
  };

  if (!input.detail) {
    showToast('Escribí o cargá un ejemplo antes de probar la automatización.');
    return;
  }

  isRunningWorkflow = true;
  workflowRunToken += 1;
  const currentToken = workflowRunToken;

  const runBtn = document.getElementById('btn-wf-run');
  runBtn.disabled = true;
  runBtn.textContent = 'Probando paso a paso...';

  const stepStates = sc.steps.map((step) => {
    const isEnabled = !step.optional || state.workflow.toggles[step.id] !== false;
    return {
      id: step.id,
      status: isEnabled ? 'pending' : 'disabled',
      outcome: null
    };
  });

  renderScenarioPipeline(stepStates);
  updateSavingsBox();

  const context = {};

  for (let i = 0; i < sc.steps.length; i += 1) {
    if (currentToken !== workflowRunToken) return;

    const step = sc.steps[i];
    const isEnabled = !step.optional || state.workflow.toggles[step.id] !== false;

    if (!isEnabled) {
      stepStates[i].status = 'disabled';
      stepStates[i].outcome = {
        headline: 'Paso desactivado para esta prueba. Podés prenderlo cuando quieras volver a probar.'
      };
      newlyRevealedStepId = step.id;
      renderScenarioPipeline(stepStates);
      await sleep(160);
      continue;
    }

    stepStates[i].status = 'running';
    renderScenarioPipeline(stepStates);

    await sleep(step.delayMs);
    if (currentToken !== workflowRunToken) return;

    stepStates[i].outcome = executeScenarioStep(sc.id, step.id, input, context);
    stepStates[i].status = 'done';
    newlyRevealedStepId = step.id;
    renderScenarioPipeline(stepStates);
  }

  state.workflow.lastRun = {
    scenarioId: sc.id,
    executedTime: formatCurrentTime(),
    steps: stepStates
  };
  state.counters.workflowRuns = (state.counters.workflowRuns || 0) + 1;

  isRunningWorkflow = false;
  runBtn.disabled = false;
  runBtn.textContent = 'Probar automatización';

  persistState();
  renderScenarioPipeline(stepStates);
  updateSavingsBox(true);
  renderHeaderStats();
  showToast('Automatización completada. Revisá el resultado de cada paso.');
}

/* ==========================================================================
 * Navegación de pestañas e inicialización
 * ========================================================================== */

function switchTab(tabId, animate = true) {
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
    if (isMatch && animate) {
      triggerViewAnimate(panel);
    }
  });

  if (state.activeTab === 'workflows' && animate) {
    updateSavingsBox(true);
  }
}

/**
 * Inicializa ambas pestañas del simulador, restaura el estado guardado y conecta los botones.
 *
 * Precondiciones:
 * - El documento `demos/ia-automatizacion.html` está cargado con todos sus elementos.
 *
 * Postcondiciones:
 * - Hidrata los enlaces de WhatsApp, renderiza chat, historial y escenarios de tareas repetitivas.
 */
function initIaSuite() {
  hydrateStaticWhatsAppLinks();

  renderCatalogReference();
  renderQuickPrompts();
  renderChatMessages();
  renderBehindTheScenes();
  renderSavedConsultations();

  renderScenarioSelector();
  populateScenarioInputs(state.workflow.sampleIndex || 0);
  renderScenarioPipeline();
  renderHeaderStats();
  switchTab(state.activeTab || 'whatsapp', false);

  // Cambio entre pestañas
  document.querySelectorAll('[data-tab-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.getAttribute('data-tab-target'));
    });
  });

  // Mostrar / ocultar lista de precios que conoce el asistente
  const catalogBtn = document.getElementById('btn-toggle-catalog');
  const catalogDrawer = document.getElementById('wa-catalog-drawer');
  catalogBtn.addEventListener('click', () => {
    const willOpen = catalogDrawer.hidden;
    catalogDrawer.hidden = !willOpen;
    catalogBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    catalogBtn.textContent = willOpen
      ? 'Ocultar lista de precios'
      : 'Ver lista de precios que conoce el asistente';
  });

  // 5 mensajes de prueba en un clic
  document.getElementById('wa-quick-prompts').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quick-prompt]');
    if (!btn) return;
    const idx = Number.parseInt(btn.getAttribute('data-quick-prompt'), 10);
    if (QUICK_PROMPTS[idx]) {
      handleSendMessage(QUICK_PROMPTS[idx]);
    }
  });

  // Campo libre del chat
  const composerForm = document.getElementById('wa-composer-form');
  const chatInput = document.getElementById('wa-input');
  composerForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    handleSendMessage(text);
  });

  // Descargar planilla CSV y reiniciar chat
  document.getElementById('btn-export-log-csv').addEventListener('click', exportSavedConsultationsCsv);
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
    renderBehindTheScenes();
    renderSavedConsultations();
    renderHeaderStats();
    showToast('Chat y consultas guardadas reiniciados.');
  });

  // Selector de escenarios cotidianos
  document.getElementById('wf-scenario-selector').addEventListener('click', (event) => {
    const card = event.target.closest('[data-wf-select]');
    if (!card) return;
    const nextId = card.getAttribute('data-wf-select');
    if (nextId === state.workflow.selectedId) return;

    workflowRunToken += 1;
    isRunningWorkflow = false;
    const runBtn = document.getElementById('btn-wf-run');
    runBtn.disabled = false;
    runBtn.textContent = 'Probar automatización';

    state.workflow.selectedId = nextId;
    state.workflow.sampleIndex = 0;
    persistState();
    renderScenarioSelector();
    populateScenarioInputs(0);
    updateSavingsBox(true);
    renderScenarioPipeline();
  });

  // Cargar otro ejemplo
  document.getElementById('btn-wf-alt-sample').addEventListener('click', () => {
    const sc = getActiveScenario();
    const nextIdx = ((state.workflow.sampleIndex || 0) + 1) % sc.samples.length;
    populateScenarioInputs(nextIdx);
    persistState();
    showToast(`Ejemplo ${nextIdx + 1} de ${sc.samples.length} cargado.`);
  });

  // Prender o apagar pasos opcionales
  document.getElementById('wf-pipeline-list').addEventListener('change', (event) => {
    const checkbox = event.target.closest('[data-wf-toggle]');
    if (!checkbox || isRunningWorkflow) return;
    const stepId = checkbox.getAttribute('data-wf-toggle');
    state.workflow.toggles[stepId] = checkbox.checked;
    if (state.workflow.lastRun && state.workflow.lastRun.scenarioId === state.workflow.selectedId) {
      state.workflow.lastRun = null;
    }
    persistState();
    renderScenarioPipeline();
    updateSavingsBox();
  });

  // Probar automatización y limpiar resultado
  document.getElementById('btn-wf-run').addEventListener('click', runSelectedScenario);
  document.getElementById('btn-wf-reset').addEventListener('click', () => {
    workflowRunToken += 1;
    isRunningWorkflow = false;
    const runBtn = document.getElementById('btn-wf-run');
    runBtn.disabled = false;
    runBtn.textContent = 'Probar automatización';

    if (state.workflow.lastRun && state.workflow.lastRun.scenarioId === state.workflow.selectedId) {
      state.workflow.lastRun = null;
      persistState();
    }
    renderScenarioPipeline();
    updateSavingsBox();
    showToast('Resultado limpiado. Podés volver a probar cuando quieras.');
  });
}

document.addEventListener('DOMContentLoaded', initIaSuite);
