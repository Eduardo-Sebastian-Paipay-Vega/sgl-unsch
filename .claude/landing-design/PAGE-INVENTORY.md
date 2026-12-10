# PAGE-INVENTORY — landing público UNSCH Labs

> Generado por `/landing-recopilar` el 2026-11-17 · rama `feat/landing-unsch-labs` (con cambios sin commitear del usuario: `Pricing.tsx` borrado → `Impact.tsx` nuevo, más ediciones en `LandingPage.tsx`, `Footer.tsx`, `primitives.tsx`, `content.ts` y `landing.module.css`).
> Este inventario describe **el árbol de trabajo actual**, no el último commit.

## 1. Stack detectado (evidencia)

| Aspecto | Valor | Evidencia |
|---|---|---|
| Monorepo | pnpm workspaces (`apps/*`, `packages/*`) | `pnpm-workspace.yaml`, `pnpm-lock.yaml` |
| Frontend real | `apps/web` (Next.js 15.5.28, App Router, React 19) | `apps/web/package.json`; ruta pnpm `next@15.5.28` en el log del servidor |
| ⚠ Discrepancia | `AGENTS.md` habla de `frontend/app/` y `frontend/modules/squads/…`; **esas carpetas no existen**. Lo real es `apps/web/src/…` | `ls` de la raíz |
| Estilos del landing | **CSS Modules** (`landing.module.css`, 2.737 líneas) con custom properties en `.root` | `apps/web/src/modules/landing/landing.module.css:14-61` |
| Estilos globales (compartidos) | Tailwind 3.4 + tema PrimeReact `lara-light-blue` + `globals.css` | `apps/web/src/app/globals.css:1-10`, `apps/web/tailwind.config.ts` |
| Fuentes del landing | `next/font/google`: Inter → `--font-landing-sans`, Geist Mono → `--font-landing-mono` | `apps/web/src/modules/landing/fonts.ts` |
| Iconos | `lucide-react` 0.474 | imports en `components/*.tsx` |
| Script dev | `next dev --port 3000` (el `baseUrl` pedido es **:3100**) | `apps/web/package.json` |

## 2. Rutas

| Ruta | Tipo | Archivo de entrada | Layout | Clasificación |
|---|---|---|---|---|
| `/` | **Marketing público (referencia)** | `apps/web/src/app/page.tsx` → `@/modules/landing` → `LandingPage.tsx` | `app/layout.tsx` (raíz) | **Pública — dentro del alcance** |
| `/login` | Flujo de autenticación | `apps/web/src/app/(auth)/login/page.tsx` | raíz | **Excluida** (sistema autenticado; regla 4 de la guardian). Usa Tailwind y `bg-brand-primary`, no el sistema del landing |
| `/laboratorios`, `/activos`, `/incidencias`, `/analitica` | Dashboard interno | `apps/web/src/app/(dashboard)/*/page.tsx` | `(dashboard)/layout.tsx` (header `bg-brand-header`, verde/azul) | **Excluidas / protegidas** |
| `/api/health` | Endpoint | `apps/web/src/app/api/health/route.ts` | — | **Excluida** |

Páginas públicas de marketing detectadas: **solo `/`**. No hay otras rutas públicas (no hay `/precios`, `/blog`, etc.).

### Anclas internas de `/` (no son rutas)

`#contenido` (main) · `#modulos` (Features) · `#impacto` (Impact) · `#testimonios` (Feedback) · `#faq` (Faq) · `#contacto` (bloque del convenio dentro de Impact). Origen: `content.ts:NAV_LINKS` y `Footer.tsx:COLS`.

### Enlaces que salen del landing hacia el sistema

Solo navegan, no comparten código: `/login` (Menubar, Hero, MCC, Footer), `/laboratorios` (NAV, Hero, banner Feedback, Footer), `/activos`, `/incidencias`, `/analitica` (CTAs de Impact y Footer). Externo: `https://www.unsch.edu.pe`, `mailto:` con `config.contactEmail`.

## 3. Archivos del landing (fuente exacta)

