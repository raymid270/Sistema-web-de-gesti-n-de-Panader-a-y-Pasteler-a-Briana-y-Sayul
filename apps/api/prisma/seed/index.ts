import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';

const prisma = new PrismaClient();

function passwordHash(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error('Define ADMIN_EMAIL y una ADMIN_PASSWORD de al menos 12 caracteres en apps/api/.env antes del seed.');
  }

  await prisma.usuarioAdmin.upsert({
    where: { email },
    update: { nombre: process.env.ADMIN_NAME ?? 'Administración PanGest', passwordHash: passwordHash(password), activo: true },
    create: {
      nombre: process.env.ADMIN_NAME ?? 'Administración PanGest',
      email,
      passwordHash: passwordHash(password),
      rol: 'ADMIN',
    },
  });

  const categories = [
    { nombre: 'Panes', slug: 'panes', orden: 1, descripcion: 'Panes artesanales recién horneados.' },
    { nombre: 'Dulces', slug: 'dulces', orden: 2, descripcion: 'Pasteles y dulces para compartir.' },
    { nombre: 'Salados', slug: 'salados', orden: 3, descripcion: 'Opciones saladas preparadas cada día.' },
    { nombre: 'Bebidas', slug: 'bebidas', orden: 4, descripcion: 'Bebidas para acompañar tus favoritos.' },
  ];
  for (const category of categories) {
    await prisma.categoria.upsert({ where: { slug: category.slug }, update: {}, create: category });
  }

  const breads = await prisma.categoria.findUniqueOrThrow({ where: { slug: 'panes' } });
  const sweets = await prisma.categoria.findUniqueOrThrow({ where: { slug: 'dulces' } });
  const products = [
    { nombre: 'Pan campesino', slug: 'pan-campesino', descripcion: 'Corteza crujiente, miga suave.', precio: '8.00', imagenUrl: 'https://images.unsplash.com/photo-1585478259715-876acc5be8eb?auto=format&fit=crop&w=700&q=80', categoriaId: breads.id, destacado: true, stock: 20 },
    { nombre: 'Croissant de mantequilla', slug: 'croissant', descripcion: 'Hojaldre hecho con paciencia.', precio: '6.50', imagenUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80', categoriaId: sweets.id, destacado: true, stock: 18 },
    { nombre: 'Pan de anís', slug: 'pan-de-anis', descripcion: 'Un toque dulce de nuestra tierra.', precio: '5.00', imagenUrl: 'https://images.unsplash.com/photo-1608198093002-ad4e005484df?auto=format&fit=crop&w=700&q=80', categoriaId: breads.id, stock: 15 },
  ];
  for (const product of products) {
    await prisma.producto.upsert({ where: { slug: product.slug }, update: {}, create: product });
  }

  const settings = [
    ['nombreComercial', 'Panadería y Pastelería Briana y Sayul'],
    ['telefonoWhatsapp', '51918304067'],
    ['direccion', 'Av. Principal 245, Arequipa'],
    ['horario', 'Lun–Sáb, 7:00 a. m. – 8:00 p. m.'],
    ['moneda', 'PEN'],
    ['zonaHoraria', 'America/Lima'],
  ] as const;
  for (const [clave, valor] of settings) {
    await prisma.ajusteNegocio.upsert({ where: { clave }, update: {}, create: { clave, valor } });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async error => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
