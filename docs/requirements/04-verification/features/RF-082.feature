# language: es
Característica: RF-082 — Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-SOP-82 (Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios)
  Para cumplir con OBJ-03 (ESC-005)

  Escenario: Flujo principal exitoso de RF-082
    Dado un usuario con rol autorizado y precondiciones válidas para RF-082
    Cuando ejecuta CU-SOP-82 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-082
    Dado un usuario fuera de ámbito o con datos inválidos para RF-082
    Cuando intenta ejecutar CU-SOP-82 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
