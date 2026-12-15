// Lectura de las respuestas de las fuentes oficiales. Puro: lo usa scripts/actualizar-indices.ts y se prueba con datos de ejemplo.

import type { Indices } from './indices.ts';

/** CSV que publica INDEC con el IPC por divisiones y regiones; trae la variación mensual oficial (v_m_IPC). Fuente principal. */
export const URL_IPC_INDEC = 'https://www.indec.gob.ar/ftp/cuadros/economia/serie_ipc_divisiones.csv';
/** IPC nivel general nacional (INDEC, base dic 2016 = 100) en la API de Series de Tiempo de datos.gob.ar. Respaldo si INDEC no responde. */
export const SERIE_IPC = '148.3_INIVELNAL_DICI_M_26';
export const URL_IPC = `https://apis.datos.gob.ar/series/api/series/?ids=${SERIE_IPC}&format=json&limit=5000&start_date=2016-12-01`;
/** ICL (variable 40) en la API de estadísticas del BCRA. */
export const URL_ICL = 'https://api.bcra.gob.ar/estadisticas/v4.0/Monetarias/40';

/** De los niveles mensuales del IPC a la variación % de cada mes, con un decimal (como la publica INDEC). */
export function ipcDesdeNiveles(respuesta: unknown): Indices['ipc'] {
  const datos = (respuesta as { data?: unknown }).data;
  if (!Array.isArray(datos)) throw new Error('La respuesta del IPC no trae "data".');
  const niveles = datos
    .filter((f): f is [string, number] => Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'number')
    .map(([fecha, valor]) => [fecha.slice(0, 7), valor] as const)
    .sort((a, b) => a[0].localeCompare(b[0]));
  const ipc: Indices['ipc'] = {};
  for (let i = 1; i < niveles.length; i++) {
    const [mes, valor] = niveles[i]!;
    ipc[mes] = Math.round((valor / niveles[i - 1]![1] - 1) * 1000) / 10;
  }
  return ipc;
}

/**
 * Variación mensual del nivel general nacional desde el CSV de INDEC (separado por ";", decimales con coma).
 * Columnas: Codigo;Descripcion;Clasificador;Periodo;Indice_IPC;v_m_IPC;v_i_a_IPC;Region. El nivel general es el código 0.
 */
export function ipcDesdeCsvIndec(texto: string): Indices['ipc'] {
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim());
  const cabecera = (lineas[0] ?? '').split(';').map((c) => c.trim().replace(/^"|"$/g, ''));
  const col = (nombre: string) => cabecera.indexOf(nombre);
  const [cCodigo, cPeriodo, cVariacion, cRegion] = [col('Codigo'), col('Periodo'), col('v_m_IPC'), col('Region')];
  if ([cCodigo, cPeriodo, cVariacion, cRegion].some((c) => c < 0)) throw new Error('El CSV del IPC de INDEC no trae las columnas esperadas.');
  const ipc: Indices['ipc'] = {};
  for (const linea of lineas.slice(1)) {
    const c = linea.split(';').map((x) => x.trim().replace(/^"|"$/g, ''));
    if (Number(c[cCodigo]) !== 0 || c[cRegion] !== 'Nacional' || !/^\d{6}$/.test(c[cPeriodo] ?? '')) continue;
    const variacion = Number((c[cVariacion] ?? '').replace(',', '.'));
    if (!Number.isFinite(variacion) || c[cVariacion] === 'NA') continue;
    ipc[`${c[cPeriodo]!.slice(0, 4)}-${c[cPeriodo]!.slice(4)}`] = variacion;
  }
  return ipc;
}

/** Puntos del ICL de una página de la API del BCRA. Acepta el formato agrupado en "detalle" (v4, la vigente) y el plano de la v3, ya dada de baja. */
export function iclDesdeBcra(respuesta: unknown): [string, number][] {
  const resultados = (respuesta as { results?: unknown }).results;
  if (!Array.isArray(resultados)) throw new Error('La respuesta del ICL no trae "results".');
  const filas: unknown[] = resultados.flatMap((r) => (r && typeof r === 'object' && Array.isArray((r as { detalle?: unknown }).detalle) ? (r as { detalle: unknown[] }).detalle : [r]));
  return filas
    .filter((f): f is { fecha: string; valor: number } => !!f && typeof (f as { fecha?: unknown }).fecha === 'string' && typeof (f as { valor?: unknown }).valor === 'number')
    .map((f) => [f.fecha.slice(0, 10), f.valor] as [string, number]);
}

/** Ordena por fecha y saca duplicados (si hay dos valores para el mismo día, queda el último). */
export function normalizarICL(puntos: [string, number][]): [string, number][] {
  const porFecha = new Map(puntos);
  return [...porFecha.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

/** El contenido de src/lib/kit/datosIndices.ts. */
export function archivoDeIndices(ind: Indices): string {
  const ipc = Object.keys(ind.ipc).sort().map((m) => `    '${m}': ${ind.ipc[m]},`).join('\n');
  const icl = ind.icl.map(([f, v]) => `    ['${f}', ${v}],`).join('\n');
  return `// Índices empaquetados en la app: son los que se usan sin conexión.
// ESTE ARCHIVO SE REGENERA con \`npm run indices\` (baja el IPC de INDEC y el ICL del BCRA). No editar a mano.

import type { Indices } from './indices.ts';

export const INDICES_EMPAQUETADOS: Indices = {
  provisorio: ${ind.provisorio},
  actualizado: '${ind.actualizado}',
  ipc: {
${ipc}
  },
  icl: [
${icl}
  ],
};
`;
}
