/**
 * Fecha límite legible en español de México (sale del backend:
 * FECHA_LIMITE_CONFIRMACION), p. ej. "30 de diciembre de 2026".
 */
export function formatearFechaLimite(fechaIso) {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  });
}
