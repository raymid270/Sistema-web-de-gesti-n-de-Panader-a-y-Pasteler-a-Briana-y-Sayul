import { Prisma } from '@prisma/client';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';

type RecordItem = Record<string, unknown>;

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function toNumber(val: unknown): number {
  if (val instanceof Prisma.Decimal) return Number(val);
  return Number(val ?? 0);
}

function matchesFilter(item: RecordItem, where?: RecordItem): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === 'OR' && Array.isArray(cond)) {
      if (!cond.some(sub => matchesFilter(item, sub as RecordItem))) return false;
      continue;
    }
    const val = item[key];
    if (cond !== null && typeof cond === 'object' && !(cond instanceof Date) && !(cond instanceof Prisma.Decimal)) {
      const c = cond as RecordItem;
      if ('in' in c && Array.isArray(c.in)) {
        if (!c.in.includes(val)) return false;
      } else if ('lte' in c) {
        if (val instanceof Date && c.lte instanceof Date) {
          if (!(val <= c.lte)) return false;
        } else if (!(toNumber(val) <= toNumber(c.lte))) {
          return false;
        }
      } else if ('gte' in c) {
        if (!(toNumber(val) >= toNumber(c.gte))) return false;
      } else if ('contains' in c && typeof c.contains === 'string') {
        if (typeof val !== 'string' || !val.toLowerCase().includes(c.contains.toLowerCase())) return false;
      } else if (val && typeof val === 'object') {
        if (!matchesFilter(val as RecordItem, c)) return false;
      } else {
        return false;
      }
    } else if (val !== cond) {
      return false;
    }
  }
  return true;
}

function applySelect<T extends RecordItem>(item: T, select?: RecordItem): RecordItem {
  if (!select) return { ...item };
  const result: RecordItem = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled) result[key] = item[key];
  }
  return result;
}

