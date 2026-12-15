// Gastos de ingreso de un alquiler: lo que el inquilino pone antes de mudarse.
// Los porcentajes y los meses son editables: varían por jurisdicción y por inmobiliaria.

export type DatosGastos = {
  alquilerMensual: number;
  /** Duración del contrato en meses (los honorarios se calculan sobre el valor total). */
  duracion: number;
  /** Meses de depósito en garantía. */
  mesesDeposito: number;
  /** Meses que se pagan por adelantado (normalmente el primero). */
  mesesAdelantados: number;
  /** Honorarios de la inmobiliaria, % del valor total del contrato. */
  honorariosPct: number;
  /** Sellado, % del valor total del contrato, a cargo del inquilino (la parte que le toque). */
  selladoPct: number;
  /** Otros gastos fijos (informes, certificación de firmas, seguro de caución). */
  otros: number;
};

export type LineaGasto = { clave: string; concepto: string; detalle: string; monto: number };

export type ResultadoGastos = { lineas: LineaGasto[]; total: number; /** Cuántos alquileres mensuales son. */ enAlquileres: number };

/**
 * Valores iniciales para Provincia de Buenos Aires. A CONFIRMAR con un colegio de martilleros antes de usarlos con clientes.
 * Honorarios: Ley 10.973 art. 54, en alquileres entre 1 % y 2 % del total del contrato por cada parte.
 * Sellos (Ley Impositiva 2026): vivienda única exenta hasta la valuación fiscal tope; arriba, 0,5 %; otros alquileres, 1,2 %.
 */
export const GASTOS_POR_DEFECTO = { mesesDeposito: 1, mesesAdelantados: 1, honorariosPct: 2, selladoPct: 0, otros: 0 } as const;

export const HONORARIOS_PBA = { minimo: 1, maximo: 2 } as const;

export const SELLADO_PBA = [
  { clave: 'exenta', texto: 'Vivienda única exenta', pct: 0 },
  { clave: 'vivienda', texto: 'Vivienda sobre el tope', pct: 0.5 },
  { clave: 'otros', texto: 'Otros alquileres', pct: 1.2 },
] as const;

/** Aviso si los honorarios quedan fuera de la escala de la Ley 10.973 para alquileres; null si están dentro. */
export function avisoHonorarios(pct: number): string | null {
  if (!Number.isFinite(pct) || (pct >= HONORARIOS_PBA.minimo && pct <= HONORARIOS_PBA.maximo)) return null;
  return `En Provincia, la escala de la Ley 10.973 para alquileres es de ${HONORARIOS_PBA.minimo} % a ${HONORARIOS_PBA.maximo} % del contrato por parte. ${pct} % queda fuera de escala.`;
}

const pct = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

export function gastosDeIngreso(d: DatosGastos): ResultadoGastos {
  const valores = [d.alquilerMensual, d.duracion, d.mesesDeposito, d.mesesAdelantados, d.honorariosPct, d.selladoPct, d.otros];
  if (valores.some((v) => !Number.isFinite(v) || v < 0) || d.alquilerMensual <= 0) return { lineas: [], total: 0, enAlquileres: 0 };

  const totalContrato = d.alquilerMensual * d.duracion;
  const lineas: LineaGasto[] = [];
  const agregar = (clave: string, concepto: string, detalle: string, monto: number) => { if (monto > 0) lineas.push({ clave, concepto, detalle, monto: Math.round(monto) }); };

  agregar('adelantado', 'Alquiler adelantado', `${d.mesesAdelantados} ${d.mesesAdelantados === 1 ? 'mes' : 'meses'}`, d.alquilerMensual * d.mesesAdelantados);
  agregar('deposito', 'Depósito en garantía', `${d.mesesDeposito} ${d.mesesDeposito === 1 ? 'mes' : 'meses'}`, d.alquilerMensual * d.mesesDeposito);
  agregar('honorarios', 'Honorarios de la inmobiliaria', `${pct(d.honorariosPct)} % del contrato`, totalContrato * d.honorariosPct / 100);
  agregar('sellado', 'Sellado', `${pct(d.selladoPct)} % del contrato`, totalContrato * d.selladoPct / 100);
  agregar('otros', 'Otros gastos', 'informes, firmas, seguro', d.otros);

  const total = lineas.reduce((s, l) => s + l.monto, 0);
  return { lineas, total, enAlquileres: total / d.alquilerMensual };
}
