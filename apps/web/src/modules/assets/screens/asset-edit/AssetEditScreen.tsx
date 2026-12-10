'use client';
import { primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageFormContainer, PageShell } from '@/shared/components/layout/PageShell';

/**
 * SCR-010 · /activos/[id]/editar — Edición de activo con concurrencia optimista.
 * RF-009, RF-011, RF-012, RF-013, RF-039 · CU-ACT-09, CU-ACT-11..13, CU-SEG-39.
 *
 *  CMP-001 EditHeaderAndVersionBanner  → BreadCrumb + Tag "Versión v{n}" + Message DE_BAJA (INV-ACT-01)
 *  CMP-002 ImmutableIdentitySection    → ImmutableIdentitySection (codigo_institucional / id readOnly)
 *  CMP-003 CategoryAndTechEditCard     → CategoryField + DescriptiveFields + DynamicSpecsFields
 *  CMP-004 LocationEditCard            → LocationFields (cascada sala → puesto)
 *  CMP-005 OptimisticSaveBar           → FormActionBar (PATCH solo con campos cambiados + If-Match)
 *  CMP-006 Conflict412ResolutionDialog → Conflict412Dialog
 *  CMP-007 EditStatesFeedback          → AssetFormSkeleton, Message 403/404 + volver, Toast sticky, guard
 *
 * Estados: Ideal · Loading (Skeleton Form) · Empty (no aplica: 404 ASSET_NOT_FOUND)
 * · Error (403/404 Message; 412 diálogo; 422/red Toast sticky con traceId, formulario intacto)
 * · Overflow (valores largos truncados con title en la tabla de conflicto y campos de solo lectura).
 */
import { useParams, useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Divider } from 'primereact/divider';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import { Toast } from 'primereact/toast';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { describeError, isAdapterError, type AdapterError } from '../../adapters/adapter-core';
import {
  assetsAdapter,
  type ActivoDetalleDTO,
  type CategoriaDTO,
  type ConflictoVersionDetalle,
  type LaboratorioDTO
} from '../../adapters/assets.adapter';
import { AssetStateTags } from '../../components/AssetStateTags';
import { puedeEditar } from '../../lib/asset-state';
import {
  ACTION_BUTTON_CLASS,
  AssetFormSkeleton,
  CategoryField,
  DescriptiveFields,
  DynamicSpecsFields,
  FIELD_LABEL,
  FormActionBar,
  GRID_2,
  LocationFields,
  SectionCard,
  camposCambiados,
  focusFirstError,
  fromActivo,
  specsCambiadas,
  toPatch,
  useAssetCatalogs,
  useAssetForm,
  useGuardedNavigation,
  type AssetFormValues,
  type EditableField,
  type SpecValues
} from '../asset-form';
import { Conflict412Dialog, type ConflictRow } from './Conflict412Dialog';
import { ImmutableIdentitySection } from './ImmutableIdentitySection';

interface ActivoState {
  loading: boolean;
  data: ActivoDetalleDTO | null;
  error: unknown;
}

function BlockingMessage({
  severity,
  title,
  detail,
  actionLabel,
  onAction,
  secondary
}: {
  severity: 'error' | 'warn';
  title: string;
  detail: string;
  actionLabel: string;
  onAction: () => void;
  secondary?: ReactNode;
}) {
  return (
    <Message
      severity={severity}
      className="w-full justify-start"
      content={
        <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <span>
            <strong>{title}</strong> {detail}
          </span>
          <div className="flex flex-col gap-2 md:flex-row">
            {secondary}
            <Button type="button" label={actionLabel} icon={primeIcon('pi pi-arrow-left')} outlined onClick={onAction} className="min-h-11" />
          </div>
        </div>
      }
    />
  );
}

