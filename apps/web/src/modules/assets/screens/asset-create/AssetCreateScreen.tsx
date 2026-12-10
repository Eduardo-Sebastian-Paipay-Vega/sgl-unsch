'use client';
import { primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageFormContainer, PageShell } from '@/shared/components/layout/PageShell';

/**
 * SCR-008 · /activos/nuevo — Alta individual de activo TI / instrumental.
 * RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046 · CU-ACT-07..09, 11..13, 60, 46.
 *
 *  CMP-001 FormPageHeader            → BreadCrumb + Message info (UUID v4 asignado por el servidor)
 *  CMP-002 PatrimonialIdentityCard   → código institucional, SBN, marca, modelo, serie, fecha de adquisición
 *  CMP-003 CategoryAndTaxonomyCard   → CategoryField (asset-form)
 *  CMP-004 LocationTopologyCard      → LocationFields (asset-form, cascada sala → puesto)
 *  CMP-005 DynamicSpecsCard          → DynamicSpecsFields (asset-form, EsquemaAtributosDTO)
 *  CMP-006 AttachmentsAndWarrantyCard→ AttachmentsSection
 *  CMP-007 FormSubmitBarAndQrModal   → FormActionBar + QrLabelDialog
 *  CMP-008 FormStatesFeedback        → AssetFormSkeleton, Message + Reintentar, Toast sticky, errores 409/422
 *
 * Estados: Ideal · Loading (Skeleton Form) · Empty (formulario en blanco; ficha técnica pendiente de sala)
 * · Error (catálogos: Message + Reintentar; envío: Toast sticky con traceId, datos preservados)
 * · Overflow (nombres largos truncados con title/Tooltip).
 */
import { useRouter } from 'next/navigation';
import { Button } from 'primereact/button';
import { Calendar } from 'primereact/calendar';
import { ConfirmDialog } from 'primereact/confirmdialog';
import { InputText } from 'primereact/inputtext';
import { Message } from 'primereact/message';
import { Toast } from 'primereact/toast';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { createIdempotencyKey, describeError, isAdapterError } from '../../adapters/adapter-core';
import {
  assetsAdapter,
  type CategoriaDTO,
  type CrearActivoResultado,
  type LaboratorioDTO,
  type QrEtiquetaDTO
} from '../../adapters/assets.adapter';
import { AssetStateTags } from '../../components/AssetStateTags';
import { puedeEditar } from '../../lib/asset-state';
import {
  ACTION_BUTTON_CLASS,
  AssetFormSkeleton,
  CategoryField,
  DescriptiveFields,
  DynamicSpecsFields,
  EMPTY_ASSET_FORM,
  FormActionBar,
  FormField,
  GRID_2,
  INPUT_CLASS,
  LocationFields,
  SectionCard,
  focusFirstError,
  startOfToday,
  toCrearPayload,
  useAssetCatalogs,
  useAssetForm,
  useGuardedNavigation,
  type AssetFormValues
} from '../asset-form';
import { AttachmentsSection, type AttachmentsHandle } from './AttachmentsSection';
import { QrLabelDialog, type QrState } from './QrLabelDialog';

const CRUMBS = [{ label: 'Inventario', href: '/activos' }, { label: 'Nuevo activo' }];

