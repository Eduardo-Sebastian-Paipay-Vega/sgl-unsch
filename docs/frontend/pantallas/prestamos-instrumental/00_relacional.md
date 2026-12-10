# 00. Documentación Relacional — SCR-021: Préstamo de Kits de Instrumental Menor y Firma Digital

> Fuente única de trazabilidad de la pantalla `/prestamos-instrumental` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-021` |
| **Nombre funcional** | Préstamo de Kits de Instrumental Menor y Firma Digital |
| **Ruta URL** | `/prestamos-instrumental` (`apps/web/src/app/(dashboard)/prestamos-instrumental/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `MVP` |
| **Requisitos Funcionales (RF)** | `RF-084` (Despacho de kits de instrumental menor con checklist y aceptación digital táctil, C-19) |
| **Casos de Uso (CU)** | `CU-SOP-84` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `TECNICO`, `RESPONSABLE_LAB` |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar Préstamos Activos | Despachar Kit con Checklist y Firma (`RF-084`) | Registrar Devolución |
| :--- | :---: | :---: | :---: |
| `TECNICO` | Sí | Sí | Sí |
| `RESPONSABLE_LAB` | Sí | Sí | Sí |
| `ADMIN` | Fuera de alcance en pantalla | No | No |
| `RESPONSABLE_FACULTAD` | Fuera de alcance en pantalla | No | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Control de despacho y devolución en mostrador de kits de instrumental menor y herramientas para prácticas académicas, validando checklist de ítems entregados y capturando aceptación táctil del receptor (`receptor_identificacion`, `receptor_nombre`, `trazo_aceptacion_hash` SHA-256).
1. `TECNICO` o `RESPONSABLE_LAB` accede a `/prestamos-instrumental` y visualiza la terminal de despacho junto con la bandeja de préstamos en estado `ABIERTO`.
2. Selecciona `laboratorio_id`, ingresa `receptor_identificacion` (DNI/código universitario) y `receptor_nombre`.
3. Marca en `items_checklist` los componentes del kit verificados físicamente en mostrador.
4. El solicitante realiza el trazo de aceptación en el panel táctil (en móvil/tablet se expande a modal de pantalla completa); el cliente genera el hash SHA-256 (`trazo_aceptacion_hash`, 64 chars hex) y envía el despacho (`ABIERTO`).
5. Al finalizar la práctica, el técnico recibe el kit, registra el estado de devolución (`DEVUELTO` o `DEVUELTO_CON_OBSERVACION` con `observaciones_devolucion` obligatoria).

## 3. Flujo de Estados Canónico (`004_soporte_mantenimiento_sst.sql`)
- **Estados de `prestamos_kits_instrumental.estado`:**
  `ABIERTO` → `DEVUELTO` | `DEVUELTO_CON_OBSERVACION`
- **Nota de privacidad y esquema:** La tabla persiste `trazo_aceptacion_hash CHAR(64)` (resumen criptográfico del trazo) y `version` para concurrencia optimista.

## 4. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL (`004_soporte_mantenimiento_sst.sql`):**
  - `prestamos_kits_instrumental`: `id`, `laboratorio_id` (FK `laboratorios`), `responsable_entrega_id` (FK `usuarios`), `receptor_identificacion`, `receptor_nombre`, `items_checklist` (JSONB), `trazo_aceptacion_hash` (`CHAR(64)`), `estado`, `entregado_en`, `devuelto_en`, `observaciones_devolucion`, `version`.
  - Tablas relacionadas: `laboratorios`, `usuarios`.
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/prestamos/kits/despacho-checklist` (`PLANNED` · `RF-084` · `TECNICO, RESPONSABLE_LAB`)
  - `POST /api/v1/incidents/loans/kits` (`STUB` en `support.controller.ts` · `RF-084` · `TECNICO, RESPONSABLE_LAB`)

## 5. Límites Out-of-Scope
- Préstamos individuales de activos patrimoniales (`RF-048`, R3, módulo `M2 assets`, endpoints `/api/v1/prestamos`) están fuera del alcance de `SCR-021`.
- Docentes y estudiantes no inician sesión en SGL-UNSCH; solo se identifican en mostrador mediante `receptor_identificacion` y trazo táctil.