```
apps/web/src/app/page.tsx                         ← entrada de "/" (metadata + <LandingPage/>)
apps/web/src/modules/landing/
├─ index.ts                ← barrel (LandingPage, LANDING_BRAND)
├─ LandingPage.tsx         ← composición y orden de secciones
├─ content.ts              ← todo el copy, coordenadas del hero, datos de tarjetas
├─ fonts.ts                ← Inter + Geist Mono (next/font)
├─ landing.module.css      ← TODO el estilo del landing (tokens en .root)
└─ components/
   ├─ Menubar.tsx  (client)   ├─ Hero.tsx         ├─ HeroVideo.tsx (client, portal)
   ├─ Features.tsx            ├─ Manifesto.tsx    ├─ Feedback.tsx
   ├─ Impact.tsx   (client)   ├─ Faq.tsx (client) ├─ Footer.tsx
   ├─ FooterReveal.tsx (client)                   └─ primitives.tsx
apps/web/public/brand/unsch-labs.png              ← logo PNG 664×217 RGBA
```

## 4. Acoplamientos y riesgos

| # | Acoplamiento | Dirección | Riesgo | Nota |
|---|---|---|---|---|
| C1 | `app/layout.tsx` envuelve `/` con `PrimeProvider` + `InstitutionProvider` y `<body class="min-h-screen antialiased bg-slate-50 text-slate-900">` | global → landing | Medio | El landing tapa el fondo con `.root{background:var(--bg)}`; el `body` sigue siendo `#f8fafc` (visible solo en overscroll). **No tocar**: afecta al dashboard |
| C2 | `globals.css` importa el tema PrimeReact `lara-light-blue` y Tailwind (`preflight`) | global → landing | Medio | El preflight resetea márgenes/bordes; el landing pone `margin:0` explícito. Cualquier cambio en `globals.css` filtra al landing y al sistema |
| C3 | `globals.css` define `--font-inter`, `--brand-primary` (verde #00482B), `--brand-secondary` (azul #002855), `--brand-accent` (#D4AF37) | global | Bajo | El landing **no usa** estas variables: su marca es granate (`--brand:#5e0000`). Son dos identidades distintas a propósito |
| C4 | `LandingPage.tsx` llama `getInstitutionConfig()` de `@/shared/config/institution` (para `contactEmail` y `name`) | shared → landing | Bajo | Solo lectura; `shared/` es protegido |
| C5 | `HeroVideo.tsx` monta el modal por portal en `document.body`, fuera de `.root` | landing → body | Bajo | Por eso vuelve a aplicar `s.root` + variables de fuente en el backdrop (`HeroVideo.tsx:601`) |
| C6 | `tailwind.config.ts` escanea `./src/modules/**` | build | Bajo | El landing no usa clases Tailwind (cero `className` utilitarios), pero entra en el escaneo |
| C7 | `metadata` de `/` en `app/page.tsx` pisa el `title` del layout raíz | landing | — | Parte del landing |

## 5. Propuesta de allowlist (NO aplicada; `scope.json` sigue con `allowedSourcePaths: []`)

```json
"allowedSourcePaths": [
  "apps/web/src/app/page.tsx",
  "apps/web/src/modules/landing/",
  "apps/web/public/brand/"
]
```

- No incluye `app/layout.tsx`, `app/globals.css`, `tailwind.config.ts` ni `shared/`: los comparte el dashboard (están en `protectedSourcePaths`).
- `public/brand/` se propone porque solo el landing lo referencia hoy (`Menubar.tsx:935`, `Manifesto.tsx:854`, `page.tsx` OG). Si el dashboard empieza a usar ese logo, hay que quitarlo de la lista.
- Confirmarlo antes de `/landing-aplicar`.

## 6. Documentación previa en el repo (contexto, no fuente de verdad)

`docs/reference-audit.md`, `docs/design-tokens.json`, `docs/visual-comparison.md`, `docs/assets-manifest.md` y `docs/visual/*` describen cómo se armó este landing **a partir de un sitio de terceros** (marcas [O]/[I]/[A]). Para esta suite, la fuente de verdad es la implementación actual. **Esos docs están desactualizados**: siguen citando `Pricing.tsx` y la sección "Precios", que en el árbol de trabajo se reemplazó por `Impact.tsx` ("antes y después"; mismas clases `.pr*`).
