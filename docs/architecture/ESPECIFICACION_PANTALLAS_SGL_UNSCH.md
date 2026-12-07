# Especificación Técnica de Pantallas y Diseño de Interfaz (White-Coding UI Specification)

### SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
**Gestión de activos TI, instrumental, soporte, seguridad de laboratorio y continuidad académica · IS-488 (2026-II)**  
**Ubicación canónica:** `docs/architecture/ESPECIFICACION_PANTALLAS_SGL_UNSCH.md`  
**Estándar normativo:** IEEE 1016-2009 / ISO/IEC/IEEE 42010 · **Versión:** 2.0.0  
**Líder de proyecto y arquitectura:** Eduardo Sebastián Paipay Vega (`@Eduardo-Sebastian-Paipay-Vega`)  

---

## 0. Introducción y Propósito del Documento

Este documento constituye la **fuente de verdad técnica y de diseño visual para el frontend** de SGL-UNSCH. Su objetivo es proporcionar una especificación exhaustiva a nivel de **"White Coding"** para que cualquier desarrollador o agente de software pueda implementar cada pantalla, diálogo, formulario y estado del sistema **sin ambigüedades, sin vacíos de diseño y sin inventar datos, roles ni estados**.

Cada ruta y pantalla está estrictamente vinculada a:
1. Sus **Requisitos Funcionales canónicos (`RF-001` al `RF-089`)** definidos en [`docs/fase de rfh/fichas_rf/`](../fase%20de%20rfh/fichas_rf/).
2. Sus **Casos de Uso (`CU-...`)** declarados en las fichas v2.0.
3. Sus **Reglas de Negocio únicas (`RN-...`)** tras la reconciliación y renumeración.
4. El catálogo cerrado de **4 roles RBAC del MVP** (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) y las reglas de ámbito territorial (`matriz-rol-operacion.md`).
5. La máquina de estados oficial en [`docs/requirements/modelos-estado.md`](../requirements/modelos-estado.md) (tres ejes independientes para activos: condición técnica, disponibilidad y situación patrimonial; máquina de 7 estados para incidencias).
6. El stack de componentes oficial de [`ADR-001`](adr/ADR-001-stack-visual-primereact-tailwind.md): **Next.js 15 (React 19) + PrimeReact 10.9.9 en styled mode con tema `unsch-lara.css` + Tailwind CSS 3.4 + Lucide React**.

---

## 1. Sistema de Diseño, Tokens Visuales y Estándares Frontend

### 1.1. Identidad Visual Institucional (UNSCH)
Conforme a [`docs/design/IDENTIDAD_VISUAL.md`](../design/IDENTIDAD_VISUAL.md) y `AGENTS.md` §3, la paleta institucional oficial reemplaza cualquier esquema previo:

| Token Semántico | Valor Hex / HSL | Uso en Interfaz |
|---|---|---|
| **Borgoña Primario** (`--primary`, `--motion-primary`) | `#4F000B` / `hsl(351, 100%, 15%)` | Botones de acción primaria, encabezados institucionales, barras de acento, bordes activos. |
| **Granate Portal** (`--primary-hover`, `--motion-secondary`) | `#7A1E30` / `hsl(348, 60%, 30%)` | Estados hover de botones primarios, degradados del portal público, subtítulos de impacto. |
| **Dorado Acento** (`--accent`, `--motion-accent`) | `#AF8846` / `hsl(38, 44%, 48%)` | Badges de advertencia, iconos destacados, bordes de foco accesibles, indicadores de estado especial. |
| **Marfil Fondo** (`--surface-ground`, `--motion-surface`) | `#FAF7F3` / `hsl(36, 40%, 97%)` | Fondo general de la aplicación, contenedor de tablas y paneles. |
| **Superficie Tarjetas** (`--surface-card`) | `#FFFFFF` / `hsl(0, 0%, 100%)` | Contenedor de cards, diálogos modales, tablas `DataTable` y drawers. |
| **Texto Principal** (`--text-color`) | `#1F2937` / `hsl(215, 28%, 17%)` | Texto estándar de alta legibilidad (WCAG AAA sobre marfil). |
| **Texto Secundario** (`--text-color-secondary`) | `#6B7280` / `hsl(220, 9%, 46%)` | Metadatos, etiquetas de campos, fechas, hints y breadcrumbs. |
| **Peligro / Error** (`--danger`, `--motion-danger`) | `#DC2626` / `hsl(0, 72%, 51%)` | Botones destructivos, badges de falla técnica, alertas de seguridad SST, estados 400/500. |

### 1.2. Reglas de Componentes PrimeReact 10.9.9 (Protocolo Guardian G0–G6)
- **Modo:** Styled Mode exclusivo, con clases personalizadas de Tailwind sobre componentes nativos.
- **Formularios:** Controlados mediante `react-hook-form` + validadores de esquema `zod`.
- **Feedback:** `Toast` centralizado en `apps/web/src/shared/providers/` (`useToastContext`), diálogos de confirmación vía `ConfirmDialog` / `confirmDialog({ ... })`.
- **Paginación y Tablas:** `DataTable` con `responsiveLayout="scroll"`, `paginator`, `rows={10}`, `rowsPerPageOptions={[10, 25, 50]}` y orden dinámico persistente.
- **Feedback de Estados:** Carga con `Skeleton`, listas vacías con `EmptyState` (`variant="first-use"` o `variant="no-results"` o `variant="zero-inbox"`), y errores con `ErrorState` provistos por `shared/system-states/`.

---

## 2. Matriz Maestra de Rutas, Pantallas, Requisitos y Roles

La siguiente tabla resume las **37 pantallas operativas** del sistema más las pantallas de infraestructura de error, consolidando la información de `docs/arquitectura/routes-map.json` y `docs/plan/PLAN_MAESTRO.md`:

| Código Pantalla | Ruta URL | Módulo | Release | RFs Cubiertos | Casos de Uso (CU) | Roles RBAC Permitidos |
|---|---|---|:---:|---|---|---|
| **SCR-PUB-01** | `/` | Portal Público | MVP | — | — | Público sin sesión |
| **SCR-PUB-02** | `/qr/[codigo]` | M2 Assets / M3 Support | MVP | RF-047, RF-059 | CU-ACT-47, CU-MNT-59 | Público sin sesión |
| **SCR-AUT-01** | `/login` | M1 Identity | MVP | RF-001 | CU-AUT-01 | Público (anónimo) |
| **SCR-M1-01** | `/organizacion` | M1 Identity | MVP | RF-003, RF-004, RF-005, RF-006 | CU-ORG-03, CU-ORG-04, CU-ORG-05, CU-ORG-06 | ADMIN |
| **SCR-M1-02** | `/usuarios` | M1 Identity | MVP | RF-051, RF-002 | CU-SEG-51, CU-AUT-02 | ADMIN |
| **SCR-M1-03** | `/laboratorios` | M1 Identity | MVP | RF-005 | CU-ORG-05 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M2-01** | `/activos` | M2 Assets | MVP | RF-016, RF-017 | CU-ACT-16, CU-ACT-17 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M2-02** | `/activos/nuevo` | M2 Assets | MVP | RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046 | CU-ACT-07, CU-ACT-08, CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-ACT-60, CU-ACT-46 | RESPONSABLE_LAB, ADMIN |
| **SCR-M2-03** | `/activos/[id]` | M2 Assets | MVP | RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074 | CU-ACT-15, CU-ACT-14, CU-ACT-10, CU-ANL-31, CU-ACT-64, CU-ACT-57, CU-ACT-74 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M2-04** | `/activos/[id]/editar` | M2 Assets | MVP | RF-009, RF-011, RF-012, RF-013, RF-039 | CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-SEG-39 | RESPONSABLE_LAB, ADMIN |
| **SCR-M2-05** | `/activos/importar` | M2 Assets | MVP | RF-041 | CU-ACT-41 | RESPONSABLE_LAB, ADMIN |
| **SCR-M2-06** | `/activos/conciliacion` | M2 Assets | MVP | RF-069, RF-049 | CU-INV-69, CU-INV-49 | ADMIN (MVP); RESPONSABLE_LAB (R2) |
| **SCR-M2-07** | `/activos/movimientos` | M2 Assets | R2 | RF-042, RF-043, RF-048 | CU-ACT-42, CU-ACT-43, CU-ACT-48 | RESPONSABLE_LAB, ADMIN |
| **SCR-M2-08** | `/contratos-licencias` | M2 Assets | R2 | RF-066, RF-067 | CU-ACT-66, CU-ACT-67 | ADMIN, TECNICO |
| **SCR-M2-09** | `/insumos` | M2 Assets | MVP | RF-078, RF-081, RF-086 | CU-ACT-78, CU-ACT-81, CU-ACT-86 | RESPONSABLE_LAB, ADMIN |
| **SCR-M2-10** | `/laboratorios/[id]/estaciones` | M2 Assets | MVP | RF-056, RF-053 | CU-ACT-56, CU-ACT-53 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M2-11** | `/inventario-movil` | M2 Assets | R2 | RF-065 | CU-INV-65 | TECNICO, RESPONSABLE_LAB |
| **SCR-M3-01** | `/incidencias` | M3 Support | MVP | RF-018, RF-019, RF-021, RF-022, RF-030 | CU-INC-18, CU-INC-19, CU-INC-21, CU-INC-22, CU-INC-30 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M3-02** | `/incidencias/[id]` | M3 Support | MVP | RF-023, RF-024, RF-025, RF-020, RF-029, RF-045 | CU-INC-23, CU-INC-24, CU-MAN-25, CU-EVI-20, CU-MNT-29, CU-MNT-45 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M3-03** | `/mantenimientos` | M3 Support | MVP | RF-026, RF-050, RF-027, RF-028 | CU-MNT-26, CU-MAN-50, CU-MNT-27, CU-MNT-28 | RESPONSABLE_LAB, TECNICO |
| **SCR-M3-04** | `/sst` | M3 Support | MVP | RF-080, RF-082 | CU-SOP-80, CU-SOP-82 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M3-05** | `/prestamos-instrumental` | M3 Support | MVP | RF-084 | CU-SOP-84 | TECNICO, RESPONSABLE_LAB |
| **SCR-M3-06** | `/metrologia` | M3 Support | R2 | RF-061, RF-075 | CU-MNT-61, CU-MNT-75 | ADMIN, RESPONSABLE_LAB, TECNICO |
| **SCR-M3-07** | `/almacen-repuestos` | M3 Support | R2 | RF-068 | CU-MNT-68 | ADMIN, RESPONSABLE_LAB, TECNICO |
| **SCR-M3-08** | `/base-conocimientos` | M3 Support | R2 | RF-073 | CU-MNT-73 | ADMIN, TECNICO |
| **SCR-M4-01** | `/inicio` | M4 Analytics | MVP | RF-033, RF-036 | CU-ANL-33, CU-ANL-36 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-02** | `/laboratorios/[id]/mapa` | M4 Analytics | MVP | RF-058 | CU-ANL-58 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-03** | `/reportes` | M4 Analytics | R2 | RF-034, RF-035 | CU-ANL-34, CU-ANL-35 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-04** | `/analitica` | M4 Analytics | R2 | RF-070, RF-071, RF-032, RF-072 | CU-REP-70, CU-REP-71, CU-ANL-32, CU-REP-72 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-05** | `/acreditacion` | M4 Analytics | MVP | RF-087, RF-088 | CU-ANA-87, CU-ANA-88 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-06** | `/monitoreo-ambiental` | M4 Analytics | R2 | RF-089 | CU-ANA-89 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO |
| **SCR-M4-07** | `/auditoria/consistencia` | M4 Analytics | R2 | RF-052 | CU-AUD-52 | ADMIN |
| **SCR-M5-01** | `/auditoria` | M5 Integrity | MVP | RF-037 | CU-SEG-37 | ADMIN |
| **SCR-M6-01** | `/practicas` | M6 Academic | MVP | RF-054, RF-055, RF-079 | CU-ACA-54, CU-ACA-55, CU-ACA-79 | ADMIN, RESPONSABLE_LAB |
| **SCR-M6-02** | `/reservas` | M6 Academic | R2 | RF-062, RF-063, RF-076 | CU-ACA-62, CU-ACA-63, CU-ACA-76 | ADMIN, RESPONSABLE_LAB |
| **SCR-M6-03** | `/open-lab` | M6 Academic | R2 | RF-083 | CU-ACA-83 | Estudiantes (DP-02) / ADMIN |
| **SCR-M6-04** | `/bitacora-investigacion` | M6 Academic | R2 | RF-085 | CU-ACA-85 | ADMIN, RESPONSABLE_LAB |

