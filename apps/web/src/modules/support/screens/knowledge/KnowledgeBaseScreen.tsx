'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toast } from 'primereact/toast';
import { Button } from 'primereact/button';
import { AutoComplete, type AutoCompleteCompleteEvent } from 'primereact/autocomplete';
import { Dropdown } from 'primereact/dropdown';
import { Chip } from 'primereact/chip';
import { DataView } from 'primereact/dataview';
import { Card } from 'primereact/card';
import { Tag } from 'primereact/tag';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Sidebar } from 'primereact/sidebar';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Chips } from 'primereact/chips';
import {
  BookOpen,
  Eye,
  Plus,
  RotateCcw,
  ThumbsUp
} from 'lucide-react';
import {
  obtenerSesionSupport,
  type SupportSessionDTO
} from '../../adapters/support-core';
import {
  supportMaintenanceAdapter,
  type ArticuloConocimientoDTO,
  type KnowledgeCategory
} from '../../adapters/support-maintenance.adapter';
import {
  DiscardUnsavedDialog,
  SupportCardsSkeleton,
  SupportEmptyPanel,
  SupportErrorPanel,
  SupportForbiddenPanel,
  SupportFormField,
  SupportPageHeader,
  fieldDescribedBy,
  formatDateTimePE,
  formatNumPE,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';
import { SafeMarkdownView } from './SafeMarkdownView';
import { PageShell } from '@/shared/components/layout/PageShell';

const CATEGORIA_META: { value: KnowledgeCategory; label: string }[] = [
  { value: 'HARDWARE', label: 'Hardware' },
  { value: 'REDES', label: 'Redes' },
  { value: 'INSTRUMENTAL', label: 'Instrumental' },
  { value: 'SOFTWARE', label: 'Software' },
  { value: 'SST', label: 'SST' }
];

const CATEGORIA_SEVERITY: Record<
  KnowledgeCategory,
  'info' | 'warning' | 'success' | 'danger' | 'secondary'
> = {
  HARDWARE: 'info',
  REDES: 'secondary',
  INSTRUMENTAL: 'warning',
  SOFTWARE: 'success',
  SST: 'danger'
};

type NuevoArticuloField = 'titulo' | 'categoria' | 'equipoRelacionado' | 'contenidoMarkdown';

export function KnowledgeBaseScreen() {
  const toast = useRef<Toast>(null);
  const [session, setSession] = useState<SupportSessionDTO | null>(null);

  // Filtros y paginación
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [categoria, setCategoria] = useState<KnowledgeCategory | null>(null);
  const [equipo, setEquipo] = useState<string | null>(null);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(6);

  // Datos
  const [articulos, setArticulos] = useState<ArticuloConocimientoDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Lector lateral (Sidebar)
  const [activeArticulo, setActiveArticulo] = useState<ArticuloConocimientoDTO | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  // Diálogo Nuevo Artículo
  const [createOpen, setCreateOpen] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [formCategoria, setFormCategoria] = useState<KnowledgeCategory | null>('HARDWARE');
  const [equipoRelacionado, setEquipoRelacionado] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [contenidoMarkdown, setContenidoMarkdown] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Partial<Record<NuevoArticuloField, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<NuevoArticuloField, boolean>>>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    setSession(obtenerSesionSupport('TECNICO'));
  }, []);

  const isAllowed = useMemo(() => {
    if (!session) return true;
    return session.rol === 'ADMIN' || session.rol === 'TECNICO';
  }, [session]);

  const loadArticulos = useCallback(
    (signal?: AbortSignal) => {
      if (!session || !isAllowed) return;
      setLoading(true);
      setError(null);
      supportMaintenanceAdapter
        .listarArticulos(
          {
            q: searchQuery.trim() || undefined,
            categoria,
            equipo
          },
          signal
        )
        .then((res) => {
          setArticulos(res);
          setFirst(0);
        })
        .catch((err) => {
          if (signal?.aborted) return;
          setError(err);
        })
        .finally(() => {
          if (!signal?.aborted) setLoading(false);
        });
    },
    [session, isAllowed, searchQuery, categoria, equipo]
  );

  useEffect(() => {
    if (!session || !isAllowed) return;
    const controller = new AbortController();
    loadArticulos(controller.signal);
    return () => controller.abort();
  }, [session, isAllowed, loadArticulos, reloadKey]);

  const equipoOptions = useMemo(() => {
    const unique = Array.from(new Set(articulos.map((a) => a.equipoRelacionado))).sort();
    return unique.map((eq) => ({ label: eq, value: eq }));
  }, [articulos]);

  const paginatedArticulos = useMemo(
    () => articulos.slice(first, first + rows),
    [articulos, first, rows]
  );

  const handleCompleteSearch = (e: AutoCompleteCompleteEvent) => {
    const q = e.query.trim().toLowerCase();
    const pool = new Set<string>();
    for (const art of articulos) {
      if (!q || art.titulo.toLowerCase().includes(q)) pool.add(art.titulo);
      for (const tag of art.tags) {
        if (!q || tag.toLowerCase().includes(q)) pool.add(tag);
      }
    }
    setSuggestions(Array.from(pool).slice(0, 8));
  };

  const handleVoteUseful = async (articulo: ArticuloConocimientoDTO) => {
    setVotingId(articulo.id);
    try {
      const updated = await supportMaintenanceAdapter.marcarArticuloUtil(articulo.id);
      setArticulos((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setActiveArticulo((prev) => (prev && prev.id === updated.id ? updated : prev));
      showSupportSuccessToast(toast, 'Voto registrado', 'Gracias por valorar la utilidad de esta guía.');
    } catch (err) {
      showSupportErrorToast(toast, err, 'No se pudo registrar el voto');
    } finally {
      setVotingId(null);
    }
  };

  /* --- Lógica de Nuevo Artículo --- */
  const resetCreateForm = () => {
    setTitulo('');
    setFormCategoria('HARDWARE');
    setEquipoRelacionado('');
    setTags([]);
    setContenidoMarkdown('');
    setFormErrors({});
    setTouched({});
    setConfirmDiscard(false);
  };

  const isDirty = useMemo(
    () =>
      titulo.trim().length > 0 ||
      formCategoria !== 'HARDWARE' ||
      equipoRelacionado.trim().length > 0 ||
      tags.length > 0 ||
      contenidoMarkdown.trim().length > 0,
    [titulo, formCategoria, equipoRelacionado, tags, contenidoMarkdown]
  );

  const validateField = (
    field: NuevoArticuloField,
    vals: {
      titulo: string;
      categoria: KnowledgeCategory | null;
      equipoRelacionado: string;
      contenidoMarkdown: string;
    }
  ): string | undefined => {
    if (field === 'titulo') {
      const len = vals.titulo.trim().length;
      if (len < 5 || len > 150) return 'El título debe tener entre 5 y 150 caracteres.';
      return undefined;
    }
    if (field === 'categoria') {
      if (!vals.categoria) return 'Selecciona una categoría técnica.';
      return undefined;
    }
    if (field === 'equipoRelacionado') {
      if (vals.equipoRelacionado.trim().length < 3) {
        return 'Indica el equipo o sistema relacionado (mínimo 3 caracteres).';
      }
      return undefined;
    }
    if (field === 'contenidoMarkdown') {
      if (vals.contenidoMarkdown.trim().length < 50) {
        return 'El contenido Markdown debe tener al menos 50 caracteres.';
      }
      return undefined;
    }
    return undefined;
  };

  const currentFormVals = () => ({
    titulo,
    categoria: formCategoria,
    equipoRelacionado,
    contenidoMarkdown
  });

  const handleFieldBlur = (field: NuevoArticuloField) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateField(field, currentFormVals());
    setFormErrors((prev) => ({ ...prev, [field]: msg }));
  };

  const handleRequestCloseDialog = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    setCreateOpen(false);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const vals = currentFormVals();
    const nextErrors: Partial<Record<NuevoArticuloField, string>> = {
      titulo: validateField('titulo', vals),
      categoria: validateField('categoria', vals),
      equipoRelacionado: validateField('equipoRelacionado', vals),
      contenidoMarkdown: validateField('contenidoMarkdown', vals)
    };
    setFormErrors(nextErrors);
    setTouched({
      titulo: true,
      categoria: true,
      equipoRelacionado: true,
      contenidoMarkdown: true
    });

    if (Object.values(nextErrors).some(Boolean) || !formCategoria) return;

    setSubmitting(true);
    try {
      const created = await supportMaintenanceAdapter.publicarArticulo(
        {
          titulo: titulo.trim(),
          categoria: formCategoria,
          equipoRelacionado: equipoRelacionado.trim(),
          tags,
          contenidoMarkdown: contenidoMarkdown.trim()
        },
        { nombre: session.nombre, rol: session.rol }
      );
      showSupportSuccessToast(toast, 'Artículo publicado', `"${created.titulo}" ya está disponible.`);
      setCreateOpen(false);
      resetCreateForm();
      setReloadKey((k) => k + 1);
    } catch (err) {
      showSupportErrorToast(toast, err, 'No se pudo publicar el artículo');
    } finally {
      setSubmitting(false);
    }
  };

  const hasActiveFilters = Boolean(searchQuery.trim() || categoria || equipo);

  const handleClearFilters = () => {
    setSearchQuery('');
    setCategoria(null);
    setEquipo(null);
  };

  if (session && !isAllowed) {
    return (
      <PageShell>
        <SupportPageHeader
          crumbs={[{ label: 'Soporte', href: '/incidencias' }, { label: 'Base de Conocimientos' }]}
          title="Base de Conocimientos Técnicos"
          subtitle="Guías operativas, diagnóstico de fallas y protocolos SST"
        />
        <SupportForbiddenPanel
          rol={session.rol}
          recurso="Base de Conocimientos (/base-conocimientos)"
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Toast ref={toast} />

      {/* CMP-001: SupportPageHeader */}
      <SupportPageHeader
        crumbs={[{ label: 'Soporte', href: '/incidencias' }, { label: 'Base de Conocimientos' }]}
        title="Base de Conocimientos Técnicos"
        subtitle="Guías paso a paso, códigos de diagnóstico y protocolos de solución rápida"
        actions={
          <Button
            type="button"
            label="+ Nuevo Artículo"
            icon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              resetCreateForm();
              setCreateOpen(true);
            }}
          />
        }
      />

      {/* CMP-002: KnowledgeSearchBar */}
      <section
        aria-label="Buscador y filtros de base de conocimientos"
        className="space-y-3 rounded-brand border border-gray-200 bg-card p-4 shadow-card"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="flex-1">
            <AutoComplete
              value={searchQuery}
              suggestions={suggestions}
              completeMethod={handleCompleteSearch}
              delay={300}
              onChange={(e) => setSearchQuery(String(e.value ?? ''))}
              placeholder="Buscar por título, síntoma o etiqueta (ej. dell, sfp+, balanza)…"
              aria-label="Buscar artículos técnicos"
              className="w-full"
              inputClassName="w-full"
            />
          </div>
          <Dropdown
            value={equipo}
            options={equipoOptions}
            onChange={(e) => setEquipo((e.value as string | null) ?? null)}
            placeholder="Equipo relacionado"
            showClear
            filter
            aria-label="Filtrar por equipo relacionado"
            className="w-full md:w-64"
          />
          {hasActiveFilters ? (
            <Button
              type="button"
              label="Limpiar"
              icon={<RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" />}
              outlined
              severity="secondary"
              onClick={handleClearFilters}
              className="min-h-[44px]"
            />
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Categorías">
          {CATEGORIA_META.map((cat) => {
            const active = categoria === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoria((prev) => (prev === cat.value ? null : cat.value))}
                className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
              >
                <Chip
                  label={cat.label}
                  className={
                    active
                      ? 'bg-brand-primary text-white font-semibold'
                      : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                  }
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* CMP-003: ArticulosDataView */}
      {loading ? (
        <SupportCardsSkeleton count={6} />
      ) : error ? (
        <SupportErrorPanel
          error={error}
          onRetry={() => setReloadKey((k) => k + 1)}
          title="No se pudo cargar la base de conocimientos"
        />
      ) : articulos.length === 0 ? (
        <SupportEmptyPanel
          variant={hasActiveFilters ? 'no-results' : 'first-use'}
          title={
            hasActiveFilters
              ? 'No se encontraron guías técnicas'
              : 'La base de conocimientos aún no tiene artículos'
          }
          description={
            hasActiveFilters
              ? 'Prueba con otro término de búsqueda o limpia los filtros activos.'
              : 'Publica la primera guía técnica para estandarizar diagnósticos en laboratorio.'
          }
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                label="Limpiar filtros"
                outlined
                onClick={handleClearFilters}
                className="min-h-[44px]"
              />
            ) : (
              <Button
                type="button"
                label="+ Nuevo Artículo"
                icon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
                onClick={() => {
                  resetCreateForm();
                  setCreateOpen(true);
                }}
                className="min-h-[44px]"
              />
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <DataView
            value={paginatedArticulos}
            dataKey="id"
            layout="grid"
            listTemplate={(listItems: ArticuloConocimientoDTO[]) => (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {listItems.map((art) => (
                  <Card
                    key={art.id}
                    className="flex h-full flex-col justify-between border border-gray-200 shadow-card transition hover:shadow-elevated"
                    pt={{
                      body: { className: 'flex h-full flex-col justify-between p-4' },
                      content: { className: 'p-0' }
                    }}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <Tag
                          severity={CATEGORIA_SEVERITY[art.categoria]}
                          value={<span className="text-xs font-semibold">{art.categoria}</span>}
                        />
                        <span className="text-xs text-gray-500">
                          {formatDateTimePE(art.actualizadoEn)}
                        </span>
                      </div>

                      <h2 className="font-heading text-base font-bold text-brand-secondary line-clamp-2">
                        {art.titulo}
                      </h2>

                      <p className="text-xs font-medium text-gray-600">{art.equipoRelacionado}</p>

                      <p className="text-sm text-gray-700 line-clamp-3">{art.resumen}</p>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {art.tags.slice(0, 4).map((t) => (
                          <Tag
                            key={t}
                            severity="secondary"
                            value={<span className="text-xs">#{t}</span>}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                      <div className="flex items-center gap-3 text-xs text-gray-600 tabular-nums">
                        <span className="inline-flex items-center gap-1" title="Vistas">
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatNumPE(art.vistas)}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Votos útiles">
                          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatNumPE(art.votosUtiles)}
                        </span>
                      </div>

                      <Button
                        type="button"
                        label="Leer guía"
                        icon={<BookOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                        size="small"
                        outlined
                        onClick={() => setActiveArticulo(art)}
                        className="min-h-[36px]"
                      />
                    </div>
                  </Card>
                ))}
              </div>
            )}
          />

          <Paginator
            first={first}
            rows={rows}
            totalRecords={articulos.length}
            rowsPerPageOptions={[6, 12, 24]}
            onPageChange={(e: PaginatorPageChangeEvent) => {
              setFirst(e.first);
              setRows(e.rows);
            }}
            className="rounded-brand border border-gray-200 bg-card"
          />
        </div>
      )}

      {/* CMP-004: ArticuloReaderSidebar */}
      <Sidebar
        visible={Boolean(activeArticulo)}
        position="right"
        onHide={() => setActiveArticulo(null)}
        className="w-full sm:w-[640px]"
        header={
          activeArticulo ? (
            <div className="flex items-center gap-2 pr-4">
              <Tag
                severity={CATEGORIA_SEVERITY[activeArticulo.categoria]}
                value={<span className="text-xs font-semibold">{activeArticulo.categoria}</span>}
              />
              <span className="text-xs text-gray-500">{activeArticulo.equipoRelacionado}</span>
            </div>
          ) : undefined
        }
      >
        {activeArticulo ? (
          <article className="space-y-4 pb-6">
            <header className="space-y-2 border-b border-gray-200 pb-4">
              <h2 className="font-heading text-xl font-bold text-brand-secondary">
                {activeArticulo.titulo}
              </h2>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600">
                <span>Autor: {activeArticulo.autorNombre}</span>
                <span>Actualizado: {formatDateTimePE(activeArticulo.actualizadoEn)}</span>
                <span className="tabular-nums">{formatNumPE(activeArticulo.vistas)} vistas</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {activeArticulo.tags.map((t) => (
                  <Tag key={t} severity="secondary" value={<span className="text-xs">#{t}</span>} />
                ))}
              </div>
            </header>

            <SafeMarkdownView content={activeArticulo.contenidoMarkdown} />

            <footer className="flex items-center justify-between border-t border-gray-200 pt-4">
              <span className="text-sm text-gray-600 tabular-nums">
                ¿Te resultó útil esta guía? ({formatNumPE(activeArticulo.votosUtiles)} votos)
              </span>
              <Button
                type="button"
                label="Me sirvió"
                icon={<ThumbsUp className="mr-2 h-4 w-4" aria-hidden="true" />}
                outlined
                loading={votingId === activeArticulo.id}
                disabled={votingId === activeArticulo.id}
                onClick={() => handleVoteUseful(activeArticulo)}
                className="min-h-[44px]"
              />
            </footer>
          </article>
        ) : null}
      </Sidebar>

      {/* CMP-005: NuevoArticuloDialog */}
      <Dialog
        visible={createOpen}
        onHide={handleRequestCloseDialog}
        header="Publicar Nuevo Artículo Técnico"
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[95vw] max-w-[760px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              disabled={submitting}
              onClick={handleRequestCloseDialog}
            />
            <Button
              type="submit"
              form="form-nuevo-articulo"
              label="Publicar Artículo"
              icon={<Plus className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
              disabled={submitting}
            />
          </div>
        }
      >
        <form id="form-nuevo-articulo" onSubmit={handleCreateSubmit} className="space-y-4 pt-1" noValidate>
          <SupportFormField
            id="kb-titulo"
            label="Título de la guía"
            required
            error={formErrors.titulo}
            help="Entre 5 y 150 caracteres."
          >
            <InputText
              id="kb-titulo"
              value={titulo}
              onChange={(e) => {
                const next = e.target.value;
                setTitulo(next);
                if (touched.titulo) {
                  setFormErrors((prev) => ({
                    ...prev,
                    titulo: validateField('titulo', { ...currentFormVals(), titulo: next })
                  }));
                }
              }}
              onBlur={() => handleFieldBlur('titulo')}
              maxLength={150}
              disabled={submitting}
              className="w-full"
              placeholder="Ej. Procedimiento de diagnóstico de fuente ATX en OptiPlex 7090"
              invalid={Boolean(formErrors.titulo)}
              aria-describedby={fieldDescribedBy('kb-titulo', formErrors.titulo, true)}
            />
          </SupportFormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SupportFormField
              id="kb-categoria"
              label="Categoría"
              required
              error={formErrors.categoria}
            >
              <Dropdown
                inputId="kb-categoria"
                value={formCategoria}
                options={CATEGORIA_META}
                optionLabel="label"
                optionValue="value"
                onChange={(e) => {
                  const next = (e.value as KnowledgeCategory | null) ?? null;
                  setFormCategoria(next);
                  if (touched.categoria) {
                    setFormErrors((prev) => ({
                      ...prev,
                      categoria: validateField('categoria', { ...currentFormVals(), categoria: next })
                    }));
                  }
                }}
                onBlur={() => handleFieldBlur('categoria')}
                disabled={submitting}
                className="w-full"
                invalid={Boolean(formErrors.categoria)}
                aria-describedby={fieldDescribedBy('kb-categoria', formErrors.categoria)}
              />
            </SupportFormField>

            <SupportFormField
              id="kb-equipo"
              label="Equipo o sistema relacionado"
              required
              error={formErrors.equipoRelacionado}
            >
              <InputText
                id="kb-equipo"
                value={equipoRelacionado}
                onChange={(e) => {
                  const next = e.target.value;
                  setEquipoRelacionado(next);
                  if (touched.equipoRelacionado) {
                    setFormErrors((prev) => ({
                      ...prev,
                      equipoRelacionado: validateField('equipoRelacionado', {
                        ...currentFormVals(),
                        equipoRelacionado: next
                      })
                    }));
                  }
                }}
                onBlur={() => handleFieldBlur('equipoRelacionado')}
                disabled={submitting}
                className="w-full"
                placeholder="Ej. Workstation Dell OptiPlex 7090"
                invalid={Boolean(formErrors.equipoRelacionado)}
                aria-describedby={fieldDescribedBy('kb-equipo', formErrors.equipoRelacionado)}
              />
            </SupportFormField>
          </div>

          <SupportFormField
            id="kb-tags"
            label="Etiquetas (opcional)"
            help="Escribe una etiqueta y presiona Enter para agregarla."
          >
            <Chips
              inputId="kb-tags"
              value={tags}
              onChange={(e) => setTags(e.value ?? [])}
              disabled={submitting}
              className="w-full"
              placeholder="Ej. dell, fuente, post"
            />
          </SupportFormField>

          <SupportFormField
            id="kb-contenido"
            label="Contenido en Markdown"
            required
            error={formErrors.contenidoMarkdown}
            help="Mínimo 50 caracteres. Soporta ## encabezados, listas (- / 1.), **negrita**, `código` y bloques ```."
          >
            <InputTextarea
              id="kb-contenido"
              value={contenidoMarkdown}
              onChange={(e) => {
                const next = e.target.value;
                setContenidoMarkdown(next);
                if (touched.contenidoMarkdown) {
                  setFormErrors((prev) => ({
                    ...prev,
                    contenidoMarkdown: validateField('contenidoMarkdown', {
                      ...currentFormVals(),
                      contenidoMarkdown: next
                    })
                  }));
                }
              }}
              onBlur={() => handleFieldBlur('contenidoMarkdown')}
              rows={8}
              disabled={submitting}
              className="w-full font-mono text-xs"
              placeholder={'## Diagnóstico inicial\n1. Verificar tensión de entrada.\n2. Ejecutar prueba BIST.'}
              invalid={Boolean(formErrors.contenidoMarkdown)}
              aria-describedby={fieldDescribedBy('kb-contenido', formErrors.contenidoMarkdown, true)}
            />
          </SupportFormField>
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          setCreateOpen(false);
          resetCreateForm();
        }}
      />
    </PageShell>
  );
}
