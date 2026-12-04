# ADR-001: Monolito modular para el backend

- Estado: aceptado
- Decisión: mantener los módulos de catálogo, disponibilidad, clientes, pedidos, ventas, reportes, identidad, auditoría y configuración dentro de una única aplicación NestJS.
- Motivo: compartir transacciones de pedido e inventario con despliegue y operación sencillos al inicio.
- Consecuencia: cada módulo conserva límites de dominio y expone sus dependencias mediante su API pública; no se permiten importaciones internas entre módulos.