---

## 3. Especificación Detallada de Pantallas por Módulo

---

### SECCIÓN 1: RUTAS PÚBLICAS Y AUTENTICACIÓN

```
================================================================================
SCR-PUB-01: Portal Público / Landing Page
================================================================================
```
- **Ruta URL:** `/`
- **Ubicación Física:** `apps/web/src/app/page.tsx` y `apps/web/src/modules/landing/`
- **Trazabilidad Funcional:**
  - Caso de Uso: No aplica directamente a un RF de gestión interna; sirve como portal de acceso y presentación institucional de los laboratorios UNSCH.
  - Reglas aplicables: Paleta institucional borgoña/dorado/marfil, acceso sin autenticación.
- **Roles RBAC & Ámbito:** Público general, postulantes, estudiantes, docentes y auditores (sin sesión requerida).
- **Propósito de la Pantalla:** Presentar la infraestructura tecnológica de los laboratorios de la UNSCH, informar sobre los servicios de cómputo y especializados, y proveer un botón directo de acceso al sistema interno (`/login`).
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| [Escudo UNSCH] SGL-UNSCH                  [Servicios] [Laboratorios] [Ingresar] |
+--------------------------------------------------------------------------------+
|  HERO SECTION                                                                  |
|  "Gestión Integral de Laboratorios, Activos TI y Continuidad Académica"        |
|  [ Botón: Acceso a la Plataforma ]    [ Botón: Consultar Ficha Pública QR ]    |
+--------------------------------------------------------------------------------+
|  METRICAS DE INFRAESTRUCTURA (Bento Grid)                                      |
|  +--------------------+ +--------------------+ +--------------------+         |
|  | 28 Laboratorios    | | +1,400 Equipos TI  | | 99.2% Disponib.    |         |
|  +--------------------+ +--------------------+ +--------------------+         |
+--------------------------------------------------------------------------------+
|  DIRECTORIO PÚBLICO DE LABORATORIOS (Tarjetas con PrimeReact DataView)          |
|  [Filtro por Facultad: Dropdown] [Búsqueda por Nombre: InputText]             |
|  +--------------------------------+ +--------------------------------+         |
|  | Lab. Cómputo e Inteligencia    | | Lab. Redes y Comunicaciones    |         |
|  | Pabellón G - Sala 102          | | Pabellón H - Sala 204          |         |
|  +--------------------------------+ +--------------------------------+         |
+--------------------------------------------------------------------------------+
| FOOTER: OTIC-UNSCH · Ayacucho, Perú · Licenciamiento SUNEDU / ICACIT           |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Button`, `InputText`, `Dropdown`, `Card`, `Tag`, `Divider`.
- **Integración API REST:**
  - `GET /api/v1/public/labs-summary` (público, cacheable por CDN/Nginx): devuelve listado de nombres de laboratorios y cantidad de puestos activos.
- **Validaciones en Cliente:** No aplica.
- **Estados de Interfaz:** Skeleton para las tarjetas de laboratorio mientras carga; estado offline informa conectividad reducida.

```
================================================================================
SCR-AUT-01: Inicio de Sesión Institucional (Login)
================================================================================
```
- **Ruta URL:** `/login` (soporta query param `?returnUrl=...`)
- **Ubicación Física:** `apps/web/src/app/(auth)/login/page.tsx` y `apps/web/src/modules/identity/components/LoginForm.tsx`
- **Trazabilidad Funcional:**
  - Caso de Uso: `CU-AUT-01`
  - Requisitos Funcionales: `RF-001` (Inicio y Cierre de Sesión Seguro)
  - Reglas de Negocio: `RN-SEG-01` (correo `@unsch.edu.pe`), `RN-SEG-02` (contraseña >= 8 caracteres con complejidad), `RN-SEG-04` (cookie HttpOnly con token JWT de 60 min), `RN-SEG-05` (bloqueo automático de 15 min tras 5 intentos fallidos consecutivos).
- **Roles RBAC & Ámbito:** Público anónimo. Al autenticarse, el backend asigna uno de los 4 roles canónicos (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) y fija el ámbito en la sesión.
- **Propósito de la Pantalla:** Validar la identidad de los usuarios institucionales mediante correo corporativo y contraseña, gestionando bloqueos por fuerza bruta y redireccionamiento seguro.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
|                                                                                |
|                   +---------------------------------------+                    |
|                   |           [ESCUDO UNSCH]              |                    |
|                   |              SGL-UNSCH                |                    |
|                   |  Sistema de Gestión de Laboratorios   |                    |
|                   |---------------------------------------|                    |
|                   | Correo Institucional:                 |                    |
|                   | [ usuario@unsch.edu.pe              ] |                    |
|                   |                                       |                    |
|                   | Contraseña:                           |                    |
|                   | [ ******************             (ojo)] |                    |
|                   |                                       |                    |
|                   | [X] Recordar sesión en este equipo    |                    |
|                   |                                       |                    |
|                   | [   INICIAR SESIÓN INSTITUCIONAL   ]  |                    |
|                   |                                       |                    |
|                   | [!] Solo personal autorizado OTIC     |                    |
|                   +---------------------------------------+                    |
|                                                                                |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `InputText`, `Password` (`feedback={false}` y toggle de visibilidad), `Button` (color borgoña), `Checkbox`, `Message` / `Toast`.
- **Integración API REST:**
  - `POST /api/v1/identity/login`
    - Body: `{ email: string, password: string, rememberMe?: boolean }`
    - Respuestas:
      - `200 OK`: Setea cookie HttpOnly `sgl_token` y devuelve `{ success: true, data: { user: { id, email, fullName, role, scopes } } }`.
      - `401 Unauthorized`: Credenciales inválidas. Mensaje: "Credenciales institucionales incorrectas."
      - `423 Locked`: Bloqueo tras 5 intentos. Mensaje: "Cuenta bloqueada temporalmente por 15 minutos debido a múltiples intentos fallidos."
- **Validaciones en Cliente (Zod):**
  - `email`: `z.string().email().endsWith('@unsch.edu.pe', 'Debe ser un correo institucional @unsch.edu.pe')`
  - `password`: `z.string().min(8, 'La contraseña debe tener al menos 8 caracteres')`
- **Estados de Interfaz:** Botón con `loading={isSubmitting}`, mensaje en caso de bloqueo con cuenta regresiva.

```
================================================================================
SCR-PUB-02: Ficha Pública Segura vía QR y Reporte de Fallas
================================================================================
```
- **Ruta URL:** `/qr/[codigo]` (donde `codigo` es el código patrimonial UNSCH, ej. `UNSCH-LAB-00142`)
- **Ubicación Física:** `apps/web/src/app/qr/[codigo]/page.tsx` y `apps/web/src/modules/assets/components/PublicAssetSheet.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ACT-47` (Ficha Pública Segura vía QR), `CU-MNT-59` (Asistente Guiado de Reporte de Fallas vía QR).
  - Requisitos Funcionales: `RF-047` (Ficha Pública Segura), `RF-059` (Reporte Asistido vía QR).
  - Reglas de Negocio: `RN-ACT-32` (campos públicos cerrados: denominación, categoría, laboratorio, condición técnica), `RN-ACT-33` (prohibido exponer precio de compra, serie interna sensible o datos del custodio), `RN-ACT-34` (rate limiting estricto de 60 consultas/min por IP), `RN-MNT-48` (asistente de fallas clasifica entre hardware/software/periférico/red).
- **Roles RBAC & Ámbito:** Público general sin sesión (estudiantes, docentes, tesistas que escanean el sticker QR pegado en la máquina).
- **Propósito de la Pantalla:** Permitir a cualquier persona en el laboratorio escanear el QR del equipo, verificar su estado y reportar una falla inmediata mediante un asistente intuitivo de 3 pasos sin necesidad de loguearse.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| [Escudo UNSCH] FICHA DE VERIFICACIÓN DE ACTIVO                                 |
+--------------------------------------------------------------------------------+
|  TARJETA DE INFORMACIÓN DEL ACTIVO                                             |
|  Código Institucional: UNSCH-LAB-00142                                         |
|  Denominación: Computadora de Escritorio Core i7 16GB                          |
|  Ubicación: Pabellón G - Laboratorio de Cómputo 101 - Puesto N.° 14            |
|  Condición Operativa: [ Badge Verde: OPERATIVO ]                               |
|  Último Mantenimiento Preventivo: 15/10/2026                                   |
+--------------------------------------------------------------------------------+
|  ¿EL EQUIPO PRESENTA PROBLEMAS O FALLAS?                                       |
|  +--------------------------------------------------------------------------+  |
|  | Asistente Rápido de Reporte de Incidencias (3 Pasos):                    |  |
|  | 1. ¿Qué componente falla? [Dropdown: Pantalla | Teclado/Mouse | PC | Red]|  |
|  | 2. Síntoma observado: [Dropdown contextual: "No enciende", "Pantalla ...|  |
|  | 3. Breve descripción / Opcional: [InputTextarea: "El monitor parpadea..."]|  |
|  |                                                                          |  |
|  | [   ENVIAR REPORTE DE INCIDENCIA A LA MESA DE AYUDA OTIC   ]             |  |
|  +--------------------------------------------------------------------------+  |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Card`, `Tag`, `Dropdown`, `InputTextarea`, `Button`, `Toast`, `ProgressBar`.
- **Integración API REST:**
  - `GET /api/v1/assets/public/qr/:codigo`: devuelve `{ codigo_patrimonial, denominacion, laboratorio_nombre, puesto_numero, condicion_tecnica }`.
  - `POST /api/v1/support/incidents/public-report`: envía reporte con `{ codigo_patrimonial, categoria_falla, sintoma_codigo, descripcion }`.
