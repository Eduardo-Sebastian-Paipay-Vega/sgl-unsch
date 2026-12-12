# Plan de implementación — Carruseles en «Imágenes del portal»

**Módulo:** M4 Analítica, Reportes y Calidad (`apps/api/src/modules/analytics/landing-media`, `apps/web/src/modules/analytics/landing-media`) y portal público (`apps/web/src/modules/landing`, SCR-001)
**Estado:** F1 y F2 implementadas · 11-dic-2026
**Parte de:** commit 103f80b («módulo ADMIN para gestionar las imágenes del portal público»)

---

## 1. Objetivo

Hoy cada imagen del portal es un **slot fijo** que admite una sola imagen. El objetivo es convertir tres zonas en **colecciones** de varias imágenes, mostradas como **carrusel**:

| # | Zona | Hoy | Después |
|---|------|-----|---------|
| C1 | **Portada (hero)** | 1 imagen de fondo | Carrusel de fondo (fundido), de 1 a 6 imágenes |
| C2 | **Capturas de escritorio** | 4 slots fijos (`captura-inventario`, `-soporte`, `-laboratorios`, `-analitica`), compartidos por la laptop y la galería de áreas | Colección propia de 1 a 16 capturas, cada una con área y pie de imagen. La laptop recorre todas las capturas y la galería muestra un carrusel por área |
| C3 | **Capturas móvil** | 1 slot (`captura-movil-incidencias`) | Carrusel dentro del teléfono de la sección «Gestión», de 1 a 8 imágenes, cada una con área y pie |

**Fuera de alcance (por decisión del usuario):** `patron-andino` y `logo` se quedan como slots únicos y no cambian hasta definir su funcionalidad.

### 1.1 Pie de imagen alineado a las áreas

Cada captura (de escritorio o móvil) lleva:

- **Área:** `inventario` · `soporte` · `laboratorios` · `analitica` · `general`. Decide en qué pestaña de la laptop y en qué tarjeta de la galería aparece la captura.
- **Pie de imagen:** texto corto visible bajo la imagen, ≤ 90 caracteres (p. ej. «Inventario general con filtros por laboratorio»).
- **Texto alternativo:** obligatorio, ≤ 160 caracteres, para accesibilidad (WCAG 2.2 AA).
- **Ruta simulada:** solo escritorio, opcional, ≤ 80 caracteres. Es la barra de dirección de la laptop (p. ej. `sgl.unsch.edu.pe/activos`). Si se omite, se toma la ruta por defecto del área.

> **Decisión (11-dic-2026):** el «pie de página con inventarios, soporte, laboratorios» es el **pie de imagen por captura**, ligado a su área. El footer del landing no cambia.

---

## 2. Decisiones de diseño

1. **Colecciones en lugar de slots nuevos.** Una colección guarda una lista ordenada de *items*. Los slots fijos (`patron-andino`, `logo`) siguen en `manifest.slots`, sin cambios.
2. **Manifiesto v2 retrocompatible.** `manifest.json` pasa a `version: 2` con `slots` y `collections`. El lector acepta también v1 y lo **migra al leer**: el slot `hero` reemplazado se convierte en el item 1 de C1, los `captura-*` en items de C2 con su área, y `captura-movil-incidencias` en el item 1 de C3. La primera escritura persiste el v2. Ninguna imagen ya subida se pierde.
3. **Respaldo empaquetado.** Si una colección está vacía (o no hay manifiesto), el landing usa las imágenes actuales de `apps/web/public/brand/` como items por defecto. El portal nunca queda sin imagen.
4. **Concurrencia.** El manifiesto se escribe con el ciclo leer → modificar → escribir. Con varias operaciones seguidas (subir, reordenar), dos ADMIN podrían pisarse. Se añade `revision` (entero) al manifiesto y las escrituras exigen `If-Match: <revision>`. Si no coincide, la respuesta es `412 LANDING_MEDIA_CONFLICT` (misma convención que el resto de la API: `PreconditionFailedException`) con la `revision` vigente, y la pantalla recarga. `If-Match` es obligatorio (400 si falta; 412 si no es un entero ≥ 0; a diferencia de `parseIfMatchVersion`, admite el 0 porque el manifiesto vacío tiene `revision: 0`).
5. **Mismo pipeline de imagen.** WebP por contenido (`<coleccion>/<hash>.webp`), límites por colección (cajas de `maxWidth`/`maxHeight` iguales a las de los slots actuales) y auditoría en cada operación.
6. **Rendimiento del hero.** Solo la imagen 1 lleva `priority` (LCP). El resto se carga en diferido cuando el carrusel va a mostrarla. Con `prefers-reduced-motion` no hay rotación automática.

