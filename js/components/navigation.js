import { trapFocus } from '../utils/focusTrap.js';

/**
 * Inicializa la navegación principal, el cajón móvil accesible y el resaltado de sección activa.
 *
 * Precondiciones:
 * - Existen los elementos `[data-menu-toggle]`, `[data-mobile-drawer]` y enlaces de navegación internos con `href="#..."`.
 *
 * Postcondiciones:
 * - El botón móvil alterna la visibilidad del menú actualizando `aria-expanded` y bloqueando el scroll del documento.
 * - La tecla Escape o la selección de cualquier enlace interno cierran el menú móvil.
 * - Los enlaces del encabezado reflejan la sección visible mediante `aria-current="true"`.
 */
export function initNavigation() {
  const toggleBtn = document.querySelector('[data-menu-toggle]');
  const drawer = document.querySelector('[data-mobile-drawer]');
  const desktopLinks = Array.from(document.querySelectorAll('.site-nav__link[href^="#"]'));

  if (toggleBtn && drawer) {
    let releaseFocus = null;

    const setDrawerOpen = (isOpen) => {
      drawer.classList.toggle('is-open', isOpen);
      drawer.setAttribute('aria-hidden', String(!isOpen));
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      toggleBtn.setAttribute('aria-label', `${isOpen ? 'Cerrar' : 'Abrir'} menú de navegación`);
      document.body.style.overflow = isOpen ? 'hidden' : '';

      // El encabezado queda visible sobre el menú, por eso el foco circula entre ambos.
      releaseFocus?.();
      releaseFocus = isOpen ? trapFocus(toggleBtn.closest('header'), drawer) : null;
    };

    toggleBtn.addEventListener('click', () => {
      const currentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!currentlyOpen);
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && drawer.classList.contains('is-open')) {
        setDrawerOpen(false);
        toggleBtn.focus();
      }
    });

    // Al ensanchar la ventana el botón desaparece: se cierra para no dejar el scroll bloqueado.
    window.matchMedia('(min-width: 1101px)').addEventListener('change', ({ matches }) => {
      if (matches) setDrawerOpen(false);
    });
  }

  if (desktopLinks.length === 0 || typeof IntersectionObserver === 'undefined') {
    return;
  }

  const sections = desktopLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const activeId = `#${entry.target.id}`;
        desktopLinks.forEach((link) => {
          link.setAttribute('aria-current', link.getAttribute('href') === activeId ? 'true' : 'false');
        });
      });
    },
    { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));
}
