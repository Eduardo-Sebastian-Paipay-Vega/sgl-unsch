---
id: ESC-001
title: Autenticación, RBAC y Estructura Organizacional
increment: INC-01
status: approved
actors: [STK-01, STK-02, STK-03]
source_brs: OBJ-01
strs_refs: [STRS-01]
modes: [Normal, Pico, Degradado]
---

# ESC-001 — Autenticación, RBAC y Estructura Organizacional

## Precondición y Disparador
- **Precondición:** El usuario institucional posee credenciales @unsch.edu.pe activas.
- **Disparador:** El usuario solicita acceso al sistema o el administrador gestiona facultades, escuelas, laboratorios o custodios.

## Flujo Principal
1. El actor ingresa sus credenciales o accede al módulo de estructura organizacional según su rol.
2. El sistema valida la identidad, el catálogo cerrado de 6 roles y el aislamiento por ámbito (facultad/laboratorio).
3. El sistema registra la operación con pista de auditoría inmutable y confirma el resultado.

## Excepciones y Postcondición
- **Excepción E1: Credenciales inválidas o acceso fuera de ámbito -> rechazo con mensaje accionable y bloqueo tras intentos fallidos.**
- **Postcondición:** Sesión o estructura orgánica actualizada y auditada en <= 2 s.