---

## 3. Contratos (`packages/contracts/src/analytics/landing-media-collections.ts`)

- `LANDING_MEDIA_COLLECTION_IDS = ['hero', 'capturas-escritorio', 'capturas-movil'] as const`
- `LANDING_MEDIA_FIXED_SLOT_IDS = ['patron-andino', 'logo'] as const`
- `LandingMediaArea = 'inventario' | 'soporte' | 'laboratorios' | 'analitica' | 'general'`, con etiquetas y rutas por defecto
- `LandingMediaCollectionDefinition`: `id`, `label`, `ubicacion`, `maxItems`, `maxWidth`, `maxHeight`, `quality`, `aspectRatio`, `requiresArea`, `requiresCaption`, `allowsPath`, `defaults: LandingMediaItemDefault[]`
- `LandingMediaItem`: `id`, `src`, `width`, `height`, `bytes`, `originalBytes`, `originalMime`, `alt`, `pie?`, `area?`, `ruta?`, `updatedAt`, `updatedBy?`
- `LandingMediaManifestV2`: `{ version: 2, revision, updatedAt, slots: Partial<Record<LandingMediaFixedSlotId, LandingMediaEntry>>, collections: Partial<Record<LandingMediaCollectionId, LandingMediaItem[]>> }`
- DTOs: `LandingMediaCollectionStatusDto` (definición + items vigentes + `revision`), `CreateLandingMediaItemDto` (campos de texto del multipart), `UpdateLandingMediaItemDto`, `ReorderLandingMediaItemsDto` (`ids: string[]`)
- `parseLandingMediaManifest(raw)` → v2 saneado (acepta v1 y lo migra)

**Implementado en F2 (11-dic-2026):** los endpoints por slot (`/landing/imagenes/{slot}`) **siguen activos** para que la pantalla actual funcione hasta F4. Para `hero` y `captura-*` operan sobre el item `legacy-<slot>` de su colección (reemplazar lo crea o sustituye; restaurar lo quita) y para `patron-andino` y `logo` sobre el slot fijo. En F4, al llegar la pantalla por colecciones, se retiran los endpoints por slot de portada y capturas, `LANDING_MEDIA_SLOT_IDS` y `LandingMediaManifest` (v1).

**Implementado en F1 (11-dic-2026):**

- El migrador vive en los contratos (`parseLandingMediaManifest`), no en la API, para que API y portal saneen igual. Nunca lanza: valida rutas, alt, área exigida, ids, duplicados y `maxItems`. Los items migrados del v1 reciben el id `legacy-<slot>` y el alt, pie y área de la imagen que sustituían.
- Se descarta `minItems`: todas las colecciones tienen respaldo empaquetado, así que una colección vacía es válida.
- `LANDING_MEDIA_SLOT_IDS` y `LandingMediaManifest` (v1) **siguen vigentes** mientras la API escriba v1. Se retiran en F2/F3, cuando el servicio escriba v2 y el portal use los carruseles.
- Portal: `resolveLandingMedia` devuelve slots fijos y colecciones con respaldo. `resolveLandingImages` queda como vista por slots encima de ella, para que el landing actual funcione igual con un manifiesto v1 o v2 hasta F3. `fetchLandingMediaManifest` acepta v1 y v2.
- Pruebas: `apps/api/test/unit/landing-media-manifest.spec.ts` (14) y `apps/web/src/modules/landing/media.test.ts` (8).

---

## 4. Backend (`apps/api`)

