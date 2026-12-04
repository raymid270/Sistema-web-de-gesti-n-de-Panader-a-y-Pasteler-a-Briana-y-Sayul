import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ConfiguracionService {
  constructor(private readonly config: ConfigService, @Optional() private readonly prisma?: PrismaService) {}

  datosNegocio() {
    return {
      nombreComercial: this.config.get('BUSINESS_NAME', 'Panadería y Pastelería Briana y Sayul'),
      telefonoWhatsapp: this.config.get('BUSINESS_WHATSAPP', '51918304067'),
      moneda: 'PEN',
      zonaHoraria: 'America/Lima',
    };
  }

  async datosNegocioPublicos() {
    const rows = this.prisma ? await this.prisma.ajusteNegocio.findMany({
      where: { clave: { in: ['nombreComercial', 'telefonoWhatsapp', 'direccion', 'horario', 'moneda', 'zonaHoraria'] } },
    }) : [];
    const stored = Object.fromEntries(rows.map(({ clave, valor }) => [clave, valor]));
    const defaults = this.datosNegocio();
    return {
      nombreComercial: stored.nombreComercial ?? defaults.nombreComercial,
      telefonoWhatsapp: stored.telefonoWhatsapp ?? defaults.telefonoWhatsapp,
      direccion: stored.direccion ?? 'Av. Principal 245, Arequipa',
      horario: stored.horario ?? 'Lun–Sáb, 7:00 a. m. – 8:00 p. m.',
      moneda: stored.moneda ?? defaults.moneda,
      zonaHoraria: stored.zonaHoraria ?? defaults.zonaHoraria,
    };
  }
}
