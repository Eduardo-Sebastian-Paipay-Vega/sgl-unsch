# Especificación de Pantallas — Módulo: portal-publico

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **1**.

---

## SCR-001 — Portal Público / Landing Page Institucional (`/`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/` · **Grupo:** `public` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Presentar la infraestructura tecnológica y de laboratorios de la UNSCH, difundir los servicios de cómputo y especializados, y proveer acceso directo al sistema interno (/login) y a la consulta de fichas QR.
1. Usuario anónimo ingresa a la URL raíz del portal institucional.
2. Explora el Hero Section con estadísticas de capacidad y laboratorios activos.
3. Filtra el directorio público de laboratorios por facultad o busca por nombre.
4. Hace clic en "Ingresar a la Plataforma" para iniciar sesión o en "Escanear QR" para consultar un bien patrimonial.

### 3. Propuesta de Layout y Componentes
- **Layout:** LandingShell (Portal Público institucional sin sidebar)
- Top Navigation Bar con Escudo UNSCH y enlaces institucionales (PrimeReact Toolbar, Button)
- Hero Section con Bento Grid de estadísticas clave (PrimeReact Card, Tag)
- Directorio público de laboratorios (PrimeReact DataView, Dropdown, InputText)
- Footer institucional con enlaces a OTIC, licenciamiento SUNEDU y acreditación ICACIT

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `facultad_filtro` | string | No | Opcional, ID o código de facultad | filtro_local |
| `termino_busqueda` | string | No | Texto libre máx 100 caracteres | filtro_local |

### 5. Estados UI y Responsividad
- **Loading:** Skeleton Bento Grid y tarjetas de laboratorio tipo placeholder animado con CSS tokenizado
- **Empty:** Empty State cuando ningún laboratorio coincide con los filtros de búsqueda
- **Error:** ErrorScreen 500/502 con reintento automático y contacto de soporte OTIC
- **Móvil (<768px):** Móvil <768px: menú hamburguesa en TopBar, Bento Grid colapsa a 1 columna y DataView en modo lista

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** GET /api/v1/public/labs-summary, GET /api/v1/public/stats
- [ ] Cumple tokens institucionales: Borgoña #4F000B, Dorado #AF8846 y Marfil #FAF7F3 con contraste WCAG 2.2 AA.
- [ ] Carga en menos de 1.5s sin requerir autenticación ni tokens JWT.
- [ ] Totalmente responsive en dispositivos de 360px a 2560px sin scroll horizontal involuntario.
- [ ] Enlaces a /login y /qr/[codigo] funcionales y accesibles mediante teclado.

---
