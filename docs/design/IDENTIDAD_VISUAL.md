# Identidad visual canónica — Sistema de Gestión Escolar "Guamán Poma de Ayala" (UNSCH)

> [!IMPORTANT]
> **Fuente de verdad única de la identidad visual del sistema** (adoptada el 2026-11-22).
> Cualquier color, tipografía, radio, sombra, curva de movimiento o regla de foco del frontend debe salir de este documento.
> Si el código y este documento difieren, **manda este documento** y el código se corrige.

## 0. Estado de adopción en `apps/web`

| Aspecto | Estado |
| :--- | :--- |
| Origen del inventario | Extraído el 2026-11-22 de la implementación de referencia (`frontend/tailwind.config.ts`, `frontend/app/globals.css`, `frontend/app/layout.tsx`, `frontend/modules/shared/prime/theme/unsch-lara.css`, `frontend/modules/shared/system-states/motion/mdes-base.css`, `frontend/modules/squads/squad_3_calificaciones/utils/cneb-scale.ts`, `frontend/modules/intranet/components/IntranetShell.tsx`). Esas rutas **no existen** en este monorepo; sus equivalentes viven en `apps/web/src/`. |
| Paleta actual de `apps/web` | **Migrada (2026-11-22).** Variables en `apps/web/src/app/globals.css`, clases en `apps/web/tailwind.config.ts`, valores white-label por defecto en `apps/web/src/shared/config/institution.ts`. Las variables `--brand-*` se conservan: `--brand-secondary` ahora es borgoña oscuro `#3A0008`. La paleta anterior (verde `#00482B`, azul `#002855`, dorado `#D4AF37`) queda retirada. |
| Tema PrimeReact | `apps/web/src/shared/prime/theme/unsch-lara.css`, **generado** con `node scripts/build-prime-theme.mjs` (desde `apps/web`) a partir de `lara-light-blue`. Hay que regenerarlo tras actualizar `primereact`. Los colores de los componentes Prime quedan fijos en borgoña y no siguen un cambio white-label en runtime. |
| Tipografía | Inter (`--font-inter`) y Outfit (`--font-outfit`) se cargan con `next/font` en `apps/web/src/app/layout.tsx`. Roboto / Roboto Condensed (portal `bbd-`) no se cargan todavía. |
| Superficie pública (2026-12-10) | Los tokens del landing *UNSCH Labs* (`alike.module.css`) se promovieron a variables `--public-*` en `globals.css` y a clases Tailwind `public-*` (§16). Los usan el landing, `/login`, `/qr/*`, las pantallas de estado del sistema y el 404. El dashboard interno no cambia. Las clases del portal `bbd-*` (§4, §11, §13) aún no están implementadas. |
| `docs/design-tokens.json` | Tokens del landing *UNSCH Labs* (`landing.module.css`). Es un alcance distinto; no sustituye a este documento. |
| Modo de color | Solo tema claro (`color-scheme: light`). |

---

## 1. Identidad de marca

| Rol | Hex | Uso |
| :--- | :--- | :--- |
| Borgoña institucional (primario) | `#4F000B` | Color principal, botones primarios, sidebar, encabezados institucionales |
| Borgoña oscuro | `#3A0008` | Superficies oscuras, títulos de intranet, hover profundo |
| Borgoña profundo | `#290006` | Final de degradados (sidebar, banner del hub), texto sobre pastel |
| Borgoña claro | `#8F1025` | Anillo de foco, selección de texto (`::selection`) |
| Granate (landing) | `#7A1E30` | Navbar, footer, headings y botón primario del portal público |
| Granate acento | `#9B2226` | Etiquetas y destacados en landing |
| Blanco | `#FFFFFF` | Color secundario de marca, texto sobre borgoña |
| Marfil | `#FAF7F3` | Fondos suaves, secondary |
| Dorado institucional | `#AF8846` | Acento (gold), bordes decorativos |

Fondo del `<body>`: `#FFFCF8` · Selección de texto: fondo `#8F1025`, texto blanco.

## 2. Paleta base (variables CSS en `:root`)

### 2.1 Marca