| Tarea | Detalle |
|---|---|
| **A1** Migrador de manifiesto | ✅ F1: `parseLandingMediaManifest` en contratos. ✅ F2: `LandingMediaService.readManifest` lo usa y devuelve siempre v2 |
| **A2** Servicio de colecciones | ✅ F2: `listCollections`, `addItem`, `replaceItemFile`, `updateItem`, `reorder`, `removeItem`. Valida `maxItems` (409 `LANDING_MEDIA_COLLECTION_FULL`), alt/pie/área/ruta según la colección (400 `LANDING_MEDIA_INVALID_FIELDS`) y que el orden sea una permutación exacta (400 `LANDING_MEDIA_INVALID_ORDER`). Las escrituras del manifiesto se serializan dentro del proceso y comprueban `If-Match` bajo ese candado |
| **A3** Endpoints ADMIN (`@Roles(UserRole.ADMIN)`) | ✅ F2: `GET /landing/colecciones` · `POST /landing/colecciones/{col}/items` (multipart: `archivo` + `alt`, `pie`, `area`, `ruta`; `fields: 4`) · `POST /landing/colecciones/{col}/items/{id}/archivo` (cambia el archivo conservando posición y textos; añadido respecto al plan inicial, lo necesita «Reemplazar archivo» de W8) · `PATCH …/items/{id}` · `PUT …/{col}/orden` · `DELETE …/items/{id}`. Todos exigen `If-Match` y devuelven la colección ya actualizada con su nueva `revision` |
| **A4** Ruta pública | ✅ F2: `GET /public/landing-media/:prefijo/:file` acepta los prefijos de colección y los de los slots v1 (los items migrados conservan su `src` original). El edge-gateway ya admite cualquier prefijo `[a-z0-9-]{1,40}`: no requirió cambios. El manifiesto público sigue en la misma URL |
| **A5** Auditoría | ✅ F2: `LANDING_ITEM_CREADO`, `_ARCHIVO_REEMPLAZADO`, `_ACTUALIZADO`, `LANDING_ITEMS_REORDENADOS` y `LANDING_ITEM_ELIMINADO`, con `coleccion`, `itemId` y bytes. Una operación rechazada no deja rastro |
| **A6** Limpieza | Al eliminar o reemplazar un item no se borra el objeto de R2 de inmediato, porque cachés y páginas abiertas lo siguen pidiendo. [PENDIENTE: definir si se añade una purga diferida de objetos huérfanos (Cron del Worker) — líder de proyecto] |
| **A7** Rutas | ✅ F2: `routes-map.json` con las seis operaciones nuevas (solo ADMIN) y las cinco rutas de imágenes del portal que faltaban del commit 103f80b; `matriz-rol-operacion.md` regenerada y `check-matriz.mjs` en verde |

---

## 5. Frontend

### 5.1 Portal público (`apps/web/src/modules/landing`)

| Tarea | Detalle |
|---|---|
| **W1** `media.ts` | ✅ F1: `resolveLandingMedia(manifest)` devuelve `{ slots, collections }` con respaldo; descarta items fuera del prefijo público |
| **W2** Carrusel base | ✅ F3: `useCarousel` + `LandingCarousel` + `CarouselDots` (`modules/landing/components`), pausa también con el botón Pausar y fuera de pantalla. Un componente `LandingCarousel` propio y ligero (fundido CSS, temporizador, pausa con hover/foco y en pestaña oculta, puntos indicadores con `aria-label`, flechas de teclado, sin rotación con `prefers-reduced-motion`). No se usa el `Carousel` de PrimeReact en el portal público porque arrastra su CSS y su tema; el portal no carga PrimeReact |
| **W3** Hero | ✅ F3: `HeroBackdrop` (decorativo, 7 s). `Hero`/`HeroStory` recibe la colección C1. La imagen 1 lleva `priority` y el resto se carga en diferido. Se mantienen la sombra y el tinte del *story* |
| **W4** Laptop y galería | ✅ F3: la laptop recorre todas las capturas ordenadas por área y la pestaña activa sigue a la captura. `LaptopShowcase`: pestañas = áreas presentes en C2 (en orden fijo inventario → soporte → laboratorios → analítica → general). Dentro de cada pestaña rota entre sus capturas y muestra la barra de dirección con `ruta`. El pie de imagen va bajo la laptop. `AreaGallery`: cada tarjeta muestra la primera captura de su área con un mini-carrusel y su pie |
| **W5** Teléfono | ✅ F3: `PhoneShowcase`. `phoneShot` pasa a carrusel de C3 con puntos indicadores bajo el teléfono y el pie de la captura activa |

