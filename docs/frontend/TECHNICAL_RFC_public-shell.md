# TECHNICAL_RFC — Shell público estándar, páginas de estado y refinamiento de `/login`

| Campo | Valor |
| :--- | :--- |
| Estado | **Aprobado (2026-12-10) con D-1, D-2 y D-3 según la recomendación · Implementado** |
| Fecha | 2026-12-10 |
| Alcance | `apps/web` (solo frontend). Sin cambios en API, contratos, guards ni cookies |
| Rama | `dev` (árbol de trabajo con ~219 archivos modificados o sin rastrear de trabajo previo: se preservan) |
| Stack verificado | Next.js 15.1 (App Router), React 19, PrimeReact 10.9.9 (modo *styled*, tema `unsch-lara.css`), Tailwind 3.4.17, `lucide-react`. **No hay shadcn/ui en estas pantallas**: se aplica el protocolo `primereact-guardian` (AGENTS.md §5.1) |
| Despliegue | Cloudflare (OpenNext). `DEPLOYMENT_POLICY = FORBIDDEN`: no se despliega nada |

---

## 1. P01 — Auditoría (solo lectura)

### 1.1 Inventario de rutas públicas y de estado

| Ruta / archivo | Wrapper actual | Cabezal | Pie | Observación |
| :--- | :--- | :---: | :---: | :--- |
| `/login` → `app/(auth)/login/page.tsx` → `LoginScreen.tsx` | `<main class="public-surface">` propio | Píldoras fijas (`position: fixed`) | — | El cabezal solo existe aquí |
| `/400`, `/401`, `/403`, `/429`, `/502`, `/504`, `/error/500` → `app/(system)/*/page.tsx` | `<main class="public-surface …">` repetido en cada página | — | — | 7 copias del mismo wrapper |
| `/mantenimiento` (503) | igual | — | — | |
| `/offline` | igual + `OfflineIndicator fullScreen` | — | — | |
| `/estados-sistema` (catálogo de estados) | `<main class="public-surface py-8">` | — | — | Usa `SystemStateLayout compact` dentro de pestañas |
| `not-found.tsx` (404) | igual | — | — | |
| `error.tsx` (frontera de error raíz) | igual | — | — | |
| `global-error.tsx` | `<html><body class="public-surface">` propio | — | — | Reemplaza al layout raíz: **no tiene providers** (tema, institución, PrimeReact) |
| `/qr/[codigo]` | `PublicQrShell` (cabezal borgoña + pie nocturno) | Sí | Sí | Ya tiene shell propio, móvil primero (RF-047) |
| `/` (landing) | `LandingPage` propio | Sí | Sí | Fuera de alcance (`landing-design-guardian`) |
| `(dashboard)/error.tsx` | dentro del layout del dashboard | — | — | Privada: **fuera de alcance** |

No existen hoy rutas de recuperación ni activación de cuenta, ni una página propia de «sesión expirada» (la cubre `/401`).

Nota de comportamiento: `middleware.ts` redirige a `/login?returnUrl=…` cualquier ruta no pública si no hay cookie `sgl_sid`. Un visitante sin sesión que escribe una URL inexistente ve `/login`, no el 404. No se cambia (guard fuera de alcance).

### 1.2 Piezas compartidas existentes

* Fondo andino: clase `.public-surface` en `globals.css` (marfil + patrón; `#160609` en oscuro).
* Marca: `/brand/unsch-labs.png` dentro de `.public-pill`; `InstitutionEmblem` en la tarjeta del login.
* Selector de tema: `ThemeToggle variant="icon"` (con `aria-label`).
* Tarjeta: `.public-card` (radio 26 px, sombra cálida) + `border-public-hairline`.
* Radios de control: `rounded-public-control` = 12 px (`--public-radius-control`).
* Datos del pie ya disponibles en `useInstitution().config`: `systemName`, `footerText`, `contactEmail`.

### 1.3 Medición en el navegador (`localhost:3000`, árbol de trabajo actual)

| Medida | Correo | Contraseña | Botón «Ingresar» |
| :--- | :---: | :---: | :---: |
| Ancho | 374 px | 374 px | 374 px |
| Alto | 50 px | 50 px | **48 px** |
| Radio | 12 px | 12 px | 12 px |

Varias correcciones pedidas **ya están en el árbol de trabajo sin commit** (labels visibles, contraseña al 100 %, validación solo en *blur*/envío, simulador fuera de la tarjeta en un `<details>` flotante). Es probable que las capturas de referencia sean de una versión anterior. El RFC trata lo que falta y deja estable lo que ya existe.

---

## 2. P02 — Diagnóstico e impacto

