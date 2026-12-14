---
id: ESC-002
title: Inventario de Activos, Codificación Patrimonial y Consulta
increment: INC-01
status: approved
actors: [STK-03, STK-07]
source_brs: OBJ-01
strs_refs: [STRS-02]
modes: [Normal, Pico]
---

# ESC-002 — Inventario de Activos, Codificación Patrimonial y Consulta

## Precondición y Disparador
- **Precondición:** El Responsable de Laboratorio está autenticado con custodia vigente sobre el laboratorio.
- **Disparador:** Se incorpora un nuevo activo TI/instrumental o se consulta/filtra el inventario existente.

## Flujo Principal
1. El custodio registra categoría, especificaciones técnicas, ubicación topológica y código patrimonial.
2. El sistema asigna identificador único estable, genera código QR y fija los tres ejes de estado.
3. El sistema habilita búsqueda multicriterio, filtrado jerárquico y visualización de ficha técnica.

## Excepciones y Postcondición
- **Excepción E1: Código patrimonial duplicado o eje de estado inválido -> rechazo sin persistir cambios.**
- **Postcondición:** Activo inventariado, codificado y consultable en <= 2 s.
