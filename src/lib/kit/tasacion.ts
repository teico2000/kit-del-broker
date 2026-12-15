// Tasación rápida por comparables: el broker carga 3 a 5 propiedades parecidas
// y la app saca el valor por m² homologado y un rango para hablar con el dueño.

export type Comparable = {
  referencia: string;
  precio: number;
  metros: number;
  /** Publicada (precio de aviso) o vendida (precio de cierre). A las publicadas se les descuenta la negociación. */
  publicada: boolean;
  /** Ajuste por diferencias con la propiedad a tasar (estado, piso, cochera, ubicación), en %. Puede ser negativo. */
  ajustePct: number;
};

export type DatosTasacion = {
  metros: number;
  comparables: Comparable[];
  /** Descuento típico entre lo publicado y lo que se cierra, en %. */
  negociacionPct: number;
  /** Lo que pide el dueño, para compararlo; null si no lo dijo. */
  pideDueno: number | null;
};

export type ComparableHomologado = Comparable & { m2: number; m2Homologado: number };

export type ResultadoTasacion = {
  comparables: ComparableHomologado[];
  m2Promedio: number;
  m2Mediana: number;
  /** Valor sugerido: mediana del m² homologado por la superficie. */
  sugerido: number;
  minimo: number;
  maximo: number;
  /** Cuánto se aparta lo que pide el dueño del sugerido, en %; null si no pide nada. */
  diferenciaPct: number | null;
  avisos: string[];
};

/** Mínimo de comparables para dar un valor; con menos de RECOMENDADOS se avisa. */
export const MINIMO_COMPARABLES = 2;
export const RECOMENDADOS = 3;
export const NEGOCIACION_POR_DEFECTO = 5;
/** Hasta cuánto de diferencia con el sugerido se considera "en precio". */
export const MARGEN_EN_PRECIO = 5;

const valido = (c: Comparable) => Number.isFinite(c.precio) && Number.isFinite(c.metros) && c.precio > 0 && c.metros > 0 && Number.isFinite(c.ajustePct) && c.ajustePct > -100;

function mediana(v: number[]): number {
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}

export function tasar(d: DatosTasacion): ResultadoTasacion | null {
  if (!Number.isFinite(d.metros) || d.metros <= 0) return null;
  if (!Number.isFinite(d.negociacionPct) || d.negociacionPct < 0 || d.negociacionPct >= 100) return null;
  const comparables = d.comparables.filter(valido).map((c) => {
    const m2 = c.precio / c.metros;
    const m2Homologado = m2 * (c.publicada ? 1 - d.negociacionPct / 100 : 1) * (1 + c.ajustePct / 100);
    return { ...c, m2, m2Homologado };
  });
  if (comparables.length < MINIMO_COMPARABLES) return null;

  const valores = comparables.map((c) => c.m2Homologado);
  const m2Mediana = mediana(valores);
  const m2Promedio = valores.reduce((a, b) => a + b, 0) / valores.length;
  const sugerido = m2Mediana * d.metros;
  const avisos: string[] = [];
  if (comparables.length < RECOMENDADOS) avisos.push(`Con ${comparables.length} comparables el valor es poco firme: lo ideal son 3 a 5.`);
  const dispersion = (Math.max(...valores) - Math.min(...valores)) / m2Mediana;
  if (dispersion > 0.4) avisos.push('Los comparables están muy desparejos: revisá que sean de verdad parecidos o ajustalos.');
  const diferenciaPct = d.pideDueno !== null && d.pideDueno > 0 ? ((d.pideDueno - sugerido) / sugerido) * 100 : null;

  return {
    comparables,
    m2Promedio,
    m2Mediana,
    sugerido,
    minimo: Math.min(...valores) * d.metros,
    maximo: Math.max(...valores) * d.metros,
    diferenciaPct,
    avisos,
  };
}

/** Frase corta sobre lo que pide el dueño. Null si no pide nada. */
export function veredictoPrecio(diferenciaPct: number | null): { texto: string; tono: 'exito' | 'advertencia' | 'info' } | null {
  if (diferenciaPct === null) return null;
  const d = Math.round(diferenciaPct);
  if (Math.abs(diferenciaPct) <= MARGEN_EN_PRECIO) return { tono: 'exito', texto: 'Lo que pide el dueño está en precio.' };
  if (diferenciaPct > 0) return { tono: 'advertencia', texto: `Lo que pide el dueño está ${d} % arriba del valor sugerido: puede tardar en venderse.` };
  return { tono: 'info', texto: `Lo que pide el dueño está ${-d} % abajo del valor sugerido: se puede pedir más.` };
}
