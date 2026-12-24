/**
 * Formatea un monto en pesos argentinos, sin decimales y con separador de miles local.
 * Los valores no numéricos se muestran como `$ 0`.
 */
export function formatARS(amount) {
  return `$ ${Math.round(Number(amount) || 0).toLocaleString('es-AR')}`;
}

/** Convierte `AAAA-MM-DD` en `DD/MM/AAAA`. Un valor con otro formato se devuelve igual. */
export function formatDate(isoDate) {
  return String(isoDate ?? '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
}
