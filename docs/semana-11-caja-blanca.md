# Semana 11 — Pruebas de caja blanca y complejidad ciclomática

## 1. Análisis de caja blanca y grafo de flujo de la función

### 1.1 Inventario

| Elemento | Detalle |
|---|---|
| Ruta | `apps/api/src/modules/pedidos/pedidos.controller.ts` |
| Función | `PedidosController.crear` |
| Propósito | Validar y agrupar cantidades; consultar disponibilidad y stock; calcular importes desde precios de base de datos; crear cliente, pedido, pago y evento de auditoría dentro de una transacción. |
| Lenguaje y plataforma | TypeScript, NestJS 11, Prisma, MySQL 8.4 |
| Pruebas | Vitest (el repositorio no usa xUnit.net; “xUnit” aquí es la familia de patrones de pruebas). |

### 1.2 Grafo de flujo de control

| Nodo | Bloque |
|---|---|
| N1 | Inicializar el mapa y recorrer las líneas para acumular cantidades por producto. |
| N2 | `.some`: ¿alguna cantidad acumulada supera 50? |
| N3 | Si sí, lanzar `ConflictException`; si no, iniciar la transacción. |
| N4 | Consultar productos activos y comparar la cantidad devuelta con los IDs únicos solicitados. |
| N5 | Si no coincide, lanzar `ConflictException`; si coincide, construir el mapa de productos. |
| N6 | Para cada ID, comprobar que exista el producto y que el stock alcance. |
| N7 | Calcular líneas, subtotales, total y normalizar teléfono/nombre. |
| N8 | Upsert de cliente; crear pedido y pago; registrar evento de auditoría. |
| N9 | Devolver pedido con total convertido a `number`. |

**Aristas:** Inicio→N1; N1 (siguiente línea)→N1; N1 (fin)→N2; N2 (verdadero)→N3 excepción; N2 (falso)→N4; N4 (longitudes distintas)→N5 excepción; N4 (iguales)→N6; N6 (producto ausente o stock insuficiente)→excepción; N6 (válido)→N7→N8→N9→Fin.

## 2. Cálculo de complejidad ciclomática

Predicados de control del método:

| Predicado | Decisión contada |
|---|---|
| P1 | El `for...of` tiene siguiente elemento / termina. |
| P2 | Callback de `.some`: `quantity > 50`. |
| P3 | `if` que evalúa el resultado de `.some`. |
| P4 | `products.length !== quantities.size`. |
| P5 | `!product` dentro del `map`. |
| P6 | `product.stock < cantidad`. |
| **Total** | **P = 6** |

Con un componente conectado: `V(G)=P+1=6+1=7`. Los caminos independientes requeridos por McCabe son **7**. Para la comprobación `E−N+2C`, se toma `C=1` componente conectado y la misma representación de nodos/aristas del CFG.

Esto no es cobertura de todos los caminos posibles (los bucles pueden producir muchas iteraciones), ni garantiza por sí mismo 100% de ramas. Es una base de caminos linealmente independientes.

## 3. Matriz de casos de caja blanca

| ID | Camino / rama | Entrada | Condición | Resultado esperado |
|---|---|---|---|---|
| CP-01 | Camino feliz; iteración del bucle y terminación | 1 producto, cantidad 2, precio 10, stock 5 | Límite no excedido; producto existe; stock alcanza | Pedido `PENDIENTE_PAGO`, total 20; se crean cliente, pedido y auditoría. |
| CP-02 | Límite exacto | 1 producto, cantidad 50 | `quantity > 50` es falso | Continúa a transacción. |
| CP-03 | Límite excedido por duplicados | Mismo producto en líneas 30 y 21 | `.some` verdadero | `ConflictException` antes de transacción. |
| CP-04 | Productos no disponibles | ID solicitado, consulta devuelve cero productos | Longitudes diferentes | `ConflictException`. |
| CP-05 | Producto no mapeado (defensivo) | Consulta devuelve un producto con ID distinto, mismo tamaño | `!product` verdadero | `ConflictException`. |
| CP-06 | Stock insuficiente | Cantidad 2, stock 1 | `stock < cantidad` verdadero | `ConflictException`. |
| CP-07 | Líneas duplicadas válidas | Cantidades 1 y 2, stock 3 | Acumulación del bucle; predicados falsos | Una línea con cantidad 3 y subtotal 30. |

## 4. Código de pruebas Vitest

Las pruebas ejecutables están en [pedidos.controller.test.ts](../apps/api/src/modules/pedidos/pedidos.controller.test.ts). El archivo usa los tipos y métodos reales del controlador y dobles para Prisma; no accede a red ni a base de datos.

Comando desde la raíz:

```powershell
pnpm --filter @pangest/web exec vitest run ../api/src/modules/pedidos/pedidos.controller.test.ts --config vite.config.ts
```

## 5. Análisis estático y asistencia de IA

### 5.1 Hallazgos

| Hallazgo | Evaluación |
|---|---|
| `if (!product)` | Rama defensiva; puede reproducirse con una consulta simulada que devuelve igual cantidad, pero IDs distintos. |
| Variables locales | No se aprecian variables locales sin uso en `crear`. |
| Cantidad límite | El total acumulado por producto se valida, protegiendo contra líneas repetidas. |
| Precio | Subtotales y total usan `Prisma.Decimal` y precios leídos de la base de datos. |
| Conversión de salida | `Number(order.total)` podría perder precisión para valores fuera del rango seguro de `number`; verificar límites máximos del dominio. |
| DTO | La validación HTTP depende del pipeline de NestJS; una invocación directa del método no ejecuta class-validator automáticamente. |

Revisión estática manual; no equivale a un escaneo SAST automatizado.

### 5.2 Refactorización propuesta por IA

