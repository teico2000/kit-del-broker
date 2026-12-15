// Contratos de alquiler guardados en el teléfono, para volver a calcularlos y
// saber cuándo toca el próximo aumento. Sin cuenta: viven solo en este equipo.

import { calcularCronograma, validar, type Periodo, type TipoIndice } from './ajuste.ts';
import { partesFecha } from './fechas.ts';
import type { Indices } from './indices.ts';

export type ContratoGuardado = {
  id: string;
  referencia: string;
  indice: TipoIndice;
  alquilerInicial: number;
  /** "AAAA-MM-DD" */
  inicio: string;
  frecuencia: number;
  duracion: number;
  rezago: number;
  supuestoMensual: number | null;
  /** Cuándo se guardó, ISO. */
  guardado: string;
};

export type ResumenContrato = {
  contrato: ContratoGuardado;
  vigente: Periodo;
  proximo: Periodo | null;
  /** Días que faltan para el próximo ajuste; null si ya no quedan. */
  diasParaAjuste: number | null;
};

const esContrato = (x: unknown): x is ContratoGuardado => {
  if (!x || typeof x !== 'object') return false;
  const c = x as Record<string, unknown>;
  return typeof c.id === 'string' && typeof c.referencia === 'string' && (c.indice === 'IPC' || c.indice === 'ICL')
    && typeof c.alquilerInicial === 'number' && typeof c.inicio === 'string' && typeof c.frecuencia === 'number'
    && typeof c.duracion === 'number' && typeof c.rezago === 'number' && (c.supuestoMensual === null || typeof c.supuestoMensual === 'number')
    && typeof c.guardado === 'string' && validar({ alquilerInicial: c.alquilerInicial, inicio: c.inicio, frecuencia: c.frecuencia, duracion: c.duracion }) === null;
};

/** Lista desde el archivo guardado; lo roto o lo que no se entiende se descarta. */
export function leerContratos(texto: string | null): ContratoGuardado[] {
  if (!texto) return [];
  try {
    const datos: unknown = JSON.parse(texto);
    return Array.isArray(datos) ? datos.filter(esContrato) : [];
  } catch {
    return [];
  }
}

export const escribirContratos = (lista: ContratoGuardado[]): string => JSON.stringify(lista);

/** Agrega o reemplaza (mismo id). Lo último guardado queda primero. */
export function guardarContrato(lista: ContratoGuardado[], c: ContratoGuardado): ContratoGuardado[] {
  return [c, ...lista.filter((x) => x.id !== c.id)];
}

export const quitarContrato = (lista: ContratoGuardado[], id: string) => lista.filter((x) => x.id !== id);

export function diasEntre(desde: string, hasta: string): number {
  const a = partesFecha(desde);
  const b = partesFecha(hasta);
  if (!a || !b) return NaN;
  return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86_400_000);
}

export function resumir(c: ContratoGuardado, indices: Pick<Indices, 'ipc' | 'icl'>, hoy: string): ResumenContrato {
  const cr = calcularCronograma({ ...c, indices, hoy });
  return { contrato: c, vigente: cr.vigente, proximo: cr.proximo, diasParaAjuste: cr.proximo ? diasEntre(hoy, cr.proximo.desde) : null };
}

/** Primero los que ajustan antes; los terminados, al final. */
export function ordenarPorAjuste(r: ResumenContrato[]): ResumenContrato[] {
  return [...r].sort((a, b) => (a.diasParaAjuste ?? Infinity) - (b.diasParaAjuste ?? Infinity));
}

/** "Hoy", "Mañana", "En 12 días", "Terminado". */
export function cuandoAjusta(dias: number | null): string {
  if (dias === null) return 'Sin ajustes pendientes';
  if (dias <= 0) return 'Ajusta hoy';
  if (dias === 1) return 'Ajusta mañana';
  return `Ajusta en ${dias} días`;
}

/** Días hacia adelante en los que un aumento se muestra en el inicio. */
export const DIAS_AVISO = 30;

/** Contratos con un aumento dentro de los próximos DIAS_AVISO días, el más cercano primero. */
export function proximosAjustes(lista: ContratoGuardado[], indices: Pick<Indices, 'ipc' | 'icl'>, hoy: string): ResumenContrato[] {
  return ordenarPorAjuste(lista.map((c) => resumir(c, indices, hoy))).filter((r) => r.diasParaAjuste !== null && r.diasParaAjuste <= DIAS_AVISO);
}