- **Validaciones en Cliente:** Selección obligatoria del componente y síntoma. Rate limit visual si se excede.
- **Estados de Interfaz:** `Skeleton` tipo detalle en carga; si el activo no existe o fue dado de baja, muestra `EmptyState` informativo.

---

### SECCIÓN 2: M1 — IDENTIDAD, SEGURIDAD Y ESTRUCTURA ORGANIZACIONAL

```
================================================================================
SCR-M1-01: Estructura Organizacional (Facultades, Escuelas, Laboratorios, Custodios)
================================================================================
```
- **Ruta URL:** `/organizacion` (soporta query param `?tab=facultades|escuelas|laboratorios|custodios`)
- **Ubicación Física:** `apps/web/src/app/(dashboard)/organizacion/page.tsx` y `apps/web/src/modules/identity/components/OrganizationTabs.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ORG-03`, `CU-ORG-04`, `CU-ORG-05`, `CU-ORG-06`
  - Requisitos Funcionales: `RF-003` (Facultades), `RF-004` (Escuelas), `RF-005` (Laboratorios), `RF-006` (Asignación de Custodios y Responsables).
  - Reglas de Negocio: `RN-ORG-01` (código de facultad único), `RN-ORG-05` (código de sala inmutable), `RN-ORG-09` (`tipo_ambiente IN ('LABORATORIO', 'DEPOSITO')`, depósitos tienen capacidad de puestos = 0), `RN-ORG-12` (custodio con resolución o documento formal de designación).
- **Roles RBAC & Ámbito:** `ADMIN` exclusivamente (alcance global).
- **Propósito de la Pantalla:** Administrar la jerarquía física y académica de la universidad: registrar facultades, escuelas profesionales adscritas, salas de laboratorio o depósitos, y asignar formalmente a los docentes/responsables de custodia.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Estructura Organizacional > Gestión Institucional                              |
+--------------------------------------------------------------------------------+
| [ Tab 1: Facultades ] [ Tab 2: Escuelas ] [ Tab 3: Laboratorios ] [ Tab 4: Custodios ]
+--------------------------------------------------------------------------------+
| TOOLBAR: [ + Nueva Facultad / Escuela / Lab ]     [ Buscar: [ InputText ] ]    |
|--------------------------------------------------------------------------------|
| TABLA DINÁMICA (DataTable PrimeReact):                                         |
| +--------+-------------------------+--------------------+---------+----------+ |
| | Código | Nombre / Denominación   | Dependencia / Fac. | Capacid.| Acciones | |
| +--------+-------------------------+--------------------+---------+----------+ |
| | FAC-ING| Fac. de Ingeniería      | Sede Central       | 12 Labs | [Editar] | |
| | EP-INF | Ing. de Sistemas        | Fac. de Ingeniería | 4 Labs  | [Editar] | |
| | LAB-101| Laboratorio de Cómputo 1| EP-INF             | 30 Pts. | [Detalle]| |
| | DEP-01 | Depósito de Equipos TI  | Fac. de Ingeniería | 0 Pts.  | [Detalle]| |
| +--------+-------------------------+--------------------+---------+----------+ |
| [ << ] [ < ] [ 1 ] [ 2 ] [ > ] [ >> ]               Mostrando 1-10 de 28 salas |
+--------------------------------------------------------------------------------+
| DIÁLOGO MODAL: Registro / Edición de Laboratorio o Depósito                    |
| Tipo Ambiente: (*) Laboratorio ( ) Depósito de Almacén                         |
| Código Sala: [ LAB-101        ]  Nombre: [ Laboratorio de Cómputo 1         ]  |
| Escuela Adscrita: [ Dropdown: Ing. Sistemas ] Pabellón: [ Pabellón G        ]  |
| Capacidad Puestos: [ 30 ] (Deshabilitado si es Depósito = 0)                   |
| [ Cancelar ]                                   [ Guardar Ambiente ]            |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `TabView`, `TabPanel`, `DataTable`, `Column`, `Button`, `Dialog`, `InputText`, `InputNumber`, `Dropdown`, `RadioButton`, `Toast`, `ConfirmDialog`.
- **Integración API REST:**
  - `GET /api/v1/identity/organization/faculties`, `GET .../schools`, `GET .../laboratories`
  - `POST /api/v1/identity/organization/laboratories`
    - Body: `{ codigo_sala: string, nombre: string, escuela_id: string, pabellon: string, tipo_ambiente: 'LABORATORIO' | 'DEPOSITO', capacidad_puestos: number }`
  - `PATCH /api/v1/identity/organization/laboratories/:id` (con cabecera `If-Match`)
- **Validaciones en Cliente (Zod):**
  - Si `tipo_ambiente === 'DEPOSITO'`, `capacidad_puestos` debe ser exactamente 0 (`RN-ORG-09`).
  - `codigo_sala`: formato alfanumérico en mayúsculas `^[A-Z0-9-]{3,10}$`.
- **Estados de Interfaz:** Skeleton tipo tabla durante carga de datos; empty state con botón "Crear primer laboratorio" si no hay registros.

```
================================================================================
SCR-M1-02: Gestión de Usuarios, Roles y Ámbitos de Autorización
================================================================================
```
- **Ruta URL:** `/usuarios`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/usuarios/page.tsx` y `apps/web/src/modules/identity/components/UsersManagement.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-SEG-51` (Gestión del Ciclo de Vida de Cuentas), `CU-AUT-02` (Roles y Ámbitos de Autorización).
  - Requisitos Funcionales: `RF-051` (Cuentas de Usuario), `RF-002` (Control de Roles y Ámbitos).
  - Reglas de Negocio: `RN-SEG-24` (catálogo cerrado de 4 roles: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`), `RN-SEG-25` (ámbito obligatorio: usuario con rol `RESPONSABLE_LAB` debe tener al menos un laboratorio asignado; `RESPONSABLE_FACULTAD` debe tener facultad asignada), `RN-SEG-26` (desactivación lógica sin borrado físico para auditoría).
- **Roles RBAC & Ámbito:** `ADMIN` exclusivamente.
- **Propósito de la Pantalla:** Crear usuarios del sistema, resetear accesos, asignarles uno de los 4 roles canónicos y configurar sus alcances territoriales en `ambitos_usuario` (soporte multi-laboratorio según PM-05).
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Usuarios y Permisos > Directorio de Cuentas Institucionales                    |
+--------------------------------------------------------------------------------+
| TOOLBAR: [ + Nuevo Usuario ]   [ Rol: Todos v ]   [ Buscar por Nombre/Correo ] |
|--------------------------------------------------------------------------------|
| TABLA DE USUARIOS (DataTable PrimeReact):                                      |
| +-------------------------+--------------------+----------------+------------+ |
| | Nombre y Apellidos      | Correo Inst.       | Rol Canónico   | Ámbito     | |
| +-------------------------+--------------------+----------------+------------+ |
| | Juan Pérez Mendoza      | jperez@unsch.edu.pe| RESPONSABLE_LAB| Lab-101,102| |
| | María Choque Gómez      | mchoque@...        | TECNICO        | Fac. Minas | |
| | Carlos Paipay Vega      | cpaipay@...        | ADMIN          | Global     | |
| +-------------------------+--------------------+----------------+------------+ |
+--------------------------------------------------------------------------------+
| DIÁLOGO: Asignar Rol y Ámbitos de Autorización                                 |
| Rol Canónico: [ Dropdown: RESPONSABLE_LAB                         v ]          |
| Facultades Permitidas: [ MultiSelect: Fac. Ingeniería de Minas    v ]          |
| Laboratorios Asignados: [ MultiSelect: Lab Cómputo 1, Lab Redes   v ]          |
| [ Cancelar ]                                           [ Guardar Permisos ]    |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `DataTable`, `Column`, `Button`, `Tag`, `Dialog`, `Dropdown`, `MultiSelect`, `InputText`, `ConfirmDialog`, `Toast`.
- **Integración API REST:**
  - `GET /api/v1/identity/users?page=1&limit=10&role=...`
  - `POST /api/v1/identity/users` (creación de usuario)
  - `PATCH /api/v1/identity/users/:id/roles-and-scopes`
    - Body: `{ role: 'RESPONSABLE_LAB', scopes: { faculty_ids: [...], laboratory_ids: [...] } }`