| Variable | Hex | Clase Tailwind |
| :--- | :--- | :--- |
| `--primary-colors-primary-brand` | `#4F000B` | `bg-brand`, `text-brand`, `cyan` (alias) |
| `--primary-colors-secondary-brand` | `#FFFFFF` | `brand-secondary` |
| `--secondary-colors-primary-brand-dark` | `#3A0008` | `brand-dark`, `navy` (alias) |
| `--secondary-colors-primary-brand-light` | `#8F1025` | `brand-light`, `sea` (alias) |
| `--secondary-colors-tan` | `#D6D3C4` | `tan` |

### 2.2 Grises

| Variable | Hex | Clase |
| :--- | :--- | :--- |
| `--secondary-colors-gray-100` | `#F6F6F6` | `gray-100` |
| `--secondary-colors-gray-200` | `#EAEAEA` | `gray-200` |
| `--secondary-colors-gray-300` | `#D1D1D1` | `gray-300` |
| `--secondary-colors-gray-400` | `#A7A7A7` | `gray-400` |
| `--secondary-colors-gray-500` | `#707070` | `gray-500` |
| `--secondary-colors-gray-600` | `#626262` | `gray-600` |
| `--secondary-colors-gray-700` | `#535353` | `gray-700` |
| `--secondary-colors-gray-800` | `#3E3E3E` | `gray-800` |
| `--secondary-colors-gray-900` | `#202020` | `gray-900` (texto base) |
| `--secondary-colors-black` | `#000000` | `gray-black` |

### 2.3 Acentos

| Variable | Hex | Clase |
| :--- | :--- | :--- |
| `--accent-colors-ivory` | `#FAF7F3` | `accent-ivory`, `soft` (alias) |
| `--accent-colors-cream` | `#D6D3C4` | `accent-cream` |
| `--accent-colors-rouge` | `#95463B` | `accent-rouge` |
| `--accent-colors-gold` | `#AF8846` | `accent-gold` |
| `--accent-colors-olive` | `#5B6236` | `accent-olive` |
| `--accent-colors-green` | `#76987B` | `accent-green` |
| `--accent-colors-teal` | `#1B9D92` | `accent-teal` |
| `--accent-colors-cobalt` | `#48597E` | `accent-cobalt` |
| `--accent-colors-purple` | `#7F6078` | `accent-purple` |

### 2.4 Enlaces

| Variable | Hex | Clase |
| :--- | :--- | :--- |
| `--links-link` | `#4F001A` | `link` |
| `--links-link-hover` | `#732F2F` | `link-hover` |
| `--links-link-on-dark` | `#FFFFFF` | `link-on-dark` |
| `--links-link-on-dark-hover` | `#E9E4DC` | `link-on-dark-hover` |

### 2.5 Utilidades (estados)

| Variable | Hex | Clase | Significado |
| :--- | :--- | :--- | :--- |
| `--utilities-success` | `#389F5A` | `utility-success` | Éxito |
| `--utilities-error` | `#D04343` | `utility-error` | Error |
| `--utilities-warning` | `#E5B229` | `utility-warning` | Advertencia |
| `--utilities-info` | `#3A567B` | `utility-info` | Información |

## 3. Tokens semánticos (shadcn/ui, formato HSL)

> [!WARNING]
> En la referencia, `globals.css` define estos tokens dos veces. Rige el bloque **HSL**, porque Tailwind los consume como `hsl(var(--x))`; el bloque hex queda sobrescrito. Al implementar en `apps/web`, definir **solo** el bloque HSL.

