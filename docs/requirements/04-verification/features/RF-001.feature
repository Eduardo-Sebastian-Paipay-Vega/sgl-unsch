# language: es
Característica: RF-001 — Inicio y Cierre de Sesión Seguro
  Como actor autorizado [STK-01, STK-02, STK-03]
  Quiero ejecutar CU-AUT-01 (Inicio y Cierre de Sesión Seguro)
  Para cumplir con OBJ-01 (ESC-001)

  Escenario: Flujo principal exitoso de RF-001
    Dado un usuario con rol autorizado y precondiciones válidas para RF-001
    Cuando ejecuta CU-AUT-01 en el módulo M1
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-001
    Dado un usuario fuera de ámbito o con datos inválidos para RF-001
    Cuando intenta ejecutar CU-AUT-01 en el módulo M1
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
