---
id: SEC-POLICIES-001
standard: OWASP-ASVS-L2
---

# Políticas de Seguridad (ISO/IEC 25010)
- Autenticación mediante cookies `HttpOnly`, `Secure` y `SameSite=Lax`.
- Validación estricta de esquemas en servidor y control RBAC en cada endpoint.
- Cero secretos en repositorio y auditoría continua con `seed seguridad auditar --strict`.
