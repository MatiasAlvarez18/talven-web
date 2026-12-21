import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

/**
 * Inicializa enlaces de WhatsApp, barra de progreso y revelado en `demos/index.html`.
 *
 * Precondiciones:
 * - El documento contiene enlaces `[data-whatsapp-link]` y opcionalmente `[data-scroll-progress]`.
 *
 * Postcondiciones:
 * - Sincroniza enlaces externos y activa observadores de scroll livianos sin bloquear el render.
 */
function initDemoHub() {
  hydrateStaticWhatsAppLinks();

  const bar = document.querySelector('[data-scroll-progress]');
  const topbar = document.querySelector('.demo-topbar');
  if (bar || topbar) {
    let ticking = false;
    const sync = () => {
      ticking = false;
      const y = window.scrollY || 0;
      if (topbar) topbar.classList.toggle('is-scrolled', y > 16);
      if (bar) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        bar.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`;
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sync);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    sync();
  }

  const els = Array.from(document.querySelectorAll('.reveal, .stagger-group'));
  if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const vh = window.innerHeight || document.documentElement.clientHeight;
  const pending = [];
  els.forEach((el) => {
    if (el.getBoundingClientRect().top > vh * 0.96) {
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
  document.addEventListener('DOMContentLoaded', initDemoHub);
} else {
  initDemoHub();
}
