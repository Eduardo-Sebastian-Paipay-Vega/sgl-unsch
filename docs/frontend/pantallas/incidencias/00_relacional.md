# 00. Documentación Relacional — SCR-017: Bandeja Operativa de Incidencias y Mesa de Ayuda

> Fuente única de trazabilidad de la pantalla `/incidencias` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-017` |
| **Nombre funcional** | Bandeja Operativa de Incidencias y Mesa de Ayuda |
| **Ruta URL** | `/incidencias` (`apps/web/src/app/(dashboard)/incidencias/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `MVP` |
| **Requisitos Funcionales (RF)** | `RF-018` (Registro de incidencia), `RF-019` (Categorización de falla), `RF-021` (Código correlativo único), `RF-022` (Triaje y priorización automática/asistida), `RF-030` (Seguimiento y transición de estados) |
| **Casos de Uso (CU)** | `CU-INC-18`, `CU-INC-19`, `CU-INC-21`, `CU-INC-22`, `CU-INC-30` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD` (solo lectura), `RESPONSABLE_LAB`, `TECNICO` |
| **Estado / Etapa Datos** | `STUB` · `FRONTEND_FIRST_STUB` (muestra vista estática sin consultar la API) |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar Bandeja | Registrar Incidencia (`RF-018..022`) | Cambiar Estado / Cancelar (`RF-030`) | Ámbito |
| :--- | :---: | :---: | :---: | :--- |
| `ADMIN` | Sí | No (según `POST /api/v1/incidencias`) | Sí | Global institucional |
| `RESPONSABLE_FACULTAD` | Sí (solo lectura) | No (mínimo privilegio) | No (mínimo privilegio) | Laboratorios de su facultad |
| `RESPONSABLE_LAB` | Sí | Sí | Sí | Laboratorios asignados |
| `TECNICO` | Sí | Sí | Sí | Tickets asignados / su ámbito |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Mesa de ayuda técnica para registrar tickets de falla en activos TI o infraestructura de laboratorio, asignar código correlativo (`seq_ticket_incidencia`), categorizar (`HARDWARE`, `SOFTWARE`, `RED`, `ELECTRICA`, `INSTRUMENTAL`, `OTRA`), realizar triaje de prioridad (`BAJA`, `MEDIA`, `ALTA`, `CRITICA`) considerando si afecta práctica en curso, y monitorear el ciclo de vida del ticket.
1. El usuario autenticado accede a `/incidencias` y visualiza KPIs de resumen y la bandeja filtrada según su rol y ámbito.
2. Filtra por estado canónico, prioridad, categoría de falla, laboratorio o búsqueda por código/título.
3. Presiona `+ Registrar Incidencia` (si su rol es `RESPONSABLE_LAB` o `TECNICO`), selecciona laboratorio y activo (validando que no esté `DE_BAJA`), describe la falla, indica si afecta práctica en curso y envía el formulario con `Idempotency-Key`.
4. Al registrar la incidencia, el backend cambia la `condicion_tecnica` del activo afectado a `EN_FALLA` (RN-INC-05, `modelos-estado.md` §1.1) sin alterar `disponibilidad` ni `situacion_patrimonial`.
5. El usuario autorizado puede cancelar una incidencia abierta con motivo obligatorio (`CANCELADA`) o hacer clic en una fila para navegar al detalle operativo (`/incidencias/[id]`, `SCR-018`).

## 3. Flujo de Estados Canónico (`docs/requirements/modelos-estado.md` §2)
- **Estados válidos de `tickets_incidencia.estado`:**
  `REGISTRADA` → `ASIGNADA` → `EN_DIAGNOSTICO` → `EN_ATENCION` → `RESUELTA` → `CERRADA`
  *(Desde `REGISTRADA`, `ASIGNADA`, `EN_DIAGNOSTICO` o `EN_ATENCION` puede transicionar a `CANCELADA` con `motivo_cancelacion` obligatorio).*
- **Reglas clave:**
  - Cualquier transición ilegal devuelve HTTP `422 ILLEGAL_STATE_TRANSITION`.
  - Si el activo está `DE_BAJA`, el registro se rechaza con HTTP `422 ASSET_DECOMMISSIONED`.
  - El eje `condicion_tecnica` del activo pasa a `EN_FALLA` (nunca `EN_MANTENIMIENTO`, que es exclusivo del mantenimiento preventivo).

## 4. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL (`001_initial_schema.sql` y `004_soporte_mantenimiento_sst.sql`):**
  - `tickets_incidencia`: `id`, `codigo_ticket` (`seq_ticket_incidencia`), `activo_id` (FK `activos`), `laboratorio_id` (FK `laboratorios`), `reportado_por_id` (FK `usuarios`), `tecnico_asignado_id` (FK `usuarios`), `titulo_falla`, `descripcion`, `categoria_falla`, `prioridad`, `severidad_reportada`, `afecta_practica_en_curso`, `estado` (default `REGISTRADA`), `motivo_cancelacion`, `fecha_creacion`, `fecha_resolucion`, `fecha_cierre`, `version`, `actualizado_en`.
  - Tablas relacionadas de consulta: `activos` (`codigo_patrimonial_unsch`, `condicion_tecnica`, `situacion_patrimonial`), `laboratorios` (`codigo_sala`, `nombre_lab`), `usuarios` (`nombre_completo`), `auditoria_eventos`.
- **Endpoints API (`routes-map.json`):**
  - `GET /api/v1/incidents` (`STUB` — listado paginado de incidencias; `RF-018`, `RF-030`)
  - `POST /api/v1/incidencias` (`PLANNED` — registro con código correlativo, triaje e `Idempotency-Key`; `RF-018`, `RF-019`, `RF-021`, `RF-022`; roles: `RESPONSABLE_LAB`, `TECNICO`)
  - `POST /api/v1/incidents` (`STUB` — endpoint legado en `support.controller.ts` a alinear con `/api/v1/incidencias`)
  - `PATCH /api/v1/incidencias/{id}/estado` (`PLANNED` — transición/cancelación con control optimista `version`; `RF-030`; roles: `ADMIN`, `RESPONSABLE_LAB`, `TECNICO`)

## 5. Límites Out-of-Scope
- Asignación de técnico (`RF-023`), diagnóstico (`RF-024`), mantenimiento correctivo (`RF-025`), evidencias (`RF-020`, R2) y conformidad (`RF-045`, R2) pertenecen exclusivamente a `SCR-018` (`/incidencias/[id]`).
- Reporte guiado por QR público (`RF-059`) pertenece a `/qr/[codigo]`.
- Docentes y estudiantes no tienen cuenta ni acceso a `/incidencias` (P-03).
- No incorporar roles fuera del catálogo cerrado ni estados fuera de `modelos-estado.md`.
