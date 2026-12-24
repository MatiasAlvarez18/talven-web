/**
 * Hace que "Volver" regrese a la página anterior, con su posición de scroll.
 *
 * Si se entró a la demo desde un enlace externo o directo, no hay página propia a la cual
 * volver y se usa el `href` del enlace, que apunta al listado de demos.
 */
export function initBackLink() {
  const link = document.querySelector('[data-back-link]');
  if (!link) return;

  // Los enlaces internos (#seccion) suman entradas al historial: se saltean al volver.
  const entriesOnLoad = window.history.length;

  link.addEventListener('click', (event) => {
    const isPlainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey;
    const cameFromSite = document.referrer.startsWith(`${window.location.origin}/`);
    if (!isPlainClick || !cameFromSite || window.history.length < 2) return;

    event.preventDefault();
    window.history.go(entriesOnLoad - window.history.length - 1);
  });
}
