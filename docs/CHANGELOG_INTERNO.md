# Registro Interno de Cambios (CHANGELOG INTERNO)

Memoria técnica, funcional y de diseño del proyecto. Todo cambio `C2–C4` debe vincularse a su ficha `CHG-XXXX` en `.change-management/changes/`.

---

## [Unreleased]

### Added
- **`CHG-0001` (`UI/UX` · `C3`):** Generación y cableado integral de las **15 pantallas reactivas de estado, transición, error, excepción y bloqueo del sistema** (`system-state-screens`) en `apps/web` (Next.js 15 App Router + PrimeReact 10.9.9 styled):
  - **Componentes base (`apps/web/src/shared/system-states/`):** `SystemStateLayout`, `FullPageLoader` (+ `GlobalBlockingLoaderHost`), `SkeletonScreen` (`table`, `cards`, `detail`, `form`), `EmptyState` (`first-use`, `no-results`, `zero-inbox`), `SuccessState`, `BackgroundProcessingState`, `ErrorScreen` (`400`, `401`, `403`, `404`, `429`, `500`, `502`, `503`, `504`), `OfflineIndicator` y `ForceUpdateGate`.
  - **Animaciones originales MDES (`apps/web/src/shared/system-states/motion/`):** Ilustraciones SVG + CSS (`M1` y `M2`) mapeadas a los tokens institucionales UNSCH (`--brand-primary`, `--brand-secondary`, `--brand-accent`, `--brand-status-danger`, `--background` → `--motion-*`) sin colores hex hardcodeados, con `@media (prefers-reduced-motion: reduce)` y controlador `MotionController` con limpieza `ctrl.destroy()`.
  - **Rutas, Error Boundaries e Interceptor HTTP:** Rutas físicas `/400`, `/401`, `/403`, `/429`, `/500` (rewrite a `/error/500`), `/502`, `/504`, `/mantenimiento`, `/offline`, catálogo interactivo `/estados-sistema`, boundaries `loading.tsx`, `not-found.tsx`, `error.tsx`, `global-error.tsx`, y mapeo centralizado en `apps/web/src/shared/api/client.ts` (`apiFetch`).
