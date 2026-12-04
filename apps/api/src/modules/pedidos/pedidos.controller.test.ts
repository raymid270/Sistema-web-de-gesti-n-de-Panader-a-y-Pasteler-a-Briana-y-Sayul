import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { PedidosController } from './pedidos.controller';
import { CreateOrderDto } from './pedidos.dto';

function createController(products: Array<Record<string, unknown>> = []) {
  const transaction = {
    producto: { findMany: vi.fn().mockResolvedValue(products) },
    cliente: { upsert: vi.fn().mockResolvedValue({ id: 'cliente-1' }) },
    pedido: {
      create: vi.fn().mockResolvedValue({
        codigo: 'pedido-1',
        estado: 'PENDIENTE_PAGO',
        total: new Prisma.Decimal(20),
      }),
    },
    eventoAuditoria: { create: vi.fn().mockResolvedValue({}) },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (tx: typeof transaction) => unknown) => callback(transaction)),
  };
  return { controller: new PedidosController(prisma as never), prisma, transaction };
}

function product(id: string, precio: number, stock: number, nombre = 'Pan campesino') {
  return { id, precio: new Prisma.Decimal(precio), stock, nombre };
}

function body(lineas: CreateOrderDto['lineas']): CreateOrderDto {
  return { nombre: '  Ana Pérez  ', telefono: '987-654-321', lineas };
}

describe('PedidosController.crear', () => {
  it('creates an order and normalizes customer data', async () => {
    const { controller, transaction } = createController([product('pan-1', 10, 50)]);
    const result = await controller.crear(body([{ productoId: 'pan-1', cantidad: 2 }]), { ip: '127.0.0.1' });

    expect(result).toEqual({ codigo: 'pedido-1', estado: 'PENDIENTE_PAGO', total: 20 });
    expect(transaction.cliente.upsert).toHaveBeenCalledWith({
      where: { telefono: '987654321' },
      create: { nombre: 'Ana Pérez', telefono: '987654321' },
      update: { nombre: 'Ana Pérez' },
    });
    expect(transaction.pedido.create).toHaveBeenCalled();
    expect(transaction.eventoAuditoria.create).toHaveBeenCalled();
  });

  it('accepts an accumulated quantity of exactly 50', async () => {
    const { controller } = createController([product('pan-1', 2, 50)]);
    await expect(controller.crear(body([{ productoId: 'pan-1', cantidad: 50 }]), { ip: '127.0.0.1' }))
      .resolves.toMatchObject({ total: 20 });
  });

  it('rejects duplicate lines whose accumulated quantity exceeds 50 before transaction', async () => {
    const { controller, prisma } = createController();
    await expect(controller.crear(body([
      { productoId: 'pan-1', cantidad: 30 },
      { productoId: 'pan-1', cantidad: 21 },
    ]), { ip: '127.0.0.1' })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects when not all requested products are available', async () => {
    const { controller } = createController([]);
    await expect(controller.crear(body([{ productoId: 'pan-1', cantidad: 1 }]), { ip: '127.0.0.1' }))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects a requested product missing from the returned product map', async () => {
    const { controller } = createController([product('otro-id', 10, 5)]);
    await expect(controller.crear(body([{ productoId: 'pan-1', cantidad: 1 }]), { ip: '127.0.0.1' }))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects when stock is lower than the accumulated quantity', async () => {
    const { controller } = createController([product('pan-1', 10, 1)]);
    await expect(controller.crear(body([{ productoId: 'pan-1', cantidad: 2 }]), { ip: '127.0.0.1' }))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('aggregates duplicate product lines and computes the subtotal from database price', async () => {
    const { controller, transaction } = createController([product('pan-1', 10, 3)]);
    await controller.crear(body([
      { productoId: 'pan-1', cantidad: 1 },
      { productoId: 'pan-1', cantidad: 2 },
    ]), { ip: '127.0.0.1' });

    expect(transaction.producto.findMany).toHaveBeenCalledWith({
      where: { id: { in: ['pan-1'] }, activo: true, categoria: { activa: true } },
    });
    const createData = transaction.pedido.create.mock.calls[0][0].data;
    expect(createData.lineas.create).toHaveLength(1);
    expect(createData.lineas.create[0].cantidad).toBe(3);
    expect(createData.lineas.create[0].subtotal.toString()).toBe('30');
  });
});