| Token | HSL efectivo | ≈ Hex | Clase |
| :--- | :--- | :--- | :--- |
| `--background` | `0 0% 100%` | `#FFFFFF` | `bg-background` |
| `--foreground` | `0 0% 13%` | `#212121` | `text-foreground` |
| `--card` / `--popover` | `0 0% 100%` | `#FFFFFF` | `bg-card`, `bg-popover` |
| `--card-foreground` / `--popover-foreground` | `0 0% 13%` | `#212121` | |
| `--primary` | `352 100% 15%` | `#4D000B` | `bg-primary` |
| `--primary-foreground` | `34 41% 97%` | `#FAF7F3` | `text-primary-foreground` |
| `--secondary` | `34 41% 97%` | `#FAF7F3` | `bg-secondary` |
| `--secondary-foreground` | `352 100% 15%` | `#4D000B` | |
| `--muted` | `0 0% 96%` | `#F5F5F5` | `bg-muted` |
| `--muted-foreground` | `0 0% 38%` | `#616161` | `text-muted-foreground` |
| `--accent` | `34 35% 93%` | `#F3EDE5` | `bg-accent` |
| `--accent-foreground` | `352 100% 15%` | `#4D000B` | |
| `--destructive` | `0 60% 54%` | `#D04343` | `bg-destructive` |
| `--destructive-foreground` | `0 0% 100%` | `#FFFFFF` | |
| `--gold` | `38 43% 48%` | `#AF8846` | `bg-gold`, `text-gold` |
| `--gold-foreground` | `0 0% 100%` | `#FFFFFF` | |
| `--border` | `0 0% 92%` | `#EBEBEB` | `border-border` |
| `--input` | `0 0% 82%` | `#D1D1D1` | `border-input` |
| `--ring` | `352 100% 15%` | `#4D000B` | `ring-ring` |
| `--radius` | `0.75rem` (12px) | — | radio base |

## 4. Paleta del portal público (landing, prefijo `bbd-`)

Se aplica dentro de `.bbd-page`, que además reasigna algunas variables base: `--primary-colors-primary-brand: #7A1E30`, `--secondary-colors-primary-brand-dark: #4F000B`, `--secondary-colors-primary-brand-light: #9B2226`, `--accent-colors-ivory: #F8FAFC`, `--accent-colors-cream: #F1ECEA`, `--accent-colors-rouge` / `--accent-colors-cobalt: #9B2226`, `--accent-colors-gold: #79500D`. Texto por defecto `--bbd-shade-80`, fuente Roboto.

### 4.1 Papel / neutros

| Variable | Valor | Uso |
| :--- | :--- | :--- |
| `--bbd-paper-lightest` | `#FFFFFF` | Fondo principal |
| `--bbd-paper-lighter` | `#F8FAFC` | Fondos secundarios |
| `--bbd-paper-light` | `#F1ECEA` | Hover de listas |
| `--bbd-paper-normal` | `#E5E7EB` | Bordes de tarjeta |
| `--bbd-paper-dark` | `#B5A29E` | Bordes secundarios / inactivos |
| `--bbd-paper-darker` | `#64748B` | Texto secundario |
| `--bbd-paper-darkest` | `#241719` | Texto de máxima jerarquía |
| `--bbd-neutral-lightest` | `#F1ECEA` | |
| `--bbd-ink` | `#291719` | Texto de menú y contenido |
| `--bbd-shade-80` | `rgba(41,23,25,.80)` | Párrafos |
| `--bbd-shade-25` | `rgba(79,0,11,.25)` | Sombras y superposiciones |

### 4.2 Rosa / granate

| Variable | Hex | Uso |
| :--- | :--- | :--- |
| `--bbd-pink-darkest` | `#290006` | Texto sobre pastel |
| `--bbd-pink-darker` | `#3A0008` | Superficies oscuras |
| `--bbd-pink-dark` | `#4F000B` | Institucional principal |
| `--bbd-pink-normal` | `#7A1E30` | Botones primarios |
| `--bbd-pink-light` | `#9B2226` | Etiquetas |
| `--bbd-pink-lighter` | `#C32942` | Tarjetas destacadas |
| `--bbd-pink-lightest` | `#E64B63` | Decoraciones |
| `--bbd-pink-pastel-1` | `#F9A7B1` | Tarjetas Bento |
| `--bbd-pink-pastel-2` | `#FCE0E4` | Fondos suaves |
| `--bbd-pink-stats-bg` | `#FFF0F2` | Fondo de estadísticas |

`--bbd-blue-*` existe por compatibilidad pero apunta a granates (`#4F000B`, `#7A1E30`, `#9B2226`, `#C32942`, `#FCE0E4`).

### 4.3 Dorado