### 5.2 Pantalla ADMIN «Imágenes del portal» (`apps/web/src/modules/analytics/landing-media`)

Bajo el protocolo **primereact-guardian (G0–G6)**, PrimeReact 10.9.9 en modo styled con el tema `unsch-lara.css`.

| Tarea | Detalle |
|---|---|
| **W7** Agrupación por secciones | ✅ F4: un `TabView` con cuatro pestañas: **Portada** · **Capturas de escritorio** · **Capturas móvil** · **Identidad** (patrón andino y logotipo, con las tarjetas actuales sin cambios) |
| **W8** Sección de colección | ✅ F4 (`LandingMediaCollectionSection`, `LandingMediaItemCard`): contador «n / máx», botón **Agregar imagen** (se desactiva al llegar al máximo) y una grilla de tarjetas con miniatura, área (`Tag`), pie, peso y fecha, más las acciones *Editar datos*, *Reemplazar archivo*, *Subir / Bajar* y *Eliminar* (`confirmDialog`). En escritorio, la grilla puede filtrarse por área |
| **W9** Diálogo de alta y edición | ✅ F4 (`LandingMediaItemDialog`, con modos agregar, editar y reemplazar archivo; `ReplaceImageDialog` queda para los slots de Identidad): amplía `ReplaceImageDialog`: archivo, alt (obligatorio), pie, área (`Dropdown` con lista cerrada) y ruta (solo escritorio). Valida `onBlur`, muestra una vista previa con la proporción recomendada y el ahorro de peso tras la conversión |
| **W10** Conflictos | ✅ F4: el adaptador envía `If-Match`. Ante un 412 aparece un `Toast` («Otro administrador cambió esta sección») y la colección se recarga |
| **W11** Estados de UI | ✅ F4: carga (skeleton por tarjeta), vacío («Usando imágenes por defecto»), error con *Reintentar* (como hoy) y desbordamiento (máximo alcanzado) |

### 5.3 Vista previa

Cada sección muestra un enlace «Ver en el portal» a `/#modulos` o `/` en una pestaña nueva. El manifiesto tiene una caché de 30 s; esto se indica en la pantalla.

---

## 6. Pruebas y verificación

- **API (Jest):** migrador v1 → v2 (✅ F1), colecciones, límites, orden, `If-Match`, compatibilidad v1 y RBAC (✅ F2: 30 pruebas en `landing-media-collections.spec.ts`). Cobertura ≥ 70 %.
- **Web (Vitest):** `resolveLandingMedia` con v1, v2, null e items manipulados (✅ F1); `LandingCarousel` (avance, pausa, movimiento reducido, teclado); pantalla ADMIN (agregar, reordenar, eliminar, 412).
- **Calidad:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, y el auditor `py -I .agents/skills/primereact-guardian/scripts/audit_primereact.py apps/web`.
- **Rendimiento:** Lighthouse del portal antes y después. El LCP del hero no debe empeorar más de 100 ms y las imágenes 2..n del hero no se descargan antes de su turno.
- **Navegador:** subir 3 imágenes al hero, 6 capturas de escritorio en dos áreas y 3 móviles; comprobar la rotación, las pestañas por área, los pies, el reordenamiento y el respaldo al vaciar una colección.
- **Producción:** tras desplegar, comprobar que el manifiesto v1 actual de `paipay.org` se lee bien (hoy tiene `slots: {}`) y que la primera escritura lo deja en v2.

---

## 7. Orden de entrega

