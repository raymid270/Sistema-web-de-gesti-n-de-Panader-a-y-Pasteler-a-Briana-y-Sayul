import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';

export type AdminRequest = {
  headers: { cookie?: string };
  ip: string;
  admin: { id: string; email: string; nombre: string; rol: string };
  adminSessionToken?: string;
};

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const token = request.headers.cookie
      ?.split(';')
      .map(cookie => cookie.trim())
      .find(cookie => cookie.startsWith('pangest_admin='))
      ?.slice('pangest_admin='.length);

    if (!token) throw new UnauthorizedException('Inicia sesión para continuar.');

    const session = await this.prisma.sesionAdmin.findUnique({
      where: { tokenHash: createHash('sha256').update(token).digest('hex') },
      include: { usuario: true },
    });

    if (!session || session.expiraEn <= new Date() || !session.usuario.activo) {
      throw new UnauthorizedException('La sesión expiró. Vuelve a iniciar sesión.');
    }

    request.admin = {
      id: session.usuario.id,
      email: session.usuario.email,
      nombre: session.usuario.nombre,
      rol: session.usuario.rol,
    };
    request.adminSessionToken = token;
    return true;
  }
}
