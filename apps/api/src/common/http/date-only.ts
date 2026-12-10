/**
 * Serializa una columna PostgreSQL `DATE` como `YYYY-MM-DD`.
 *
 * `pg` convierte `DATE` en un `Date` a medianoche local, así que `String(valor)` producía
 * "Sun Oct 11 2026 00:00:00 GMT-0500 …" y el frontend, que toma los 10 primeros caracteres,
 * mostraba fechas del año 2001. Se usan los componentes locales (no `toISOString`) para no
 * correr el día en zonas horarias con desfase positivo respecto de UTC.
 */
export function toDateOnly(value: Date | string): string {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}
