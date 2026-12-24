/**
 * Formatea un monto en pesos argentinos, sin decimales y con separador de miles local.
 * Los valores no numéricos se muestran como `$ 0`.
 */
export function formatARS(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}
