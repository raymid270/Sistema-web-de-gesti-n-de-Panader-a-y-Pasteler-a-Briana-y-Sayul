import {
  Body, ConflictException, Controller, Delete, Get, NotFoundException,
  Param, ParseIntPipe, Post, Put, Query, Req, UseGuards,
} from '@nestjs/common';
import { Prisma, type Producto } from '@prisma/client';
import type { AdminRequest } from './admin-auth.guard';
import { AdminAuthGuard } from './admin-auth.guard';
import { BusinessSettingsDto, CategoryDto, OrderStatusDto, ProductDto } from './admin.dto';
import { PrismaService } from '../../database/prisma.service';

function toSlug(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 110);
}

function productResponse(product: Producto & { categoria: { id: string; nombre: string; slug: string } }) {
  return {
    ...product,
    precio: Number(product.precio),
    categoria: product.categoria,
  };
}

@Controller('admin')
@UseGuards(AdminAuthGuard)
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  private audit(request: AdminRequest, accion: string, entidad: string, entidadId?: string, detalle?: Prisma.InputJsonValue) {
    return this.prisma.eventoAuditoria.create({
      data: {
        usuarioId: request.admin.id,
        accion,
        entidad,
        entidadId,
        ip: request.ip,
        ...(detalle ? { detalle } : {}),
      },
    });
  }

  @Get('dashboard')
  async dashboard() {
    const [productos, categorias, pedidos, clientes, ventas, recientes, pocoStock] = await Promise.all([
      this.prisma.producto.count({ where: { activo: true } }),
      this.prisma.categoria.count({ where: { activa: true } }),
      this.prisma.pedido.count(),
      this.prisma.cliente.count(),
      this.prisma.pedido.aggregate({ where: { estado: { in: ['PAGADO', 'EN_PREPARACION', 'LISTO', 'ENTREGADO'] } }, _sum: { total: true } }),
      this.prisma.pedido.findMany({ take: 6, orderBy: { createdAt: 'desc' }, include: { cliente: true, pago: true } }),
      this.prisma.producto.findMany({ where: { activo: true, stock: { lte: 5 } }, take: 5, include: { categoria: true }, orderBy: { stock: 'asc' } }),
    ]);
    return {
      resumen: { productos, categorias, pedidos, clientes, ventas: Number(ventas._sum.total ?? 0) },
      pedidosRecientes: recientes,
      pocoStock: pocoStock.map(productResponse),
    };
  }

  @Get('productos')
  async productos(@Query('q') q?: string, @Query('categoriaId') categoriaId?: string, @Query('estado') estado?: string) {
    const query = q?.trim();
    const products = await this.prisma.producto.findMany({
      where: {
        ...(query ? { OR: [{ nombre: { contains: query } }, { sku: { contains: query } }] } : {}),
        ...(categoriaId ? { categoriaId } : {}),
        ...(estado === 'activos' ? { activo: true } : estado === 'inactivos' ? { activo: false } : {}),
      },
      include: { categoria: { select: { id: true, nombre: true, slug: true } } },
      orderBy: [{ updatedAt: 'desc' }],
    });
    return products.map(productResponse);
  }

  @Post('productos')
  async crearProducto(@Body() body: ProductDto, @Req() request: AdminRequest) {
    const category = await this.prisma.categoria.findUnique({ where: { id: body.categoriaId } });
    if (!category) throw new NotFoundException('La categoría seleccionada no existe.');
    const baseSlug = toSlug(body.nombre) || 'producto';
    let slug = baseSlug;
    for (let suffix = 2; await this.prisma.producto.findUnique({ where: { slug } }); suffix += 1) slug = `${baseSlug}-${suffix}`;
    const product = await this.prisma.producto.create({ data: { ...body, slug }, include: { categoria: { select: { id: true, nombre: true, slug: true } } } });
    await this.audit(request, 'CREATE', 'producto', product.id, { nombre: product.nombre });
    return productResponse(product);
  }

  @Put('productos/:id')
  async actualizarProducto(@Param('id') id: string, @Body() body: ProductDto, @Req() request: AdminRequest) {
    const exists = await this.prisma.producto.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('No encontramos el producto.');
    if (!await this.prisma.categoria.findUnique({ where: { id: body.categoriaId } })) throw new NotFoundException('La categoría seleccionada no existe.');
    const product = await this.prisma.producto.update({ where: { id }, data: body, include: { categoria: { select: { id: true, nombre: true, slug: true } } } });
    await this.audit(request, 'UPDATE', 'producto', product.id, { nombre: product.nombre });
    return productResponse(product);
  }

  @Delete('productos/:id')
  async archivarProducto(@Param('id') id: string, @Req() request: AdminRequest) {
    const product = await this.prisma.producto.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('No encontramos el producto.');
    await this.prisma.producto.update({ where: { id }, data: { activo: false } });
    await this.audit(request, 'ARCHIVE', 'producto', id, { nombre: product.nombre });
    return { ok: true };
  }

  @Get('categorias')
  categorias() {
    return this.prisma.categoria.findMany({ include: { _count: { select: { productos: true } } }, orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] });
  }

  @Post('categorias')
  async crearCategoria(@Body() body: CategoryDto, @Req() request: AdminRequest) {
    const baseSlug = toSlug(body.nombre) || 'categoria';
    let slug = baseSlug;
    for (let suffix = 2; await this.prisma.categoria.findUnique({ where: { slug } }); suffix += 1) slug = `${baseSlug}-${suffix}`;
    const category = await this.prisma.categoria.create({ data: { ...body, slug } });
    await this.audit(request, 'CREATE', 'categoria', category.id, { nombre: category.nombre });
    return category;
  }

  @Put('categorias/:id')
  async actualizarCategoria(@Param('id') id: string, @Body() body: CategoryDto, @Req() request: AdminRequest) {
    const category = await this.prisma.categoria.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('No encontramos la categoría.');
    const baseSlug = toSlug(body.nombre) || 'categoria';
    let slug = baseSlug;
    for (let suffix = 2; ; suffix += 1) {
      const conflict = await this.prisma.categoria.findUnique({ where: { slug } });
      if (!conflict || conflict.id === id) break;
      slug = `${baseSlug}-${suffix}`;
    }
    const updated = await this.prisma.categoria.update({ where: { id }, data: { ...body, slug } });
    await this.audit(request, 'UPDATE', 'categoria', id, { nombre: updated.nombre });
    return updated;
  }

  @Delete('categorias/:id')
  async archivarCategoria(@Param('id') id: string, @Req() request: AdminRequest) {
    const category = await this.prisma.categoria.findUnique({ where: { id }, include: { _count: { select: { productos: { where: { activo: true } } } } } });
    if (!category) throw new NotFoundException('No encontramos la categoría.');
    if (category._count.productos > 0) throw new ConflictException('Mueve o archiva sus productos antes de archivar esta categoría.');
    await this.prisma.categoria.update({ where: { id }, data: { activa: false } });
    await this.audit(request, 'ARCHIVE', 'categoria', id, { nombre: category.nombre });
    return { ok: true };
  }

  @Get('pedidos')
  pedidos(@Query('limit', new ParseIntPipe({ optional: true })) limit = 100) {
    return this.prisma.pedido.findMany({
      take: Math.min(Math.max(limit, 1), 200),
      include: { cliente: true, pago: true, lineas: { include: { producto: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Put('pedidos/:id/estado')
  async actualizarEstadoPedido(@Param('id') id: string, @Body() body: OrderStatusDto, @Req() request: AdminRequest) {
    return this.prisma.$transaction(async transaction => {
      const order = await transaction.pedido.findUnique({ where: { id }, include: { lineas: true } });
      if (!order) throw new NotFoundException('No encontramos el pedido.');
      const transitions: Record<string, string[]> = {
        BORRADOR: ['PENDIENTE_PAGO', 'CANCELADO'],
        PENDIENTE_PAGO: ['PAGADO', 'CANCELADO'],
        PAGADO: ['EN_PREPARACION', 'CANCELADO'],
        EN_PREPARACION: ['LISTO', 'CANCELADO'],
        LISTO: ['ENTREGADO', 'CANCELADO'],
        ENTREGADO: [],
        CANCELADO: [],
      };
      if (!transitions[order.estado].includes(body.estado)) {
        throw new ConflictException(`No se puede cambiar un pedido de ${order.estado} a ${body.estado}.`);
      }

      let inventarioActualizado = order.inventarioActualizado;
      if (body.estado === 'PAGADO' && !inventarioActualizado) {
        for (const line of order.lineas) {
          const result = await transaction.producto.updateMany({
            where: { id: line.productoId, stock: { gte: line.cantidad } },
            data: { stock: { decrement: line.cantidad } },
          });
          if (result.count !== 1) throw new ConflictException('El stock cambió y no alcanza para confirmar este pedido.');
        }
        inventarioActualizado = true;
      } else if (body.estado === 'CANCELADO' && inventarioActualizado) {
        for (const line of order.lineas) {
          await transaction.producto.update({ where: { id: line.productoId }, data: { stock: { increment: line.cantidad } } });
        }
        inventarioActualizado = false;
      }

      const updated = await transaction.pedido.update({ where: { id }, data: { estado: body.estado, inventarioActualizado } });
      if (body.estado === 'PAGADO') {
        await transaction.pago.updateMany({ where: { pedidoId: id }, data: { estado: 'CONFIRMADO' } });
      } else if (body.estado === 'CANCELADO') {
        const payment = await transaction.pago.findUnique({ where: { pedidoId: id } });
        if (payment) {
          await transaction.pago.update({ where: { pedidoId: id }, data: { estado: payment.estado === 'CONFIRMADO' ? 'REEMBOLSADO' : 'RECHAZADO' } });
        }
      }
      await transaction.eventoAuditoria.create({
        data: { usuarioId: request.admin.id, accion: 'UPDATE_STATUS', entidad: 'pedido', entidadId: id, ip: request.ip, detalle: { anterior: order.estado, nuevo: body.estado } },
      });
      return updated;
    });
  }

  @Get('configuracion')
  async configuracion() {
    const rows = await this.prisma.ajusteNegocio.findMany();
    const settings = Object.fromEntries(rows.map(({ clave, valor }) => [clave, valor]));
    return {
      nombreComercial: settings.nombreComercial ?? 'Panadería y Pastelería Briana y Sayul',
      telefonoWhatsapp: settings.telefonoWhatsapp ?? '51918304067',
      direccion: settings.direccion ?? 'Av. Principal 245, Arequipa',
      horario: settings.horario ?? 'Lun–Sáb, 7:00 a. m. – 8:00 p. m.',
    };
  }

  @Put('configuracion')
  async actualizarConfiguracion(@Body() body: BusinessSettingsDto, @Req() request: AdminRequest) {
    await this.prisma.$transaction(Object.entries(body).map(([clave, valor]) => this.prisma.ajusteNegocio.upsert({
      where: { clave },
      create: { clave, valor },
      update: { valor },
    })));
    await this.audit(request, 'UPDATE', 'configuracion', undefined, body as unknown as Prisma.InputJsonValue);
    return body;
  }
}
