# 04. Especificación de Requisitos de Software (SRS + ISO/IEC 25010:2023)

- **Incremento Activo:** INC-01
- **SyRS:** Consolidado en este SRS por tratarse de software puro.

## 1. Alcance e Introducción
- Alineado a In-Scope / Out-of-Scope de 01-BRS.md.

## 2. Requisitos Funcionales Activos (INC-01)
- **RF-01 [Adecuacion Funcional · Origen STRS-01 / OPS-01]:** Cuando un solicitante autenticado envía una solicitud válida, el sistema DEBE registrarla asignando código único en <= 2 segundos.
  - **RN-01:** No permitir duplicados activos en la misma fecha.
  - **Gherkin:** Dado un solicitante autenticado, Cuando envía el formulario válido, Entonces recibe un código único de trámite.

## 3. Requisitos No Funcionales (ISO/IEC 25010:2023)
- **RNF-01 [Eficiencia de Desempeno]:** El p95 de respuesta en consulta DEBE ser <= 300 ms con 200 usuarios concurrentes (Verificación: Prueba de carga).

## 4. Apéndices y TBD
- Cero TBD críticos abiertos para el incremento activo.
