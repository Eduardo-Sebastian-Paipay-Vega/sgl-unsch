# Matriz rol × operación — SGL-UNSCH

**Generado** desde [`routes-map.json`](../arquitectura/routes-map.json) con `node scripts/requirements/build-matriz-roles.mjs --write`. No se edita a mano: se cambian los permisos del mapa de rutas y se regenera.
**Base:** decisión P-03, opción (b), **aprobada** el 06-dic-2026 ([`decisiones-negocio.md`](decisiones-negocio.md)); RN-SEG-24 de [RF-002](../fase%20de%20rfh/fichas_rf/RF-002.md).

Reglas:
1. Existen 6 roles en el MVP: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`. Docentes y estudiantes acceden por auto-registro automático (JIT) con correo `@unsch.edu.pe`.
2. Una operación sin fila en esta matriz se deniega (HTTP 403).
3. El rol habilita la operación; el **ámbito** (facultad, escuela o laboratorio asignado, RN-SEG-06 y RN-SEG-07) la restringe después. `ADMIN` tiene ámbito global.
4. Algunas reglas de etapa afinan la matriz dentro de una misma ruta (por ejemplo, RN-ACT-64 en las bajas de RF-043).

Columnas: ADM = `ADMIN` · R.FAC = `RESPONSABLE_FACULTAD` · R.LAB = `RESPONSABLE_LAB` · TEC = `TECNICO` · DOC = `DOCENTE` · EST = `ESTUDIANTE`.

## M1 Identidad, Seguridad y Estructura Organizacional

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `POST` | `/api/v1/auth/logout` | RF-001 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET` | `/api/v1/auth/me` | RF-001, RF-002 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `GET` | `/api/v1/escuelas` | RF-004 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/escuelas` | RF-004 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/escuelas/{id}` | RF-004, RF-039 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/facultades` | RF-003 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/facultades` | RF-003 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/facultades/{id}` | RF-003, RF-039 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/laboratorios` | RF-005 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/laboratorios` | RF-005 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/laboratorios/{id}` | RF-005 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/laboratorios/{id}` | RF-005, RF-039 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/laboratorios/{id}/responsables` | RF-006 | ✓ | ✓ | ✓ |  |  |  |
| `POST` | `/api/v1/laboratorios/{id}/responsables` | RF-006 | ✓ |  |  |  |  |  |
| `DELETE` | `/api/v1/laboratorios/{id}/responsables/{usuarioId}` | RF-006 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/usuarios` | RF-051, RF-002 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/usuarios` | RF-051 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/usuarios/{id}` | RF-051, RF-002 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/usuarios/{id}` | RF-051, RF-002, RF-039 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/usuarios/{id}/estado` | RF-051 | ✓ |  |  |  |  |  |

## M2 Inventario y Activos TI

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `GET` | `/api/v1/activos` | RF-016, RF-017 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/activos` | RF-007, RF-009 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/activos/{id}` | RF-015, RF-008 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/activos/{id}` | RF-009, RF-012, RF-039 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/activos/{id}/baja/autorizar` | RF-043 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/activos/{id}/baja/dictamen` | RF-043 |  |  |  | ✓ |  |  |
| `POST` | `/api/v1/activos/{id}/baja/solicitar` | RF-043 |  |  | ✓ |  |  |  |
| `GET` | `/api/v1/activos/{id}/componentes` | RF-057 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/activos/{id}/componentes` | RF-057 | ✓ |  | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/activos/{id}/estado` | RF-014 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/activos/{id}/garantias` | RF-066 | ✓ |  |  | ✓ |  |  |
| `GET` | `/api/v1/activos/{id}/pasaporte-digital` | RF-064 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/activos/{id}/qr` | RF-010 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/activos/{id}/ubicacion` | RF-013 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/activos/importar/confirmar` | RF-041 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/activos/importar/plantilla` | RF-041 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/activos/importar/prevalidar` | RF-041 | ✓ |  | ✓ |  |  |  |
| `PATCH` | `/api/v1/activos/traslados/{id}/aprobar` | RF-042 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/activos/traslados/{id}/cancelar` | RF-042 | ✓ |  | ✓ |  |  |  |
| `PATCH` | `/api/v1/activos/traslados/{id}/recibir` | RF-042 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/activos/traslados/solicitar` | RF-042 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/bajas` | RF-043 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/catalogos/categorias` | RF-011 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/catalogos/marcas` | RF-046 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/catalogos/modelos` | RF-046 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/configuracion/tipos-laboratorio` | RF-060 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/configuracion/tipos-laboratorio` | RF-060 | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/estaciones/{id}/componentes` | RF-053 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/estaciones/{id}/telemetria` | RF-056 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/garantias` | RF-066 | ✓ |  |  | ✓ |  |  |
| `GET` | `/api/v1/gestion-ambiental/residuos` | RF-081 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/gestion-ambiental/residuos/registro` | RF-081 |  |  | ✓ |  |  |  |
| `GET` | `/api/v1/inventario/jornadas` | RF-049 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/inventario/jornadas` | RF-049 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/inventario/jornadas/{id}/escanear` | RF-049 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/inventario/paquete-offline/{labId}` | RF-065 |  |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/inventario/sincronizar-lote-offline` | RF-065 |  |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/laboratorios/{id}/estaciones` | RF-053, RF-056 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/laboratorios/{id}/estaciones` | RF-053 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/laboratorios/muestras/custodia` | RF-086 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/materiales/insumos` | RF-078 | ✓ | ✓ | ✓ |  |  |  |
| `GET` | `/api/v1/materiales/kardex` | RF-078 | ✓ | ✓ | ✓ |  |  |  |
| `POST` | `/api/v1/materiales/kardex/movimiento` | RF-078 |  |  | ✓ |  |  |  |
| `GET` | `/api/v1/muestras/custodia` | RF-086 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/patrimonio/conciliacion-mef` | RF-069 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/patrimonio/conciliaciones` | RF-069, RF-049 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/prestamos` | RF-048 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/prestamos` | RF-048 | ✓ |  | ✓ |  |  |  |
| `PATCH` | `/api/v1/prestamos/{id}/devolucion` | RF-048 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/software/licencias` | RF-067 | ✓ |  |  | ✓ |  |  |
| `POST` | `/api/v1/software/licencias/{id}/asignar` | RF-067 | ✓ |  |  | ✓ |  |  |
| `GET` | `/api/v1/topologia/dependencias` | RF-074 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/topologia/dependencias` | RF-074 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/traslados` | RF-042 | ✓ | ✓ | ✓ |  |  |  |
| `GET` | `/api/v1/traslados/{id}/papeleta` | RF-042 | ✓ |  | ✓ |  |  |  |

## M3 Soporte, Mantenimiento, Metrología y SST

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `GET` | `/api/v1/conocimiento/articulos` | RF-073 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/conocimiento/articulos` | RF-073 | ✓ |  |  | ✓ |  |  |
| `POST` | `/api/v1/evidencias` | RF-020 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/evidencias/descarga` | RF-020 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/incidencias` | RF-018, RF-030 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/incidencias` | RF-018, RF-019, RF-021, RF-022 |  |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/incidencias/{id}` | RF-018, RF-023, RF-024, RF-025, RF-030 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/incidencias/{id}/asignacion` | RF-023 | ✓ |  | ✓ |  |  |  |
| `PATCH` | `/api/v1/incidencias/{id}/conformidad` | RF-045 |  |  | ✓ |  |  |  |
| `PATCH` | `/api/v1/incidencias/{id}/diagnostico` | RF-024 |  |  |  | ✓ |  |  |
| `PATCH` | `/api/v1/incidencias/{id}/estado` | RF-030 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/incidencias/reporte-guiado` | RF-059 |  |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/instrumentos/{id}/calibraciones` | RF-061 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/mantenimiento/repuestos` | RF-068 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/mantenimiento/repuestos/despacho` | RF-068 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/mantenimientos` | RF-025 |  |  |  | ✓ |  |  |
| `POST` | `/api/v1/mantenimientos/{id}/repuestos` | RF-029 |  |  |  | ✓ |  |  |
| `GET` | `/api/v1/mantenimientos/alertas` | RF-028 |  |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/mantenimientos/preventivos` | RF-026, RF-050, RF-027 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/mantenimientos/preventivos/{id}/ejecutar` | RF-050 | ✓ |  |  | ✓ |  |  |
| `POST` | `/api/v1/mantenimientos/preventivos/{id}/iniciar` | RF-050 | ✓ |  |  | ✓ |  |  |
| `POST` | `/api/v1/mantenimientos/programacion` | RF-026 |  |  | ✓ |  |  |  |
| `GET` | `/api/v1/metrologia/calibraciones` | RF-061, RF-075 | ✓ |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/metrologia/certificados` | RF-075 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/prestamos/kits` | RF-084 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PATCH` | `/api/v1/prestamos/kits/{id}/devolucion` | RF-084 |  |  | ✓ | ✓ |  |  |
| `POST` | `/api/v1/prestamos/kits/despacho-checklist` | RF-084 |  |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/sst/dispositivos-emergencia` | RF-082 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/sst/hojas-seguridad` | RF-080 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/sst/inspecciones-dispositivos` | RF-082 | ✓ |  | ✓ | ✓ |  |  |
| `GET` | `/api/v1/sst/verificaciones-epp` | RF-080 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/sst/verificaciones-epp` | RF-080 | ✓ |  | ✓ | ✓ |  |  |

## M4 Analítica, Reportes y Calidad

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `GET` | `/api/v1/activos/{id}/historial` | RF-031 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/analitica/fallas-recurrentes` | RF-032 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/analitica/riesgos/evaluar-impacto` | RF-071 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/analitica/tco/{id}` | RF-070 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/auditoria/consistencia` | RF-052 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/auditoria/consistencia/ejecutar` | RF-052 | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/calidad/acreditacion/dossier` | RF-087 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/calidad/acreditacion/dossiers` | RF-087 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/calidad/encuestas-post-practica` | RF-088 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/dashboard/resumen` | RF-033 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/exportacion/{recurso}` | RF-035 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/iot/telemetria-ambiental/alertas` | RF-089 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/iot/telemetria-ambiental/lecturas/{labId}` | RF-089 | ✓ | ✓ | ✓ | ✓ |  |  |
| `GET` | `/api/v1/laboratorios/{id}/layout` | RF-058 | ✓ | ✓ | ✓ | ✓ |  |  |
| `PUT` | `/api/v1/laboratorios/{id}/layout` | RF-058 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/landing/colecciones` | — | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/landing/colecciones/{coleccion}/items` | — | ✓ |  |  |  |  |  |
| `DELETE` | `/api/v1/landing/colecciones/{coleccion}/items/{id}` | — | ✓ |  |  |  |  |  |
| `PATCH` | `/api/v1/landing/colecciones/{coleccion}/items/{id}` | — | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/landing/colecciones/{coleccion}/items/{id}/archivo` | — | ✓ |  |  |  |  |  |
| `PUT` | `/api/v1/landing/colecciones/{coleccion}/orden` | — | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/landing/imagenes` | — | ✓ |  |  |  |  |  |
| `DELETE` | `/api/v1/landing/imagenes/{slot}` | — | ✓ |  |  |  |  |  |
| `POST` | `/api/v1/landing/imagenes/{slot}` | — | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/reportes/{tipo}` | RF-034 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/telemetria/analizar-anomalias` | RF-072 | ✓ | ✓ | ✓ | ✓ |  |  |

## M5 Seguridad, Integridad y Observabilidad

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `GET` | `/api/v1/integrity/audit-logs` | RF-037 | ✓ |  |  |  |  |  |
| `GET` | `/api/v1/integrity/audit-logs/{id}` | RF-037 | ✓ |  |  |  |  |  |

## M6 Gestión Académica de Laboratorios

| Método | Ruta | RF | ADM | R.FAC | R.LAB | TEC | DOC | EST |
|---|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| `POST` | `/api/v1/academico/contingencias/buscar-alternativas` | RF-076 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/academico/grupos` | RF-054 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/academico/grupos/{id}/matriculas` | RF-054 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/academico/laboratorios/{id}/puestos` | RF-054 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/academico/reservas` | RF-062 | ✓ | ✓ | ✓ |  |  |  |
| `POST` | `/api/v1/academico/reservas` | RF-062 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/academico/sesiones` | RF-055, RF-079 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/academico/sesiones/{id}/auditar-preparacion` | RF-063 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/academico/sesiones/{id}/despacho-insumos` | RF-079 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/academico/sesiones/{id}/preparacion` | RF-063 | ✓ | ✓ | ✓ | ✓ |  |  |
| `POST` | `/api/v1/academico/sesiones/abrir` | RF-055 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/academico/sesiones/cerrar` | RF-055 | ✓ |  | ✓ |  |  |  |
| `GET` | `/api/v1/estudiantes/open-lab/disponibilidad` | RF-083 | ✓ |  |  |  | ✓ | ✓ |
| `POST` | `/api/v1/estudiantes/open-lab/reservar` | RF-083 | ✓ |  |  |  | ✓ | ✓ |
| `GET` | `/api/v1/investigacion/corridas-experimentales` | RF-085 | ✓ |  | ✓ |  |  |  |
| `POST` | `/api/v1/investigacion/corridas-experimentales` | RF-085 | ✓ |  | ✓ |  |  |  |

