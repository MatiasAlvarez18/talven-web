import { SITE_CONFIG } from './config.js';
import { PROCESS_STEPS } from './data/process.js';
import { initRevealObserver, initScrollChrome } from './utils/scrollEffects.js';
import { hydrateStaticWhatsAppLinks } from './utils/whatsapp.js';
import { initNavigation } from './components/navigation.js';
import { initServicesShowcase } from './components/servicesShowcase.js';
import { initScopeDiagnostic } from './components/scopeDiagnostic.js';
import { initFaqAccordion } from './components/faqAccordion.js';
import { initWhatsAppDock } from './components/whatsappDock.js';

/**
 * Inicializa la landing principal montando secciones de datos y controles de lectura.
 *
 * Precondiciones:
 * - El árbol DOM de `index.html` se encuentra disponible.
 *
 * Postcondiciones:
 * - Quedan renderizados los bloques de metodología, servicios, diagnóstico, FAQ y barra de progreso.
 */
function bootstrapApp() {
  renderProcessSteps();
  hydrateContactDetails();
  hydrateStaticWhatsAppLinks();
  initNavigation();
  initServicesShowcase();
  initScopeDiagnostic();
  initFaqAccordion();
  initWhatsAppDock();
  initScrollChrome();
  initRevealObserver();
}

function renderProcessSteps() {
  const root = document.querySelector('[data-process-grid]');
  if (!root) return;

  root.innerHTML = PROCESS_STEPS.map(
    (step) => `
      <article class="process-step">
        <span class="process-step__num">ETAPA ${step.number}</span>
        <h3 class="process-step__title">${step.title}</h3>
        <p class="process-step__desc">${step.description}</p>
      </article>
    `
  ).join('');
}

function hydrateContactDetails() {
  const yearEl = document.querySelector('[data-current-year]');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  document.querySelectorAll('[data-contact-phone]').forEach((el) => {
    el.textContent = SITE_CONFIG.contact.phoneDisplay;
  });

  document.querySelectorAll('[data-contact-email]').forEach((el) => {
    el.textContent = SITE_CONFIG.contact.email;
    if (el.tagName === 'A') el.setAttribute('href', `mailto:${SITE_CONFIG.contact.email}`);
  });

  document.querySelectorAll('[data-contact-linkedin]').forEach((el) => {
    el.textContent = `linkedin.com/company${SITE_CONFIG.contact.linkedinDisplay}`;
    if (el.tagName === 'A') el.setAttribute('href', SITE_CONFIG.contact.linkedinUrl);
  });
}

bootstrapApp();
