import { SERVICE_PILLARS } from '../data/services.js';
import { buildWhatsAppUrl } from '../utils/whatsapp.js';

/**
 * Renderiza la banda de resumen y los bloques completos de cada pilar de servicio.
 *
 * Precondiciones:
 * - Existen los contenedores `[data-overview-strip]` y `[data-services-list]`.
 * - `SERVICE_PILLARS` contiene al menos un pilar válido.
 *
 * Postcondiciones:
 * - El DOM presenta todos los pilares definidos en `SERVICE_PILLARS` con sus capacidades,
 *   acceso a sus demos y enlace contextual de WhatsApp.
 */
export function initServicesShowcase() {
  const overviewRoot = document.querySelector('[data-overview-strip]');
  const listRoot = document.querySelector('[data-services-list]');

  if (overviewRoot) {
    overviewRoot.innerHTML = SERVICE_PILLARS.map(
      (pillar) => `
        <article class="overview-card">
          <div>
            <h2 class="overview-card__title">${pillar.navLabel}</h2>
            <p class="overview-card__text">${pillar.overviewText}</p>
          </div>
          <a class="text-link" href="#pilar-${pillar.id}">Ver detalle</a>
        </article>
      `
    ).join('');
  }

  if (!listRoot) return;

  listRoot.innerHTML = SERVICE_PILLARS.map((pillar) => {
    const whatsappHref = buildWhatsAppUrl(pillar.whatsappMessage);
    const capabilityItems = pillar.capabilities
      .map(
        (item) => `
          <li class="capability-item">
            <h4 class="capability-item__title">${item.title}</h4>
            <p class="capability-item__desc">${item.description}</p>
          </li>
        `
      )
      .join('');

    const demoLinks = pillar.demos
      .map(({ href, label }) => `<a class="btn btn--dark btn--sm" href="${href}">${label}</a>`)
      .join('');

    return `
      <article class="pillar-block" id="pilar-${pillar.id}" data-pillar-card="${pillar.id}">
        <div class="pillar-block__intro">
          <h3 class="pillar-block__headline">${pillar.headline}</h3>
          <p class="pillar-block__desc">${pillar.description}</p>
          <figure class="pillar-block__figure">
            <img
              class="pillar-block__image"
              src="${pillar.image.src}"
              alt="${pillar.image.alt}"
              width="1280"
              height="800"
              loading="lazy"
              decoding="async"
            >
          </figure>
        </div>

        <div class="pillar-block__list-panel">
          <p class="pillar-block__list-label">Qué incluye</p>
          <ul class="capability-list">
            ${capabilityItems}
          </ul>
          <div class="btn-row pillar-block__footer">
            ${demoLinks}
            <a class="btn btn--sm btn--text" href="${whatsappHref}" target="_blank" rel="noopener noreferrer">
              ${pillar.ctaLabel}
            </a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}
