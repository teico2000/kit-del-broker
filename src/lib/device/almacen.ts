import { Directory, File, Paths } from 'expo-file-system';

/**
 * Lo que el Kit guarda en el teléfono (contratos, datos del broker), un archivo
 * JSON por nombre en el almacenamiento de la app. Sin cuenta ni servidor: se
 * borra al desinstalarla.
 */
function archivo(nombre: string): File {
  const carpeta = new Directory(Paths.document, 'kit');
  carpeta.create({ idempotent: true, intermediates: true });
  return new File(carpeta, `${nombre}.json`);
}

export const almacen = {
  async leer(nombre: string): Promise<string | null> {
    const f = archivo(nombre);
    return f.exists ? f.text() : null;
  },
  async guardar(nombre: string, texto: string): Promise<void> {
    const f = archivo(nombre);
    if (!f.exists) f.create();
    f.write(texto);
  },
};
