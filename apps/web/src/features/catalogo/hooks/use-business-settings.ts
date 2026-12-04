import { useEffect, useState } from 'react';
import { getApiBaseUrl } from '../../../app/api-url';

export type BusinessSettings = {
  nombreComercial: string;
  telefonoWhatsapp: string;
  direccion: string;
  horario: string;
  moneda: string;
  zonaHoraria: string;
};

const emptySettings: BusinessSettings = {
  nombreComercial: '',
  telefonoWhatsapp: '',
  direccion: '',
  horario: '',
  moneda: 'PEN',
  zonaHoraria: 'America/Lima',
};

export function useBusinessSettings() {
  const [settings, setSettings] = useState(emptySettings);

  useEffect(() => {
    const api = getApiBaseUrl();
    fetch(`${api}/api/v1/configuracion/negocio`)
      .then(response => response.ok ? response.json() : Promise.reject(new Error('No pudimos cargar los datos del negocio.')))
      .then(data => setSettings({ ...emptySettings, ...data }))
      .catch(error => console.error('No se pudo cargar la configuración desde la base de datos.', error));
  }, []);

  return settings;
}