| # | Problema | Causa raíz | Archivos | Riesgo de regresión | Prioridad |
| :--- | :--- | :--- | :--- | :--- | :---: |
| D1 | Marco rectangular dorado alrededor de la tarjeta del 404 (y demás estados) | `SystemStateLayout` enfoca por programa una `<section tabIndex={-1}>` de ancho completo y `min-h-[65vh]`. La regla `.public-surface :focus-visible { outline: 3px solid var(--public-gold) }` (especificidad 0-2-0, sin capa) gana a la utilidad `outline-none` (0-1-0). Cuando el foco cuenta como *focus-visible* (navegación por teclado o navegación cliente tras usar el teclado), se dibuja un rectángulo dorado de 678 × 539 px alrededor de toda la zona | `globals.css`, `SystemStateLayout.tsx` | Bajo | Alta |
| D2 | Páginas de estado sin cabezal ni pie | Cada página crea su propio `<main>`; no hay shell compartido | 10 `page.tsx` de `(system)`, `not-found.tsx`, `error.tsx`, `global-error.tsx` | Bajo | Alta |
| D3 | Cabezal del login no reutilizable y `position: fixed` | Vive dentro de `LoginScreen`; obliga a `pt-[84px]/[100px]` para no taparse | `LoginScreen.tsx` | Bajo | Alta |
| D4 | Títulos con palabra huérfana («…que / buscas», «…a esta / sección») | `h1` sin `text-wrap: balance` | `SystemStateLayout.tsx` | Nulo | Media |
| D5 | Ilustración sin contenedor circular; descripción muy ancha | `StateIllustration` va suelta; `max-w-md` | `SystemStateLayout.tsx` | Bajo (MDES anima el SVG; hay que comprobar que no se recorte) | Media |
| D6 | Alturas distintas entre inputs (50 px) y botón (48 px) | `min-h-[44px]` + padding de PrimeReact (`0.75rem`) + borde en inputs; `min-h-[48px]` en el botón | `LoginScreen.tsx` | Bajo | Media |
| D7 | Icono de «Ingresar al Sistema» separado del texto en el primer render | El centrado depende de `pt.label = flex-none` sobre la etiqueta de PrimeReact; en el primer render (estilos *styled* inyectados en tiempo de ejecución) se vio el icono pegado al borde izquierdo y el texto centrado aparte. Tras hidratar queda bien | `LoginScreen.tsx` | Bajo | Media |
| D8 | Cabecera de la tarjeta redundante (3 líneas: «Iniciar sesión», nombre del sistema, «Acceso exclusivo…») | Texto acumulado | `LoginScreen.tsx` | Nulo | Baja |
| D9 | Simulador visible en producción y con texto técnico «cookie HttpOnly» | El `<details>` no está condicionado al entorno | `LoginScreen.tsx` | **Medio**: QA usa el simulador | Alta (AR-07) |
| D10 | El simulador flotante (`fixed bottom-4 right-4`) taparía el nuevo pie | Posición fija pensada para una página sin pie | `LoginScreen.tsx` | Bajo | Media |
| D11 | `global-error.tsx` no puede usar el shell normal | Sustituye al layout raíz: sin `ThemeProvider`, `InstitutionProvider` ni `PrimeProvider` | `global-error.tsx` | Bajo | Baja |

---

## 3. P03 — Diseño técnico

### 3.1 Arquitectura del `PublicShell`

```
shared/components/public-shell/
├── PublicShell.tsx    ← min-h-dvh flex flex-col public-surface; enlace «Saltar al contenido»
├── PublicHeader.tsx   ← 'use client' (ThemeToggle): píldora logo (Link "/") + píldora tema
├── PublicFooter.tsx   ← 'use client' (useInstitution): pie compacto
├── index.ts
└── public-shell.test.tsx (Vitest)
```

```tsx
<div className="public-surface flex min-h-dvh flex-col">
  <a href="#contenido" className="sr-only focus:not-sr-only …">Saltar al contenido</a>
  <PublicHeader />                                   {/* en flujo, ya no fixed */}
  <main id="contenido" tabIndex={-1}
        className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
    {children}
  </main>
  <PublicFooter />
</div>
```

Se aplica con *layouts* de grupo para no repetir el wrapper:

* `app/(auth)/layout.tsx` → `<PublicShell>` (cubre `/login`).
* `app/(system)/layout.tsx` → `<PublicShell>` (cubre los 10 estados y el catálogo `/estados-sistema`).
* `not-found.tsx` y `error.tsx` (raíz) no tienen layout de grupo: envuelven `<PublicShell>` directamente.
* `global-error.tsx`: réplica **estática** del cabezal y del pie (sin `ThemeToggle` ni `useInstitution`, que no están disponibles allí), mismos tokens y clases.

