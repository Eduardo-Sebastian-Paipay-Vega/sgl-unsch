# 00. Documentación Relacional — SCR-005: Gestión de Usuarios, Roles y Ámbitos Territoriales

> Fuente única de trazabilidad de la pantalla `/usuarios` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-005` |
| **Nombre funcional** | Gestión de Usuarios, Roles y Ámbitos Territoriales |
| **Ruta URL** | `/usuarios` |
| **Archivo Frontend** | `apps/web/src/app/(dashboard)/usuarios/page.tsx` (`PLANNED`) |
| **Módulo** | `M1 identity` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-051`, `RF-002` |
| **Casos de Uso (CU)** | `CU-SEG-51`, `CU-AUT-02` |
| **Actores / Roles RBAC** | `ADMIN` (exclusivo) |
| **Estado / Etapa Datos** | `SPEC` (`PLANNED` en `routes-map.json`) · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Administrar el ciclo de vida de los operadores del sistema (`usuarios`), asignar exclusivamente uno de los 4 roles del catálogo cerrado (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` — `RN-SEG-24`) y delimitar su ámbito territorial (`ambitos_usuario`).
1. `ADMIN` accede a `/usuarios` para visualizar el padrón de operadores habilitados.
2. Filtra por rol, `estado_cuenta` (`ACTIVO` / `SUSPENDIDO` / `INACTIVO`) o busca por nombre/correo/DNI.
3. Presiona `"+ Nuevo Usuario"` para abrir el diálogo de alta.
4. Ingresa `nombre_completo`, `email` (`@unsch.edu.pe`), `dni` (opcional según decisión PM-04 en migración `002`, 8 dígitos si se registra) y selecciona el rol.
5. Según el rol (`ck_ambito_un_nivel`): `ADMIN` no lleva filas en `ambitos_usuario` (ámbito global); `RESPONSABLE_FACULTAD` selecciona facultades; `RESPONSABLE_LAB` y `TECNICO` seleccionan laboratorios.
6. Guarda con cabecera `If-Match` en ediciones; cambia estados de cuenta o solicita reseteo de contraseña mediante confirmación explícita, generando traza inmutable en `auditoria_eventos`.

## 3. Relaciones con Base de Datos y Endpoints
- **Tablas BD reales relacionadas (`001_initial_schema.sql`, `002_identidad_integridad.sql`):**
  - `usuarios` (`id`, `email` con `ck_usuarios_email_minusculas`, `password_hash`, `nombre_completo`, `dni` nullable por PM-04, `codigo_universitario`, `estado_cuenta` IN `'ACTIVO'|'SUSPENDIDO'|'INACTIVO'`, `ultimo_acceso`, `version`, `creado_en`, `actualizado_en`).
  - `roles` (`id`, `codigo_rol` IN `'ADMIN'|'RESPONSABLE_FACULTAD'|'RESPONSABLE_LAB'|'TECNICO'`, `nombre`, `descripcion`).
  - `usuario_roles` (`usuario_id`, `rol_id`, `asignado_en`, `asignado_por_id`).
  - `ambitos_usuario` (`id`, `usuario_id`, `facultad_id`, `laboratorio_id`, `asignado_en`, `asignado_por_id`, restricción `ck_ambito_un_nivel` e índices `uq_ambito_facultad`, `uq_ambito_laboratorio`).
  - `auditoria_eventos` (WORM, registro de alta, cambio de rol/ámbito y cambio de estado).
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `POST /api/v1/usuarios` (`PLANNED`, `ADMIN`, `RF-051`, `CU-SEG-51`)
  - `PATCH /api/v1/usuarios/{id}/estado` (`PLANNED`, `ADMIN`, `RF-051`, `CU-SEG-51`)
  - `GET /api/v1/auth/profile/:id` (`STUB` heredado en `identity.controller.ts`, `replacedBy: ["GET /api/v1/usuarios/{id} (no declarado en fichas)"]`)
  - *Previstos en `m1-identity.md` (pendientes de alta en `routes-map.json`):* `GET /api/v1/usuarios`, `PATCH /api/v1/usuarios/{id}`, `POST /api/v1/usuarios/{id}/reset-password`.

## 4. Límites Out-of-Scope
- Prohibido crear roles nuevos o sinónimos fuera de `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB` y `TECNICO` (`PLAN_MAESTRO.md` §VI).
- Prohibido crear cuentas para docentes o estudiantes (`P-03`).
- Prohibido permitir que el `ADMIN` en sesión desactive o suspenda su propia cuenta.
- Prohibido mezclar `facultad_id` y `laboratorio_id` en una misma fila de `ambitos_usuario` (`ck_ambito_un_nivel`).
