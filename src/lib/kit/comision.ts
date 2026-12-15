// Mi comisión: de una operación, cuánto cobra la inmobiliaria, cuánto le toca
// al broker y cuánto le queda después de impuestos.

export type DatosComision = {
  precio: number;
  /** Comisión cobrada a cada parte, % del precio (o del contrato, en alquileres). */
  compradorPct: number;
  vendedorPct: number;
  /** Si se comparte con otra inmobiliaria: % que queda para la tuya (100 si no se comparte). */
  paraTuInmobiliariaPct: number;
  /** Tu parte de lo que cobra tu inmobiliaria, en % (100 si trabajás por tu cuenta). */
  tuParticipacionPct: number;
  /** Impuestos y retenciones sobre lo tuyo (Ingresos Brutos, monotributo, etc.), en %. */
  descuentosPct: number;
};

export type ResultadoComision = {
  total: number;
  paraTuInmobiliaria: number;
  compartido: number;
  tuParte: number;
  descuentos: number;
  neto: number;
};

export const COMISION_POR_DEFECTO = { compradorPct: 3, vendedorPct: 3, paraTuInmobiliariaPct: 100, tuParticipacionPct: 100, descuentosPct: 0 } as const;
export const COMPARTIDA = [{ pct: 100, texto: 'No se comparte' }, { pct: 50, texto: 'Mitad y mitad' }] as const;

export function comision(d: DatosComision): ResultadoComision | null {
  if (Object.values(d).some((v) => !Number.isFinite(v) || v < 0) || d.precio <= 0) return null;
  if (d.paraTuInmobiliariaPct > 100 || d.tuParticipacionPct > 100 || d.descuentosPct > 100) return null;
  const total = (d.precio * (d.compradorPct + d.vendedorPct)) / 100;
  const paraTuInmobiliaria = (total * d.paraTuInmobiliariaPct) / 100;
  const tuParte = (paraTuInmobiliaria * d.tuParticipacionPct) / 100;
  const descuentos = (tuParte * d.descuentosPct) / 100;
  return { total, paraTuInmobiliaria, compartido: total - paraTuInmobiliaria, tuParte, descuentos, neto: tuParte - descuentos };
}
