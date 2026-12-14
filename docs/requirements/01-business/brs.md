---
id: BRS-001
title: Especificación de Requisitos de Negocio — SGL-UNSCH
date: 2026-12-14
status: approved
increment: INC-01
---

# BRS — Negocio y Alcance (SGL-UNSCH)

## Situación Actual (`As-Is`) vs Estado Deseado (`To-Be`)
- **As-Is:** El inventario patrimonial TI e instrumental de los laboratorios de la UNSCH se gestiona en hojas de cálculo aisladas; las incidencias técnicas carecen de triaje y trazabilidad uniforme, los mantenimientos preventivos no tienen alertas consolidadas y la recopilación de evidencias para licenciamiento SUNEDU y acreditación ICACIT demanda semanas de trabajo manual.
- **To-Be:** Plataforma institucional única que unifica la trazabilidad patrimonial por código estable y QR, la gestión de incidencias y mantenimientos (correctivo, preventivo y SST), la bitácora académica básica y la emisión automatizada de evidencias auditables para OTIC y Control Patrimonial.

## Objetivos Estratégicos (`OBJ-XX`)
- **`OBJ-01`:** Alcanzar trazabilidad patrimonial del 100 % de los activos TI e instrumental en laboratorios piloto dentro de los primeros 90 días de operación (`INC-01`).
- **`OBJ-02`:** Reducir en 40 % el tiempo promedio de atención desde el reporte hasta la resolución de incidencias técnicas en 120 días.
- **`OBJ-03`:** Asegurar cumplimiento del 95 % del calendario de mantenimientos preventivos e inspecciones de seguridad (SST) por semestre académico.
- **`OBJ-04`:** Reducir de 15 días a menos de 2 horas el tiempo de compilación del dossier de evidencias para licenciamiento SUNEDU y acreditación ICACIT.

## Indicadores Clave de Desempeño (`KPI-XX`)
- **`KPI-01` (`OBJ-01`):** Cobertura de activos registrados con código patrimonial y ficha técnica verificada >= 100 % (Base: 35 % en hojas dispersas; Plazo: 90 días).
- **`KPI-02` (`OBJ-02`):** Tiempo medio de resolución de incidencias <= 24 horas hábiles (Base: 40 horas hábiles; Plazo: 120 días).
- **`KPI-03` (`OBJ-03`):** Tasa de mantenimientos preventivos e inspecciones SST ejecutados en fecha >= 95 % (Base: 55 %; Plazo: 180 días).
- **`KPI-04` (`OBJ-04`):** Tiempo de generación del dossier ICACIT/SUNEDU <= 2 horas (Base: 15 días hábiles; Plazo: 180 días).

## Requisitos de Negocio (`BR-XX` · MoSCoW)
- **`BR-01` [Must -> `OBJ-01`]:** Control de acceso institucional con catálogo cerrado de 6 roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`) y aislamiento por facultad o laboratorio.
- **`BR-02` [Must -> `OBJ-01`]:** Registro unitario y carga masiva de activos con identificador estable, código patrimonial legible, ubicación física, ficha pública QR y modelo de tres ejes de estado.
- **`BR-03` [Must -> `OBJ-02`]:** Gestión integral de incidencias técnicas (reporte autenticado y reporte guiado QR público, triaje automático, asignación, diagnóstico y mantenimiento correctivo).
- **`BR-04` [Must -> `OBJ-03`]:** Programación y ejecución de mantenimientos preventivos, control de consumibles, hojas MSDS/EPP e inspecciones de seguridad ocupacional (SST).
- **`BR-05` [Must -> `OBJ-04`]:** Trazabilidad auditable inmutable, tablero operativo por laboratorio, mapas 2D de puestos, asistencia académica y generación de dossier ICACIT/SUNEDU.
- **`BR-06` [Should -> `OBJ-01`]:** Flujos complementarios de traslados, bajas en tres etapas, metrología ISO 17025 y reportes avanzados (diferidos a Release 2).
- **`BR-07` [Could -> `OBJ-03`]:** Telemetría ambiental IoT, reservas de contingencia y desglose avanzado de componentes (diferidos a Release 2/3).

## Restricciones, Supuestos y Riesgos
- **Restricciones:** Cumplimiento estricto de la Ley N.° 29733 de Protección de Datos Personales y D.S. 016-2024-JUS; prohibición de almacenar datos sensibles o costos en la ficha pública QR.
- **Supuestos:** Existencia de conectividad institucional en los laboratorios y padrón actualizado de facultades, escuelas y custodios por parte de OTIC y Control Patrimonial.
- **Riesgos:** `RSK-01` Resistencia operativa al registro inicial (mitigación: carga masiva prevalidada y reporte guiado por QR). `RSK-02` Brechas de datos entre padrón patrimonial y físico (mitigación: módulo de reconciliación patrimonial en `INC-01`).
