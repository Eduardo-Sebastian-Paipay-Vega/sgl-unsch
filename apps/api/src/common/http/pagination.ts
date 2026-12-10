/**
 * Normaliza parámetros de paginación protegiéndose contra `NaN` cuando
 * `ValidationPipe` (`enableImplicitConversion: true`) convierte `@Query('page')` omitido.
 */
export function parsePagination(
  pageInput: unknown,
  pageSizeInput: unknown,
  defaultPageSize = 20,
  maxPageSize = 100
): { page: number; pageSize: number } {
  const rawPage = Number(pageInput);
  const rawSize = Number(pageSizeInput);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1 ? Math.min(maxPageSize, Math.floor(rawSize)) : defaultPageSize;
  return { page, pageSize };
}
