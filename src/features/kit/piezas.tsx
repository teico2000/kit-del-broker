import { Linking, Platform, Share, Text, View } from 'react-native';
import { useState } from 'react';
import { color, espacio, tipo } from '../../components/theme';
import { Aviso, BarraInferior, Boton } from '../../components/ui';
import { mensajeDeError } from '../../lib/formato';
import { compartirPdfKit } from '../../lib/device/kit';

/** Abre WhatsApp con el texto listo; la persona elige el chat. En web y sin WhatsApp cae al menú de compartir. */
export async function mandarPorWhatsapp(texto: string): Promise<void> {
  const link = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  try {
    await Linking.openURL(link);
  } catch {
    if (Platform.OS !== 'web') await Share.share({ message: texto });
    else throw new Error('No se pudo abrir WhatsApp.');
  }
}

/** Barra de abajo con "WhatsApp" y "PDF"; muestra el error si algo falla. */
export function AccionesDeAviso({ texto, html, archivo, deshabilitado }: { texto: string; html: string; archivo: string; deshabilitado: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const correr = async (accion: () => Promise<void>) => {
    setError(null);
    setTrabajando(true);
    try { await accion(); } catch (e) { setError(mensajeDeError(e)); } finally { setTrabajando(false); }
  };
  return (
    <>
      {!!error && <View style={{ paddingHorizontal: espacio.l, paddingBottom: espacio.s }}><Aviso texto={error} tono="peligro" /></View>}
      <BarraInferior>
        <Boton titulo="WhatsApp" icono="message-circle" deshabilitado={deshabilitado} onPress={() => { void correr(() => mandarPorWhatsapp(texto)); }} style={{ flex: 1 }} />
        <Boton titulo="PDF" icono="file-text" variante="secundario" deshabilitado={deshabilitado} cargando={trabajando} onPress={() => { void correr(() => compartirPdfKit(html, archivo)); }} style={{ flex: 1 }} />
      </BarraInferior>
    </>
  );
}

/** Un dato grande del resultado: etiqueta chica arriba, valor en la tipografía de títulos. */
export function Cifra({ etiqueta, valor, nota, destacada = false }: { etiqueta: string; valor: string; nota?: string; destacada?: boolean }) {
  return (
    <View style={{ gap: 2 }}>
      <Text style={tipo.etiqueta}>{etiqueta}</Text>
      <Text style={[destacada ? tipo.titulo : tipo.numero, destacada && { color: color.pino700 }]} accessibilityLabel={`${etiqueta}: ${valor}`}>{valor}</Text>
      {!!nota && <Text style={tipo.secundario}>{nota}</Text>}
    </View>
  );
}
