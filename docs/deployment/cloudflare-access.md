# Cloudflare Access para la administración (C-03, CHG-0009)

Estado: **PROPUESTA, no aplicada.** `infra/cloudflare/access/access-admin.json` es declarativo y no se ejecuta solo.

## Qué protege
Access añade un inicio de sesión institucional **antes** de llegar a las pantallas de administración. No reemplaza JWT ni RBAC: el acceso real sigue decidido por la API. No existe `/admin`; las pantallas ADMIN según `docs/arquitectura/routes-map.json` son `/usuarios`, `/organizacion`, `/auditoria`, `/activos/conciliacion` y `/imagenes-portal` (esta última la usa ADMIN para el landing).

## Qué no debe protegerse
`/api/v1/*`, `/qr/*`, el login y el landing: Access ahí rompe el flujo anónimo (reporte QR, P-02), el kiosco móvil y los Workers entre sí (service bindings no pasan por Access, pero las llamadas del navegador a `/api/v1` sí si la ruta se cubre).

## Pasos del líder (requieren cuenta y permisos Zero Trust)
1. Crear la organización Zero Trust y un proveedor de identidad (p. ej. Google Workspace de `unsch.edu.pe`); anotar `team_domain` e id del IdP.
2. Completar los `REPLACE_*` del JSON, o crear la aplicación `self_hosted` con esos destinos y la política `allow`.
3. Probar primero con una sola ruta (`/auditoria`) y una política `allow` que incluya al líder; verificar acceso, cierre de sesión y que `/api/v1` sigue respondiendo.
4. Ampliar a las demás rutas.

## Riesgos y reversión
- Doble inicio de sesión (Access + SGL) y bloqueo del ADMIN si la política es errónea: mantener una cuenta de rescate en la política.
- Plan de Zero Trust: reconfirmar límites y precio gratuito/de pago el día de la aprobación (no verificados aquí).
- Reversión: eliminar la aplicación en Zero Trust o pasar la política a `bypass`; no hay cambio de código ni de datos.
