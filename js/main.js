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

/**
 * Sincroniza la barra de progreso de lectura y la elevación del encabezado al desplazarse.
 *
 * Precondiciones:
 * - El documento contiene opcionalmente `[data-scroll-progress]` y `.site-header`.
 *
 * Postcondiciones:
 * - `[data-scroll-progress]` refleja el avance vertical mediante `scaleX` en cada frame de scroll.
 * - `.site-header` alterna `.is-scrolled` cuando `window.scrollY > 24`.
 */
export function initScrollChrome() {
  const progressBar = document.querySelector('[data-scroll-progress]');
  const header = document.querySelector('.site-header');
  if (!progressBar && !header) return;

  let ticking = false;

  const update = () => {
    ticking = false;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (progressBar) {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollableHeight > 0 ? Math.min(1, Math.max(0, scrollY / scrollableHeight)) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 24);
    }
  };

  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate, { passive: true });
}

/**
 * Configura el revelado progresivo para bloques `.reveal` y grillas `.stagger-group`.
 *
 * Precondiciones:
 * - Los bloques dinámicos de la página ya fueron montados en el DOM.
 *
 * Postcondiciones:
 * - Los elementos visibles en el pliegue inicial permanecen visibles de inmediato sin parpadeos.
 * - Los elementos estrictamente debajo del pliegue pasan de `.is-pending` a `.is-visible` al interceptar el viewport.
 */
export function initRevealObserver() {
  const elements = Array.from(document.querySelectorAll('.reveal, .stagger-group'));
  if (elements.length === 0) return;

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
    elements.forEach((el) => {
      el.classList.remove('is-pending');
      el.classList.add('is-visible');
    });
    return;
  }

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const pending = [];

  elements.forEach((el) => {
    if (el.getBoundingClientRect().top > viewportHeight * 0.95) {
      el.classList.add('is-pending');
      pending.push(el);
    } else {
      el.classList.remove('is-pending');
      el.classList.add('is-visible');
    }
  });

  if (pending.length === 0) return;

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('is-pending');
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  pending.forEach((el) => observer.observe(el));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