export function AssetCreateScreen() {
  const catalogos = useAssetCatalogs();
  const router = useRouter();

  if (catalogos.loading) {
    return (
      <PageShell>
        <PageHeader
          crumbs={CRUMBS}
          onNavigate={(href) => router.push(href)}
          title="Registrar nuevo activo"
          subtitle="Alta individual de un bien patrimonial de laboratorio. Los campos con * son obligatorios."
        />
        <PageFormContainer>
          <AssetFormSkeleton cards={5} />
        </PageFormContainer>
        <ConfirmDialog />
      </PageShell>
    );
  }

  if (catalogos.error) {
    const info = describeError(catalogos.error);
    return (
      <PageShell>
        <PageHeader
          crumbs={CRUMBS}
          onNavigate={(href) => router.push(href)}
          title="Registrar nuevo activo"
          subtitle="Alta individual de un bien patrimonial de laboratorio. Los campos con * son obligatorios."
        />
        <PageFormContainer>
          <Message
            severity="error"
            className="w-full justify-start"
            content={
              <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <span>
                  <strong>{info.summary}.</strong> No se pudieron cargar los catálogos del formulario. {info.detail}
                  {info.traceId ? ` · traceId ${info.traceId}` : ''}
                </span>
                <Button type="button" label="Reintentar" icon={primeIcon('pi pi-refresh')} onClick={catalogos.retry} className="min-h-11" />
              </div>
            }
          />
        </PageFormContainer>
        <ConfirmDialog />
      </PageShell>
    );
  }

  if (!puedeEditar(catalogos.sesion?.rol)) {
    return (
      <PageShell>
        <PageHeader
          crumbs={CRUMBS}
          onNavigate={(href) => router.push(href)}
          title="Registrar nuevo activo"
          subtitle="Alta individual de un bien patrimonial de laboratorio. Los campos con * son obligatorios."
        />
        <PageFormContainer>
          <Message
            severity="warn"
            className="w-full justify-start"
            content={
              <div className="flex w-full flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <span>
                  <strong>Error 403.</strong> Tu rol no puede registrar activos: solo ADMIN y RESPONSABLE_LAB.
                </span>
                <Button type="button" label="Volver al inventario" icon={primeIcon('pi pi-arrow-left')} outlined onClick={() => router.push('/activos')} className="min-h-11" />
              </div>
            }
          />
        </PageFormContainer>
        <ConfirmDialog />
      </PageShell>
    );
  }

  return (
    <>
      <AssetCreateForm categorias={catalogos.categorias} laboratorios={catalogos.laboratorios} />
      <ConfirmDialog />
    </>
  );
}

function imprimirEtiqueta(qr: QrEtiquetaDTO): boolean {
  const w = window.open('', '_blank', 'width=480,height=640');
  if (!w) return false;
  const doc = w.document;
  doc.title = `Etiqueta ${qr.codigo_institucional}`;
  const wrap = doc.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;font-family:sans-serif;padding:16px';
  const img = doc.createElement('img');
  img.alt = `Etiqueta QR del activo ${qr.codigo_institucional}`;
  img.style.width = '60mm';
  const code = doc.createElement('strong');
  code.textContent = qr.codigo_institucional;
  const url = doc.createElement('small');
  url.textContent = qr.url_publica;
  wrap.append(img, code, url);
  doc.body.append(wrap);
  img.onload = () => {
    w.focus();
    w.print();
  };
  img.src = qr.imagen_url;
  return true;
}

