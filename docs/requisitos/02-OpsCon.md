# 02. Concepto Operacional del Sistema (OpsCon — Ciclo Meso)

- **Incremento:** INC-01

## Situación Actual (As-Is) y Concepto Propuesto (To-Be)
- **As-Is:** Gestión manual sin modos de contingencia documentados.
- **To-Be:** Sistema de Interés (SoI) con operación continua y trazable.

## Clases de Usuarios y Modos Operacionales
- **Clases de Usuarios:** STK-01 (frecuencia diaria, web/móvil) y STK-02 (soporte continuo).
- **Modos:** Normal, Pico, Degradado, Emergencia, Mantenimiento, Capacitación.

## Escenarios Paso a Paso
- **OPS-01 (STRS-01):** Quién: STK-01 | Qué: Registra solicitud | Cuándo: Bajo demanda | Dónde: Portal | Por qué: Iniciar trámite | Cómo: Formulario guiado.
  - Precondición: Usuario autenticado. Flujo: Ingresa datos y envía. Excepción: Datos inválidos -> corrección guiada. Postcondición: Código único emitido.
