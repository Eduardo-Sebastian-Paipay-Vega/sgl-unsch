# 00. Documentación Relacional — SCR-003: Inicio de Sesión Institucional (Autenticación y RBAC)

> Fuente única de trazabilidad de la pantalla `/login` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-003` |
| **Nombre funcional** | Inicio de Sesión Institucional (Autenticación y RBAC) |
| **Ruta URL** | `/login` |
| **Archivo Frontend** | `apps/web/src/app/(auth)/login/page.tsx` |
| **Módulo** | `M1 identity` |
| **Grupo / Superficie** | `auth` |
| **Requisitos Funcionales (RF)** | `RF-001` |
| **Casos de Uso (CU)** | `CU-AUT-01` |
| **Actores / Roles RBAC** | `publico` (emite sesión RBAC para catálogo cerrado: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) |
| **Estado / Etapa Datos** | `SPEC` (`STUB` en ruta frontend y endpoint login) · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Autenticar a los operadores institucionales del sistema (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) emitiendo cookies `HttpOnly` (`SameSite=Strict`) con tokens JWT y derivando al dashboard operativo (`/inicio`) o a `?returnUrl=` validado.
1. Usuario accede a `/login` directamente o redirigido desde una ruta protegida con `?returnUrl=...`.
2. Ingresa su correo institucional (`@unsch.edu.pe`, normalizado a minúsculas según `ck_usuarios_email_minusculas`) y contraseña.
3. Opcionalmente marca `remember_me` ("Mantener sesión en este equipo").
4. El cliente valida el formato con Zod (`onBlur` inicial, `onChange` tras error) antes de enviar.
5. El backend verifica credenciales, `estado_cuenta = 'ACTIVO'` (rechaza `SUSPENDIDO`/`INACTIVO`), aplica bloqueo/retardo tras 5 intentos fallidos consecutivos (`RN-SEG-03` en Redis), registra evento en `auditoria_eventos` y fija cookie `HttpOnly` segura.
6. El frontend redirige al usuario a `/inicio` o a la ruta interna segura indicada en `returnUrl`.

## 3. Relaciones con Base de Datos y Endpoints
- **Tablas BD reales relacionadas (`001_initial_schema.sql`, `002_identidad_integridad.sql`):**
  - `usuarios` (`id`, `email` con `ck_usuarios_email_minusculas`, `password_hash`, `nombre_completo`, `estado_cuenta` IN `'ACTIVO'|'SUSPENDIDO'|'INACTIVO'`, `ultimo_acceso`, `version`).
  - `roles` (`id`, `codigo_rol` IN `'ADMIN'|'RESPONSABLE_FACULTAD'|'RESPONSABLE_LAB'|'TECNICO'`, `nombre`).
  - `usuario_roles` (`usuario_id`, `rol_id`, `asignado_en`).
  - `ambitos_usuario` (`usuario_id`, `facultad_id`, `laboratorio_id`) — carga del ámbito territorial de sesión.
  - `auditoria_eventos` (`usuario_id`, `accion`, `entidad`, `entidad_id`, `detalles`, `direccion_ip`, `agente_usuario`, `correlation_id`, `fecha_evento`) — registro WORM de acceso exitoso/fallido.
- **Endpoints API (`docs/arquitectura/routes-map.json`):**
  - `POST /api/v1/auth/login` (`STUB` en `apps/api/src/modules/identity/identity.controller.ts`, `auth: public`, `RF-001`, `CU-AUT-01`).
  - `POST /api/v1/auth/logout` (`PLANNED`, `auth: jwt`, `RF-001`, `CU-AUT-01` — revocación de sesión en Redis).
  - *Brecha registrada:* `m1-identity.md` prevé `GET /api/v1/identity/auth/me`, mientras que `routes-map.json` registra `GET /api/v1/auth/profile/:id` (`STUB`, `replacedBy: ["GET /api/v1/usuarios/{id} (no declarado en fichas)"]`); la sesión actual debe resolverse vía endpoint `/me` sin `:id` arbitrario para evitar IDOR.

## 4. Límites Out-of-Scope
- No incluir auto-registro público, recuperación de contraseña sin mediación de `ADMIN` ni login social/OAuth externo.
- Prohibido almacenar JWT en `localStorage` o `sessionStorage`; uso exclusivo de cookies `HttpOnly`.
- Docentes y estudiantes no tienen cuenta en el MVP (`PLAN_MAESTRO.md` §VI).
- No aceptar `returnUrl` hacia dominios externos (prevención de Open Redirect).
