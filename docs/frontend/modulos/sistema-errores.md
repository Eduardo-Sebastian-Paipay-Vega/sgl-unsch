# Especificación de Pantallas — Módulo: sistema-errores

Proyecto: **sgl-unsch** · Stack: `Next.js 15 (React 19, TypeScript 5.7)` (PrimeReact 10.9.9 (styled, tema unsch-lara.css)) · Pantallas: **13**.

---

## SCR-038 — Estado del Sistema: Solicitud Inválida (Bad Request) (`/400`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/400` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Presentar error de validación de parámetros o payload con botón para retornar al dashboard.
1. El usuario o el sistema redirige a /400 ante una condición HTTP 400.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-039 — Estado del Sistema: Sesión Expirada o No Autenticado (Unauthorized) (`/401`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/401` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Capturar el returnUrl y redirigir limpiamente a la pantalla de login institucional.
1. El usuario o el sistema redirige a /401 ante una condición HTTP 401.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-040 — Estado del Sistema: Acceso Restringido por RBAC o Ámbito (Forbidden) (`/403`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/403` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Informar que el usuario carece de permisos para el recurso o sala sin cerrar su sesión activa.
1. El usuario o el sistema redirige a /403 ante una condición HTTP 403.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-041 — Estado del Sistema: Recurso o Ruta No Encontrada (Not Found) (`/404`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/404` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Notificar que la URL no existe en el sistema, ofreciendo volver al inicio.
1. El usuario o el sistema redirige a /404 ante una condición HTTP 404.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-042 — Estado del Sistema: Demasiadas Solicitudes (Rate Limit Exceeded) (`/429`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/429` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Manejar exceso de peticiones con cuenta regresiva en segundos basada en retryAfter.
1. El usuario o el sistema redirige a /429 ante una condición HTTP 429.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-043 — Estado del Sistema: Error Interno del Servidor (Internal Server Error) (`/500`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/500` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Capturar fallos inesperados de servidor mostrando traceId único para soporte OTIC sin stack trace.
1. El usuario o el sistema redirige a /500 ante una condición HTTP 500.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-044 — Estado del Sistema: Error Interno del Servidor (Ruta Canónica /error/500) (`/error/500`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/error/500` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Destino directo para captura global de excepciones del servidor con traceId.
1. El usuario o el sistema redirige a /error/500 ante una condición HTTP 500.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-045 — Estado del Sistema: Puerta de Enlace Incorrecta (Bad Gateway) (`/502`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/502` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Notificar que el proxy inverso (Nginx) no puede conectar con la API de NestJS.
1. El usuario o el sistema redirige a /502 ante una condición HTTP 502.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-046 — Estado del Sistema: Servicio No Disponible (Service Unavailable) (`/503`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/503` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Informar que el servicio está temporalmente inactivo con redirección hacia /mantenimiento.
1. El usuario o el sistema redirige a /503 ante una condición HTTP 503.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-047 — Estado del Sistema: Mantenimiento Programado del Sistema (`/mantenimiento`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/mantenimiento` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Muestra ventana de mantenimiento institucional de servidores con hora estimada de retorno (ETA).
1. El usuario o el sistema redirige a /mantenimiento ante una condición HTTP 503.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-048 — Estado del Sistema: Tiempo de Espera Agotado (Gateway Timeout) (`/504`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/504` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Notificar que la base de datos o microservicio tardó demasiado en responder con botón de reintento.
1. El usuario o el sistema redirige a /504 ante una condición HTTP 504.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-049 — Estado del Sistema: Sin Conexión de Red (Offline Fallback) (`/offline`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/offline` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Detectar pérdida de conectividad a internet informando al usuario y pausando peticiones.
1. El usuario o el sistema redirige a /offline ante una condición HTTP OFFLINE.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---

## SCR-050 — Estado del Sistema: Catálogo de Demostración de Estados del Sistema (`/estados-sistema`)

### 1. Trazabilidad y Acceso
- **Ruta URL:** `/estados-sistema` · **Grupo:** `system` · **Estado:** `SPEC` · **Datos:** `FRONTEND_FIRST_STUB`
- **Requisitos Funcionales (RF):** Por asignar
- **Casos de Uso (CU):** Por asignar
- **Roles RBAC:** publico

### 2. Propósito y Flujo de Usuario
- **Propósito:** Página de auditoría visual interna para verificar todos los estados y animaciones SVG del sistema.
1. El usuario o el sistema redirige a /estados-sistema ante una condición HTTP DEMO.
2. Visualiza ilustración SVG tokenizada y mensaje claro en lenguaje no técnico.
3. Si aplica, visualiza el traceId institucional de correlación para soporte OTIC.
4. Presiona el botón de acción contextual para volver al inicio, reintentar o iniciar sesión.

### 3. Propuesta de Layout y Componentes
- **Layout:** SystemStateCenteredLayout (Tarjeta centrada con animación SVG institucional y cero sidebar)
- Ilustración vectorial animada SVG tokenizada institucional (apps/web/src/shared/system-states/)
- Encabezado de estado y código de error en tipografía Outfit (PrimeReact Divider, Card)
- Identificador de correlación traceId copiable al portapapeles (PrimeReact Tag, Button)
- Botones de acción primaria y secundaria (Reintentar, Ir al Inicio) (PrimeReact Button)

### 4. Campos / Columnas y Validaciones
| Campo | Tipo | Obligatorio | Validación | Origen |
| :--- | :---: | :---: | :--- | :--- |
| `traceId` | string | No | UUIDv4 de correlación de error | query_o_cabecera |
| `returnUrl` | string | No | URL de retorno segura | query |
| `retryAfter` | number | No | Segundos para reintento automático | query |

### 5. Estados UI y Responsividad
- **Loading:** Renderizado instantáneo sin llamada a APIs externas
- **Empty:** No aplica
- **Error:** Autocontenido: no genera errores recursivos
- **Móvil (<768px):** Totalmente centrado y adaptado para pantallas desde 320px de ancho

### 6. Contrato Frontend-First y Criterios de Aceptación
- **Endpoints previstos:** Definir desde routes-map.json
- [ ] Utiliza animaciones SVG con CSS tokenizado sin dependencias externas pesadas.
- [ ] Soporta modo oscuro y respeta la preferencia del sistema prefers-reduced-motion.
- [ ] Muestra traceId con botón para copiar al portapapeles en errores 500 y 504.
- [ ] No expone jamás stack traces, consultas SQL ni información interna de servidores.

---
