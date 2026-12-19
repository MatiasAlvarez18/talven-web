import { SERVICE_PILLARS } from '../data/services.js';
import { buildWhatsAppUrl } from '../utils/whatsapp.js';

const WHATSAPP_ICON_SVG = `
  <svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z"/>
    <path d="M9.5 9.2c.2-.4.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.5-.1.7l-.5.6c.5.9 1.3 1.7 2.2 2.2l.6-.5c.2-.2.5-.2.7-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.1.6-.5.8-.6.3-1.4.4-2.4.1-1.9-.6-3.9-2.6-4.5-4.5-.3-1-.2-1.8.1-2.4Z"/>
  </svg>
`;

/**
 * Renderiza la banda de resumen y los bloques detallados de cada pilar de servicio,
 * habilitando filtrado sin pérdida de contexto.
 *
 * Precondiciones:
 * - Existen los contenedores `[data-overview-strip]`, `[data-services-filter]` y `[data-services-list]`.
 * - `SERVICE_PILLARS` contiene al menos un pilar válido.
 *
 * Postcondiciones:
 * - El DOM presenta todos los pilares definidos en `SERVICE_PILLARS` con sus capacidades y enlaces de WhatsApp.
 * - Los botones de filtro muestran todos los pilares o aíslan el pilar elegido actualizando `aria-pressed`.
 */
export function initServicesShowcase() {
  const overviewRoot = document.querySelector('[data-overview-strip]');
  const filterRoot = document.querySelector('[data-services-filter]');
  const listRoot = document.querySelector('[data-services-list]');

  if (overviewRoot) {
    overviewRoot.innerHTML = SERVICE_PILLARS.map(
      (pillar) => `
        <article class="overview-card">
          <div>
            <p class="overview-card__code">${pillar.shortCode}</p>
            <h2 class="overview-card__title">${pillar.navLabel}</h2>
            <p class="overview-card__text">${pillar.overviewText}</p>
          </div>
          <div>
            <p class="overview-card__closing">${pillar.closingShort}</p>
            <a class="text-link" href="#pilar-${pillar.id}" style="margin-top: 0.75rem;">
              Ver detalle del servicio
              <span aria-hidden="true">&#8594;</span>
            </a>
          </div>
        </article>
      `
    ).join('');
  }

  if (!filterRoot || !listRoot) return;

  const filterButtons = [
    { id: 'all', code: '00', label: 'Todos los pilares' },
    ...SERVICE_PILLARS.map((pillar, index) => ({
      id: pillar.id,
      code: `0${index + 1}`,
      label: pillar.navLabel
    }))
  ];

  filterRoot.innerHTML = filterButtons
    .map(
      (btn, idx) => `
        <button
          type="button"
          class="services-nav__btn${idx === 0 ? ' is-active' : ''}"
          data-pillar-filter="${btn.id}"
          aria-pressed="${idx === 0 ? 'true' : 'false'}"
        >
          <span class="services-nav__code">${btn.code}</span>
          <span>${btn.label}</span>
        </button>
      `
    )
    .join('');

  listRoot.innerHTML = SERVICE_PILLARS.map((pillar) => {
    const whatsappHref = buildWhatsAppUrl(pillar.whatsappMessage);
    const capabilityItems = pillar.capabilities
      .map(
        (item, idx) => `
          <li class="capability-item">
            <span class="capability-item__num">0${idx + 1}</span>
            <div>
              <h4 class="capability-item__title">${item.title}</h4>
              <p class="capability-item__desc">${item.description}</p>
            </div>
          </li>
        `
      )
      .join('');

    return `
      <article class="pillar-block" id="pilar-${pillar.id}" data-pillar-card="${pillar.id}">
        <div class="pillar-block__intro">
          <p class="pillar-block__meta">${pillar.code}</p>
          <h3 class="pillar-block__headline">${pillar.headline}</h3>
          <p class="pillar-block__desc">${pillar.description}</p>
          <blockquote class="pillar-block__insight">${pillar.insight}</blockquote>
          <figure class="pillar-block__figure">
            <img
              class="pillar-block__image"
              src="${pillar.image.src}"
              alt="${pillar.image.alt}"
              loading="lazy"
              decoding="async"
            >
          </figure>
        </div>

        <div class="pillar-block__list-panel">
          <p class="pillar-block__list-label">Qué podemos desarrollar</p>
          <ul class="capability-list">
            ${capabilityItems}
          </ul>
          <div class="pillar-block__footer">
            <p class="pillar-block__closing-note">${pillar.closingNote}</p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.55rem">
              ${
                pillar.demoHref
                  ? `<a class="btn btn--ghost-dark btn--sm" href="${pillar.demoHref}">
                      <span>${pillar.demoLabel}</span>
                    </a>`
                  : ''
              }
              <a
                class="btn btn--dark btn--sm"
                href="${whatsappHref}"
                target="_blank"
                rel="noopener noreferrer"
              >
                ${WHATSAPP_ICON_SVG}
                <span>${pillar.ctaLabel}</span>
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  const applyFilter = (targetId) => {
    listRoot.classList.toggle('is-filtered', targetId !== 'all');

    filterRoot.querySelectorAll('[data-pillar-filter]').forEach((button) => {
      const isSelected = button.getAttribute('data-pillar-filter') === targetId;
      button.classList.toggle('is-active', isSelected);
      button.setAttribute('aria-pressed', String(isSelected));
    });

    listRoot.querySelectorAll('[data-pillar-card]').forEach((card) => {
      const matches = targetId === 'all' || card.getAttribute('data-pillar-card') === targetId;
      card.hidden = !matches;
    });
  };

  filterRoot.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-pillar-filter]');
    if (!btn) return;
    applyFilter(btn.getAttribute('data-pillar-filter'));
  });

  // Si un enlace interno apunta a un pilar oculto por filtro, restaura la vista completa antes de navegar.
  document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href^="#pilar-"]');
    if (!anchor) return;
    applyFilter('all');
  });
}
