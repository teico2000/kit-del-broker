import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { abrirDescargaManual, bajarEInstalar, buscarVersionNueva } from '../../lib/device/actualizar';
import type { VersionNueva } from '../../lib/kit/actualizacion';
import { mensajeDeError } from '../../lib/formato';

/** Cada cuánto se vuelve a preguntar a GitHub mientras la app está abierta. */
const CADA_MS = 60 * 60 * 1000;

export type EstadoActualizacion =
  | { paso: 'nada' }
  | { paso: 'nueva'; version: VersionNueva }
  | { paso: 'bajando'; version: VersionNueva; avance: number }
  | { paso: 'error'; version: VersionNueva; mensaje: string };

/**
 * Se fija sola si hay una versión nueva del Kit al abrir la app y al volver a
 * ella. Con "actualizar" baja el APK y abre el instalador de Android.
 */
export function useActualizacion() {
  const [estado, setEstado] = useState<EstadoActualizacion>({ paso: 'nada' });
  const ultima = useRef(0);
  const trabajando = useRef(false);

  const revisar = useCallback(async () => {
    if (trabajando.current || Date.now() - ultima.current < CADA_MS) return;
    ultima.current = Date.now();
    const v = await buscarVersionNueva();
    if (v && !trabajando.current) setEstado({ paso: 'nueva', version: v });
  }, []);

  useEffect(() => {
    void revisar();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void revisar(); });
    return () => sub.remove();
  }, [revisar]);

  const actualizar = useCallback(async () => {
    if (estado.paso === 'nada' || estado.paso === 'bajando') return;
    const version = estado.version;
    trabajando.current = true;
    setEstado({ paso: 'bajando', version, avance: 0 });
    try {
      await bajarEInstalar(version, (avance) => setEstado({ paso: 'bajando', version, avance }));
      // Si la persona cancela el instalador, el botón queda para volver a intentar.
      setEstado({ paso: 'nueva', version });
    } catch (e) {
      setEstado({ paso: 'error', version, mensaje: mensajeDeError(e) });
    } finally {
      trabajando.current = false;
    }
  }, [estado]);

  return { estado, actualizar, abrirDescargaManual };
}
