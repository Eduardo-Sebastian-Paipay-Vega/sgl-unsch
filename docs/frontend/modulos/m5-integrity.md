# Especificación de Pantallas — Módulo: M5 integrity

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **1**.

---

## SCR-031 — Visor de Pistas de Auditoría Inmutables (WORM) (`/auditoria`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/auditoria` · **Grupo:** `internal` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** RF-037
- **Casos de Uso (CU):** CU-SEG-37
- **Roles RBAC:** ADMIN

### 2. Propósito y Flujo de Usuario
- **Propósito:** Inspección forense de pistas de auditoría inmutables (Write Once, Read Many): registro criptográficamente seguro de todas las operaciones del sistema (altas, modificaciones, eliminaciones, accesos y cambios de rol) con identificación de usuario, IP, traceId y diferencias en formato JSON (diff antes/después).
1. Administrador accede a /auditoria para investigar eventos o cambios patrimoniales sensibles.
2. Aplica filtros por usuario, entidad (Activo, Incidencia, Usuario, Sala), tipo de evento (CREATE, UPDATE, DELETE, LOGIN) o rango de fechas.
3. Explora las entradas en la tabla de auditoría inmutable.
4. Hace clic en una entrada para abrir el visor de diferencias JSON destacando en verde lo agregado y en rojo lo modificado/eliminado.
5. Exporta la evidencia con firma criptográfica para peritajes o auditorías de control interno.

### 3. Propuesta de Layout y Componentes
- **Layout:** IntranetShell + EnterpriseSidebar + Vista Fija (Filtros superiores + DataTable con visor JSON expandible)
- Filtros por Entidad, Acción, Usuario y Rango de Fechas (PrimeReact Dropdown, Calendar, InputText)
- Tabla de auditoría con ordenamiento temporal descendente inmutable (PrimeReact DataTable, Column, Tag)
- Visor interactivo de diffs JSON (antes vs después) (Componente de código con syntax highlighting)
- Modal de verificación de integridad de cadena de bloques / hashes (PrimeReact Dialog, Button)
- Toast de notificaciones (PrimeReact Toast)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `entidad` | string | No | Nombre de tabla o módulo | filtro |
| `accion` | enum | No | CREATE | UPDATE | DELETE | LOGIN | LOGOUT | filtro |
| `usuario_id` | uuid | No | UUID de usuario | filtro |
| `fecha_inicio` | date | No | Fecha válida | filtro |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Table con 10 filas
- **Empty:** Empty State: "No se encontraron eventos de auditoría para los criterios seleccionados"
- **Error:** Error 403 si el usuario no es ADMIN o 500 ante fallo en la base WORM
- **Móvil (<768px):** En móvil la tabla muestra vista resumida y abre el visor de diffs en Drawer de pantalla completa

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/integrity/audit-logs, GET /api/v1/integrity/audit-logs/:id, POST /api/v1/integrity/audit-logs/verify-hash
- [ ] Acceso restringido de manera absoluta al rol ADMIN con verificación de sesión MFA/token activo.
- [ ] Muestra de forma exacta los valores anteriores y nuevos en formato JSON diff.
- [ ] Verifica la integridad de la secuencia mediante función hash criptográfica SHA-256.

---
