# SGL-UNSCH — Arquitectura Frontend Institucional

**Identificador:** SGL-UNSCH-FE-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Tecnología Base:** Next.js 15 (React 19, App Router, TypeScript 5.7+), Tailwind CSS v3/v4, PrimeReact 10.9.9 (`unsch-lara`), Lucide React.  

---

## 1. Principios de Diseño Frontend

1. **Feature-Based Architecture (Orientada a Características):**
   * El código específico de cada módulo de dominio reside en `apps/web/src/modules/[modulo]/`.
   * Los archivos en `apps/web/src/app/` actúan exclusivamente como orquestadores de enrutamiento y layouts de Next.js, delegando la presentación y lógica a los componentes de módulo.
2. **Identidad Visual y Tokens Institucionales de la UNSCH:**
   * **Verde Botella UNSCH:** `#00482B` (Primario para encabezados, barras de navegación y botones de acción principal).
   * **Azul Institucional UNSCH:** `#002855` (Secundario para tarjetas de métricas, estados activos e insignias).
   * **Dorado Académico:** `#D4AF37` (Acento para reconocimientos, acreditaciones ICACIT/SUNEDU y alertas prioritarias).
   * **Semáforo CNEB/Técnico:** Operativo (`#2E7D32`), Observado/Preventivo (`#ED6C02`), Crítico/Falla (`#D32F2F`).
3. **Optimización y Cero FOUC:**
   * Componentes de servidor (RSC) por defecto para datos institucionales estáticos y pre-renderizado.
   * Directiva `'use client'` restringida exclusivamente a elementos interactivos (escáner QR de cámara, formularios con validación, planos interactivos 2D de laboratorios).
4. **PWA y Soporte Móvil Responsivo:**
   * Diseñado para operar en pantallas táctiles de tabletas de laboratorio y teléfonos inteligentes de estudiantes y técnicos durante revisiones en sala.

---

## 2. Organización Estructural de Directorios (`apps/web`)

```
apps/web/
├── public/                      # Logos oficiales UNSCH, favicon, manifest PWA
├── src/
│   ├── app/                     # App Router de Next.js 15
│   │   ├── (auth)/              # Grupo de autenticación
│   │   │   ├── login/page.tsx   # Login institucional @unsch.edu.pe
│   │   │   └── layout.tsx       # Layout centrado institucional
│   │   ├── (dashboard)/         # Rutas protegidas por sesión
│   │   │   ├── layout.tsx       # Sidebar, Topbar con perfil y notificaciones
│   │   │   ├── page.tsx         # Dashboard principal según rol
│   │   │   ├── laboratorios/    # Gestión de salas y puestos de trabajo
│   │   │   ├── activos/         # Inventario, fichas técnicas y códigos QR
│   │   │   ├── incidencias/     # Mesa de ayuda y tickets OTIC
│   │   │   ├── sst/             # Protocolos de bioseguridad y EPP
│   │   │   └── analitica/       # Dashboards de disponibilidad y TCO
│   │   ├── (public)/            # Rutas públicas (sin credenciales)
│   │   │   ├── scan/page.tsx    # Consulta de ficha técnica segura vía QR
│   │   │   └── reportar/page.tsx# Reporte guiado de averías para alumnos
│   │   ├── api/health/route.ts  # Health check endpoint frontend
│   │   ├── layout.tsx           # Layout raíz: fuentes, providers PrimeReact
│   │   ├── globals.css          # Tokens CSS variables, clases institucionales
│   │   └── page.tsx             # Redirección inteligente / Landing institucional
│   ├── modules/                 # Lógica de negocio por características (Feature-First)
│   │   ├── identity/            # Componentes de login, permisos y perfil
│   │   ├── assets/              # Listados, tarjetas de hardware, visor de QR
│   │   ├── support/             # Formularios de tickets, timeline de mantenimiento
│   │   ├── academic/            # Grilla 2D de puestos de laboratorio, asistencia
│   │   └── analytics/           # Gráficos de disponibilidad, indicadores MTBF
│   └── shared/                  # Código transversal reutilizable
│       ├── api/                 # Cliente HTTP centralizado (fetch tipado)
│       ├── components/          # Botones, tablas, modales y breadcrumbs
│       ├── hooks/               # Custom hooks (useAuth, useDebounce)
│       └── utils/               # Formateadores de fecha local (Perú), moneda (PEN)
├── next.config.ts               # Configuración Next.js 15 (standalone output)
├── tailwind.config.ts           # Configuración de colores y tokens UNSCH
├── tsconfig.json                # TypeScript estricto
└── package.json
```

---

## 3. Cliente HTTP y Comunicación con la API

Toda interacción con la API REST (`apps/api`) se canaliza mediante un cliente unificado tipado en `src/shared/api/client.ts`:

* **Base URL:** Extraída de `NEXT_PUBLIC_API_URL` (por defecto `http://localhost:3001/api/v1`).
* **Seguridad de Tokens:** Soporta cookies `HttpOnly` para autenticación web principal y encabezado `Authorization: Bearer <token>` cuando aplique.
* **Manejo Centralizado de Errores:** Convierte respuestas con formato de error estándar `ApiErrorResponse` (definido en `packages/contracts`) en excepciones manejables con mensajes comprensibles para el usuario.
* **Idempotencia:** Inyecta automáticamente la cabecera `Idempotency-Key` en operaciones críticas (traslados, bajas, cierres de ticket) para evitar duplicación ante reintentos de red.

---

## 4. Guía para Agregar una Nueva Pantalla/Módulo Frontend

1. **Definir Contratos:** Importar los DTOs y tipos desde `@sgl-unsch/contracts`.
2. **Crear Componente de Característica:** Ubicar la vista y componentes específicos en `src/modules/[modulo]/components/`.
3. **Declarar Ruta en App Router:** Crear la carpeta en `src/app/(dashboard)/[ruta]/page.tsx`.
4. **Verificar Renderizado y Accesibilidad:**
   * Asegurar etiquetas semánticas HTML5 (`<main>`, `<header>`, `<nav>`).
   * Cumplir con contraste de color W3C WCAG 2.2 AA sobre los fondos institucionales.
   * Ejecutar `pnpm --filter @sgl-unsch/web lint` y validar cero errores de compilación.