| Fase | Contenido | Depende de |
|---|---|---|
| **F1** ✅ | Contratos (§3) + migrador A1 + `resolveLandingMedia` W1, con pruebas | — |
| **F2** ✅ | Servicio y endpoints A2–A5, A7 | F1 |
| **F3** ✅ | Portal público: carrusel W2 + hero W3 + laptop/galería W4 + teléfono W5 | F1 (se puede hacer en paralelo con F2 usando los respaldos) |
| **F4** ✅ | Pantalla ADMIN W7–W11 | F2 |
| **F5** 🟡 | Verificación §6 (hecha en local, ver §9) y despliegue a `dev` → `main` | F3, F4 |

Cada fase se integra en `dev` con `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm build` en verde (AGENTS.md §4).

---

## 8. Riesgos

| Riesgo | Mitigación |
|---|---|
| Hero con varias imágenes empeora el LCP | Solo la 1.ª lleva `priority`; las demás se cargan diferidas y en WebP con caja 1920 × 1280 |
| Escrituras concurrentes del manifiesto | `revision` + `If-Match` → 412 |
| Objetos huérfanos en R2 | Se conservan y se purgan después (A6, pendiente) |
| Capturas sin área rompen las pestañas | Área obligatoria en C2 y C3; `general` como comodín |
| El container de la API sigue sirviendo la imagen anterior tras desplegar | Ya resuelto en 84559f6 (reinicio por cambio de imagen); verificar con un `GET` anónimo a la ruta nueva → 401, no 404 |

---

## 9. F5: verificación local y limpieza (11-dic-2026)

### 9.1 Verificado (API y web locales, disco local como almacén, ADMIN de la semilla)

- **API:** subir 3 imágenes al hero, 3 capturas de escritorio (3 áreas) y 2 móviles; reordenar, reemplazar archivo y eliminar; `If-Match` obsoleto → 412 `LANDING_MEDIA_CONFLICT`, sin cabecera → 400 `MISSING_IF_MATCH`, valor no entero → 412, archivo de texto → 415, anónimo → 401, sin `X-CSRF-Token` → 403.
- **Pantalla ADMIN:** subida real desde el diálogo (45,3 KB → 8,1 KB), contador, tarjetas, y 412 con «otro administrador» simulado por API (aparece el aviso y se recarga la colección). Sin desbordamiento horizontal a 360 px.
- **Portal:** carruseles activos; en el hero solo la imagen 1 es `eager` y las demás `lazy`; laptop con pestañas por área y barra de dirección.
- **Defectos corregidos:** botones Subir/Bajar de la tarjeta parecían deshabilitados (texto tenue) → ahora con borde y objetivo mínimo de 44 px; contraste de textos secundarios del portal (`#777`/`#858585` → `#5f5d5b`/`#6d6b69`, Lighthouse `color-contrast`).
- **WCAG 2.2.2 (decisión):** el fondo del hero cambia solo cada 7 s junto a texto, así que **sí lleva botón Pausar/Reanudar** (`HeroBackdrop`, 44 px, abajo a la derecha). No aparece con una sola imagen ni con movimiento reducido (allí no hay rotación). Prueba: `HeroBackdrop.test.tsx`.

### 9.2 A6 (purga de objetos huérfanos de R2): implementada en `dry-run` (12-dic-2026)

> **Estado:** el líder pidió implementarla. `infra/cloudflare/edge-gateway/src/landing-media-purge.ts` corre en el cron diario `30 7 * * *` del Gateway con N = 30 días y tope de 200 borrados por barrido. Se despliega en modo `LANDING_PURGE_MODE=dry-run` (solo registra en los logs del Worker `sgl-unsch-edge-gateway-*`); para borrar de verdad, cambiar la variable a `apply` tras revisar un par de barridos. Aborta sin borrar si el manifiesto no se lee, no es v1/v2 o no referencia ninguna imagen. Pruebas: `scripts/test-landing-purge.mjs`.

Propuesta original:

Al eliminar o reemplazar un item, el objeto WebP queda en R2 (cachés y páginas abiertas aún lo piden). Propuesta para decisión del líder:

