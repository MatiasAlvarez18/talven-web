/**
 * Utilidades compartidas de interfaz para los entornos de prueba.
 * Centraliza escape HTML, notificaciones, animaciones numéricas y preferencias de movimiento.
 */

const toastTimers = new WeakMap();
const activeCounters = new WeakMap();

export function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/**
 * Escapa caracteres especiales de HTML antes de interpolar texto dinámico en plantillas.
 *
 * Precondiciones:
 * - `value` es cualquier valor convertible a cadena.
 *
 * Postcondiciones:
 * - Devuelve una cadena segura sin etiquetas ejecutables.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Muestra un aviso temporal no bloqueante en el contenedor provisto.
 *
 * Precondiciones:
 * - `element` es un nodo DOM existente (si es nulo no produce efecto).
 * - `message` es una cadena legible para el usuario.
 *
 * Postcondiciones:
 * - Hace visible el aviso con el mensaje indicado y programa su cierre automático.
 */
export function showToast(element, message, durationMs = 3000) {
  if (!element) return;
  element.textContent = message;
  element.hidden = false;

  const previous = toastTimers.get(element);
  if (previous) clearTimeout(previous);

  const timer = setTimeout(() => {
    element.hidden = true;
    toastTimers.delete(element);
  }, durationMs);
  toastTimers.set(element, timer);
}

/**
 * Anima la transición numérica de un elemento DOM respetando `prefers-reduced-motion`.
 *
 * Precondiciones:
 * - `element` es un nodo DOM y `from`/`to` son números finitos.
 * - `formatter` recibe un número y retorna la cadena formateada a mostrar.
 *
 * Postcondiciones:
 * - Actualiza `element.textContent` de forma progresiva hasta fijar exactamente `formatter(to)`.
 */
export function animateNumber(element, from, to, formatter = (n) => String(Math.round(n)), durationMs = 420) {
  if (!element) return;

  const prevFrame = activeCounters.get(element);
  if (prevFrame) cancelAnimationFrame(prevFrame);

  if (prefersReducedMotion() || from === to || durationMs <= 0) {
    element.textContent = formatter(to);
    return;
  }

  const start = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = from + (to - from) * eased;
    element.textContent = formatter(progress < 1 ? current : to);
    if (progress < 1) {
      activeCounters.set(element, requestAnimationFrame(step));
    } else {
      activeCounters.delete(element);
    }
  };

  activeCounters.set(element, requestAnimationFrame(step));
}

export function formatTimeNow() {
  return new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
}

export function triggerViewTransition(element) {
  if (!element || prefersReducedMotion()) return;
  element.classList.remove('view-animate');
  void element.offsetWidth;
  element.classList.add('view-animate');
}
