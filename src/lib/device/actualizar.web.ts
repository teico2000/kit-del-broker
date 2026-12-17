import type { VersionNueva } from '../kit/actualizacion';

/** En la web siempre se ve la última versión: no hay nada que actualizar. */
export async function buscarVersionNueva(): Promise<VersionNueva | null> {
  return null;
}

export async function bajarEInstalar(_v: VersionNueva, _alAvanzar: (fraccion: number) => void): Promise<void> {}

export function abrirDescargaManual(): void {}