- **Validaciones en Cliente:** Si el rol es `RESPONSABLE_LAB`, el array de `laboratory_ids` no puede estar vacío (`RN-SEG-25`).
- **Estados de Interfaz:** Skeleton de filas; error modal si se intenta auto-eliminar la cuenta del propio admin conectado.

```
================================================================================
SCR-M1-03: Directorio de Laboratorios y Salas Especializadas
================================================================================
```
- **Ruta URL:** `/laboratorios`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/laboratorios/page.tsx`
- **Trazabilidad Funcional:** `CU-ORG-05` / `RF-005` (Directorio y consulta de laboratorios autorizados para el usuario).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` (filtrado automático según el ámbito del token JWT).
- **Propósito:** Mostrar los laboratorios que el usuario tiene bajo su responsabilidad o supervisión, permitiendo el salto rápido al mapa 2D (`/laboratorios/[id]/mapa`) o a sus estaciones de trabajo (`/laboratorios/[id]/estaciones`).

---

### SECCIÓN 3: M2 — INVENTARIO Y ACTIVOS TI

```
================================================================================
SCR-M2-01: Inventario General de Activos TI (Búsqueda y Filtros)
================================================================================
```
- **Ruta URL:** `/activos`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/page.tsx` y `apps/web/src/modules/assets/components/AssetDataTable.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ACT-16` (Motor de Búsqueda Multicriterio), `CU-ACT-17` (Filtrado Jerárquico y Segmentación).
  - Requisitos Funcionales: `RF-016` (Búsqueda), `RF-017` (Filtrado).
  - Reglas de Negocio: `RN-ACT-07` (búsqueda multicriterio indexada por código, número de serie, marca, modelo y denominación), `RN-ACT-08` (filtro jerárquico Facultad -> Escuela -> Laboratorio), `RN-ACT-09` (filtros cerrados por los tres ejes de estado de `modelos-estado.md`).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`. Restricción de ámbito territorial activa (los responsables de laboratorio solo ven los activos de sus salas asignadas).
- **Propósito de la Pantalla:** Servir como la consola principal de consulta y administración patrimonial de todos los bienes TI e instrumental científico de los laboratorios.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Inventario de Activos TI > Listado General de Bienes                           |
+--------------------------------------------------------------------------------+
| PANEL DE FILTRADO JERÁRQUICO Y MULTICRITERIO                                   |
| [ Facultad: Todas v ] [ Escuela: Todas v ] [ Laboratorio: Lab-101 v ]          |
| [ Condición Técnica: Todas v ] [ Disponibilidad: Todas v ] [ Sit. Patrimonial: Todas v ]
| [ Barra de Búsqueda: "Core i7", "UNSCH-LAB-...", "Serie..."             [Buscar] ]
+--------------------------------------------------------------------------------+
| TOOLBAR: [ + Nuevo Activo ]  [ Carga Masiva (Excel) ]  [ Exportar CSV/XLSX ]    |
|--------------------------------------------------------------------------------|
| TABLA DE ACTIVOS (DataTable PrimeReact con ordenación y anchos dinámicos):     |
| +-------------+-------------------------+-----------+----------------+-------+ |
| | Código UNSCH| Denominación / Modelo   | Lab / Pct.| Estados (3 Ejes)       |Acción | |
| +-------------+-------------------------+-----------+----------------+-------+ |
| | UNSCH-00101 | PC Dell OptiPlex 7090   | Lab 1 / P1| [Op][Disp][Act]| [Ver] | |
| | UNSCH-00102 | Osciloscopio Digital 4Ch| Lab Elec  | [Falla][Disp]  | [Ver] | |
| | UNSCH-00103 | Servidor Rack PowerEdge | Centro Cmp| [Op][Disp][Act]| [Ver] | |
| +-------------+-------------------------+-----------+----------------+-------+ |
| Paginador: [10] [25] [50] por página                Total de activos: 1,420    |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `DataTable`, `Column`, `InputText`, `Dropdown`, `Button`, `Tag` (con colores semánticos: verde para `OPERATIVO`/`DISPONIBLE`/`ACTIVO`, amarillo para `EN_MANTENIMIENTO`/`PRESTADO`/`BAJA_EN_TRAMITE`, rojo para `EN_FALLA`/`DE_BAJA`), `Toolbar`, `Skeleton`.
- **Integración API REST:**
  - `GET /api/v1/assets?page=1&limit=10&search=...&labId=...&condicion=...`
    - Respuestas: `{ success: true, data: { items: [...], total: 1420, page: 1, limit: 10 } }`
- **Validaciones en Cliente:** Búsqueda con debounce de 350ms para no saturar la API.
- **Estados de Interfaz:** Skeleton con 8 filas y 5 columnas animado; si no hay resultados tras un filtro, renderiza `EmptyState` variante `no-results` con botón "Limpiar Filtros".

```
================================================================================
SCR-M2-02: Alta Individual de Activo TI / Instrumental
================================================================================
```
- **Ruta URL:** `/activos/nuevo`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/nuevo/page.tsx` y `apps/web/src/modules/assets/components/AssetCreateForm.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ACT-07`, `CU-ACT-08`, `CU-ACT-09`, `CU-ACT-11`, `CU-ACT-12`, `CU-ACT-13`, `CU-ACT-60`, `CU-ACT-46`.
  - Requisitos Funcionales: `RF-007` (Alta individual), `RF-008` (UUID), `RF-009` (Código institucional), `RF-011` (Categorías), `RF-012` (Ficha técnica estructurada), `RF-013` (Ubicación física), `RF-060` (Tipificación multidisciplinaria), `RF-046` (Catálogos estandarizados).
  - Reglas de Negocio: `RN-ACT-01` (generación de UUID v4 en base de datos), `RN-ACT-02` (código patrimonial institucional único con máscara estandarizada), `RN-ACT-03` (categorías taxativas: COMPUTO, REDES, MOBILIARIO, INSTRUMENTAL, AUDIOVISUAL), `RN-ACT-04` (especificaciones técnicas en JSONB estructurado según categoría), `RN-ACT-05` (asignación a sala obligatoria), `RN-ACT-06` (estado inicial por defecto: `OPERATIVO`, `DISPONIBLE`, `ACTIVO`).
- **Roles RBAC & Ámbito:** `RESPONSABLE_LAB`, `ADMIN`.
- **Propósito de la Pantalla:** Formulario guiado por secciones para la incorporación de un nuevo bien patrimonial al inventario de un laboratorio.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Inventario > Registro de Nuevo Activo                                          |
+--------------------------------------------------------------------------------+
| PASO 1: Identificación y Codificación                                          |
| Código Patrimonial UNSCH: [ UNSCH-LAB-2026-00981 ] (Auto o Manual validado)   |
| Denominación del Bien: [ Computadora de Escritorio Core i7-12700 16GB        ] |
| Categoría: [ Dropdown: EQUIPO_COMPUTO v ] Marca: [ HP ] Modelo: [ ProDesk 400]|
| Número de Serie Fabricante: [ MXL2048991X           ]                           |
+--------------------------------------------------------------------------------+
| PASO 2: Ubicación y Custodia Inicial                                           |
| Laboratorio Destino: [ Dropdown: Laboratorio Cómputo 101                     v]|
| Estación / Puesto de Trabajo: [ Dropdown: Puesto N.° 15                     v]|
+--------------------------------------------------------------------------------+
| PASO 3: Ficha Técnica Estructurada (Dinámica según Categoría)                 |
| [ Si es Cómputo ]: Procesador: [ Core i7 ] RAM (GB): [ 16 ] Almacenam.: [ 512GB]|
| Dirección MAC: [ 00:1B:44:11:3A:B7 ] Sistema Operativo: [ Windows 11 Pro    ] |
+--------------------------------------------------------------------------------+
| [ Cancelar ]                                            [ Registrar Activo ]   |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Card`, `InputText`, `Dropdown`, `InputNumber`, `Button`, `Divider`, `Toast`, `Message`.
- **Integración API REST:**
  - `POST /api/v1/assets`
    - Headers: `Idempotency-Key: <uuid-v4>` (`RF-038`)
    - Body: `{ codigo_patrimonial, denominacion, categoria, marca, modelo, numero_serie, laboratorio_id, puesto_id, especificaciones_tecnicas: { ... } }`
    - Respuestas: `201 Created` con el ID generado y redirección a `/activos/[id]`.
- **Validaciones en Cliente (Zod):**
  - `codigo_patrimonial`: `z.string().min(5).max(30)`
  - `denominacion`: `z.string().min(3).max(150)`
  - `laboratorio_id`: `z.string().uuid()`
- **Estados de Interfaz:** Botón bloqueado con spinner mientras se procesa; mensaje de error específico si el código patrimonial o la serie ya existen (`409 Conflict`).

