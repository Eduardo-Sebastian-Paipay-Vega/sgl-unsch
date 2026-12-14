# SGL-UNSCH — Reglas de Dependencias y Límites Arquitectónicos

**Identificador:** SGL-UNSCH-DEP-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  

---

## 1. Principio Fundamental de Dependencias (`ADR-006`)

Se aplica el **Principio de Inversión de Dependencias (DIP)** y la **Arquitectura Limpia/Hexagonal Multi-Modular** en paquetes portables (`packages/<modulo>-core` + `packages/core-kernel`):

> **Regla de Oro Multi-Modular:** Las dependencias del código fuente solo pueden apuntar hacia adentro, hacia el dominio y los contratos (`packages/contracts` y `packages/core-kernel`). Ningún paquete `packages/<modulo>-core` puede importar otro `packages/<otro-modulo>-core` ni depender de `@nestjs/*`, `ioredis`, `sharp`, `express` o APIs Node-only (forzado por ESLint en CI). La comunicación entre dominios ocurre exclusivamente mediante contratos públicos o eventos asíncronos (Transactional Outbox + Cloudflare Queues).

```
       ┌─────────────────────────────────────────────────────────┐
       │                   CAPA DE PRESENTACIÓN                  │
       │       (NestJS Controllers, OpenAPI DTOs, WebSockets)    │
       └────────────────────────────┬────────────────────────────┘
                                    │ consume
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                    CAPA DE APLICACIÓN                   │
       │        (Casos de Uso, Orquestadores de Negocio)         │
       └────────────────────────────┬────────────────────────────┘
                                    │ orquesta
                                    ▼
       ┌─────────────────────────────────────────────────────────┐
       │                      CAPA DE DOMINIO                    │
       │     (Entidades, Objetos de Valor, Puertos/Interfaces)   │
       └────────────────────────────▲────────────────────────────┘
                                    │ implementa (DIP)
       ┌────────────────────────────┴────────────────────────────┐
       │                 CAPA DE INFRAESTRUCTURA                 │
       │    (PostgreSQL 16 Repositorios, Redis, BullMQ, FS)      │
       └─────────────────────────────────────────────────────────┘
```

---

## 2. Grafo de Dependencias entre Módulos de Dominio

Para evitar acoplamientos circulares y dependencias descontroladas:

```
                      ┌──────────────────────┐
                      │    packages/contracts│
                      │  (Tipos, Enums, DTOs)│
                      └──────────▲───────────┘
                                 │
         ┌───────────────────────┼───────────────────────┐
         │                       │                       │
┌────────┴────────┐     ┌────────┴────────┐     ┌────────┴────────┐
│   M1: identity  │     │   M5: integrity │     │   M2: assets    │
│(Usuarios, Roles)│     │(Auditoría, Idem)│     │(Inventario, QR) │
└────────▲────────┘     └────────▲────────┘     └────────▲────────┘
         │                       │                       │
         ├───────────────────────┼───────────────────────┤
         │                       │                       │
┌────────┴────────┐              │              ┌────────┴────────┐
│   M3: support   │──────────────┼─────────────▶│   M6: academic  │
│(Mantenim., SST) │              │              │(Puestos, Clases)│
└────────▲────────┘              │              └────────▲────────┘
         │                       │                       │
         └───────────────────────┴───────────────────────┘
                                 │
                        ┌────────┴────────┐
                        │  M4: analytics  │
                        │(Dashboards/KPIs)│
                        └─────────────────┘
```

---

## 3. Reglas Estrictas de Importación y Dependencia

1. **Prohibición de Ciclos:** Ningún módulo puede importar directa o indirectamente módulos que dependan de él.
   * `identity` NUNCA importa `assets`, `support`, `academic` ni `analytics`.
   * `assets` NUNCA importa `support`, `academic` ni `analytics`.
   * `support` puede consultar `assets` mediante interfaces de solo lectura (`IAssetLookupService`).
   * `academic` puede consultar `assets` para verificar operatividad técnica de los puestos.
   * `analytics` es exclusivamente consumidor (hoja del árbol de dependencias).
2. **Acceso a Base de Datos:**
   * Cada módulo en el backend NestJS tiene repositorios que únicamente mutan sus tablas designadas.
   * Si `support` necesita cambiar el estado de un activo a `EN_MANTENIMIENTO`, invoca el caso de uso expuesto por `assets` (o emite un evento de dominio transaccional), nunca realiza un `UPDATE activos SET condicion = ...` directo desde el repositorio de soporte.
3. **Contratos Compartidos (`packages/contracts`):**
   * Es la única fuente de verdad para DTOs, enumeraciones y tipos comunes compartidos entre Frontend y Backend.
   * NUNCA contiene dependencias de NestJS, Next.js, Node.js nativo (fs, path) ni del cliente de base de datos.
4. **Frontera Frontend / Backend:**
   * El frontend Next.js consume el backend exclusivamente a través de HTTP REST / WSS sobre contratos definidos.
   * Queda terminantemente prohibido importar código del backend (`apps/api`) dentro del frontend (`apps/web`).
