import { Directory, File, Paths } from 'expo-file-system';

/** Contratos guardados del Kit, en el almacenamiento de la app (se borran al desinstalarla). */
function archivo(): File {
  const carpeta = new Directory(Paths.document, 'kit');
  carpeta.create({ idempotent: true, intermediates: true });
  return new File(carpeta, 'contratos.json');
}

export const almacenContratos = {
  async leer(): Promise<string | null> {
    const f = archivo();
    return f.exists ? f.text() : null;
  },
  async guardar(texto: string): Promise<void> {
    const f = archivo();
    if (!f.exists) f.create();
    f.write(texto);
  },
};
