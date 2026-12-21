import { SITE_CONFIG } from './config.js';
import { PROCESS_STEPS } from './data/process.js';
import { hydrateStaticWhatsAppLinks } from './utils/whatsapp.js';
import { initNavigation } from './components/navigation.js';
import { initServicesShowcase } from './components/servicesShowcase.js';
import { initScopeDiagnostic } from './components/scopeDiagnostic.js';
import { initFaqAccordion } from './components/faqAccordion.js';

/**
 * Renderiza los pasos de metodología, sincroniza datos de contacto y monta los módulos interactivos.
 *
 * Precondiciones:
 * - El árbol DOM inicial de `index.html` se encuentra disponible.
 *
 * Postcondiciones:
 * - La grilla de proceso, las referencias de contacto, las animaciones de scroll/revelado
 *   y los efectos interactivos de inclinación 3D quedan inicializados.
 */
function bootstrapApp() {
  renderProcessSteps();
  hydrateContactDetails();
  hydrateStaticWhatsAppLinks();
  initNavigation();
  initServicesShowcase();
  initScopeDiagnostic();
  initFaqAccordion();

  document.querySelectorAll('.pillar-block').forEach((block) => {
    block.classList.add('reveal');
  });

  initScrollChrome();
  initRevealObserver();
  initInteractiveTilt();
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
 * Sincroniza la barra de progreso de lectura, la elevación del encabezado y el parallax sutil del Hero.
 *
 * Precondiciones:
 * - El documento contiene opcionalmente `[data-scroll-progress]`, `.site-header` y `.hero__image`.
 *
 * Postcondiciones:
 * - `[data-scroll-progress]` refleja el avance vertical mediante `scaleX` en cada frame de scroll.
 * - `.site-header` alterna `.is-scrolled` cuando `window.scrollY > 24`.
 * - `.hero__image` actualiza `--hero-parallax` entre `0px` y `28px` salvo que el usuario prefiera movimiento reducido.
 */
export function initScrollChrome() {
  const progressBar = document.querySelector('[data-scroll-progress]');
  const header = document.querySelector('.site-header');
  const heroSection = document.querySelector('.hero');
  const heroImage = document.querySelector('.hero__image');
  if (!progressBar && !header && !heroImage) return;

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    if (heroImage) {
      if (prefersReducedMotion) {
        heroImage.style.setProperty('--hero-parallax', '0px');
      } else {
        const heroHeight = heroSection ? heroSection.offsetHeight : window.innerHeight;
        const range = Math.max(heroHeight, window.innerHeight * 0.85, 1);
        const progress = Math.min(1, Math.max(0, scrollY / range));
        const offsetPx = progress * 28;
        heroImage.style.setProperty('--hero-parallax', `${offsetPx.toFixed(2)}px`);
      }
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
 * Configura el revelado progresivo blur-to-sharp para bloques `.reveal` y grillas `.stagger-group`.
 *
 * Precondiciones:
 * - Los bloques dinámicos de la página ya fueron montados en el DOM.
 *
 * Postcondiciones:
 * - Los elementos visibles en el pliegue inicial permanecen visibles y nítidos en el cuadro 0.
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
    { threshold: 0.04, rootMargin: '0px 0px -20px 0px' }
  );

  pending.forEach((el) => observer.observe(el));
}

/**
 * Activa inclinación 3D sutil (hasta 2.5deg) y reflejo radial siguiendo el puntero en tarjetas destacadas.
 *
 * Precondiciones:
 * - Los elementos `.hero__frame`, `.demo-card`, `.pillar-block__figure` y `[data-tilt-card]` ya están en el DOM.
 *
 * Postcondiciones:
 * - En escritorios con puntero fino y sin `prefers-reduced-motion`, cada superficie actualiza `--tilt-rx`,
 *   `--tilt-ry`, `--mx` y `--my` al mover el puntero y vuelve suavemente a su plano base al salir.
 */
export function initInteractiveTilt() {
  if (typeof window.matchMedia !== 'function') return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine) and (hover: hover)').matches;
  if (prefersReducedMotion || !hasFinePointer) return;

  const targets = Array.from(
    new Set(document.querySelectorAll('[data-tilt-card], .hero__frame, .demo-card, .pillar-block__figure'))
  );
  if (targets.length === 0) return;

  targets.forEach((card) => {
    if (card.dataset.tiltBound === 'true') return;
    card.dataset.tiltBound = 'true';

    let frameId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const applyTilt = () => {
      frameId = 0;
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = Math.min(1, Math.max(0, (pointerX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (pointerY - rect.top) / rect.height));
      const maxDeg = rect.width > 700 ? 1.4 : 2.5;
      const rx = (0.5 - py) * (maxDeg * 2);
      const ry = (px - 0.5) * (maxDeg * 2);

      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
      card.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
      card.classList.add('is-tilting');
    };

    const handleMove = (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frameId) return;
      frameId = window.requestAnimationFrame(applyTilt);
    };

    const handleReset = () => {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
      card.classList.remove('is-tilting');
      card.style.setProperty('--tilt-rx', '0deg');
      card.style.setProperty('--tilt-ry', '0deg');
    };

    card.addEventListener('pointermove', handleMove, { passive: true });
    card.addEventListener('pointerleave', handleReset, { passive: true });
    card.addEventListener('pointercancel', handleReset, { passive: true });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApp);
} else {
  bootstrapApp();
}
