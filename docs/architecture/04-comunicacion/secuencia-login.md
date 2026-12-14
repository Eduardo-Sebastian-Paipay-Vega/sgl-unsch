# Diagrama de Secuencia — Login, Sesión en SessionDO y Recuperación de Contraseña

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 / Comunicación y Seguridad  
**Audiencia:** Desarrolladores Backend/Frontend, AppSec, QA  
**Artefactos:** [`secuencia-login.drawio`](secuencia-login.drawio) · [`secuencia-login.svg`](secuencia-login.svg) · [`secuencia-login.png`](../07-exportaciones/secuencia-login.png)

## 1. Puntos Críticos de Seguridad

* **Defensa anti-bot:** Turnstile (`siteverify`) valida el desafío antes de consultar credenciales, registrar usuarios JIT (`@unsch.edu.pe`) o emitir enlaces de recuperación.
* **Estado de sesión en el borde (`SessionDO`):** la API comunica con `SessionDO` por el Service Binding `EDGE_GATEWAY` sin exponer tokens en el cliente; el navegador solo conserva una cookie `sgl_session` (`HttpOnly; Secure; SameSite=Lax`) y token CSRF.
* **Recuperación de contraseña (`CHG-0008`, `009_recuperacion_contrasena.sql`):** almacena únicamente `token_hash` con expiración de 30 minutos (`usado_en` de un solo uso, sin exposición de secretos en logs) y delega el envío a `notifications-worker` mediante `NOTIFICATIONS_QUEUE` y **Cloudflare Email Service**.
