/**
 * Controlador interactivo del sitio institucional con estimador y agenda — Estudio Vera & Asociados (Demo TALVEN).
 * Gestiona pestañas de servicios, estimador de abono mensual en tiempo real, agenda de turnos
 * con persistencia local, comprobante en pantalla, exportación a PDF y confirmación por WhatsApp.
 */

import { exportToPdf } from './dataTransfer.js';
import { loadDemoState, resetDemoState, saveDemoState } from './storage.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_KEY = 'web_institucional_vera_turnos';
const TIME_SLOTS = Object.freeze(['09:30', '11:00', '14:00', '15:30', '17:00']);

export const SERVICE_AREAS = Object.freeze([
  {
    id: 'monotributo',
    code: 'Área 01',
    tabTitle: 'Monotributo y Profesionales',
    title: 'Monotributo, recategorizaciones y profesionales independientes',
    desc: 'Ordenamos tu facturación mensual, controlamos topes de facturación acumulada y evitamos recategorizaciones de oficio o exclusiones inesperadas.',
    idealFor: 'Consultores, médicos, arquitectos, estudios independientes y comercios en régimen simplificado.',
    cadence: 'Seguimiento mensual de facturación + alertas de recategorización semestral.',
    deliverables: [
      'Control mensual de facturación acumulada y parámetros vigentes',
      'Liquidación de Ingresos Brutos local o Convenio Multilateral',
      'Recategorización semestral con proyección de impacto anual',
      'Asistencia en facturación electrónica y exportación de servicios',
      'Certificaciones de ingresos firmadas para bancos y alquileres'
    ],
    estimatorPreset: { clientType: 'monotributo', invoices: 'tier1', employees: 0, multilateral: false, reporting: false },
    bookingType: 'Ordenamiento Monotributo / RI'
  },
  {
    id: 'pymes',
    code: 'Área 02',
    tabTitle: 'Pymes y Sociedades',
    title: 'Gestión impositiva y contable integral para pymes y sociedades',
    desc: 'Llevamos la contabilidad mensual y las liquidaciones nacionales y provinciales de tu empresa con calendario anticipado y cierre de balance sin fricción.',
    idealFor: 'SRL, SA, SAS y responsables inscriptos con operación comercial o de servicios en expansión.',
    cadence: 'Cierre impositivo mensual + reunión trimestral de planificación fiscal.',
    deliverables: [
      'Liquidación mensual de IVA, Libro IVA Digital e Ingresos Brutos',
      'Contabilidad mensual, conciliaciones bancarias y libros rubricados',
      'Armado y presentación de estados contables anuales ante IGJ / DPPJ',
      'Liquidación de Impuesto a las Ganancias sociedades y participaciones',
      'Proyección de anticipos y planificación fiscal preventiva'
    ],
    estimatorPreset: { clientType: 'sociedad', invoices: 'tier2', employees: 5, multilateral: true, reporting: true },
    bookingType: 'Diagnóstico Pyme / Sociedad'
  },
  {
    id: 'sueldos',
    code: 'Área 03',
    tabTitle: 'Liquidación de Sueldos',
    title: 'Liquidación de haberes, cargas sociales y cumplimiento laboral',
    desc: 'Administramos tu nómina de punta a punta respetando convenios colectivos, novedades mensuales y obligaciones ante ARCA y sindicatos.',
    idealFor: 'Empresas de 1 a 40 colaboradores que buscan puntualidad y cero errores en recibos y F.931.',
    cadence: 'Corte mensual de novedades + entrega de recibos 48 h antes del pago.',
    deliverables: [
      'Emisión de recibos digitales y Libro de Sueldos Digital',
      'Liquidación de cargas sociales (F.931) y boletas sindicales',
      'Altas, bajas, licencias, vacaciones, SAC y liquidaciones finales',
      'Asesoramiento en convenios colectivos (Comercio, UOM, Construcción y otros)',
      'Respuestas a inspecciones laborales y certificaciones de servicios'
    ],
    estimatorPreset: { clientType: 'sociedad', invoices: 'tier2', employees: 10, multilateral: false, reporting: false },
    bookingType: 'Liquidación de Sueldos'
  },
  {
    id: 'auditoria',
    code: 'Área 04',
    tabTitle: 'Auditoría',
    title: 'Auditoría de estados contables, control interno y diagnósticos',
    desc: 'Emitimos informes independientes de auditoría y revisamos circuitos administrativos para dar respaldo frente a bancos, socios e inversores.',
    idealFor: 'Sociedades que requieren balance auditado, restructuración interna o evaluación de procesos.',
    cadence: 'Plan de auditoría acordado por hitos con informe de hallazgos accionables.',
    deliverables: [
      'Auditoría externa anual de estados contables con firma matriculada',
      'Revisión de circuitos de facturación, compras, tesorería e inventarios',
      'Due diligence contable y fiscal para incorporación de socios',
      'Informes especiales y certificaciones contables a medida',
      'Matriz de riesgos fiscales y plan de regularización priorizado'
    ],
    estimatorPreset: { clientType: 'sociedad', invoices: 'tier3', employees: 15, multilateral: true, reporting: true },
    bookingType: 'Auditoría y Balances'
  }
]);

