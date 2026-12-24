/**
 * Controlador del sitio institucional adaptable por rubro (Demo Web 02 — TALVEN).
 * Gestiona cuatro arquitecturas profesionales distintas, estimador en vivo con cifras animadas
 * y asistente interactivo de reserva en 3 pasos con persistencia local y envío por WhatsApp.
 */

import { RUBRO_PROFILES } from './data/perfiles.js';
import { loadDemoState, resetDemoState, saveDemoState } from './storage.js';
import { escapeHtml, showToast, animateNumber } from './ui.js';
import { formatARS } from '../utils/format.js';
import { initScrollChrome } from '../utils/scrollEffects.js';
import { buildWhatsAppUrl, hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

const STORAGE_PREFIX = 'web_institucional_rubro_v3_';
const ACTIVE_RUBRO_KEY = 'web_institucional_active_rubro_v3';
const DEFAULT_RUBRO_ID = 'contable';

function getClinicIconSvg(index) {
  const icons = [
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3L19 6.5V12.5C19 16.8 15.8 20.1 12 21C8.2 20.1 5 16.8 5 12.5V6.5L12 3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.5 12L11.2 13.7L14.8 10" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="6" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 12H15.5M12 8.5V15.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.7"/></svg>',
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5L14.2 9.4L20.2 11.5L14.2 13.6L12 19.5L9.8 13.6L3.8 11.5L9.8 9.4L12 3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'
  ];
  return icons[index % icons.length];
}

const state = {
  rubroId: DEFAULT_RUBRO_ID,
  estimator: { g1: '', g2: '', rangeVal: 0, addon1: false, addon2: false },
  wizardStep: 1,
  booking: { type: '', modality: '', dateKey: '', dateLabel: '', slot: '' },
  bookings: [],
  lastReceipt: null
};

let displayedMin = 0;
let displayedMax = 0;
let upcomingDaysCache = [];

function getActiveProfile() {
  return RUBRO_PROFILES[state.rubroId] || RUBRO_PROFILES[DEFAULT_RUBRO_ID];
}

function notify(message) {
  showToast(document.getElementById('demo-toast'), message, 2600);
}

/**
 * Genera los próximos días hábiles (lunes a viernes) a partir de mañana.
 *
 * Precondiciones:
 * - `count` es un entero positivo.
 *
 * Postcondiciones:
 * - Devuelve un arreglo de días `{ key, weekday, dayNum, monthShort, fullLabel }`.
 */
function generateUpcomingBusinessDays(count = 5) {
  const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const days = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  while (days.length < count) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow === 0 || dow === 6) continue;
    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    days.push({
      key: `${yyyy}-${mm}-${dd}`,
      weekday: weekdays[dow],
      dayNum: dd,
      monthShort: months[cursor.getMonth()],
      fullLabel: `${weekdays[dow]} ${dd} ${months[cursor.getMonth()]}`
    });
  }

  return days;
}

function loadRubroBookings(rubroId) {
  const saved = loadDemoState(STORAGE_PREFIX + rubroId, () => ({ bookings: [] }));
  state.bookings = Array.isArray(saved.bookings) ? saved.bookings : [];
}

function persistRubroBookings() {
  saveDemoState(STORAGE_PREFIX + state.rubroId, { bookings: state.bookings });
}

/**
 * Actualiza identidad visual, cabecera del rubro, fotografía y barra de credenciales.
 *
 * Precondiciones:
 * - `state.rubroId` apunta a una entrada válida de `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Refleja `data-theme`, textos, foto real del rubro y credenciales en el DOM.
 */