Las páginas dejan de crear su propio `<main class="public-surface">`; `LoginScreen` pasa de `<main>` a `<div>` (un solo `<main>` por documento).

### 3.2 Cabezal

Se extrae el actual del login, sin cambio visual: píldora con `unsch-labs.png` enlazada a `/` (`aria-label="UNSCH Labs, volver al inicio"`) a la izquierda y píldora con `ThemeToggle` a la derecha. Pasa de `fixed` a flujo normal (`px-4 pt-4 sm:px-[3%] sm:pt-[30px]`); así desaparece el `pt-[84px]` compensatorio.

### 3.3 Pie (`PublicFooter`)

Una línea en escritorio, dos en móvil, `text-xs`, color `text-public-muted` (claro) y `#AE9FA3` / `public-night-muted` (oscuro):

```
© 2026 UNSCH — Sistema de Gestión de Laboratorios (SGL)      Inicio · Soporte
```

* Año con `new Date().getFullYear()`.
* «Inicio» → `/`; «Soporte» → `mailto:{config.contactEmail}`. Ambos con objetivo táctil ≥ 44 px vertical y foco visible.
* Sin versión de compilación (no existe hoy una variable pública de versión; se puede añadir después).
* Sin borde ni fondo propio: se apoya en el patrón continuo, para no crear otro «marco».

### 3.4 Páginas de estado (`SystemStateLayout`)

* Quitar `min-h-[65vh]` y el `px-4` duplicado: el centrado vertical lo da `main.flex-1`. `compact` se mantiene para el catálogo.
* **Fix D1:** la `<section>` deja de recibir el foco; el foco programático pasa al `<h1>` (`tabIndex={-1}`, `outline-none`), que es el patrón accesible para anunciar la página. Además, en `globals.css`: `.public-surface :focus-visible:not([tabindex="-1"])`, para que ningún contenedor enfocado por programa vuelva a pintar el borde dorado. Los controles interactivos conservan su anillo dorado.
* Ilustración dentro de un halo circular: `size-28 rounded-full grid place-items-center` con fondo `color-mix(in srgb, var(--brand-primary) 10%, transparent)` (clase nueva `.state-icon-halo`, porque `bg-brand-primary/10` no funciona: el color está definido como `var()` sin `<alpha-value>`). El SVG se limita a `w-20` y se comprueba que la animación MDES no se recorte.
* `h1` con `text-balance`; descripción con `max-w-sm mx-auto text-pretty`.
* Botones: ya usan `rounded-public-control` y 44 px; se fija `h-11` para que coincidan con el login.
* `ErrorScreen` (presets, lógica 429/502/503/504, sanitización de `returnUrl`) **no cambia**.

### 3.5 `/login`

| Cambio | Detalle |
| :--- | :--- |
| Cabezal | Se elimina de `LoginScreen` (lo pone el shell). |
| Encabezado de la tarjeta | Emblema + `h1` «Iniciar sesión» + **una** línea: `{config.systemName}`. Se elimina «Acceso exclusivo para operadores autorizados de la UNSCH» (se puede mover al pie o a la ayuda si se prefiere). |
| Alturas | Correo, contraseña y botón con `h-11` (44 px) y `rounded-public-control`; se retiran los `min-h-[44px]` / `min-h-[48px]`. |
| Botón «Ingresar» | Icono y texto como una unidad: contenido propio `<span class="inline-flex items-center justify-center gap-2">` en lugar de depender de `pt.label`. Antes de escribirlo se verifica en `primereact/button/button.d.ts` cómo convive `children` con `loading` (protocolo G2); si no convive, se mantiene `label`+`icon` y se fija `gap-2` en `pt.root` con `pt.icon = 'm-0'`. |
| Labels y validación | Ya correctos (`htmlFor`/`id`, error solo tras *blur* con contenido o al enviar). Sin cambios. |
| Simulador | Solo se renderiza si `process.env.NODE_ENV !== 'production'` **o** `NEXT_PUBLIC_AUTH_SIMULATION === 'true'` (para que QA lo active en staging). Se quita la frase «La sesión se guarda en una cookie HttpOnly». Se sube a `bottom-16` para no tapar el pie. Lógica de los botones intacta. |
| Estados | `loading`, `disabled`, bloqueo 429 con cuenta atrás, `Skeleton`, `Toast` y `Message` sin cambios. |
| Suspense | El *fallback* deja su `<main class="public-surface">` y pinta solo la tarjeta esqueleto (el shell ya está montado por el layout). |

### 3.6 Fuera de alcance confirmado

`/` (landing), `/qr/*` (ver decisión D-2), dashboard, `AppSidebar`, `(dashboard)/error.tsx`, `middleware.ts`, `identity.adapter.ts`, contratos, tokens de `tailwind.config.ts`. No se instalan dependencias.

