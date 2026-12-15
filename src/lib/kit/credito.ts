// Crédito hipotecario UVA: cuota inicial (sistema francés), ingreso que pide
// el banco y efectivo que hace falta. Se calcula en dólares y se pasa a pesos
// con el tipo de cambio que carga el broker: no hace falta el valor de la UVA.

export type DatosCredito = {
  /** Precio de la propiedad, en dólares. */
  precio: number;
  /** % del precio que presta el banco. */
  financiadoPct: number;
  plazoAnios: number;
  /** Tasa nominal anual, en %. */
  tnaPct: number;
  /** Pesos por dólar. */
  tipoCambio: number;
  /** Gastos de compra y del crédito (escritura, sellos, comisión, tasación), % del precio. */
  gastosPct: number;
  /** Tope de la primera cuota sobre el ingreso neto, en %. */
  cuotaIngresoPct: number;
};

export type ResultadoCredito = {
  prestamoUsd: number;
  prestamoPesos: number;
  cuotaUsd: number;
  cuotaPesos: number;
  /** Ingreso neto mensual (en pesos) que pide el banco para esa cuota. */
  ingresoNecesario: number;
  anticipoUsd: number;
  gastosUsd: number;
  /** Anticipo más gastos: lo que el comprador tiene que tener ahorrado. */
  efectivoUsd: number;
  cuotas: number;
};

/** Referencias de diciembre de 2026 (prensa): bancos financian 75 % a 80 %, a 20 o 25 años, con TNA cerca de 6,5 % a 7,5 %, y la cuota no puede pasar el 25 % del ingreso. */
export const CREDITO_POR_DEFECTO = { financiadoPct: 75, plazoAnios: 20, tnaPct: 7, gastosPct: 8, cuotaIngresoPct: 25 } as const;
export const PLAZOS = [10, 15, 20, 25, 30] as const;

/** Factor de la cuota francesa: cuota = capital × factor. */
export function factorCuota(tnaPct: number, cuotas: number): number {
  const i = tnaPct / 100 / 12;
  if (i === 0) return 1 / cuotas;
  return i / (1 - (1 + i) ** -cuotas);
}

export function credito(d: DatosCredito): ResultadoCredito | null {
  const valores = Object.values(d);
  if (valores.some((v) => !Number.isFinite(v) || v < 0)) return null;
  if (d.precio <= 0 || d.tipoCambio <= 0 || d.plazoAnios <= 0 || d.financiadoPct <= 0 || d.financiadoPct > 100 || d.cuotaIngresoPct <= 0 || d.tnaPct > 100) return null;
  const cuotas = Math.round(d.plazoAnios * 12);
  const prestamoUsd = (d.precio * d.financiadoPct) / 100;
  const cuotaUsd = prestamoUsd * factorCuota(d.tnaPct, cuotas);
  const cuotaPesos = cuotaUsd * d.tipoCambio;
  const anticipoUsd = d.precio - prestamoUsd;
  const gastosUsd = (d.precio * d.gastosPct) / 100;
  return {
    prestamoUsd, prestamoPesos: prestamoUsd * d.tipoCambio, cuotaUsd, cuotaPesos,
    ingresoNecesario: cuotaPesos / (d.cuotaIngresoPct / 100), anticipoUsd, gastosUsd, efectivoUsd: anticipoUsd + gastosUsd, cuotas,
  };
}

/** Al revés: con este ingreso neto en pesos, hasta cuánto le prestan y qué propiedad alcanza (en dólares). */
export function alcanceConIngreso(ingresoPesos: number, d: Omit<DatosCredito, 'precio' | 'gastosPct'>): { prestamoMaxUsd: number; propiedadMaxUsd: number } | null {
  if (!Number.isFinite(ingresoPesos) || ingresoPesos <= 0 || !(d.tipoCambio > 0) || !(d.plazoAnios > 0) || !(d.financiadoPct > 0)) return null;
  const cuotaMaxUsd = (ingresoPesos * d.cuotaIngresoPct) / 100 / d.tipoCambio;
  const prestamoMaxUsd = cuotaMaxUsd / factorCuota(d.tnaPct, Math.round(d.plazoAnios * 12));
  return { prestamoMaxUsd, propiedadMaxUsd: prestamoMaxUsd / (d.financiadoPct / 100) };
}
