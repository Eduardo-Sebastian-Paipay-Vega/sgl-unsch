# language: es
Característica: RF-022 — Determinación Automática de Prioridad Operativa (Triaje)
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-INC-22 (Determinación Automática de Prioridad Operativa (Triaje))
  Para cumplir con OBJ-02 (ESC-004)

  Escenario: Flujo principal exitoso de RF-022
    Dado un usuario con rol autorizado y precondiciones válidas para RF-022
    Cuando ejecuta CU-INC-22 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-022
    Dado un usuario fuera de ámbito o con datos inválidos para RF-022
    Cuando intenta ejecutar CU-INC-22 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
