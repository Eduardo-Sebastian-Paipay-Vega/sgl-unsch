# Seguridad en el borde de Cloudflare (S-04, S-05, S-06)

**Estado:** propuesta. Nada de esto está aplicado en `paipay.org`; lo aplica una persona con acceso al panel de la zona.
Las reglas WAF y de Rate Limiting están en [`infra/cloudflare/security/waf-rate-limiting.json`](../../infra/cloudflare/security/waf-rate-limiting.json).

> Antes de activar cada regla, créela en modo **Log** (WAF) o con la acción *Log* y revise *Security > Events* unas horas, para confirmar que no bloquea tráfico legítimo. Después cámbiela a *Block*.

## S-04 · WAF: bloquear escaneos contra `api.paipay.org`

Panel: *Dominio `paipay.org` > Security > Security rules > Create rule > Custom rules*.

1. **Regla 1 (`s04-bloquear-rutas-no-api`)**: expresión del JSON, acción *Block*. Deja pasar solo `/api/v1/*`, `/ws/v1/*`, `/health/*` e `/internal/*` en `api.paipay.org`.
   - Verifique antes que el frontend y el Cron del Container no usan otra ruta (p. ej. documentación Swagger está desactivada en producción).
2. **Regla 2 (`s04-bloquear-escaneos-conocidos`)**: acción *Block* para `/.ssh`, `/.git`, `/.env`, `/wp-admin`, `/wp-login`, `/phpmyadmin`, `/backup.sql`, `/id_rsa`.
3. Compruebe: `curl -i https://api.paipay.org/.ssh/id_rsa` debe dar 403 de Cloudflare sin que el Container despierte; `curl -i https://api.paipay.org/health/live` sigue en 200.

## S-05 · Rate Limiting de `/api/v1/auth/login`

Panel: *Security > Security rules > Create rule > Rate limiting rules*.

- Regla `s05-login-por-ip`: `POST /api/v1/auth/login` en `api.paipay.org`, 10 peticiones por 60 s por IP, bloqueo de 10 min.
- Complementa (no sustituye) el bloqueo por cuenta de SessionDO.
- El plan gratuito permite 1 regla de rate limiting con ventanas de 10 s o 60 s; si el plan exige otro período, ajuste `period` y `mitigation_timeout` a los valores permitidos.
- Comprobar: 11 logins fallidos seguidos desde la misma IP deben devolver 429.

## S-06 · HTTPS, HSTS y SSL Full (strict)

Pasos en el panel (el token OAuth actual no puede cambiar la zona):

1. *SSL/TLS > Overview*: modo **Full (strict)**. Los Workers con ruta propia no usan certificado de origen, por lo que no requiere cambios en el origen.
2. *SSL/TLS > Edge Certificates*: activar **Always Use HTTPS**.
3. En la misma pantalla, **HTTP Strict Transport Security (HSTS)**: *Enable HSTS*. Empiece con `max-age` de 6 meses (15 552 000 s), **Include subdomains** activado y **No-Sniff** activado; deje *Preload* desactivado hasta tener todos los subdominios (`api`, `labs`, etc.) estables en HTTPS, porque la precarga es difícil de revertir.
4. *SSL/TLS > Edge Certificates*: **Minimum TLS Version** 1.2 y **Automatic HTTPS Rewrites** activado.
5. Verifique: `curl -I http://paipay.org` responde 301 a `https`; `curl -I https://paipay.org` incluye `strict-transport-security`.
6. Una vez estable una semana, suba `max-age` a 1 año (31 536 000 s).

Reversión: desactive HSTS (con `max-age` 0 mientras los navegadores aún lo recuerden) y vuelva el modo SSL a *Full*.
