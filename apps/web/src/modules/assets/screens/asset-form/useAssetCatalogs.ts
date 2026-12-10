'use client';

/**
 * Carga de catálogos del formulario de activo — SCR-008 / SCR-010.
 *  - Sesión (rol RBAC), categorías (RF-011) y laboratorios del ámbito (RF-013).
 *  - Cascada: puestos de la sala (RF-013) y esquema técnico por tipo de laboratorio (RF-012, RF-060).
 * Todas las peticiones usan AbortController y descartan respuestas obsoletas.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  assetsAdapter,
  type CategoriaDTO,
  type EsquemaAtributosDTO,
  type LaboratorioDTO,
  type PuestoDTO,
  type SesionContextoDTO,
  type TipoLaboratorio
} from '../../adapters/assets.adapter';

function esAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export interface CatalogosState {
  sesion: SesionContextoDTO | null;
  categorias: CategoriaDTO[];
  laboratorios: LaboratorioDTO[];
  loading: boolean;
  error: unknown;
  retry: () => void;
}

export function useAssetCatalogs(): CatalogosState {
  const [token, setToken] = useState(0);
  const [state, setState] = useState<Omit<CatalogosState, 'retry'>>({
    sesion: null,
    categorias: [],
    laboratorios: [],
    loading: true,
    error: null
  });

  useEffect(() => {
    const ac = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.all([
      assetsAdapter.obtenerSesion({ signal: ac.signal }),
      assetsAdapter.listarCategorias({ signal: ac.signal }),
      assetsAdapter.listarLaboratorios({ signal: ac.signal })
    ])
      .then(([sesion, categorias, laboratorios]) => {
        if (ac.signal.aborted) return;
        setState({ sesion, categorias, laboratorios, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (ac.signal.aborted || esAbort(error)) return;
        setState((s) => ({ ...s, loading: false, error }));
      });
    return () => ac.abort();
  }, [token]);

  const retry = useCallback(() => setToken((t) => t + 1), []);
  return { ...state, retry };
}

export interface CascadaState {
  puestos: PuestoDTO[];
  loadingPuestos: boolean;
  errorPuestos: unknown;
  esquema: EsquemaAtributosDTO | null;
  loadingEsquema: boolean;
  errorEsquema: unknown;
  retry: () => void;
}

/** Puestos de la sala elegida + esquema técnico del tipo de laboratorio (cascada CMP-004 → CMP-005). */
export function useLocationCascade(laboratorioId: string | null, tipo: TipoLaboratorio | null): CascadaState {
  const [token, setToken] = useState(0);
  const [puestos, setPuestos] = useState<{ labId: string | null; items: PuestoDTO[]; loading: boolean; error: unknown }>({
    labId: null,
    items: [],
    loading: false,
    error: null
  });
  const [esquema, setEsquema] = useState<{
    tipo: TipoLaboratorio | null;
    data: EsquemaAtributosDTO | null;
    loading: boolean;
    error: unknown;
  }>({ tipo: null, data: null, loading: false, error: null });

  useEffect(() => {
    if (!laboratorioId) {
      setPuestos({ labId: null, items: [], loading: false, error: null });
      return;
    }
    const ac = new AbortController();
    setPuestos({ labId: laboratorioId, items: [], loading: true, error: null });
    assetsAdapter
      .listarPuestos(laboratorioId, { signal: ac.signal })
      .then((items) => {
        if (!ac.signal.aborted) setPuestos({ labId: laboratorioId, items, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (ac.signal.aborted || esAbort(error)) return;
        setPuestos({ labId: laboratorioId, items: [], loading: false, error });
      });
    return () => ac.abort();
  }, [laboratorioId, token]);

  useEffect(() => {
    if (!tipo) {
      setEsquema({ tipo: null, data: null, loading: false, error: null });
      return;
    }
    const ac = new AbortController();
    setEsquema((s) => ({ tipo, data: s.tipo === tipo ? s.data : null, loading: true, error: null }));
    assetsAdapter
      .obtenerEsquema(tipo, { signal: ac.signal })
      .then((data) => {
        if (!ac.signal.aborted) setEsquema({ tipo, data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (ac.signal.aborted || esAbort(error)) return;
        setEsquema({ tipo, data: null, loading: false, error });
      });
    return () => ac.abort();
  }, [tipo, token]);

  const retry = useCallback(() => setToken((t) => t + 1), []);

  return {
    puestos: puestos.items,
    loadingPuestos: puestos.loading,
    errorPuestos: puestos.error,
    esquema: esquema.data,
    loadingEsquema: esquema.loading,
    errorEsquema: esquema.error,
    retry
  };
}
