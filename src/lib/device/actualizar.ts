import Constants from 'expo-constants';
import { Directory, File, Paths } from 'expo-file-system';
import { Linking, Platform } from 'react-native';
import InstaladorApk from '../../../modules/instalador-apk';
import { hayNueva, leerRelease, URL_RELEASES, URL_ULTIMO_RELEASE, type VersionNueva } from '../kit/actualizacion';

const ESPERA_MS = 8000;

/** La versión instalada ("0.1.13"); la pone app.config.js al armar el APK. */
export function versionInstalada(): string | null {
  return Constants.expoConfig?.version ?? null;
}

/**
 * Pregunta a GitHub por el último Release. Sin señal, con GitHub caído o en
 * desarrollo devuelve null sin hacer ruido: la app sigue andando igual.
 */
export async function buscarVersionNueva(): Promise<VersionNueva | null> {
  if (Platform.OS !== 'android' || __DEV__) return null;
  const control = new AbortController();
  const corte = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    const r = await fetch(URL_ULTIMO_RELEASE, { headers: { Accept: 'application/vnd.github+json' }, signal: control.signal });
    if (!r.ok) return null;
    const release = leerRelease(await r.json());
    return hayNueva(versionInstalada(), release) ? release : null;
  } catch {
    return null;
  } finally {
    clearTimeout(corte);
  }
}

function carpeta(): Directory {
  const c = new Directory(Paths.cache, 'actualizacion');
  c.create({ idempotent: true, intermediates: true });
  return c;
}

/** Borra APKs viejos que quedaron de actualizaciones anteriores. */
function limpiar(menos: string): void {
  try {
    for (const f of carpeta().list()) if (f instanceof File && f.name !== menos) f.delete();
  } catch {
    // No importa: es caché.
  }
}

/**
 * Baja el APK nuevo (con avance de 0 a 1) y abre el instalador de Android.
 * La persona solo toca "Instalar"; Android no permite saltear ese paso fuera de
 * Play Store. La primera vez, además, pide permitir instalar desde el Kit.
 */
export async function bajarEInstalar(v: VersionNueva, alAvanzar: (fraccion: number) => void): Promise<void> {
  limpiar(v.archivo);
  const destino = new File(carpeta(), v.archivo);
  // Si ya se bajó entera (por ejemplo, la persona canceló el instalador), no se baja de nuevo.
  if (!destino.exists || (v.bytes !== null && destino.size !== v.bytes)) {
    if (destino.exists) destino.delete();
    const tarea = File.createDownloadTask(v.urlApk, destino, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = totalBytes > 0 ? totalBytes : v.bytes ?? 0;
        if (total > 0) alAvanzar(Math.min(1, bytesWritten / total));
      },
    });
    const bajado = await tarea.downloadAsync();
    if (!bajado) throw new Error('La descarga se cortó. Probá de nuevo.');
  }
  alAvanzar(1);
  InstaladorApk.instalar(destino.uri);
}

/** Plan B: abre la página del último Release en el navegador para bajarlo a mano. */
export function abrirDescargaManual(): void {
  void Linking.openURL(URL_RELEASES);
}
