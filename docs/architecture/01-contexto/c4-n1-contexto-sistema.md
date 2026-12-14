# C4 Nivel 1 — Contexto del Sistema SGL-UNSCH

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 Nivel 1 (Contexto del Sistema)  
**Audiencia:** Equipo Técnico, Arquitectura, Product Owner, Evaluadores UNSCH  
**Artefactos:** [`c4-n1-contexto-sistema.drawio`](c4-n1-contexto-sistema.drawio) · [`c4-n1-contexto-sistema.svg`](c4-n1-contexto-sistema.svg) · [`c4-n1-contexto-sistema.png`](../07-exportaciones/c4-n1-contexto-sistema.png)

## 1. Propósito y Límites del Sistema

SGL-UNSCH provee trazabilidad patrimonial, mesa de ayuda, mantenimiento preventivo/correctivo, metrología, seguridad de laboratorio (SST), continuidad académica y generación de evidencias de acreditación para los laboratorios de la Universidad Nacional de San Cristóbal de Huamanga (UNSCH).

## 2. Catálogo Cerrado de Actores (`P-03`, `P-02`, `RF-002`)

| Actor / Rol | Mecanismo de acceso | Ámbito RLS por defecto |
| :--- | :--- | :--- |
| `ADMIN` | Cuenta gestionada + MFA | `GLOBAL` (institucional) |
| `RESPONSABLE_FACULTAD` | Cuenta gestionada por Facultad | `HIERARCHY` (árbol facultad → escuelas) |
| `RESPONSABLE_LAB` | Cuenta asignada a laboratorio | `TENANT` |
| `TECNICO` | Cuenta operativa de soporte/SST | `TENANT` |
| `DOCENTE` | Auto-registro JIT `@unsch.edu.pe` | `TENANT` |
| `ESTUDIANTE` | Auto-registro JIT `@unsch.edu.pe` | `TENANT` |
| `Anónimo QR` | URL QR firmada + Cloudflare Turnstile | Reporte público sin sesión (`P-02(b)`) |

## 3. Integraciones Externas

* **Cloudflare WAF & Turnstile:** mitigación perimetral, rate limiting y verificación anti-bot (`siteverify`) en autenticación, recuperación, registro JIT y reporte QR.
* **Cloudflare Email Service (`CHG-0008`):** envío transaccional nativo en el borde para recuperación de contraseña (token vigente 30 min en `recuperacion_contrasena`) y alertas SST/metrología.
* **Neon PostgreSQL 16 Serverless:** base de datos multi-tenant jerárquica (`63` tablas de negocio, `57` con `FORCE ROW LEVEL SECURITY`).
* **Agentes HW / IoT & SUNEDU/ICACIT/SIGA:** ingesta autenticada por token y generación verificable de dossiers PDF/ZIP.
