---
id: ESC-003
title: Carga Masiva, Ficha Pública QR y Reconciliación Patrimonial
increment: INC-01
status: approved
actors: [STK-03, STK-06, STK-07, STK-09]
source_brs: OBJ-01
strs_refs: [STRS-02, STRS-07]
modes: [Normal, Pico]
---

# ESC-003 — Carga Masiva, Ficha Pública QR y Reconciliación Patrimonial

## Precondición y Disparador
- **Precondición:** Existe un lote tabular prevalidado o una etiqueta QR adherida al activo.
- **Disparador:** Se importa un lote masivo, se escanea un QR público o se concilia contra el padrón MEF.

## Flujo Principal
1. El sistema prevalida filas del lote o resuelve el código QR consultado.
2. Para carga masiva ejecuta inserción atómica; para QR público filtra estrictamente campos permitidos.
3. En reconciliación contrasta inventario físico contra padrón institucional generando acta de diferencias.

## Excepciones y Postcondición
- **Excepción E1: Error en una fila del lote -> rollback completo con reporte de línea y columna.**
- **Postcondición:** Lote conciliado o ficha pública entregada sin exponer PII ni costos.