---

## 4. Lista de archivos

### Crear (8)

| Archivo | Propósito |
| :--- | :--- |
| `apps/web/src/shared/components/public-shell/PublicShell.tsx` | Contenedor |
| `apps/web/src/shared/components/public-shell/PublicHeader.tsx` | Cabezal |
| `apps/web/src/shared/components/public-shell/PublicFooter.tsx` | Pie |
| `apps/web/src/shared/components/public-shell/index.ts` | Barril |
| `apps/web/src/shared/components/public-shell/public-shell.test.tsx` | Pruebas: un solo `<main>`, landmarks `banner`/`contentinfo`, enlaces del pie, `aria-label` del tema |
| `apps/web/src/app/(auth)/layout.tsx` | Shell para `/login` |
| `apps/web/src/app/(system)/layout.tsx` | Shell para los estados y el catálogo |
| `docs/frontend/TECHNICAL_RFC_public-shell.md` | Este documento (ya creado) |

### Modificar (19)

* `apps/web/src/modules/identity/screens/LoginScreen.tsx`
* `apps/web/src/shared/system-states/SystemStateLayout.tsx`
* `apps/web/src/shared/system-states/OfflineIndicator.tsx` (solo si su variante `fullScreen` impone alto o tarjeta propia; se revisa al implementar)
* `apps/web/src/app/(system)/{400,401,403,429,502,504}/page.tsx`, `error/500/page.tsx`, `mantenimiento/page.tsx`, `offline/page.tsx`, `estados-sistema/page.tsx` (quitar el `<main>` propio)
* `apps/web/src/app/not-found.tsx`, `apps/web/src/app/error.tsx`, `apps/web/src/app/global-error.tsx`
* `apps/web/src/app/globals.css` (selector de foco, `.state-icon-halo`)
* `docs/design/IDENTIDAD_VISUAL.md` (§16: shell público y pie) y `docs/CHANGELOG_INTERNO.md`

### Protegidos (no se tocan)

`middleware.ts`, `modules/identity/adapters/**`, `shared/system-states/ErrorScreen.tsx` (lógica y textos), `app/(dashboard)/**`, `shared/components/sidebar/**`, `modules/landing/**`, `modules/assets/screens/qr-public/**` (salvo D-2), `tailwind.config.ts`, `packages/contracts/**`, `apps/api/**`.

---

## 5. Rollback

El árbol de trabajo tiene cambios previos sin commit en casi todos estos archivos, así que **`git checkout`/`git restore` destruiría trabajo ajeno a este cambio**. Antes de editar:

1. Copiar los 19 archivos a modificar a `%TEMP%\…\scratchpad\rollback-public-shell\` con su ruta relativa.
2. Rollback = borrar los 7 archivos de código nuevos (sin historial) y volver a copiar los 19 respaldos.
3. Sin commits ni push (`COMMIT_POLICY = MANUAL`).

## 6. Verificación (P06)

* `pnpm typecheck`, `pnpm lint`, `pnpm test` (Vitest web + Jest api) y `pnpm build`; auditor `py -I .agents/skills/primereact-guardian/scripts/audit_primereact.py apps/web`.
* Antes de tocar nada se toma una línea base de esos comandos para separar errores previos de regresiones.
* **Aviso:** hay un `next dev` de otra sesión en el puerto 3000. Un `next dev` concurrente rompe `pnpm build` en la misma carpeta (`.next`); el build se hará sobre una copia aislada de `apps/web`, o se pedirá detener ese servidor.
* Navegador (`localhost:3000`) a 1366 × 768, 1440 × 900, 768 × 1024 y 375 × 812, en claro y oscuro: `/login`, `/404`, `/403`, `/429`, `/error/500`, `/mantenimiento`, `/offline`, `/estados-sistema`. Comprobar: sin scroll vertical en escritorio, sin marco dorado tras navegar con Tab, alturas 44/44/44 en el login, contraste AA del pie en ambos temas.

## 7. Decisiones que pide este RFC

| ID | Pregunta | Recomendación |
| :--- | :--- | :--- |
| D-1 | ¿Ocultar el simulador en producción (activable con `NEXT_PUBLIC_AUTH_SIMULATION=true`)? | Sí |
| D-2 | ¿Migrar también `/qr/[codigo]` al nuevo cabezal y pie? Hoy tiene un shell borgoña propio, móvil primero (RF-047) | No en este cambio: solo reutilizar `PublicFooter` si se aprueba más adelante |
| D-3 | ¿Eliminar la línea «Acceso exclusivo para operadores autorizados» o moverla bajo el botón? | Eliminarla |
