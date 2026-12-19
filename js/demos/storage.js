/**
 * Utilidad de persistencia local para entornos de prueba interactivos.
 */

const PREFIX = 'talven_demo_v1_';

/**
 * Lee y valida un estado serializado desde localStorage con respaldo seguro.
 *
 * Precondiciones:
 * - `key` es una cadena no vacía que identifica el entorno.
 * - `fallbackFactory` es una función sin argumentos que devuelve un estado inicial válido.
 *
 * Postcondiciones:
 * - Devuelve el objeto almacenado si existe y parsea correctamente; de lo contrario devuelve
 *   una copia nueva generada por `fallbackFactory`.
 */
export function loadDemoState(key, fallbackFactory) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return fallbackFactory();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallbackFactory();
  } catch {
    return fallbackFactory();
  }
}

/**
 * Persiste el estado actual de una demo en localStorage sin interrumpir el flujo si el almacenamiento está restringido.
 *
 * Precondiciones:
 * - `key` es una cadena no vacía y `state` es serializable a JSON.
 *
 * Postcondiciones:
 * - Guarda la representación JSON bajo el prefijo interno y devuelve `true` si tuvo éxito o `false` ante error.
 */
export function saveDemoState(key, state) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Elimina el estado guardado de una demo y regenera su estado inicial limpio.
 *
 * Precondiciones:
 * - `key` es una cadena no vacía y `fallbackFactory` devuelve el estado por defecto.
 *
 * Postcondiciones:
 * - Borra la entrada correspondiente de localStorage y retorna el estado inicial restaurado.
 */
export function resetDemoState(key, fallbackFactory) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // Ignorado cuando el navegador bloquea el acceso a localStorage.
  }
  return fallbackFactory();
}