```
================================================================================
SCR-M2-03: Ficha Integral del Activo (Pestañas Multidimensionales)
================================================================================
```
- **Ruta URL:** `/activos/[id]` (soporta query `?tab=resumen|estados|qr|historial|componentes|topologia`)
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/[id]/page.tsx` y `apps/web/src/modules/assets/components/AssetDetailTabs.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ACT-15` (Consulta Ficha), `CU-ACT-14` (Gestión de Estados), `CU-ACT-10` (Código QR), `CU-ANL-31` (Historial Timeline), `CU-ACT-64` (Pasaporte Digital), `CU-ACT-57` (Componentes), `CU-ACT-74` (Topología).
  - Requisitos Funcionales: `RF-015`, `RF-014`, `RF-010`, `RF-031`, `RF-064`, `RF-057`, `RF-074`.
  - Reglas de Negocio: Invariantes `INV-ACT-01` a `INV-ACT-06` (un activo en `DE_BAJA` es terminal; si está `EN_FALLA`, no puede estar `DISPONIBLE`; si está `PRESTADO`, no puede estar `OPERATIVO` en sala; concurrencia optimista `INV-ACT-07`).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito de la Pantalla:** Ofrecer la vista de 360 grados de un bien patrimonial: ficha técnica, sus 3 ejes de estado, su QR descargable para impresión física, su historial inmutable de eventos de dominio (`eventos_dominio`) y la topología de red o componentes.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Activos > Ficha Técnica > UNSCH-LAB-00101 (Dell OptiPlex 7090)                 |
+--------------------------------------------------------------------------------+
| CABECERA DEL ACTIVO:                                                           |
| Denominación: PC Dell OptiPlex 7090 Intel Core i7 16GB RAM                     |
| Ubicación: Pabellón G - Lab Cómputo 1 - Puesto 04    Custodio: Ing. J. Pérez   |
| Estados Actuales: [ Condición: OPERATIVO ] [ Disponibilidad: DISPONIBLE ] [ ACTIVO ]
| Acciones Rápidas: [ Editar Ficha ]  [ Cambiar Estado ]  [ Reportar Incidencia ]|
+--------------------------------------------------------------------------------+
| PESTAÑAS (TabView PrimeReact):                                                 |
| [ Pestaña 1: Resumen ]  [ Pestaña 2: Código QR ]  [ Pestaña 3: Historial Timeline ]
| [ Pestaña 4: Componentes Internos ]  [ Pestaña 5: Pasaporte Digital R2 ]        |
|--------------------------------------------------------------------------------|
| VISTA DE PESTAÑA HISTORIAL (Timeline PrimeReact):                              |
| (•) 20/11/2026 14:30 - Mantenimiento Preventivo Ejecutado (Téc. Choque)        |
|     "Limpieza interna, cambio de pasta térmica y diagnóstico de memoria OK."   |
| (•) 15/09/2026 09:15 - Cambio de Estado a OPERATIVO (Resp. Pérez)              |
| (•) 10/09/2026 11:00 - Incidencia Registrada INC-2026-0045: Falla en fuente   |
| (•) 01/03/2026 08:00 - Alta Inicial de Activo en Inventario                    |
+--------------------------------------------------------------------------------+
| DIÁLOGO: Cambio de Estado Operativo / Disponibilidad                           |
| Condición Técnica: [ Dropdown: EN_MANTENIMIENTO v ]                            |
| Disponibilidad:    [ Dropdown: DISPONIBLE       v ]                            |
| Motivo del Cambio: [ InputTextarea: "Ingreso a taller por mantenimiento anual"]|
| [ Cancelar ]                                              [ Confirmar Cambio ] |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `TabView`, `TabPanel`, `Timeline`, `Card`, `Tag`, `Button`, `Dialog`, `Dropdown`, `InputTextarea`, `Toast`.
- **Integración API REST:**
  - `GET /api/v1/assets/:id`: devuelve el objeto del activo completo con su versión concurrente (`version`).
  - `GET /api/v1/analytics/history/asset/:id`: devuelve la lista de eventos de dominio ordenados cronológicamente desc.
  - `PATCH /api/v1/assets/:id/state`:
    - Headers: `If-Match: "<version>"` (`RF-039`)
    - Body: `{ condicion_tecnica, disponibilidad, motivo }`
- **Validaciones en Cliente:** Si `condicion_tecnica === 'EN_FALLA'`, la disponibilidad no puede ser `DISPONIBLE` (`INV-ACT-02`).
- **Estados de Interfaz:** Skeleton de tarjetas y timeline; Toast de error si ocurre colisión de concurrencia `412 Precondition Failed` recargando los datos.

```
================================================================================
SCR-M2-04: Edición de Activo con Concurrencia Optimista
================================================================================
```
- **Ruta URL:** `/activos/[id]/editar`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/[id]/editar/page.tsx`
- **Trazabilidad Funcional:** `CU-ACT-09`, `CU-ACT-11`, `CU-ACT-12`, `CU-ACT-13`, `CU-SEG-39` / `RF-039`.
- **Propósito:** Modificación de especificaciones técnicas, ubicación física y características con control de concurrencia optimista (`If-Match: version`).

```
================================================================================
SCR-M2-05: Carga Masiva Atómica Prevalidada (Wizard en 3 Pasos)
================================================================================
```
- **Ruta URL:** `/activos/importar`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/importar/page.tsx` y `apps/web/src/modules/assets/components/AssetImportWizard.tsx`
- **Trazabilidad Funcional:**
  - Caso de Uso: `CU-ACT-41` (Carga Masiva Atómica Prevalidada).
  - Requisito Funcional: `RF-041`.
  - Reglas de Negocio: `RN-ACT-56` (formato plantilla CSV/Excel oficial), `RN-ACT-57` (prevalidación atómica en memoria/BD temporal sin escritura en `activos`, cálculo de hash SHA-256 del lote), `RN-ACT-58` (confirmación explícita con hash verificado; si una sola fila falla, se rechaza el lote completo con reporte de errores por fila/columna).
- **Roles RBAC & Ámbito:** `RESPONSABLE_LAB`, `ADMIN`.
- **Propósito de la Pantalla:** Permitir la subida masiva de decenas o cientos de activos mediante hoja de cálculo con total garantía de consistencia transaccional.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Inventario > Carga Masiva Atómica de Activos                                   |
+--------------------------------------------------------------------------------+
| WIZARD STEPS: [ (1) Subir Archivo ] ===> [ (2) Prevalidación ] ===> [ (3) Confirmar ]
|--------------------------------------------------------------------------------|
| PASO 1: Descarga de Plantilla y Subida                                         |
| [ Descargar Plantilla Oficial CSV/Excel ]                                      |
| Zona de Carga (PrimeReact FileUpload):                                         |
| +----------------------------------------------------------------------------+ |
| |              Arrastre aquí el archivo .xlsx o .csv (Máx. 5MB)              | |
| |                    [ Seleccionar Archivo del Equipo ]                      | |
| +----------------------------------------------------------------------------+ |
| Archivo: inventario_lab_redes_2026.xlsx (42.5 KB)                              |
| [   EJECUTAR PREVALIDACIÓN EN SERVIDOR   ]                                     |
|--------------------------------------------------------------------------------|
| PASO 2: Resultado de Prevalidación (Simulación Atómica Sin Escritura)         |
| Estado: [ Badge Verde: 45 Filas Válidas ]  [ Badge Rojo: 0 Filas con Error ]  |
| Hash del Lote SHA-256: 7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd20 |
| Previsualización de los primeros 5 registros:                                  |
| +----+---------------+--------------------+------------+---------------------+ |
| | Fila| Código UNSCH | Denominación       | Categoría  | Estado Validación   | |
| +----+---------------+--------------------+------------+---------------------+ |
| | 2  | UNSCH-2026-01 | Switch Cisco 2960  | REDES      | [ OK: Válido ]      | |
| | 3  | UNSCH-2026-02 | Router Mikrotik    | REDES      | [ OK: Válido ]      | |
| +----+---------------+--------------------+------------+---------------------+ |
| [ Descartar Lote ]                       [ CONFIRMAR ESCRITURA DEFINITIVA ]    |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Steps`, `FileUpload`, `DataTable`, `Column`, `Tag`, `Button`, `ProgressBar`, `Message`.
- **Integración API REST:**
  - `POST /api/v1/assets/import/prevalidate`: sube el archivo multipart, parsea y valida sin escribir en tablas maestras. Devuelve `{ batchHash, totalRows, validRows, errors: [] }`.
  - `POST /api/v1/assets/import/confirm`: envía `{ batchHash }`. Escribe transaccionalmente en PostgreSQL dentro de un bloque `BEGIN ... COMMIT`.
- **Validaciones en Cliente:** Archivo de extensión `.xlsx` o `.csv` menor a 5MB.
- **Estados de Interfaz:** `ProgressBar` en modo indeterminado durante la prevalidación en servidor.

```
================================================================================
SCR-M2-06: Reconciliación Patrimonial Institucional (Directiva MEF)
================================================================================
```
- **Ruta URL:** `/activos/conciliacion`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/activos/conciliacion/page.tsx`
- **Trazabilidad Funcional:** `CU-INV-69` / `RF-069` (Reconciliación Patrimonial MEF) y `CU-INV-49` / `RF-049` (Conteo Físico por Laboratorio).
- **Roles RBAC & Ámbito:** `ADMIN` (MVP), ampliable a `RESPONSABLE_LAB` en Release 2.
- **Propósito:** Comparar el padrón del SIGA/Patrimonio MEF contra el inventario físico real de los laboratorios, detectando sobrantes, faltantes y discrepancias de estado.

```
================================================================================
SCR-M2-07: Traslados, Bajas Patrimoniales y Préstamos (Release 2)
================================================================================
```
- **Ruta URL:** `/activos/movimientos`
- **Trazabilidad Funcional:** `CU-ACT-42` (Traslados, RF-042), `CU-ACT-43` (Bajas en 3 etapas, RF-043), `CU-ACT-48` (Préstamos temporales, RF-048).

```
================================================================================
SCR-M2-08: Garantías, Contratos y Licencias de Software (Release 2)
================================================================================
```
- **Ruta URL:** `/contratos-licencias`
- **Trazabilidad Funcional:** `CU-ACT-66` (Garantías y Proveedores, RF-066), `CU-ACT-67` (Licencias de Software, RF-067).

```
================================================================================
SCR-M2-09: Kardex de Insumos, Residuos RESPEL/RAEE y Muestras
================================================================================
```
- **Ruta URL:** `/insumos`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/insumos/page.tsx`
- **Trazabilidad Funcional:** `CU-ACT-78` (Kardex de consumibles, RF-078), `CU-ACT-81` (Residuos RESPEL/RAEE, RF-081), `CU-ACT-86` (Cadena de custodia de muestras, RF-086).
- **Roles RBAC & Ámbito:** `RESPONSABLE_LAB`, `ADMIN`.

