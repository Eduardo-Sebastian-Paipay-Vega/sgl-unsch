# language: es
Característica: RF-054 — Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio
  Como actor autorizado [STK-05, STK-06, STK-03]
  Quiero ejecutar CU-ACA-54 (Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio)
  Para cumplir con OBJ-03 (ESC-008)

  Escenario: Flujo principal exitoso de RF-054
    Dado un usuario con rol autorizado y precondiciones válidas para RF-054
    Cuando ejecuta CU-ACA-54 en el módulo M6
    Entonces el sistema completa la operación y persiste el estado con auditoría trazable

  Escenario: Rechazo por validación o ámbito en RF-054
    Dado un usuario fuera de ámbito o con datos inválidos para RF-054
    Cuando intenta ejecutar CU-ACA-54 en el módulo M6
    Entonces el sistema rechaza la operación con HTTP 403, 409 o 422 sin alterar el estado
