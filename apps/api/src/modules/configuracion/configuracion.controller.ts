import { Controller, Get } from '@nestjs/common';
import { ConfiguracionService } from './configuracion.service';

@Controller('configuracion')
export class ConfiguracionController {
  constructor(private readonly configuracion: ConfiguracionService) {}

  @Get('negocio')
  obtenerDatosNegocio() {
    return this.configuracion.datosNegocioPublicos();
  }
}
