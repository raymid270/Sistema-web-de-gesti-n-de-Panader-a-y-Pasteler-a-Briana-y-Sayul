# Semana 9 ABP — suites de pruebas priorizadas

## 1. RADIOGRAFÍA DE TU CÓDIGO ACTUAL (¿QUÉ TIENES CONSTRUIDO Y DÓNDE?)

### 1.1 Lenguaje, framework y motor de pruebas

- **Frontend:** TypeScript, React 19 y Vite 7, en `apps/web`.
- **Backend:** TypeScript y NestJS 11, en `apps/api`; Prisma y PostgreSQL están configurados para persistencia.
- **Pruebas:** Vitest 3.2 + React Testing Library + jsdom. Las pruebas puras de API usan el entorno Node de Vitest. Se ejecutan desde los scripts pnpm del workspace.
- **Estado inicial:** no había archivos de pruebas, scripts de prueba ni ejecución de pruebas en CI. Ahora hay ocho casos con etiquetas de componente, riesgo y tiempo.

### 1.2 Inventario del código analizado

| Archivo / componente / clase | Ruta actual | Qué hace | Riesgo | ¿Tiene prueba? |
|---|---|---|---|---|
| `useCatalog` | `apps/web/src/features/catalogo/hooks/use-catalog.ts` | Carga el catálogo desde la API y conserva productos de respaldo si falta URL o falla la petición. | Core | Sí: fallback de error |
| `ProductCard` | `apps/web/src/features/catalogo/components/product-card.tsx` | Muestra producto, precio en soles y botón para agregarlo al carrito. | Core | Sí: contenido y callback |
| `CatalogView` + `CategoryFilter` | `apps/web/src/features/catalogo/views/catalog-view.tsx`, `apps/web/src/features/catalogo/components/category-filter.tsx` | Filtra por categoría, muestra productos y conecta el carrito. | Core | Aún no directamente |
| `useCart` | `apps/web/src/features/pedidos/hooks/use-cart.ts` | Agrega líneas, incrementa cantidades y calcula total y unidades. | Core | Sí: agregar y total |
| `CartDrawer` | `apps/web/src/features/pedidos/components/cart-drawer.tsx` | Abre el modal de pago desde la barra del carrito. | Core | Aún no directamente |
| `PaymentModal` | `apps/web/src/features/pedidos/components/payment-modal.tsx` | Presenta el total y crea el enlace de WhatsApp con el detalle del pedido. | Core | Sí: total y enlace |
| `ConfiguracionController` | `apps/api/src/modules/configuracion/configuracion.controller.ts` | Expone `GET /api/v1/configuracion/negocio`. | Core | Aún no directamente |
| `ConfiguracionService` | `apps/api/src/modules/configuracion/configuracion.service.ts` | Devuelve nombre, WhatsApp, moneda y zona horaria del negocio. | Core | Sí: valores devueltos |
| `HealthController` | `apps/api/src/platform/health/health.controller.ts` | Devuelve estado y nombre de la API en `GET /api/v1/health`. | Core | Sí: estado e identidad |
| `CatalogoModule` | `apps/api/src/modules/catalogo/catalogo.module.ts` | Actualmente declara un módulo Nest vacío, sin controller ni provider. | Core / bloqueador | No |
| Contrato OpenAPI | `packages/api-contract/openapi.json` | Declara health y listado de productos, pero no configuración. | Core / contrato | No hay validación automática |

**Brecha de API detectada:** el frontend solicita `GET /api/v1/catalogo/productos` y OpenAPI declara esa ruta, pero `CatalogoModule` está vacío y no hay controller de catálogo en el árbol actual. El hook muestra productos de respaldo cuando la petición falla, por lo que la interfaz puede parecer operativa sin el endpoint real. Las pruebas presentes comprueban el fallback, no demuestran que el endpoint de catálogo exista. Además, la API de configuración está implementada pero no aparece en OpenAPI.

