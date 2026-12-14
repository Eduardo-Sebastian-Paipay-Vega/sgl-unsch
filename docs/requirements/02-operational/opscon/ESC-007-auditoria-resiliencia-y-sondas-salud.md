---
id: ESC-007
title: Auditoría Inmutable y Sondas de Salud
increment: INC-01
status: approved
actors: [STK-01, STK-09]
source_brs: OBJ-01
strs_refs: [STRS-07]
modes: [Normal, Degradado, Recuperación]
---

# ESC-007 — Auditoría Inmutable y Sondas de Salud

## Precondición y Disparador
- **Precondición:** Los servicios de la plataforma están en ejecución.
- **Disparador:** Se ejecuta una mutación crítica o un monitor consulta el estado de salud del sistema.

## Flujo Principal
1. El sistema registra el evento de auditoría inmutable dentro de la misma transacción de negocio.
2. Las sondas de salud verifican conectividad real con persistencia y servicios dependientes.
3. El administrador autorizado consulta el visor de auditoría por actor, fecha y entidad.

## Excepciones y Postcondición
- **Excepción E1: Fallo al escribir auditoría -> reversión atómica de la operación principal.**
- **Postcondición:** 100% de operaciones críticas auditadas y estado de salud verificado.
