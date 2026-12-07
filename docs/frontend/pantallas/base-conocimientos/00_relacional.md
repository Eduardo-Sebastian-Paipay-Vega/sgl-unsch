# 00. Documentación Relacional — SCR-024: Base de Conocimientos Técnicos y Autoservicio

> Fuente única de trazabilidad de la pantalla `/base-conocimientos` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance

| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-024` |
| **Nombre funcional** | Base de Conocimientos Técnicos y Autoservicio |
| **Ruta URL** | `/base-conocimientos` (`apps/web/src/app/(dashboard)/base-conocimientos/page.tsx`) |
| **Módulo** | `M3 support` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Release** | `R2` |
| **Requisitos Funcionales (RF)** | `RF-073` (Base de conocimientos técnicos, guías de diagnóstico y procedimientos operativos) |
| **Casos de Uso (CU)** | `CU-MNT-73` |
| **Actores / Roles RBAC (Catálogo Cerrado)** | `ADMIN`, `TECNICO` *(Nota `routes-map.json`: docentes sin cuenta mientras P-03 siga abierta)* |
| **Estado / Etapa Datos** | `PLANNED` · `FRONTEND_FIRST_STUB` |

### Matriz RBAC por Operación (`routes-map.json` / P-03)
| Rol Canónico | Consultar y Buscar Artículos | Publicar Artículo (`RF-073`) |
| :--- | :---: | :---: |
| `ADMIN` | Sí | Sí |
| `TECNICO` | Sí | Sí |
| `RESPONSABLE_LAB` | Fuera de alcance en pantalla | No |
| `RESPONSABLE_FACULTAD` | Fuera de alcance en pantalla | No |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Repositorio interno de guías técnicas, soluciones a fallas recurrentes y procedimientos operativos estándar (SOP) para acelerar el diagnóstico y estandarizar la atención técnica en los laboratorios UNSCH.
1. `ADMIN` o `TECNICO` accede a `/base-conocimientos` y utiliza el buscador con autocompletado y los chips de categoría para localizar guías.
2. Selecciona un artículo para leer su contenido en formato Markdown renderizado de forma segura, consultar etiquetas y ver métricas de utilidad.
3. Si requiere documentar una nueva solución, presiona `+ Nuevo Artículo`, completa `titulo` (5–150 chars), `categoria`, `contenido_markdown` (>=50 chars) y `tags`, y publica mediante `POST /api/v1/conocimiento/articulos`.

## 3. Relaciones con Base de Datos y Endpoints (`routes-map.json`)
- **Tablas PostgreSQL:**
  - Tabla MVP relacionada (`001_initial_schema.sql`): `usuarios` (autor), `auditoria_eventos`.
  - Tabla específica R2 (`articulos_conocimiento`): **pendiente de migración SQL en Release 2 (`006+`)**; opera bajo `FRONTEND_FIRST_STUB`.
- **Endpoints API (`routes-map.json`):**
  - `POST /api/v1/conocimiento/articulos` (`PLANNED` · `RF-073`, R2 · `ADMIN, TECNICO`)

## 4. Límites Out-of-Scope
- No habilitar acceso público ni cuentas de docentes/estudiantes mientras la decisión `P-03` mantenga el catálogo cerrado de 4 roles.
- Sanitizar estrictamente el renderizado Markdown para prevenir XSS (`security-ciberseguridad-appsec`).
