import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { color, espacio, fuente, radio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Contenido, Presionable, Vacio } from '../components/ui';
import { envioPendiente } from '../features/kit/envio';
import { compartirTexto, Encabezado, mandarPorWhatsapp } from '../features/kit/piezas';
import { compartirPdfKit } from '../lib/device/kit';
import { mensajeDeError } from '../lib/formato';

/** Le saca el formato de WhatsApp (*negrita*, _itálica_) para la vista previa. */
const sinMarcas = (t: string) => t.replace(/\*([^*\n]+)\*/g, '$1').replace(/_([^_\n]+)_/g, '$1');

/** Muestra el texto con las *negritas* de WhatsApp como negrita de verdad. */
function TextoWhatsapp({ texto }: { texto: string }) {
  const partes = texto.split(/(\*[^*\n]+\*)/g);
  return (
    <Text style={{ fontFamily: fuente.texto, fontSize: 14, lineHeight: 20, color: color.tinta }}>
      {partes.map((p, i) => (p.startsWith('*') && p.endsWith('*') && p.length > 2
        ? <Text key={i} style={{ fontFamily: fuente.semibold }}>{sinMarcas(p)}</Text>
        : <Text key={i}>{sinMarcas(p)}</Text>))}
    </Text>
  );
}

/** "Así le llega": vista previa del aviso, con saludo opcional, antes de abrir WhatsApp. */
export default function Mandar() {
  const envio = envioPendiente();
  const [saludo, setSaludo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);

  if (!envio) {
    return <Vacio icono="message-circle" titulo="No hay nada para mandar" texto="Hacé una cuenta y tocá WhatsApp para ver cómo le llega." accion={{ titulo: 'Volver', onPress: () => router.back() }} />;
  }
  const final = saludo.trim() ? `${saludo.trim()}\n\n${envio.texto}` : envio.texto;
  const hora = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  const correr = (accion: () => Promise<void>) => { setError(null); accion().catch((e) => setError(mensajeDeError(e))); };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.l }}>
          <Encabezado antes="Así le " acento="llega" bajada="Revisalo antes de mandarlo. El chat lo elegís en WhatsApp." />
          <Campo etiqueta="Saludo" opcional placeholder="Hola Laura, te paso el ajuste:" value={saludo} onChangeText={setSaludo} />

          <View style={{ backgroundColor: color.hundido, borderRadius: radio.l, padding: espacio.l }}>
            <View style={{ alignSelf: 'flex-end', maxWidth: '92%', backgroundColor: '#DCF2D6', borderRadius: radio.m, borderTopRightRadius: 4, padding: espacio.m, gap: espacio.xs }}>
              <TextoWhatsapp texto={final} />
              <Text style={{ alignSelf: 'flex-end', fontFamily: fuente.texto, fontSize: 11, color: color.tinta500 }}>{hora}</Text>
            </View>
          </View>

          <Presionable
            accessibilityLabel={`Compartir ${envio.archivo}`}
            onPress={() => { setGenerando(true); correr(() => compartirPdfKit(envio.html, envio.archivo).finally(() => setGenerando(false))); }}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.l, borderRadius: radio.l, backgroundColor: pressed ? color.pino50 : color.superficie, borderWidth: 1, borderColor: color.linea })}
          >
            <View style={{ width: 40, height: 48, borderRadius: 6, backgroundColor: color.papel, borderWidth: 1, borderColor: color.linea, padding: 6, gap: 4 }}>
              <View style={{ height: 4, width: '70%', backgroundColor: color.pino700, borderRadius: 2 }} />
              <View style={{ height: 3, backgroundColor: color.lineaFuerte, borderRadius: 2 }} />
              <View style={{ height: 3, backgroundColor: color.lineaFuerte, borderRadius: 2 }} />
              <View style={{ height: 3, width: '60%', backgroundColor: color.lineaFuerte, borderRadius: 2 }} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={tipo.cuerpoFuerte} numberOfLines={1}>{envio.archivo}</Text>
              <Text style={tipo.secundario}>{generando ? 'Armando el PDF…' : 'Con el detalle completo de las cuentas'}</Text>
            </View>
            <Feather name="share" size={18} color={color.pino700} />
          </Presionable>

          {!!error && <Aviso tono="peligro" texto={error} />}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <View style={{ flex: 1, gap: espacio.s }}>
          <Boton titulo="Abrir WhatsApp" icono="message-circle" onPress={() => correr(() => mandarPorWhatsapp(final))} />
          <Boton titulo={Platform.OS === 'web' ? 'Copiar el texto' : 'Compartir el texto'} variante="fantasma" onPress={() => correr(() => compartirTexto(final))} />
        </View>
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}
