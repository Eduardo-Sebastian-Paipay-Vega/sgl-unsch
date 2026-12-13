'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { CornerDownLeft, Search } from 'lucide-react';
import type { CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';
import { SEARCH_CATALOG } from '@/shared/search/search-catalog';
import { searchEntries, type SearchEntry } from '@/shared/search/search-engine';

export interface GlobalSearchProps {
  currentRole: CanonicalRoleCode;
  /** Catálogo inyectable para pruebas; por defecto el del sistema. */
  catalog?: readonly SearchEntry[];
}

/**
 * Buscador global del encabezado (combobox ARIA): encuentra cualquier pantalla u operación que el rol activo
 * puede usar y lleva directo a ella. `Ctrl/⌘ + K` enfoca la barra desde cualquier pantalla.
 */
export function GlobalSearch({ currentRole, catalog = SEARCH_CATALOG }: GlobalSearchProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => searchEntries(catalog, query, currentRole), [catalog, query, currentRole]);
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, []);

  const go = (entry: SearchEntry) => {
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    router.push(entry.ruta);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === 'Enter') {
      const target = results[active];
      if (target) {
        e.preventDefault();
        go(target.entry);
      }
    } else if (e.key === 'Escape') {
      if (open) e.stopPropagation();
      setOpen(false);
    }
  };

  // Modo enfoque: mientras la barra está activa, el resto de la pantalla se desenfoca (ver globals.css).
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.setAttribute('data-search-open', 'true');
    return () => root.removeAttribute('data-search-open');
  }, [open]);

  const showList = open && hasQuery;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  return (
    <div
      ref={rootRef}
      className={`relative w-full transition-[max-width,transform] duration-200 ease-out motion-reduce:transition-none ${
        open ? 'z-[60] max-w-2xl motion-safe:-translate-y-px' : 'max-w-md'
      }`}
    >
      {open &&
        typeof document !== 'undefined' &&
        createPortal(<div aria-hidden="true" data-search-backdrop className="search-backdrop" />, document.body)}
      <label htmlFor={`${listId}-input`} className="sr-only">
        Buscar una función u operación del sistema
      </label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <input
        ref={inputRef}
        id={`${listId}-input`}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results.length ? optionId(active) : undefined}
        autoComplete="off"
        value={query}
        placeholder="Buscar función u operación…"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-lg border border-border bg-muted/50 pl-9 pr-12 text-sm text-foreground transition-[height,box-shadow,background-color] duration-200 placeholder:text-muted-foreground focus:h-11 focus:border-ring focus:bg-card focus:shadow-2xl focus:outline-none focus:ring-2 focus:ring-ring/20 motion-reduce:transition-none"
      />
      <kbd
        className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-card px-1.5 text-[10px] font-medium text-muted-foreground lg:inline-block"
        aria-hidden="true"
      >
        Ctrl K
      </kbd>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Resultados de la búsqueda"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-auto rounded-xl border border-border bg-popover p-1.5 shadow-2xl"
        >
          {results.length === 0 ? (
            <li role="presentation" className="px-3 py-4 text-sm text-muted-foreground">
              No encontramos funciones con esa búsqueda para tu rol. Prueba con otra palabra, por ejemplo «incidencia», «activo» o «usuario».
            </li>
          ) : (
            results.map(({ entry }, i) => (
              <li
                key={entry.id}
                id={optionId(i)}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(entry)}
                className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 ${i === active ? 'bg-accent' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{entry.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {entry.seccion} · {entry.descripcion}
                  </p>
                </div>
                <span className="mt-0.5 shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {entry.tipo === 'operacion' ? 'Operación' : 'Pantalla'}
                </span>
                {i === active && <CornerDownLeft className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
