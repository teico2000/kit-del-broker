/** En web, los contratos guardados van a localStorage. */
const CLAVE = 'kitdelbroker.contratos';

export const almacenContratos = {
  async leer(): Promise<string | null> {
    return globalThis.localStorage?.getItem(CLAVE) ?? null;
  },
  async guardar(texto: string): Promise<void> {
    globalThis.localStorage?.setItem(CLAVE, texto);
  },
};
