import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/** Pasa el HTML a PDF (A4) y abre el menú de compartir (WhatsApp, mail, Drive…). */
export async function compartirPdfKit(html: string, nombreArchivo: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  const carpeta = new Directory(Paths.cache, 'kit');
  carpeta.create({ idempotent: true, intermediates: true });
  const destino = new File(carpeta, nombreArchivo);
  if (destino.exists) destino.delete();
  new File(uri).move(destino);
  await Sharing.shareAsync(destino.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: nombreArchivo.replace(/\.pdf$/, '') });
}
