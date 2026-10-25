# ADR-001: Selección del Stack Visual Principal (PrimeReact + Tailwind CSS + Lucide React)

**Estado:** APROBADO  
**Fecha:** 25 de octubre de 2026  
**Decisores:** Principal Software Architect, Staff Full Stack Engineer, Dirección del Proyecto  
**Alcance:** Frontend Web (`apps/web`), Sistema de Diseño y Personalización Institucional  

---

## 1. Contexto

El Sistema de Gestión de Laboratorios (**SGL**) está concebido como una plataforma de software de grado universitario orientada a la administración de activos TI, instrumental científico y continuidad operativa de laboratorios. Su objetivo definitivo es convertirse en un producto de software configurable y comercializable, capaz de desplegarse en distintas universidades (iniciando con la **Universidad Nacional de San Cristóbal de Huamanga - UNSCH** como institución de referencia inicial) sin requerir bifurcaciones de código fuente (*code forks*) para cada cliente institucional.

Se requería definir formalmente la biblioteca de componentes y el sistema de estilos para la capa de presentación web ([`apps/web`](file:///c:/2026%20-%202/sgl-unsch/sgl-unsch/apps/web)) construida sobre **Next.js 15 (React 19, App Router)**.

---

## 2. Alternativas Evaluadas

### Alternativa A: Ant Design (`antd` v5)
* **Ventajas:**
  * Catálogo empresarial maduro con estándares de diseño corporativo estrictos.
  * Formulario y componentes de entrada de alta cohesión.
* **Desventajas:**
  * Requiere capas adicionales de registro de estilos en servidor (`@ant-design/nextjs-registry`) para evitar parpadeos de estilo sin formato (*Flash of Unstyled Content - FOUC*) en Next.js App Router.
  * Su estética por defecto está muy arraigada al diseño corporativo de Alibaba (azul corporativo rígido), haciendo más compleja la adaptación a identidades visuales universitarias diversas mediante clases utilitarias estándar.
  * Soporte de React 19 en fases tempranas de compatibilidad.

### Alternativa B: PrimeReact 10.9.9 + Tailwind CSS + Lucide React (Seleccionada)
* **Ventajas:**
  * **Especialización en Datos Complejos:** El componente `DataTable` de PrimeReact es el estándar líder para tablas densas con ordenamiento multinivel, filtrado por columna, paginación en servidor, filas expandibles y exportación nativa a Excel/PDF.
  * **Coexistencia Óptima con Tailwind CSS:** PrimeReact soporta desacoplamiento de estilos y adaptación fluida a variables CSS personalizadas (`CSS Custom Properties`).
  * **Gobernanza y Reglas de Repositorio:** El repositorio ya cuenta con directivas de calidad consolidadas bajo el protocolo *PrimeReact Guardian* en [`AGENTS.md`](file:///c:/2026%20-%202/sgl-unsch/sgl-unsch/AGENTS.md).
  * **Iconografía Ligera:** `lucide-react` ofrece más de 1,000 iconos SVG semánticos, tree-shakeable y sin impacto en el bundle inicial.

### Alternativa C: Componentes Headless (Radix UI / Shadcn UI exclusivo desde cero)
* **Ventajas:** Control absoluto del DOM y cero dependencias de estilos externas.
* **Desventajas:** Requiere reimplementar desde cero componentes de alta complejidad como tablas con filtros combinados, exportación masiva y calendarios de reservas, elevando drásticamente el costo de desarrollo y mantenimiento.

---

## 3. Decisión

**Se aprueba mantener de forma estricta y exclusiva el stack visual compuesto por:**
1. **PrimeReact (v10.9.9)** como biblioteca principal de componentes de UI y tablas de datos.
2. **Tailwind CSS (v3/v4)** para layouts, diseño responsivo, espaciados y tokens de diseño utilitarios.
3. **Lucide React** para iconografía institucional.
4. **Prohibición de coexistencia con Ant Design:** No se instalará `antd` ni se mezclarán componentes de ambas librerías en el frontend para evitar duplicación de bundles, conflictos en el DOM y degradación de la experiencia de usuario.
5. **Arquitectura de Marca Blanca (White-labeling):** Ningún color institucional ni nombre universitario se quemará como constante rígida en componentes de negocio. Se implementa una capa de configuración institucional (`brand`) con variables CSS dinámicas donde la **UNSCH** es la configuración predeterminada inicial.

---

## 4. Justificación

1. **Rendimiento y Ergonomía en Laboratorios:** La gestión de laboratorios universitarios demanda pantallas con alta densidad de datos (inventario de cientos de bienes, cuadrícula 2D de puestos, fichas técnicas y kardex de insumos). PrimeReact sobresale en este tipo de aplicaciones frente a alternativas generalistas.
2. **Capacidad Comercial y Multi-Universidad:** La separación entre la lógica de componentes (PrimeReact) y el sistema de variables CSS (Tailwind) permite cambiar el logotipo, colores y nombre de la universidad cliente en segundos mediante configuración externa (variables de entorno o base de datos), sin alterar una sola línea de código fuente.
3. **Estabilidad Técnica:** El proyecto ya compila de forma standalone sin errores con Next.js 15.5 y React 19 utilizando esta combinación.

---

## 5. Consecuencias

### Positivas:
* Base de código homogénea con un único paradigma de componentes interactivos.
* Tamaño del bundle optimizado (menos de 106 KB First Load JS compartido en Next.js).
* Capacidad de comercialización e instalación rápida en universidades públicas o privadas peruanas e internacionales.
* Cumplimiento estricto de las directivas de squad y linter de arquitectura.

### Negativas / Mitigaciones:
* **Dependencia de la versión de PrimeReact:** La versión 10.9.9 debe mantenerse estable. Toda actualización futura a PrimeReact v11 deberá someterse a una auditoría técnica previa de compatibilidad con React 19 antes de aplicarse.
* **Disciplina de Estilos:** Se deben evitar clases CSS ad-hoc no estandarizadas, canalizando todo el diseño a través de las variables `--brand-*` y tokens de Tailwind.

---

## 6. Criterios para Reconsiderar esta Decisión

Esta decisión únicamente será revisada si:
1. PrimeReact discontinúa el soporte para versiones modernas de React y Next.js App Router.
2. Una necesidad funcional crítica no pueda ser satisfecha por PrimeReact ni mediante extensiones limpias de Tailwind CSS.
3. Se apruebe formalmente una migración tecnológica completa de toda la plataforma a un framework alternativo previa evaluación de impacto técnico y económico.
