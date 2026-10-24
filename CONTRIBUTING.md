# Guía de Contribución a SGL - UNSCH 🤝

¡Gracias por tu interés en colaborar con el proyecto **SGL - UNSCH**! Toda contribución orientada a mejorar la calidad, seguridad, rendimiento y funcionalidad de esta plataforma es bienvenida y valorada.

Para garantizar un proceso de desarrollo ordenado, colaborativo y de alto nivel técnico, te solicitamos leer y respetar las siguientes directrices.

---

## 📑 Tabla de Contenidos

1. [Código de Conducta](#-código-de-conducta)
2. [¿Cómo puedo contribuir?](#-cómo-puedo-contribuir)
3. [Flujo de Trabajo con Git](#-flujo-de-trabajo-con-git)
4. [Eándar de Commits (Conventional Commits)](#-estándar-de-commits-conventional-commits)
5. [Reporte de Errores e Incidencias (Bugs)](#-reporte-de-errores-e-incidencias-bugs)
6. [Propuesta de Nuevas Funcionalidades](#-propuesta-de-nuevas-funcionalidades)
7. [Ciclo de Vida de un Pull Request (PR)](#-ciclo-de-vida-de-un-pull-request-pr)
8. [Criterios de Aceptación (Definition of Done)](#-criterios-de-aceptación-definition-of-done)

---

## 📜 Código de Conducta

Al participar en este proyecto, te comprometes a seguir las normas de convivencia y respeto mutuo estipuladas en nuestro [Código de Conducta](CODE_OF_CONDUCT.md). Mantengamos una comunidad cordial, inclusiva y profesional.

---

## 💡 ¿Cómo puedo contribuir?

Existen múltiples formas de participar activamente en el proyecto:
* 🐛 **Reportar errores**: Documentar comportamientos anómalos o fallos en el sistema.
* ✨ **Proponer mejoras**: Sugerir nuevas funciones o optimizaciones de experiencia de usuario.
* 💻 **Escribir código**: Implementar características, corregir bugs o mejorar el rendimiento.
* 📖 **Mejorar documentación**: Corregir erratas, actualizar guías o redactar manuales técnicos.
* 🧪 **Añadir pruebas**: Incrementar la cobertura de pruebas unitarias y de integración.

---

## 🌿 Flujo de Trabajo con Git

Trabajamos con el modelo de ramas derivado de **Git Flow / GitHub Flow**:

### 1. Clonar o Bifurcar (Fork)
Si eres miembro del equipo o colaborador externo:
```bash
git clone https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch.git
cd sgl-unsch
```

### 2. Crear una rama de trabajo
Crea siempre una rama específica y descriptiva a partir de la rama de integración (`develop` o `main` según aplique):

```bash
# Para una nueva funcionalidad:
git checkout -b feature/nombre-de-la-funcionalidad

# Para la corrección de un bug:
git checkout -b fix/descripcion-del-arreglo

# Para documentación:
git checkout -b docs/actualizacion-guia
```

Nomenclatura recomendada de ramas:
* `feature/<modulo-descripcion>`: Nuevas características (ej: `feature/auth-jwt-refresh`).
* `fix/<modulo-descripcion>`: Corrección de fallos (ej: `fix/matricula-dni-validator`).
* `refactor/<modulo-descripcion>`: Reestructuración de código sin alterar funcionalidad.
* `docs/<descripcion>`: Mejoras en documentación.
* `test/<modulo>`: Nuevas pruebas automatizadas.

---

## 📝 Estándar de Commits (Conventional Commits)

Exigimos el cumplimiento del estándar **[Conventional Commits v1.0.0](https://www.conventionalcommits.org/es/v1.0.0/)**. Esto facilita la generación automática de changelogs y la trazabilidad del código.

### Estructura del mensaje:
```text
<tipo>(<alcance opcional>): <descripción concisa y en imperativo>

[cuerpo explicativo opcional]

[referencia a issues o breaking changes opcional]
```

### Tipos admitidos:
* **`feat`**: Nueva funcionalidad para el usuario.
* **`fix`**: Corrección de un fallo o error en el sistema.
* **`docs`**: Cambios exclusivos en archivos de documentación (.md).
* **`style`**: Ajustes de formato, espaciado, comas (sin cambios en la lógica de negocio).
* **`refactor`**: Cambios de código que ni corrigen un error ni añaden una funcionalidad.
* **`perf`**: Cambios orientados a optimizar el rendimiento y latencia.
* **`test`**: Incorporación o corrección de pruebas unitarias o de integración.
* **`chore`**: Tareas de mantenimiento, actualización de dependencias o configuración de build.

### Ejemplos válidos:
* `feat(auth): implementar inicio de sesión con credenciales institucionales UNSCH`
* `fix(estudiantes): validar longitud de código universitario de 8 dígitos`
* `docs(readme): agregar instrucciones para variables de entorno en Docker`

---

## 🐛 Reporte de Errores e Incidencias (Bugs)

Antes de abrir una incidencia:
1. Revisa las [Issues abiertas y cerradas](https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch/issues) para verificar que no haya sido reportada con anterioridad.
2. Si el problema persiste, abre un issue utilizando la plantilla oficial **Bug Report**.
3. Incluye:
   * Descripción clara del problema.
   * Pasos reproducibles paso a paso.
   * Comportamiento observado vs. comportamiento esperado.
   * Capturas de pantalla o fragmentos de log relevantes (sin filtrar datos confidenciales).
   * Información del entorno (sistema operativo, navegador, versión de Node/PHP, etc.).

> ⚠️ **Importante**: Si el error compromete la **seguridad o privacidad** (ej. fuga de credenciales, vulnerabilidades de inyección), **NO abras un issue público**. Sigue de inmediato el protocolo de [SECURITY.md](SECURITY.md).

---

## ✨ Propuesta de Nuevas Funcionalidades

Si deseas proponer un cambio arquitectónico o una nueva funcionalidad relevante:
1. Abre un issue utilizando la plantilla **Feature Request**.
2. Explica la necesidad, el caso de uso y el beneficio concreto para los usuarios y la institución.
3. Espera la retroalimentación de los mantenedores antes de invertir tiempo considerable en la implementación.

---

## 🚀 Ciclo de Vida de un Pull Request (PR)

1. **Sincroniza tu rama** con los últimos cambios de la rama base antes de subir tus commits:
   ```bash
   git fetch origin
   git rebase origin/main # o origin/develop
   ```
2. **Ejecuta las pruebas locales y el linter**: Asegúrate de que el código compila sin errores y no rompe ninguna prueba existente.
3. **Publica tu rama**:
   ```bash
   git push origin feature/mi-funcionalidad
   ```
4. **Abre el Pull Request en GitHub**:
   * Utiliza la plantilla predeterminada de PR (`.github/pull_request_template.md`).
   * Asocia el issue relacionado (`Closes #numero_issue`).
   * Describe de forma detallada qué cambios se han introducido y por qué.
   * Solicita la revisión de al menos un mantenedor del proyecto.

---

## ✅ Criterios de Aceptación (Definition of Done)

Para que un PR sea aceptado y fusionado (*merge*):
* [ ] Cumple con las guías de estilo de código y pasa el linter sin advertencias críticas.
* [ ] Las pruebas automatizadas (unitarias/integración) pasan exitosamente en el pipeline de CI.
* [ ] No introduce regresiones ni rompe funcionalidades existentes.
* [ ] Se han actualizado los documentos pertinentes (`README.md`, `docs/`, `CHANGELOG.md` si aplica).
* [ ] Al menos una revisión y aprobación por parte de los mantenedores o líderes de módulo.
