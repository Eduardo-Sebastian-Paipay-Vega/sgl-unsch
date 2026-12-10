'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Sidebar } from 'primereact/sidebar';
import { Dialog } from 'primereact/dialog';
import { Button } from 'primereact/button';
import { Dropdown } from 'primereact/dropdown';
import { InputText } from 'primereact/inputtext';
import { InputTextarea } from 'primereact/inputtextarea';
import { Checkbox } from 'primereact/checkbox';
import { InputSwitch } from 'primereact/inputswitch';
import { RadioButton } from 'primereact/radiobutton';
import { Message } from 'primereact/message';
import { Tag } from 'primereact/tag';
import type { Toast } from 'primereact/toast';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  ShieldCheck,
  Wrench
} from 'lucide-react';
import {
  SUPPORT_LABS,
  type SupportRole
} from '../../adapters/support-core';
import {
  EPP_CATALOGO,
  supportSstLoansAdapter,
  type DispositivoSstDTO,
  type HojaMsdsDTO,
  type TipoDispositivoSst,
  type VerificacionEppDTO
} from '../../adapters/support-sst-loans.adapter';
import {
  DiscardUnsavedDialog,
  SstEstadoTag,
  SupportFormField,
  fieldDescribedBy,
  showSupportErrorToast,
  showSupportSuccessToast
} from '../../shared/support-ui';
import { SgaPictogramBadge } from './SgaPictogramBadge';

/* ------------------------------ MsdsDetailDrawer ------------------------------ */

