// Los datos del ajuste viajan de la pantalla de carga al cronograma como
// parámetros de la ruta (texto). Acá se arman y se vuelven a leer.

import type { TipoIndice } from './ajuste.ts';
import { partesFecha } from './fechas.ts';

export type EntradaAjuste = {
  indice: TipoIndice;
  referencia: string;
  alquiler: number;
  inicio: string;
  duracion: number;
  frecuencia: number;
  rezago: number;
  supuesto: number | null;
  /** Contrato guardado del que viene, si viene de uno. */
  id?: string;
};

export function aParametros(e: EntradaAjuste): Record<string, string> {
  const p: Record<string, string> = {
    indice: e.indice, referencia: e.referencia, alquiler: String(e.alquiler), inicio: e.inicio,
    duracion: String(e.duracion), frecuencia: String(e.frecuencia), rezago: String(e.rezago), supuesto: e.supuesto === null ? '' : String(e.supuesto),
  };
  if (e.id) p.id = e.id;
  return p;
}

export function deParametros(p: Record<string, string | string[] | undefined>): EntradaAjuste | null {
  const s = (k: string) => { const v = p[k]; return Array.isArray(v) ? v[0] ?? '' : v ?? ''; };
  const n = (k: string) => Number(s(k));
  const indice = s('indice') === 'ICL' ? 'ICL' : 'IPC';
  const e: EntradaAjuste = {
    indice, referencia: s('referencia'), alquiler: n('alquiler'), inicio: s('inicio'), duracion: n('duracion'),
    frecuencia: n('frecuencia'), rezago: n('rezago') === 1 ? 1 : 2, supuesto: s('supuesto') === '' ? null : n('supuesto'),
    id: s('id') || undefined,
  };
  if (!(e.alquiler > 0) || !partesFecha(e.inicio) || !(e.duracion > 0) || !(e.frecuencia > 0)) return null;
  return e;
}
