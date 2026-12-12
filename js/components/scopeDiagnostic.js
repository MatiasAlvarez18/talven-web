import { DIAGNOSTIC_SCENARIOS, SCOPE_MATRIX } from '../data/scope.js';
import { SERVICE_PILLARS } from '../data/services.js';
import { buildWhatsAppUrl } from '../utils/whatsapp.js';

/**
 * Evalúa un conjunto de escenarios seleccionados por el cliente y clasifica el grado de ajuste
 * respecto del alcance real de TALVEN.
 *
 * Precondiciones:
 * - `selectedIds` es un Set o colección iterable de identificadores pertenecientes a `DIAGNOSTIC_SCENARIOS`.
 *
 * Postcondiciones:
 * - Devuelve un objeto inmutable con `status` (`'idle' | 'fit' | 'partial' | 'out'`),
 *   `matchedPillars` (pilares únicos recomendados), `inScopeItems`, `outOfScopeItems` y `whatsappMessage`.
 */
export function evaluateScopeSelection(selectedIds) {
  const chosen = DIAGNOSTIC_SCENARIOS.filter((item) => selectedIds.has(item.id));

  if (chosen.length === 0) {
    return {
      status: 'idle',
      badge: 'Esperando selección',
      title: 'Marcá una o más situaciones de tu negocio.',
      summary:
        'Elegí las afirmaciones que describen lo que hoy necesitás resolver. Te mostramos de inmediato si entra dentro de nuestro alcance y qué área corresponde.',
      matchedPillars: [],
      inScopeItems: [],
      outOfScopeItems: [],
      whatsappMessage:
        'Hola TALVEN, quiero consultar si la necesidad actual de mi negocio está dentro de su alcance.'
    };
  }

  const inScopeItems = chosen.filter((item) => item.inScope);
  const outOfScopeItems = chosen.filter((item) => !item.inScope);
  const pillarIds = [...new Set(inScopeItems.map((item) => item.pillarId).filter(Boolean))];
  const matchedPillars = SERVICE_PILLARS.filter((pillar) => pillarIds.includes(pillar.id));

  if (inScopeItems.length > 0 && outOfScopeItems.length === 0) {
    const areasText = matchedPillars.map((p) => p.navLabel).join(', ');
    const summaryLines = inScopeItems.map((item) => `- ${item.label}`).join('\n');

    return {
      status: 'fit',
      badge: 'Dentro de nuestro alcance',
      title: 'Podemos ayudarte de forma directa.',
      summary:
        'Lo que seleccionaste encaja con nuestra especialidad. Podemos evaluar tu operación actual y proponerte una solución escalable sin pasos innecesarios.',
      matchedPillars,
      inScopeItems,
      outOfScopeItems,
      whatsappMessage: `Hola TALVEN, completé el diagnóstico de alcance en la web (${areasText}). Mi situación actual:\n${summaryLines}\n\nQuisiera evaluar una solución.`
    };
  }

  if (inScopeItems.length > 0 && outOfScopeItems.length > 0) {
    const areasText = matchedPillars.map((p) => p.navLabel).join(', ');
    const summaryLines = inScopeItems.map((item) => `- ${item.label}`).join('\n');

    return {
      status: 'partial',
      badge: 'Alcance parcial',
      title: 'Cubrimos el núcleo digital, pero hay puntos fuera de foco.',
      summary:
        'Podemos resolver los puntos de gestión, web o automatización que marcaste. Los requerimientos de soporte técnico físico o gestión de redes sociales quedan fuera de nuestro servicio, y te lo aclaramos desde el primer día.',
      matchedPillars,
      inScopeItems,
      outOfScopeItems,
      whatsappMessage: `Hola TALVEN, hice el diagnóstico en la web. Me interesa avanzar sobre los puntos dentro de su alcance (${areasText}):\n${summaryLines}`
    };
  }

  return {
    status: 'out',
    badge: 'Fuera de nuestro alcance',
    title: 'No es el tipo de servicio que prestamos.',
    summary:
      'Preferimos ser directos para ahorrarte tiempo: no hacemos soporte técnico de equipos físicos ni gestión mensual de redes o pauta. Si más adelante necesitás un sistema de gestión, sitio web o automatización de procesos, estamos a disposición.',
    matchedPillars: [],
    inScopeItems,
    outOfScopeItems,
    whatsappMessage:
      'Hola TALVEN, tengo una consulta particular y quiero confirmar si podría encajar con algún servicio de arquitectura o desarrollo.'
  };
}

/**
 * Monta el evaluador interactivo de alcance y la matriz comparativa "Qué hacemos / Qué no hacemos".
 *
 * Precondiciones:
 * - Existen `[data-diagnostic-options]` y `[data-diagnostic-result]` para el evaluador.
 * - Opcionalmente existen `[data-scope-in]` y `[data-scope-out]` para la matriz de alcance.
 *
 * Postcondiciones:
 * - Cada opción del evaluador actualiza el estado seleccionado y recalcula en vivo el panel de resultado
 *   junto con el enlace precargado de WhatsApp.
 */
