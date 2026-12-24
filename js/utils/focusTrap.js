const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

/**
 * Mantiene la tecla Tab dentro de `containers` mientras una ventana está abierta.
 * Devuelve la función que lo libera y regresa el foco al elemento que la abrió.
 */
export function trapFocus(...containers) {
  const opener = document.activeElement;

  const onKeydown = (event) => {
    if (event.key !== 'Tab') return;
    const items = containers
      .flatMap((container) => [...container.querySelectorAll(FOCUSABLE)])
      .filter((el) => el.getClientRects().length > 0);
    if (items.length === 0) return;

    const isInside = items.includes(document.activeElement);
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (isInside && document.activeElement !== edge) return;

    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0]).focus();
  };

  document.addEventListener('keydown', onKeydown);
  return () => {
    document.removeEventListener('keydown', onKeydown);
    if (opener?.isConnected) opener.focus();
  };
}
