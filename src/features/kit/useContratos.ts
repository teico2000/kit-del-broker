import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { almacen } from '../../lib/device/almacen';
import { escribirContratos, guardarContrato, leerContratos, quitarContrato, type ContratoGuardado } from '../../lib/kit/contratos';

/** Contratos guardados en el teléfono; se vuelven a leer cada vez que la pantalla aparece. */
export function useContratos() {
  const [lista, setLista] = useState<ContratoGuardado[] | null>(null);

  useFocusEffect(useCallback(() => {
    let vigente = true;
    almacen.leer('contratos').then((t) => { if (vigente) setLista(leerContratos(t)); }).catch(() => { if (vigente) setLista([]); });
    return () => { vigente = false; };
  }, []));

  const persistir = async (nueva: ContratoGuardado[]) => {
    setLista(nueva);
    await almacen.guardar('contratos', escribirContratos(nueva));
  };

  return {
    lista,
    guardar: async (c: ContratoGuardado) => persistir(guardarContrato(leerContratos(await almacen.leer('contratos')), c)),
    quitar: async (id: string) => persistir(quitarContrato(lista ?? [], id)),
  };
}