export function initScopeDiagnostic() {
  renderScopeMatrix();

  const optionsRoot = document.querySelector('[data-diagnostic-options]');
  const resultRoot = document.querySelector('[data-diagnostic-result]');

  if (!optionsRoot || !resultRoot) return;

  const selectedIds = new Set();

  const renderOptions = () => {
    optionsRoot.innerHTML = DIAGNOSTIC_SCENARIOS.map((item) => {
      const isSelected = selectedIds.has(item.id);
      return `
        <button
          type="button"
          class="diagnostic-option"
          data-scenario-id="${item.id}"
          aria-pressed="${String(isSelected)}"
        >
          <span class="diagnostic-option__head">
            <span class="diagnostic-option__tag">${item.tag}</span>
            <span class="diagnostic-option__box" aria-hidden="true">
              ${
                isSelected
                  ? '<svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.2 6.2L4.8 8.8L9.8 3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"/></svg>'
                  : ''
              }
            </span>
          </span>
          <span class="diagnostic-option__label">${item.label}</span>
        </button>
      `;
    }).join('');
  };

  const renderResult = () => {
    const assessment = evaluateScopeSelection(selectedIds);
    const whatsappHref = buildWhatsAppUrl(assessment.whatsappMessage);

    const pillarsMarkup =
      assessment.matchedPillars.length > 0
        ? `
          <div class="diagnostic-result__pillars">
            ${assessment.matchedPillars
              .map(
                (pillar) => `
                  <div class="diagnostic-result__pillar-row">
                    <span>${pillar.navLabel}</span>
                    <span class="diagnostic-result__pillar-code">${pillar.shortCode}</span>
                  </div>
                `
              )
              .join('')}
          </div>
        `
        : '';

    const ctaLabel =
      assessment.status === 'out'
        ? 'Consultar otro tipo de necesidad'
        : assessment.status === 'idle'
          ? 'Consultar directo por WhatsApp'
          : 'Enviar este diagnóstico por WhatsApp';

    resultRoot.innerHTML = `
      <span class="diagnostic-result__badge" data-status="${assessment.status}">${assessment.badge}</span>
      <h3 class="diagnostic-result__title">${assessment.title}</h3>
      <p class="diagnostic-result__summary">${assessment.summary}</p>
      ${pillarsMarkup}
      <div class="diagnostic-result__actions">
        <a
          class="btn btn--primary"
          href="${whatsappHref}"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z"/>
            <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.6.3-1.4.4-2.4.1-1.9-.6-3.9-2.6-4.5-4.5-.3-1-.2-1.8.1-2.4Z"/>
          </svg>
          <span>${ctaLabel}</span>
        </a>
        ${
          selectedIds.size > 0
            ? '<button type="button" class="diagnostic-reset" data-diagnostic-reset>Limpiar selección</button>'
            : ''
        }
      </div>
    `;
  };

  optionsRoot.addEventListener('click', (event) => {
    const option = event.target.closest('[data-scenario-id]');
    if (!option) return;

    const id = option.getAttribute('data-scenario-id');
    if (selectedIds.has(id)) {
      selectedIds.delete(id);
    } else {
      selectedIds.add(id);
    }

    renderOptions();
    renderResult();
  });

  resultRoot.addEventListener('click', (event) => {
    if (!event.target.closest('[data-diagnostic-reset]')) return;
    selectedIds.clear();
    renderOptions();
    renderResult();
  });

  renderOptions();
  renderResult();
}

function renderScopeMatrix() {
  const inRoot = document.querySelector('[data-scope-in]');
  const outRoot = document.querySelector('[data-scope-out]');

  if (inRoot) {
    inRoot.innerHTML = SCOPE_MATRIX.inScope
      .map(
        (item) => `
          <li class="scope-list__item">
            <svg class="scope-list__marker" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2.5 8.5L6.2 12.2L13.5 4.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
            </svg>
            <div>
              <h4 class="scope-list__heading">${item.title}</h4>
              <p class="scope-list__text">${item.description}</p>
            </div>
          </li>
        `
      )
      .join('');
  }

  if (outRoot) {
    outRoot.innerHTML = SCOPE_MATRIX.outOfScope
      .map(
        (item) => `
          <li class="scope-list__item">
            <svg class="scope-list__marker scope-list__marker--out" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3.5 8H12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"/>
            </svg>
            <div>
              <h4 class="scope-list__heading">${item.title}</h4>
              <p class="scope-list__text">${item.description}</p>
            </div>
          </li>
        `
      )
      .join('');
  }
}
