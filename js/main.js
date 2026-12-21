import { SITE_CONFIG } from './config.js';
import { PROCESS_STEPS } from './data/process.js';
import { hydrateStaticWhatsAppLinks } from './utils/whatsapp.js';
import { initNavigation } from './components/navigation.js';
import { initServicesShowcase } from './components/servicesShowcase.js';
import { initScopeDiagnostic } from './components/scopeDiagnostic.js';
import { initFaqAccordion } from './components/faqAccordion.js';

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

/**
 * Actualiza la barra superior de progreso y la elevación del encabezado durante el scroll.
 *
 * Precondiciones:
 * - Opcionalmente existen `[data-scroll-progress]` y `.site-header` en el documento.
 *
 * Postcondiciones:
 * - Registra un único bucle sincronizado con `requestAnimationFrame` sin bloquear el desplazamiento.
 */
export function initScrollChrome() {
  const progressBar = document.querySelector('[data-scroll-progress]');
  const header = document.querySelector('.site-header');
  if (!progressBar && !header) return;

  let ticking = false;

  const update = () => {
    ticking = false;
    const scrollY = window.scrollY || 0;
    if (header) header.classList.toggle('is-scrolled', scrollY > 24);
    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

/**
 * Revela de forma progresiva los bloques ubicados por debajo del primer pliegue visible.
 *
 * Precondiciones:
 * - Los elementos objetivo poseen clase `.reveal` o `.stagger-group`.
 *
 * Postcondiciones:
 * - Mantiene visibles al instante los bloques iniciales y activa `.is-visible` al entrar en pantalla.
 */
export function initRevealObserver() {
  const elements = Array.from(document.querySelectorAll('.reveal, .stagger-group'));
  if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    elements.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  const pending = [];

  elements.forEach((el) => {
    if (el.getBoundingClientRect().top > viewportHeight * 0.96) {
      el.classList.add('is-pending');
      pending.push(el);
    } else {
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
    { threshold: 0.06 }
  );

  pending.forEach((el) => observer.observe(el));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
