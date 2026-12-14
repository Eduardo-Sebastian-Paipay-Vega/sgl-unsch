# language: es
Característica: RF-041 — Carga Masiva Atómica Prevalidada de Activos (CSV / Excel)
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-41 (Carga Masiva Atómica Prevalidada de Activos (CSV / Excel))
  Para cumplir con OBJ-01 (ESC-003)

  Escenario: Flujo principal exitoso de RF-041
    Dado un usuario con rol autorizado y precondiciones válidas para RF-041
    Cuando ejecuta CU-ACT-41 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-041
    Dado un usuario fuera de ámbito o con datos inválidos para RF-041
    Cuando intenta ejecutar CU-ACT-41 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