function AssetCreateForm({ categorias, laboratorios }: { categorias: CategoriaDTO[]; laboratorios: LaboratorioDTO[] }) {
  const router = useRouter();
  const toast = useRef<Toast>(null);
  const attachmentsRef = useRef<AttachmentsHandle>(null);
  const form = useAssetForm({ mode: 'create', categorias, laboratorios, initialValues: EMPTY_ASSET_FORM });

  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  /** Idempotency-Key del intento lógico en curso (se reutiliza tras error de red/5xx). */
  const idemKeyRef = useRef<string | null>(null);
  const [serverConflict, setServerConflict] = useState<string | null>(null);
  const [creado, setCreado] = useState<CrearActivoResultado | null>(null);
  const [qr, setQr] = useState<QrState>({ loading: false, data: null, error: null });
  const qrAbort = useRef<AbortController | null>(null);

  const isDirty = (form.isDirty || files.length > 0) && creado === null;
  const navigate = useGuardedNavigation(isDirty);

  useEffect(() => () => qrAbort.current?.abort(), []);

  const cargarQr = useCallback((id: string) => {
    qrAbort.current?.abort();
    const ac = new AbortController();
    qrAbort.current = ac;
    setQr({ loading: true, data: null, error: null });
    assetsAdapter
      .obtenerQr(id, { signal: ac.signal })
      .then((data) => !ac.signal.aborted && setQr({ loading: false, data, error: null }))
      .catch((error: unknown) => {
        if (!ac.signal.aborted) setQr({ loading: false, data: null, error });
      });
  }, []);

  const set = <K extends keyof AssetFormValues>(k: K, v: AssetFormValues[K]) => {
    if (serverConflict) setServerConflict(null);
    form.setField(k, v);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return; // anti double-submit
    if (!form.validateAll()) {
      toast.current?.show({ severity: 'warn', summary: 'Revisa el formulario', detail: 'Hay campos con errores o pendientes.', life: 4500 });
      focusFirstError();
      return;
    }
    const esquema = form.cascada.esquema;
    if (!esquema) {
      toast.current?.show({
        severity: 'error',
        summary: 'Ficha técnica no disponible',
        detail: 'Espera a que cargue el esquema técnico del laboratorio o reintenta su carga.',
        sticky: true
      });
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    idemKeyRef.current ??= createIdempotencyKey();
    try {
      const res = await assetsAdapter.crearActivo(toCrearPayload(form.values, form.specs, esquema, files), {
        idempotencyKey: idemKeyRef.current
      });
      idemKeyRef.current = null; // éxito: el próximo intento lógico usa otra clave
      form.commitBaseline();
      setCreado(res);
      cargarQr(res.id);
      toast.current?.show({ severity: 'success', summary: 'Activo registrado', detail: res.codigo_institucional, life: 4500 });
    } catch (error) {
      const info = describeError(error);
      const trace = info.traceId ? ` · traceId ${info.traceId}` : '';
      if (isAdapterError(error) && error.status === 409) {
        // Respuesta definitiva: el siguiente intento (con datos corregidos) usa una clave nueva.
        idemKeyRef.current = null;
        const field = error.field === 'numero_serie' ? 'numero_serie' : 'codigo_institucional';
        form.setServerError(field, error.message);
        setServerConflict(error.message);
        toast.current?.show({ severity: 'error', summary: `Conflicto 409 · ${error.code}`, detail: `${error.message}${trace}`, sticky: true });
        focusFirstError();
      } else if (isAdapterError(error) && error.status >= 400 && error.status < 500) {
        idemKeyRef.current = null;
        toast.current?.show({ severity: 'error', summary: info.summary, detail: `${info.detail}${trace}`, sticky: true });
      } else {
        // Red / 5xx: se conserva la Idempotency-Key para reintentar con seguridad.
        toast.current?.show({
          severity: 'error',
          summary: info.summary,
          detail: `${info.detail} Tus datos se conservaron; puedes reintentar sin riesgo de duplicar el alta.${trace}`,
          sticky: true
        });
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const registrarOtro = () => {
    qrAbort.current?.abort();
    form.resetTo(EMPTY_ASSET_FORM, {});
    setFiles([]);
    attachmentsRef.current?.clear();
    setServerConflict(null);
    setCreado(null);
    setQr({ loading: false, data: null, error: null });
    idemKeyRef.current = null;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    requestAnimationFrame(() => document.getElementById('asset-codigo')?.focus());
  };

  const onPrint = (data: QrEtiquetaDTO) => {
    if (!imprimirEtiqueta(data)) {
      toast.current?.show({
        severity: 'warn',
        summary: 'Ventana bloqueada',
        detail: 'Permite las ventanas emergentes para imprimir la etiqueta.',
        life: 4500
      });
    }
  };

  const hoy = startOfToday();

  return (
    <PageShell>
      <Toast ref={toast} position="top-right" />
      <form noValidate onSubmit={onSubmit} data-asset-form className="flex flex-col gap-6" aria-busy={submitting}>
        {/* CMP-001 */}
        <PageHeader
          crumbs={CRUMBS}
          onNavigate={navigate}
          title="Registrar nuevo activo"
          subtitle="Alta individual de un bien patrimonial de laboratorio. Los campos con * son obligatorios."
        >
          <Message
            severity="info"
            className="w-full justify-start"
            text="El identificador UUID v4 y el token QR se generan automáticamente en el servidor al registrar; no son editables."
          />
          <div className="flex flex-col gap-2 md:flex-row md:items-center">
            <span className="text-sm text-muted-foreground">Estado inicial asignado (no editable):</span>
            <AssetStateTags condicion_tecnica="OPERATIVO" disponibilidad="DISPONIBLE" situacion_patrimonial="ACTIVO" />
          </div>
        </PageHeader>

        <PageFormContainer>
        {/* CMP-002 */}
        <SectionCard id="asset-identidad" title="Datos patrimoniales" subtitle="Identidad del bien.">
          <div className="flex flex-col gap-4">
            <div className={GRID_2}>
              <FormField
                id="asset-codigo"
                label="Código institucional"
                required
                error={form.errorOf('codigo_institucional')}
                help="Letras A-Z, dígitos y guion (3 a 50). Es inmutable tras el alta (RN-ACT-08)."
              >
                {(a11y) => (
                  <InputText
                    {...a11y}
                    value={form.values.codigo_institucional}
                    keyfilter={/[A-Za-z0-9-]/}
                    maxLength={50}
                    autoComplete="off"
                    autoCapitalize="characters"
                    placeholder="Ej. UNSCH-IS-00125"
                    onChange={(e) => set('codigo_institucional', e.target.value.toUpperCase())}
                    onBlur={() => form.blur('codigo_institucional')}
                    invalid={a11y['aria-invalid']}
                    disabled={submitting}
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                )}
              </FormField>
              <FormField
                id="asset-sbn"
                label="Código patrimonial SBN"
                error={form.errorOf('codigo_patrimonial_sbn')}
                help="Opcional · 12 dígitos exactos."
              >
                {(a11y) => (
                  <InputText
                    {...a11y}
                    value={form.values.codigo_patrimonial_sbn}
                    keyfilter="int"
                    inputMode="numeric"
                    maxLength={12}
                    autoComplete="off"
                    placeholder="000000000000"
                    onChange={(e) => set('codigo_patrimonial_sbn', e.target.value.replace(/\D/g, ''))}
                    onBlur={() => form.blur('codigo_patrimonial_sbn')}
                    invalid={a11y['aria-invalid']}
                    disabled={submitting}
                    className={`${INPUT_CLASS} font-mono`}
                  />
                )}
              </FormField>
            </div>
            <DescriptiveFields form={{ ...form, setField: set }} disabled={submitting} />
            <div className={GRID_2}>
              <FormField
                id="asset-fecha"
                label="Fecha de adquisición"
                error={form.errorOf('fecha_adquisicion')}
                help="No puede ser posterior a hoy."
              >
                {(a11y) => (
                  <Calendar
                    inputId={a11y.id}
                    value={form.values.fecha_adquisicion}
                    onChange={(e) => set('fecha_adquisicion', (e.value as Date | null | undefined) ?? null)}
                    onBlur={() => form.blur('fecha_adquisicion')}
                    maxDate={hoy}
                    dateFormat="dd/mm/yy"
                    showIcon
                    showButtonBar
                    placeholder="dd/mm/aaaa"
                    invalid={a11y['aria-invalid']}
                    aria-invalid={a11y['aria-invalid']}
                    aria-describedby={a11y['aria-describedby']}
                    disabled={submitting}
                    className="w-full"
                    inputClassName={INPUT_CLASS}
                  />
                )}
              </FormField>
            </div>
          </div>
        </SectionCard>

        {/* CMP-003 */}
        <SectionCard id="asset-categoria-card" title="Categoría" subtitle="Clasificación taxonómica oficial.">
          <div className={GRID_2}>
            <CategoryField form={form} categorias={categorias} disabled={submitting} />
          </div>
        </SectionCard>

        {/* CMP-004 */}
        <SectionCard id="asset-ubicacion" title="Ubicación física" subtitle="Sala y puesto de trabajo.">
          <LocationFields form={form} laboratorios={laboratorios} disabled={submitting} />
        </SectionCard>

        {/* CMP-005 */}
        <SectionCard
          id="asset-specs"
          title="Especificaciones técnicas"
          subtitle="Atributos definidos por el esquema del tipo de laboratorio."
        >
          <DynamicSpecsFields form={form} disabled={submitting} />
        </SectionCard>

        {/* CMP-006 */}
        <AttachmentsSection ref={attachmentsRef} form={form} files={files} onFilesChange={setFiles} disabled={submitting} />

        {/* CMP-008: conflicto inline del servidor */}
        {serverConflict ? (
          <Message severity="error" className="w-full justify-start" text={`No se registró el activo: ${serverConflict}`} />
        ) : null}

        {/* CMP-007 */}
        <FormActionBar>
          <Button
            type="submit"
            label="Guardar y Registrar Activo"
            icon={primeIcon('pi pi-save')}
            loading={submitting}
            disabled={submitting}
            className={ACTION_BUTTON_CLASS}
          />
          <Button
            type="button"
            label="Cancelar"
            severity="secondary"
            outlined
            onClick={() => navigate('/activos')}
            disabled={submitting}
            className={ACTION_BUTTON_CLASS}
          />
        </FormActionBar>
        </PageFormContainer>
      </form>

      <QrLabelDialog
        creado={creado}
        qr={qr}
        onRetryQr={() => creado && cargarQr(creado.id)}
        onPrint={onPrint}
        onGoToDetail={() => creado && router.push(`/activos/${creado.id}`)}
        onRegisterAnother={registrarOtro}
      />
    </PageShell>
  );
}
