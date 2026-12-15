// Baja el IPC (INDEC) y el ICL (BCRA) y reescribe src/lib/kit/datosIndices.ts.
// Uso, en la raíz del repo:  npm run indices
// IPC: primero el CSV de www.indec.gob.ar; si no responde, la API de apis.datos.gob.ar.
// ICL: API de estadísticas v4.0 de api.bcra.gob.ar (la v3.0 responde 410). No usa dependencias.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { archivoDeIndices, iclDesdeBcra, ipcDesdeCsvIndec, ipcDesdeNiveles, normalizarICL, URL_ICL, URL_IPC, URL_IPC_INDEC } from '../src/lib/kit/fuentes.ts';
import type { Indices } from '../src/lib/kit/indices.ts';

const DESTINO = fileURLToPath(new URL('../src/lib/kit/datosIndices.ts', import.meta.url));
/** El ICL existe desde la ley 27.551 (julio de 2020). */
const ICL_DESDE = '2020-07-01';
const PAGINA = 1000;
const ESPERA_MS = 60_000;

async function pedir(url: string, accept: string): Promise<Response> {
  const r = await fetch(url, { headers: { Accept: accept }, signal: AbortSignal.timeout(ESPERA_MS) });
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`);
  return r;
}

async function json(url: string): Promise<unknown> {
  return (await pedir(url, 'application/json')).json();
}

async function bajarIPC(): Promise<Indices['ipc']> {
  try {
    // INDEC publica el CSV en Latin-1.
    const bytes = await (await pedir(URL_IPC_INDEC, '*/*')).arrayBuffer();
    return ipcDesdeCsvIndec(new TextDecoder('latin1').decode(bytes));
  } catch (e) {
    console.warn(`IPC: INDEC no respondió (${(e as Error).message}); pruebo con datos.gob.ar.`);
    return ipcDesdeNiveles(await json(URL_IPC));
  }
}

async function bajarICL(hasta: string): Promise<[string, number][]> {
  const puntos: [string, number][] = [];
  for (let offset = 0; offset < 20000; offset += PAGINA) {
    const pagina = iclDesdeBcra(await json(`${URL_ICL}?desde=${ICL_DESDE}&hasta=${hasta}&limit=${PAGINA}&offset=${offset}`));
    puntos.push(...pagina);
    if (pagina.length < PAGINA) break;
  }
  return normalizarICL(puntos);
}

const hoy = new Date().toISOString().slice(0, 10);
const [ipc, icl] = await Promise.all([bajarIPC(), bajarICL(hoy)]);
if (Object.keys(ipc).length < 12) throw new Error('El IPC vino con menos de 12 meses: no se reescribe nada.');
if (icl.length < 100) throw new Error('El ICL vino con menos de 100 días: no se reescribe nada.');

writeFileSync(DESTINO, archivoDeIndices({ provisorio: false, actualizado: hoy, ipc, icl }));
const meses = Object.keys(ipc).sort();
console.log(`IPC: ${meses[0]} a ${meses[meses.length - 1]} · ICL: ${icl[0]![0]} a ${icl[icl.length - 1]![0]} (${icl.length} días)`);