## Operaciones sin rol de usuario

| Método | Ruta | RF | Acceso |
|---|---|---|---|
| `GET` | `/api/docs` | — | Pública |
| `GET` | `/api/health` | RF-040 | Pública |
| `POST` | `/api/v1/auth/jit` | RF-001, RF-002 | Pública |
| `POST` | `/api/v1/auth/login` | RF-001 | Pública |
| `POST` | `/api/v1/auth/recuperar-contrasena` | RF-001 | Pública |
| `POST` | `/api/v1/auth/restablecer-contrasena` | RF-001 | Pública |
| `GET` | `/api/v1/auth/tenant` | RF-001 | Pública |
| `POST` | `/api/v1/integracion/academica/sincronizar` | RF-077 | token-de-maquina |
| `POST` | `/api/v1/iot/telemetria-ambiental/ingesta` | RF-089 | token-de-maquina |
| `GET` | `/api/v1/public/activos/qr/{token}` | RF-047 | Pública |
| `POST` | `/api/v1/public/activos/qr/{token}/incidencias` | RF-047, RF-059, RF-018 | Pública |
| `GET` | `/api/v1/public/estadisticas` | — | Pública |
| `GET` | `/api/v1/public/laboratorios` | — | Pública |
| `GET` | `/api/v1/public/landing-media/{prefijo}/{archivo}` | — | Pública |
| `GET` | `/api/v1/public/landing-media/manifest.json` | — | Pública |
| `POST` | `/api/v1/telemetria/ingesta` | RF-056 | token-de-maquina |
| `GET` | `/health/live` | RF-040 | Pública |
| `GET` | `/health/ready` | RF-040 | Pública |

**Totales:** 151 operaciones con rol (ADM 135 · R.FAC 44 · R.LAB 105 · TEC 71 · DOC 4 · EST 4); 18 sin rol de usuario.
