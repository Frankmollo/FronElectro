export const CODIGO_CATASTRAL_REGEX = /\d{2}\.\d{3}\.\d+\.\d+-\d+/;

const LAT_BASE = -17.78332;
const LNG_BASE = -63.18214;

export type UbicacionGPS = {
  codigo: string;
  distrito: number;
  uv: number;
  manzano: number;
  lat: number;
  lng: number;
  googleMapsUrl: string;
  fuente?: 'sector' | 'direccion' | 'coordenadas';
};

export function extraerCodigoCatastral(...fuentes: (string | null | undefined)[]): string | null {
  for (const fuente of fuentes) {
    if (!fuente) continue;
    const match = fuente.trim().match(CODIGO_CATASTRAL_REGEX);
    if (match) return match[0];
  }
  return null;
}

export function simularUbicacionGPS(codigoUbicacion: string): UbicacionGPS | { error: string } {
  try {
    const partes = codigoUbicacion.split('.');
    if (partes.length < 4) throw new Error('Formato inválido');

    const distrito = parseInt(partes[0], 10);
    const uv = parseInt(partes[1], 10);
    const manzano = parseInt(partes[2], 10);

    const factorAnillo = uv > 1 ? uv * 0.0015 : 0;
    const dirLat = uv % 2 === 0 ? 1 : -1;
    const dirLng = uv % 3 === 0 ? 1 : -1;

    const offsetUV_Lat = factorAnillo * dirLat;
    const offsetUV_Lng = factorAnillo * dirLng;
    const offsetManzano_Lat = manzano * 0.00012;
    const offsetManzano_Lng = manzano * 0.00015 * -1;

    const latitudFinal = LAT_BASE + offsetUV_Lat + offsetManzano_Lat;
    const longitudFinal = LNG_BASE + offsetUV_Lng + offsetManzano_Lng;

    return {
      codigo: codigoUbicacion,
      distrito,
      uv,
      manzano,
      lat: parseFloat(latitudFinal.toFixed(6)),
      lng: parseFloat(longitudFinal.toFixed(6)),
      googleMapsUrl: `https://www.google.com/maps?q=${latitudFinal.toFixed(6)},${longitudFinal.toFixed(6)}`,
    };
  } catch {
    return { error: `No se pudo simular el código ${codigoUbicacion}` };
  }
}

export function resolverUbicacionExpediente(exp: {
  sector?: string | null;
  direccion?: string | null;
}): UbicacionGPS | null {
  const codigo = extraerCodigoCatastral(exp.sector, exp.direccion);
  if (!codigo) return null;

  const result = simularUbicacionGPS(codigo);
  if ('error' in result) return null;

  return {
    ...result,
    fuente: extraerCodigoCatastral(exp.sector) ? 'sector' : 'direccion',
  };
}
