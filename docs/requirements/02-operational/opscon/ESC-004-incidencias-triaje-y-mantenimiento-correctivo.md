---
id: ESC-004
title: Incidencias Técnicas, Triaje y Mantenimiento Correctivo
increment: INC-01
status: approved
actors: [STK-04, STK-05, STK-06]
source_brs: OBJ-02
strs_refs: [STRS-03, STRS-04]
modes: [Normal, Pico, Degradado]
---

# ESC-004 — Incidencias Técnicas, Triaje y Mantenimiento Correctivo

## Precondición y Disparador
- **Precondición:** El activo existe en el inventario o posee etiqueta QR legible.
- **Disparador:** Un usuario reporta una falla autenticada o mediante reporte guiado QR público.

## Flujo Principal
1. El reportante selecciona categoría técnica y describe la anomalía.
2. El sistema genera código único de ticket, calcula prioridad por triaje y notifica al responsable.
3. El técnico asignado registra diagnóstico preliminar, ejecuta mantenimiento correctivo y transiciona el estado hasta cierre.

## Excepciones y Postcondición
- **Excepción E1: Transición de estado inválida -> bloqueo normativo preservando historial.**
- **Postcondición:** Incidencia resuelta, activo actualizado y métricas de SLA registradas.
