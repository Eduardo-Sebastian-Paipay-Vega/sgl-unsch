# language: es
Característica: RF-026 — Programación y Calendario de Mantenimientos Preventivos
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-MNT-26 (Programación y Calendario de Mantenimientos Preventivos)
  Para cumplir con OBJ-03 (ESC-005)

  Escenario: Flujo principal exitoso de RF-026
    Dado un usuario con rol autorizado y precondiciones válidas para RF-026
    Cuando ejecuta CU-MNT-26 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-026
    Dado un usuario fuera de ámbito o con datos inválidos para RF-026
    Cuando intenta ejecutar CU-MNT-26 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
