'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageShell } from '@/shared/components/layout/PageShell';
import { useRouter, useSearchParams } from 'next/navigation';
import { TabView, TabPanel, type TabViewTabChangeEvent } from 'primereact/tabview';
import { Toolbar } from 'primereact/toolbar';
import { InputText } from 'primereact/inputtext';
import { FloatLabel } from 'primereact/floatlabel';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { RadioButton, type RadioButtonChangeEvent } from 'primereact/radiobutton';
import { InputNumber, type InputNumberValueChangeEvent } from 'primereact/inputnumber';
import { Calendar } from 'primereact/calendar';
import { Checkbox, type CheckboxChangeEvent } from 'primereact/checkbox';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { Toast } from 'primereact/toast';
import { Message } from 'primereact/message';
import { Tooltip } from 'primereact/tooltip';
import {
  identityAdapter,
  IdentityAdapterError,
  type CustodioDesignacionDTO,
  type EscuelaDTO,
  type FacultadDTO,
  type IdentityUiSimulationMode,
  type LaboratorioDTO,
  type TipoAmbienteCode,
  type UsuarioRbacDTO
} from '@/modules/identity/adapters/identity.adapter';

type OrgTabKey = 'facultades' | 'escuelas' | 'laboratorios' | 'custodios';

const TAB_KEYS: ReadonlyArray<OrgTabKey> = [
  'facultades',
  'escuelas',
  'laboratorios',
  'custodios'
];

/**
 * SCR-004 (`/organizacion`) — Estructura Organizacional (Facultades, Escuelas, Salas y Custodios).
 * RF-003, RF-004, RF-005, RF-006 · CU-ORG-03..06 · Exclusivo ADMIN.
 * Implementa CMP-001..CMP-006 de `docs/frontend/pantallas/organizacion/01_frontend.md`:
 * - BreadCrumb + TabView sincronizado con `?tab=` + único Button primario contextual
 * - Toolbar de filtros con debounce 300ms y cascada Facultad -> Escuela
 * - DataTable + Column + Paginator con cabecera fija y columna de acciones frozen derecha
 * - Dialog con dismissableMask={false}, RadioButton para tipo_ambiente haciendo cumplir DEPOSITO = 0 (RN-ORG-09),
 *   codigo_sala inmutable en edición (RN-ORG-05), cabecera If-Match y protección isDirty (Unsaved Changes Guard)
 * - ConfirmDialog con verbo específico ("Cesar Custodio")
 * - 5 estados UI (Ideal, Loading/Skeleton 5x6, Empty first-use y no-results, Error con Reintentar, Overflow con Tooltip)
 */
function OrganizacionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toastRef = useRef<Toast>(null);

  const tabParam = (searchParams.get('tab') ?? 'laboratorios').toLowerCase() as OrgTabKey;
  const initialTabIndex = Math.max(0, TAB_KEYS.indexOf(tabParam));

  const [activeTabIndex, setActiveTabIndex] = useState<number>(
    initialTabIndex >= 0 ? initialTabIndex : 2
  );
  const activeTabKey: OrgTabKey = TAB_KEYS[activeTabIndex] ?? 'laboratorios';

  const [uiMode, setUiMode] = useState<IdentityUiSimulationMode>('ideal');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ message: string; traceId: string } | null>(null);

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [facultadFilterId, setFacultadFilterId] = useState<string | null>(null);
  const [escuelaFilterId, setEscuelaFilterId] = useState<string | null>(null);

  const [facultades, setFacultades] = useState<FacultadDTO[]>([]);
  const [escuelas, setEscuelas] = useState<EscuelaDTO[]>([]);
  const [laboratorios, setLaboratorios] = useState<LaboratorioDTO[]>([]);
  const [custodios, setCustodios] = useState<CustodioDesignacionDTO[]>([]);
  const [operadoresElegibles, setOperadoresElegibles] = useState<UsuarioRbacDTO[]>([]);

  // Catálogos maestros sin filtrar para selects en cascada y modales
  const [allFacultades, setAllFacultades] = useState<FacultadDTO[]>([]);
  const [allEscuelas, setAllEscuelas] = useState<EscuelaDTO[]>([]);
  const [allLaboratorios, setAllLaboratorios] = useState<LaboratorioDTO[]>([]);

  const [first, setFirst] = useState<number>(0);
  const [rows, setRows] = useState<number>(15);

  // Estado del Dialog modal (CMP-004)
  const [dialogVisible, setDialogVisible] = useState<boolean>(false);
  const [dialogEntityKind, setDialogEntityKind] = useState<OrgTabKey>('laboratorios');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [editingVersion, setEditingVersion] = useState<number | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [lastOpenedRowId, setLastOpenedRowId] = useState<string | null>(null);

  // Campos del formulario modal (Facultad / Escuela / Laboratorio / Custodio)
  const [formCodigo, setFormCodigo] = useState<string>('');
  const [formNombre, setFormNombre] = useState<string>('');
  const [formFacultadId, setFormFacultadId] = useState<string>('');
  const [formEscuelaId, setFormEscuelaId] = useState<string>('');
  const [formPabellon, setFormPabellon] = useState<string>('');
  const [formPiso, setFormPiso] = useState<string>('Piso 1');
  const [formTipoAmbiente, setFormTipoAmbiente] = useState<TipoAmbienteCode>('LABORATORIO');
  const [formCapacidad, setFormCapacidad] = useState<number>(30);
  const [formMultidisciplinario, setFormMultidisciplinario] = useState<boolean>(false);
  const [formActivo, setFormActivo] = useState<boolean>(true);

  // Campos de designación de Custodio (RF-006)
  const [formCustodioLabId, setFormCustodioLabId] = useState<string>('');
  const [formCustodioUserId, setFormCustodioUserId] = useState<string>('');
  const [formDocumentoDesignacion, setFormDocumentoDesignacion] = useState<string>('');
  const [formFechaInicio, setFormFechaInicio] = useState<Date | null>(new Date());
  const [formEsPrincipal, setFormEsPrincipal] = useState<boolean>(true);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [dialogAlert, setDialogAlert] = useState<string | null>(null);

  // Sincronizar cambio en query param ?tab=
  useEffect(() => {
    const idx = TAB_KEYS.indexOf(tabParam);
    if (idx !== -1 && idx !== activeTabIndex) {
      setActiveTabIndex(idx);
      setFirst(0);
    }
  }, [tabParam, activeTabIndex]);

  // Debounce 300ms para buscador
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setFirst(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Protección Unsaved Changes Guard ante recarga de navegador si isDirty === true
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dialogVisible && isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dialogVisible, isDirty]);

  const cargarEstructura = useCallback(
    async (modeOverride?: IdentityUiSimulationMode) => {
      const activeMode = modeOverride ?? uiMode;
      if (activeMode === 'loading') {
        setIsLoading(true);
        setErrorState(null);
        return;
      }

      setIsLoading(true);
      setErrorState(null);

      try {
        const [filteredRes, catalogRes] = await Promise.all([
          identityAdapter.consultarEstructuraOrganizacional({
            mode: activeMode,
            facultad_id: facultadFilterId,
            escuela_id: escuelaFilterId,
            q: debouncedSearch
          }),
          identityAdapter.consultarEstructuraOrganizacional({
            mode: 'ideal'
          })
        ]);

        setFacultades(filteredRes.facultades);
        setEscuelas(filteredRes.escuelas);
        setLaboratorios(filteredRes.laboratorios);
        setCustodios(filteredRes.custodios);
        setOperadoresElegibles(filteredRes.operadoresElegibles);

        setAllFacultades(catalogRes.facultades);
        setAllEscuelas(catalogRes.escuelas);
        setAllLaboratorios(catalogRes.laboratorios);
      } catch (err) {
        const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-ORG-500';
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar la estructura organizacional.';
        setErrorState({ message, traceId });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Fallo al cargar Estructura Organizacional',
          detail: `${message} (${traceId})`,
          sticky: true
        });
      } finally {
        setIsLoading(false);
      }
    },
    [uiMode, facultadFilterId, escuelaFilterId, debouncedSearch]
  );

  useEffect(() => {
    void cargarEstructura();
  }, [cargarEstructura]);

  const escuelasDeFacultadSeleccionada = useMemo(() => {
    if (!facultadFilterId) return allEscuelas;
    return allEscuelas.filter((e) => e.facultad_id === facultadFilterId);
  }, [allEscuelas, facultadFilterId]);

  const handleTabChange = (e: TabViewTabChangeEvent) => {
    const nextIdx = e.index;
    const nextKey = TAB_KEYS[nextIdx] ?? 'laboratorios';
    setActiveTabIndex(nextIdx);
    setFirst(0);
    router.replace(`/organizacion?tab=${nextKey}`, { scroll: false });
  };

  const handleLimpiarFiltros = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setFacultadFilterId(null);
    setEscuelaFilterId(null);
    setFirst(0);
    if (uiMode !== 'ideal') {
      setUiMode('ideal');
    }
  };

  const primaryButtonConfig = useMemo(() => {
    switch (activeTabKey) {
      case 'facultades':
        return { label: '+ Nueva Facultad', kind: 'facultades' as const };
      case 'escuelas':
        return { label: '+ Nueva Escuela', kind: 'escuelas' as const };
      case 'custodios':
        return { label: '+ Designar Custodio', kind: 'custodios' as const };
      default:
        return { label: '+ Nuevo Laboratorio', kind: 'laboratorios' as const };
    }
  }, [activeTabKey]);

  const abrirModalCreacion = (kind: OrgTabKey) => {
    setDialogEntityKind(kind);
    setEditingId(undefined);
    setEditingVersion(undefined);
    setIsDirty(false);
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);

    setFormCodigo('');
    setFormNombre('');
    setFormFacultadId(facultadFilterId ?? allFacultades[0]?.id ?? '');
    setFormEscuelaId(escuelaFilterId ?? allEscuelas[0]?.id ?? '');
    setFormPabellon('Pabellón H · Ciudad Universitaria');
    setFormPiso('Piso 1');
    setFormTipoAmbiente('LABORATORIO');
    setFormCapacidad(30);
    setFormMultidisciplinario(false);
    setFormActivo(true);

    setFormCustodioLabId(allLaboratorios[0]?.id ?? '');
    setFormCustodioUserId(operadoresElegibles[0]?.id ?? '');
    setFormDocumentoDesignacion('');
    setFormFechaInicio(new Date());
    setFormEsPrincipal(true);

    setDialogVisible(true);
  };

  const abrirModalEdicionFacultad = (fac: FacultadDTO) => {
    setLastOpenedRowId(fac.id);
    setDialogEntityKind('facultades');
    setEditingId(fac.id);
    setEditingVersion(fac.version);
    setIsDirty(false);
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);

    setFormCodigo(fac.codigo_oficial);
    setFormNombre(fac.nombre);
    setFormActivo(fac.esta_activa);
    setDialogVisible(true);
  };

  const abrirModalEdicionEscuela = (esc: EscuelaDTO) => {
    setLastOpenedRowId(esc.id);
    setDialogEntityKind('escuelas');
    setEditingId(esc.id);
    setEditingVersion(esc.version);
    setIsDirty(false);
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);

    setFormCodigo(esc.codigo_oficial);
    setFormNombre(esc.nombre);
    setFormFacultadId(esc.facultad_id);
    setFormActivo(esc.esta_activa);
    setDialogVisible(true);
  };

  const abrirModalEdicionLaboratorio = (lab: LaboratorioDTO) => {
    setLastOpenedRowId(lab.id);
    setDialogEntityKind('laboratorios');
    setEditingId(lab.id);
    setEditingVersion(lab.version);
    setIsDirty(false);
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);

    setFormCodigo(lab.codigo_sala);
    setFormNombre(lab.nombre_lab);
    setFormEscuelaId(lab.escuela_id);
    setFormPabellon(lab.pabellon);
    setFormPiso(lab.piso);
    setFormTipoAmbiente(lab.tipo_ambiente);
    setFormCapacidad(lab.tipo_ambiente === 'DEPOSITO' ? 0 : lab.capacidad_puestos);
    setFormMultidisciplinario(lab.es_multidisciplinario);
    setFormActivo(lab.esta_activo);
    setDialogVisible(true);
  };

  // Validación del formulario modal (onBlur inicial, onChange tras error)
  const validateDialogFields = useCallback(
    (override?: Partial<{
      codigo: string;
      nombre: string;
      facultadId: string;
      escuelaId: string;
      pabellon: string;
      piso: string;
      tipoAmbiente: TipoAmbienteCode;
      capacidad: number;
      documentoDesignacion: string;
    }>): Record<string, string> => {
      const errs: Record<string, string> = {};
      const codigo = (override?.codigo ?? formCodigo).trim().toUpperCase();
      const nombre = (override?.nombre ?? formNombre).trim();
      const facId = override?.facultadId ?? formFacultadId;
      const escId = override?.escuelaId ?? formEscuelaId;
      const pabellon = (override?.pabellon ?? formPabellon).trim();
      const piso = (override?.piso ?? formPiso).trim();
      const tipo = override?.tipoAmbiente ?? formTipoAmbiente;
      const cap = override?.capacidad ?? formCapacidad;
      const doc = (override?.documentoDesignacion ?? formDocumentoDesignacion).trim();

      if (dialogEntityKind === 'facultades' || dialogEntityKind === 'escuelas' || dialogEntityKind === 'laboratorios') {
        if (!/^[A-Z0-9-]{3,10}$/.test(codigo)) {
          errs.codigo = 'Debe ser alfanumérico en mayúsculas entre 3 y 10 caracteres (ej. LA-18, FIMGC).';
        }
        if (nombre.length < 3 || nombre.length > 100) {
          errs.nombre = 'El nombre debe contener entre 3 y 100 caracteres.';
        }
      }

      if (dialogEntityKind === 'escuelas' && !facId) {
        errs.facultad_id = 'Selecciona una facultad válida.';
      }

      if (dialogEntityKind === 'laboratorios') {
        if (!escId) {
          errs.escuela_id = 'Selecciona una escuela profesional adscrita.';
        }
        if (!pabellon || pabellon.length > 50) {
          errs.pabellon = 'El pabellón es obligatorio (máximo 50 caracteres).';
        }
        if (!piso || piso.length > 20) {
          errs.piso = 'El piso o nivel es obligatorio (máximo 20 caracteres).';
        }
        if (tipo === 'DEPOSITO' && cap !== 0) {
          errs.capacidad_puestos = 'Para un DEPOSITO la capacidad de puestos debe ser estrictamente 0 (RN-ORG-09).';
        }
        if (tipo === 'LABORATORIO' && (cap <= 0 || cap > 500)) {
          errs.capacidad_puestos = 'Un LABORATORIO requiere entre 1 y 500 puestos.';
        }
      }

      if (dialogEntityKind === 'custodios') {
        if (!formCustodioLabId) {
          errs.laboratorio_id = 'Selecciona una sala o laboratorio.';
        }
        if (!formCustodioUserId) {
          errs.usuario_id = 'Selecciona un operador responsable.';
        }
        if (doc.length < 5 || doc.length > 120) {
          errs.documento_designacion = 'Ingresa la resolución o documento oficial (5 a 120 caracteres).';
        }
      }

      return errs;
    },
    [
      dialogEntityKind,
      formCodigo,
      formNombre,
      formFacultadId,
      formEscuelaId,
      formPabellon,
      formPiso,
      formTipoAmbiente,
      formCapacidad,
      formDocumentoDesignacion,
      formCustodioLabId,
      formCustodioUserId
    ]
  );

  const handleFieldBlur = (fieldName: string) => {
    setTouchedFields((prev) => ({ ...prev, [fieldName]: true }));
    const errs = validateDialogFields();
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (errs[fieldName]) next[fieldName] = errs[fieldName];
      else delete next[fieldName];
      return next;
    });
  };

  // Regla RN-ORG-09: al cambiar RadioButton a DEPOSITO, capacidad_puestos se fija en 0 y se bloquea
  const handleTipoAmbienteChange = (e: RadioButtonChangeEvent) => {
    const nuevoTipo = e.value as TipoAmbienteCode;
    setIsDirty(true);
    setFormTipoAmbiente(nuevoTipo);
    if (nuevoTipo === 'DEPOSITO') {
      setFormCapacidad(0);
    } else if (formCapacidad === 0) {
      setFormCapacidad(30);
    }
    if (touchedFields.capacidad_puestos || fieldErrors.capacidad_puestos) {
      const errs = validateDialogFields({
        tipoAmbiente: nuevoTipo,
        capacidad: nuevoTipo === 'DEPOSITO' ? 0 : formCapacidad || 30
      });
      setFieldErrors(errs);
    }
  };

  // Unsaved Changes Guard al intentar cerrar el Dialog si isDirty === true
  const intentarCerrarDialog = () => {
    if (isSubmitting) return;
    if (!isDirty) {
      setDialogVisible(false);
      return;
    }
    confirmDialog({
      header: 'Cambios sin guardar',
      message: 'Tienes modificaciones pendientes en el formulario. ¿Deseas descartar los cambios y cerrar?',
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar Cambios',
      rejectLabel: 'Seguir Editando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        setIsDirty(false);
        setDialogVisible(false);
      }
    });
  };

  const handleGuardarEntidad = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errs = validateDialogFields();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      return;
    }

    setIsSubmitting(true);
    setDialogAlert(null);

    try {
      if (dialogEntityKind === 'facultades') {
        const saved = await identityAdapter.guardarFacultad({
          id: editingId,
          codigo_oficial: formCodigo.toUpperCase(),
          nombre: formNombre,
          esta_activa: formActivo,
          ifMatchVersion: editingVersion
        });
        setLastOpenedRowId(saved.id);
        toastRef.current?.show({
          severity: 'success',
          summary: editingId ? 'Facultad actualizada' : 'Facultad registrada',
          detail: `${saved.codigo_oficial} — ${saved.nombre} (v${saved.version})`,
          life: 4500
        });
      } else if (dialogEntityKind === 'escuelas') {
        const saved = await identityAdapter.guardarEscuela({
          id: editingId,
          facultad_id: formFacultadId,
          codigo_oficial: formCodigo.toUpperCase(),
          nombre: formNombre,
          esta_activa: formActivo,
          ifMatchVersion: editingVersion
        });
        setLastOpenedRowId(saved.id);
        toastRef.current?.show({
          severity: 'success',
          summary: editingId ? 'Escuela actualizada' : 'Escuela registrada',
          detail: `${saved.codigo_oficial} — ${saved.nombre} (v${saved.version})`,
          life: 4500
        });
      } else if (dialogEntityKind === 'laboratorios') {
        const saved = await identityAdapter.guardarLaboratorio({
          id: editingId,
          escuela_id: formEscuelaId,
          codigo_sala: formCodigo.toUpperCase(),
          nombre_lab: formNombre,
          pabellon: formPabellon,
          piso: formPiso,
          tipo_ambiente: formTipoAmbiente,
          capacidad_puestos: formTipoAmbiente === 'DEPOSITO' ? 0 : formCapacidad,
          es_multidisciplinario: formMultidisciplinario,
          esta_activo: formActivo,
          ifMatchVersion: editingVersion
        });
        setLastOpenedRowId(saved.id);
        toastRef.current?.show({
          severity: 'success',
          summary: editingId ? 'Ambiente actualizado' : 'Ambiente registrado',
          detail: `${saved.codigo_sala} (${saved.tipo_ambiente} · ${saved.capacidad_puestos} puestos · If-Match v${saved.version})`,
          life: 4500
        });
      } else {
        const fechaStr = formFechaInicio
          ? formFechaInicio.toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10);
        const saved = await identityAdapter.designarCustodio({
          laboratorio_id: formCustodioLabId,
          usuario_id: formCustodioUserId,
          documento_designacion: formDocumentoDesignacion,
          es_principal: formEsPrincipal,
          fecha_inicio: fechaStr
        });
        setLastOpenedRowId(saved.id);
        toastRef.current?.show({
          severity: 'success',
          summary: 'Custodio designado formalmente',
          detail: `${saved.usuario_nombre} asignado a ${saved.codigo_sala} (${saved.documento_designacion})`,
          life: 4500
        });
      }

      setIsDirty(false);
      setDialogVisible(false);
      await cargarEstructura('ideal');
    } catch (err) {
      const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-ORG-500';
      const msg = err instanceof Error ? err.message : 'Error al procesar la operación.';
      setDialogAlert(`${msg} (${traceId})`);
      if (err instanceof IdentityAdapterError && err.field) {
        const uiField =
          err.field === 'codigo_oficial' || err.field === 'codigo_sala' ? 'codigo' : err.field;
        setFieldErrors((prev) => ({ ...prev, [uiField]: msg }));
      }
      toastRef.current?.show({
        severity: 'error',
        summary: 'Operación rechazada',
        detail: `${msg} — Trace ID: ${traceId}`,
        sticky: true
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // CMP-005: RevokeConfirmDialog (ConfirmDialog con verbo específico "Cesar Custodio")
  const confirmarCeseCustodio = (cus: CustodioDesignacionDTO) => {
    setLastOpenedRowId(cus.id);
    confirmDialog({
      header: 'Confirmar Cese de Designación de Custodio (RF-006)',
      message: `¿Confirmas el cese de la designación vigente de ${cus.usuario_nombre} en la sala ${cus.codigo_sala} (${cus.nombre_lab})? Esta acción registrará la fecha de término en el historial auditable.`,
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Cesar Custodio',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: async () => {
        try {
          const updated = await identityAdapter.cesarCustodio(cus.id);
          toastRef.current?.show({
            severity: 'info',
            summary: 'Custodio cesado',
            detail: `Designación de ${updated.usuario_nombre} en ${updated.codigo_sala} finalizada el ${updated.fecha_fin}.`,
            life: 4500
          });
          await cargarEstructura('ideal');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'No se pudo cesar al custodio.';
          toastRef.current?.show({
            severity: 'error',
            summary: 'Fallo al cesar custodio',
            detail: msg,
            sticky: true
          });
        }
      }
    });
  };

  const activeCollectionLength = useMemo(() => {
    if (activeTabKey === 'facultades') return facultades.length;
    if (activeTabKey === 'escuelas') return escuelas.length;
    if (activeTabKey === 'custodios') return custodios.length;
    return laboratorios.length;
  }, [activeTabKey, facultades.length, escuelas.length, custodios.length, laboratorios.length]);

  const hasActiveFilters = Boolean(
    facultadFilterId || escuelaFilterId || debouncedSearch.trim().length > 0
  );

  // CMP-002: FilterToolbar
  const toolbarStart = (
    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full">
      <div className="w-full md:w-72">
        <FloatLabel>
          <InputText
            id="org-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            maxLength={100}
            className="w-full min-h-[44px] text-base"
          />
          <label htmlFor="org-search">Buscar por código o nombre...</label>
        </FloatLabel>
      </div>

      <div className="w-full md:w-64">
        <label htmlFor="org-facultad-filter" className="sr-only">
          Filtrar por facultad
        </label>
        <Dropdown
          inputId="org-facultad-filter"
          value={facultadFilterId}
          options={allFacultades}
          optionLabel="nombre"
          optionValue="id"
          filter
          showClear
          placeholder="Todas las facultades"
          onChange={(e: DropdownChangeEvent) => {
            setFacultadFilterId((e.value as string | null) ?? null);
            setEscuelaFilterId(null);
            setFirst(0);
          }}
          className="w-full min-h-[44px] text-base"
        />
      </div>

      {activeTabKey !== 'facultades' && (
        <div className="w-full md:w-64">
          <label htmlFor="org-escuela-filter" className="sr-only">
            Filtrar por escuela profesional
          </label>
          <Dropdown
            inputId="org-escuela-filter"
            value={escuelaFilterId}
            options={escuelasDeFacultadSeleccionada}
            optionLabel="nombre"
            optionValue="id"
            filter
            showClear
            disabled={!facultadFilterId}
            placeholder={
              facultadFilterId ? 'Todas las escuelas' : 'Selecciona primero facultad'
            }
            onChange={(e: DropdownChangeEvent) => {
              setEscuelaFilterId((e.value as string | null) ?? null);
              setFirst(0);
            }}
            className="w-full min-h-[44px] text-base"
          />
        </div>
      )}
    </div>
  );

  const toolbarEnd = (
    <div className="flex flex-wrap items-center gap-2">
      {hasActiveFilters && (
        <Tag
          severity="info"
          value={`Filtros activos (${activeCollectionLength})`}
          className="text-xs"
        />
      )}
      <Button
        type="button"
        label="Limpiar filtros"
        icon={primeIcon('pi pi-filter-slash')}
        outlined
        severity="secondary"
        disabled={!hasActiveFilters && uiMode === 'ideal'}
        onClick={handleLimpiarFiltros}
        className="min-h-[44px] text-xs"
      />
    </div>
  );

  // CMP-006: Skeleton Table 5 filas x 6 columnas
  const renderSkeletonTable = () => (
    <div
      aria-busy="true"
      aria-live="polite"
      className="rounded-2xl border border-border bg-card p-5 space-y-3"
    >
      <div className="grid grid-cols-6 gap-4 pb-2 border-b border-border">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} height="1.25rem" borderRadius="6px" />
        ))}
      </div>
      {Array.from({ length: 5 }).map((_, rowIdx) => (
        <div key={rowIdx} className="grid grid-cols-6 gap-4 py-2">
          {Array.from({ length: 6 }).map((__, colIdx) => (
            <Skeleton key={colIdx} height="1.75rem" borderRadius="8px" />
          ))}
        </div>
      ))}
    </div>
  );

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    setFirst(e.first);
    setRows(e.rows);
  };

  return (
    <PageShell variant="viewport">
      <Toast ref={toastRef} position="top-right" />
      <Tooltip target=".org-tooltip-target" />
      <ConfirmDialog />

      {/* CMP-001: PageHeader & Breadcrumb + 1 único Button primario contextual */}
      <div className="shrink-0 flex flex-col gap-4">
        <PageHeader
          title="Estructura Organizacional Institucional"
          subtitle="Jerarquía académica y física UNSCH: Facultades (RF-003), Escuelas (RF-004), Laboratorios/Depósitos (RF-005) y Custodios (RF-006)."
          badges={<Tag value="Solo ADMIN · RBAC" severity="warning" className="text-xs" />}
          actions={
            !dialogVisible ? (
              <Button
                type="button"
                label={primaryButtonConfig.label}
                icon={primeIcon('plus')}
                onClick={() => abrirModalCreacion(primaryButtonConfig.kind)}
                className="w-full sm:w-auto min-h-[40px] px-4 text-sm font-semibold"
              />
            ) : undefined
          }
          toolbarRight={
            <div
              role="group"
              aria-label="Simulador de estados UI de estructura organizacional"
              className="flex flex-wrap items-center gap-1 bg-muted p-1 rounded-xl border border-border"
            >
              <span className="text-xs font-medium text-muted-foreground px-2">Estado UI:</span>
              {(
                [
                  { id: 'ideal', label: 'Ideal' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'empty-first-use', label: 'Empty' },
                  { id: 'error', label: 'Error' }
                ] as const
              ).map((st) => (
                <Button
                  key={st.id}
                  type="button"
                  size="small"
                  text={uiMode !== st.id}
                  outlined={uiMode === st.id}
                  severity="secondary"
                  label={st.label}
                  className="min-h-[32px] px-2 py-0.5 text-xs"
                  onClick={() => {
                    setUiMode(st.id);
                    void cargarEstructura(st.id);
                  }}
                />
              ))}
            </div>
          }
        />

        {/* TabView sincronizado con ?tab= */}
        <TabView
          activeIndex={activeTabIndex}
          onTabChange={handleTabChange}
          scrollable
          pt={{
            panelContainer: { className: 'hidden' }
          }}
        >
          <TabPanel header={`Facultades (${facultades.length})`} leftIcon={primeIcon('pi pi-building mr-2', 'mr-2')} />
          <TabPanel header={`Escuelas (${escuelas.length})`} leftIcon={primeIcon('pi pi-sitemap mr-2', 'mr-2')} />
          <TabPanel
            header={`Laboratorios y Depósitos (${laboratorios.length})`}
            leftIcon={primeIcon('pi pi-server mr-2', 'mr-2')}
          />
          <TabPanel header={`Custodios (${custodios.length})`} leftIcon={primeIcon('pi pi-id-card mr-2', 'mr-2')} />
        </TabView>

        {/* CMP-002: FilterToolbar */}
        <Toolbar
          start={toolbarStart}
          end={toolbarEnd}
          className="rounded-2xl border border-border bg-card p-3 shadow-sm"
        />
      </div>

      {/* CMP-003 & CMP-006: Cuerpo con Vista Fija (scroll vertical solo en el cuerpo de datos) */}
      <div className="flex-1 min-h-0 flex flex-col">
        {isLoading ? (
          renderSkeletonTable()
        ) : errorState ? (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-2xl border border-destructive/40 bg-card p-6 shadow-sm space-y-4"
          >
            <Message
              severity="error"
              className="w-full justify-start"
              text={`${errorState.message} — Trace ID: ${errorState.traceId}`}
            />
            <div className="flex justify-end">
              <Button
                type="button"
                label="Reintentar carga"
                icon={primeIcon('pi pi-refresh')}
                outlined
                severity="secondary"
                className="min-h-[44px]"
                onClick={() => {
                  setUiMode('ideal');
                  void cargarEstructura('ideal');
                }}
              />
            </div>
          </div>
        ) : activeCollectionLength === 0 ? (
          <div
            aria-live="polite"
            className="rounded-2xl border border-border bg-card p-8 text-center space-y-4 shadow-sm"
          >
            {hasActiveFilters ? (
              <>
                <Message
                  severity="info"
                  className="w-full justify-center"
                  text="No se encontraron registros con los filtros aplicados."
                />
                <div>
                  <Button
                    type="button"
                    label="Limpiar filtros"
                    icon={primeIcon('pi pi-filter-slash')}
                    outlined
                    severity="secondary"
                    className="min-h-[44px]"
                    onClick={handleLimpiarFiltros}
                  />
                </div>
              </>
            ) : (
              <>
                <Message
                  severity="info"
                  className="w-full justify-center"
                  text={`Aún no hay ${activeTabKey} registrados en el padrón institucional.`}
                />
                <div>
                  <Button
                    type="button"
                    label={primaryButtonConfig.label}
                    icon={primeIcon('pi pi-plus')}
                    outlined
                    severity="secondary"
                    className="min-h-[44px]"
                    onClick={() => abrirModalCreacion(primaryButtonConfig.kind)}
                  />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {activeTabKey === 'facultades' && (
              <DataTable
                value={facultades.slice(first, first + rows)}
                dataKey="id"
                scrollable
                scrollHeight="flex"
                stripedRows
                sortMode="single"
                emptyMessage="Sin facultades registradas."
                rowClassName={(row: FacultadDTO) => ({
                  'bg-accent/50': row.id === lastOpenedRowId
                })}
                className="flex-1 text-sm"
              >
                <Column
                  field="codigo_oficial"
                  header="Código Oficial"
                  sortable
                  body={(row: FacultadDTO) => (
                    <span className="font-mono font-bold text-brand-primary tabular-nums">
                      {row.codigo_oficial}
                    </span>
                  )}
                  style={{ minWidth: '140px' }}
                />
                <Column
                  field="nombre"
                  header="Nombre de la Facultad"
                  sortable
                  body={(row: FacultadDTO) => (
                    <span
                      data-pr-tooltip={row.nombre}
                      className="org-tooltip-target font-medium text-foreground block truncate max-w-md"
                    >
                      {row.nombre}
                    </span>
                  )}
                  style={{ minWidth: '280px' }}
                />
                <Column
                  field="esta_activa"
                  header="Estado"
                  sortable
                  body={(row: FacultadDTO) => (
                    <Tag
                      value={row.esta_activa ? 'ACTIVA' : 'INACTIVA'}
                      severity={row.esta_activa ? 'success' : 'danger'}
                    />
                  )}
                  style={{ minWidth: '120px' }}
                />
                <Column
                  field="version"
                  header="Versión (If-Match)"
                  bodyClassName="text-right tabular-nums"
                  headerClassName="text-right"
                  body={(row: FacultadDTO) => <span className="font-mono text-xs">v{row.version}</span>}
                  style={{ minWidth: '140px' }}
                />
                <Column
                  header="Acciones"
                  frozen
                  alignFrozen="right"
                  body={(row: FacultadDTO) => (
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-pencil')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Editar facultad ${row.codigo_oficial}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => abrirModalEdicionFacultad(row)}
                    />
                  )}
                  style={{ width: '96px' }}
                />
              </DataTable>
            )}

            {activeTabKey === 'escuelas' && (
              <DataTable
                value={escuelas.slice(first, first + rows)}
                dataKey="id"
                scrollable
                scrollHeight="flex"
                stripedRows
                sortMode="single"
                emptyMessage="Sin escuelas registradas."
                rowClassName={(row: EscuelaDTO) => ({
                  'bg-accent/50': row.id === lastOpenedRowId
                })}
                className="flex-1 text-sm"
              >
                <Column
                  field="codigo_oficial"
                  header="Código"
                  sortable
                  body={(row: EscuelaDTO) => (
                    <span className="font-mono font-bold text-brand-primary tabular-nums">
                      {row.codigo_oficial}
                    </span>
                  )}
                  style={{ minWidth: '120px' }}
                />
                <Column
                  field="nombre"
                  header="Escuela Profesional"
                  sortable
                  body={(row: EscuelaDTO) => (
                    <span
                      data-pr-tooltip={row.nombre}
                      className="org-tooltip-target font-medium text-foreground block truncate max-w-md"
                    >
                      {row.nombre}
                    </span>
                  )}
                  style={{ minWidth: '280px' }}
                />
                <Column
                  field="facultad_codigo"
                  header="Facultad Adscrita"
                  sortable
                  body={(row: EscuelaDTO) => (
                    <span
                      data-pr-tooltip={row.facultad_nombre}
                      className="org-tooltip-target text-xs text-muted-foreground"
                    >
                      <strong className="text-foreground">{row.facultad_codigo}</strong> ·{' '}
                      {row.facultad_nombre}
                    </span>
                  )}
                  style={{ minWidth: '240px' }}
                />
                <Column
                  field="esta_activa"
                  header="Estado"
                  body={(row: EscuelaDTO) => (
                    <Tag
                      value={row.esta_activa ? 'ACTIVA' : 'INACTIVA'}
                      severity={row.esta_activa ? 'success' : 'danger'}
                    />
                  )}
                  style={{ minWidth: '110px' }}
                />
                <Column
                  header="Acciones"
                  frozen
                  alignFrozen="right"
                  body={(row: EscuelaDTO) => (
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-pencil')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Editar escuela ${row.codigo_oficial}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => abrirModalEdicionEscuela(row)}
                    />
                  )}
                  style={{ width: '96px' }}
                />
              </DataTable>
            )}

            {activeTabKey === 'laboratorios' && (
              <DataTable
                value={laboratorios.slice(first, first + rows)}
                dataKey="id"
                scrollable
                scrollHeight="flex"
                stripedRows
                sortMode="single"
                emptyMessage="Sin laboratorios ni depósitos registrados."
                rowClassName={(row: LaboratorioDTO) => ({
                  'bg-accent/50': row.id === lastOpenedRowId
                })}
                className="flex-1 text-sm"
              >
                <Column
                  field="codigo_sala"
                  header="Código Sala"
                  sortable
                  body={(row: LaboratorioDTO) => (
                    <span className="font-mono font-bold text-brand-primary tabular-nums">
                      {row.codigo_sala}
                    </span>
                  )}
                  style={{ minWidth: '130px' }}
                />
                <Column
                  field="nombre_lab"
                  header="Nombre del Ambiente"
                  sortable
                  body={(row: LaboratorioDTO) => (
                    <div>
                      <span
                        data-pr-tooltip={row.nombre_lab}
                        className="org-tooltip-target font-semibold text-foreground block truncate max-w-xs"
                      >
                        {row.nombre_lab}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {row.facultad_codigo} · {row.escuela_nombre}
                      </span>
                    </div>
                  )}
                  style={{ minWidth: '280px' }}
                />
                <Column
                  field="pabellon"
                  header="Ubicación Física"
                  sortable
                  body={(row: LaboratorioDTO) => (
                    <span className="text-xs text-foreground">
                      {row.pabellon} ({row.piso})
                    </span>
                  )}
                  style={{ minWidth: '200px' }}
                />
                <Column
                  field="tipo_ambiente"
                  header="Tipo Ambiente"
                  sortable
                  body={(row: LaboratorioDTO) => (
                    <Tag
                      value={row.tipo_ambiente}
                      severity={row.tipo_ambiente === 'DEPOSITO' ? 'secondary' : 'info'}
                    />
                  )}
                  style={{ minWidth: '140px' }}
                />
                <Column
                  field="capacidad_puestos"
                  header="Capacidad Puestos"
                  sortable
                  bodyClassName="text-right tabular-nums"
                  headerClassName="text-right"
                  body={(row: LaboratorioDTO) => (
                    <span className="font-semibold tabular-nums">
                      {row.tipo_ambiente === 'DEPOSITO'
                        ? '0 (Depósito)'
                        : `${row.capacidad_puestos} puestos`}
                    </span>
                  )}
                  style={{ minWidth: '160px' }}
                />
                <Column
                  field="custodio_principal_nombre"
                  header="Custodio Principal Vigente"
                  body={(row: LaboratorioDTO) =>
                    row.custodio_principal_nombre ? (
                      <span
                        data-pr-tooltip={row.custodio_principal_email ?? ''}
                        className="org-tooltip-target text-xs font-medium text-foreground block truncate max-w-[180px]"
                      >
                        {row.custodio_principal_nombre}
                      </span>
                    ) : (
                      <Tag value="Sin designar" severity="warning" />
                    )
                  }
                  style={{ minWidth: '190px' }}
                />
                <Column
                  header="Acciones"
                  frozen
                  alignFrozen="right"
                  body={(row: LaboratorioDTO) => (
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-pencil')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Editar laboratorio ${row.codigo_sala}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => abrirModalEdicionLaboratorio(row)}
                    />
                  )}
                  style={{ width: '96px' }}
                />
              </DataTable>
            )}

            {activeTabKey === 'custodios' && (
              <DataTable
                value={custodios.slice(first, first + rows)}
                dataKey="id"
                scrollable
                scrollHeight="flex"
                stripedRows
                sortMode="single"
                emptyMessage="Sin designaciones de custodios registradas."
                rowClassName={(row: CustodioDesignacionDTO) => ({
                  'bg-accent/50': row.id === lastOpenedRowId
                })}
                className="flex-1 text-sm"
              >
                <Column
                  field="codigo_sala"
                  header="Sala"
                  sortable
                  body={(row: CustodioDesignacionDTO) => (
                    <span className="font-mono font-bold text-brand-primary tabular-nums">
                      {row.codigo_sala}
                    </span>
                  )}
                  style={{ minWidth: '110px' }}
                />
                <Column
                  field="usuario_nombre"
                  header="Custodio / Responsable"
                  sortable
                  body={(row: CustodioDesignacionDTO) => (
                    <div>
                      <span className="font-semibold text-foreground block">
                        {row.usuario_nombre}
                      </span>
                      <span className="text-xs text-muted-foreground">{row.usuario_email}</span>
                    </div>
                  )}
                  style={{ minWidth: '240px' }}
                />
                <Column
                  field="documento_designacion"
                  header="Documento de Designación"
                  body={(row: CustodioDesignacionDTO) => (
                    <span
                      data-pr-tooltip={row.documento_designacion}
                      className="org-tooltip-target text-xs font-mono text-foreground block truncate max-w-xs"
                    >
                      {row.documento_designacion}
                    </span>
                  )}
                  style={{ minWidth: '250px' }}
                />
                <Column
                  field="es_principal"
                  header="Condición"
                  body={(row: CustodioDesignacionDTO) => (
                    <Tag
                      value={
                        row.fecha_fin
                          ? 'CESADO'
                          : row.es_principal
                            ? 'PRINCIPAL VIGENTE'
                            : 'CO-RESPONSABLE'
                      }
                      severity={
                        row.fecha_fin ? 'secondary' : row.es_principal ? 'success' : 'info'
                      }
                    />
                  )}
                  style={{ minWidth: '160px' }}
                />
                <Column
                  field="fecha_inicio"
                  header="Vigencia"
                  body={(row: CustodioDesignacionDTO) => (
                    <span className="text-xs tabular-nums">
                      {row.fecha_inicio} {row.fecha_fin ? `→ ${row.fecha_fin}` : '→ Actual'}
                    </span>
                  )}
                  style={{ minWidth: '170px' }}
                />
                <Column
                  header="Acciones"
                  frozen
                  alignFrozen="right"
                  body={(row: CustodioDesignacionDTO) => (
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-user-minus')}
                      text
                      rounded
                      severity="danger"
                      disabled={Boolean(row.fecha_fin)}
                      aria-label={`Cesar custodio ${row.usuario_nombre} de ${row.codigo_sala}`}
                      className="min-h-[44px] min-w-[44px]"
                      onClick={() => confirmarCeseCustodio(row)}
                    />
                  )}
                  style={{ width: '96px' }}
                />
              </DataTable>
            )}

            {/* Paginator fijo al pie de la Vista Fija */}
            <Paginator
              first={first}
              rows={rows}
              totalRecords={activeCollectionLength}
              rowsPerPageOptions={[15, 30, 50]}
              onPageChange={handlePageChange}
              template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
              currentPageReportTemplate="{first}–{last} de {totalRecords}"
              className="shrink-0 border-t border-border bg-card px-4 py-2 text-xs"
            />
          </div>
        )}
      </div>

      {/* CMP-004: OrganizationDialog (dismissableMask={false}, RadioButton tipo_ambiente DEPOSITO = 0, código inmutable) */}
      <Dialog
        visible={dialogVisible}
        modal
        dismissableMask={false}
        closable
        closeOnEscape
        onHide={intentarCerrarDialog}
        header={
          dialogEntityKind === 'facultades'
            ? editingId
              ? `Editar Facultad (If-Match v${editingVersion})`
              : 'Registrar Nueva Facultad (RF-003)'
            : dialogEntityKind === 'escuelas'
              ? editingId
                ? `Editar Escuela Profesional (If-Match v${editingVersion})`
                : 'Registrar Nueva Escuela Profesional (RF-004)'
              : dialogEntityKind === 'custodios'
                ? 'Designar Custodio Formal de Sala (RF-006)'
                : editingId
                  ? `Editar Ambiente ${formCodigo} (If-Match v${editingVersion})`
                  : 'Registrar Nuevo Laboratorio o Depósito (RF-005)'
        }
        className="w-[95vw] max-w-[560px]"
      >
        <form onSubmit={handleGuardarEntidad} noValidate className="space-y-4 pt-2">
          {dialogAlert && (
            <Message severity="error" className="w-full justify-start text-xs" text={dialogAlert} />
          )}

          {(dialogEntityKind === 'facultades' ||
            dialogEntityKind === 'escuelas' ||
            dialogEntityKind === 'laboratorios') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="org-form-codigo" className="block text-xs font-semibold mb-1">
                  {dialogEntityKind === 'laboratorios'
                    ? 'Código de Sala (RN-ORG-05) *'
                    : 'Código Oficial (Mayúsculas) *'}
                </label>
                <InputText
                  id="org-form-codigo"
                  value={formCodigo}
                  disabled={Boolean(editingId && dialogEntityKind === 'laboratorios')}
                  readOnly={Boolean(editingId && dialogEntityKind === 'laboratorios')}
                  onChange={(e) => {
                    const upper = e.target.value.toUpperCase();
                    setIsDirty(true);
                    setFormCodigo(upper);
                    if (touchedFields.codigo || fieldErrors.codigo) {
                      setFieldErrors(validateDialogFields({ codigo: upper }));
                    }
                  }}
                  onBlur={() => handleFieldBlur('codigo')}
                  invalid={Boolean(fieldErrors.codigo)}
                  aria-describedby={fieldErrors.codigo ? 'org-codigo-err' : undefined}
                  placeholder={dialogEntityKind === 'laboratorios' ? 'Ej. LA-18' : 'Ej. FIMGC'}
                  className="w-full min-h-[44px] font-mono text-base"
                />
                {editingId && dialogEntityKind === 'laboratorios' && (
                  <small className="block mt-1 text-xs text-muted-foreground">
                    Inmutable una vez creado (RN-ORG-05).
                  </small>
                )}
                {fieldErrors.codigo && (
                  <small
                    id="org-codigo-err"
                    role="alert"
                    className="block mt-1 text-xs text-utility-error font-medium"
                  >
                    {fieldErrors.codigo}
                  </small>
                )}
              </div>

              {dialogEntityKind === 'laboratorios' && (
                <div>
                  <label htmlFor="org-form-piso" className="block text-xs font-semibold mb-1">
                    Piso / Nivel *
                  </label>
                  <InputText
                    id="org-form-piso"
                    value={formPiso}
                    maxLength={20}
                    onChange={(e) => {
                      const val = e.target.value;
                      setIsDirty(true);
                      setFormPiso(val);
                      if (touchedFields.piso || fieldErrors.piso) {
                        setFieldErrors(validateDialogFields({ piso: val }));
                      }
                    }}
                    onBlur={() => handleFieldBlur('piso')}
                    invalid={Boolean(fieldErrors.piso)}
                    aria-describedby={fieldErrors.piso ? 'org-piso-err' : undefined}
                    className="w-full min-h-[44px] text-base"
                  />
                  {fieldErrors.piso && (
                    <small
                      id="org-piso-err"
                      role="alert"
                      className="block mt-1 text-xs text-utility-error font-medium"
                    >
                      {fieldErrors.piso}
                    </small>
                  )}
                </div>
              )}
            </div>
          )}

          {(dialogEntityKind === 'facultades' ||
            dialogEntityKind === 'escuelas' ||
            dialogEntityKind === 'laboratorios') && (
            <div>
              <label htmlFor="org-form-nombre" className="block text-xs font-semibold mb-1">
                Denominación Oficial *
              </label>
              <InputText
                id="org-form-nombre"
                value={formNombre}
                onChange={(e) => {
                  const val = e.target.value;
                  setIsDirty(true);
                  setFormNombre(val);
                  if (touchedFields.nombre || fieldErrors.nombre) {
                    setFieldErrors(validateDialogFields({ nombre: val }));
                  }
                }}
                onBlur={() => handleFieldBlur('nombre')}
                invalid={Boolean(fieldErrors.nombre)}
                aria-describedby={fieldErrors.nombre ? 'org-nombre-err' : undefined}
                className="w-full min-h-[44px] text-base"
              />
              {fieldErrors.nombre && (
                <small
                  id="org-nombre-err"
                  role="alert"
                  className="block mt-1 text-xs text-utility-error font-medium"
                >
                  {fieldErrors.nombre}
                </small>
              )}
            </div>
          )}

          {dialogEntityKind === 'escuelas' && (
            <div>
              <label htmlFor="org-form-facultad" className="block text-xs font-semibold mb-1">
                Facultad Adscrita *
              </label>
              <Dropdown
                inputId="org-form-facultad"
                value={formFacultadId}
                options={allFacultades}
                optionLabel="nombre"
                optionValue="id"
                filter
                onChange={(e: DropdownChangeEvent) => {
                  setIsDirty(true);
                  setFormFacultadId(String(e.value ?? ''));
                }}
                className="w-full min-h-[44px] text-base"
              />
            </div>
          )}

          {dialogEntityKind === 'laboratorios' && (
            <>
              <div>
                <label htmlFor="org-form-escuela" className="block text-xs font-semibold mb-1">
                  Escuela Profesional Adscrita *
                </label>
                <Dropdown
                  inputId="org-form-escuela"
                  value={formEscuelaId}
                  options={allEscuelas}
                  optionLabel="nombre"
                  optionValue="id"
                  filter
                  onChange={(e: DropdownChangeEvent) => {
                    setIsDirty(true);
                    setFormEscuelaId(String(e.value ?? ''));
                  }}
                  className="w-full min-h-[44px] text-base"
                />
                {fieldErrors.escuela_id && (
                  <small role="alert" className="block mt-1 text-xs text-utility-error font-medium">
                    {fieldErrors.escuela_id}
                  </small>
                )}
              </div>

              <div>
                <label htmlFor="org-form-pabellon" className="block text-xs font-semibold mb-1">
                  Pabellón / Edificio *
                </label>
                <InputText
                  id="org-form-pabellon"
                  value={formPabellon}
                  maxLength={50}
                  onChange={(e) => {
                    const val = e.target.value;
                    setIsDirty(true);
                    setFormPabellon(val);
                    if (touchedFields.pabellon || fieldErrors.pabellon) {
                      setFieldErrors(validateDialogFields({ pabellon: val }));
                    }
                  }}
                  onBlur={() => handleFieldBlur('pabellon')}
                  invalid={Boolean(fieldErrors.pabellon)}
                  className="w-full min-h-[44px] text-base"
                />
                {fieldErrors.pabellon && (
                  <small role="alert" className="block mt-1 text-xs text-utility-error font-medium">
                    {fieldErrors.pabellon}
                  </small>
                )}
              </div>

              {/* RadioButton para tipo_ambiente haciendo cumplir DEPOSITO = 0 puestos (RN-ORG-09) */}
              <fieldset className="rounded-xl border border-border p-3.5 space-y-2">
                <legend className="text-xs font-semibold px-1">
                  Tipo de Ambiente (`tipo_ambiente` · RN-ORG-09) *
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2.5 min-h-[44px]">
                    <RadioButton
                      inputId="tipo-lab"
                      name="tipo_ambiente"
                      value="LABORATORIO"
                      onChange={handleTipoAmbienteChange}
                      checked={formTipoAmbiente === 'LABORATORIO'}
                    />
                    <label htmlFor="tipo-lab" className="text-xs font-medium cursor-pointer">
                      <strong>LABORATORIO</strong> (Sala con puestos)
                    </label>
                  </div>
                  <div className="flex items-center gap-2.5 min-h-[44px]">
                    <RadioButton
                      inputId="tipo-dep"
                      name="tipo_ambiente"
                      value="DEPOSITO"
                      onChange={handleTipoAmbienteChange}
                      checked={formTipoAmbiente === 'DEPOSITO'}
                    />
                    <label htmlFor="tipo-dep" className="text-xs font-medium cursor-pointer">
                      <strong>DEPOSITO</strong> (0 puestos obligatorio)
                    </label>
                  </div>
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label htmlFor="org-form-capacidad" className="block text-xs font-semibold mb-1">
                    Capacidad de Puestos (`RN-ORG-09`) *
                  </label>
                  <InputNumber
                    inputId="org-form-capacidad"
                    value={formTipoAmbiente === 'DEPOSITO' ? 0 : formCapacidad}
                    min={0}
                    max={500}
                    useGrouping={false}
                    disabled={formTipoAmbiente === 'DEPOSITO'}
                    onValueChange={(e: InputNumberValueChangeEvent) => {
                      const val = Number(e.value ?? 0);
                      setIsDirty(true);
                      setFormCapacidad(formTipoAmbiente === 'DEPOSITO' ? 0 : val);
                    }}
                    onBlur={() => handleFieldBlur('capacidad_puestos')}
                    className="w-full"
                    inputClassName="w-full min-h-[44px] text-base tabular-nums"
                  />
                  {formTipoAmbiente === 'DEPOSITO' && (
                    <small className="block mt-1 text-xs text-muted-foreground">
                      Bloqueado en 0 puestos por ser DEPOSITO (RN-ORG-09).
                    </small>
                  )}
                  {fieldErrors.capacidad_puestos && (
                    <small
                      role="alert"
                      className="block mt-1 text-xs text-utility-error font-medium"
                    >
                      {fieldErrors.capacidad_puestos}
                    </small>
                  )}
                </div>

                <div className="space-y-2 pt-3">
                  <div className="flex items-center gap-2 min-h-[36px]">
                    <Checkbox
                      inputId="org-multi"
                      checked={formMultidisciplinario}
                      onChange={(e: CheckboxChangeEvent) => {
                        setIsDirty(true);
                        setFormMultidisciplinario(Boolean(e.checked));
                      }}
                    />
                    <label htmlFor="org-multi" className="text-xs cursor-pointer">
                      Uso multidisciplinario
                    </label>
                  </div>
                  <div className="flex items-center gap-2 min-h-[36px]">
                    <Checkbox
                      inputId="org-activo"
                      checked={formActivo}
                      onChange={(e: CheckboxChangeEvent) => {
                        setIsDirty(true);
                        setFormActivo(Boolean(e.checked));
                      }}
                    />
                    <label htmlFor="org-activo" className="text-xs cursor-pointer">
                      Ambiente habilitado / activo
                    </label>
                  </div>
                </div>
              </div>
            </>
          )}

          {dialogEntityKind === 'custodios' && (
            <>
              <div>
                <label htmlFor="cus-lab" className="block text-xs font-semibold mb-1">
                  Laboratorio o Depósito *
                </label>
                <Dropdown
                  inputId="cus-lab"
                  value={formCustodioLabId}
                  options={allLaboratorios}
                  optionLabel="nombre_lab"
                  optionValue="id"
                  filter
                  onChange={(e: DropdownChangeEvent) => {
                    setIsDirty(true);
                    setFormCustodioLabId(String(e.value ?? ''));
                  }}
                  className="w-full min-h-[44px] text-base"
                />
              </div>

              <div>
                <label htmlFor="cus-user" className="block text-xs font-semibold mb-1">
                  Operador Designado *
                </label>
                <Dropdown
                  inputId="cus-user"
                  value={formCustodioUserId}
                  options={operadoresElegibles}
                  optionLabel="nombre_completo"
                  optionValue="id"
                  filter
                  onChange={(e: DropdownChangeEvent) => {
                    setIsDirty(true);
                    setFormCustodioUserId(String(e.value ?? ''));
                  }}
                  className="w-full min-h-[44px] text-base"
                />
              </div>

              <div>
                <label htmlFor="cus-doc" className="block text-xs font-semibold mb-1">
                  Resolución / Documento de Designación *
                </label>
                <InputText
                  id="cus-doc"
                  value={formDocumentoDesignacion}
                  maxLength={120}
                  placeholder="Ej. Resolución Decanal N.º 215-2026-UNSCH-FIMGC/D"
                  onChange={(e) => {
                    const val = e.target.value;
                    setIsDirty(true);
                    setFormDocumentoDesignacion(val);
                    if (
                      touchedFields.documento_designacion ||
                      fieldErrors.documento_designacion
                    ) {
                      setFieldErrors(validateDialogFields({ documentoDesignacion: val }));
                    }
                  }}
                  onBlur={() => handleFieldBlur('documento_designacion')}
                  invalid={Boolean(fieldErrors.documento_designacion)}
                  className="w-full min-h-[44px] text-base"
                />
                {fieldErrors.documento_designacion && (
                  <small role="alert" className="block mt-1 text-xs text-utility-error font-medium">
                    {fieldErrors.documento_designacion}
                  </small>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label htmlFor="cus-fecha" className="block text-xs font-semibold mb-1">
                    Fecha de Inicio de Vigencia *
                  </label>
                  <Calendar
                    inputId="cus-fecha"
                    value={formFechaInicio}
                    onChange={(e) => {
                      setIsDirty(true);
                      setFormFechaInicio((e.value as Date | null) ?? new Date());
                    }}
                    dateFormat="yy-mm-dd"
                    showIcon
                    className="w-full"
                    inputClassName="min-h-[44px] text-base"
                  />
                </div>
                <div className="pt-4 flex items-center gap-2 min-h-[44px]">
                  <Checkbox
                    inputId="cus-principal"
                    checked={formEsPrincipal}
                    onChange={(e: CheckboxChangeEvent) => {
                      setIsDirty(true);
                      setFormEsPrincipal(Boolean(e.checked));
                    }}
                  />
                  <label htmlFor="cus-principal" className="text-xs font-medium cursor-pointer">
                    Custodio principal vigente
                  </label>
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={isSubmitting}
              onClick={intentarCerrarDialog}
              className="min-h-[44px] px-4 text-sm"
            />
            {/* Único Button primario dentro del modal activo */}
            <Button
              type="submit"
              label={
                dialogEntityKind === 'laboratorios'
                  ? 'Guardar Laboratorio'
                  : dialogEntityKind === 'facultades'
                    ? 'Guardar Facultad'
                    : dialogEntityKind === 'escuelas'
                      ? 'Guardar Escuela'
                      : 'Guardar Designación'
              }
              icon={primeIcon('pi pi-check')}
              loading={isSubmitting}
              disabled={isSubmitting}
              className="min-h-[44px] px-5 text-sm font-semibold"
            />
          </div>
        </form>
      </Dialog>
    </PageShell>
  );
}

export function OrganizacionScreen() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton width="35%" height="2rem" />
          <Skeleton width="100%" height="3.5rem" />
          <Skeleton width="100%" height="24rem" />
        </div>
      }
    >
      <OrganizacionContent />
    </Suspense>
  );
}
