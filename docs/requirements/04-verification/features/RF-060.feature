# language: es
Característica: RF-060 — Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-60 (Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios)
  Para cumplir con OBJ-01 (ESC-002)

  Escenario: Flujo principal exitoso de RF-060
    Dado un usuario con rol autorizado y precondiciones válidas para RF-060
    Cuando ejecuta CU-ACT-60 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-060
    Dado un usuario fuera de ámbito o con datos inválidos para RF-060
    Cuando intenta ejecutar CU-ACT-60 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
