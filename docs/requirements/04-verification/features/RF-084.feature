# language: es
Característica: RF-084 — Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital
  Como actor autorizado [STK-04, STK-05, STK-06]
  Quiero ejecutar CU-SOP-84 (Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital)
  Para cumplir con OBJ-03 (ESC-005)

  Escenario: Flujo principal exitoso de RF-084
    Dado un usuario con rol autorizado y precondiciones válidas para RF-084
    Cuando ejecuta CU-SOP-84 en el módulo M3
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-084
    Dado un usuario fuera de ámbito o con datos inválidos para RF-084
    Cuando intenta ejecutar CU-SOP-84 en el módulo M3
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