```
================================================================================
SCR-M2-10: Estaciones de Trabajo y Telemetría por Computadora
================================================================================
```
- **Ruta URL:** `/laboratorios/[id]/estaciones`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/laboratorios/[id]/estaciones/page.tsx`
- **Trazabilidad Funcional:** `CU-ACT-56` (Ingesta de Telemetría por PC, RF-056), `CU-ACT-53` (Agrupación por Estación, RF-053).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito:** Monitorear el estado de cada computadora en la sala (CPU, memoria, disco, IP, encendido/apagado en tiempo real enviado por el agente cliente de telemetría).

```
================================================================================
SCR-M2-11: Inventario Móvil Offline-First (Terminal Kiosco)
================================================================================
```
- **Ruta URL:** `/inventario-movil`
- **Trazabilidad Funcional:** `CU-INV-65` / `RF-065` (Modo Móvil Offline-First con IndexedDB para auditorías físicas en sótanos o zonas sin Wi-Fi).

---

### SECCIÓN 4: M3 — SOPORTE, MANTENIMIENTO, METROLOGÍA Y SST

```
================================================================================
SCR-M3-01: Bandeja Operativa de Incidencias Técnicas
================================================================================
```
- **Ruta URL:** `/incidencias`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/incidencias/page.tsx` y `apps/web/src/modules/support/components/IncidentInbox.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-INC-18` (Registro), `CU-INC-19` (Categorización), `CU-INC-21` (Código Único), `CU-INC-22` (Triaje Automático), `CU-INC-30` (Máquina de Estados Finita).
  - Requisitos Funcionales: `RF-018`, `RF-019`, `RF-021`, `RF-022`, `RF-030`.
  - Reglas de Negocio: `RN-INC-01` (código `INC-YYYY-XXXXX`), `RN-INC-02` (triaje automático: prioridad calculada según impacto y criticidad del activo: CRITICA, ALTA, MEDIA, BAJA), `RN-INC-03` (máquina finita de 7 estados: `REGISTRADA -> ASIGNADA -> EN_DIAGNOSTICO -> EN_ATENCION -> RESUELTA -> CERRADA`, o `CANCELADA`).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito de la Pantalla:** Mesa de ayuda técnica de la OTIC. Visualizar, filtrar y clasificar las solicitudes de soporte de los laboratorios.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Mesa de Ayuda > Bandeja de Incidencias Técnicas                                |
+--------------------------------------------------------------------------------+
| MÉTRICAS RÁPIDAS (Bento Cards):                                                |
| [ 8 Nuevas/Sin Asignar ]  [ 12 En Atención ]  [ 3 Críticas ]  [ 95% SLA Cumpl.]|
|--------------------------------------------------------------------------------|
| FILTROS: [ Estado: Todos v ] [ Prioridad: Todas v ] [ Laboratorio: Todos v ]   |
| TOOLBAR: [ + Registrar Incidencia Interna ]      [ Buscar Ticket / Activo ]    |
|--------------------------------------------------------------------------------|
| BANDEJA DE TICKETS (DataTable PrimeReact):                                     |
| +--------------+------------+--------------------+-----------+--------+------+ |
| | Código Ticket| Fecha Reg. | Activo / Equipo    | Laboratorio| Prior. |Estado| |
| +--------------+------------+--------------------+-----------+--------+------+ |
| | INC-2026-0045| 22/11 08:30| PC Core i7 (Pto 14)| Lab Cómput| CRITICA|[ASIG]| |
| | INC-2026-0044| 21/11 16:00| Proyector Epson HD | Sala Audi | MEDIA  |[DIAG]| |
| | INC-2026-0043| 21/11 11:15| Switch 24 Puertos  | Lab Redes | ALTA   |[RESU]| |
| +--------------+------------+--------------------+-----------+--------+------+ |
| [ << ] [ 1 ] [ 2 ] [ >> ]                               Total tickets: 45      |
+--------------------------------------------------------------------------------+
| DIÁLOGO: Registro Rápido de Incidencia (Modal)                                 |
| Activo Afectado: [ Buscar por Código UNSCH: UNSCH-LAB-00101               [Q] ]|
| Categoría: [ Dropdown: HARDWARE_INTERNO v ]                                    |
| Descripción Detallada: [ InputTextarea: "La fuente emite olor a quemado..."   ]|
| [ Cancelar ]                                               [ Abrir Incidencia ]|
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `DataTable`, `Column`, `Tag`, `Button`, `Dialog`, `Dropdown`, `InputTextarea`, `Toast`, `Skeleton`.
- **Integración API REST:**
  - `GET /api/v1/support/incidents?status=...&priority=...`
  - `POST /api/v1/support/incidents`
    - Headers: `Idempotency-Key: <uuid>`
    - Body: `{ activo_id, categoria, descripcion, prioridad_manual? }`
- **Validaciones en Cliente:** `activo_id` obligatorio y `descripcion` con mínimo 15 caracteres explicativos.
- **Estados de Interfaz:** Si la bandeja no tiene tickets pendientes, muestra `EmptyState` variante `zero-inbox` con mensaje "Todo al día en la mesa de ayuda".

```
================================================================================
SCR-M3-02: Detalle de Incidencia, Triaje, Diagnóstico y Reparación
================================================================================
```
- **Ruta URL:** `/incidencias/[id]`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/incidencias/[id]/page.tsx` y `apps/web/src/modules/support/components/IncidentDetailView.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-INC-23` (Asignación), `CU-INC-24` (Diagnóstico), `CU-MAN-25` (Mantenimiento Correctivo), `CU-EVI-20` (Evidencias), `CU-MNT-29` (Repuestos), `CU-MNT-45` (Conformidad y Cierre).
  - Requisitos Funcionales: `RF-023`, `RF-024`, `RF-025`, `RF-020`, `RF-029`, `RF-045`.
  - Reglas de Negocio: Invariantes `INV-INC-01` a `INV-INC-06` (transición de estados estricta, diagnóstico obligatorio antes de reparación, conformidad del responsable para el cierre definitivo).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito de la Pantalla:** Consola operativa del técnico y del responsable para diagnosticar el problema, registrar las acciones correctivas ejecutadas, adjuntar fotos de evidencia y emitir la conformidad de cierre.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Incidencias > Ticket INC-2026-0045 (CRÍTICA)                                   |
+--------------------------------------------------------------------------------+
| LÍNEA DE ESTADOS (Stepper PrimeReact):                                         |
| [X] REGISTRADA ==> [X] ASIGNADA ==> [X] EN DIAGNÓSTICO ==> ( ) EN ATENCIÓN ... |
|--------------------------------------------------------------------------------|
| PANEL IZQUIERDO: Datos del Incidente    | PANEL DERECHO: Acciones Operativas   |
| Activo: UNSCH-LAB-00101 (Dell OptiPlex) | Estado Actual: EN_DIAGNOSTICO        |
| Sala: Lab Cómputo 1 - Puesto 14         | Técnico Asignado: Téc. Pedro Quispe  |
| Reportante: Docente Juan Flores         | [ Botón: Reasignar Técnico ]         |
| Fecha: 22/11/2026 08:30 hrs             |--------------------------------------|
| Descripción: "PC no enciende tras corte | ACCIONES TÉCNICAS:                   |
| de energía en la sala."                 | [ Registrar Diagnóstico Técnico ]    |
|                                         | [ Registrar Mantenimiento Correctivo]|
| EVIDENCIAS FOTOGRÁFICAS (Galería):      | [ Solicitar Repuestos al Almacén ]   |
| [ Foto 1: Fuente ]  [ + Subir Foto ]    | [ Cerrar con Acta de Conformidad ]   |
+--------------------------------------------------------------------------------+
| DIÁLOGO: Registro de Mantenimiento Correctivo                                  |
| Trabajo Realizado: [ InputTextarea: "Reemplazo de fuente de poder 500W..."   ] |
| Repuestos Utilizados: [ Dropdown: Fuente ATX 500W Dell - Cantidad: 1         ] |
| Horas de Trabajo: [ 2.5 ] Resultado Técnico: (*) Éxito  ( ) No Reparable       |
| [ Cancelar ]                                       [ Guardar Intervención ]    |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Steps`, `Card`, `Button`, `Dialog`, `InputTextarea`, `Dropdown`, `InputNumber`, `Image` (para evidencias), `Toast`, `ConfirmDialog`.
- **Integración API REST:**
  - `GET /api/v1/support/incidents/:id`
  - `PATCH /api/v1/support/incidents/:id/assign`: `{ tecnico_id }`
  - `POST /api/v1/support/incidents/:id/diagnosis`: `{ diagnostico, tiempo_estimado_horas }`
  - `POST /api/v1/support/incidents/:id/corrective-maintenance`: `{ trabajo_realizado, repuestos: [...], horas_hombre, resultado }`
  - `PATCH /api/v1/support/incidents/:id/close`: `{ conformidad_responsable: true, comentarios }`
- **Validaciones en Cliente:** No se permite cerrar una incidencia sin haber registrado al menos una intervención correctiva exitosa.

```
================================================================================
SCR-M3-03: Plan y Calendario de Mantenimiento Preventivo
================================================================================
```
- **Ruta URL:** `/mantenimientos` *(nota: en plural para evitar colisión con el 503)*
- **Ubicación Física:** `apps/web/src/app/(dashboard)/mantenimientos/page.tsx`
- **Trazabilidad Funcional:** `CU-MNT-26` (Programación), `CU-MAN-50` (Ejecución preventiva), `CU-MNT-27` (Cálculo automático), `CU-MNT-28` (Alertas). `RF-026`, `RF-050`, `RF-027`, `RF-028`.
- **Roles RBAC & Ámbito:** `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito:** Planificar paradas técnicas por laboratorio, generar cronogramas y registrar checklists de mantenimiento preventivo.

```
================================================================================
SCR-M3-04: Seguridad de Laboratorio (SST), Hojas MSDS e Inspecciones
================================================================================
```
- **Ruta URL:** `/sst`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/sst/page.tsx`
- **Trazabilidad Funcional:** `CU-SOP-80` (Hojas MSDS y EPP por práctica, RF-080), `CU-SOP-82` (Inspección de dispositivos de emergencia como extintores, lavaojos y botiquines, RF-082).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.