| Variable | Hex | Uso |
| :--- | :--- | :--- |
| `--bbd-gold-darkest` | `#4A3008` | Texto sobre dorado |
| `--bbd-gold-darker` | `#79500D` | Títulos destacados |
| `--bbd-gold-dark` | `#A87515` | Acentos |
| `--bbd-gold-normal` | `#D49A22` | Indicadores protagonistas |
| `--bbd-gold-light` | `#E5B342` | Tarjetas |
| `--bbd-gold-lighter` | `#F0CD76` | Resaltados |
| `--bbd-gold-lightest` | `#F8E3A9` | Barras, foco en nav/footer |
| `--bbd-gold-pastel` | `#FFF5DC` | Fondos de tarjeta |

### 4.4 Naranja

| Variable | Hex | Uso |
| :--- | :--- | :--- |
| `--bbd-orange-darkest` | `#54230C` | |
| `--bbd-orange-darker` | `#803711` | |
| `--bbd-orange-dark` | `#B34E19` | Textos de bloque naranja |
| `--bbd-orange-normal` | `#D96522` | Números grandes |
| `--bbd-orange-light` | `#ED7B32` | Tarjetas |
| `--bbd-orange-lighter` | `#F69B60` | Tarjetas apiladas |
| `--bbd-orange-lightest` | `#FBC18F` | Barras de progreso |
| `--bbd-orange-pastel` | `#FFF0E5` | Fondos estadísticos |

### 4.5 Verde

| Variable | Hex | Uso |
| :--- | :--- | :--- |
| `--bbd-green-darkest` | `#16432B` | |
| `--bbd-green-darker` | `#1E5938` | |
| `--bbd-green-dark` | `#287548` | Números grandes |
| `--bbd-green-normal` | `#32965C` | Tarjetas protagonistas |
| `--bbd-green-light` | `#58B77B` | Elementos activos |
| `--bbd-green-lighter` | `#86D39D` | |
| `--bbd-green-lightest` | `#B7EBC4` | Barras de progreso |
| `--bbd-green-pastel` | `#EAF8EE` | Fondos |

### 4.6 Alias institucionales y semánticos del portal

| Variable | Hex |
| :--- | :--- |
| `--institutional-white` / `-smoke` / `-gray-light` / `-gray` / `-gray-dark` | `#FFFFFF` / `#F8FAFC` / `#E5E7EB` / `#64748B` / `#4B5563` |
| `--institutional-burgundy` / `-maroon` / `-maroon-accent` / `-navy` | `#4F000B` / `#7A1E30` / `#9B2226` / `#7A1E30` |
| `--color-navbar`, `--color-footer`, `--color-heading`, `--color-primary` | `#7A1E30` |
| `--color-heading-institutional`, `--color-primary-hover` | `#4F000B` |
| `--color-accent` | `#9B2226` |
| `--color-background` / `-secondary` | `#FFFFFF` / `#F8FAFC` |
| `--color-text-primary` / `-secondary` / `-muted` | `#291719` / `#4B5563` / `#64748B` |
| `--color-border` | `#E5E7EB` |

## 5. Escala de calificación CNEB (Squad 3)

`cneb-scale.ts` — insignias de nota:

| Nivel | Significado | Clases | Texto |
| :--- | :--- | :--- | :--- |
| AD | Logro destacado | `bg-utility-success/15 border-utility-success/30` | `#1F6B3A` |
| A | Logro esperado | `bg-accent-cobalt/10 border-accent-cobalt/25` | `#48597E` |
| B | En proceso | `bg-gold/15 border-gold/30` | `#6B5226` |
| C | En inicio | `bg-destructive/10 border-destructive/30` | `#D04343` |

Tipos de actividad: `TAREA` → cobalto (`bg-accent-cobalt/10`), `PRACTICA` → teal (`bg-accent-teal/10`, texto `#13716A`).

## 6. Tipografía

### 6.1 Familias

| Variable / clase | Fuente | Carga | Uso |
| :--- | :--- | :--- | :--- |
| `--font-sans` → `font-sans` | Inter | `next/font` | Texto base de la intranet |
| `--font-heading` → `font-heading`, `font-display`, `font-serif` | Outfit | `next/font` | Títulos de intranet |
| `--font-roboto` → `font-roboto`, `.bbd-font-body` | Roboto 300/400/500/700 | Google Fonts | Cuerpo del portal público, botones |
| `--font-roboto-condensed` → `font-condensed`, `.bbd-font-display` | Roboto Condensed 300/700/900 | Google Fonts | Titulares display del portal |
| Tema PrimeReact `--font-family` | `system-ui` (-apple-system, Segoe UI, Roboto…) | — | Componentes Prime |

