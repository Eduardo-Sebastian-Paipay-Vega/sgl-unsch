'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PrimeIcon, primeIcon } from '@/shared/components/prime-icon';
import { PageHeader } from '@/shared/components/page-header';
import { PageShell } from '@/shared/components/layout/PageShell';
import { Toolbar } from 'primereact/toolbar';
import { InputText } from 'primereact/inputtext';
import { Password } from 'primereact/password';
import { FloatLabel } from 'primereact/floatlabel';
import { Dropdown, type DropdownChangeEvent } from 'primereact/dropdown';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Paginator, type PaginatorPageChangeEvent } from 'primereact/paginator';
import { Tag } from 'primereact/tag';
import { Chip } from 'primereact/chip';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { RadioButton, type RadioButtonChangeEvent } from 'primereact/radiobutton';
import { MultiSelect, type MultiSelectChangeEvent } from 'primereact/multiselect';
import { Sidebar } from 'primereact/sidebar';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { Skeleton } from 'primereact/skeleton';
import { Toast } from 'primereact/toast';
import { Message } from 'primereact/message';
import { Tooltip } from 'primereact/tooltip';
import {
  CANONICAL_ROLES_CATALOG,
  identityAdapter,
  IdentityAdapterError,
  type CanonicalRoleCode,
  type EstadoCuentaCode,
  type FacultadDTO,
  type IdentityUiSimulationMode,
  type LaboratorioDTO,
  type UsuarioRbacDTO
} from '@/modules/identity/adapters/identity.adapter';

const ESTADO_CUENTA_OPTIONS: Array<{ label: string; value: EstadoCuentaCode }> = [
  { label: 'ACTIVO', value: 'ACTIVO' },
  { label: 'SUSPENDIDO', value: 'SUSPENDIDO' },
  { label: 'INACTIVO', value: 'INACTIVO' }
];

/**
 * SCR-005 (`/usuarios`) — Gestión de Usuarios, Roles y Ámbitos Territoriales.
 * RF-051, RF-002 · CU-SEG-51, CU-AUT-02 · Exclusivo ADMIN.
 * Implementa todos los componentes CMP-001..CMP-007 de `docs/frontend/pantallas/usuarios/01_frontend.md`
 * y los requerimientos del Lote 1:
 * - BreadCrumb + único Button primario (+ Nuevo Usuario)
 * - Toolbar con debounce 300ms + filtros por los 4 roles canónicos cerrados (RN-SEG-24) y estado_cuenta
 * - DataTable + Column + Paginator con cabecera fija, Tag de estado, Chip de ámbitos y protección anti-auto-desactivación
 * - Dialog (dismissableMask={false}) con RadioButton para los 4 roles cerrados (RN-SEG-24) y MultiSelect condicional
 *   según rol (ADMIN -> ámbito global; RESPONSABLE_FACULTAD -> facultades; RESPONSABLE_LAB / TECNICO -> laboratorios, ck_ambito_un_nivel)
 * - Sidebar (Drawer derecho) para inspección y asignación rápida de ámbitos territoriales
 * - ConfirmDialog con verbo específico para suspender/inactivar cuenta o resetear contraseña + protección isDirty (Unsaved Changes Guard)
 * - 5 estados UI completos (Ideal, Loading/Skeleton 6 filas, Empty first-use y no-results, Error con Reintentar, Overflow con Tooltip)
 */
