# language: es
Característica: RF-079 — Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica
  Como actor autorizado [STK-05, STK-06, STK-03]
  Quiero ejecutar CU-ACA-79 (Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica)
  Para cumplir con OBJ-03 (ESC-008)

  Escenario: Flujo principal exitoso de RF-079
    Dado un usuario con rol autorizado y precondiciones válidas para RF-079
    Cuando ejecuta CU-ACA-79 en el módulo M6
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-079
    Dado un usuario fuera de ámbito o con datos inválidos para RF-079
    Cuando intenta ejecutar CU-ACA-79 en el módulo M6
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
