# Plan de optimización de rendimiento — portal público y sistema (SGL-UNSCH)

**Fecha:** 10-dic-2026 · **Estado:** PROPUESTO (pendiente de aprobación del líder) · **Ámbito:** `apps/web` (landing `/` y sistema), Worker OpenNext, API en Cloudflare Containers.
**Objetivo:** que el portal se sienta fluido (60 fps al hacer scroll) y cargue rápido en móviles de gama media, sin cambiar la identidad visual (`docs/design/IDENTIDAD_VISUAL.md`).

## 1. Línea base medida (evidencia)

Medición local (dev server, laptop) del 10-dic-2026 sobre `/`:

| Indicador | Valor | Lectura |
|---|---|---|
| Coste por evento de scroll (3 handlers + layout) | p50 0,4 ms · **p95 7,3 ms** · máx 8,3 ms | En laptop. En un móvil medio (×4–6) supera los 16 ms del presupuesto de un fotograma → tirones en la secuencia del hero. |
| Altura de la página | 12,5 pantallas | Mucho recorrido con animaciones ligadas al scroll. |
| Nodos DOM | 576 | Correcto. |
| Imágenes del landing | 21–99 KB cada una (WebP vía `next/image`) | Correcto. |
| `public/emblema-unsch.png` | **3,2 MB** | Se usa como favicon/`apple-touch-icon` en `app/layout.tsx`: se descarga en todas las páginas. |
| CSS del landing | `landing.module.css` 64 KB (2 823 líneas) + 4 módulos más (~37 KB) | Parte es código de variantes anteriores no usado. |
| API (Container `basic`, 1/4 vCPU) | arranque en frío de varios segundos tras 2 min sin uso | Primer login lento; ver §3.4. |

Pendiente de medir en producción: Lighthouse móvil (LCP, INP, CLS, TBT) y tamaño del bundle OpenNext (`wrangler deploy --dry-run`).

## 2. Causas identificadas

1. **Animaciones de scroll sin `requestAnimationFrame`.** `HeroStory`, `CampusMap` y `LaptopShowcase` ejecutan su `update()` en cada evento `scroll`, cada uno con `getBoundingClientRect()` (lectura de layout) seguido de escrituras de estilo. Con varios eventos por fotograma se producen lecturas/escrituras intercaladas (*layout thrashing*).
2. **Propiedades caras de animar.** `HeroStory` anima `filter: blur()` y `box-shadow`, y cambia `background-color`/`border-color` con `color-mix()` en cada fotograma → repintados completos de capas grandes.
3. **Recursos pesados globales:** el emblema PNG de 3,2 MB como icono.
4. **CSS sobrante:** reglas de variantes de landing anteriores incluidas en el bundle.
5. **Arranque en frío de la API** en Containers y de Neon (escala a cero a los 5 min en el plan gratuito).

## 3. Plan por fases

### Fase 1 — Fluidez del scroll (impacto alto, riesgo bajo) · 1 día
- [x] **F1.1** Un solo *scheduler* `rAF` compartido para las animaciones del landing: los handlers de `scroll` solo marcan `pending = true` y un `requestAnimationFrame` ejecuta todas las actualizaciones una vez por fotograma (primero lecturas, luego escrituras).
- [x] **F1.2** Cachear medidas (`offsetTop`, alturas) en `resize`/`ResizeObserver` y calcular el progreso con `scrollY`, sin `getBoundingClientRect()` por fotograma.
- [ ] **F1.3** Activar animaciones solo cuando la sección está en pantalla (`IntersectionObserver`): `CampusMap` y `LaptopShowcase` no calculan nada fuera de su viewport.
- [x] **F1.4** Sustituir el `blur()` de los textos del hero por `opacity` + `transform`; la sombra del logo como pseudo-elemento cuya `opacity` se anima; el fondo de las píldoras con una capa superpuesta cuya `opacity` se anima (en vez de `color-mix()` por fotograma).
- [ ] **F1.5** `will-change: transform, opacity` solo mientras la secuencia está activa (añadir/quitar), y `contain: layout paint` en las secciones animadas.
- **Criterio de aceptación:** p95 del handler de scroll < 2 ms en laptop; traza de Performance en móvil emulado (CPU ×4) sin fotogramas > 16 ms durante la secuencia del hero.

