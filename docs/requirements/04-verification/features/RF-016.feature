# language: es
Característica: RF-016 — Motor de Búsqueda Multicriterio de Inventario
  Como actor autorizado [STK-03, STK-07]
  Quiero ejecutar CU-ACT-16 (Motor de Búsqueda Multicriterio de Inventario)
  Para cumplir con OBJ-01 (ESC-002)

  Escenario: Flujo principal exitoso de RF-016
    Dado un usuario con rol autorizado y precondiciones válidas para RF-016
    Cuando ejecuta CU-ACT-16 en el módulo M2
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-016
    Dado un usuario fuera de ámbito o con datos inválidos para RF-016
    Cuando intenta ejecutar CU-ACT-16 en el módulo M2
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