function renderIdentity() {
  const profile = getActiveProfile();
  const stage = document.getElementById('site-stage');
  if (stage) stage.setAttribute('data-theme', profile.theme);

  document.title = `${profile.brandName} — ${profile.rubroLabel} | Demo Web TALVEN`;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('inst-brand-mark', profile.brandMark);
  setText('inst-brand-name', profile.brandName);
  setText('inst-brand-sub', profile.brandSub);
  setText('nav-estimator-link', profile.navEstimatorLabel);
  setText('nav-booking-link', profile.navBookingLabel);

  setText('hero-kicker', profile.heroKicker);
  setText('hero-title', profile.heroTitle);
  setText('hero-lead', profile.heroLead);
  setText('hero-cta-primary', profile.heroCtaPrimary);
  setText('hero-cta-secondary', profile.heroCtaSecondary);
  setText('inst-hero-caption', profile.heroCaption);

  setText('services-kicker', profile.servicesKicker);
  setText('services-title', profile.servicesTitle);
  setText('services-lead', profile.servicesLead);

  setText('estimator-kicker', profile.estimator.kicker);
  setText('estimator-title', profile.estimator.title);
  setText('estimator-lead', profile.estimator.lead);
  setText('est-output-kicker', profile.estimator.outputKicker);

  setText('booking-kicker', profile.booking.kicker);
  setText('booking-title', profile.booking.title);
  setText('booking-lead', profile.booking.lead);
  setText('client-extra-label', profile.booking.extraLabel);

  const extraInput = document.getElementById('client-extra');
  if (extraInput) extraInput.placeholder = profile.booking.extraPlaceholder;

  const heroPhoto = document.getElementById('inst-hero-photo');
  if (heroPhoto) {
    heroPhoto.src = profile.heroImage;
    heroPhoto.alt = profile.heroImageAlt;
  }

  const trustStrip = document.getElementById('hero-trust-strip');
  if (trustStrip) {
    trustStrip.innerHTML = profile.credentials
      .map(
        (cred) => `
        <div class="trust-strip__item">
          <div class="trust-strip__k">${escapeHtml(cred.k)}</div>
          <div class="trust-strip__v">${escapeHtml(cred.v)}</div>
        </div>
      `
      )
      .join('');
  }

  const footerBrand = document.getElementById('inst-footer-brand');
  if (footerBrand) {
    footerBrand.innerHTML = `<strong>${escapeHtml(
      profile.brandName
    )}</strong> — Firma profesional ficticia (${escapeHtml(
      profile.rubroLabel
    )}). Cambiá el rubro desde la barra superior para ver otra arquitectura y formato visual.`;
  }

  const topbarCta = document.getElementById('topbar-talven-cta');
  if (topbarCta) {
    topbarCta.setAttribute(
      'href',
      buildWhatsAppUrl(
        `Hola equipo de TALVEN, probé la demo institucional con "${profile.brandName}" (${profile.rubroLabel}) y quiero una web así para mi estudio o consultorio.`
      )
    );
  }
}

/**
 * Renderiza los servicios utilizando una estructura visual diferente para cada rubro.
 *
 * Precondiciones:
 * - Existe `#services-showcase` en el DOM y `profile.layout` es `'swiss' | 'clinic' | 'arch' | 'editorial'`.
 *
 * Postcondiciones:
 * - Inserta las áreas de práctica con acciones que precargan el estimador o la reserva.
 */
