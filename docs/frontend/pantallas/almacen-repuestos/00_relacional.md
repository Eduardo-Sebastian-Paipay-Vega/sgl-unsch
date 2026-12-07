# 00. Documentación Relacional — SCR-023: Almacén y Despacho de Repuestos Técnicos

> Fuente única de trazabilidad de la pantalla `/almacen-repuestos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-023` |
| **Nombre funcional** | Almacén y Despacho de Repuestos Técnicos |
| **Ruta URL** | `/almacen-repuestos` (`apps/web/src/app/(dashboard)/almacen-repuestos/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-068` (Gestión de existencias, reservas y despacho de repuestos vinculados a mantenimiento/incidencia) |
| **Casos de Uso (CU)** | `CU-MNT-68` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_LAB`, `TECNICO` *(Nota `routes-map.json`: el actor «Encargado de Almacén» no es canónico y se mapea a estos roles)* |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar Existencias y Kardex | Registrar Entrada / Ajuste | Despachar Repuesto a Incidencia (`RF-068`) |
| :--- | :---: | :---: | :---: |
| `ADMIN` | Sí | Sí | Sí |
| `RESPONSABLE_LAB` | Sí | Sí | Sí |
| `TECNICO` | Sí | No (solo consulta/despacho) | Sí |
| `RESPONSABLE_FACULTAD` | Fuera de alcance en pantalla | No | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Controlar el inventario técnico de partes y repuestos (`RAM`, `DISCO`, `FUENTE`, `PLACA`, `CABLE`, `OTRO`), alertar sobre stock crítico y registrar despachos vinculados obligatoriamente a un ticket de incidencia abierto (`tickets_incidencia`).
1. El usuario accede a `/almacen-repuestos` y visualiza alertas de piezas bajo stock mínimo.
2. Busca por `codigo_parte` o `descripcion` y filtra por `categoria` o nivel de stock (`Normal`, `Stock Crítico`, `Agotado`).
3. Presiona `Despachar Repuesto`, selecciona la pieza, cantidad (`>= 1` y `<= stock_disponible`) y vincula obligatoriamente un `incidencia_id` activo (`EN_DIAGNOSTICO` o `EN_ATENCION`).
4. El sistema descuenta el stock y registra el movimiento en el Kardex (`POST /api/v1/mantenimiento/repuestos/despacho`).

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL:**
  - Tabla MVP relacionada (`001_initial_schema.sql` / `004_soporte_mantenimiento_sst.sql`): `tickets_incidencia` (vínculo obligatorio en despacho), `usuarios`, `auditoria_eventos`.
  - Tablas específicas R2 (`repuestos`, `movimientos_repuestos_kardex`): **pendientes de migración SQL en Release 2 (`006+`)**; en etapa actual opera bajo `FRONTEND_FIRST_STUB`.
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/mantenimiento/repuestos/despacho` (`PLANNED` · `RF-068`, R2 · `ADMIN, RESPONSABLE_LAB, TECNICO`)

## 4. Límites Out-of-Scope
- No permitir despachos sin `incidencia_id` válido (previene salidas no trazables).
- No crear un rol «Encargado de Almacén» fuera del catálogo cerrado de 4 roles.
- El consumo de repuestos desde el detalle de incidencia (`RF-029`, R3) pertenece a `SCR-018`.