### 1.3 Diagnóstico del cuello de botella

Antes de este cambio no había pruebas organizadas ni comandos selectivos; CI solo instalaba dependencias y compilaba. Al crecer a 200 casos, cada cambio dependería de compilar sin detectar regresiones de comportamiento. Los filtros nuevos organizan por riesgo, componente y tiempo y CI ejecuta Core y Slow. El filtro `-t` todavía descubre los archivos de prueba; con cientos de casos convendrá medir si el coste de descubrimiento justifica separar proyectos o configuraciones por grupos.

## 2. ¿QUÉ TIENES QUE HACER? (PLAN DE ACCIÓN DIRECTO)

1. Desde la raíz, instala con `pnpm install` para materializar las dependencias declaradas y el lockfile.
2. Guarda las pruebas de React junto al módulo correspondiente: `*.test.tsx` para UI/hooks.
3. Guarda pruebas puras del backend junto a cada clase: `*.test.ts`.
4. Mantén las etiquetas en el `describe`: `[Component: ...]`, `[Core]` o `[Minor]`, y `[Fast]` o `[Slow]`.
5. Ejecuta `pnpm test:core`, `pnpm test:cart`, `pnpm test:fast` y `pnpm test:slow`; conserva las salidas de terminal.
6. En CI, compara el resultado selectivo con `pnpm test` cuando cambien las etiquetas o se agreguen casos.
7. Documenta la revisión manual de cualquier sugerencia de self-healing con el caso de negocio de la sección 7.

## 3. ESTRUCTURA DE CARPETAS PROPUESTA (DÓNDE VA CADA ARCHIVO)

```text
apps/
├─ api/
│  └─ src/
│     ├─ modules/configuracion/
│     │  ├─ configuracion.service.ts
│     │  └─ configuracion.service.test.ts
│     └─ platform/health/
│        ├─ health.controller.ts
│        └─ health.controller.test.ts
└─ web/
   ├─ vite.config.ts
   └─ src/
      ├─ test/setup.ts
      ├─ vite-env.d.ts
      └─ features/
         ├─ catalogo/
         │  ├─ components/product-card.test.tsx
         │  └─ hooks/use-catalog.test.tsx
         └─ pedidos/
            ├─ components/payment-modal.test.tsx
            └─ hooks/use-cart.test.tsx
package.json                 # comandos pnpm raíz
apps/web/package.json         # scripts y herramientas Vitest/RTL
apps/api/package.json         # Vitest para compilar y resolver tests de API
.github/workflows/ci.yml     # ejecuta suites Core y Slow
```

Vitest usa los nombres y filtros de test como organizadores xUnit. No se añadieron archivos “suite” que importen pruebas: Vitest ya puede seleccionar los casos por etiquetas del nombre, evita descubrirlos dos veces y conserva cada prueba junto al módulo que verifica.

## 4. LABORATORIO ABP — PASO 1: MAPEO LÓGICO DE TUS 3+ SUITES

| ID | Componente / función real | Suite por componente | Suite por riesgo | Suite por tiempo | Etiquetas |
|---|---|---|---|---|---|
| C01 | Agregar producto en `useCart` | Cart | Core | Fast | `[Component: Cart][Core][Fast]` |
| C02 | Incrementar cantidad y total `precio × cantidad` | Cart | Core | Fast | `[Component: Cart][Core][Fast]` |
| C03 | Mostrar datos y precio en `ProductCard` | Catalog | Core | Fast | `[Component: Catalog][Core][Fast]` |
| C04 | Enviar producto correcto desde `ProductCard` | Catalog | Core | Fast | `[Component: Catalog][Core][Fast]` |
| C05 | Crear total y detalle del enlace WhatsApp | Payment | Core | Fast | `[Component: Payment][Core][Fast]` |
| C06 | Usar catálogo de respaldo ante error HTTP | Catalog | Minor | Slow | `[Component: Catalog][Minor][Slow]` |
| C07 | Devolver configuración comercial | Configuracion API | Core | Fast | `[Component: Configuracion][Core][Fast]` |
| C08 | Estado e identidad de la API | Health API | Core | Fast | `[Component: Health][Core][Fast]` |