export function UsuariosScreen() {
  const toastRef = useRef<Toast>(null);

  const [uiMode, setUiMode] = useState<IdentityUiSimulationMode>('ideal');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ message: string; traceId: string } | null>(null);

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [rolFilter, setRolFilter] = useState<CanonicalRoleCode | null>(null);
  const [estadoFilter, setEstadoFilter] = useState<EstadoCuentaCode | null>(null);

  const [usuarios, setUsuarios] = useState<UsuarioRbacDTO[]>([]);
  const [facultadesCatalogo, setFacultadesCatalogo] = useState<FacultadDTO[]>([]);
  const [laboratoriosCatalogo, setLaboratoriosCatalogo] = useState<LaboratorioDTO[]>([]);

  const [first, setFirst] = useState<number>(0);
  const [rows, setRows] = useState<number>(15);
  const [lastOpenedUserId, setLastOpenedUserId] = useState<string | null>(null);

  // CMP-004: UserRbacDialog (Dialog alta/edición con MultiSelect condicional y protección isDirty)
  const [dialogVisible, setDialogVisible] = useState<boolean>(false);
  const [editingUserId, setEditingUserId] = useState<string | undefined>(undefined);
  const [editingUserVersion, setEditingUserVersion] = useState<number | undefined>(undefined);
  const [formNombreCompleto, setFormNombreCompleto] = useState<string>('');
  const [formEmail, setFormEmail] = useState<string>('');
  const [formDni, setFormDni] = useState<string>('');
  const [formPassword, setFormPassword] = useState<string>('');
  const [formCodigoUniversitario, setFormCodigoUniversitario] = useState<string>('');
  const [formRol, setFormRol] = useState<CanonicalRoleCode>('RESPONSABLE_LAB');
  const [formAmbitosIds, setFormAmbitosIds] = useState<string[]>([]);

  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [dialogAlert, setDialogAlert] = useState<string | null>(null);

  // CMP-005: ScopeDetailDrawer (Sidebar derecho para inspección y asignación de ámbitos)
  const [drawerVisible, setDrawerVisible] = useState<boolean>(false);
  const [drawerUser, setDrawerUser] = useState<UsuarioRbacDTO | null>(null);
  const [drawerRol, setDrawerRol] = useState<CanonicalRoleCode>('RESPONSABLE_LAB');
  const [drawerAmbitosIds, setDrawerAmbitosIds] = useState<string[]>([]);
  const [drawerDirty, setDrawerDirty] = useState<boolean>(false);
  const [drawerSaving, setDrawerSaving] = useState<boolean>(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);

  // Debounce 300ms en buscador
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setFirst(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Protección Unsaved Changes Guard en navegador si hay cambios sin guardar en modal o drawer
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if ((dialogVisible && isDirty) || (drawerVisible && drawerDirty)) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [dialogVisible, isDirty, drawerVisible, drawerDirty]);

  const cargarUsuarios = useCallback(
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
        const res = await identityAdapter.listarUsuariosRbac({
          mode: activeMode,
          rol: rolFilter,
          estado_cuenta: estadoFilter,
          q: debouncedSearch
        });
        setUsuarios(res.usuarios);
        setFacultadesCatalogo(res.facultadesCatalogo);
        setLaboratoriosCatalogo(res.laboratoriosCatalogo);
      } catch (err) {
        const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-USR-500';
        const message =
          err instanceof Error
            ? err.message
            : 'No se pudo cargar el padrón de operadores.';
        setErrorState({ message, traceId });
        toastRef.current?.show({
          severity: 'error',
          summary: 'Fallo al consultar Usuarios y RBAC',
          detail: `${message} (${traceId})`,
          sticky: true
        });
      } finally {
        setIsLoading(false);
      }
    },
    [uiMode, rolFilter, estadoFilter, debouncedSearch]
  );

  useEffect(() => {
    void cargarUsuarios();
  }, [cargarUsuarios]);

  const handleLimpiarFiltros = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setRolFilter(null);
    setEstadoFilter(null);
    setFirst(0);
    if (uiMode !== 'ideal') {
      setUiMode('ideal');
    }
  };

  // Opciones dinámicas para el MultiSelect de ámbitos según el rol seleccionado (ck_ambito_un_nivel)
  const buildAmbitoOptionsForRole = useCallback(
    (rol: CanonicalRoleCode) => {
      if (rol === 'ADMIN') return [];
      if (rol === 'RESPONSABLE_FACULTAD') {
        return facultadesCatalogo.map((f) => ({
          label: `${f.codigo_oficial} — ${f.nombre}`,
          value: f.id
        }));
      }
      return laboratoriosCatalogo.map((l) => ({
        label: `${l.codigo_sala} — ${l.nombre_lab} (${l.tipo_ambiente})`,
        value: l.id
      }));
    },
    [facultadesCatalogo, laboratoriosCatalogo]
  );

  const modalAmbitoOptions = useMemo(
    () => buildAmbitoOptionsForRole(formRol),
    [buildAmbitoOptionsForRole, formRol]
  );

  const drawerAmbitoOptions = useMemo(
    () => buildAmbitoOptionsForRole(drawerRol),
    [buildAmbitoOptionsForRole, drawerRol]
  );

  const abrirModalNuevoUsuario = () => {
    setEditingUserId(undefined);
    setEditingUserVersion(undefined);
    setFormNombreCompleto('');
    setFormEmail('');
    setFormDni('');
    setFormPassword('');
    setFormCodigoUniversitario('');
    setFormRol('RESPONSABLE_LAB');
    setFormAmbitosIds([]);
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);
    setIsDirty(false);
    setDialogVisible(true);
  };

  const abrirModalEditarUsuario = (usr: UsuarioRbacDTO) => {
    setLastOpenedUserId(usr.id);
    setEditingUserId(usr.id);
    setEditingUserVersion(usr.version);
    setFormNombreCompleto(usr.nombre_completo);
    setFormEmail(usr.email);
    setFormDni(usr.dni ?? '');
    setFormPassword('');
    setFormCodigoUniversitario(usr.codigo_universitario ?? '');
    setFormRol(usr.rol);
    setFormAmbitosIds(usr.ambitos.map((a) => a.entidad_id));
    setFieldErrors({});
    setTouchedFields({});
    setDialogAlert(null);
    setIsDirty(false);
    setDialogVisible(true);
  };

  // CMP-005: Abrir Sidebar (Drawer) para inspección y asignación rápida de ámbitos
  const abrirDrawerAmbitos = (usr: UsuarioRbacDTO) => {
    setLastOpenedUserId(usr.id);
    setDrawerUser(usr);
    setDrawerRol(usr.rol);
    setDrawerAmbitosIds(usr.ambitos.map((a) => a.entidad_id));
    setDrawerDirty(false);
    setDrawerError(null);
    setDrawerVisible(true);
  };

  // Validación del formulario (onBlur primera vez, onChange tras error)
  const validateUserForm = useCallback(
    (override?: Partial<{
      nombre_completo: string;
      email: string;
      dni: string;
      password: string;
      rol: CanonicalRoleCode;
      ambitos_ids: string[];
    }>): Record<string, string> => {
      const errs: Record<string, string> = {};
      const nombre = (override?.nombre_completo ?? formNombreCompleto).trim();
      const email = (override?.email ?? formEmail).trim().toLowerCase();
      const dni = (override?.dni ?? formDni).trim();
      const password = override?.password ?? formPassword;
      const rol = override?.rol ?? formRol;
      const ambitos = override?.ambitos_ids ?? formAmbitosIds;

      if (nombre.length < 2 || nombre.length > 120) {
        errs.nombre_completo = 'Ingresa nombres y apellidos completos (2 a 120 caracteres).';
      }
      if (!/^[^\s@]+@unsch\.edu\.pe$/i.test(email)) {
        errs.email = 'El correo debe pertenecer al dominio institucional @unsch.edu.pe.';
      }
      if (dni.length > 0 && !/^\d{8}$/.test(dni)) {
        errs.dni = 'El DNI debe contener exactamente 8 dígitos numéricos (o dejarse vacío según PM-04).';
      }
      // Solo en el alta: la API exige una contraseña inicial (CreateUserBodyDto, mínimo 8).
      if (!editingUserId && (password.length < 8 || password.length > 128)) {
        errs.password = 'Define una contraseña inicial de 8 a 128 caracteres. La persona podrá cambiarla luego.';
      }
      if (!CANONICAL_ROLES_CATALOG.some((r) => r.codigo_rol === rol)) {
        errs.rol = 'Selecciona uno de los 4 roles del catálogo cerrado (RN-SEG-24).';
      }
      if (rol !== 'ADMIN' && ambitos.length === 0) {
        errs.ambitos_ids =
          rol === 'RESPONSABLE_FACULTAD'
            ? 'Selecciona al menos una facultad para delimitar el ámbito territorial.'
            : 'Selecciona al menos un laboratorio o sala para delimitar el ámbito territorial.';
      }
      return errs;
    },
    [formNombreCompleto, formEmail, formDni, formPassword, editingUserId, formRol, formAmbitosIds]
  );

  const handleFieldBlur = (field: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const errs = validateUserForm();
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (errs[field]) next[field] = errs[field];
      else delete next[field];
      return next;
    });
  };

  const handleRolRadioChange = (e: RadioButtonChangeEvent) => {
    const nextRol = e.value as CanonicalRoleCode;
    setIsDirty(true);
    setFormRol(nextRol);
    // Limpiar ámbitos previos porque cambia el nivel territorial (ck_ambito_un_nivel: FACULTAD vs LABORATORIO vs GLOBAL)
    setFormAmbitosIds([]);
    if (touchedFields.ambitos_ids || fieldErrors.ambitos_ids) {
      setFieldErrors(validateUserForm({ rol: nextRol, ambitos_ids: [] }));
    }
  };

  // Unsaved Changes Guard para Dialog
  const intentarCerrarDialog = () => {
    if (isSubmitting) return;
    if (!isDirty) {
      setDialogVisible(false);
      return;
    }
    confirmDialog({
      header: 'Cambios sin guardar en Usuario',
      message: 'Has modificado los datos o el ámbito del operador. ¿Deseas descartar los cambios?',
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

  // Unsaved Changes Guard para Sidebar (Drawer de ámbitos)
  const intentarCerrarDrawer = () => {
    if (drawerSaving) return;
    if (!drawerDirty) {
      setDrawerVisible(false);
      return;
    }
    confirmDialog({
      header: 'Asignación de ámbitos sin guardar',
      message: 'Modificaste los ámbitos territoriales en el panel lateral. ¿Deseas descartar los cambios?',
      icon: primeIcon('pi pi-exclamation-triangle'),
      acceptLabel: 'Descartar Asignación',
      rejectLabel: 'Continuar Asignando',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: () => {
        setDrawerDirty(false);
        setDrawerVisible(false);
      }
    });
  };

  const handleGuardarUsuario = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const errs = validateUserForm();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsSubmitting(true);
    setDialogAlert(null);

    try {
      const saved = await identityAdapter.guardarUsuarioRbac({
        id: editingUserId,
        nombre_completo: formNombreCompleto,
        email: formEmail.trim().toLowerCase(),
        dni: formDni.trim() || null,
        password: editingUserId ? undefined : formPassword,
        codigo_universitario: formCodigoUniversitario.trim() || null,
        rol: formRol,
        ambitos_ids: formRol === 'ADMIN' ? [] : formAmbitosIds,
        ifMatchVersion: editingUserVersion
      });
      setLastOpenedUserId(saved.id);
      toastRef.current?.show({
        severity: 'success',
        summary: editingUserId ? 'Operador actualizado' : 'Operador registrado',
        detail: `${saved.nombre_completo} (${saved.rol} · If-Match v${saved.version})`,
        life: 4500
      });
      setIsDirty(false);
      setDialogVisible(false);
      await cargarUsuarios('ideal');
    } catch (err) {
      const traceId = err instanceof IdentityAdapterError ? err.traceId : 'TRC-USR-500';
      const msg = err instanceof Error ? err.message : 'Error al guardar operador.';
      setDialogAlert(`${msg} (${traceId})`);
      if (err instanceof IdentityAdapterError && err.field) {
        setFieldErrors((prev) => ({ ...prev, [err.field!]: msg }));
      }
      toastRef.current?.show({
        severity: 'error',
        summary: 'No se pudo guardar el usuario',
        detail: `${msg} — Trace ID: ${traceId}`,
        sticky: true
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuardarAmbitosDesdeDrawer = async () => {
    if (!drawerUser || drawerSaving) return;

    if (drawerRol !== 'ADMIN' && drawerAmbitosIds.length === 0) {
      setDrawerError('Debes asignar al menos una facultad o sala para este rol (ck_ambito_un_nivel).');
      return;
    }

    setDrawerSaving(true);
    setDrawerError(null);

    try {
      const updated = await identityAdapter.guardarUsuarioRbac({
        id: drawerUser.id,
        nombre_completo: drawerUser.nombre_completo,
        email: drawerUser.email,
        dni: drawerUser.dni,
        codigo_universitario: drawerUser.codigo_universitario,
        rol: drawerRol,
        ambitos_ids: drawerRol === 'ADMIN' ? [] : drawerAmbitosIds,
        ifMatchVersion: drawerUser.version
      });
      setDrawerUser(updated);
      setDrawerDirty(false);
      setDrawerVisible(false);
      toastRef.current?.show({
        severity: 'success',
        summary: 'Ámbitos territoriales actualizados',
        detail: `${updated.nombre_completo} → ${
          updated.rol === 'ADMIN'
            ? 'Ámbito Global'
            : `${updated.ambitos.length} ámbito(s) asignado(s)`
        }`,
        life: 4500
      });
      await cargarUsuarios('ideal');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al actualizar ámbitos.';
      setDrawerError(msg);
      toastRef.current?.show({
        severity: 'error',
        summary: 'Fallo al guardar ámbitos',
        detail: msg,
        sticky: true
      });
    } finally {
      setDrawerSaving(false);
    }
  };

  // CMP-006: SecurityConfirmDialog (Confirmación destructiva para cambio de estado o reseteo de contraseña)
  const confirmarCambioEstadoCuenta = (
    usr: UsuarioRbacDTO,
    nuevoEstado: EstadoCuentaCode
  ) => {
    if (usr.es_sesion_actual && nuevoEstado !== 'ACTIVO') return;
    setLastOpenedUserId(usr.id);

    const verbo =
      nuevoEstado === 'SUSPENDIDO'
        ? 'Suspender Cuenta'
        : nuevoEstado === 'INACTIVO'
          ? 'Inactivar Cuenta'
          : 'Reactivar Cuenta';

    confirmDialog({
      header: `${verbo} de Operador (RF-051)`,
      message: `¿Confirmas cambiar el estado de la cuenta de ${usr.nombre_completo} (${usr.email}) a ${nuevoEstado}? Este evento se registrará en la bitácora inmutable WORM (M5).`,
      icon: primeIcon('pi pi-shield'),
      acceptLabel: verbo,
      rejectLabel: 'Cancelar',
      acceptClassName: nuevoEstado === 'ACTIVO' ? '' : 'p-button-danger',
      defaultFocus: 'reject',
      accept: async () => {
        try {
          const updated = await identityAdapter.cambiarEstadoCuentaUsuario(
            usr.id,
            nuevoEstado
          );
          toastRef.current?.show({
            severity: 'info',
            summary: `Estado actualizado a ${updated.estado_cuenta}`,
            detail: `${updated.nombre_completo} (${updated.email})`,
            life: 4500
          });
          await cargarUsuarios('ideal');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Error al cambiar estado de cuenta.';
          toastRef.current?.show({
            severity: 'error',
            summary: 'Operación bloqueada',
            detail: msg,
            sticky: true
          });
        }
      }
    });
  };

  const confirmarReseteoCredenciales = (usr: UsuarioRbacDTO) => {
    setLastOpenedUserId(usr.id);
    confirmDialog({
      header: 'Resetear Contraseña Institucional (RF-051)',
      message: `¿Confirmas emitir un enlace temporal de restablecimiento de contraseña al correo ${usr.email} (${usr.nombre_completo})? Se revocarán sus sesiones activas.`,
      icon: primeIcon('pi pi-key'),
      acceptLabel: 'Resetear Contraseña',
      rejectLabel: 'Cancelar',
      acceptClassName: 'p-button-warning',
      defaultFocus: 'reject',
      accept: async () => {
        try {
          const res = await identityAdapter.resetearCredencialesUsuario(usr.id);
          toastRef.current?.show({
            severity: 'success',
            summary: 'Enlace de reseteo enviado',
            detail: `Correo enviado a ${res.emailDestino} (Auditoría: ${res.correlationId})`,
            life: 4500
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'No se pudo resetear la contraseña.';
          toastRef.current?.show({
            severity: 'error',
            summary: 'Fallo al resetear credenciales',
            detail: msg,
            sticky: true
          });
        }
      }
    });
  };

  const hasActiveFilters = Boolean(
    rolFilter || estadoFilter || debouncedSearch.trim().length > 0
  );

  const pagedUsers = useMemo(
    () => usuarios.slice(first, first + rows),
    [usuarios, first, rows]
  );

  const handlePageChange = (e: PaginatorPageChangeEvent) => {
    setFirst(e.first);
    setRows(e.rows);
  };

  // CMP-002: UserFilterToolbar
  const toolbarStart = (
    <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full">
      <div className="w-full md:w-80">
        <FloatLabel>
          <InputText
            id="usr-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            maxLength={100}
            className="w-full min-h-[44px] text-base"
          />
          <label htmlFor="usr-search">Buscar por nombre, correo o DNI...</label>
        </FloatLabel>
      </div>

      <div className="w-full md:w-60">
        <label htmlFor="usr-rol-filter" className="sr-only">
          Filtrar por rol canónico (RN-SEG-24)
        </label>
        <Dropdown
          inputId="usr-rol-filter"
          value={rolFilter}
          options={CANONICAL_ROLES_CATALOG.map((r) => ({
            label: `${r.codigo_rol}`,
            value: r.codigo_rol
          }))}
          showClear
          placeholder="Todos los roles (4)"
          onChange={(e: DropdownChangeEvent) => {
            setRolFilter((e.value as CanonicalRoleCode | null) ?? null);
            setFirst(0);
          }}
          className="w-full min-h-[44px] text-base"
        />
      </div>

      <div className="w-full md:w-52">
        <label htmlFor="usr-estado-filter" className="sr-only">
          Filtrar por estado de cuenta
        </label>
        <Dropdown
          inputId="usr-estado-filter"
          value={estadoFilter}
          options={ESTADO_CUENTA_OPTIONS}
          showClear
          placeholder="Estado de cuenta"
          onChange={(e: DropdownChangeEvent) => {
            setEstadoFilter((e.value as EstadoCuentaCode | null) ?? null);
            setFirst(0);
          }}
          className="w-full min-h-[44px] text-base"
        />
      </div>
    </div>
  );

  const toolbarEnd = (
    <div className="flex flex-wrap items-center gap-2">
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

  return (
    <PageShell variant="viewport">
      <Toast ref={toastRef} position="top-right" />
      <Tooltip target=".usr-tooltip-target" />
      <ConfirmDialog />

      {/* CMP-001: PageHeader & Breadcrumb + único Button primario (+ Nuevo Usuario) */}
      <div className="shrink-0 flex flex-col gap-4">
        <PageHeader
          title="Gestión de Usuarios, Roles y Ámbitos Territoriales"
          subtitle="Administración de operadores autorizados (ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO) y asignación territorial por facultad o laboratorio (RF-051, RF-002)."
          badges={<Tag value="Catálogo Cerrado 4 Roles · RN-SEG-24" severity="info" className="text-xs" />}
          actions={
            !dialogVisible && !drawerVisible ? (
              <Button
                type="button"
                label="+ Nuevo Usuario"
                icon={primeIcon('user-plus')}
                onClick={abrirModalNuevoUsuario}
                className="w-full sm:w-auto min-h-[40px] px-4 text-sm font-semibold"
              />
            ) : undefined
          }
          toolbarRight={
            <div
              role="group"
              aria-label="Simulador de estados UI de usuarios y RBAC"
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
                    void cargarUsuarios(st.id);
                  }}
                />
              ))}
            </div>
          }
        />

        {/* CMP-002: UserFilterToolbar */}
        <Toolbar
          start={toolbarStart}
          end={toolbarEnd}
          className="rounded-2xl border border-border bg-card p-3 shadow-sm"
        />
      </div>

      {/* CMP-003 & CMP-007: Cuerpo con Vista Fija (Skeleton 6 filas / Error / Empty / DataTable) */}
      <div className="flex-1 min-h-0 flex flex-col">
        {isLoading ? (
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
            {Array.from({ length: 6 }).map((_, rowIdx) => (
              <div key={rowIdx} className="grid grid-cols-6 gap-4 py-2">
                {Array.from({ length: 6 }).map((__, colIdx) => (
                  <Skeleton key={colIdx} height="1.75rem" borderRadius="8px" />
                ))}
              </div>
            ))}
          </div>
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
                label="Reintentar"
                icon={primeIcon('pi pi-refresh')}
                outlined
                severity="secondary"
                className="min-h-[44px]"
                onClick={() => {
                  setUiMode('ideal');
                  void cargarUsuarios('ideal');
                }}
              />
            </div>
          </div>
        ) : usuarios.length === 0 ? (
          <div
            aria-live="polite"
            className="rounded-2xl border border-border bg-card p-8 text-center space-y-4 shadow-sm"
          >
            {hasActiveFilters ? (
              <>
                <Message
                  severity="info"
                  className="w-full justify-center"
                  text="No se encontraron usuarios registrados con los filtros aplicados."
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
                  text="Aún no hay operadores adicionales registrados en el sistema."
                />
                <div>
                  <Button
                    type="button"
                    label="+ Nuevo Usuario"
                    icon={primeIcon('pi pi-user-plus')}
                    outlined
                    severity="secondary"
                    className="min-h-[44px]"
                    onClick={abrirModalNuevoUsuario}
                  />
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <DataTable
              value={pagedUsers}
              dataKey="id"
              scrollable
              scrollHeight="flex"
              stripedRows
              sortMode="single"
              emptyMessage="Sin usuarios registrados."
              rowClassName={(row: UsuarioRbacDTO) => ({
                'bg-accent/50': row.id === lastOpenedUserId
              })}
              className="flex-1 text-sm"
            >
              <Column
                field="nombre_completo"
                header="Operador / Correo"
                sortable
                body={(row: UsuarioRbacDTO) => (
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        data-pr-tooltip={row.nombre_completo}
                        className="usr-tooltip-target font-semibold text-foreground truncate max-w-[220px]"
                      >
                        {row.nombre_completo}
                      </span>
                      {row.es_sesion_actual && (
                        <Tag value="Tú (Sesión actual)" severity="info" className="text-xs" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground font-mono block">
                      {row.email}
                    </span>
                  </div>
                )}
                style={{ minWidth: '260px' }}
              />
              <Column
                field="dni"
                header="DNI"
                sortable
                bodyClassName="tabular-nums"
                body={(row: UsuarioRbacDTO) => (
                  <span className="font-mono text-xs tabular-nums">
                    {row.dni ?? '— (PM-04)'}
                  </span>
                )}
                style={{ minWidth: '115px' }}
              />
              <Column
                field="rol"
                header="Rol RBAC (RN-SEG-24)"
                sortable
                body={(row: UsuarioRbacDTO) => (
                  <Tag
                    value={row.rol}
                    severity={row.rol === 'ADMIN' ? 'warning' : 'info'}
                    className="font-mono text-xs"
                  />
                )}
                style={{ minWidth: '190px' }}
              />
              <Column
                header="Ámbito Territorial (ck_ambito_un_nivel)"
                body={(row: UsuarioRbacDTO) => {
                  if (row.rol === 'ADMIN') {
                    return (
                      <div className="flex items-center gap-1.5">
                        <Chip label="GLOBAL (Todas las facultades y salas)" className="text-xs" />
                      </div>
                    );
                  }
                  const visibleChips = row.ambitos.slice(0, 2);
                  const extraCount = row.ambitos.length - visibleChips.length;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {visibleChips.map((amb) => (
                        <Chip
                          key={amb.id}
                          label={`${amb.codigo}`}
                          className="text-xs font-mono"
                        />
                      ))}
                      {extraCount > 0 && (
                        <Button
                          type="button"
                          label={`+${extraCount} más`}
                          size="small"
                          outlined
                          severity="secondary"
                          onClick={() => abrirDrawerAmbitos(row)}
                          aria-label={`Ver los ${row.ambitos.length} ámbitos asignados a ${row.nombre_completo}`}
                          className="min-h-[32px] px-2 py-0.5 text-xs"
                        />
                      )}
                      <Button
                        type="button"
                        icon={primeIcon('pi pi-sitemap')}
                        size="small"
                        text
                        rounded
                        severity="secondary"
                        onClick={() => abrirDrawerAmbitos(row)}
                        aria-label={`Gestionar ámbitos en panel lateral para ${row.nombre_completo}`}
                        className="min-h-[36px] min-w-[36px]"
                      />
                    </div>
                  );
                }}
                style={{ minWidth: '260px' }}
              />
              <Column
                field="estado_cuenta"
                header="Estado"
                sortable
                body={(row: UsuarioRbacDTO) => (
                  <Tag
                    value={row.estado_cuenta}
                    severity={
                      row.estado_cuenta === 'ACTIVO'
                        ? 'success'
                        : row.estado_cuenta === 'SUSPENDIDO'
                          ? 'warning'
                          : 'danger'
                    }
                  />
                )}
                style={{ minWidth: '130px' }}
              />
              <Column
                field="ultimo_acceso"
                header="Último Acceso"
                sortable
                bodyClassName="tabular-nums"
                body={(row: UsuarioRbacDTO) => (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {row.ultimo_acceso ? row.ultimo_acceso.slice(0, 16).replace('T', ' ') : 'Sin acceso'}
                  </span>
                )}
                style={{ minWidth: '145px' }}
              />
              <Column
                header="Acciones"
                frozen
                alignFrozen="right"
                body={(row: UsuarioRbacDTO) => (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-pencil')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Editar usuario ${row.nombre_completo}`}
                      onClick={() => abrirModalEditarUsuario(row)}
                      className="min-h-[44px] min-w-[44px]"
                    />
                    <Button
                      type="button"
                      icon={primeIcon('pi pi-key')}
                      text
                      rounded
                      severity="secondary"
                      aria-label={`Resetear contraseña de ${row.nombre_completo}`}
                      onClick={() => confirmarReseteoCredenciales(row)}
                      className="min-h-[44px] min-w-[44px]"
                    />
                    <span
                      data-pr-tooltip={
                        row.es_sesion_actual
                          ? 'Protección RBAC: no puedes suspender ni desactivar tu propia cuenta ADMIN en sesión.'
                          : row.estado_cuenta === 'ACTIVO'
                            ? 'Suspender cuenta del operador'
                            : 'Reactivar cuenta del operador'
                      }
                      className="usr-tooltip-target inline-block"
                    >
                      <Button
                        type="button"
                        icon={
                          primeIcon(row.estado_cuenta === 'ACTIVO' ? 'ban' : 'check-circle')
                        }
                        text
                        rounded
                        severity={row.estado_cuenta === 'ACTIVO' ? 'danger' : 'success'}
                        disabled={Boolean(row.es_sesion_actual)}
                        aria-label={
                          row.estado_cuenta === 'ACTIVO'
                            ? `Suspender cuenta de ${row.nombre_completo}`
                            : `Reactivar cuenta de ${row.nombre_completo}`
                        }
                        onClick={() =>
                          confirmarCambioEstadoCuenta(
                            row,
                            row.estado_cuenta === 'ACTIVO' ? 'SUSPENDIDO' : 'ACTIVO'
                          )
                        }
                        className="min-h-[44px] min-w-[44px]"
                      />
                    </span>
                  </div>
                )}
                style={{ width: '156px' }}
              />
            </DataTable>

            <Paginator
              first={first}
              rows={rows}
              totalRecords={usuarios.length}
              rowsPerPageOptions={[15, 30, 50]}
              onPageChange={handlePageChange}
              template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown CurrentPageReport"
              currentPageReportTemplate="{first}–{last} de {totalRecords} operadores"
              className="shrink-0 border-t border-border bg-card px-4 py-2 text-xs"
            />
          </div>
        )}
      </div>

      {/* CMP-004: UserRbacDialog (Catálogo cerrado de 4 roles RN-SEG-24 + MultiSelect condicional) */}
      <Dialog
        visible={dialogVisible}
        modal
        dismissableMask={false}
        closable
        closeOnEscape
        onHide={intentarCerrarDialog}
        header={
          editingUserId
            ? `Editar Operador y Ámbito RBAC (If-Match v${editingUserVersion})`
            : 'Registrar Nuevo Operador Institucional (RF-051 · RN-SEG-24)'
        }
        className="w-[95vw] max-w-[560px]"
      >
        <form onSubmit={handleGuardarUsuario} noValidate className="space-y-4 pt-2">
          {dialogAlert && (
            <Message severity="error" className="w-full justify-start text-xs" text={dialogAlert} />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="usr-form-nombre" className="block text-xs font-semibold mb-1">
                Nombres y Apellidos Completos *
              </label>
              <InputText
                id="usr-form-nombre"
                value={formNombreCompleto}
                onChange={(e) => {
                  const val = e.target.value;
                  setIsDirty(true);
                  setFormNombreCompleto(val);
                  if (touchedFields.nombre_completo || fieldErrors.nombre_completo) {
                    setFieldErrors(validateUserForm({ nombre_completo: val }));
                  }
                }}
                onBlur={() => handleFieldBlur('nombre_completo')}
                invalid={Boolean(fieldErrors.nombre_completo)}
                aria-describedby={fieldErrors.nombre_completo ? 'usr-nombre-err' : undefined}
                placeholder="Ej. Ing. Ana María Quispe Huamán"
                className="w-full min-h-[44px] text-base"
              />
              {fieldErrors.nombre_completo && (
                <small
                  id="usr-nombre-err"
                  role="alert"
                  className="block mt-1 text-xs text-utility-error font-medium"
                >
                  {fieldErrors.nombre_completo}
                </small>
              )}
            </div>

            <div>
              <label htmlFor="usr-form-email" className="block text-xs font-semibold mb-1">
                Correo Institucional (@unsch.edu.pe) *
              </label>
              <InputText
                id="usr-form-email"
                type="email"
                value={formEmail}
                onChange={(e) => {
                  const val = e.target.value.toLowerCase();
                  setIsDirty(true);
                  setFormEmail(val);
                  if (touchedFields.email || fieldErrors.email) {
                    setFieldErrors(validateUserForm({ email: val }));
                  }
                }}
                onBlur={() => handleFieldBlur('email')}
                invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'usr-email-err' : undefined}
                placeholder="operador@unsch.edu.pe"
                className="w-full min-h-[44px] font-mono text-base"
              />
              {fieldErrors.email && (
                <small
                  id="usr-email-err"
                  role="alert"
                  className="block mt-1 text-xs text-utility-error font-medium"
                >
                  {fieldErrors.email}
                </small>
              )}
            </div>

            <div>
              <label htmlFor="usr-form-dni" className="block text-xs font-semibold mb-1">
                DNI (8 dígitos · Opcional PM-04)
              </label>
              <InputText
                id="usr-form-dni"
                value={formDni}
                maxLength={8}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setIsDirty(true);
                  setFormDni(val);
                  if (touchedFields.dni || fieldErrors.dni) {
                    setFieldErrors(validateUserForm({ dni: val }));
                  }
                }}
                onBlur={() => handleFieldBlur('dni')}
                invalid={Boolean(fieldErrors.dni)}
                aria-describedby={fieldErrors.dni ? 'usr-dni-err' : undefined}
                placeholder="8 dígitos numéricos"
                className="w-full min-h-[44px] font-mono text-base tabular-nums"
              />
              {fieldErrors.dni && (
                <small
                  id="usr-dni-err"
                  role="alert"
                  className="block mt-1 text-xs text-utility-error font-medium"
                >
                  {fieldErrors.dni}
                </small>
              )}
            </div>
          </div>

          {!editingUserId && (
            <div>
              <label htmlFor="usr-form-password" className="block text-xs font-semibold mb-1">
                Contraseña inicial *
              </label>
              <Password
                inputId="usr-form-password"
                value={formPassword}
                feedback={false}
                toggleMask
                maxLength={128}
                autoComplete="new-password"
                onChange={(e) => {
                  setIsDirty(true);
                  setFormPassword(e.target.value);
                  if (touchedFields.password || fieldErrors.password) {
                    setFieldErrors(validateUserForm({ password: e.target.value }));
                  }
                }}
                onBlur={() => handleFieldBlur('password')}
                invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'usr-password-err' : undefined}
                placeholder="Mínimo 8 caracteres"
                className="w-full"
                inputClassName="w-full min-h-[44px]"
              />
              {fieldErrors.password && (
                <small
                  id="usr-password-err"
                  role="alert"
                  className="block mt-1 text-xs text-utility-error font-medium"
                >
                  {fieldErrors.password}
                </small>
              )}
            </div>
          )}

          {/* Selector de los 4 roles cerrados (RN-SEG-24) con RadioButton */}
          <fieldset className="rounded-xl border border-border p-3.5 space-y-2.5">
            <legend className="text-xs font-semibold px-1">
              Rol Canónico del Sistema (Catálogo Cerrado · RN-SEG-24) *
            </legend>
            <div className="space-y-2">
              {CANONICAL_ROLES_CATALOG.map((rolItem) => (
                <div
                  key={rolItem.codigo_rol}
                  className="flex items-start gap-2.5 p-2 rounded-lg border border-border bg-soft/60"
                >
                  <RadioButton
                    inputId={`rol-radio-${rolItem.codigo_rol}`}
                    name="rol_rbac"
                    value={rolItem.codigo_rol}
                    checked={formRol === rolItem.codigo_rol}
                    onChange={handleRolRadioChange}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`rol-radio-${rolItem.codigo_rol}`}
                    className="text-xs cursor-pointer flex-1"
                  >
                    <span className="font-mono font-bold text-brand-primary">
                      {rolItem.codigo_rol}
                    </span>{' '}
                    — <span className="font-semibold text-foreground">{rolItem.nombre}</span>
                    <span className="block text-muted-foreground mt-0.5">
                      {rolItem.descripcion}
                    </span>
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          {/* MultiSelect condicional según rol (ck_ambito_un_nivel) */}
          {formRol === 'ADMIN' ? (
            <Message
              severity="info"
              className="w-full justify-start text-xs"
              text="Ámbito global automático: el rol ADMIN tiene jurisdicción sobre todas las facultades y laboratorios sin filas en ambitos_usuario (RN-SEG-06)."
            />
          ) : (
            <div>
              <label htmlFor="usr-form-ambitos" className="block text-xs font-semibold mb-1">
                {formRol === 'RESPONSABLE_FACULTAD'
                  ? 'Facultades Asignadas (`ambitos_usuario` · Nivel Facultad) *'
                  : 'Laboratorios y Salas Asignadas (`ambitos_usuario` · Nivel Laboratorio) *'}
              </label>
              <MultiSelect
                inputId="usr-form-ambitos"
                value={formAmbitosIds}
                options={modalAmbitoOptions}
                optionLabel="label"
                optionValue="value"
                filter
                display="chip"
                maxSelectedLabels={3}
                placeholder={
                  formRol === 'RESPONSABLE_FACULTAD'
                    ? 'Seleccionar una o más facultades...'
                    : 'Seleccionar uno o más laboratorios...'
                }
                onChange={(e: MultiSelectChangeEvent) => {
                  const nextIds = (e.value as string[]) ?? [];
                  setIsDirty(true);
                  setFormAmbitosIds(nextIds);
                  if (touchedFields.ambitos_ids || fieldErrors.ambitos_ids) {
                    setFieldErrors(validateUserForm({ ambitos_ids: nextIds }));
                  }
                }}
                onBlur={() => handleFieldBlur('ambitos_ids')}
                invalid={Boolean(fieldErrors.ambitos_ids)}
                className="w-full min-h-[44px] text-base"
              />
              {fieldErrors.ambitos_ids && (
                <small role="alert" className="block mt-1 text-xs text-utility-error font-medium">
                  {fieldErrors.ambitos_ids}
                </small>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              type="button"
              label="Cancelar"
              outlined
              severity="secondary"
              disabled={isSubmitting}
              onClick={intentarCerrarDialog}
              className="min-h-[44px] px-4 text-sm"
            />
            <Button
              type="submit"
              label="Guardar Usuario"
              icon={primeIcon('pi pi-check')}
              loading={isSubmitting}
              disabled={isSubmitting}
              className="min-h-[44px] px-5 text-sm font-semibold"
            />
          </div>
        </form>
      </Dialog>

      {/* CMP-005: ScopeDetailDrawer (Sidebar lateral para inspección y asignación de ámbitos territoriales) */}
      <Sidebar
        visible={drawerVisible}
        position="right"
        onHide={intentarCerrarDrawer}
        ariaCloseLabel="Cerrar panel de ámbitos territoriales"
        className="w-full sm:w-[420px]"
        header={
          <div className="flex items-center gap-2">
            <PrimeIcon name="pi-sitemap" className="w-4 h-4 text-brand-primary" />
            <span className="font-bold text-base">
              Asignación de Ámbitos Territoriales
            </span>
          </div>
        }
      >
        {drawerUser && (
          <div className="space-y-5 pt-2">
            <div className="rounded-xl border border-border bg-soft p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Tag value={drawerUser.rol} severity="info" className="font-mono text-xs" />
                <Tag
                  value={drawerUser.estado_cuenta}
                  severity={
                    drawerUser.estado_cuenta === 'ACTIVO'
                      ? 'success'
                      : drawerUser.estado_cuenta === 'SUSPENDIDO'
                        ? 'warning'
                        : 'danger'
                  }
                />
              </div>
              <h3 className="text-base font-bold text-foreground m-0">
                {drawerUser.nombre_completo}
              </h3>
              <p className="text-xs font-mono text-muted-foreground m-0">
                {drawerUser.email}
              </p>
            </div>

            {drawerError && (
              <Message
                severity="error"
                className="w-full justify-start text-xs"
                text={drawerError}
              />
            )}

            <div className="space-y-2">
              <label htmlFor="drawer-rol-select" className="block text-xs font-semibold">
                Rol Canónico (RN-SEG-24)
              </label>
              <Dropdown
                inputId="drawer-rol-select"
                value={drawerRol}
                options={CANONICAL_ROLES_CATALOG.map((r) => ({
                  label: `${r.codigo_rol} — ${r.nombre}`,
                  value: r.codigo_rol
                }))}
                onChange={(e: DropdownChangeEvent) => {
                  const nextRol = e.value as CanonicalRoleCode;
                  setDrawerDirty(true);
                  setDrawerRol(nextRol);
                  setDrawerAmbitosIds([]);
                }}
                className="w-full min-h-[44px] text-sm"
              />
            </div>

            {drawerRol === 'ADMIN' ? (
              <Message
                severity="info"
                className="w-full justify-start text-xs"
                text="El rol ADMIN posee ámbito global sobre toda la universidad."
              />
            ) : (
              <div className="space-y-2">
                <label htmlFor="drawer-ambitos-ms" className="block text-xs font-semibold">
                  {drawerRol === 'RESPONSABLE_FACULTAD'
                    ? 'Facultades Asignadas (MultiSelect)'
                    : 'Salas / Laboratorios Asignados (MultiSelect)'}
                </label>
                <MultiSelect
                  inputId="drawer-ambitos-ms"
                  value={drawerAmbitosIds}
                  options={drawerAmbitoOptions}
                  optionLabel="label"
                  optionValue="value"
                  filter
                  display="chip"
                  maxSelectedLabels={2}
                  placeholder="Seleccionar ámbitos..."
                  onChange={(e: MultiSelectChangeEvent) => {
                    setDrawerDirty(true);
                    setDrawerAmbitosIds((e.value as string[]) ?? []);
                  }}
                  className="w-full min-h-[44px] text-sm"
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase m-0">
                Ámbitos Actualmente Vinculados ({drawerUser.ambitos.length})
              </p>
              {drawerUser.rol === 'ADMIN' ? (
                <Chip label="Jurisdicción Global OTIC-UNSCH" className="text-xs" />
              ) : drawerUser.ambitos.length === 0 ? (
                <p className="text-xs text-muted-foreground m-0">
                  Sin ámbitos asignados.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-56 overflow-y-auto pr-1">
                  {drawerUser.ambitos.map((amb) => (
                    <div
                      key={amb.id}
                      className="rounded-lg border border-border bg-card p-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-brand-primary mr-2">
                          {amb.codigo}
                        </span>
                        <span className="text-foreground">{amb.nombre}</span>
                      </div>
                      <Tag value={amb.tipo} severity="secondary" className="text-xs" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
              <Button
                type="button"
                label="Cerrar"
                outlined
                severity="secondary"
                disabled={drawerSaving}
                onClick={intentarCerrarDrawer}
                className="min-h-[44px]"
              />
              {/* Único Button primario en el Sidebar */}
              <Button
                type="button"
                label="Aplicar Ámbitos"
                icon={primeIcon('pi pi-check')}
                loading={drawerSaving}
                disabled={drawerSaving || !drawerDirty}
                onClick={() => void handleGuardarAmbitosDesdeDrawer()}
                className="min-h-[44px] font-semibold"
              />
            </div>
          </div>
        )}
      </Sidebar>
    </PageShell>
  );
}