### 6.2 Escala display (portal) — Roboto Condensed 900, MAYÚSCULAS, `letter-spacing: -0.025em`

| Clase | <768px | ≥768px | ≥1024px | ≥1280px |
| :--- | :--- | :--- | :--- | :--- |
| `.bbd-h1` | 48px / 0.92 | 72px / 0.95 | 66.56px / 1 | 104px / 1 |
| `.bbd-h2` | 48px / 1.05 | 72px / 1.1 | 66.56px / 1.15 | 104px / 1.15 |
| `.bbd-banner-h1` | 32px / 1.15 | 44px / 1.18 | 48px / 1.2 | 64px / 1.2 |

Otros: botón 16px/24px (400), eyebrow 14px/21px (400). Body del Bento: 18–24px, peso 300.

## 7. Espaciado, contenedores y breakpoints

| Elemento | Valor |
| :--- | :--- |
| `.content-width` | `max-width: 1360px`; padding lateral 20px → 28px (≥768px) |
| `.bbd-padding-global` | `max-width: 1440px`; padding 20px → 36px (≥768) → 41px (≥1024) → 64px (≥1280) |
| PrimeReact `--content-padding` | `1.25rem` |
| PrimeReact `--inline-spacing` | `0.5rem` |
| Breakpoints (Tailwind por defecto) | sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536 |

## 8. Radios, bordes y sombras

| Token | Valor |
| :--- | :--- |
| `--radius` (shadcn) | `0.75rem` (12px) |
| PrimeReact `--border-radius` | `6px` |
| `.bbd-btn` | `8px` |
| `.bbd-eyebrow` | `14px` |
| Banner del hub de intranet | `rounded-3xl` (24px) |
| `shadow-card` | `0 10px 35px rgba(60,0,0,0.08)` |
| `shadow-elevated` | `0 20px 40px rgba(80,0,0,0.12)` |

## 9. Tema PrimeReact (`unsch-lara.css`, Lara adaptado)

PrimeReact 10.9.9, modo styled.

| Variable | Valor |
| :--- | :--- |
| `--primary-color` | `var(--primary-colors-primary-brand)` → `#4F000B` |
| `--primary-color-text` | `#FFFFFF` |
| `--prime-focus-ring` / `--focus-ring` | `#E3C4C4` / `0 0 0 0.2rem #E3C4C4` |
| `--prime-highlight-bg` / `--highlight-bg` | `#F7EBEB` |
| `--highlight-text-color` | `#3A0008` |
| `--text-color` / `--text-color-secondary` | `#4B5563` / `#6B7280` |
| `--surface-ground` / `-section` / `-card` / `-overlay` | `#F9FAFB` / `#FFFFFF` / `#FFFFFF` / `#FFFFFF` |
| `--surface-border` / `--surface-hover` | `#DFE7EF` / `#F6F9FC` |
| `--surface-a…f` | `#FFFFFF`, `#F9FAFB`, `#F3F4F6`, `#E5E7EB`, `#FFFFFF`, `#FFFFFF` |
| `--surface-0…900` / `--gray-50…900` | Escala gris Tailwind (`#FFFFFF` → `#111827`) |
| `--maskbg` | `rgba(0,0,0,0.4)` |
| `--font-feature-settings` | `"cv02","cv03","cv04","cv11"` |

Iconografía: PrimeIcons (`primeicons/primeicons.css`).

## 10. Layout de la intranet

| Parte | Especificación |
| :--- | :--- |
| Sidebar desktop (≥768px) | Fijo; 260px expandido / 68px colapsado; degradado `from-brand via-brand-dark to-[#290006]`, texto blanco, `shadow-xl` |
| Transición sidebar | `width 200ms cubic-bezier(0.2,0,0,1)`; se desactiva con `motion-reduce` |
| Estado colapsado | Persistido en cookie (`max-age` 1 año) |
| Scroll del sidebar | Sin barra visible (`.sidebar-scroll`); desvanecido 24px arriba / 32px abajo vía `mask-image` |
| Móvil (<768px) | Drawer |
| Banner del hub | `rounded-3xl`, borde `#AF8846/35`, degradado `#4F000B → #3A0008 → #290006`, `p-6 sm:p-8` |
| Scrollbar global | Oculta en `html`/`body` |

