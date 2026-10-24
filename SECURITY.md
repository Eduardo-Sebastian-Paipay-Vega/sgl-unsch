# Política de Seguridad 🛡️

El equipo de **SGL - UNSCH** toma la seguridad de la información, la integridad institucional y la protección de datos con la mayor seriedad y rigor técnico.

---

## 📦 Versiones Soportadas

Actualmente, las correcciones y parches de seguridad se aplican exclusivamente a las siguientes ramas activas:

| Versión / Rama | Soportada | Estado |
| :--- | :---: | :--- |
| `main` | :white_check_mark: | Rama principal de producción y releases estables |
| `develop` | :white_check_mark: | Rama de desarrollo activa |
| Versiones anteriores / legacy | :x: | Sin soporte de parches de seguridad |

---

## 🚨 Reporte Responsable de Vulnerabilidades

**POR FAVOR, NO ABRAS ISSUES PÚBLICOS EN GITHUB PARA NOTIFICAR FALLOS DE SEGURIDAD.**

Un issue público expone la vulnerabilidad a actores maliciosos antes de que el equipo pueda desplegar una mitigación.

### Canales Seguros para Notificar:

1. **GitHub Private Vulnerability Reporting (Canal Preferido):**
   * Dirígete a la pestaña **Security** de este repositorio en GitHub.
   * Haz clic en **Advisories** -> **Report a vulnerability** para abrir un reporte privado y cifrado directamente con los mantenedores.
   * Enlace directo: [Reportar Vulnerabilidad en GitHub](https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch/security/advisories/new)

2. **Correo Electrónico Directo:**
   * Si no tienes acceso a la herramienta de GitHub, envía un correo detallado a:
     * ✉️ **[paipayvegabastian@gmail.com](mailto:paipayvegabastian@gmail.com)**
     * Asunto recomendado: `[SEGURIDAD - SGL UNSCH] Reporte de Vulnerabilidad en <Módulo/Componente>`

---

## 📋 ¿Qué debe incluir tu reporte?

Para ayudarnos a diagnosticar y solucionar el problema con la mayor rapidez posible, incluye la siguiente información:

* **Tipo de vulnerabilidad**: (ej. Inyección SQL, Cross-Site Scripting (XSS), Fallo en RBAC/Control de Acceso, Fuga de Tokens JWT, etc.).
* **Componente y endpoint afectado**: URL, ruta o función comprometida.
* **Pasos detallados para reproducir el fallo**: Una prueba de concepto (PoC) paso a paso o un script de demostración inofensivo.
* **Impacto estimado**: Consecuencias potenciales de la explotación del fallo sobre los datos o usuarios.
* **Entorno de pruebas**: Versión del código, navegador, sistema operativo y herramientas utilizadas.

---

## ⏱️ Nuestro Compromiso de Respuesta

1. **Acuse de recibo inicial**: Te responderemos dentro de las primeras **48 a 72 horas** hábiles confirmando la recepción de tu reporte.
2. **Evaluación y triage**: El equipo evaluará la severidad y reproducirá la incidencia para determinar la prioridad.
3. **Desarrollo del parche**: Se preparará una corrección en un entorno privado.
4. **Despliegue y divulgación coordinada**: Una vez desplegado el parche de seguridad en producción, se emitirá el Security Advisory correspondiente dando el debido crédito al investigador (salvo que solicite permanecer en el anonimato).

---

## 🛡️ Buenas Prácticas de Desarrollo en este Repositorio

Todos los colaboradores deben apegarse a las siguientes normas defensivas:
* **Cero Secretos en el Repositorio**: Nunca comitear credenciales, llaves API, tokens JWT o contraseñas de bases de datos. Utilizar variables de entorno (`.env`) excluidas en `.gitignore`.
* **Validación Estricta de Entradas**: Todo dato proveniente de clientes debe ser sanitizado y validado tanto en frontend como en backend.
* **Principio de Mínimo Privilegio**: Restringir accesos en roles y llamadas a bases de datos.
* **Uso de Consultas Parametrizadas**: Prohibido concatenar entradas de usuario directamente en queries de base de datos para prevenir inyecciones SQL.
