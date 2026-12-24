/**
 * Efectos de scroll compartidos por la landing, el portal y las demos.
 */

/**
 * Sincroniza la barra de progreso de lectura y la sombra del encabezado con el scroll.
 *
 * Usa los elementos `[data-scroll-progress]` y `[data-scroll-header]`; si no existe
 * ninguno, no registra eventos.
 */
export function initScrollChrome() {
  const progressBar = document.querySelector('[data-scroll-progress]');
  const header = document.querySelector('[data-scroll-header]');
  if (!progressBar && !header) return;

  let isFrameQueued = false;

  const update = () => {
    isFrameQueued = false;
    const scrollY = window.scrollY || 0;
    header?.classList.toggle('is-scrolled', scrollY > 16);

    if (progressBar) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll));
      progressBar.style.transform = `scaleX(${ratio})`;
    }
  };

  const queueUpdate = () => {
    if (isFrameQueued) return;
    isFrameQueued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate, { passive: true });
  update();
}

/**
 * Revela los bloques `.reveal` y `.stagger-group` cuando entran en pantalla.
 *
 * Solo oculta lo que está debajo del primer pliegue, para que el contenido inicial
 * nunca parpadee. Con `prefers-reduced-motion` todo queda visible desde el comienzo.
 */
export function initRevealObserver() {
  if (typeof IntersectionObserver === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const foldLimit = window.innerHeight * 0.96;
  const pending = Array.from(document.querySelectorAll('.reveal, .stagger-group')).filter(
    (el) => el.getBoundingClientRect().top > foldLimit
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.replace('is-pending', 'is-visible');
        observer.unobserve(target);
      });
    },
    { threshold: 0.06 }
  );

  pending.forEach((el) => {
    el.classList.add('is-pending');
    observer.observe(el);
  });
}