## 11. Degradados y héroes (portal)

| Clase | Composición |
| :--- | :--- |
| `.hero-one` | Fondo `#3A0008` + lineal 90° `rgba(60,0,0,.94)` → `rgba(80,0,0,.86)` → `rgba(122,30,48,.62)` → `rgba(60,0,0,.40)` + radial dorado `rgba(175,136,70,.35)` al 75% 35% |
| `.hero-two` | Lineal 112° `rgba(32,0,0,.95)` → `rgba(80,0,0,.85)` → `rgba(122,30,48,.65)` → `rgba(175,136,70,.40)` + radial crema + `campus/vista-general.webp` |
| `.hero-three` | Lineal 115° `rgba(60,0,0,.95)` → `rgba(122,30,48,.82)` → `rgba(175,136,70,.55)` → `rgba(60,0,0,.40)` + radial dorado + `campus/patio-principal.webp` |
| `.card-img` | Lineal 135° borgoña translúcido + lineal 120° `#F8FAFC` → `#E5E7EB` → `#D49A22` |
| `.hero-text-shadow` | `0 2px 20px rgba(32,0,0,.6)` |

## 12. Movimiento y animación

### 12.1 Curvas

| Token | Valor | Uso |
| :--- | :--- | :--- |
| `--bbd-cubic-default` | `cubic-bezier(0.625,0.05,0,1)` | Subrayado de enlaces |
| `--bbd-smooth-ease` | `cubic-bezier(0.32,0.72,0,1)` | Botón de doble icono |
| `--motion-ease-standard` | `cubic-bezier(0.2,0,0,1)` | Estándar del sistema / sidebar |
| `--motion-ease-enter` | `cubic-bezier(0,0,0.2,1)` | Entradas |
| `--motion-ease-exit` | `cubic-bezier(0.4,0,1,1)` | Salidas |
| `--motion-ease-emphasized` | `cubic-bezier(0.3,0,0,1.3)` | Con overshoot |
| `--motion-ease-anticipate` | `cubic-bezier(0.6,-0.28,0.74,0.05)` | Anticipación |
| `--motion-ease-loop` | `cubic-bezier(0.45,0,0.55,1)` | Bucles ida/vuelta |
| `.fade-in` | `200ms cubic-bezier(0.215,0.61,0.355,1)` | Aparición (opacidad .6→1, Y 2px→0) |
| `.card-hover-lift` | `200ms cubic-bezier(0.25,0.46,0.45,0.94)`; `translateY(-3px)` | Solo `hover: hover` + `pointer: fine` |

### 12.2 Duraciones (MDES)

| Token | Valor |
| :--- | :--- |
| `--motion-dur-instant` | 100ms |
| `--motion-dur-fast` | 200ms |
| `--motion-dur-base` | 320ms |
| `--motion-dur-slow` | 560ms |
| `--motion-duration` (ciclo) | 1800ms |
| Botón `.bbd-btn` | 0.25s (transform/sombra), 0.55s (iconos/texto) |

### 12.3 Paleta de estados del sistema (MDES)

| Tema | primary | secondary | accent | danger | surface | stroke |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Por defecto | `#2563EB` | `#93C5FD` | `#10B981` | `#EF4444` | `#FFFFFF` | `#1E3A8A` |
| dark | `#60A5FA` | `#1E40AF` | `#34D399` | `#F87171` | `#0F172A` | `#BFDBFE` |
| **brand (UNSCH)** | `#4F000B` | `#E8D9C4` | `#AF8846` | — | `#FAF7F3` | `#2B0006` |

### 12.4 Accesibilidad de movimiento

`prefers-reduced-motion: reduce` desactiva `.fade-in`, `.card-hover-lift`, la mascota del footer y las animaciones MDES (frame estático).