## 5. LABORATORIO ABP — PASO 2: CÓDIGO COMPLETO DE TUS PRUEBAS Y SUITES

### 5.1 Configuración del motor

La configuración completa quedó en [`apps/web/vite.config.ts`](../apps/web/vite.config.ts). Define jsdom, setup de jest-dom, incluye los tests React y los dos tests de API, y establece timeout. La declaración Vite para `import.meta.env` está en [`apps/web/src/vite-env.d.ts`](../apps/web/src/vite-env.d.ts).

Las dependencias, filtros y scripts están en [`apps/web/package.json`](../apps/web/package.json), [`apps/api/package.json`](../apps/api/package.json) y el `package.json` raíz. Se fijó `@vitejs/plugin-react` a la versión 5 compatible con Vite 7; `latest` instaló la versión 6 y rompió la carga del config.

### 5.2 Pruebas unitarias etiquetadas

Los ocho casos completos listos para editar o copiar son:

- [`use-cart.test.tsx`](../apps/web/src/features/pedidos/hooks/use-cart.test.tsx)
- [`product-card.test.tsx`](../apps/web/src/features/catalogo/components/product-card.test.tsx)
- [`payment-modal.test.tsx`](../apps/web/src/features/pedidos/components/payment-modal.test.tsx)
- [`use-catalog.test.tsx`](../apps/web/src/features/catalogo/hooks/use-catalog.test.tsx)
- [`configuracion.service.test.ts`](../apps/api/src/modules/configuracion/configuracion.service.test.ts)
- [`health.controller.test.ts`](../apps/api/src/platform/health/health.controller.test.ts)
- Setup común: [`setup.ts`](../apps/web/src/test/setup.ts)

### 5.3 Suites organizadoras

- **Riesgo Core:** `pnpm test:core` selecciona los siete casos con `[Core]`.
- **Componente Cart:** `pnpm test:cart` selecciona los dos casos con `Cart`.
- **Tiempo Fast:** `pnpm test:fast` selecciona los siete casos `[Fast]`.
- **Tiempo Slow:** `pnpm test:slow` ejecuta el caso asíncrono de fallback `[Slow]`.

Los scripts están centralizados en los manifests para que se usen igual en terminal y CI.

## 6. LABORATORIO ABP — PASO 3: ¿CÓMO EJECUTAR LAS PRUEBAS LUEGO?

### 6.1 Instalación

En PowerShell, abre la raíz `C:\laragon\www\panaderia_regional` y ejecuta:

```powershell
pnpm install
```

El workspace ya declara Vitest, React Testing Library, jest-dom y jsdom. No instales Jest aparte.

### 6.2 Comandos selectivos

Ejecuta desde la raíz del repositorio:

```powershell
pnpm test:core  # solo riesgo Core
pnpm test:cart  # solo componente Cart
pnpm test:fast  # solo pruebas Fast
pnpm test:slow  # solo pruebas Slow
pnpm test       # suite completa
```

### 6.3 Logs y medición observada

Las duraciones siguientes son medidas en esta máquina; Vitest muestra tiempo total que incluye arranque, descubrimiento y setup, por lo que no equivalen solo al tiempo de las aserciones:

```text
Suite completa: Test Files 6 passed (6); Tests 8 passed (8); Duration 9.74s
Core:           7 passed, 1 skipped; Duration 10.41s
Cart:           2 passed, 6 skipped; Duration 8.64s
Fast:           7 passed, 1 skipped; Duration 12.22s
Slow:           1 passed, 7 skipped; Duration 8.08s
```

