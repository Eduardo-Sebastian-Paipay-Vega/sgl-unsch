# Índice Maestro de Pantallas (Frontend-First / SDD) — sgl-unsch

Fuente única: `docs/frontend/screens-spec.json` · Fecha: **2026-11-25** · Módulos: **8** · Pantallas: **50**.

## Resumen por Módulo
| Módulo | Pantallas | Archivo de Especificación |
| :--- | :---: | :--- |
| **portal-publico** | 1 | `docs/frontend/modulos/portal-publico.md` |
| **M2 assets** | 12 | `docs/frontend/modulos/m2-assets.md` |
| **M1 identity** | 4 | `docs/frontend/modulos/m1-identity.md` |
| **M3 support** | 8 | `docs/frontend/modulos/m3-support.md` |
| **M4 analytics** | 7 | `docs/frontend/modulos/m4-analytics.md` |
| **M5 integrity** | 1 | `docs/frontend/modulos/m5-integrity.md` |
| **M6 academic** | 4 | `docs/frontend/modulos/m6-academic.md` |
| **sistema-errores** | 13 | `docs/frontend/modulos/sistema-errores.md` |

## Matriz Completa de Pantallas
| ID | Ruta | Módulo | RF | CU | Roles | Estado | Datos |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `SCR-001` | `/` | portal-publico | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-002` | `/qr/[codigo]` | M2 assets | RF-047, RF-059 | CU-ACT-47, CU-MNT-59 | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-003` | `/login` | M1 identity | RF-001 | CU-AUT-01 | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-004` | `/organizacion` | M1 identity | RF-003, RF-004, RF-005, RF-006 | CU-ORG-03, CU-ORG-04, CU-ORG-05, CU-ORG-06 | ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-005` | `/usuarios` | M1 identity | RF-051, RF-002 | CU-SEG-51, CU-AUT-02 | ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-006` | `/laboratorios` | M1 identity | RF-005 | CU-ORG-05 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-007` | `/activos` | M2 assets | RF-016, RF-017 | CU-ACT-16, CU-ACT-17 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-008` | `/activos/nuevo` | M2 assets | RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046 | CU-ACT-07, CU-ACT-08, CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-ACT-60, CU-ACT-46 | RESPONSABLE_LAB, ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-009` | `/activos/[id]` | M2 assets | RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074 | CU-ACT-15, CU-ACT-14, CU-ACT-10, CU-ANL-31, CU-ACT-64, CU-ACT-57, CU-ACT-74 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-010` | `/activos/[id]/editar` | M2 assets | RF-009, RF-011, RF-012, RF-013, RF-039 | CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-SEG-39 | RESPONSABLE_LAB, ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-011` | `/activos/importar` | M2 assets | RF-041 | CU-ACT-41 | RESPONSABLE_LAB, ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-012` | `/activos/conciliacion` | M2 assets | RF-069, RF-049 | CU-INV-69, CU-INV-49 | ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-013` | `/activos/movimientos` | M2 assets | RF-042, RF-043, RF-048 | CU-ACT-42, CU-ACT-43, CU-ACT-48 | RESPONSABLE_LAB, ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-014` | `/contratos-licencias` | M2 assets | RF-066, RF-067 | CU-ACT-66, CU-ACT-67 | ADMIN, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-015` | `/insumos` | M2 assets | RF-078, RF-081, RF-086 | CU-ACT-78, 81, 86 | RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-016` | `/laboratorios/[id]/estaciones` | M2 assets | RF-056, RF-053 | CU-ACT-56, 53 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-017` | `/incidencias` | M3 support | RF-018, RF-019, RF-021, RF-022, RF-030 | CU-INC-18, 19, 21, 22, 30 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-018` | `/incidencias/[id]` | M3 support | RF-023, RF-024, RF-025, RF-020, RF-045 | CU-INC-23, 24, 25, 20, 45 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-019` | `/mantenimientos` | M3 support | RF-026, RF-050, RF-027, RF-028 | CU-MNT-26, 50, 27, 28 | RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-020` | `/sst` | M3 support | RF-080, RF-082 | CU-SOP-80, 82 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-021` | `/prestamos-instrumental` | M3 support | RF-084 | CU-SOP-84 | TECNICO, RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-022` | `/metrologia` | M3 support | RF-061, RF-075 | CU-MNT-61, 75 | ADMIN, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-023` | `/almacen-repuestos` | M3 support | RF-068 | CU-MNT-68 | ADMIN, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-024` | `/base-conocimientos` | M3 support | RF-073 | CU-MNT-73 | ADMIN, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-025` | `/inicio` | M4 analytics | RF-033, RF-036 | CU-ANL-33, 36 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-026` | `/laboratorios/[id]/mapa` | M4 analytics | RF-058 | CU-ANL-58 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-027` | `/reportes` | M4 analytics | RF-034, RF-035 | CU-ANL-34, 35 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-028` | `/analitica` | M4 analytics | RF-070, RF-071, RF-032, RF-072 | CU-REP-70, 71, 32, 72 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-029` | `/acreditacion` | M4 analytics | RF-087, RF-088 | CU-ANA-87, 88 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-030` | `/monitoreo-ambiental` | M4 analytics | RF-089 | CU-ANA-89 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | SPEC | FRONTEND_FIRST_STUB |
| `SCR-031` | `/auditoria` | M5 integrity | RF-037 | CU-SEG-37 | ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-032` | `/auditoria/consistencia` | M4 analytics | RF-052 | CU-AUD-52 | ADMIN | SPEC | FRONTEND_FIRST_STUB |
| `SCR-033` | `/practicas` | M6 academic | RF-054, RF-055, RF-079 | CU-ACA-54, 55, 79 | ADMIN, RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-034` | `/reservas` | M6 academic | RF-062, RF-063, RF-076 | CU-ACA-62, 63, 76 | ADMIN, RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-035` | `/open-lab` | M6 academic | RF-083 | CU-ACA-83 | ADMIN, DIFERIDO:RF-083/DP-02 | SPEC | FRONTEND_FIRST_STUB |
| `SCR-036` | `/bitacora-investigacion` | M6 academic | RF-085 | CU-ACA-85 | ADMIN, RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-037` | `/inventario-movil` | M2 assets | RF-065 | CU-INV-65 | TECNICO, RESPONSABLE_LAB | SPEC | FRONTEND_FIRST_STUB |
| `SCR-038` | `/400` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-039` | `/401` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-040` | `/403` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-041` | `/404` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-042` | `/429` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-043` | `/500` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-044` | `/error/500` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-045` | `/502` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-046` | `/503` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-047` | `/mantenimiento` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-048` | `/504` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-049` | `/offline` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
| `SCR-050` | `/estados-sistema` | sistema-errores | — | — | publico | SPEC | FRONTEND_FIRST_STUB |
