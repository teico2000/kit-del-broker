import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { almacen } from '../../lib/device/almacen';
import { firma, leerPerfil, PERFIL_VACIO, type Perfil } from '../../lib/kit/perfil';

/** Datos del broker guardados en el teléfono; la firma va al pie de cada aviso. */
export function usePerfil() {
  const [perfil, setPerfil] = useState<Perfil | null>(null);

  useFocusEffect(useCallback(() => {
    let vigente = true;
    almacen.leer('perfil').then((t) => { if (vigente) setPerfil(leerPerfil(t)); }).catch(() => { if (vigente) setPerfil(PERFIL_VACIO); });
    return () => { vigente = false; };
  }, []));

  return {
    perfil,
    firma: perfil ? firma(perfil) : undefined,
    guardar: async (p: Perfil) => { setPerfil(p); await almacen.guardar('perfil', JSON.stringify(p)); },
  };
}