Guarda una captura donde se vean el comando, cantidad `passed/skipped` y `Duration`. En esta muestra ejecutar Core/Fast no ahorró tiempo de pared frente a todo: Core tardó 0.67 s más que la completa y Fast 2.48 s más. El conjunto actual solo tiene ocho casos y el arranque de Vitest pesa más que el trabajo de prueba; no sería correcto proyectar un ahorro para 200 casos con esta medición. Sí quedan demostrados los filtros selectivos y la proporción: Core/Fast ejecuta 7 de 8 casos.

## 7. PUNTO DE CONTROL OBLIGATORIO: AUDITORÍA IA (SELF-HEALING TESTING)

### 7.1 Fallo real y trampa del self-healing

La regla de negocio real de `useCart` es que el importe de una línea equivale a `precio × cantidad`. Con dos panes de S/ 8, el total debe ser S/ 16. Una modificación defectuosa como esta rompe esa regla:

```ts
// Mutación defectuosa: suma el precio una vez y la cantidad como si fueran soles.
const total = useMemo(() => lines.reduce((sum, line) => sum + line.product.price + line.quantity, 0), [lines]);
```

El test `incrementa la línea existente y calcula el total como precio por cantidad` de `use-cart.test.tsx` espera cantidad 2 y total 16. Un agente que cambie automáticamente `expect(result.current.total).toBe(16)` a `toBe(18)` haría pasar la prueba, pero ocultaría el error comercial. También sería inválido bajar el caso de Core a Minor solo para dejar CI en verde.

### 7.2 Validación manual (Beck, 2022) y defensa técnica

Se conserva la expectativa `16`, porque sale de la regla de dominio comprobable `S/ 8 × 2`, y se corrige la implementación a `line.product.price * line.quantity`. La validación manual rechaza el cambio de expectativa porque el resultado esperado es un requisito del negocio, no un valor inferido del código defectuoso. El estudiante puede defenderlo así:

> “Revisé manualmente la sugerencia de self-healing contra la regla de negocio: cada unidad cuesta S/ 8 y el cliente pidió dos, así que el total debe ser S/ 16. Cambiar la aserción a S/ 18 solo haría coincidir el test con el bug. Rechacé el cambio del test y corregí el cálculo de producción; mantuve el caso como Core/Fast porque afecta el cobro.”

## 8. RESUMEN DE ENTREGABLES (C7.I2) Y REFLEXIÓN A.I.R.E.

### 8.1 Verificación de entregables

1. **Código de suites:** ocho pruebas reales etiquetadas y scripts de selección en los manifests.
2. **Logs selectivos:** ejecuciones completas, Core, Cart, Fast y Slow realizadas; resultados y tiempos arriba.
3. **Auditoría IA:** mutación de cálculo de total, falsa corrección propuesta y defensa manual documentadas.

Además, `pnpm typecheck` y `pnpm build` terminaron correctamente. CI ahora ejecuta Core y Slow antes del build. La configuración reporta avisos de peer dependency de webpack dentro del backend; no impidieron el build.

### 8.2 Reflexión A.I.R.E.

- **A — Aprendizaje:** adapté tags de xUnit a títulos filtrables de Vitest para React y pruebas puras de NestJS en el mismo workspace.
- **I — Interacción:** revisé el posible self-healing frente al cálculo comercial precio por cantidad y mantuve el resultado esperado independiente de la implementación.
- **R — Retorno:** en esta muestra no medí ahorro de tiempo real: siete pruebas selectivas tardaron más que las ocho completas por el coste de arranque. Con 200 casos habrá que volver a medir y, si hace falta, separar proyectos o archivos por suite. No afirmo un ahorro aún no observado.
- **E — Entorno:** los nombres uniformes permiten que el equipo y CI seleccionen casos por riesgo, área y tiempo; el contrato y el endpoint del catálogo siguen siendo una brecha que conviene cerrar antes de depender del catálogo remoto.
