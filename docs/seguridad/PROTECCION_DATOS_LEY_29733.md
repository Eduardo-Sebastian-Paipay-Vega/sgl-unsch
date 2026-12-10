# Informe de Protección de Datos Personales — Ley N.º 29733 (`F5-04`)

- **Sistema:** SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
- **Marco normativo:** Ley N.º 29733 (Ley de Protección de Datos Personales del Perú) y su Reglamento aprobado por D.S. N.º 016-2024-JUS
- **Responsable del tratamiento:** Universidad Nacional de San Cristóbal de Huamanga (OTIC — UNSCH)
- **Fecha:** 2026-12-06

---

## 1. Inventario de Datos Personales Tratados en el Sistema

| Tabla (`database/migrations/`) | Campos con datos personales | Finalidad institucional | Base de legitimación |
|---|---|---|---|
| `usuarios` (`002`) | `email`, `nombre_completo`, `dni`, `codigo_universitario`, `password_hash` | Autenticación institucional, trazabilidad patrimonial y control académico | Relación laboral / académica UNSCH y cumplimiento normativo |
| `ambitos_usuario` (`002`) | `usuario_id`, `facultad_id`, `laboratorio_id` | Segregación RBAC por ámbito organizacional | Seguridad y control de acceso (RNF-SEG) |
| `matriculas_practica` (`005`) | `codigo_estudiante`, `nombre_estudiante` | Control de asistencia y asignación de puestos en prácticas (`RF-054`, `RF-055`) | Prestación del servicio educativo universitario |
| `prestamos_activos` (`007`) y `prestamos_kits` (`004`) | `solicitante_nombre`, `solicitante_documento` | Custodia temporal de equipamiento e instrumental menor (`RF-048`, `RF-084`) | Control patrimonial institucional |
| `corridas_experimentales` (`007`) | `investigador_nombre` | Bitácora de uso de equipamiento de alta gama (`RF-085`) | Acreditación e investigación VRI |
| `auditoria_eventos` (`002`) | `usuario_id`, `direccion_ip`, `agente_usuario` | Pista forense inmutable WORM (`RF-037`) | Obligación legal y seguridad informática |

---

## 2. Principio de Minimización y Privacidad por Diseño

1. **Ficha Pública QR (`GET /api/v1/public/activos/qr/:token` · `RF-047`, `C-08`):**
   - Expone únicamente ficha técnica del bien (`codigo_institucional`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `disponibilidad`, `laboratorio`).
   - **Prohibido exponer** `dni`, `email`, `nombre_completo` de custodios, `numero_serie` sensible o historial de usuarios.
2. **Reporte Anónimo de Incidencias vía QR (`POST /api/v1/public/activos/qr/:token/incidencias` · `P-02 (b)`, `RF-059`):**
   - El reportante no está obligado a autenticarse ni a entregar nombres, correo o teléfono para notificar una avería.
3. **Telemetría de Estaciones de Trabajo (`RF-056`, `RN-ACT-40`):**
   - El agente de telemetría solo envía `biosSerial`, `hardwareSpecs`, `redSpecs` y `sistemaOperativo`.
   - Queda prohibido capturar usuario de sesión del sistema operativo, historial de navegación, capturas de pantalla o archivos locales.
4. **Redacción en Logs y Errores:**
   - `nestjs-pino` redacta automáticamente `authorization`, `cookie`, `x-csrf-token`, `set-cookie`, `password` y `token`, y enmascara tokens QR en URLs (`safeUrl`).
   - Las respuestas de error RFC 9457 (`HttpExceptionFilter`) omiten *stack traces* y detalles internos de base de datos.

---

## 3. Política de Retención, Seguridad y Derechos ARCO (`C-25`)

- **Retención:**
  - `auditoria_eventos` y `eventos_dominio`: inmutables (*append-only* mediante `fn_bloquear_mutacion()`) durante el ciclo exigido por licenciamiento SUNEDU y Control Patrimonial (mínimo 5 años).
  - Sesiones (`sess:{sid}` en Redis / `SessionDO`): TTL efímero (máximo 60 minutos absolutos / 30 minutos de inactividad), revocadas al instante en `POST /api/v1/auth/logout`.
  - Documentos probatorios en Cloudflare R2: acceso exclusivo mediante URLs firmadas temporales aisladas por `tenant_id`.
- **Derechos ARCO (Acceso, Rectificación, Cancelación y Oposición):**
  - Las solicitudes de rectificación o actualización de datos de cuenta se canalizan ante la **OTIC-UNSCH** (`ADMIN`), dejando traza auditada sin alterar la integridad histórica de la bitácora patrimonial.
