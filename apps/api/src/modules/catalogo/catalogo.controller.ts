import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Controller('catalogo')
export class CatalogoController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('productos')
  async productos(@Query('categoria') categoria?: string) {
    const products = await this.prisma.producto.findMany({
      where: { activo: true, categoria: { activa: true }, ...(categoria ? { categoria: { slug: categoria, activa: true } } : {}) },
      include: { categoria: true },
      orderBy: [{ destacado: 'desc' }, { orden: 'asc' }, { nombre: 'asc' }],
    });
    return products.map(product => ({
      id: product.id,
      name: product.nombre,
      description: product.descripcion ?? '',
      price: Number(product.precio),
      image: product.imagenUrl ?? '',
      tag: product.destacado ? 'FAVORITO' : product.categoria.nombre.toUpperCase(),
      category: product.categoria.nombre,
    }));
  }

  @Get('categorias')
  async categorias() {
    return this.prisma.categoria.findMany({
      where: { activa: true },
      select: { id: true, nombre: true, slug: true },
      orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    });
  }
}
