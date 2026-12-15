import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { almacenContratos } from '../../lib/device/contratos';
import { escribirContratos, guardarContrato, leerContratos, quitarContrato, type ContratoGuardado } from '../../lib/kit/contratos';

/** Contratos guardados en el teléfono; se vuelven a leer cada vez que la pantalla aparece. */
export function useContratos() {
  const [lista, setLista] = useState<ContratoGuardado[] | null>(null);

  useFocusEffect(useCallback(() => {
    let vigente = true;
    almacenContratos.leer().then((t) => { if (vigente) setLista(leerContratos(t)); }).catch(() => { if (vigente) setLista([]); });
    return () => { vigente = false; };
  }, []));

  const persistir = async (nueva: ContratoGuardado[]) => {
    setLista(nueva);
    await almacenContratos.guardar(escribirContratos(nueva));
  };

  return {
    lista,
    guardar: async (c: ContratoGuardado) => persistir(guardarContrato(leerContratos(await almacenContratos.leer()), c)),
    quitar: async (id: string) => persistir(quitarContrato(lista ?? [], id)),
  };
}