```
================================================================================
SCR-M3-05: Préstamo de Kits de Instrumental Menor y Firma Digital
================================================================================
```
- **Ruta URL:** `/prestamos-instrumental`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/prestamos-instrumental/page.tsx`
- **Trazabilidad Funcional:** `CU-SOP-84` / `RF-084` (Préstamo de multímetros, calibradores y kits con checklist de salida/retorno y captura de firma táctil digital del estudiante o docente en canvas).
- **Roles RBAC & Ámbito:** `TECNICO`, `RESPONSABLE_LAB`.

```
================================================================================
SCR-M3-06: Protocolos de Calibración y Metrología ISO/IEC 17025 (Release 2)
================================================================================
```
- **Ruta URL:** `/metrologia`
- **Trazabilidad Funcional:** `CU-MNT-61` / `RF-061`, `CU-MNT-75` / `RF-075` (Calibración metrológica y certificados).

```
================================================================================
SCR-M3-07: Almacén y Despacho de Repuestos (Release 2)
================================================================================
```
- **Ruta URL:** `/almacen-repuestos`
- **Trazabilidad Funcional:** `CU-MNT-68` / `RF-068` (Stock de memorias RAM, discos, fuentes y cables).

```
================================================================================
SCR-M3-08: Base de Conocimientos Técnicos y Autoservicio (Release 2)
================================================================================
```
- **Ruta URL:** `/base-conocimientos`
- **Trazabilidad Funcional:** `CU-MNT-73` / `RF-073` (Artículos de solución a problemas frecuentes de laboratorio).

---

### SECCIÓN 5: M4 — ANALÍTICA, REPORTES Y CALIDAD

```
================================================================================
SCR-M4-01: Dashboard Operativo por Laboratorio en Tiempo Real
================================================================================
```
- **Ruta URL:** `/inicio`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/inicio/page.tsx` y `apps/web/src/modules/analytics/components/OperationalDashboard.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ANL-33` (Dashboard Operativo), `CU-ANL-36` (Tiempo Real).
  - Requisitos Funcionales: `RF-033`, `RF-036`.
  - Reglas de Negocio: `RN-ANL-01` (cálculo de disponibilidad global = horas operativas / horas programadas), `RN-ANL-02` (indicador MTBF y MTTR por sala), `RN-ANL-03` (actualización de métricas en dashboard).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito de la Pantalla:** Pantalla de bienvenida principal tras autenticación. Provee una vista de pájaro con tarjetas Bento Box de salud operativa, incidencias críticas abiertas y equipos fuera de servicio.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Panel Principal > Dashboard Operativo de Laboratorios                          |
+--------------------------------------------------------------------------------+
| BENTO GRID DE INDICADORES OPERACIONALES:                                       |
| +-------------------------+ +-------------------------+ +--------------------+ |
| | DISPONIBILIDAD TOTAL    | | ACTIVOS EN SERVICIO     | | TICKETS ACTIVOS    | |
| | 98.4%                   | | 1,385 / 1,420           | | 15 Pendientes      | |
| | [ +0.8% vs mes anterior]| | [ 25 Mantenimiento ]    | | [ 2 Críticos ]     | |
| +-------------------------+ +-------------------------+ +--------------------+ |
|--------------------------------------------------------------------------------|
| GRÁFICAS DE TENDENCIA (PrimeReact Chart):                                      |
| +------------------------------------+ +-------------------------------------+ |
| | Incidencias por Tipo de Falla      | | Tasa de Falla por Laboratorio (Pab.)| |
| | [ Gráfica de Barras Borgoña/Dorado]| | [ Gráfica de Líneas Mensual ]       | |
| +------------------------------------+ +-------------------------------------+ |
|--------------------------------------------------------------------------------|
| LISTA RÁPIDA: Equipos Críticos en Falla o Mantenimiento Pendiente              |
| +-------------+-------------------------+--------------------+---------------+ |
| | Código      | Equipo                  | Sala               | Tiempo Falla  | |
| +-------------+-------------------------+--------------------+---------------+ |
| | UNSCH-00102 | Osciloscopio Digital    | Lab. Electrónica   | 3 días        | |
| | UNSCH-00450 | Servidor Blade          | Centro de Cómputo  | 4 horas       | |
| +-------------+-------------------------+--------------------+---------------+ |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `Card`, `Chart` (Chart.js wrapper con tema institucional), `DataTable`, `Tag`, `Button`, `Skeleton`.
- **Integración API REST:**
  - `GET /api/v1/analytics/dashboard?labId=...`: devuelve JSON de métricas consolidadas.
- **Estados de Interfaz:** Skeleton de tarjetas y gráficos mientras resuelve el endpoint.

```
================================================================================
SCR-M4-02: Visualizador Interactivo 2D de Mapas de Laboratorio
================================================================================
```
- **Ruta URL:** `/laboratorios/[id]/mapa`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/laboratorios/[id]/mapa/page.tsx` y `apps/web/src/modules/analytics/components/LabFloorPlan2D.tsx`
- **Trazabilidad Funcional:** `CU-ANL-58` / `RF-058` (Visualizador 2D interactivo de distribución espacial de mesas, puestos y activos).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito:** Mostrar el plano físico del laboratorio. Cada puesto es un nodo interactivo en SVG/Canvas que se colorea en verde (operativo), amarillo (mantenimiento) o rojo (falla), abriendo el detalle del equipo al hacer clic.

```
================================================================================
SCR-M4-03: Centro de Reportes Estructurados y Exportación CSV/XLSX (Release 2)
================================================================================
```
- **Ruta URL:** `/reportes`
- **Trazabilidad Funcional:** `CU-ANL-34` (Reportes Estructurados, RF-034), `CU-ANL-35` (Exportación CSV/XLSX, RF-035).

```
================================================================================
SCR-M4-04: Analítica Económica (TCO), Riesgo y Detección de Anomalías (Release 2)
================================================================================
```
- **Ruta URL:** `/analitica`
- **Trazabilidad Funcional:** `CU-REP-70` (TCO y Plan de Bajas, RF-070), `CU-REP-71` (Matriz de Riesgo Operativo, RF-071), `CU-ANL-32` (Fallas recurrentes, RF-032), `CU-REP-72` (Anomalías de telemetría, RF-072).

```
================================================================================
SCR-M4-05: Dossier de Acreditación Universitaria ICACIT / SUNEDU
================================================================================
```
- **Ruta URL:** `/acreditacion`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/acreditacion/page.tsx`
- **Trazabilidad Funcional:** `CU-ANA-87` / `RF-087` (Generación de Dossier de Calidad e Infraestructura para licenciamiento y acreditación), `CU-ANA-88` / `RF-088` (Encuestas de satisfacción).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
- **Propósito:** Compilar en un solo clic las evidencias de horas de uso, mantenimiento preventivo ejecutado, disponibilidad de software con licencia y condiciones de bioseguridad requeridas por SUNEDU e ICACIT, exportando un PDF oficial foliado.

```
================================================================================
SCR-M4-06: Monitoreo Ambiental IoT (Temperatura, Humedad, Energía) (Release 2)
================================================================================
```
- **Ruta URL:** `/monitoreo-ambiental`
- **Trazabilidad Funcional:** `CU-ANA-89` / `RF-089` (Sensores IoT ambientales en salas críticas de servidores y laboratorios de química/biología).

```
================================================================================
SCR-M4-07: Auditoría Automatizada de Consistencia Operacional (Release 2)
================================================================================
```
- **Ruta URL:** `/auditoria/consistencia`
- **Trazabilidad Funcional:** `CU-AUD-52` / `RF-052` (Detección de inconsistencias: activos huérfanos, tickets abiertos sin técnico, custodios desvinculados).

---

### SECCIÓN 6: M5 — SEGURIDAD, INTEGRIDAD Y OBSERVABILIDAD

```
================================================================================
SCR-M5-01: Visor de Pistas de Auditoría Inmutables (WORM)
================================================================================
```
- **Ruta URL:** `/auditoria`
- **Ubicación Física:** `apps/web/src/app/(dashboard)/auditoria/page.tsx` y `apps/web/src/modules/integrity/components/AuditLogViewer.tsx`
- **Trazabilidad Funcional:**
  - Caso de Uso: `CU-SEG-37` (Pistas de Auditoría Inmutables).
  - Requisito Funcional: `RF-037`.
  - Reglas de Negocio: `RN-SEG-15` (registro transaccional síncrono en `auditoria_eventos`), `RN-SEG-16` (inmutabilidad estricta WORM garantizada por trigger `fn_bloquear_mutacion`), `RN-SEG-17` (metadatos obligatorios: `usuario_id`, `ip_origen`, `accion`, `entidad`, `datos_anteriores`, `datos_nuevos`, `timestamp`).
- **Roles RBAC & Ámbito:** `ADMIN` exclusivamente.
- **Propósito de la Pantalla:** Inspeccionar el registro forense del sistema para auditorías internas, peritajes o cumplimiento de la Ley N.º 29733 de Protección de Datos Personales.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Seguridad e Integridad > Visor de Pistas de Auditoría Forense (WORM)          |
+--------------------------------------------------------------------------------+
| FILTROS FORENSES:                                                              |
| [ Entidad: Todas v ] [ Acción: INSERT | UPDATE | DELETE v ] [ Usuario: [     ] ]|
| Rango de Fechas: [ 01/11/2026 ] a [ 25/11/2026 ]       [ Filtrar Registro ]     |
|--------------------------------------------------------------------------------|
| TABLA DE LOGS (Solo Lectura - Inmutable):                                      |
| +--------------------+------------------+---------+-----------+-------------+ |
| | Fecha y Hora (UTC) | Usuario          | IP      | Acción    | Entidad     | |
| +--------------------+------------------+---------+-----------+-------------+ |
| | 22/11 14:15:02     | jperez@unsch...  | 10.0.4.5| UPDATE    | activos     | |
| | 22/11 11:30:19     | mchoque@unsch... | 10.0.4.8| INSERT    | tickets_inc | |
| +--------------------+------------------+---------+-----------+-------------+ |
| [ Botón: Ver Comparativa Diff JSON (Antes vs Después) ]                        |
+--------------------------------------------------------------------------------+
| DIÁLOGO: Detalle de Mutación y Diff JSON                                       |
| Registro ID: c3a4e9b8-4412-4f32-881a-992019ab4210                             |
| Valores Anteriores (JSON):             Valores Nuevos (JSON):                  |
| { "condicion": "OPERATIVO" }           { "condicion": "EN_FALLA" }             |
| Hash del Evento: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852  |
| [ Cerrar ]                                                                     |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `DataTable`, `Column`, `Calendar`, `Dropdown`, `InputText`, `Dialog`, `Tag`, `Button`.
- **Integración API REST:**
  - `GET /api/v1/integrity/audit-logs?page=1&limit=25&entity=...&action=...`
