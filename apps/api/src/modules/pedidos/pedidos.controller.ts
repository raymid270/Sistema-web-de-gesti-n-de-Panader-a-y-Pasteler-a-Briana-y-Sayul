import { ConflictException, Controller, Post, Req, Body } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CreateOrderDto } from './pedidos.dto';

@Controller('pedidos')
export class PedidosController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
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
}