export function MsdsDetailDrawer({
  msds,
  visible,
  onHide
}: {
  msds: HojaMsdsDTO | null;
  visible: boolean;
  onHide: () => void;
}) {
  return (
    <Sidebar
      visible={visible}
      position="right"
      onHide={onHide}
      className="w-full sm:w-[32rem]"
      header={
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-brand-primary" aria-hidden="true" />
          <span className="font-heading text-lg font-bold text-brand-secondary">
            Ficha de Seguridad (MSDS)
          </span>
        </div>
      }
    >
      {msds ? (
        <div className="flex flex-col gap-5 pb-4">
          <div className="rounded-brand border border-gray-200 bg-accent-ivory p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-brand-primary">
                {msds.codigoSustancia} · {msds.formulaQuimica}
              </span>
              <Tag
                severity={msds.vigente ? 'success' : 'secondary'}
                value={msds.vigente ? `Vigente v${msds.version}` : `Histórico v${msds.version}`}
              />
            </div>
            <h2 className="mt-2 font-heading text-lg font-bold text-gray-900">
              {msds.nombreSustancia}
            </h2>
          </div>

          <section aria-labelledby="msds-sga-heading" className="flex flex-col gap-2">
            <h3 id="msds-sga-heading" className="text-sm font-semibold text-gray-900">
              Pictogramas de Peligro SGA
            </h3>
            <div className="flex flex-col gap-2">
              {msds.pictogramasSga.map((pic) => (
                <SgaPictogramBadge key={pic.codigo} pictograma={pic} showDescription />
              ))}
            </div>
          </section>

          <section aria-labelledby="msds-epp-heading" className="flex flex-col gap-2">
            <h3 id="msds-epp-heading" className="text-sm font-semibold text-gray-900">
              EPP Obligatorio para Manipulación
            </h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
              {msds.eppObligatorio.map((epp) => (
                <li key={epp}>{epp}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="msds-emerg-heading" className="flex flex-col gap-2">
            <h3 id="msds-emerg-heading" className="text-sm font-semibold text-gray-900">
              Instrucciones de Emergencia y Primeros Auxilios
            </h3>
            <Message
              severity="warn"
              className="w-full justify-start"
              text={msds.instruccionesEmergencia}
            />
          </section>

          <div className="flex flex-col gap-2 border-t border-gray-200 pt-4 sm:flex-row sm:justify-between">
            <a
              href={msds.documentoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-brand border border-brand-primary px-4 py-2 text-sm font-semibold text-brand-primary transition hover:bg-accent-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-light"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              <span>Abrir hoja MSDS en PDF</span>
            </a>
            <Button
              type="button"
              label="Cerrar"
              outlined
              severity="secondary"
              onClick={onHide}
              className="min-h-[44px]"
            />
          </div>
        </div>
      ) : null}
    </Sidebar>
  );
}

/* ------------------------------ VerificacionEppDialog ------------------------------ */

interface EppErrors {
  laboratorioId?: string;
  sesionReferencia?: string;
  eppExigido?: string;
}

export function VerificacionEppDialog({
  visible,
  onHide,
  onSaved,
  actor,
  toast
}: {
  visible: boolean;
  onHide: () => void;
  onSaved: (created: VerificacionEppDTO) => void;
  actor: { id: string; nombre: string; rol: SupportRole };
  toast: React.RefObject<Toast | null>;
}) {
  const [laboratorioId, setLaboratorioId] = useState<string>('');
  const [sesionReferencia, setSesionReferencia] = useState('');
  const [eppExigido, setEppExigido] = useState<string[]>([]);
  const [conformidadTotal, setConformidadTotal] = useState(true);
  const [observaciones, setObservaciones] = useState('');
  const [errors, setErrors] = useState<EppErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible) {
      setLaboratorioId('');
      setSesionReferencia('');
      setEppExigido([]);
      setConformidadTotal(true);
      setObservaciones('');
      setErrors({});
      setSubmitting(false);
      setConfirmDiscard(false);
    }
  }, [visible]);

  const isDirty = useMemo(
    () =>
      Boolean(
        laboratorioId ||
          sesionReferencia.trim() ||
          eppExigido.length > 0 ||
          !conformidadTotal ||
          observaciones.trim()
      ),
    [laboratorioId, sesionReferencia, eppExigido, conformidadTotal, observaciones]
  );

  const validateField = (field: keyof EppErrors, nextVal?: unknown): string | undefined => {
    if (field === 'laboratorioId') {
      const val = (nextVal as string | undefined) ?? laboratorioId;
      return val ? undefined : 'Seleccione el laboratorio verificado.';
    }
    if (field === 'sesionReferencia') {
      const val = ((nextVal as string | undefined) ?? sesionReferencia).trim();
      return val.length >= 4 ? undefined : 'Ingrese la sesión o práctica de referencia (mín. 4 caracteres).';
    }
    if (field === 'eppExigido') {
      const val = (nextVal as string[] | undefined) ?? eppExigido;
      return val.length > 0 ? undefined : 'Marque al menos un EPP exigido en la sesión.';
    }
    return undefined;
  };

  const handleToggleEpp = (item: string, checked: boolean) => {
    const next = checked ? [...eppExigido, item] : eppExigido.filter((i) => i !== item);
    setEppExigido(next);
    if (errors.eppExigido) {
      setErrors((prev) => ({ ...prev, eppExigido: validateField('eppExigido', next) }));
    }
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: EppErrors = {
      laboratorioId: validateField('laboratorioId'),
      sesionReferencia: validateField('sesionReferencia'),
      eppExigido: validateField('eppExigido')
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const created = await supportSstLoansAdapter.registrarVerificacionEpp(
        {
          laboratorioId,
          sesionReferencia,
          eppExigido,
          conformidadTotal,
          observaciones
        },
        actor
      );
      showSupportSuccessToast(
        toast,
        'Verificación EPP registrada',
        `${created.laboratorioCodigo} · ${created.sesionReferencia}`
      );
      onSaved(created);
      onHide();
    } catch (err) {
      showSupportErrorToast(toast, err, 'No se pudo registrar la verificación EPP');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header={
          <span className="inline-flex items-center gap-2 font-heading text-lg font-bold text-brand-secondary">
            <ShieldCheck className="h-5 w-5 text-brand-primary" aria-hidden="true" />
            <span>Registrar Verificación de EPP</span>
          </span>
        }
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[540px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="verificacion-epp-form"
              label="Guardar verificación"
              icon={<CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
            />
          </div>
        }
      >
        <form id="verificacion-epp-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <SupportFormField
            id="epp-lab"
            label="Laboratorio"
            required
            error={errors.laboratorioId}
          >
            <Dropdown
              inputId="epp-lab"
              value={laboratorioId}
              options={SUPPORT_LABS}
              optionLabel="nombre"
              optionValue="id"
              placeholder="Seleccione un laboratorio"
              onChange={(e) => {
                setLaboratorioId(e.value);
                if (errors.laboratorioId) {
                  setErrors((prev) => ({
                    ...prev,
                    laboratorioId: validateField('laboratorioId', e.value)
                  }));
                }
              }}
              onBlur={() =>
                setErrors((prev) => ({
                  ...prev,
                  laboratorioId: validateField('laboratorioId')
                }))
              }
              invalid={Boolean(errors.laboratorioId)}
              aria-describedby={fieldDescribedBy('epp-lab', errors.laboratorioId)}
              className="w-full"
            />
          </SupportFormField>

          <SupportFormField
            id="epp-sesion"
            label="Sesión / Práctica de laboratorio"
            required
            error={errors.sesionReferencia}
            help="Ejemplo: QU-302 · Titulación Ácido-Base (Grupo A)"
          >
            <InputText
              id="epp-sesion"
              value={sesionReferencia}
              placeholder="Código de curso y práctica"
              onChange={(e) => {
                setSesionReferencia(e.target.value);
                if (errors.sesionReferencia) {
                  setErrors((prev) => ({
                    ...prev,
                    sesionReferencia: validateField('sesionReferencia', e.target.value)
                  }));
                }
              }}
              onBlur={() =>
                setErrors((prev) => ({
                  ...prev,
                  sesionReferencia: validateField('sesionReferencia')
                }))
              }
              invalid={Boolean(errors.sesionReferencia)}
              aria-describedby={fieldDescribedBy('epp-sesion', errors.sesionReferencia, true)}
              className="w-full min-h-[44px] text-base md:text-sm"
            />
          </SupportFormField>

          <fieldset className="flex flex-col gap-2 rounded-brand border border-gray-200 p-3">
            <legend className="px-1 text-sm font-medium text-gray-800">
              EPP exigido en la sesión <span className="text-utility-error">*</span>
            </legend>
            <div className="flex flex-col gap-2.5">
              {EPP_CATALOGO.map((item, idx) => {
                const checkId = `epp-item-${idx}`;
                const checked = eppExigido.includes(item);
                return (
                  <div key={item} className="flex items-center gap-2.5">
                    <Checkbox
                      inputId={checkId}
                      checked={checked}
                      onChange={(e) => handleToggleEpp(item, Boolean(e.checked))}
                    />
                    <label htmlFor={checkId} className="cursor-pointer text-sm text-gray-800">
                      {item}
                    </label>
                  </div>
                );
              })}
            </div>
            {errors.eppExigido ? (
              <small className="text-utility-error" role="alert">
                {errors.eppExigido}
              </small>
            ) : null}
          </fieldset>

          <div className="flex items-center justify-between gap-3 rounded-brand border border-gray-200 bg-accent-ivory px-3 py-2.5">
            <div>
              <label htmlFor="epp-conformidad" className="text-sm font-medium text-gray-900">
                Conformidad total de ingreso
              </label>
              <p className="text-xs text-gray-600">
                Indica si todos los asistentes cumplieron el EPP obligatorio.
              </p>
            </div>
            <InputSwitch
              inputId="epp-conformidad"
              checked={conformidadTotal}
              onChange={(e) => setConformidadTotal(Boolean(e.value))}
            />
          </div>

          <SupportFormField
            id="epp-obs"
            label="Observaciones"
            help={!conformidadTotal ? 'Recomendado detallar las restricciones o incidencias de EPP.' : undefined}
          >
            <InputTextarea
              id="epp-obs"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              rows={3}
              autoResize
              placeholder="Detalles de la verificación al ingreso..."
              className="w-full text-base md:text-sm"
            />
          </SupportFormField>
        </form>
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}

/* ------------------------------ InspeccionDispositivoDialog ------------------------------ */

const CHECKLIST_BY_TIPO: Record<TipoDispositivoSst, string[]> = {
  EXTINTOR: [
    'Manómetro en zona verde de presión',
    'Precinto y pasador de seguridad intactos',
    'Etiqueta de carga vigente y señalización visible'
  ],
  DUCHA_EMERGENCIA: [
    'Válvula de accionamiento rápido operativa',
    'Caudal y presión de agua adecuados',
    'Acceso libre de obstáculos'
  ],
  LAVAOJOS: [
    'Tapas protectoras de boquillas limpias',
    'Flujo bilateral uniforme al accionar',
    'Señalización fotoluminiscente visible'
  ],
  BOTIQUIN: [
    'Insumos básicos completos (gasas, suero, antiséptico)',
    'Sin productos vencidos',
    'Gabinete limpio y accesible'
  ],
  DETECTOR_HUMO: [
    'LED indicador de estado parpadeando',
    'Cámara óptica libre de polvo',
    'Prueba funcional de alarma respondida'
  ],
  ALARMA: [
    'Pulsador manual sin daños físicos',
    'Señal sonora y estroboscópica verificada',
    'Respaldo de batería operativo'
  ]
};

export function InspeccionDispositivoDialog({
  visible,
  dispositivo,
  onHide,
  onSaved,
  actorRol,
  toast
}: {
  visible: boolean;
  dispositivo: DispositivoSstDTO | null;
  onHide: () => void;
  onSaved: (updated: DispositivoSstDTO) => void;
  actorRol: SupportRole;
  toast: React.RefObject<Toast | null>;
}) {
  const [checklist, setChecklist] = useState<Array<{ item: string; conforme: boolean }>>([]);
  const [resultado, setResultado] = useState<'CONFORME' | 'NO_CONFORME'>('CONFORME');
  const [observaciones, setObservaciones] = useState('');
  const [obsError, setObsError] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    if (visible && dispositivo) {
      const items = CHECKLIST_BY_TIPO[dispositivo.tipoDispositivo] ?? [
        'Integridad física del dispositivo',
        'Señalización y accesibilidad'
      ];
      setChecklist(items.map((item) => ({ item, conforme: true })));
      setResultado('CONFORME');
      setObservaciones('');
      setObsError(undefined);
      setSubmitting(false);
      setConfirmDiscard(false);
    }
  }, [visible, dispositivo]);

  const isDirty = useMemo(
    () =>
      Boolean(
        observaciones.trim() ||
          resultado === 'NO_CONFORME' ||
          checklist.some((c) => !c.conforme)
      ),
    [observaciones, resultado, checklist]
  );

  const validateObs = (nextObs?: string, nextRes?: 'CONFORME' | 'NO_CONFORME') => {
    const res = nextRes ?? resultado;
    const text = (nextObs ?? observaciones).trim();
    if (res === 'NO_CONFORME' && !text) {
      return 'Debe detallar las observaciones cuando el resultado es NO_CONFORME.';
    }
    return undefined;
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (isDirty) {
      setConfirmDiscard(true);
      return;
    }
    onHide();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispositivo) return;
    const err = validateObs();
    setObsError(err);
    if (err) return;

    setSubmitting(true);
    try {
      const updated = await supportSstLoansAdapter.registrarInspeccionDispositivo(
        {
          dispositivoId: dispositivo.id,
          checklistResultado: checklist,
          resultado,
          observaciones,
          version: dispositivo.version
        },
        { rol: actorRol }
      );
      showSupportSuccessToast(
        toast,
        'Inspección SST registrada',
        `${updated.codigoDispositivo} actualizado a ${updated.estadoOperativo}`
      );
      onSaved(updated);
      onHide();
    } catch (error) {
      showSupportErrorToast(toast, error, 'No se pudo registrar la inspección');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Dialog
        visible={visible}
        onHide={handleRequestClose}
        header={
          <span className="inline-flex items-center gap-2 font-heading text-lg font-bold text-brand-secondary">
            <Wrench className="h-5 w-5 text-brand-primary" aria-hidden="true" />
            <span>Registrar Inspección SST</span>
          </span>
        }
        modal
        dismissableMask={false}
        draggable={false}
        resizable={false}
        className="w-[94vw] max-w-[560px]"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&_.p-button]:min-h-[44px]">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={submitting}
              onClick={handleRequestClose}
            />
            <Button
              type="submit"
              form="inspeccion-sst-form"
              label="Registrar inspección"
              icon={<CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />}
              loading={submitting}
            />
          </div>
        }
      >
        {dispositivo ? (
          <form id="inspeccion-sst-form" onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            <div className="rounded-brand border border-gray-200 bg-accent-ivory p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-brand-primary">
                  {dispositivo.codigoDispositivo}
                </span>
                <SstEstadoTag estado={dispositivo.estadoOperativo} />
              </div>
              <p className="mt-1 text-xs text-gray-700">
                {dispositivo.laboratorioCodigo} · {dispositivo.ubicacionDetalle}
              </p>
            </div>

            <fieldset className="flex flex-col gap-2 rounded-brand border border-gray-200 p-3">
              <legend className="px-1 text-sm font-medium text-gray-800">
                Lista de verificación técnica
              </legend>
              <div className="flex flex-col gap-2.5">
                {checklist.map((row, idx) => {
                  const switchId = `sst-check-${idx}`;
                  return (
                    <div
                      key={row.item}
                      className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-b-0 last:pb-0"
                    >
                      <label htmlFor={switchId} className="text-sm text-gray-800">
                        {row.item}
                      </label>
                      <InputSwitch
                        inputId={switchId}
                        checked={row.conforme}
                        onChange={(e) => {
                          const next = checklist.map((c, i) =>
                            i === idx ? { ...c, conforme: Boolean(e.value) } : c
                          );
                          setChecklist(next);
                          if (!e.value) {
                            setResultado('NO_CONFORME');
                          }
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-medium text-gray-800">
                Dictamen de inspección <span className="text-utility-error">*</span>
              </legend>
              <div className="flex flex-wrap gap-4 pt-1">
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="sst-res-conforme"
                    name="sstResultado"
                    value="CONFORME"
                    checked={resultado === 'CONFORME'}
                    onChange={() => {
                      setResultado('CONFORME');
                      setObsError(validateObs(observaciones, 'CONFORME'));
                    }}
                  />
                  <label htmlFor="sst-res-conforme" className="cursor-pointer text-sm text-gray-800">
                    CONFORME (Vigente)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioButton
                    inputId="sst-res-no-conforme"
                    name="sstResultado"
                    value="NO_CONFORME"
                    checked={resultado === 'NO_CONFORME'}
                    onChange={() => {
                      setResultado('NO_CONFORME');
                      if (obsError) {
                        setObsError(validateObs(observaciones, 'NO_CONFORME'));
                      }
                    }}
                  />
                  <label htmlFor="sst-res-no-conforme" className="cursor-pointer text-sm text-gray-800">
                    NO_CONFORME (Observado)
                  </label>
                </div>
              </div>
            </fieldset>

            <SupportFormField
              id="sst-inspeccion-obs"
              label="Observaciones de inspección"
              required={resultado === 'NO_CONFORME'}
              error={obsError}
              help={
                resultado === 'NO_CONFORME'
                  ? 'Obligatorio describir la falla, faltante o acción correctiva requerida.'
                  : 'Opcional si el dispositivo se encuentra conforme.'
              }
            >
              <InputTextarea
                id="sst-inspeccion-obs"
                value={observaciones}
                onChange={(e) => {
                  setObservaciones(e.target.value);
                  if (obsError) {
                    setObsError(validateObs(e.target.value, resultado));
                  }
                }}
                onBlur={() => setObsError(validateObs())}
                invalid={Boolean(obsError)}
                aria-describedby={fieldDescribedBy('sst-inspeccion-obs', obsError, true)}
                rows={3}
                autoResize
                placeholder="Detalle hallazgos, presión de manómetro o reposición..."
                className="w-full text-base md:text-sm"
              />
            </SupportFormField>
          </form>
        ) : null}
      </Dialog>

      <DiscardUnsavedDialog
        visible={confirmDiscard}
        onKeepEditing={() => setConfirmDiscard(false)}
        onDiscard={() => {
          setConfirmDiscard(false);
          onHide();
        }}
      />
    </>
  );
}