- **Validaciones en Cliente:** No permite mutaciones ni borrados (pantalla 100% de solo lectura).

---

### SECCIÓN 7: M6 — GESTIÓN ACADÉMICA DE LABORATORIOS

```
================================================================================
SCR-M6-01: Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho)
================================================================================
```
- **Ruta URL:** `/practicas` (soporta query `?tab=puestos|asistencia|despacho`)
- **Ubicación Física:** `apps/web/src/app/(dashboard)/practicas/page.tsx` y `apps/web/src/modules/academic/components/AcademicPracticeTabs.tsx`
- **Trazabilidad Funcional:**
  - Casos de Uso: `CU-ACA-54` (Matrícula y Puestos), `CU-ACA-55` (Asistencia y Bitácora), `CU-ACA-79` (Despacho de Insumos).
  - Requisitos Funcionales: `RF-054`, `RF-055`, `RF-079`.
  - Reglas de Negocio: `RN-ACA-01` (asignación de estudiante a un puesto físico fijo durante el semestre para trazabilidad ante roturas o fallas), `RN-ACA-02` (bitácora de sesión inmutable tras el cierre de clase), `RN-ACA-03` (despacho PEPS de reactivos e insumos vinculado a la guía de práctica).
- **Roles RBAC & Ámbito:** `ADMIN`, `RESPONSABLE_LAB` (registra o supervisa en nombre del docente conforme a la decisión P-03 / PM-01).
- **Propósito de la Pantalla:** Administrar el desarrollo académico de las clases prácticas: asignar a cada estudiante su PC o mesa de trabajo, registrar asistencia y registrar el consumo de materiales.
- **Wireframe Estructural (Layout):**
```text
+--------------------------------------------------------------------------------+
| Prácticas de Laboratorio > Asignaturas y Sesiones Académicas                   |
+--------------------------------------------------------------------------------+
| PESTAÑAS: [ Tab 1: Asignación de Puestos ] [ Tab 2: Control de Asistencia ] [ Tab 3: Despacho Insumos ]
|--------------------------------------------------------------------------------|
| SELECCIÓN DE GRUPO: Asignatura: [ Sistemas Operativos v ] Grupo: [ G1 v ] Sala: [ Lab 101 ]
|--------------------------------------------------------------------------------|
| MATRIZ DE PUESTOS (Grid Interactivo):                                          |
| +-------------------+ +-------------------+ +-------------------+              |
| | Puesto 01         | | Puesto 02         | | Puesto 03         |              |
| | Quispe C., Mario  | | Alanya R., Sofia  | | [ Puesto Libre ]  |              |
| | PC: UNSCH-00101   | | PC: UNSCH-00102   | | PC: UNSCH-00103   |              |
| +-------------------+ +-------------------+ +-------------------+              |
|--------------------------------------------------------------------------------|
| REGISTRO DE ASISTENCIA Y BITÁCORA:                                             |
| Fecha: 22/11/2026 · Guía N.° 4: "Gestión de Memoria y Procesos"                |
| Estudiantes Presentes: 24 / 25     Observaciones: "PC 05 con mouse defectuoso" |
| [ Botón: Cerrar y Bloquear Bitácora de Sesión ]                                |
+--------------------------------------------------------------------------------+
```
- **Componentes PrimeReact:** `TabView`, `TabPanel`, `Dropdown`, `DataTable`, `Card`, `Button`, `Tag`, `Toast`, `ConfirmDialog`.
- **Integración API REST:**
  - `GET /api/v1/academic/labs/:labId/seats`
  - `POST /api/v1/academic/seats/assign`: `{ grupo_id, estudiante_codigo, puesto_numero }`
  - `POST /api/v1/academic/attendance`: `{ sesion_id, asistencias: [...] }`
  - `POST /api/v1/academic/sesiones/:id/despacho-insumos`: `{ insumo_id, cantidad_despachada }`
- **Validaciones en Cliente:** No se puede asignar a dos estudiantes al mismo puesto en el mismo horario.

```
================================================================================
SCR-M6-02: Calendario y Reservas de Laboratorios (Release 2)
================================================================================
```
- **Ruta URL:** `/reservas`
- **Trazabilidad Funcional:** `CU-ACA-62` (Calendario de reservas, RF-062), `CU-ACA-63` (Verificación previa de disponibilidad técnica, RF-063), `CU-ACA-76` (Motor de contingencias y alternativas, RF-076).

```
================================================================================
SCR-M6-03: Portal Estudiante / Turnos Libres Open Lab (Release 2)
================================================================================
```
- **Ruta URL:** `/open-lab`
- **Trazabilidad Funcional:** `CU-ACA-83` / `RF-083` (Consulta de puestos disponibles y reserva de turnos para prácticas libres de estudiantes).

```
================================================================================
SCR-M6-04: Bitácora Experimental de Equipamiento de Alta Gama (Release 2)
================================================================================
```
- **Ruta URL:** `/bitacora-investigacion`
- **Trazabilidad Funcional:** `CU-ACA-85` / `RF-085` (Registro de corridas y horas de uso de cromatógrafos, espectrómetros o servidores GPU).

---

### SECCIÓN 8: PANTALLAS DE ESTADO Y ERROR DEL SISTEMA (SYSTEM STATES)

Conforme a la implementación en `apps/web/src/shared/system-states/`, todas las pantallas de error utilizan **animaciones SVG originales con CSS** construidas mediante tokens institucionales (`--motion-*`), soporte estricto de `prefers-reduced-motion` y cero código hardcodeado:

| Ruta URL | Estado HTTP / Evento | Componente / Archivo | Comportamiento UX y Recuperación |
|---|---|---|---|
| `/400` | 400 Bad Request | `apps/web/src/app/(system)/400/page.tsx` | Error de parámetros o payload inválido. Botón para retornar al dashboard. |
| `/401` | 401 Unauthorized | `apps/web/src/app/(system)/401/page.tsx` | Sesión caducada. Captura `?returnUrl=` y redirige limpiamente a `/login`. |
| `/403` | 403 Forbidden | `apps/web/src/app/(system)/403/page.tsx` | Permiso insuficiente por RBAC o sala fuera de ámbito. **No cierra la sesión** del usuario; ofrece volver atrás. |
| `/404` | 404 Not Found | `apps/web/src/app/not-found.tsx` | Recurso o URL inexistente. Ofrece búsqueda o regreso a la vista principal. |
| `/429` | 429 Too Many Requests | `apps/web/src/app/(system)/429/page.tsx` | Exceso de peticiones (rate limit). Lee `?retryAfter=` y muestra cuenta regresiva en segundos con reintento automático. |
| `/error/500` | 500 Internal Error | `apps/web/src/app/(system)/error/500/page.tsx` | Error no controlado en servidor. Muestra `traceId` único institucional para soporte técnico OTIC sin exponer el stack trace. |
| `/502` | 502 Bad Gateway | `apps/web/src/app/(system)/502/page.tsx` | Servidor backend no alcanzable por Nginx. Botón de reintento. |
| `/mantenimiento` | 503 Service Unavailable | `apps/web/src/app/(system)/mantenimiento/page.tsx` | Mantenimiento programado de servidores. Muestra hora estimada de retorno `?eta=...`. Rewrite configurado desde `/503`. |
| `/504` | 504 Gateway Timeout | `apps/web/src/app/(system)/504/page.tsx` | Base de datos o servicio tardó demasiado en responder. Reintento seguro. |
| `/offline` | Pérdida de Conexión | `apps/web/src/app/(system)/offline/page.tsx` | Listener global `window.addEventListener('offline')`. Indica trabajo local en espera de reconexión. |
| `/estados-sistema` | Demostración | `apps/web/src/app/(system)/estados-sistema/page.tsx` | Catálogo de pruebas para desarrolladores y auditoría visual. |

---

## 4. Guía y Protocolo de Implementación Frontend ("White Coding")

Para que un programador o agente implemente cualquiera de las pantallas anteriores, debe cumplir con las siguientes 5 reglas de oro:

1. **Ubicación de Archivos (Feature-First):**
   - La página en `apps/web/src/app/(dashboard)/<ruta>/page.tsx` solo importa el contenedor del módulo.
   - La lógica reside en `apps/web/src/modules/<modulo>/components/<NombrePantalla>.tsx`.
2. **Consumo de APIs REST:**
   - Prohibido usar `fetch` o `axios` crudo en los componentes. Utilizar `apiClient` desde `apps/web/src/shared/api/client.ts` con manejo automático de errores y cabeceras de correlación (`X-Correlation-Id`).
3. **Manejo de Mutaciones Seguras:**
   - Toda creación o acción sensible (alta de activo, apertura de ticket, carga masiva) debe incluir cabecera `Idempotency-Key: crypto.randomUUID()`.
   - Toda actualización de entidades versionadas debe incluir cabecera `If-Match: String(entity.version)`.
4. **Estados Visuales Garantizados:**
   - La vista debe contemplar siempre 4 estados: `loading` (con `Skeleton`), `empty` (con `EmptyState` cuando la API retorne lista vacía), `error` (con `ErrorState` y reintento) y `success` (datos renderizados en PrimeReact `DataTable` o tarjetas).
5. **Calidad de Código y Tipos:**
   - Los contratos DTO deben importarse de `@sgl-unsch/contracts`.
   - Verificar siempre ejecutando `pnpm --filter @sgl-unsch/web typecheck` y `pnpm --filter @sgl-unsch/web lint`.

---
*Fin de la Especificación Técnica de Pantallas de SGL-UNSCH (Fase F3).*