### Fase 2 — Peso de carga (impacto alto, riesgo bajo) · 0,5 día
- [x] **F2.1** Reemplazar el icono de 3,2 MB por `favicon.ico` (32/48 px), `icon.png` 192 px y `apple-icon.png` 180 px (< 30 KB en total) usando las convenciones de archivos de `app/`.
- [x] **F2.2** Verificar que `next/image` optimiza en Cloudflare (binding `IMAGES` de OpenNext o `images.unoptimized` con WebP/AVIF pre-generados) y que el hero sea la única imagen `priority`.
- [x] **F2.3** Precargar solo las variantes de fuente usadas (`display: swap`, subconjunto latino) y revisar que no se carguen pesos sin uso.
- [x] **F2.4** Diferir los componentes bajo el pliegue que necesitan JS (`CampusMap`, `LaptopShowcase`, `AreaGallery`, `PublicLabDirectorySection`) con `next/dynamic` + carga al entrar en viewport.
- **Criterio:** LCP móvil < 2,5 s, peso total de la primera carga de `/` < 600 KB.

### Avance F1–F2 (11-dic-2026)

| Ítem | Estado | Detalle |
|---|---|---|
| F1.1–F1.2 | Hecho | `modules/landing/scroll-frame.ts`: un solo `requestAnimationFrame` para `HeroStory`, `CampusMap` y `LaptopShowcase`; medidas en caché (se recalculan con `resize`/`ResizeObserver`). |
| F1.3 | Hecho (variante) | Sin `IntersectionObserver`: fuera de su tramo el progreso queda fijo y no se escribe ningún estilo. |
| F1.4 | Hecho | Sin `filter: blur()` en el hero; sombra del logo en 10 pasos y fondo de las píldoras en pasos del 5 %. |
| F1.5 | Parcial | `will-change` solo durante la secuencia. `contain: layout paint` descartado: recortaría sombras y rocas que sobresalen. |
| F2.1 | Hecho | Iconos en `public/icons/` (favicon 32, 192 y apple 180 sobre borgoña; < 40 KB). `emblema-unsch.png` pasa de 3,2 MB a 125 KB (480 px de alto). |
| F2.2 | Hecho | En Cloudflare `/_next/image` no redimensiona (OpenNext sin binding `IMAGES`) y con escala 125 % el preload y la imagen pedían anchos distintos: descargas duplicadas. `images.unoptimized: true`. |
| F2.3 | Hecho | Geist Mono (solo el modal de `HeroVideo`) deja de precargarse. |
| F2.4 | Hecho (F3 + 11-dic) | `LandingPage` carga `CampusMap`, `LaptopShowcase`, `AreaGallery` y `PhoneShowcase` con `next/dynamic` **con SSR** (sin `ssr: false`: mantiene el HTML y la altura de las secuencias de scroll, sin salto de layout; solo separa su JS en chunks). El directorio público (única sección con PrimeReact) se carga diferido con `LazyLabDirectory` (marcador con el mismo `id`, carga a ~1,5 pantallas o con `#directorio-publico`). |

**Medición A/B (dev server, mismo guion de scroll de 4,5 pantallas):** p95 por fotograma 32,6 ms → **16,8 ms**; fotogramas > 17,5 ms: 13 → 1–3; *long animation frames*: 1 → 0.
**Peso de la primera carga en producción antes del cambio:** 829 KB (hero y logo descargados dos veces, emblema de 3,2 MB fuera del primer render).

### Avance F3 (11-dic-2026)

