# Matriz de Compatibilidad con Cloudflare (`CLOUDFLARE_COMPATIBILITY.md`)

> **Estado:** **PROPUESTA** — evaluación técnica frente a la documentación vigente de Cloudflare y el estado real del código (`dev` @ `45bb790`).
> **Fecha:** 2026-12-06

---

## 1. Matriz de compatibilidad componente por componente

| Componente actual en SGL-UNSCH | Servicio Cloudflare evaluado | Veredicto | Riesgo | Notas técnicas verificadas |
|---|---|---|---|---|
| **Next.js `15.1.6` (`output: 'standalone'`)** + PrimeReact `10.9.9` + Tailwind | **Cloudflare Workers** (`vinext` / OpenNext) o **Edge CDN/WAF** delante del contenedor | **Condicional (validar)** | Medio | `apps/web` usa `middleware.ts` (cookie `sgl_sid`), `next/image` y `rewrites`, sin `'use server'` ni `generateStaticParams`. `vinext` (reimplementación sobre Vite) está en evolución y requiere correr su comprobación de compatibilidad (`migrate-to-vinext`) antes de abandonar el contenedor `standalone`. |
| **NestJS `10.4.15`** (`@nestjs/platform-express`, `helmet`, `nestjs-pino`, `reflect-metadata`) | **Cloudflare Workers** (`nodejs_compat`) | **No apto tal cual** | **Alto** | Workers impone **128 MB de memoria por isolate V8** y no implementa todo Node.js. Migrar el monolito completo Express/NestJS sin prueba de arranque, tamaño de bundle y dependencias rompe el principio de no reescribir por moda. Conviene mantener NestJS en Node.js y migrar solo funciones/consumidores pequeños si aportan valor. |
| **PostgreSQL 16 + Kysely `0.28.20` + `pg` `8.23.1`** (37 tablas) | **PostgreSQL + Cloudflare Hyperdrive** (+ Tunnel si es privado) | **Compatible** | Medio (red) | Hyperdrive soporta `Kysely` (`PostgresDialect`) y `pg` (recomendado `max: 5` en el `Pool` por isolate) con pooling global. **No** requiere migrar a D1 (D1 procesa escrituras secuencialmente por base y tiene límite de 10 GB). Requiere conectividad de red autorizada por OTIC (p. ej. `cloudflared` Tunnel). |
| **Redis 7 (`ioredis`)**: sesiones `sess:{sid}`, índice `user_sessions:{id}`, contadores `incrWithTtl` | **Workers KV** | **Incompatible para sesiones/contadores** | **Alto** | KV es eventualmente consistente y tiene límites de escritura por clave. Reemplazar `sess:{sid}` por KV rompería la revocación inmediata de sesión (`RF-001`, `RNF-FIA-04`) y los bloqueos por intentos fallidos. |
| **Redis 7 (`ioredis`)**: caché de catálogos (`RNF-REN-10`, TTL ≤ 60 s) | **Workers KV / Cache API** | **Compatible** | Bajo | Adecuado solo para lecturas frecuentes con tolerancia a consistencia eventual (catálogos, parámetros públicos). |
| **Idempotencia (`idempotencia_operaciones` + Redis)** | **PostgreSQL + Workers / Queues** | **Compatible** | Bajo | El modo `'durable'` ya persiste en PostgreSQL; se alinea con la entrega *at-least-once* de Queues. |
| **Colas asíncronas (`RNF-FIA-02`, `RF-044`)** *(aún sin BullMQ en `package.json`)* | **Cloudflare Queues** | **Compatible (recomendado)** | Bajo | Al no estar implementado aún BullMQ, puede adoptarse Queues sin reescritura. Entrega **at-least-once** por defecto: exige consumidores idempotentes (`ack()` individual por mensaje). |
| **Tiempo real (`RF-036`, `RNF-REN-07`)** *(aún sin WS en `package.json`)* | **Durable Objects + WebSocket Hibernation API** | **Compatible (recomendado)** | Bajo | Nivel de importancia **Normal** (dashboards/notificaciones ocasionales). Hibernación evita consumo en memoria cuando no hay eventos. Debe particionarse por ámbito (p. ej. por `laboratorio_id`), nunca un único DO global. |
| **Adjuntos y evidencias (`RF-020`, `RF-080`, `RF-087`)** *(aún sin storage)* | **Cloudflare R2** | **Compatible (recomendado)** | Bajo | Almacenamiento de objetos sin costo de *egress*; el backend emite URLs firmadas o valida tamaño/MIME (`RNF-SEG-04`). |
| **Protección perimetral y QR público (`RF-047`)** | **Cloudflare DNS + CDN + WAF + Rate Limiting + Tunnel** | **Compatible (inmediato)** | Bajo | Protege el endpoint público `/qr/[codigo]` (límite 60 req/min/IP) y oculta la IP del servidor OTIC sin tocar código de aplicación. |

---

## 2. Límites de plataforma a respetar en el diseño

| Servicio | Límite o restricción clave | Impacto en SGL-UNSCH |
|---|---|---|
| **Workers** | `128 MB` RAM por isolate; plan Free `10 ms` CPU, plan Paid hasta `5 min` CPU por invocación | Exportaciones masivas (`RF-035`, `10.000` filas) deben usar **Web Streams** o procesarse asíncronamente en el backend/Queues para no agotar memoria. |
| **D1** | `10 GB` por base, ejecución secuencial de consultas | No se usa para el núcleo transaccional de 37 tablas; se mantiene PostgreSQL 16. |
| **Queues** | Entrega *at-least-once* | Todo consumidor (`RF-044` notificaciones, `RF-028` alertas) debe verificar clave de idempotencia antes de ejecutar efectos secundarios. |
| **Durable Objects** | Un solo hilo lógico por instancia de objeto | Particionar por `laboratorio_id` o sala temática para que un laboratorio con alta actividad no bloquee a los demás. |
| **Workers KV** | Consistencia eventual en propagación global | Prohibido para revocación de sesiones (`sess:{sid}`), control de vacantes/asientos (`RF-054`, `RF-083`) o contadores de fuerza bruta. |

---

## 3. Conclusión de compatibilidad

1. **Integrable progresivamente sin romper el MVP:** Cloudflare aporta valor inmediato en la capa perimetral (DNS, WAF, CDN, Tunnel) y en las tres capacidades que **aún no tienen código en `apps/api`** (Queues, R2 y Durable Objects para WebSockets).
2. **No migrar a ciegas:** NestJS 10 no debe forzarse dentro de Workers ni Redis debe sustituirse por KV para sesiones. PostgreSQL 16 + Kysely se conserva como fuente de verdad transaccional.
