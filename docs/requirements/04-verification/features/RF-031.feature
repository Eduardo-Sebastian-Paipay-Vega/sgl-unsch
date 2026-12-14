# language: es
Característica: RF-031 — Historial Técnico Auditable del Activo (Timeline)
  Como actor autorizado [STK-02, STK-08]
  Quiero ejecutar CU-ANL-31 (Historial Técnico Auditable del Activo (Timeline))
  Para cumplir con OBJ-04 (ESC-006)

  Escenario: Flujo principal exitoso de RF-031
    Dado un usuario con rol autorizado y precondiciones válidas para RF-031
    Cuando ejecuta CU-ANL-31 en el módulo M4
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-031
    Dado un usuario fuera de ámbito o con datos inválidos para RF-031
    Cuando intenta ejecutar CU-ANL-31 en el módulo M4
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
