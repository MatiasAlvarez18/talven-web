/**
 * Efectos de scroll compartidos por la landing y el portal.
 */

/** Da sombra al encabezado cuando la página se desplaza. */
export function initHeaderShadow() {
  const header = document.querySelector('[data-scroll-header]');
  if (!header) return;

  const update = () => header.classList.toggle('is-scrolled', window.scrollY > 16);
  window.addEventListener('scroll', update, { passive: true });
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