export function AssetEditScreen() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const router = useRouter();
  const catalogos = useAssetCatalogs();
  const [token, setToken] = useState(0);
  const [activo, setActivo] = useState<ActivoState>({ loading: true, data: null, error: null });

  useEffect(() => {
    if (!id) return;
    const ac = new AbortController();
    setActivo({ loading: true, data: null, error: null });
    assetsAdapter
      .obtenerActivo(id, { signal: ac.signal })
      .then((data) => !ac.signal.aborted && setActivo({ loading: false, data, error: null }))
      .catch((error: unknown) => {
        if (!ac.signal.aborted) setActivo({ loading: false, data: null, error });
      });
    return () => ac.abort();
  }, [id, token]);

  const crumbs = [
    { label: 'Inventario', href: '/activos' },
    { label: activo.data?.codigo_institucional ?? 'Activo', href: `/activos/${id}` },
    { label: 'Editar' }
  ];
  const go = (href: string) => router.push(href);

  let body: ReactNode;
  if (catalogos.loading || activo.loading) {
    body = <AssetFormSkeleton cards={3} />;
  } else if (activo.error) {
    const info = describeError(activo.error);
    const status = isAdapterError(activo.error) ? activo.error.status : 0;
    const trace = info.traceId ? ` · traceId ${info.traceId}` : '';
    body =
      status === 404 || status === 403 ? (
        <BlockingMessage
          severity={status === 404 ? 'warn' : 'error'}
          title={status === 404 ? 'Error 404 · Activo no encontrado.' : 'Error 403 · Acceso denegado.'}
          detail={`${info.detail}${trace}`}
          actionLabel="Volver al inventario"
          onAction={() => go('/activos')}
        />
      ) : (
        <Message
          severity="error"
          className="w-full justify-start"
          content={
            <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <span>
                <strong>{info.summary}.</strong> No se pudo cargar el activo. {info.detail}
                {trace}
              </span>
              <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} onClick={() => setToken((t) => t + 1)} className="min-h-11" />
            </div>
          }
        />
      );
  } else if (catalogos.error) {
    const info = describeError(catalogos.error);
    body = (
      <Message
        severity="error"
        className="w-full justify-start"
        content={
          <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <span>
              <strong>{info.summary}.</strong> No se pudieron cargar los catálogos. {info.detail}
              {info.traceId ? ` · traceId ${info.traceId}` : ''}
            </span>
            <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} onClick={catalogos.retry} className="min-h-11" />
          </div>
        }
      />
    );
  } else if (!puedeEditar(catalogos.sesion?.rol)) {
    body = (
      <BlockingMessage
        severity="error"
        title="Error 403 · Acceso denegado."
        detail="Tu rol no puede editar activos: solo ADMIN y RESPONSABLE_LAB."
        actionLabel="Volver a la ficha"
        onAction={() => go(`/activos/${id}`)}
      />
    );
  } else if (activo.data) {
    return (
      <>
        <AssetEditForm
          key={activo.data.id}
          activo={activo.data}
          categorias={catalogos.categorias}
          laboratorios={catalogos.laboratorios}
        />
        <ConfirmDialog />
      </>
    );
  }

  return (
    <PageShell>
      <PageHeader
        crumbs={crumbs}
        onNavigate={go}
        title={activo.data?.codigo_institucional ? `Editar activo ${activo.data.codigo_institucional}` : 'Editar activo'}
      />
      <PageFormContainer>{body}</PageFormContainer>
      <ConfirmDialog />
    </PageShell>
  );
}

interface ConflictState {
  actual: ActivoDetalleDTO;
  visible: boolean;
}

