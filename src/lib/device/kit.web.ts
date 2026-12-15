/** En web, el aviso se abre en una pestaña con el diálogo de imprimir (desde ahí se guarda como PDF). */
export async function compartirPdfKit(html: string, _nombreArchivo: string): Promise<void> {
  const ventana = window.open('', '_blank');
  if (!ventana) throw new Error('El navegador bloqueó la ventana: permití las ventanas emergentes.');
  ventana.document.write(html);
  ventana.document.close();
  ventana.focus();
  ventana.print();
}
