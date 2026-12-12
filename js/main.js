import { SITE_CONFIG } from './config.js';
import { PROCESS_STEPS } from './data/process.js';
import { hydrateStaticWhatsAppLinks } from './utils/whatsapp.js';
import { initNavigation } from './components/navigation.js';
import { initServicesShowcase } from './components/servicesShowcase.js';
import { initScopeDiagnostic } from './components/scopeDiagnostic.js';
import { initFaqAccordion } from './components/faqAccordion.js';

/**
 * Renderiza los pasos de metodología y sincroniza el año legal y datos de contacto desde SITE_CONFIG.
 *
 * Precondiciones:
 * - El árbol DOM inicial de `index.html` se encuentra disponible.
 *
 * Postcondiciones:
 * - La grilla de proceso, las referencias de contacto y todos los módulos interactivos quedan montados.
 */
function bootstrapApp() {
  renderProcessSteps();
  hydrateContactDetails();
  hydrateStaticWhatsAppLinks();
  initNavigation();
  initServicesShowcase();
  initScopeDiagnostic();
  initFaqAccordion();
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
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  document.querySelectorAll('[data-contact-phone]').forEach((el) => {
    el.textContent = SITE_CONFIG.contact.phoneDisplay;
  });

  document.querySelectorAll('[data-contact-email]').forEach((el) => {
    el.textContent = SITE_CONFIG.contact.email;
    if (el.tagName === 'A') {
      el.setAttribute('href', `mailto:${SITE_CONFIG.contact.email}`);
    }
  });

  document.querySelectorAll('[data-contact-linkedin]').forEach((el) => {
    el.textContent = `linkedin.com/company${SITE_CONFIG.contact.linkedinDisplay}`;
    if (el.tagName === 'A') {
      el.setAttribute('href', SITE_CONFIG.contact.linkedinUrl);
    }
  });
}

function initRevealObserver() {
  const elements = Array.from(document.querySelectorAll('.reveal'));
  if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const pending = elements.filter((el) => el.getBoundingClientRect().top > viewportHeight * 0.95);

  pending.forEach((el) => el.classList.add('is-pending'));

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('is-pending');
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.08 }
  );

  pending.forEach((el) => observer.observe(el));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
