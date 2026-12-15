/** En web, lo que guarda el Kit va a localStorage. */
const clave = (nombre: string) => `kitdelbroker.${nombre}`;

export const almacen = {
  async leer(nombre: string): Promise<string | null> {
    return globalThis.localStorage?.getItem(clave(nombre)) ?? null;
  },
  async guardar(nombre: string, texto: string): Promise<void> {
    globalThis.localStorage?.setItem(clave(nombre), texto);
  },
};