Se puede extraer la acumulación a una función auxiliar que agrupe por `productoId` y lance el mismo error al superar 50. La firma pública de `crear` y la ubicación previa a la transacción se mantienen. La propuesta no se aplicó; cualquier cambio exige regresión en límites 50/51, duplicados y ausencia de transacción al fallar.

## 6. Auditoría humana de la refactorización

### 6.1 Riesgos

La condición debe seguir siendo `> 50`, no `>= 50`. Las cantidades se suman por ID. Al validar dentro del bucle, la excepción se detectaría durante la acumulación, mientras el código actual recorre primero todas las líneas y luego valida; para el mismo input válido del DTO, el error de negocio y el hecho de ocurrir antes de la transacción se conservan. La propuesta no altera la firma de `crear`.

### 6.2 Validación humana estricta (Beck, 2022)

Dictamen: propuesta revisada, no implementada. Antes de aceptarla, comprobar con pruebas cantidades 50 y 51, duplicados, IDs distintos y que el mock de `$transaction` no se invoque ante exceso. La referencia a Beck es la indicada por el material académico; este informe no verifica una cita bibliográfica específica.

## 7. Resumen de entregables y reflexión A.I.R.E.

Entregables: análisis del método real, CFG textual, complejidad estimada, matriz de casos, suite Vitest y revisión de refactorización. El reporte de cobertura instrumentada y pruebas de integración, sistema y aceptación requieren ejecución/evidencia independiente.

### 7.1 Verificación de evidencias

| Evidencia | Estado |
|---|---|
| Cálculo McCabe | Estimación manual: P=6, V(G)=7. |
| Matriz de caja blanca | Documentada arriba. |
| Suite Vitest | Archivo creado en `apps/api/src/modules/pedidos/pedidos.controller.test.ts`. |
| Cobertura de ramas | No afirmar 100% sin ejecutar con cobertura y revisar el reporte. |
| Auditoría IA | Revisión manual documentada; no es un reporte automatizado. |
| Integración, sistema y aceptación | No demostradas por estas pruebas unitarias. |

Ejecución unitaria:

```powershell
pnpm --filter @pangest/web exec vitest run ../api/src/modules/pedidos/pedidos.controller.test.ts --config vite.config.ts
```

Para pedir cobertura, si el proveedor está instalado/configurado:

```powershell
pnpm --filter @pangest/web exec vitest run ../api/src/modules/pedidos/pedidos.controller.test.ts --config vite.config.ts --coverage
```

### 7.2 Reflexión A.I.R.E. personalizada al proyecto ABP

- **A — Aprendizaje:** modelar el flujo de `crear` hizo visibles las decisiones del límite acumulado, disponibilidad y stock. McCabe ofrece una base sistemática de caminos independientes para diseñar casos.
- **I — Interacción:** la IA ayudó a proponer una extracción de lógica, pero la revisión humana detectó que debían conservarse la frontera estricta de 50, el agrupamiento por producto y el rechazo antes de la transacción.
- **R — Retorno:** probar límites, productos ausentes y stock insuficiente puede detectar defectos antes de desplegar cambios que afecten pedidos y cobros. La cobertura por sí sola no demuestra ausencia de errores.
- **E — Entorno:** para una panadería regional, pedidos y disponibilidad correctos reducen errores operativos y reclamos. El equipo puede ganar confianza con pruebas unitarias aisladas y complementar con integración, sistema y aceptación sobre reglas reales del negocio.

## Código analizado

```ts
async crear(@Body() body: CreateOrderDto, @Req() request: { ip: string }) {
  const quantities = new Map<string, number>();
  for (const line of body.lineas) quantities.set(line.productoId, (quantities.get(line.productoId) ?? 0) + line.cantidad);
  if ([...quantities.values()].some(quantity => quantity > 50)) {
    throw new ConflictException('La cantidad solicitada supera el límite por producto.');
  }

  return this.prisma.$transaction(async transaction => {
    const products = await transaction.producto.findMany({
      where: { id: { in: [...quantities.keys()] }, activo: true, categoria: { activa: true } },
    });
    if (products.length !== quantities.size) {
      throw new ConflictException('Uno de los productos ya no está disponible. Actualiza tu carrito.');
    }

    const productById = new Map(products.map(product => [product.id, product]));
    const lines = [...quantities.entries()].map(([productoId, cantidad]) => {
      const product = productById.get(productoId);
      if (!product) throw new ConflictException('No encontramos un producto del pedido.');
      if (product.stock < cantidad) throw new ConflictException(`${product.nombre} no tiene unidades suficientes.`);
      const subtotal = product.precio.mul(cantidad);
      return { productoId, cantidad, precioUnitario: product.precio, subtotal };
    });
    const total = lines.reduce((sum, line) => sum.plus(line.subtotal), new Prisma.Decimal(0));
    const telefono = body.telefono.replace(/\D/g, '');
    const cliente = await transaction.cliente.upsert({
      where: { telefono },
      create: { nombre: body.nombre.trim(), telefono },
      update: { nombre: body.nombre.trim() },
    });

    const order = await transaction.pedido.create({
      data: {
        estado: 'PENDIENTE_PAGO',
        clienteId: cliente.id,
        total,
        lineas: { create: lines },
        pago: { create: { metodo: 'YAPE', monto: total, estado: 'PENDIENTE' } },
      },
      select: { codigo: true, estado: true, total: true },
    });
    await transaction.eventoAuditoria.create({
      data: {
        accion: 'CHECKOUT',
        entidad: 'pedido',
        entidadId: order.codigo,
        ip: request.ip,
        detalle: { items: lines.length, total: total.toString() },
      },
    });
    return { ...order, total: Number(order.total) };
  });
}
```
