import { hydrateStaticWhatsAppLinks } from '../utils/whatsapp.js';

/**
 * Inicializa el filtrado por categoría y los enlaces de WhatsApp del portal de demos.
 *
 * Precondiciones:
 * - Existen `[data-hub-filter]` y `[data-hub-cards]` en `demos/index.html`.
 *
 * Postcondiciones:
 * - Permite filtrar las tarjetas por categoría (`all`, `gestion`, `web`, `ia`) o respetar
 *   el parámetro de consulta `?categoria=...` al ingresar desde un pilar específico.
 */
function initDemoHub() {
  hydrateStaticWhatsAppLinks();

  const filterRoot = document.querySelector('[data-hub-filter]');
  const cardsRoot = document.querySelector('[data-hub-cards]');
  if (!filterRoot || !cardsRoot) return;

  const applyCategory = (category) => {
    filterRoot.querySelectorAll('[data-category]').forEach((btn) => {
      const active = btn.getAttribute('data-category') === category;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    cardsRoot.querySelectorAll('[data-hub-item]').forEach((card) => {
      const matches = category === 'all' || card.getAttribute('data-hub-item') === category;
      card.hidden = !matches;
    });
  };

  filterRoot.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    applyCategory(btn.getAttribute('data-category'));
  });

  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get('categoria');
  if (initialCategory && ['gestion', 'web', 'ia'].includes(initialCategory)) {
    applyCategory(initialCategory);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDemoHub);
} else {
  initDemoHub();
}
