/**
 * Oculta el acceso flotante de WhatsApp mientras la portada o la sección de contacto
 * están en pantalla, porque ambas ya tienen su propio botón.
 */
export function initWhatsAppDock() {
  const dock = document.querySelector('[data-whatsapp-dock]');
  const sections = document.querySelectorAll('#inicio, #contacto');
  if (!dock || typeof IntersectionObserver === 'undefined') return;

  const visibleSections = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ isIntersecting, target }) => {
        if (isIntersecting) visibleSections.add(target);
        else visibleSections.delete(target);
      });
      dock.classList.toggle('is-hidden', visibleSections.size > 0);
    },
    { threshold: 0.2 }
  );

  sections.forEach((section) => observer.observe(section));
}
