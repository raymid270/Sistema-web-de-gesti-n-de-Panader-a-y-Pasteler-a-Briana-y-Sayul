# Hoja de ruta: Panadería Regional Perú

## Decisión de negocio

Construir una empresa regional con varias líneas de negocio bajo una marca paraguas, empezando en Pauza y distritos cercanos. El portafolio objetivo incluye:

1. Panadería y pastelería para venta diaria.
2. Distribución mayorista a tiendas, restaurantes y hoteles.
3. Marca empaquetada de dulces y productos regionales.
4. Pedidos para eventos y empresas.
5. Masas y productos listos para hornear, sujetos a validar capacidad, conservación y demanda.
6. Cafetería con atención presencial, cuando la operación y ubicación lo justifiquen.
7. Marketplace para otros productores, como etapa posterior e independiente de la tienda propia.

La decisión de cubrir todas estas líneas define el destino del negocio, no un lanzamiento simultáneo. Cada etapa debe demostrar demanda, margen y capacidad de entrega antes de abrir la siguiente.

## Meta económica

Usar S/ 1,000,000 de ventas anuales como objetivo de facturación bruta. No equivale a utilidad ni garantiza rentabilidad. El ejemplo de 50 clientes mayoristas con compras de S/ 400 por semana produciría S/ 20,000 semanales y S/ 1,040,000 en 52 semanas, antes de devoluciones, descuentos, impuestos, costos y gastos.

El panel deberá distinguir ventas cobradas, pedidos, costo de productos, gastos y utilidad estimada. No presentar facturación como ganancia. Definir metas y fórmulas operativas con datos reales antes de usar el panel para decisiones financieras.

## Etapas de crecimiento

### Etapa 1 — Validar y ordenar Pauza

- Consolidar catálogo, precios, pedidos por internet y atención por WhatsApp.
- Registrar clientes, ventas, pagos y cancelaciones en un solo flujo.
- Controlar stock disponible y alertas de reposición.
- Registrar pedidos para recojo o entrega con zona, horario y costo acordado.
- Medir ventas por producto, recurrencia, ticket promedio y pedidos cumplidos.

**Criterio de avance:** operación diaria confiable, datos de ventas consistentes y demanda recurrente observada durante varios ciclos comerciales.

### Etapa 2 — Mayoristas y producción

- Crear perfiles y listas de precio para clientes comerciales.
- Registrar pedidos recurrentes, cantidades, días de reparto y condiciones de pago.
- Planificar producción por fecha y producto con cantidades requeridas.
- Registrar insumos, mermas y costo unitario para priorizar productos rentables.
- Controlar reparto, entrega completa y devoluciones.

**Criterio de avance:** margen positivo por ruta y capacidad de cumplir pedidos sin afectar la venta diaria.

### Etapa 3 — Marca regional y eventos

- Gestionar presentaciones, empaques, lotes y fechas de vencimiento para productos que lo requieran.
- Crear cotizaciones y reservas para tortas, eventos y clientes empresariales.
- Incorporar políticas de adelanto, cambios y cancelaciones.
- Habilitar ventas fuera de Pauza según cobertura logística y conservación del producto.

**Criterio de avance:** demanda validada, costos completos conocidos y entregas consistentes en las zonas atendidas.

### Etapa 4 — Cafetería, congelados y expansión territorial

- Tratar cafetería como un punto de venta con caja, turnos e inventario propio.
- Incorporar masas congeladas solamente tras validar equipamiento, cadena de frío, etiquetado y distribución.
- Abrir nuevas zonas o sucursales como unidades operativas con inventario y resultados identificables.

**Criterio de avance:** economía unitaria positiva para cada local, producto y zona; responsables y capacidad de abastecimiento definidos.

### Etapa 5 — Marketplace

- Incorporar otros negocios solo cuando la tienda propia tenga procesos estables.
- Separar vendedor, catálogo, disponibilidad, comisión, pago, reclamos y liquidación.
- No mezclar los pedidos de terceros con el inventario o las ventas propias.

**Criterio de avance:** reglas comerciales, soporte, reparto y liquidación listos para varios vendedores.

## Plataforma y módulos

La implementación debe evolucionar como un monolito modular con contratos API estables. Los módulos a madurar o incorporar son:

- Catálogo, precios y canales de venta.
- Clientes minoristas y cuentas mayoristas.
- Pedidos, pagos, ventas y comprobantes.
- Inventario de productos terminados e insumos.
- Producción, recetas, lotes y mermas.
- Despacho, rutas, entregas y devoluciones.
- Eventos, cotizaciones y reservas.
- Gastos, costos y reportes de gestión.
- Sucursales y zonas de cobertura.
- Vendedores y comisiones para marketplace.

Implementar cada capacidad cuando la etapa correspondiente la necesite. Evitar microservicios hasta que existan equipos, carga o límites de operación que los justifiquen.

## Estado técnico observado

El proyecto actual usa React y Vite en `apps/web`, NestJS y Prisma en `apps/api`, con contrato OpenAPI en `packages/api-contract`. La arquitectura documentada es un monolito modular. Esta base permite avanzar por etapas; no es necesario reescribirla a Laravel para iniciar. Antes de ampliar módulos, revisar que los contratos OpenAPI reflejen las rutas implementadas y que cada flujo crítico tenga persistencia y permisos apropiados.

## Primer incremento recomendado

Cerrar el flujo operativo de Pauza: disponibilidad real por fecha, dirección/zona de entrega, horario elegido, método de recojo o entrega y seguimiento del pedido desde recepción hasta entrega. En paralelo, asegurar que el reporte de ventas use pagos confirmados y permita exportar datos para revisar margen y demanda. Después, priorizar mayoristas con entrevistas y pedidos piloto.

## Indicadores de revisión

- Ventas cobradas y pedidos completados por canal y periodo.
- Margen bruto estimado por producto y canal.
- Clientes recurrentes y frecuencia de compra.
- Puntualidad, pedidos incompletos, devoluciones y merma.
- Costo y ventas por ruta o punto de venta.
- Progreso hacia la meta anual, separado de utilidad.

Revisar estos indicadores mensualmente. Cambiar el orden de expansión con evidencia de demanda, capacidad y margen, no solo por la meta de facturación.