## 13. Componentes con estilo propio

| Componente | Especificación |
| :--- | :--- |
| `.bbd-btn` (botón doble icono) | `min-height` 48px, padding 12px 14px, radio 8px, Roboto 16/24. Iconos circulares 32px: el derecho se oculta y el izquierdo aparece en hover; el texto se desplaza 36px |
| `.bbd-eyebrow` (píldora) | `min-height` 42px, padding 10.5px 14px, radio 14px, Roboto 14/21 |
| `.bbd-underline-link` | Subrayado 1.5px `currentColor`, `scaleX` 0→1 de derecha a izquierda, 0.55s |
| Mascota del footer | Track 5.75rem, personaje 5.25rem, sprites idle/walk/jump |
| `.content-auto` | `content-visibility: auto; contain-intrinsic-size: 1px 600px` |

## 14. Foco y accesibilidad

| Regla | Valor |
| :--- | :--- |
| Foco global (`a`, `button`, `input`) | `outline: 3px solid #8F1025; outline-offset: 3px` |
| Foco en nav/footer del portal | `outline-color: #F8E3A9` |
| Botones en nav/footer | `box-shadow: 0 0 0 2px #F9A7B1` |
| Foco PrimeReact | `0 0 0 0.2rem #E3C4C4` |
| Hover | Solo en dispositivos con puntero fino |
| Idioma | `lang="es"` |

## 15. Reglas para mantener el sistema

1. **Dos rojos primarios:** la intranet usa `#4F000B`; el portal público (`.bbd-page`) remapea el primario a `#7A1E30`.
2. **Tokens shadcn:** definir solo el bloque HSL; no duplicar un bloque hex que lo pise.
3. **`--bbd-blue-*` no son azules:** son alias de granate heredados; no usarlos en código nuevo.
4. **MDES por defecto es azul:** usar `data-motion-theme="brand"` para que los estados del sistema salgan con la paleta UNSCH.
5. **Sin hex sueltos:** no escribir `text-[#3A0008]`, `text-[#626262]`, `to-[#290006]`, etc.; usar el token (`brand-dark`, `gray-600`…). Al tocar un componente que los tenga, migrarlo.
6. **Recursos:** favicon `/emblema-unsch.webp`; imágenes de campus en `/campus/*.webp`.

---

## 16. Superficie pública (tokens del landing UNSCH Labs)

Rutas visibles sin sesión: landing `/`, `/login`, `/qr/[codigo]`, estados del sistema (`/400`…`/504`, `/mantenimiento`, `/offline`, `/estados-sistema`), `not-found` y `error`. Variables en `apps/web/src/app/globals.css`; clases en `apps/web/tailwind.config.ts`.

| Token CSS | Valor | Clase Tailwind | Uso |
| :--- | :--- | :--- | :--- |
| `--public-paper` | `#FAF7F3` | `bg-public-paper` | Base marfil bajo el patrón |
| `--public-pattern` | `/brand/patron-andino-tile.webp` (2000px, repetido) | `.public-surface` | Fondo andino estático |
| `--public-ink` | `#181719` | `text-public-ink` | Texto principal |
| `--public-muted` | `#6D6B69` | `text-public-muted` | Texto secundario |
| `--public-wine` | `#4F000B` | `bg-public-wine` | Borgoña institucional, cierre del hero |
| `--public-wine-deep` | `#290006` | `bg-public-wine-deep` | Fondo del hero |
| `--public-granate` | `#7A1E30` | `text-public-granate` | Granate de portal |
| `--public-cta` | `#A52C38` | `bg-public-cta` | Botón de llamada a la acción del hero |
| `--public-gold` | `#AF8846` | `text-public-gold` | Dorado; anillo de foco (3px, offset 3px) |
| `--public-gold-soft` | `#D5B66F` | `text-public-gold-soft` | Dorado sobre fondo oscuro |
| `--public-night` | `#1C1114` | `bg-public-night` | Pie de página |
| `--public-night-muted` | `#AE9FA3` | `text-public-night-muted` | Texto sobre el pie |
| `--public-panel` | `#F2F2ED` | `bg-public-panel` | Paneles claros |
| `--public-hairline` | `#E5E5E5` | `border-public-hairline` | Bordes finos |
| `--public-radius-pill` | `99px` | `rounded-pill` | Píldoras del encabezado |
| `--public-radius-card` | `26px` | `rounded-public-card` | Tarjetas públicas |
| `--public-radius-button` | `18px` | `rounded-public-button` | Botón de llamada a la acción del hero |
| `--public-radius-control` | `12px` | `rounded-public-control` | Campos y botones de formularios públicos (login, estados del sistema) |
| `--public-shadow` | `0 18px 40px rgba(39,0,12,.12)` | `shadow-public` | Sombra de tarjeta |