function AssetEditForm({
  activo,
  categorias,
  laboratorios
}: {
  activo: ActivoDetalleDTO;
  categorias: CategoriaDTO[];
  laboratorios: LaboratorioDTO[];
}) {
  const toast = useRef<Toast>(null);
  const initial = useMemo(() => fromActivo(activo), [activo]);
  const form = useAssetForm({
    mode: 'edit',
    categorias,
    laboratorios,
    initialValues: initial.values,
    initialSpecs: initial.specs
  });

  /** Activo según la última respuesta del servidor; `version` = ETag enviado en If-Match. */
  const [servidor, setServidor] = useState<ActivoDetalleDTO>(activo);
  const version = servidor.version;
  const isDeBaja = servidor.situacion_patrimonial === 'DE_BAJA';
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  const navigate = useGuardedNavigation(form.isDirty);
  const fichaHref = `/activos/${activo.id}`;
  const crumbs = [
    { label: 'Inventario', href: '/activos' },
    { label: servidor.codigo_institucional, href: fichaHref },
    { label: 'Editar' }
  ];
  const bloqueado = isDeBaja || submitting;

  /* ----------------------------- Conflicto 412 ----------------------------- */

  const labLabel = (labId: string | null) => {
    const l = laboratorios.find((x) => x.id === labId);
    return l ? `${l.codigo_sala} — ${l.nombre_lab}` : labId ? labId : '—';
  };
  const display = (k: EditableField, v: AssetFormValues, puestoCodigo: string | null): string => {
    switch (k) {
      case 'categoria':
        return categorias.find((c) => c.codigo === v.categoria)?.nombre ?? v.categoria ?? '—';
      case 'laboratorio_id':
        return labLabel(v.laboratorio_id);
      case 'puesto_id':
        return v.puesto_id ? (puestoCodigo ?? v.puesto_id) : 'Sin puesto';
      case 'numero_serie':
        return v.numero_serie.trim() || 'Sin serie';
      default:
        return v[k].trim() || '—';
    }
  };
  const specDisplay = (clave: string, specs: SpecValues): string => {
    const attr = form.cascada.esquema?.atributos.find((a) => a.clave === clave);
    const v = specs[clave];
    if (v === null || v === undefined || v === '') return '—';
    return attr?.unidad ? `${v} ${attr.unidad}` : String(v);
  };

  const conflictData = useMemo(() => {
    if (!conflict) return { rows: [] as ConflictRow[], otros: [] as string[] };
    const srv = fromActivo(conflict.actual);
    const base = form.baseline;
    const esquema = form.cascada.esquema;
    const mios = camposCambiados(base.values, form.values);
    const miosSpecs = specsCambiadas(base.specs, form.specs, esquema);
    const miPuesto = form.cascada.puestos.find((p) => p.id === form.values.puesto_id)?.codigo_puesto ?? null;
    const rows: ConflictRow[] = [
      ...mios.map((k) => {
        const tu = display(k, form.values, miPuesto);
        const servidorTxt = display(k, srv.values, conflict.actual.codigo_puesto);
        return { campo: FIELD_LABEL[k], tuCambio: tu, servidor: servidorTxt, coincide: tu === servidorTxt };
      }),
      ...miosSpecs.map((clave) => {
        const etiqueta = esquema?.atributos.find((a) => a.clave === clave)?.etiqueta ?? clave;
        const tu = specDisplay(clave, form.specs);
        const servidorTxt = specDisplay(clave, srv.specs);
        return { campo: `Ficha técnica · ${etiqueta}`, tuCambio: tu, servidor: servidorTxt, coincide: tu === servidorTxt };
      })
    ];
    const otros = camposCambiados(base.values, srv.values)
      .filter((k) => !mios.includes(k))
      .map((k) => FIELD_LABEL[k]);
    if (specsCambiadas(base.specs, srv.specs, esquema).some((k) => !miosSpecs.includes(k))) otros.push('ficha técnica');
    return { rows, otros };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- display/specDisplay derivan de los mismos datos
  }, [conflict, form.baseline, form.values, form.specs, form.cascada.esquema, form.cascada.puestos]);

  const reaplicar = () => {
    if (!conflict) return;
    const actual = conflict.actual;
    const srv = fromActivo(actual);
    const esquema = form.cascada.esquema;
    const mios = camposCambiados(form.baseline.values, form.values);
    const miosSpecs = specsCambiadas(form.baseline.specs, form.specs, esquema);
    const nextValues: AssetFormValues = { ...srv.values };
    for (const k of mios) (nextValues[k] as AssetFormValues[typeof k]) = form.values[k];
    const nextSpecs: SpecValues = { ...srv.specs };
    for (const k of miosSpecs) nextSpecs[k] = form.specs[k] ?? null;
    form.resetTo(nextValues, nextSpecs, srv);
    setServidor(actual);
    setConflict(null);
    toast.current?.show({
      severity: 'info',
      summary: `Base actualizada a v${actual.version}`,
      detail: 'Tus cambios se reaplicaron sobre la versión vigente. Revísalos y pulsa "Guardar Cambios".',
      life: 6000
    });
  };

  const descartar = () => {
    if (!conflict) return;
    const actual = conflict.actual;
    confirmDialog({
      header: 'Descartar tus cambios',
      message: `Se cargará la versión v${actual.version} del servidor y se perderán tus cambios no guardados.`,
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar mis cambios',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        const srv = fromActivo(actual);
        form.resetTo(srv.values, srv.specs);
        setServidor(actual);
        setConflict(null);
        toast.current?.show({ severity: 'info', summary: `Versión v${actual.version} cargada`, detail: 'Se descartaron tus cambios.', life: 4500 });
      }
    });
  };

  /* -------------------------------- Guardar -------------------------------- */

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || !form.isDirty || isDeBaja) return;
    if (!form.validateAll()) {
      toast.current?.show({ severity: 'warn', summary: 'Revisa el formulario', detail: 'Hay campos con errores.', life: 4500 });
      focusFirstError();
      return;
    }
    const patch = toPatch(form.baseline.values, form.baseline.specs, form.values, form.specs, form.cascada.esquema);
    if (Object.keys(patch).length === 0) {
      toast.current?.show({ severity: 'info', summary: 'Sin cambios', detail: 'No hay cambios efectivos que guardar.', life: 4500 });
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const updated = await assetsAdapter.actualizarActivo(activo.id, patch, { ifMatch: version });
      const next = fromActivo(updated);
      form.resetTo(next.values, next.specs);
      setServidor(updated);
      setConflict(null);
      toast.current?.show({
        severity: 'success',
        summary: 'Cambios guardados',
        detail: `${updated.codigo_institucional} quedó en la versión v${updated.version}.`,
        life: 4500
      });
    } catch (error) {
      const info = describeError(error);
      const trace = info.traceId ? ` · traceId ${info.traceId}` : '';
      if (isAdapterError(error) && error.status === 412) {
        const detail = (error as AdapterError<ConflictoVersionDetalle>).detail;
        if (detail?.actual) {
          setConflict({ actual: detail.actual, visible: true });
        } else {
          toast.current?.show({ severity: 'error', summary: 'Error 412', detail: `${info.detail}${trace}`, sticky: true });
        }
      } else if (isAdapterError(error) && error.status === 409 && error.field) {
        const field = error.field as keyof AssetFormValues;
        if (field in form.values) form.setServerError(field, error.message);
        toast.current?.show({ severity: 'error', summary: `Conflicto 409 · ${error.code}`, detail: `${error.message}${trace}`, sticky: true });
        focusFirstError();
      } else {
        toast.current?.show({
          severity: 'error',
          summary: info.summary,
          detail: `${info.detail} Tus cambios se conservaron en el formulario.${trace}`,
          sticky: true
        });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" />
      <form noValidate onSubmit={onSubmit} data-asset-form className="flex flex-col gap-6" aria-busy={submitting}>
        {/* CMP-001 */}
        <PageHeader
          crumbs={crumbs}
          onNavigate={navigate}
          title={`Editar activo ${servidor.codigo_institucional}`}
          badges={
            <Tag
              value={`Versión v${version}`}
              severity="info"
              icon={primeIcon('pi pi-shield')}
              aria-label={`Versión de concurrencia ${version}, enviada como If-Match`}
            />
          }
        >
          <AssetStateTags
            condicion_tecnica={servidor.condicion_tecnica}
            disponibilidad={servidor.disponibilidad}
            situacion_patrimonial={servidor.situacion_patrimonial}
            showAxis
          />
          {isDeBaja ? (
            <Message
              severity="warn"
              className="w-full justify-start"
              text="Activo DE_BAJA: la edición está bloqueada (INV-ACT-01). La baja patrimonial es terminal."
            />
          ) : null}
          {conflict && !conflict.visible ? (
            <Message
              severity="warn"
              className="w-full justify-start"
              content={
                <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
                  <span>
                    Conflicto pendiente: el servidor tiene la versión v{conflict.actual.version}. Si guardas sin resolverlo, se
                    volverá a rechazar.
                  </span>
                  <Button
                    type="button"
                    label="Ver conflicto"
                    icon={primeIcon('pi pi-eye')}
                    text
                    size="small"
                    onClick={() => setConflict({ ...conflict, visible: true })}
                  />
                </div>
              }
            />
          ) : null}
        </PageHeader>

        <PageFormContainer>
        {/* CMP-002 */}
        <ImmutableIdentitySection id={activo.id} codigo={servidor.codigo_institucional} />

        {/* CMP-003 */}
        <SectionCard
          id="asset-categoria-tecnica"
          title="Categoría y datos técnicos"
          subtitle="Taxonomía oficial, serie normalizada y ficha técnica."
        >
          <div className="flex flex-col gap-4">
            <div className={GRID_2}>
              <CategoryField form={form} categorias={categorias} disabled={bloqueado} />
            </div>
            <DescriptiveFields form={form} disabled={bloqueado} />
            <Divider align="left" className="my-0">
              <span className="text-sm font-semibold text-foreground">Especificaciones técnicas</span>
            </Divider>
            <DynamicSpecsFields form={form} disabled={bloqueado} />
          </div>
        </SectionCard>

        {/* CMP-004 */}
        <SectionCard id="asset-ubicacion" title="Ubicación física" subtitle="Reasignación de sala y puesto.">
          <LocationFields form={form} laboratorios={laboratorios} disabled={bloqueado} />
        </SectionCard>

        {/* CMP-005 */}
        <FormActionBar>
          <Button
            type="submit"
            label="Guardar Cambios"
            icon={primeIcon('pi pi-save')}
            loading={submitting}
            disabled={!form.isDirty || submitting || isDeBaja}
            className={ACTION_BUTTON_CLASS}
          />
          <Button
            type="button"
            label="Volver a la ficha"
            icon={primeIcon('pi pi-arrow-left')}
            severity="secondary"
            outlined
            onClick={() => navigate(fichaHref)}
            disabled={submitting}
            className={ACTION_BUTTON_CLASS}
          />
          <span className="text-sm text-muted-foreground" aria-live="polite">
            {isDeBaja ? 'Edición bloqueada.' : form.isDirty ? 'Tienes cambios sin guardar.' : 'Sin cambios pendientes.'}
          </span>
        </FormActionBar>
        </PageFormContainer>
      </form>

      {/* CMP-006 */}
      <Conflict412Dialog
        visible={Boolean(conflict?.visible)}
        serverVersion={conflict?.actual.version ?? version}
        rows={conflictData.rows}
        otrosCambios={conflictData.otros}
        onReapply={reaplicar}
        onDiscard={descartar}
        onKeepReviewing={() => conflict && setConflict({ ...conflict, visible: false })}
      />
    </PageShell>
  );
}