export function createInMemoryPrisma() {
  const now = new Date();
  const categories: RecordItem[] = [
    { id: 'cat-panes', nombre: 'Panes', slug: 'panes', descripcion: 'Panes artesanales recién horneados.', activa: true, orden: 1, createdAt: now, updatedAt: now },
    { id: 'cat-dulces', nombre: 'Dulces', slug: 'dulces', descripcion: 'Pasteles y dulces para compartir.', activa: true, orden: 2, createdAt: now, updatedAt: now },
    { id: 'cat-salados', nombre: 'Salados', slug: 'salados', descripcion: 'Opciones saladas preparadas cada día.', activa: true, orden: 3, createdAt: now, updatedAt: now },
    { id: 'cat-bebidas', nombre: 'Bebidas', slug: 'bebidas', descripcion: 'Bebidas para acompañar tus favoritos.', activa: true, orden: 4, createdAt: now, updatedAt: now },
  ];

  const products: RecordItem[] = [
    {
      id: 'prod-pan-campesino',
      nombre: 'Pan campesino',
      slug: 'pan-campesino',
      descripcion: 'Corteza crujiente, miga suave.',
      precio: new Prisma.Decimal('8.00'),
      imagenUrl: 'https://images.unsplash.com/photo-1585478259715-876acc5be8eb?auto=format&fit=crop&w=700&q=80',
      sku: 'PAN-001',
      stock: 20,
      destacado: true,
      activo: true,
      orden: 1,
      categoriaId: 'cat-panes',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod-croissant',
      nombre: 'Croissant de mantequilla',
      slug: 'croissant',
      descripcion: 'Hojaldre hecho con paciencia.',
      precio: new Prisma.Decimal('6.50'),
      imagenUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80',
      sku: 'DUL-001',
      stock: 18,
      destacado: true,
      activo: true,
      orden: 2,
      categoriaId: 'cat-dulces',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod-pan-anis',
      nombre: 'Pan de anís',
      slug: 'pan-de-anis',
      descripcion: 'Un toque dulce de nuestra tierra.',
      precio: new Prisma.Decimal('5.00'),
      imagenUrl: 'https://images.unsplash.com/photo-1608198093002-ad4e005484df?auto=format&fit=crop&w=700&q=80',
      sku: 'PAN-002',
      stock: 15,
      destacado: false,
      activo: true,
      orden: 3,
      categoriaId: 'cat-panes',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const clientes: RecordItem[] = [];
  const pedidos: RecordItem[] = [];
  const lineasPedido: RecordItem[] = [];
  const pagos: RecordItem[] = [];
  const usuariosAdmin: RecordItem[] = [];
  const sesionesAdmin: RecordItem[] = [];
  const eventosAuditoria: RecordItem[] = [];
  const ajustes: RecordItem[] = [
    { clave: 'nombreComercial', valor: process.env.BUSINESS_NAME || 'Panadería y Pastelería Briana y Sayul', updatedAt: now },
    { clave: 'telefonoWhatsapp', valor: process.env.BUSINESS_WHATSAPP || '51918304067', updatedAt: now },
    { clave: 'direccion', valor: 'Av. Principal 245, Arequipa', updatedAt: now },
    { clave: 'horario', valor: 'Lun–Sáb, 7:00 a. m. – 8:00 p. m.', updatedAt: now },
    { clave: 'moneda', valor: 'PEN', updatedAt: now },
    { clave: 'zonaHoraria', valor: 'America/Lima', updatedAt: now },
  ];

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword && adminPassword.length >= 10) {
    usuariosAdmin.push({
      id: 'admin-1',
      nombre: process.env.ADMIN_NAME ?? 'Administración PanGest',
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      rol: 'ADMIN',
      activo: true,
      ultimoAcceso: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  function hydrateProduct(p: RecordItem, include?: RecordItem) {
    const out = { ...p };
    if (include?.categoria) {
      const cat = categories.find(c => c.id === p.categoriaId) ?? null;
      if (cat && typeof include.categoria === 'object' && 'select' in (include.categoria as RecordItem)) {
        out.categoria = applySelect(cat, (include.categoria as RecordItem).select as RecordItem);
      } else {
        out.categoria = cat ? { ...cat } : null;
      }
    }
    return out;
  }

  function hydrateOrder(o: RecordItem, include?: RecordItem) {
    const out = { ...o };
    if (include?.cliente) {
      out.cliente = clientes.find(c => c.id === o.clienteId) ?? null;
    }
    if (include?.pago) {
      out.pago = pagos.find(p => p.pedidoId === o.id) ?? null;
    }
    if (include?.lineas) {
      const lines = lineasPedido.filter(l => l.pedidoId === o.id);
      const lineInc = typeof include.lineas === 'object' ? (include.lineas as RecordItem).include as RecordItem : undefined;
      out.lineas = lines.map(l => ({
        ...l,
        ...(lineInc?.producto ? { producto: products.find(pr => pr.id === l.productoId) ?? null } : {}),
      }));
    }
    return out;
  }

  function sortItems(items: RecordItem[], orderBy?: Array<Record<string, 'asc' | 'desc'>>) {
    if (!orderBy || !orderBy.length) return items;
    return [...items].sort((a, b) => {
      for (const clause of orderBy) {
        const [field, dir] = Object.entries(clause)[0];
        const av = a[field];
        const bv = b[field];
        if (av === bv) continue;
        const cmp = av instanceof Date && bv instanceof Date
          ? av.getTime() - bv.getTime()
          : typeof av === 'boolean' && typeof bv === 'boolean'
            ? (av === bv ? 0 : av ? 1 : -1)
            : typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av ?? '').localeCompare(String(bv ?? ''));
        if (cmp !== 0) return dir === 'desc' ? -cmp : cmp;
      }
      return 0;
    });
  }

  const client = {
    categoria: {
      findMany: async (args: { where?: RecordItem; select?: RecordItem; include?: RecordItem; orderBy?: Array<Record<string, 'asc' | 'desc'>> } = {}) => {
        let rows = categories.filter(c => matchesFilter(c, args.where));
        rows = sortItems(rows, args.orderBy);
        return rows.map(c => {
          const item = args.select ? applySelect(c, args.select) : { ...c };
          if (args.include?._count) {
            item._count = { productos: products.filter(p => p.categoriaId === c.id).length };
          }
          return item;
        });
      },
      findUnique: async (args: { where: RecordItem; include?: RecordItem }) => {
        const found = categories.find(c => matchesFilter(c, args.where));
        if (!found) return null;
        const out = { ...found };
        if (args.include?._count) {
          out._count = { productos: products.filter(p => p.categoriaId === found.id && p.activo === true).length };
        }
        return out;
      },
      findUniqueOrThrow: async (args: { where: RecordItem }) => {
        const found = categories.find(c => matchesFilter(c, args.where));
        if (!found) throw new Error('Categoria not found');
        return { ...found };
      },
      create: async ({ data }: { data: RecordItem }) => {
        const item = { id: randomUUID().slice(0, 25), activa: true, orden: 0, ...data, createdAt: new Date(), updatedAt: new Date() };
        categories.push(item);
        return { ...item };
      },
      update: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        const idx = categories.findIndex(c => matchesFilter(c, where));
        if (idx === -1) throw new Error('Categoria not found');
        categories[idx] = { ...categories[idx], ...data, updatedAt: new Date() };
        return { ...categories[idx] };
      },
      upsert: async ({ where, update, create }: { where: RecordItem; update: RecordItem; create: RecordItem }) => {
        const idx = categories.findIndex(c => matchesFilter(c, where));
        if (idx >= 0) {
          categories[idx] = { ...categories[idx], ...update, updatedAt: new Date() };
          return { ...categories[idx] };
        }
        const item = { id: randomUUID().slice(0, 25), activa: true, orden: 0, ...create, createdAt: new Date(), updatedAt: new Date() };
        categories.push(item);
        return { ...item };
      },
      count: async ({ where }: { where?: RecordItem } = {}) => categories.filter(c => matchesFilter(c, where)).length,
    },

    producto: {
      findMany: async (args: { where?: RecordItem; include?: RecordItem; orderBy?: Array<Record<string, 'asc' | 'desc'>>; take?: number } = {}) => {
        let rows = products.filter(p => {
          const cat = categories.find(c => c.id === p.categoriaId);
          return matchesFilter({ ...p, categoria: cat }, args.where);
        });
        rows = sortItems(rows, args.orderBy);
        if (args.take !== undefined) rows = rows.slice(0, args.take);
        return rows.map(p => hydrateProduct(p, args.include));
      },
      findUnique: async (args: { where: RecordItem }) => {
        const found = products.find(p => matchesFilter(p, args.where));
        return found ? { ...found } : null;
      },
      create: async ({ data, include }: { data: RecordItem; include?: RecordItem }) => {
        const item = {
          id: randomUUID().slice(0, 25),
          destacado: false,
          activo: true,
          orden: 0,
          stock: 0,
          ...data,
          precio: new Prisma.Decimal(String(data.precio ?? 0)),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        products.push(item);
        return hydrateProduct(item, include);
      },
      update: async ({ where, data, include }: { where: RecordItem; data: RecordItem; include?: RecordItem }) => {
        const idx = products.findIndex(p => matchesFilter(p, where));
        if (idx === -1) throw new Error('Producto not found');
        const next: RecordItem = { ...products[idx], ...data, updatedAt: new Date() };
        if (data.precio !== undefined) next.precio = new Prisma.Decimal(String(data.precio));
        if (data.stock && typeof data.stock === 'object' && 'increment' in (data.stock as RecordItem)) {
          next.stock = Number(products[idx].stock) + Number((data.stock as RecordItem).increment);
        }
        products[idx] = next;
        return hydrateProduct(next, include);
      },
      updateMany: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        let count = 0;
        for (let i = 0; i < products.length; i += 1) {
          if (matchesFilter(products[i], where)) {
            const next: RecordItem = { ...products[i], ...data, updatedAt: new Date() };
            if (data.stock && typeof data.stock === 'object' && 'decrement' in (data.stock as RecordItem)) {
              next.stock = Number(products[i].stock) - Number((data.stock as RecordItem).decrement);
            }
            products[i] = next;
            count += 1;
          }
        }
        return { count };
      },
      count: async ({ where }: { where?: RecordItem } = {}) => products.filter(p => matchesFilter(p, where)).length,
    },

    cliente: {
      upsert: async ({ where, create, update }: { where: RecordItem; create: RecordItem; update: RecordItem }) => {
        const idx = clientes.findIndex(c => matchesFilter(c, where));
        if (idx >= 0) {
          clientes[idx] = { ...clientes[idx], ...update, updatedAt: new Date() };
          return { ...clientes[idx] };
        }
        const item = { id: randomUUID().slice(0, 25), ...create, createdAt: new Date(), updatedAt: new Date() };
        clientes.push(item);
        return { ...item };
      },
      count: async () => clientes.length,
    },

    pedido: {
      findMany: async (args: { take?: number; orderBy?: Array<Record<string, 'asc' | 'desc'>>; include?: RecordItem } = {}) => {
        let rows = sortItems(pedidos, args.orderBy);
        if (args.take !== undefined) rows = rows.slice(0, args.take);
        return rows.map(o => hydrateOrder(o, args.include));
      },
      findUnique: async (args: { where: RecordItem; include?: RecordItem }) => {
        const found = pedidos.find(o => matchesFilter(o, args.where));
        return found ? hydrateOrder(found, args.include) : null;
      },
      create: async ({ data, select }: { data: RecordItem; select?: RecordItem }) => {
        const id = randomUUID().slice(0, 25);
        const codigo = `PG-${randomBytes(4).toString('hex').toUpperCase()}`;
        const order: RecordItem = {
          id,
          codigo,
          clienteId: data.clienteId ?? null,
          estado: data.estado ?? 'PENDIENTE_PAGO',
          total: data.total instanceof Prisma.Decimal ? data.total : new Prisma.Decimal(String(data.total ?? 0)),
          inventarioActualizado: false,
          notas: data.notas ?? null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        pedidos.push(order);
        const lineCreate = (data.lineas as RecordItem | undefined)?.create;
        if (Array.isArray(lineCreate)) {
          for (const l of lineCreate as RecordItem[]) {
            lineasPedido.push({ id: randomUUID().slice(0, 25), pedidoId: id, ...l });
          }
        }
        const pagoCreate = (data.pago as RecordItem | undefined)?.create as RecordItem | undefined;
        if (pagoCreate) {
          pagos.push({ id: randomUUID().slice(0, 25), pedidoId: id, ...pagoCreate, createdAt: new Date(), updatedAt: new Date() });
        }
        return select ? applySelect(order, select) : { ...order };
      },
      update: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        const idx = pedidos.findIndex(o => matchesFilter(o, where));
        if (idx === -1) throw new Error('Pedido not found');
        pedidos[idx] = { ...pedidos[idx], ...data, updatedAt: new Date() };
        return { ...pedidos[idx] };
      },
      count: async () => pedidos.length,
      aggregate: async ({ where }: { where?: RecordItem } = {}) => {
        const sum = pedidos
          .filter(o => matchesFilter(o, where))
          .reduce((acc, o) => acc.plus(o.total instanceof Prisma.Decimal ? o.total : new Prisma.Decimal(String(o.total ?? 0))), new Prisma.Decimal(0));
        return { _sum: { total: sum } };
      },
    },

    pago: {
      findUnique: async ({ where }: { where: RecordItem }) => {
        const found = pagos.find(p => matchesFilter(p, where));
        return found ? { ...found } : null;
      },
      update: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        const idx = pagos.findIndex(p => matchesFilter(p, where));
        if (idx === -1) throw new Error('Pago not found');
        pagos[idx] = { ...pagos[idx], ...data, updatedAt: new Date() };
        return { ...pagos[idx] };
      },
      updateMany: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        let count = 0;
        for (let i = 0; i < pagos.length; i += 1) {
          if (matchesFilter(pagos[i], where)) {
            pagos[i] = { ...pagos[i], ...data, updatedAt: new Date() };
            count += 1;
          }
        }
        return { count };
      },
    },

    usuarioAdmin: {
      findUnique: async ({ where }: { where: RecordItem }) => {
        const found = usuariosAdmin.find(u => matchesFilter(u, where));
        return found ? { ...found } : null;
      },
      update: async ({ where, data }: { where: RecordItem; data: RecordItem }) => {
        const idx = usuariosAdmin.findIndex(u => matchesFilter(u, where));
        if (idx === -1) throw new Error('UsuarioAdmin not found');
        usuariosAdmin[idx] = { ...usuariosAdmin[idx], ...data, updatedAt: new Date() };
        return { ...usuariosAdmin[idx] };
      },
    },

    sesionAdmin: {
      findUnique: async ({ where, include }: { where: RecordItem; include?: RecordItem }) => {
        const found = sesionesAdmin.find(s => matchesFilter(s, where));
        if (!found) return null;
        const out = { ...found };
        if (include?.usuario) {
          out.usuario = usuariosAdmin.find(u => u.id === found.usuarioId) ?? null;
        }
        return out;
      },
      create: async ({ data }: { data: RecordItem }) => {
        const item = { id: randomUUID().slice(0, 25), ...data, createdAt: new Date() };
        sesionesAdmin.push(item);
        return { ...item };
      },
      deleteMany: async ({ where }: { where?: RecordItem } = {}) => {
        let count = 0;
        for (let i = sesionesAdmin.length - 1; i >= 0; i -= 1) {
          if (matchesFilter(sesionesAdmin[i], where)) {
            sesionesAdmin.splice(i, 1);
            count += 1;
          }
        }
        return { count };
      },
    },

    eventoAuditoria: {
      create: async ({ data }: { data: RecordItem }) => {
        const item = { id: randomUUID().slice(0, 25), ...data, createdAt: new Date() };
        eventosAuditoria.push(item);
        return { ...item };
      },
    },

    ajusteNegocio: {
      findMany: async ({ where }: { where?: RecordItem } = {}) => ajustes.filter(a => matchesFilter(a, where)).map(a => ({ ...a })),
      upsert: async ({ where, create, update }: { where: RecordItem; create: RecordItem; update: RecordItem }) => {
        const idx = ajustes.findIndex(a => matchesFilter(a, where));
        if (idx >= 0) {
          ajustes[idx] = { ...ajustes[idx], ...update, updatedAt: new Date() };
          return { ...ajustes[idx] };
        }
        const item = { ...create, updatedAt: new Date() };
        ajustes.push(item);
        return { ...item };
      },
    },

    $transaction: async (arg: unknown) => {
      if (Array.isArray(arg)) return Promise.all(arg);
      if (typeof arg === 'function') return (arg as (tx: typeof client) => unknown)(client);
      throw new Error('Unsupported transaction argument');
    },
  };

  return client;
}
