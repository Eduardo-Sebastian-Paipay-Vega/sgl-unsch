# 00. Documentación Relacional — SCR-020: Seguridad y Salud en el Trabajo (SST), Hojas MSDS e Inspecciones

> Fuente única de trazabilidad de la pantalla `/sst` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-020` |
| **Nombre funcional** | Seguridad y Salud en el Trabajo (SST), Hojas MSDS e Inspecciones |
| **Ruta URL** | `/sst` (`apps/web/src/app/(dashboard)/sst/page.tsx`, pestañas con `?tab=msds\|epp\|dispositivos`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `MVP` |
| **Requisitos Funcionales (RF)** | `RF-080` (Repositorio de Hojas MSDS y verificación de EPP por práctica), `RF-082` (Catálogo e inspecciones de dispositivos de emergencia SST) |
| **Casos de Uso (CU)** | `CU-SOP-80`, `CU-SOP-82` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `RESPONSABLE_FACULTAD` (solo consulta), `RESPONSABLE_LAB`, `TECNICO` |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar MSDS, EPP y Dispositivos | Registrar Verificación EPP (`RF-080`) | Registrar Inspección Dispositivo (`RF-082`) |
| :--- | :---: | :---: | :---: |
| `ADMIN` | Sí | Sí | Sí |
| `RESPONSABLE_FACULTAD` | Sí (solo lectura) | No (mínimo privilegio) | No (mínimo privilegio) |
| `RESPONSABLE_LAB` | Sí | Sí | Sí |
| `TECNICO` | Sí | Sí | Sí |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Gestionar la seguridad química y física de los laboratorios UNSCH para cumplimiento de SUNEDU (CBC IV): consulta rápida de Hojas de Datos de Seguridad (`hojas_seguridad_msds`), registro inmutable de verificación de Equipos de Protección Personal antes de prácticas (`verificaciones_epp_practica`) e inventario e inspección periódica de dispositivos de emergencia (`dispositivos_emergencia_sst` e `inspecciones_dispositivos_sst`).
1. Usuario accede a `/sst` y navega entre 3 pestañas sincronizadas con query param (`?tab=`):
   - **Tab 1 — Hojas MSDS (`RF-080`):** Busca sustancias por `codigo_sustancia` o `nombre_sustancia`, visualiza `pictogramas_sga`, `epp_obligatorio`, `instrucciones_emergencia` y abre el PDF oficial (`documento_url`).
   - **Tab 2 — Verificación EPP (`RF-080`):** Registra conformidad de EPP para una práctica (`laboratorio_id`, `sesion_referencia`, `epp_exigido`, `conformidad_total`, `observaciones`) en tabla *append-only*.
   - **Tab 3 — Dispositivos e Inspecciones SST (`RF-082`):** Consulta extintores, duchas de emergencia, lavaojos, botiquines, detectores de humo y alarmas con su `estado_operativo` (`VIGENTE`, `OBSERVADO`, `VENCIDO`) y registra nuevas inspecciones (`CONFORME` | `NO_CONFORME`).

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL (`004_soporte_mantenimiento_sst.sql`):**
  - `hojas_seguridad_msds`: `id`, `codigo_sustancia` (uppercase único), `nombre_sustancia`, `pictogramas_sga` (JSONB), `epp_obligatorio` (JSONB), `instrucciones_emergencia`, `documento_url`, `vigente`, `version`.
  - `verificaciones_epp_practica` (*append-only* via `trg_verificaciones_epp_append_only`): `id`, `laboratorio_id`, `sesion_referencia`, `responsable_id`, `epp_exigido` (JSONB), `conformidad_total`, `observaciones`, `registrado_en`.
  - `dispositivos_emergencia_sst`: `id`, `laboratorio_id`, `codigo_dispositivo`, `tipo_dispositivo` (`EXTINTOR | DUCHA_EMERGENCIA | LAVAOJOS | BOTIQUIN | DETECTOR_HUMO | ALARMA`), `ubicacion_detalle`, `fecha_vencimiento_carga`, `estado_operativo` (`VIGENTE | OBSERVADO | VENCIDO`), `version`.
  - `inspecciones_dispositivos_sst` (*append-only* via `trg_inspecciones_sst_append_only`): `id`, `dispositivo_id`, `inspector_id`, `checklist_resultado` (JSONB), `resultado` (`CONFORME | NO_CONFORME`), `observaciones`, `inspeccionado_en`.
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/sst/verificaciones-epp` (`PLANNED` · `RF-080` · `ADMIN, RESPONSABLE_LAB, TECNICO`)
  - `POST /api/v1/sst/inspecciones-dispositivos` (`PLANNED` · `RF-082` · `ADMIN, RESPONSABLE_LAB, TECNICO`)
  - *(Consultas GET de catálogo MSDS, dispositivos e historial: contratos a completar en `support/sst` durante implementación).*

## 4. Límites Out-of-Scope
- No permitir editar o eliminar registros ya insertados en `verificaciones_epp_practica` ni `inspecciones_dispositivos_sst` (protegidos por triggers *append-only* en PostgreSQL).
- No incorporar módulos de historia clínica ocupacional ni reportes externos no contemplados en `RF-080` y `RF-082`.
