// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { ConfiguracionService } from './configuracion.service';

describe('[Component: Configuracion][Core][Fast] datosNegocio', () => {
  it('devuelve identidad, moneda y zona horaria configuradas para el negocio', () => {
    const config = { get: vi.fn((_key: string, fallback: string) => fallback) };
    const service = new ConfiguracionService(config as never);

    expect(service.datosNegocio()).toEqual({
      nombreComercial: 'Panadería y Pastelería Briana y Sayul',
      telefonoWhatsapp: '51918304067',
      moneda: 'PEN',
      zonaHoraria: 'America/Lima',
    });
    expect(config.get).toHaveBeenCalledWith('BUSINESS_NAME', expect.any(String));
    expect(config.get).toHaveBeenCalledWith('BUSINESS_WHATSAPP', '51918304067');
  });
});