| Ítem | Estado | Detalle |
|---|---|---|
| F3.2 | Hecho | PrimeReact sale del layout raíz: `shared/prime/PrimeShell.tsx` (provider + `prime-styles.css` + pantallas de estado) se monta en `(auth)`, `(system)`, `(dashboard)`, `(terminal)` y `/qr/[codigo]`. `app/error.tsx` y `app/not-found.tsx` cargan `RootStateView` con `next/dynamic`; el `loading.tsx` raíz pasa a `(auth)` y `(system)`. `primereact.min.css` se importa en `layer(primereact)` para que el orden de carga no altere la cascada. |
| F3.1 | Sin efecto en `/` | `landing.module.css` (64 KB) solo lo usan componentes del landing anterior (`Hero`, `HeroVideo`, `Faq`…) que `/` ya no importa: no llega al navegador. Su borrado queda como limpieza de código. |
| F3.3 | Pendiente | Revisar el tamaño del Worker OpenNext en el log de despliegue. |

**Resultado (build de producción local):** First Load JS de `/` 202 KB → **127 KB**; CSS que bloquea el primer pintado ~495 KB → **107 KB** (sin comprimir). El tema de PrimeReact se pide como `preload` tras el render (prefetch de `/login`) y se aplica al llegar al directorio.

### Fase 3 — CSS y JavaScript (impacto medio) · 1 día
- [ ] **F3.1** Eliminar del `landing.module.css` las reglas que no referencia ningún componente (detectar con un script que cruce clases usadas vs. definidas).
- [ ] **F3.2** Analizar el bundle (`@next/bundle-analyzer`) y sacar del landing dependencias del sistema interno (PrimeReact no debe cargarse en `/`).
- [ ] **F3.3** Revisar el tamaño del Worker OpenNext (límite 10 MiB comprimido en Workers Paid) y del *middleware*.
- **Criterio:** CSS del landing < 40 KB; JS de `/` sin PrimeReact.

### Fase 4 — Borde y backend (impacto medio en la percepción del sistema) · 1 día
- [ ] **F4.1** Caché de borde para estáticos (`/_next/static/*` inmutables, imágenes con `Cache-Control` largo) y caché incremental de OpenNext (R2/KV) para las páginas públicas.
- [ ] **F4.2** API: imagen del Container más pequeña (`pnpm deploy --prod` sin dependencias de desarrollo) para acortar la descarga en frío; evaluar `setInactivityTimeout` mayor (p. ej. 10 min) frente al coste.
- [ ] **F4.3** Calentamiento: `/health/ready` desde un Cron Trigger cada 4 min en horario académico para evitar arranques en frío de la API y de Neon.
- [ ] **F4.4** Activar en la zona *Brotli*, *Early Hints* y HTTP/3 (gratuitos).
- **Criterio:** primer login de la mañana < 3 s; TTFB de `/` < 300 ms desde Perú.

### Fase 5 — Verificación continua · 0,5 día
- [ ] **F5.1** `lighthouserc.json` con presupuestos (LCP, INP, CLS, peso) en CI para `/` y `/login`.
- [ ] **F5.2** Mantener `prefers-reduced-motion`: sin animación de scroll y encabezado fijo (ya implementado).

## 4. Riesgos y reglas

- No cambiar tokens, tipografía ni la coreografía visible de la secuencia: solo cómo se calcula y qué propiedades se animan (comparar antes/después en vídeo).
- Cambios del landing limitados a `allowedSourcePaths` de `.claude/landing-design/scope.json`; F2.1 toca `app/layout.tsx` (ruta protegida) y requiere aprobación explícita.
- F4.3 genera uso de Containers y Neon: validar con la alerta de gasto de Cloudflare.

## 5. Orden recomendado

Fase 1 → Fase 2 → medir en producción → Fase 3 → Fase 4 → Fase 5. Las Fases 1 y 2 dan la mayor parte de la mejora percibida.