Clases compuestas: `.public-surface` (fondo + color de texto + foco dorado solo en controles: los elementos con `tabindex="-1"` no lo pintan), `.public-pill` (píldora blanca del encabezado con el logo) y `.public-card` (radio y sombra). En modo oscuro, `.public-surface` cambia a `#160609` sin patrón.

### 16.1 Shell público estándar (`PublicShell`, 2026-12-10)

`/login`, los estados del sistema (`(system)`), `not-found` y `error` usan `apps/web/src/shared/components/public-shell/`:

* **Estructura:** `div.public-surface.min-h-dvh.flex.flex-col` → enlace «Saltar al contenido» → `PublicHeader` → único `<main id="contenido" class="flex-1">` centrado → `PublicFooter`. El fondo andino va de borde a borde, sin marco exterior. Se aplica con los *layouts* de grupo `app/(auth)/layout.tsx` y `app/(system)/layout.tsx`; las pantallas hijas **no** declaran otro `<main>` ni repiten `.public-surface`.
* **Cabezal:** píldora con `/brand/unsch-labs.png` (enlace a `/`) y píldora con `ThemeToggle`. En el flujo del documento, no `fixed`.
* **Pie:** `© {año} UNSCH — Sistema de Gestión de Laboratorios (SGL)` + enlaces «Inicio» y «Soporte» (`mailto:` de `contactEmail`). Clases `.public-footer` (`--public-muted`; `--public-night-muted` en oscuro) y `.public-footer-link` (44 px de alto). Sin fondo propio.
* **Tarjetas de estado:** ilustración dentro de `.state-icon-halo` (círculo de 112 px con 10 % de `--brand-primary`), título con `text-balance`, descripción `max-w-sm`, botones `h-11` + `rounded-public-control`. El foco programático va al `<h1>`.
* **Formularios públicos:** campos y botón primario con `h-11` y `rounded-public-control`.
* `global-error.tsx` replica cabezal y pie de forma estática (no tiene providers).
* `/qr/[codigo]` conserva su `PublicQrShell` propio; el landing `/` conserva el suyo.
* **Escudo institucional (2026-12-10):** sin círculo ni recuadro de color. `InstitutionEmblem` usa por defecto el escudo UNSCH en trazo negro (`/emblema-unsch-negro.webp|png`) y en modo oscuro lo invierte a blanco (`dark:invert`); sobre fondos borgoña fijos se usa `tone="light"` (`/emblema-unsch.webp|png`).

---

## 17. Barra de desplazamiento

Una sola barra para toda la app (`apps/web/src/app/globals.css` §17): fina (`--scrollbar-size: 10px` con `::-webkit-scrollbar` en Chrome, Edge y Safari; `scrollbar-width: thin` solo en Firefox, porque `scrollbar-color` anula los estilos -webkit- y devuelve las flechas), sin flechas, con pista transparente y pulgar redondeado.

| Token | Claro | Oscuro |
| :--- | :--- | :--- |
| `--scrollbar-thumb` | `rgba(79, 0, 11, 0.26)` | `rgba(240, 123, 134, 0.26)` |
| `--scrollbar-thumb-hover` | `rgba(79, 0, 11, 0.5)` | `rgba(240, 123, 134, 0.5)` |
| `--scrollbar-track` | `transparent` | `transparent` |

El pulgar de un contenedor interno se intensifica al pasar el puntero sobre él. `.no-scrollbar` y `.sidebar-nav` ocultan la barra a propósito (riel colapsado del sidebar); las pestañas de PrimeReact también la ocultan. No se definen barras propias por componente.