1. Cron del Worker (diario) que lista `public/landing/**`, lee `manifest.json` y borra los objetos **que no aparecen en el manifiesto** y tienen más de **N = 30 días** (`LastModified`).
2. Nunca borra `manifest.json` ni objetos del manifiesto vigente; modo `dry-run` primero (solo registra).
3. Riesgo: un manifiesto ilegible/vacío por error de lectura no debe disparar la purga (abortar si la lectura falla o devuelve v2 sin ninguna imagen cuando hay > 0 objetos recientes).
4. Coste hoy: despreciable (≈ 9 KB por imagen WebP). Recomendación: **no purgar aún**; revisar cuando el bucket supere ~100 MB.

### 9.3 Retiro de v1 (hecho el 12-dic-2026)

> **Estado:** producción ya es `version: 2` (revisión 4, solo colección `hero`, sin prefijos de slot v1). Se retiraron `migrateV1`, `LANDING_MEDIA_LEGACY_SLOT_TARGETS`, la interfaz `LandingMediaManifest` (v1), `resolveLandingImages`/`DEFAULT_LANDING_IMAGES` y la lectura pública por prefijo de slot no fijo. Un manifiesto v1 se lee ahora como vacío (el portal usa sus imágenes por defecto) y la primera escritura lo reemplaza por un v2. `LANDING_MEDIA_SLOT_IDS` se conserva solo como catálogo de slots con su imagen por defecto.

Análisis previo:

- La pantalla ADMIN solo usa `/landing/imagenes` y `/landing/imagenes/{slot}` para **patrón andino y logotipo** (Identidad); portada y capturas usan solo colecciones. Hecho: esos endpoints **solo aceptan los slots fijos** (portada/capturas → 404 `LANDING_MEDIA_SLOT_NOT_FOUND`) y `listSlots` devuelve solo los dos fijos; se eliminó el código de `legacy-<slot>` en el servicio.
- **Se conservan** `LANDING_MEDIA_SLOT_IDS`, `LandingMediaManifest` (v1) y `LANDING_MEDIA_LEGACY_SLOT_TARGETS`: el migrador `parseLandingMediaManifest` los necesita para leer el manifiesto v1 que sigue en producción hasta la primera escritura, y `readPublicObject` sirve los prefijos antiguos de items migrados (`hero/…`, `captura-*/…`). Retirarlos es posible **después** de comprobar que `manifest.json` de producción ya es v2 y que no quedan `src` con prefijo de slot v1.

### 9.4 P3: decisión sobre patrón andino y logotipo (11-dic-2026)

- **Se dejan como slots fijos** (opción «slots fijos» de P3): son una sola imagen por diseño y meterlos en la API de colecciones (lista ordenada, `maxItems`, área, pie) añadiría campos sin sentido y cambiaría el manifiesto sin beneficio. Sus rutas siguen siendo `GET /landing/imagenes`, `POST|DELETE /landing/imagenes/{slot}` (solo ADMIN); no cambia ninguna ruta, así que `routes-map.json` y `matriz-rol-operacion.md` no requieren cambios.
- **Contratos más estrictos:** `LandingMediaSlotStatusDto.id` pasa a `LandingMediaFixedSlotId` y el adaptador de la pantalla ADMIN (`reemplazar`/`restaurar`) solo acepta slots fijos; el compilador impide ya pedir `hero` o `captura-*` por slot.
- **`LANDING_MEDIA_SLOT_IDS` y `LandingMediaManifest` (v1) no se retiran:** quedan marcados `@deprecated` como lectura de compatibilidad. Motivos: `parseLandingMediaManifest` los necesita para migrar el `manifest.json` v1 vigente en producción hasta su primera escritura v2; `readPublicObject` sirve los prefijos de slot v1 de items migrados; y `resolveLandingImages` (vista por slots, con pruebas) los usa. Condición de retiro: comprobar en `paipay.org` que `manifest.json` es `version: 2` y que ningún `src` conserva prefijo de slot v1; entonces quitar el `else` de v1 del migrador, `LANDING_MEDIA_SLOT_IDS`, `LANDING_MEDIA_LEGACY_SLOT_TARGETS`, `LandingMediaManifest` y `resolveLandingImages`.
- **A6 (purga R2) sigue sin implementar:** depende de la decisión del líder (ver §9.2).

