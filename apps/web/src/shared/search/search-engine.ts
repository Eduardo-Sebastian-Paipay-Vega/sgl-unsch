import type { CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';

/** Una función del sistema que el buscador global puede encontrar. */
export interface SearchEntry {
  id: string;
  tipo: 'pantalla' | 'operacion';
  titulo: string;
  /** Una frase que explica para qué sirve. */
  descripcion: string;
  /** Sección de la navegación (para ubicar al usuario). */
  seccion: string;
  ruta: string;
  /** Roles que pueden usarla (los mismos del menú lateral). */
  roles: readonly CanonicalRoleCode[];
  /** Sinónimos y palabras con las que la gente la nombra. */
  palabrasClave: readonly string[];
  /** Pasos para realizarla: fuente de conocimiento del asistente de IA (Fase 1+). */
  pasos?: readonly string[];
}

export interface SearchResult {
  entry: SearchEntry;
  score: number;
}

/** Minúsculas, sin tildes ni signos: "Conciliación" y "conciliacion" coinciden. */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreEntry(entry: SearchEntry, tokens: string[]): number {
  const titulo = normalizeText(entry.titulo);
  const claves = entry.palabrasClave.map(normalizeText);
  const resto = normalizeText(`${entry.descripcion} ${entry.seccion}`);
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    if (titulo.startsWith(token)) best = 10;
    else if (titulo.split(' ').some((w) => w.startsWith(token))) best = 8;
    else if (titulo.includes(token)) best = 6;
    if (best < 5 && claves.some((k) => k.split(' ').some((w) => w.startsWith(token)))) best = Math.max(best, 5);
    else if (best < 4 && claves.some((k) => k.includes(token))) best = Math.max(best, 4);
    if (best < 2 && resto.includes(token)) best = 2;
    // Todas las palabras de la búsqueda deben aparecer en algún campo.
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

/** Busca solo entre las funciones que el rol puede usar; las operaciones concretas van antes que su pantalla. */
export function searchEntries(
  entries: readonly SearchEntry[],
  query: string,
  role: CanonicalRoleCode,
  limit = 8
): SearchResult[] {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  return entries
    .filter((entry) => entry.roles.includes(role))
    .map((entry) => ({ entry, score: scoreEntry(entry, tokens) }))
    .filter((r) => r.score > 0)
    .map((r) => ({ ...r, score: r.score + (r.entry.tipo === 'operacion' ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score || a.entry.titulo.localeCompare(b.entry.titulo, 'es'))
    .slice(0, limit);
}
