// Series de índices que usa el Kit: IPC (INDEC) e ICL (BCRA).
// Las funciones son puras: los datos entran por parámetro, así se prueban con series inventadas
// y la app puede usar los empaquetados (datosIndices.ts) o los que se bajen cuando hay red.

import { mesDeFecha, mesesEntre, sumarMes, type Mes } from './fechas.ts';

export type Indices = {
  /** Variación mensual del IPC nivel general, en %, por mes "AAAA-MM". */
  ipc: Record<Mes, number>;
  /** Valores diarios del ICL, ordenados por fecha: [fecha "AAAA-MM-DD", valor]. */
  icl: [string, number][];
  /** Cuándo se armó este juego de datos ("AAAA-MM-DD"). */
  actualizado: string;
  /** true si los números no se bajaron de la fuente oficial: hay que verificarlos antes de mandarlos a un cliente. */
  provisorio: boolean;
};

export type VariacionMensual = { mes: Mes; variacion: number; supuesta: boolean };

/** Último mes con IPC cargado, o null si no hay ninguno. */
export function ultimoMesIPC(ipc: Indices['ipc']): Mes | null {
  const meses = Object.keys(ipc).sort();
  return meses.length ? meses[meses.length - 1]! : null;
}

/** Última fecha con ICL cargado, o null. */
export function ultimaFechaICL(icl: Indices['icl']): string | null {
  return icl.length ? icl[icl.length - 1]![0] : null;
}

/**
 * Las variaciones mensuales de `desde` a `hasta` (ambos incluidos).
 * Los meses que faltan se completan con `supuesto` (% mensual) y quedan marcados;
 * si no hay supuesto, `faltantes` dice cuáles son y `factor` es null.
 */
export function variacionesIPC(ipc: Indices['ipc'], desde: Mes, hasta: Mes, supuesto: number | null): {
  meses: VariacionMensual[];
  faltantes: Mes[];
  factor: number | null;
} {
  const meses: VariacionMensual[] = [];
  const faltantes: Mes[] = [];
  const n = mesesEntre(desde, hasta);
  for (let i = 0; i <= n; i++) {
    const mes = sumarMes(desde, i);
    const v = ipc[mes];
    if (v !== undefined) meses.push({ mes, variacion: v, supuesta: false });
    else if (supuesto !== null) meses.push({ mes, variacion: supuesto, supuesta: true });
    else faltantes.push(mes);
  }
  const factor = faltantes.length ? null : meses.reduce((f, m) => f * (1 + m.variacion / 100), 1);
  return { meses, faltantes, factor };
}

/**
 * Valor del ICL en una fecha: el último publicado hasta ese día.
 * Si la fecha es posterior al último dato, se proyecta con `supuesto` (% mensual, capitalizado por mes).
 * Devuelve null si no hay dato anterior a la fecha o si hace falta proyectar y no hay supuesto.
 */
export function valorICL(icl: Indices['icl'], fecha: string, supuesto: number | null): { valor: number; supuesto: boolean } | null {
  if (!icl.length || fecha < icl[0]![0]) return null;
  // Búsqueda binaria del último punto con fecha <= la pedida.
  let lo = 0;
  let hi = icl.length - 1;
  while (lo < hi) {
    const medio = Math.ceil((lo + hi) / 2);
    if (icl[medio]![0] <= fecha) lo = medio;
    else hi = medio - 1;
  }
  const [fechaUltimo, valor] = icl[lo]!;
  if (lo < icl.length - 1 || fecha === fechaUltimo) return { valor, supuesto: false };
  // Más allá del último dato.
  if (supuesto === null) return null;
  const meses = Math.max(0, mesesEntre(mesDeFecha(fechaUltimo), mesDeFecha(fecha)) + (Number(fecha.slice(8)) - Number(fechaUltimo.slice(8))) / 30);
  return { valor: valor * Math.pow(1 + supuesto / 100, meses), supuesto: true };
}

/** Promedio simple de las últimas `n` variaciones del IPC: sugerencia de supuesto para proyectar. */
export function promedioIPC(ipc: Indices['ipc'], n = 3): number | null {
  const meses = Object.keys(ipc).sort().slice(-n);
  if (!meses.length) return null;
  return meses.reduce((s, m) => s + ipc[m]!, 0) / meses.length;
}
