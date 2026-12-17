/**
 * Actualización del Kit fuera de Play Store: cada push a main publica un
 * Release en GitHub con el APK firmado (tag "v0.1.N", N = número de build).
 * La app pregunta por el último Release y compara ese N con el suyo.
 * Todo lo de acá es lógica pura (sin red ni teléfono) para poder probarla.
 */

export const REPO_KIT = 'teico2000/kit-del-broker';
export const URL_ULTIMO_RELEASE = `https://api.github.com/repos/${REPO_KIT}/releases/latest`;
/** Página para bajarlo a mano si algo falla. */
export const URL_RELEASES = `https://github.com/${REPO_KIT}/releases/latest`;

export type VersionNueva = {
  /** "0.1.14" */
  version: string;
  /** El número de build (el último número de la versión). */
  codigo: number;
  /** Link directo al APK. */
  urlApk: string;
  /** Nombre del archivo del APK, para guardarlo con ese nombre. */
  archivo: string;
  /** Tamaño en bytes, si GitHub lo informa. */
  bytes: number | null;
  /** Qué cambió (texto del Release, sin el párrafo fijo del APK). */
  notas: string;
};

/** El número de build de una versión "0.1.14" o "v0.1.14" (14). Null si no tiene esa forma. */
export function codigoDeVersion(version: string | null | undefined): number | null {
  const m = /^v?\d+\.\d+\.(\d+)$/.exec((version ?? '').trim());
  return m ? Number(m[1]) : null;
}

type Asset = { name?: unknown; browser_download_url?: unknown; size?: unknown };

/** Lee la respuesta de la API de GitHub. Null si no trae un APK utilizable. */
export function leerRelease(json: unknown): VersionNueva | null {
  if (!json || typeof json !== 'object') return null;
  const r = json as { tag_name?: unknown; body?: unknown; assets?: unknown; draft?: unknown; prerelease?: unknown };
  if (r.draft === true || r.prerelease === true || typeof r.tag_name !== 'string') return null;
  const codigo = codigoDeVersion(r.tag_name);
  if (codigo === null) return null;
  const apk = (Array.isArray(r.assets) ? (r.assets as Asset[]) : []).find(
    (a) => typeof a.name === 'string' && a.name.endsWith('.apk') && typeof a.browser_download_url === 'string' && a.browser_download_url.startsWith('https://'),
  );
  if (!apk) return null;
  const body = typeof r.body === 'string' ? r.body : '';
  const cambios = /Cambios:\s*([\s\S]*)$/.exec(body)?.[1]?.trim();
  return {
    version: r.tag_name.replace(/^v/, ''),
    codigo,
    urlApk: apk.browser_download_url as string,
    archivo: (apk.name as string).replace(/[^\w.-]/g, '_'),
    bytes: typeof apk.size === 'number' && apk.size > 0 ? apk.size : null,
    notas: (cambios || body).trim(),
  };
}

/** Si el Release es más nuevo que la app instalada. Con una versión instalada sin número (desarrollo) nunca avisa. */
export function hayNueva(instalada: string | null | undefined, release: VersionNueva | null): release is VersionNueva {
  const actual = codigoDeVersion(instalada);
  return release !== null && actual !== null && release.codigo > actual;
}

/** "12,3 MB" */
export function tamanoATexto(bytes: number | null): string | null {
  if (!bytes) return null;
  return `${(bytes / 1024 / 1024).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB`;
}
