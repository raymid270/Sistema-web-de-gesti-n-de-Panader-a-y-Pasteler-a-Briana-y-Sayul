import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

function verifyPassword(password: string, encoded: string): boolean {
  const [salt, expectedHex] = encoded.split(':');
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

@Injectable()
export class AdminAuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login(email: string, password: string) {
    const user = await this.prisma.usuarioAdmin.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user?.activo || !verifyPassword(password, user.passwordHash)) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    const token = randomBytes(32).toString('hex');
    const expiraEn = new Date(Date.now() + SESSION_TTL_MS);
    await this.prisma.$transaction([
      this.prisma.sesionAdmin.deleteMany({ where: { expiraEn: { lte: new Date() } } }),
      this.prisma.sesionAdmin.create({
        data: { tokenHash: createHash('sha256').update(token).digest('hex'), usuarioId: user.id, expiraEn },
      }),
      this.prisma.usuarioAdmin.update({ where: { id: user.id }, data: { ultimoAcceso: new Date() } }),
      this.prisma.eventoAuditoria.create({
        data: { usuarioId: user.id, accion: 'LOGIN', entidad: 'sesion' },
      }),
    ]);

    return {
      token,
      user: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
      expiresAt: expiraEn,
    };
  }

  async logout(token?: string): Promise<void> {
    if (!token) return;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await this.prisma.sesionAdmin.findUnique({ where: { tokenHash } });
    await this.prisma.sesionAdmin.deleteMany({ where: { tokenHash } });
    if (session) {
      await this.prisma.eventoAuditoria.create({
        data: { usuarioId: session.usuarioId, accion: 'LOGOUT', entidad: 'sesion' },
      });
    }
  }
}