const CLIENT_TYPE_CONFIG = Object.freeze({
  monotributo: { label: 'Monotributista', base: 52000 },
  ri: { label: 'Responsable Inscripto', base: 118000 },
  sociedad: { label: 'Sociedad (SRL / SA)', base: 235000 }
});

const INVOICE_TIER_CONFIG = Object.freeze({
  tier1: { label: 'Hasta 40 comprobantes/mes', add: 0 },
  tier2: { label: '41 a 120 comprobantes/mes', add: 42000 },
  tier3: { label: '121 a 300 comprobantes/mes', add: 95000 },
  tier4: { label: 'Más de 300 comprobantes/mes', add: 165000 }
});

const state = {
  activeServiceId: SERVICE_AREAS[0].id,
  estimator: {
    clientType: 'monotributo',
    invoices: 'tier1',
    employees: 0,
    multilateral: false,
    reporting: false
  },
  upcomingDates: [],
  selectedDateIso: '',
  selectedSlot: '',
  bookings: loadDemoState(STORAGE_KEY, () => []),
  activeReceiptId: null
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

function showToast(message) {
  const el = document.getElementById('demo-toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 3000);
}

/**
 * Genera los próximos `count` días hábiles (lunes a viernes) a partir de la fecha base.
 *
 * Precondiciones:
 * - `count` es un entero positivo (por defecto 8) y `fromDate` es un objeto `Date` válido.
 *
 * Postcondiciones:
 * - Devuelve un arreglo de objetos `{ iso, dayShort, dayNum, monthShort, fullLabel }` sin sábados ni domingos.
 */
export function buildUpcomingWeekdays(count = 8, fromDate = new Date()) {
  const result = [];
  const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

  while (result.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dayOfWeek = cursor.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) continue;

    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const dayShort = dayNames[dayOfWeek];
    const monthShort = monthNames[cursor.getMonth()];

    result.push({
      iso,
      dayShort,
      dayNum: dd,
      monthShort,
      fullLabel: `${dayShort} ${dd} ${monthShort} ${yyyy}`
    });
  }

  return result;
}

/**
 * Calcula el rango mensual orientativo de honorarios y la lista de entregables según la configuración.
 *
 * Precondiciones:
 * - `cfg` contiene `{ clientType, invoices, employees, multilateral, reporting }` con valores válidos.
 *
 * Postcondiciones:
 * - Devuelve `{ min, max, breakdown, deliverables, summaryText }` sin mutar `cfg`.
 */
export function calculateMonthlyEstimate(cfg) {
  const client = CLIENT_TYPE_CONFIG[cfg.clientType] || CLIENT_TYPE_CONFIG.monotributo;
  const inv = INVOICE_TIER_CONFIG[cfg.invoices] || INVOICE_TIER_CONFIG.tier1;
  const employees = Math.max(0, Math.min(40, Number(cfg.employees) || 0));

  const payrollUnit = employees <= 5 ? 16500 : employees <= 15 ? 14800 : 13200;
  const payrollCost = employees * payrollUnit;
  const multilateralCost = cfg.multilateral ? 38000 : 0;
  const reportingCost = cfg.reporting ? 64000 : 0;

  const baseTotal = client.base + inv.add + payrollCost + multilateralCost + reportingCost;
  const min = Math.round((baseTotal * 0.92) / 1000) * 1000;
  const max = Math.round((baseTotal * 1.1) / 1000) * 1000;

  const breakdown = [
    { label: `Base ${client.label}`, value: formatArs(client.base) },
    { label: inv.label, value: inv.add > 0 ? `+ ${formatArs(inv.add)}` : 'Incluido' }
  ];

  if (employees > 0) {
    breakdown.push({ label: `Liquidación laboral (${employees} emp.)`, value: `+ ${formatArs(payrollCost)}` });
  }
  if (cfg.multilateral) {
    breakdown.push({ label: 'Convenio Multilateral IIBB', value: `+ ${formatArs(multilateralCost)}` });
  }
  if (cfg.reporting) {
    breakdown.push({ label: 'Tablero de resultados y flujo', value: `+ ${formatArs(reportingCost)}` });
  }

  const deliverables = [];
  if (cfg.clientType === 'monotributo') {
    deliverables.push('Control mensual de facturación y alertas de recategorización');
    deliverables.push('Liquidación mensual de Ingresos Brutos');
    deliverables.push('Soporte directo con contador asignado por WhatsApp y correo');
  } else if (cfg.clientType === 'ri') {
    deliverables.push('Liquidación mensual de IVA, Libro IVA Digital e Ingresos Brutos');
    deliverables.push('Proyección anual de Ganancias y Bienes Personales');
    deliverables.push('Calendario mensual de vencimientos enviado con 5 días hábiles de anticipación');
  } else {
    deliverables.push('Liquidación impositiva mensual integral (IVA, IIBB, retenciones y percepciones)');
    deliverables.push('Contabilidad mensual, conciliaciones bancarias y preparación de balance anual');
    deliverables.push('Calendario fiscal anticipado y asesoramiento societario continuo');
  }

  if (employees > 0) {
    deliverables.push(`Recibos digitales, Libro de Sueldos Digital y F.931 para ${employees} colaborador${employees === 1 ? '' : 'es'}`);
  }
  if (cfg.multilateral) {
    deliverables.push('Declaración mensual SIFERE en jurisdicciones activas y armado de CM05');
  }
  if (cfg.reporting) {
    deliverables.push('Informe gerencial mensual en PDF con evolución de ingresos, gastos y caja');
  }

  const summaryText = `${client.label} | ${inv.label} | ${employees} empleados | Rango estimado: ${formatArs(min)} a ${formatArs(max)} + IVA`;

  return { min, max, breakdown, deliverables, summaryText };
}

/**
 * Devuelve el conjunto de horarios ocupados para una fecha ISO combinando disponibilidad base y reservas guardadas.
 *
 * Precondiciones:
 * - `dateIso` tiene formato `YYYY-MM-DD` y `bookings` es el arreglo de turnos persistidos.
 *
 * Postcondiciones:
 * - Devuelve un `Set<string>` con los horarios no disponibles en esa fecha.
 */
export function getOccupiedSlotsForDate(dateIso, bookings) {
  const occupied = new Set();
  const dayNumber = Number(String(dateIso).slice(-2)) || 1;
  // Simulación realista de un turno previo en la agenda del estudio por día hábil
  occupied.add(TIME_SLOTS[dayNumber % TIME_SLOTS.length]);

  bookings.forEach((item) => {
    if (item.dateIso === dateIso) {
      occupied.add(item.slot);
    }
  });

  return occupied;
}

/**
 * Construye una URL de WhatsApp con el comprobante estructurado de la reserva confirmada.
 *
 * Precondiciones:
 * - `booking` contiene `{ code, type, modality, dateLabel, slot, name, email, phone }`.
 *
 * Postcondiciones:
 * - Devuelve una URL absoluta generada por `buildWhatsAppUrl` lista para compartir la reserva.
 */
export function buildBookingWhatsAppUrl(booking) {
  const lines = [
    'Hola Estudio Vera & Asociados (demo web TALVEN), confirmo mi reserva de consulta:',
    `Código de turno: ${booking.code}`,
    `Tipo de consulta: ${booking.type}`,
    `Modalidad: ${booking.modality}`,
    `Fecha y horario: ${booking.dateLabel} a las ${booking.slot} h`,
    `Nombre: ${booking.name}`,
    `Correo: ${booking.email}`,
    `Teléfono: ${booking.phone}`
  ];
  if (booking.company) lines.push(`Empresa / Actividad: ${booking.company}`);
  if (booking.notes) lines.push(`Notas: ${booking.notes}`);

  return buildWhatsAppUrl(lines.join('\n'));
}

function downloadBookingPdf(booking) {
  const rows = [
    { field: 'Codigo de reserva', value: booking.code },
    { field: 'Estado', value: 'Confirmado (Entorno Demo)' },
    { field: 'Tipo de consulta', value: booking.type },
    { field: 'Modalidad', value: booking.modality },
    { field: 'Fecha', value: booking.dateLabel },
    { field: 'Horario', value: `${booking.slot} h (Argentina)` },
    { field: 'Solicitante', value: booking.name },
    { field: 'Correo electronico', value: booking.email },
    { field: 'Telefono / WhatsApp', value: booking.phone }
  ];

  if (booking.company) {
    rows.push({ field: 'Empresa / Actividad', value: booking.company });
  }
  if (booking.notes) {
    rows.push({ field: 'Notas de la consulta', value: booking.notes });
  }

  exportToPdf({
    title: 'Comprobante de Turno - Estudio Vera y Asociados',
    subtitle: `Reserva ${booking.code} | Emitido el ${new Date(booking.createdAt).toLocaleDateString('es-AR')}`,
    filename: `comprobante-turno-${booking.code.toLowerCase()}`,
    summaryLines: [
      `Turno confirmado para ${booking.name} el ${booking.dateLabel} a las ${booking.slot} h.`,
      `Modalidad seleccionada: ${booking.modality}.`,
      'Para reprogramar con anticipacion, responder mediante el canal de WhatsApp del estudio.'
    ],
    columns: [
      { key: 'field', label: 'Detalle', widthRatio: 1.3 },
      { key: 'value', label: 'Informacion registrada', widthRatio: 2.7 }
    ],
    rows
  });

  showToast(`Comprobante PDF descargado (${booking.code}).`);
}

function renderServiceTabs() {
  const tabsWrap = document.getElementById('service-tabs');
  const panelWrap = document.getElementById('service-panel');
  if (!tabsWrap || !panelWrap) return;

  tabsWrap.innerHTML = SERVICE_AREAS.map((area) => {
    const isActive = area.id === state.activeServiceId;
    return `
      <button
        type="button"
        role="tab"
        id="tab-${escapeHtml(area.id)}"
        aria-selected="${isActive ? 'true' : 'false'}"
        class="service-tab-btn${isActive ? ' is-active' : ''}"
        data-service-tab="${escapeHtml(area.id)}"
      >
        <span class="service-tab-btn__code">${escapeHtml(area.code)}</span>
        <span class="service-tab-btn__title">${escapeHtml(area.tabTitle)}</span>
      </button>
    `;
  }).join('');

  const active = SERVICE_AREAS.find((a) => a.id === state.activeServiceId) || SERVICE_AREAS[0];
  panelWrap.setAttribute('aria-labelledby', `tab-${active.id}`);
  panelWrap.innerHTML = `
    <div>
      <span class="eyebrow">${escapeHtml(active.code)} · ${escapeHtml(active.tabTitle)}</span>
      <h3 class="service-panel__title" style="margin-top: 0.6rem">${escapeHtml(active.title)}</h3>
      <p class="service-panel__desc">${escapeHtml(active.desc)}</p>

      <div class="service-meta-box">
        <div><strong>Pensado para:</strong> ${escapeHtml(active.idealFor)}</div>
        <div style="margin-top: 0.4rem"><strong>Cadencia habitual:</strong> ${escapeHtml(active.cadence)}</div>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; margin-top: 1.25rem">
        <button type="button" class="btn btn--dark btn--sm" data-estimate-service="${escapeHtml(active.id)}">
          Estimar para esta área
        </button>
        <button type="button" class="btn btn--ghost-dark btn--sm" data-book-service="${escapeHtml(active.id)}">
          Reservar consulta
        </button>
      </div>
    </div>

    <div class="panel-box" style="background-color: #ffffff">
      <div class="panel-box__head" style="margin-bottom: 0.5rem">
        <h4 class="panel-box__title">Entregables y alcance incluido</h4>
      </div>
      <ul class="checklist">
        ${active.deliverables.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
      </ul>
    </div>
  `;
}

function renderEstimator() {
  const estimate = calculateMonthlyEstimate(state.estimator);

  // Sincronización de botones segmentados
  document.querySelectorAll('[data-client-type]').forEach((btn) => {
    const active = btn.getAttribute('data-client-type') === state.estimator.clientType;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  document.querySelectorAll('[data-invoices]').forEach((btn) => {
    const active = btn.getAttribute('data-invoices') === state.estimator.invoices;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });

  const empRange = document.getElementById('est-employees-range');
  const empVal = document.getElementById('est-employees-value');
  empRange.value = String(state.estimator.employees);
  empVal.textContent = `${state.estimator.employees} emp.`;

  document.getElementById('est-opt-multilateral').checked = state.estimator.multilateral;
  document.getElementById('est-opt-reporting').checked = state.estimator.reporting;

  document.getElementById('est-range-display').textContent = `${formatArs(estimate.min)} - ${formatArs(estimate.max)}`;

  document.getElementById('est-breakdown').innerHTML = estimate.breakdown
    .map(
      (row) => `
        <div class="estimator-breakdown__row">
          <span>${escapeHtml(row.label)}</span>
          <strong>${escapeHtml(row.value)}</strong>
        </div>
      `
    )
    .join('');

  document.getElementById('est-deliverables').innerHTML = estimate.deliverables
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const waMessage = [
    'Hola Estudio Vera & Asociados (demo web TALVEN), consulto por un abono mensual estimado:',
    estimate.summaryText
  ].join('\n');
  document.getElementById('btn-estimate-whatsapp').setAttribute('href', buildWhatsAppUrl(waMessage));
}

function renderBookingDates() {
  const datesWrap = document.getElementById('booking-dates');
  if (!datesWrap) return;

  datesWrap.innerHTML = state.upcomingDates
    .map((day) => {
      const active = day.iso === state.selectedDateIso;
      return `
        <button
          type="button"
          class="date-btn${active ? ' is-active' : ''}"
          data-date-iso="${escapeHtml(day.iso)}"
          aria-pressed="${active ? 'true' : 'false'}"
        >
          <span class="date-btn__day">${escapeHtml(day.dayShort)}</span>
          <span class="date-btn__num">${escapeHtml(day.dayNum)} ${escapeHtml(day.monthShort)}</span>
        </button>
      `;
    })
    .join('');
}

function renderBookingSlots() {
  const slotsWrap = document.getElementById('booking-slots');
  if (!slotsWrap) return;

  const occupied = getOccupiedSlotsForDate(state.selectedDateIso, state.bookings);
  if (state.selectedSlot && occupied.has(state.selectedSlot)) {
    state.selectedSlot = '';
  }

  slotsWrap.innerHTML = TIME_SLOTS.map((slot) => {
    const isTaken = occupied.has(slot);
    const isActive = !isTaken && state.selectedSlot === slot;
    return `
      <button
        type="button"
        class="slot-btn${isActive ? ' is-active' : ''}"
        data-slot="${escapeHtml(slot)}"
        ${isTaken ? 'disabled title="Horario ocupado"' : ''}
        aria-pressed="${isActive ? 'true' : 'false'}"
      >
        ${escapeHtml(slot)}${isTaken ? ' · Oc.' : ' h'}
      </button>
    `;
  }).join('');
}

function renderReceipt() {
  const container = document.getElementById('receipt-container');
  if (!container) return;

  const booking = state.bookings.find((b) => b.code === state.activeReceiptId) || null;
  if (!booking) {
    container.innerHTML = `
      <div class="panel-box">
        <div class="panel-box__head">
          <h3 class="panel-box__title">Comprobante inmediato de turno</h3>
          <span class="pill-status pill-status--warn">Pendiente</span>
        </div>
        <p style="font-size: var(--text-sm); color: var(--color-ink-700)">
          Completá el formulario de la izquierda y confirmá tu horario para generar aquí el comprobante oficial con
          código de turno, descarga en PDF y confirmación directa por WhatsApp.
        </p>
      </div>
    `;
    return;
  }

  const waUrl = buildBookingWhatsAppUrl(booking);

  container.innerHTML = `
    <article class="receipt-card">
      <div class="receipt-card__head">
        <div>
          <div class="receipt-card__code">TURNO ${escapeHtml(booking.code)}</div>
          <h3 style="margin-top: 0.2rem; font-size: 1.05rem; color: var(--color-paper-100)">Reserva confirmada</h3>
        </div>
        <span class="pill-status pill-status--ok">Confirmado</span>
      </div>

      <div class="receipt-card__body">
        <div class="receipt-rows">
          <div class="receipt-row">
            <span class="receipt-row__k">Consulta</span>
            <span class="receipt-row__v">${escapeHtml(booking.type)}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-row__k">Fecha y hora</span>
            <span class="receipt-row__v">${escapeHtml(booking.dateLabel)} · ${escapeHtml(booking.slot)} h</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-row__k">Modalidad</span>
            <span class="receipt-row__v">${escapeHtml(booking.modality)}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-row__k">Solicitante</span>
            <span class="receipt-row__v">${escapeHtml(booking.name)}</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-row__k">Contacto</span>
            <span class="receipt-row__v">${escapeHtml(booking.email)} · ${escapeHtml(booking.phone)}</span>
          </div>
          ${
            booking.company
              ? `<div class="receipt-row"><span class="receipt-row__k">Empresa</span><span class="receipt-row__v">${escapeHtml(booking.company)}</span></div>`
              : ''
          }
          ${
            booking.notes
              ? `<div class="receipt-row"><span class="receipt-row__k">Notas</span><span class="receipt-row__v">${escapeHtml(booking.notes)}</span></div>`
              : ''
          }
        </div>

        <div style="display: flex; flex-direction: column; gap: 0.55rem; margin-top: 0.4rem">
          <a class="btn btn--primary btn--sm" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer" style="width: 100%">
            Confirmar turno por WhatsApp
          </a>
          <button id="btn-receipt-pdf" type="button" class="btn btn--dark btn--sm" style="width: 100%">
            Descargar comprobante PDF
          </button>
        </div>
      </div>
    </article>
  `;

  const pdfBtn = document.getElementById('btn-receipt-pdf');
  if (pdfBtn) {
    pdfBtn.addEventListener('click', () => downloadBookingPdf(booking));
  }
}

function renderRecentBookings() {
  const listWrap = document.getElementById('recent-bookings-list');
  if (!listWrap) return;

  if (state.bookings.length === 0) {
    listWrap.innerHTML = `
      <p style="font-size: var(--text-sm); color: var(--color-ink-500)">
        Aún no hay reservas guardadas en esta sesión. Las reservas que confirmes se almacenan localmente en tu
        navegador para que puedas probar la persistencia.
      </p>
    `;
    return;
  }

  listWrap.innerHTML = state.bookings
    .slice(0, 6)
    .map(
      (booking) => `
        <div class="recent-item">
          <div>
            <div class="recent-item__title">${escapeHtml(booking.type)}</div>
            <div class="recent-item__meta">
              ${escapeHtml(booking.code)} · ${escapeHtml(booking.dateLabel)} ${escapeHtml(booking.slot)} h · ${escapeHtml(booking.name)}
            </div>
          </div>
          <div style="display: flex; gap: 0.4rem">
            <button type="button" class="action-link" data-view-receipt="${escapeHtml(booking.code)}">Ver</button>
            <button type="button" class="action-link" data-pdf-receipt="${escapeHtml(booking.code)}">PDF</button>
          </div>
        </div>
      `
    )
    .join('');
}

function handleBookingSubmit(event) {
  event.preventDefault();
  const errorBox = document.getElementById('booking-error');
  errorBox.hidden = true;

  const type = document.getElementById('booking-type').value;
  const modality = document.getElementById('booking-modality').value;
  const name = document.getElementById('booking-name').value.trim();
  const email = document.getElementById('booking-email').value.trim();
  const phone = document.getElementById('booking-phone').value.trim();
  const company = document.getElementById('booking-company').value.trim();
  const notes = document.getElementById('booking-notes').value.trim();

  const dateObj = state.upcomingDates.find((d) => d.iso === state.selectedDateIso);
  const occupied = getOccupiedSlotsForDate(state.selectedDateIso, state.bookings);

  if (!dateObj) {
    errorBox.textContent = 'Seleccioná una fecha hábil para tu consulta.';
    errorBox.hidden = false;
    return;
  }
  if (!state.selectedSlot || occupied.has(state.selectedSlot)) {
    errorBox.textContent = 'Elegí un horario disponible para la fecha seleccionada.';
    errorBox.hidden = false;
    return;
  }
  if (name.length < 3) {
    errorBox.textContent = 'Ingresá tu nombre y apellido completo.';
    errorBox.hidden = false;
    document.getElementById('booking-name').focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errorBox.textContent = 'Ingresá un correo electrónico válido.';
    errorBox.hidden = false;
    document.getElementById('booking-email').focus();
    return;
  }
  if (phone.replace(/\D/g, '').length < 7) {
    errorBox.textContent = 'Ingresá un teléfono o WhatsApp válido (al menos 7 dígitos).';
    errorBox.hidden = false;
    document.getElementById('booking-phone').focus();
    return;
  }

  const randomSuffix = String(Math.floor(100 + Math.random() * 900));
  const code = `EVA-${dateObj.iso.replace(/-/g, '')}-${randomSuffix}`;
  const booking = {
    code,
    type,
    modality,
    dateIso: dateObj.iso,
    dateLabel: dateObj.fullLabel,
    slot: state.selectedSlot,
    name,
    email,
    phone,
    company,
    notes,
    createdAt: new Date().toISOString()
  };

  state.bookings = [booking, ...state.bookings];
  saveDemoState(STORAGE_KEY, state.bookings);
  state.activeReceiptId = booking.code;
  state.selectedSlot = '';

  event.target.reset();
  renderBookingSlots();
  renderReceipt();
  renderRecentBookings();
  showToast(`Turno ${booking.code} confirmado y guardado.`);
}

function bindEvents() {
  // Pestañas de servicios y acciones internas
  document.getElementById('service-tabs').addEventListener('click', (event) => {
    const tab = event.target.closest('[data-service-tab]');
    if (!tab) return;
    state.activeServiceId = tab.getAttribute('data-service-tab');
    renderServiceTabs();
  });

  document.getElementById('service-panel').addEventListener('click', (event) => {
    const estBtn = event.target.closest('[data-estimate-service]');
    if (estBtn) {
      const area = SERVICE_AREAS.find((a) => a.id === estBtn.getAttribute('data-estimate-service'));
      if (area) {
        state.estimator = { ...area.estimatorPreset };
        renderEstimator();
        document.getElementById('estimador').scrollIntoView({ behavior: 'smooth' });
        showToast(`Estimador configurado para ${area.tabTitle}.`);
      }
      return;
    }

    const bookBtn = event.target.closest('[data-book-service]');
    if (bookBtn) {
      const area = SERVICE_AREAS.find((a) => a.id === bookBtn.getAttribute('data-book-service'));
      if (area) {
        document.getElementById('booking-type').value = area.bookingType;
        document.getElementById('turnos').scrollIntoView({ behavior: 'smooth' });
      }
    }
  });

  // Controles del estimador
  document.getElementById('est-client-type').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-client-type]');
    if (!btn) return;
    state.estimator.clientType = btn.getAttribute('data-client-type');
    renderEstimator();
  });

  document.getElementById('est-invoices-range').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-invoices]');
    if (!btn) return;
    state.estimator.invoices = btn.getAttribute('data-invoices');
    renderEstimator();
  });

  document.getElementById('est-employees-range').addEventListener('input', (event) => {
    state.estimator.employees = Number(event.target.value) || 0;
    renderEstimator();
  });

  document.querySelectorAll('[data-emp-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.estimator.employees = Number(btn.getAttribute('data-emp-preset')) || 0;
      renderEstimator();
    });
  });

  document.getElementById('est-opt-multilateral').addEventListener('change', (event) => {
    state.estimator.multilateral = event.target.checked;
    renderEstimator();
  });

  document.getElementById('est-opt-reporting').addEventListener('change', (event) => {
    state.estimator.reporting = event.target.checked;
    renderEstimator();
  });

  document.getElementById('btn-apply-estimate-booking').addEventListener('click', () => {
    const estimate = calculateMonthlyEstimate(state.estimator);
    const bookingTypeSelect = document.getElementById('booking-type');
    if (state.estimator.clientType === 'sociedad') {
      bookingTypeSelect.value = 'Diagnóstico Pyme / Sociedad';
    } else if (state.estimator.employees > 0) {
      bookingTypeSelect.value = 'Liquidación de Sueldos';
    } else {
      bookingTypeSelect.value = 'Ordenamiento Monotributo / RI';
    }

    document.getElementById('booking-notes').value = `Referencia desde estimador: ${estimate.summaryText}`;
    document.getElementById('turnos').scrollIntoView({ behavior: 'smooth' });
    showToast('Perfil del estimador copiado al formulario de reserva.');
  });

  // Controles de la agenda
  document.getElementById('booking-dates').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-date-iso]');
    if (!btn) return;
    state.selectedDateIso = btn.getAttribute('data-date-iso');
    state.selectedSlot = '';
    renderBookingDates();
    renderBookingSlots();
  });

  document.getElementById('booking-slots').addEventListener('click', (event) => {
    const btn = event.target.closest('[data-slot]');
    if (!btn || btn.disabled) return;
    state.selectedSlot = btn.getAttribute('data-slot');
    renderBookingSlots();
  });

  document.getElementById('booking-form').addEventListener('submit', handleBookingSubmit);

  document.getElementById('recent-bookings-list').addEventListener('click', (event) => {
    const viewBtn = event.target.closest('[data-view-receipt]');
    if (viewBtn) {
      state.activeReceiptId = viewBtn.getAttribute('data-view-receipt');
      renderReceipt();
      return;
    }

    const pdfBtn = event.target.closest('[data-pdf-receipt]');
    if (pdfBtn) {
      const code = pdfBtn.getAttribute('data-pdf-receipt');
      const target = state.bookings.find((b) => b.code === code);
      if (target) downloadBookingPdf(target);
    }
  });

  document.getElementById('btn-reset-bookings').addEventListener('click', () => {
    state.bookings = resetDemoState(STORAGE_KEY, () => []);
    state.activeReceiptId = null;
    state.selectedSlot = '';
    renderBookingSlots();
    renderReceipt();
    renderRecentBookings();
    showToast('Historial local de turnos reiniciado.');
  });
}

function init() {
  hydrateStaticWhatsAppLinks();

  state.upcomingDates = buildUpcomingWeekdays(8);
  state.selectedDateIso = state.upcomingDates[0]?.iso || '';
  if (state.bookings.length > 0) {
    state.activeReceiptId = state.bookings[0].code;
  }

  renderServiceTabs();
  renderEstimator();
  renderBookingDates();
  renderBookingSlots();
  renderReceipt();
  renderRecentBookings();
  bindEvents();
}

document.addEventListener('DOMContentLoaded', init);
