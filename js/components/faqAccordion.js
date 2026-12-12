import { FAQ_ITEMS } from '../data/scope.js';

/**
 * Renderiza y controla el acordeón accesible de preguntas frecuentes.
 *
 * Precondiciones:
 * - Existe el contenedor `[data-faq-list]` en el documento.
 *
 * Postcondiciones:
 * - Genera un botón y panel vinculado por `aria-controls` para cada entrada de `FAQ_ITEMS`.
 * - Al activar una pregunta se alterna su panel y se cierra cualquier otro panel previamente abierto.
 */
export function initFaqAccordion() {
  const root = document.querySelector('[data-faq-list]');
  if (!root) return;

  root.innerHTML = FAQ_ITEMS.map(
    (item, idx) => `
      <div class="faq-item">
        <h3>
          <button
            type="button"
            class="faq-trigger"
            aria-expanded="${idx === 0 ? 'true' : 'false'}"
            aria-controls="faq-panel-${idx}"
            id="faq-trigger-${idx}"
          >
            <span>${item.question}</span>
            <svg class="faq-trigger__icon" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M9 3.5V14.5M3.5 9H14.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
            </svg>
          </button>
        </h3>
        <div
          id="faq-panel-${idx}"
          class="faq-panel"
          role="region"
          aria-labelledby="faq-trigger-${idx}"
          ${idx === 0 ? '' : 'hidden'}
        >
          <p>${item.answer}</p>
        </div>
      </div>
    `
  ).join('');

  root.addEventListener('click', (event) => {
    const trigger = event.target.closest('.faq-trigger');
    if (!trigger) return;

    const wasExpanded = trigger.getAttribute('aria-expanded') === 'true';

    root.querySelectorAll('.faq-trigger').forEach((btn) => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = document.getElementById(panelId);
      btn.setAttribute('aria-expanded', 'false');
      if (panel) panel.hidden = true;
    });

    if (!wasExpanded) {
      const targetPanel = document.getElementById(trigger.getAttribute('aria-controls'));
      trigger.setAttribute('aria-expanded', 'true');
      if (targetPanel) targetPanel.hidden = false;
    }
  });
}