function renderServicesShowcase() {
  const container = document.getElementById('services-showcase');
  if (!container) return;

  const profile = getActiveProfile();

  if (profile.layout === 'clinic') {
    container.innerHTML = `
      <div class="services-clinic">
        ${profile.services
          .map(
            (svc, idx) => `
            <article class="clinic-svc-card">
              <div class="clinic-svc-card__top">
                <span class="clinic-svc-card__icon">${getClinicIconSvg(idx)}</span>
                <span class="clinic-svc-card__code">${escapeHtml(svc.code)}</span>
              </div>
              <h3 class="clinic-svc-card__title">${escapeHtml(svc.title)}</h3>
              <p class="clinic-svc-card__desc">${escapeHtml(svc.desc)}</p>
              <div class="clinic-chips">
                ${svc.deliverables.map((d) => `<span class="clinic-chip">${escapeHtml(d)}</span>`).join('')}
              </div>
              <div class="svc-card-actions">
                <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                  Estimar valor
                </button>
                <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                  Pedir turno
                </button>
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (profile.layout === 'arch') {
    container.innerHTML = `
      <div class="services-arch">
        ${profile.services
          .map(
            (svc, idx) => `
            <article class="arch-svc-row ${idx % 2 === 1 ? 'arch-svc-row--dark' : ''}">
              <div>
                <div class="arch-svc-row__num">${escapeHtml(svc.code)}</div>
                <h3 class="arch-svc-row__title">${escapeHtml(svc.title)}</h3>
                <p class="arch-svc-row__desc">${escapeHtml(svc.desc)}</p>
                <div class="svc-card-actions arch-svc-row__actions">
                  <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                    Calcular por m2
                  </button>
                  <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                    Agendar entrevista
                  </button>
                </div>
              </div>
              <ul class="svc-list-bullets">
                ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
              </ul>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  if (profile.layout === 'editorial') {
    container.innerHTML = `
      <div class="services-editorial">
        ${profile.services
          .map(
            (svc) => `
            <article class="editorial-svc-row">
              <div class="editorial-svc-row__roman">${escapeHtml(svc.roman)}</div>
              <div class="editorial-svc-row__body">
                <span class="editorial-svc-row__code">${escapeHtml(svc.code)}</span>
                <h3 class="editorial-svc-row__title">${escapeHtml(svc.title)}</h3>
                <p class="editorial-svc-row__desc">${escapeHtml(svc.desc)}</p>
                <ul class="svc-list-bullets">
                  ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
                </ul>
                <div class="svc-card-actions">
                  <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                    Estimar honorarios
                  </button>
                  <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                    Solicitar entrevista
                  </button>
                </div>
              </div>
            </article>
          `
          )
          .join('')}
      </div>
    `;
    return;
  }

  // Formato Swiss corporate (Estudio Contable)
  container.innerHTML = `
    <div class="services-swiss">
      ${profile.services
        .map(
          (svc) => `
          <article class="swiss-svc-row">
            <div>
              <div class="swiss-svc-row__meta">
                <span class="swiss-svc-row__code">${escapeHtml(svc.code)}</span>
                <span class="swiss-svc-row__badge">${escapeHtml(svc.badge || 'Plan activo')}</span>
              </div>
              <h3 class="swiss-svc-row__title">${escapeHtml(svc.title)}</h3>
            </div>
            <div>
              <p class="swiss-svc-row__desc">${escapeHtml(svc.desc)}</p>
              <ul class="svc-list-bullets">
                ${svc.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join('')}
              </ul>
            </div>
            <div class="swiss-svc-row__actions">
              <button class="inst-btn inst-btn--brand inst-btn--sm" type="button" data-svc-estimate="${escapeHtml(svc.id)}">
                Simular en estimador
              </button>
              <button class="inst-btn inst-btn--outline inst-btn--sm" type="button" data-svc-book="${escapeHtml(svc.bookingType)}">
                Consultar área
              </button>
            </div>
          </article>
        `
        )
        .join('')}
    </div>
  `;
}

/**
 * Actualiza controles del estimador y anima suavemente el rango con `animateNumber`.
 *
 * Precondiciones:
 * - `state.estimator` contiene valores válidos para el rubro activo.
 *
 * Postcondiciones:
 * - Sincroniza botones, slider, desglose, entregables y cifras rodantes del rango.
 */
function renderEstimator(immediatePrice = false) {
  const profile = getActiveProfile();
  const cfg = profile.estimator;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('est-g1-label', cfg.g1Label);
  setText('est-g2-label', cfg.g2Label);
  setText('est-range-label', cfg.rangeLabel);
  setText('est-addon-1-text', cfg.addon1Label);
  setText('est-addon-2-text', cfg.addon2Label);

  const g1Wrap = document.getElementById('est-g1-buttons');
  if (g1Wrap) {
    g1Wrap.innerHTML = cfg.g1Options
      .map(
        (opt) => `
        <button type="button" class="seg-btn ${state.estimator.g1 === opt.id ? 'is-active' : ''}" data-est-g1="${escapeHtml(opt.id)}">
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');
  }

  const g2Wrap = document.getElementById('est-g2-buttons');
  if (g2Wrap) {
    g2Wrap.classList.toggle('segmented-group--four', Boolean(cfg.g2FourCols));
    g2Wrap.innerHTML = cfg.g2Options
      .map(
        (opt) => `
        <button type="button" class="seg-btn ${state.estimator.g2 === opt.id ? 'is-active' : ''}" data-est-g2="${escapeHtml(opt.id)}">
          ${escapeHtml(opt.label)}
        </button>
      `
      )
      .join('');
  }

  const rangeInput = document.getElementById('est-range-input');
  const rangeBadge = document.getElementById('est-range-badge');
  if (rangeInput) {
    rangeInput.min = String(cfg.rangeMin);
    rangeInput.max = String(cfg.rangeMax);
    rangeInput.step = String(cfg.rangeStep);
    rangeInput.value = String(state.estimator.rangeVal);
  }
  if (rangeBadge) rangeBadge.textContent = cfg.formatRange(state.estimator.rangeVal);

  const addon1 = document.getElementById('est-addon-1');
  const addon2 = document.getElementById('est-addon-2');
  if (addon1) addon1.checked = Boolean(state.estimator.addon1);
  if (addon2) addon2.checked = Boolean(state.estimator.addon2);

  const result = cfg.calculate(state.estimator);
  const minEl = document.getElementById('est-price-min');
  const maxEl = document.getElementById('est-price-max');
  const roundStep = (val) => formatARS(Math.round(val / 500) * 500);
  const duration = immediatePrice || (displayedMin === 0 && displayedMax === 0) ? 0 : 360;

  animateNumber(minEl, displayedMin, result.min, (v) => (v === result.min ? formatARS(result.min) : roundStep(v)), duration);
  animateNumber(maxEl, displayedMax, result.max, (v) => (v === result.max ? formatARS(result.max) : roundStep(v)), duration);
  displayedMin = result.min;
  displayedMax = result.max;

  setText('est-price-note', result.unitNote);

  const breakdownEl = document.getElementById('est-breakdown');
  if (breakdownEl) {
    breakdownEl.innerHTML = result.breakdown
      .map(
        (row) => `
        <div class="estimator-breakdown__row">
          <span>${escapeHtml(row.k)}</span>
          <strong>${escapeHtml(row.v)}</strong>
        </div>
      `
      )
      .join('');
  }

  const deliverablesEl = document.getElementById('est-deliverables');
  if (deliverablesEl) {
    deliverablesEl.innerHTML = result.deliverables.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
  }
}

/**
 * Cambia el paso activo del asistente de reserva con transición direccional.
 *
 * Precondiciones:
 * - `targetStep` es `1`, `2`, `3` o `'done'`.
 *
 * Postcondiciones:
 * - Muestra solo el panel objetivo y actualiza la barra de progreso superior.
 */
function setWizardStep(targetStep, direction = 'next') {
  state.wizardStep = targetStep;

  const panels = {
    1: document.getElementById('wizard-panel-1'),
    2: document.getElementById('wizard-panel-2'),
    3: document.getElementById('wizard-panel-3'),
    done: document.getElementById('wizard-panel-done')
  };

  Object.entries(panels).forEach(([key, panel]) => {
    if (!panel) return;
    const isTarget = String(targetStep) === key;
    panel.hidden = !isTarget;
    panel.classList.remove('is-slide-next', 'is-slide-prev');
    if (isTarget) {
      void panel.offsetWidth;
      panel.classList.add(direction === 'prev' ? 'is-slide-prev' : 'is-slide-next');
    }
  });

  const fill = document.getElementById('wizard-progress-fill');
  if (fill) {
    const pct = targetStep === 1 ? 33.33 : targetStep === 2 ? 66.66 : 100;
    fill.style.width = `${pct}%`;
  }

  const numericStep = targetStep === 'done' ? 4 : Number(targetStep);
  [1, 2, 3].forEach((stepNum) => {
    const dot = document.getElementById(`wizard-step-dot-${stepNum}`);
    if (!dot) return;
    dot.classList.toggle('is-active', numericStep === stepNum);
    dot.classList.toggle('is-completed', numericStep > stepNum);
    dot.disabled = targetStep === 'done' || stepNum > numericStep;
  });

  if (targetStep === 3) {
    const bar = document.getElementById('wizard-summary-bar');
    if (bar) {
      bar.innerHTML = `
        <strong>${escapeHtml(state.booking.type)}</strong>
        <span>·</span>
        <span>${escapeHtml(state.booking.modality)}</span>
        <span>·</span>
        <strong>${escapeHtml(state.booking.dateLabel)} a las ${escapeHtml(state.booking.slot)} h</strong>
      `;
    }
  }
}

function renderWizardOptions() {
  const profile = getActiveProfile();

  const typesGrid = document.getElementById('wizard-types-grid');
  if (typesGrid) {
    typesGrid.innerHTML = profile.booking.types
      .map(
        (item) => `
        <button type="button" class="wizard-choice-card ${state.booking.type === item.label ? 'is-selected' : ''}" data-booking-type="${escapeHtml(item.label)}">
          <span class="wizard-choice-card__title">${escapeHtml(item.label)}</span>
          <span class="wizard-choice-card__meta">${escapeHtml(item.meta)}</span>
        </button>
      `
      )
      .join('');
  }

  const modGrid = document.getElementById('wizard-modalities-grid');
  if (modGrid) {
    modGrid.innerHTML = profile.booking.modalities
      .map(
        (item) => `
        <button type="button" class="wizard-choice-card ${state.booking.modality === item.label ? 'is-selected' : ''}" data-booking-modality="${escapeHtml(item.label)}">
          <span class="wizard-choice-card__title">${escapeHtml(item.label)}</span>
          <span class="wizard-choice-card__meta">${escapeHtml(item.meta)}</span>
        </button>
      `
      )
      .join('');
  }

  const datesWrap = document.getElementById('booking-dates');
  if (datesWrap) {
    datesWrap.innerHTML = upcomingDaysCache
      .map(
        (day) => `
        <button type="button" class="date-pill ${state.booking.dateKey === day.key ? 'is-selected' : ''}" data-booking-date="${escapeHtml(day.key)}">
          <span class="date-pill__day">${escapeHtml(day.weekday)}</span>
          <span class="date-pill__num">${escapeHtml(day.dayNum)}</span>
          <span class="date-pill__month">${escapeHtml(day.monthShort)}</span>
        </button>
      `
      )
      .join('');
  }

  const occupiedSlots = new Set(
    state.bookings.filter((b) => b.dateKey === state.booking.dateKey).map((b) => b.slot)
  );

  if (occupiedSlots.has(state.booking.slot) || !state.booking.slot) {
    state.booking.slot = profile.booking.slots.find((s) => !occupiedSlots.has(s)) || '';
  }

  const slotsWrap = document.getElementById('booking-slots');
  if (slotsWrap) {
    slotsWrap.innerHTML = profile.booking.slots
      .map((slot) => {
        const isTaken = occupiedSlots.has(slot);
        const isSelected = !isTaken && state.booking.slot === slot;
        return `
          <button
            type="button"
            class="slot-pill ${isSelected ? 'is-selected' : ''}"
            data-booking-slot="${escapeHtml(slot)}"
            ${isTaken ? 'disabled title="Horario reservado en agenda de prueba"' : ''}
          >
            ${escapeHtml(slot)}
          </button>
        `;
      })
      .join('');
  }

  const nextStep2Btn = document.getElementById('wizard-next-2');
  if (nextStep2Btn) nextStep2Btn.disabled = !state.booking.slot;
}

function renderRecentBookings() {
  const list = document.getElementById('recent-bookings');
  const resetBtn = document.getElementById('btn-reset-bookings');
  const profile = getActiveProfile();
  if (!list) return;

  if (resetBtn) resetBtn.hidden = state.bookings.length === 0;

  if (state.bookings.length === 0) {
    list.innerHTML = `
      <p class="recent-empty">
        Todavía no registraste turnos de prueba en <strong>${escapeHtml(
          profile.brandName
        )}</strong>. Completá los 3 pasos para probar la reserva instantánea y el bloqueo automático de horarios.
      </p>
    `;
    return;
  }

  list.innerHTML = state.bookings
    .map(
      (item) => `
      <article class="recent-item">
        <div class="recent-item__top">
          <span>${escapeHtml(item.code)}</span>
          <span>${escapeHtml(item.dateLabel)} · ${escapeHtml(item.slot)} h</span>
        </div>
        <div class="recent-item__title">${escapeHtml(item.type)}</div>
        <div class="recent-item__meta">${escapeHtml(item.clientName)} · ${escapeHtml(item.modality)}</div>
      </article>
    `
    )
    .join('');
}

function buildBookingWhatsAppMessage(record) {
  const profile = getActiveProfile();
  const lines = [
    `Hola ${profile.brandName}, acabo de reservar un turno online:`,
    `Código: ${record.code}`,
    `Motivo: ${record.type}`,
    `Modalidad: ${record.modality}`,
    `Fecha y horario: ${record.dateLabel} a las ${record.slot} h`,
    `Nombre: ${record.clientName}`,
    `Teléfono: ${record.clientPhone}`
  ];

  if (record.clientExtra) lines.push(`${profile.booking.extraLabel}: ${record.clientExtra}`);
  if (record.clientNotes) lines.push(`Comentarios: ${record.clientNotes}`);
  lines.push('');
  lines.push('(Reserva generada desde la demo institucional interactiva de TALVEN)');
  return lines.join('\n');
}

function showConfirmedReceipt(record) {
  const profile = getActiveProfile();
  const codeEl = document.getElementById('receipt-code');
  const titleEl = document.getElementById('receipt-title');
  const rowsEl = document.getElementById('receipt-rows');
  const waLink = document.getElementById('receipt-wa-link');

  if (codeEl) codeEl.textContent = `Código de reserva: ${record.code}`;
  if (titleEl) titleEl.textContent = `Turno confirmado en ${profile.brandName}`;

  if (rowsEl) {
    const rows = [
      { k: 'Motivo', v: record.type },
      { k: 'Modalidad', v: record.modality },
      { k: 'Fecha y horario', v: `${record.dateLabel} · ${record.slot} h` },
      { k: 'Solicitante', v: record.clientName },
      { k: 'Contacto', v: `${record.clientPhone} · ${record.clientEmail}` }
    ];
    if (record.clientExtra) rows.push({ k: profile.booking.extraLabel, v: record.clientExtra });
    if (record.clientNotes) rows.push({ k: 'Notas', v: record.clientNotes });

    rowsEl.innerHTML = rows
      .map(
        (r) => `
        <div class="receipt-row">
          <span>${escapeHtml(r.k)}</span>
          <strong>${escapeHtml(r.v)}</strong>
        </div>
      `
      )
      .join('');
  }

  if (waLink) waLink.href = buildWhatsAppUrl(buildBookingWhatsAppMessage(record));
  setWizardStep('done', 'next');
}

/**
 * Valida y registra la reserva de prueba desde el paso 3 del asistente.
 *
 * Precondiciones:
 * - El usuario envió `#booking-form` con fecha y horario elegidos.
 *
 * Postcondiciones:
 * - Si los datos son válidos, persiste el turno en localStorage y muestra la confirmación.
 */
function handleBookingSubmit(event) {
  event.preventDefault();

  const profile = getActiveProfile();
  const nameInput = document.getElementById('client-name');
  const phoneInput = document.getElementById('client-phone');
  const emailInput = document.getElementById('client-email');
  const extraInput = document.getElementById('client-extra');
  const notesInput = document.getElementById('client-notes');
  const feedback = document.getElementById('booking-feedback');

  const clientName = nameInput ? nameInput.value.trim() : '';
  const clientPhone = phoneInput ? phoneInput.value.trim() : '';
  const clientEmail = emailInput ? emailInput.value.trim() : '';
  const clientExtra = extraInput ? extraInput.value.trim() : '';
  const clientNotes = notesInput ? notesInput.value.trim() : '';

  const showError = (msg) => {
    if (!feedback) return;
    feedback.textContent = msg;
    feedback.hidden = false;
  };

  if (clientName.length < 3) {
    showError('Ingresá tu nombre y apellido para registrar la reserva.');
    if (nameInput) nameInput.focus();
    return;
  }
  if (clientPhone.replace(/\D/g, '').length < 7) {
    showError('Ingresá un teléfono o WhatsApp válido.');
    if (phoneInput) phoneInput.focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    showError('Ingresá un correo electrónico válido.');
    if (emailInput) emailInput.focus();
    return;
  }
  if (!state.booking.slot) {
    showError('Elegí un horario disponible en el paso anterior.');
    setWizardStep(2, 'prev');
    return;
  }

  if (feedback) feedback.hidden = true;

  const code = `${profile.codePrefix}-${1000 + Math.floor(Math.random() * 8999)}`;
  const record = {
    code,
    type: state.booking.type,
    modality: state.booking.modality,
    dateKey: state.booking.dateKey,
    dateLabel: state.booking.dateLabel,
    slot: state.booking.slot,
    clientName,
    clientPhone,
    clientEmail,
    clientExtra,
    clientNotes
  };

  state.bookings.unshift(record);
  state.lastReceipt = record;
  persistRubroBookings();
  renderWizardOptions();
  renderRecentBookings();
  showConfirmedReceipt(record);
  notify(`Turno ${code} confirmado en agenda de prueba`);
}

/**
 * Cambia el rubro profesional transformando formato, servicios, estimador y agenda.
 *
 * Precondiciones:
 * - `nextRubroId` existe en `RUBRO_PROFILES`.
 *
 * Postcondiciones:
 * - Persiste la preferencia, reinicia el asistente al paso 1 y actualiza toda la página.
 */
function switchRubro(nextRubroId, announce = true) {
  if (!RUBRO_PROFILES[nextRubroId]) return;

  state.rubroId = nextRubroId;
  saveDemoState(ACTIVE_RUBRO_KEY, { rubroId: nextRubroId });

  const profile = getActiveProfile();
  state.estimator = { ...profile.estimator.defaultState };
  displayedMin = 0;
  displayedMax = 0;

  loadRubroBookings(nextRubroId);
  upcomingDaysCache = generateUpcomingBusinessDays(5);

  state.booking = {
    type: profile.booking.types[0].label,
    modality: profile.booking.modalities[0].label,
    dateKey: upcomingDaysCache[0].key,
    dateLabel: upcomingDaysCache[0].fullLabel,
    slot: profile.booking.slots[0]
  };

  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) rubroSelect.value = nextRubroId;

  const feedback = document.getElementById('booking-feedback');
  if (feedback) feedback.hidden = true;

  renderIdentity();
  renderServicesShowcase();
  renderEstimator(true);
  renderWizardOptions();
  renderRecentBookings();
  setWizardStep(1, 'next');

  if (announce) {
    notify(`Cambiaste el formato a ${profile.brandName} (${profile.rubroLabel})`);
  }
}

function bindEvents() {
  const rubroSelect = document.getElementById('rubro-select');
  if (rubroSelect) {
    rubroSelect.addEventListener('change', (e) => switchRubro(e.target.value, true));
  }

  const showcase = document.getElementById('services-showcase');
  if (showcase) {
    showcase.addEventListener('click', (e) => {
      const estBtn = e.target.closest('[data-svc-estimate]');
      if (estBtn) {
        const svc = getActiveProfile().services.find((s) => s.id === estBtn.getAttribute('data-svc-estimate'));
        if (svc && svc.preset) {
          state.estimator = { ...svc.preset };
          renderEstimator(false);
          const estSec = document.getElementById('estimador');
          if (estSec) estSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          notify(`Cargamos el escenario "${svc.title}" en el estimador`);
        }
        return;
      }

      const bookBtn = e.target.closest('[data-svc-book]');
      if (bookBtn) {
        const bookingType = bookBtn.getAttribute('data-svc-book');
        if (bookingType) {
          state.booking.type = bookingType;
          renderWizardOptions();
          setWizardStep(1, 'next');
          const turnSec = document.getElementById('turnos');
          if (turnSec) turnSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          notify(`Seleccionamos "${bookingType}" en el asistente`);
        }
      }
    });
  }

  const g1Wrap = document.getElementById('est-g1-buttons');
  if (g1Wrap) {
    g1Wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-g1]');
      if (!btn) return;
      state.estimator.g1 = btn.getAttribute('data-est-g1');
      renderEstimator(false);
    });
  }

  const g2Wrap = document.getElementById('est-g2-buttons');
  if (g2Wrap) {
    g2Wrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-est-g2]');
      if (!btn) return;
      state.estimator.g2 = btn.getAttribute('data-est-g2');
      renderEstimator(false);
    });
  }

  const rangeInput = document.getElementById('est-range-input');
  if (rangeInput) {
    rangeInput.addEventListener('input', (e) => {
      state.estimator.rangeVal = Number(e.target.value);
      renderEstimator(false);
    });
  }

  const addon1 = document.getElementById('est-addon-1');
  if (addon1) {
    addon1.addEventListener('change', (e) => {
      state.estimator.addon1 = e.target.checked;
      renderEstimator(false);
    });
  }

  const addon2 = document.getElementById('est-addon-2');
  if (addon2) {
    addon2.addEventListener('change', (e) => {
      state.estimator.addon2 = e.target.checked;
      renderEstimator(false);
    });
  }

  const copyEstBtn = document.getElementById('btn-copy-estimate');
  if (copyEstBtn) {
    copyEstBtn.addEventListener('click', () => {
      const result = getActiveProfile().estimator.calculate(state.estimator);
      const notesInput = document.getElementById('client-notes');
      if (notesInput) notesInput.value = result.summaryText;
      setWizardStep(1, 'next');
      const turnSec = document.getElementById('turnos');
      if (turnSec) turnSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      notify('Sumamos tu estimación a las notas de la reserva');
    });
  }

  document.querySelectorAll('[data-go-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number(btn.getAttribute('data-go-step'));
      const current = Number(state.wizardStep);
      if (target < current) setWizardStep(target, 'prev');
    });
  });

  const typesGrid = document.getElementById('wizard-types-grid');
  if (typesGrid) {
    typesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-booking-type]');
      if (!card) return;
      state.booking.type = card.getAttribute('data-booking-type');
      renderWizardOptions();
    });
  }

  const modGrid = document.getElementById('wizard-modalities-grid');
  if (modGrid) {
    modGrid.addEventListener('click', (e) => {
      const card = e.target.closest('[data-booking-modality]');
      if (!card) return;
      state.booking.modality = card.getAttribute('data-booking-modality');
      renderWizardOptions();
    });
  }

  const datesWrap = document.getElementById('booking-dates');
  if (datesWrap) {
    datesWrap.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-booking-date]');
      if (!pill) return;
      const found = upcomingDaysCache.find((d) => d.key === pill.getAttribute('data-booking-date'));
      if (!found) return;
      state.booking.dateKey = found.key;
      state.booking.dateLabel = found.fullLabel;
      renderWizardOptions();
    });
  }

  const slotsWrap = document.getElementById('booking-slots');
  if (slotsWrap) {
    slotsWrap.addEventListener('click', (e) => {
      const pill = e.target.closest('[data-booking-slot]');
      if (!pill || pill.disabled) return;
      state.booking.slot = pill.getAttribute('data-booking-slot');
      renderWizardOptions();
    });
  }

  const next1 = document.getElementById('wizard-next-1');
  const back2 = document.getElementById('wizard-back-2');
  const next2 = document.getElementById('wizard-next-2');
  const back3 = document.getElementById('wizard-back-3');
  const newBookingBtn = document.getElementById('wizard-new-booking');

  if (next1) next1.addEventListener('click', () => setWizardStep(2, 'next'));
  if (back2) back2.addEventListener('click', () => setWizardStep(1, 'prev'));
  if (next2) next2.addEventListener('click', () => setWizardStep(3, 'next'));
  if (back3) back3.addEventListener('click', () => setWizardStep(2, 'prev'));
  if (newBookingBtn) {
    newBookingBtn.addEventListener('click', () => {
      const form = document.getElementById('booking-form');
      if (form) form.reset();
      renderWizardOptions();
      setWizardStep(1, 'prev');
    });
  }

  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) bookingForm.addEventListener('submit', handleBookingSubmit);

  const resetBtn = document.getElementById('btn-reset-bookings');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetDemoState(STORAGE_PREFIX + state.rubroId, () => ({ bookings: [] }));
      state.bookings = [];
      renderWizardOptions();
      renderRecentBookings();
      notify('Agenda de prueba limpiada');
    });
  }

}

function init() {
  hydrateStaticWhatsAppLinks();
  bindEvents();

  const urlRubro = new URLSearchParams(window.location.search).get('rubro');
  const savedPref = loadDemoState(ACTIVE_RUBRO_KEY, () => ({ rubroId: DEFAULT_RUBRO_ID }));
  const initialRubro =
    (urlRubro && RUBRO_PROFILES[urlRubro] && urlRubro) ||
    (savedPref.rubroId && RUBRO_PROFILES[savedPref.rubroId] && savedPref.rubroId) ||
    DEFAULT_RUBRO_ID;

  switchRubro(initialRubro, false);
  initScrollChrome();
}

init();
