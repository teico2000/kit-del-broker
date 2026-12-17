import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Share, Text, View, type TextInputProps, type ViewStyle } from 'react-native';
import { color, espacio, fuente, radio, tipo } from '../../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Presionable, type NombreIcono } from '../../components/ui';
import { compartirPdfKit } from '../../lib/device/kit';
import { formatearMonto, mascaraFecha } from '../../lib/kit/entrada';
import { fechaDeTexto, fechaLarga } from '../../lib/kit/fechas';
import { mensajeDeError } from '../../lib/formato';
import { prepararEnvio } from './envio';
import type { EstadoActualizacion } from './useActualizacion';
import { tamanoATexto } from '../../lib/kit/actualizacion';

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

/** Comparte el texto con el menú del teléfono (para copiarlo, mandarlo por mail o pegarlo en un portal). */
export async function compartirTexto(texto: string): Promise<void> {
  if (Platform.OS === 'web' && globalThis.navigator?.clipboard) {
    await globalThis.navigator.clipboard.writeText(texto);
    return;
  }
  await Share.share({ message: texto });
}

/**
 * Barra de abajo con "WhatsApp" y "PDF". WhatsApp abre antes la vista previa
 * ("Así le llega"), donde se suma un saludo; PDF abre el menú de compartir.
 */
export function AccionesDeAviso({ texto, html, archivo, deshabilitado }: { texto: string; html: string; archivo: string; deshabilitado: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState(false);
  const pdf = async () => {
    setError(null);
    setTrabajando(true);
    try { await compartirPdfKit(html, archivo); } catch (e) { setError(mensajeDeError(e)); } finally { setTrabajando(false); }
  };
  return (
    <>
      {!!error && <View style={{ paddingHorizontal: espacio.l, paddingBottom: espacio.s }}><Aviso texto={error} tono="peligro" /></View>}
      <BarraInferior>
        <Boton titulo="WhatsApp" icono="message-circle" deshabilitado={deshabilitado} onPress={() => { prepararEnvio({ texto, html, archivo }); router.push('/mandar'); }} style={{ flex: 1 }} />
        <Boton titulo="PDF" icono="file-text" variante="secundario" deshabilitado={deshabilitado} cargando={trabajando} onPress={() => { void pdf(); }} style={{ flex: 1 }} />
      </BarraInferior>
    </>
  );
}

/** Un dato grande del resultado: etiqueta chica arriba, valor en la tipografía de títulos. */
export function Cifra({ etiqueta, valor, nota, destacada = false, tono = 'pino' }: { etiqueta: string; valor: string; nota?: string; destacada?: boolean; tono?: 'pino' | 'terracota' | 'tinta' }) {
  const tinta = tono === 'terracota' ? color.terracota600 : tono === 'tinta' ? color.tinta : color.pino700;
  return (
    <View style={{ gap: 2 }}>
      <Text style={tipo.etiqueta}>{etiqueta}</Text>
      <Text style={[destacada ? tipo.display : tipo.numero, destacada && { color: tinta }]} accessibilityLabel={`${etiqueta}: ${valor}`}>{valor}</Text>
      {!!nota && <Text style={tipo.secundario}>{nota}</Text>}
    </View>
  );
}

/** Título de pantalla en Fraunces con una palabra en itálica: "¿Cuánto paga *desde hoy*?". */
export function Encabezado({ antes, acento, despues = '', bajada, tono = 'pino' }: { antes: string; acento: string; despues?: string; bajada?: string; tono?: 'pino' | 'terracota' | 'info' }) {
  const tinta = tono === 'terracota' ? color.terracota600 : tono === 'info' ? color.info : color.pino700;
  return (
    <View style={{ gap: espacio.xs }}>
      <Text accessibilityRole="header" style={tipo.titulo}>
        {antes}<Text style={{ fontFamily: fuente.displayItalicaFuerte, color: tinta }}>{acento}</Text>{despues}
      </Text>
      {!!bajada && <Text style={tipo.secundario}>{bajada}</Text>}
    </View>
  );
}

/** Tarjeta oscura (verde pino) para el resultado principal de una cuenta. */
export function TarjetaOscura({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ backgroundColor: color.pino900, borderRadius: radio.l, padding: espacio.l, gap: espacio.m }, style]}>{children}</View>;
}

/** Cifra sobre la tarjeta oscura. */
export function CifraOscura({ etiqueta, valor, nota, grande = false, marca }: { etiqueta: string; valor: string; nota?: string; grande?: boolean; marca?: string }) {
  return (
    <View style={{ gap: 2 }} accessible accessibilityLabel={`${etiqueta}: ${valor}${nota ? `. ${nota}` : ''}`}>
      <Text style={[tipo.etiqueta, { color: color.pino300 }]}>{etiqueta}</Text>
      <Text style={[grande ? tipo.display : tipo.seccion, { color: color.crema }]}>{valor}</Text>
      {!!nota && <Text style={[tipo.secundario, { color: color.pino300 }]}>{nota}</Text>}
      {!!marca && (
        <View style={{ alignSelf: 'flex-start', marginTop: espacio.xs, backgroundColor: color.terracota600, borderRadius: radio.s, paddingHorizontal: espacio.s, paddingVertical: 2 }}>
          <Text style={{ fontFamily: fuente.semibold, fontSize: 12, color: color.crema }}>{marca}</Text>
        </View>
      )}
    </View>
  );
}

/** Píldora "Anda sin conexión". */
export function SinConexion() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.xs, backgroundColor: color.exitoFondo, borderRadius: radio.pill, paddingHorizontal: espacio.s + 2, paddingVertical: espacio.xs }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color.exito }} />
      <Text style={{ fontFamily: fuente.semibold, fontSize: 12, color: color.exito }}>Anda sin conexión</Text>
    </View>
  );
}

/** Campo de monto: se formatea con puntos de miles mientras se escribe. */
export function CampoMonto({ value, onChangeText, moneda = 'ARS', decimales = false, ...props }: Omit<TextInputProps, 'value' | 'onChangeText'> & {
  etiqueta: string; value: string; onChangeText: (t: string) => void; moneda?: 'ARS' | 'USD' | null; decimales?: boolean;
  opcional?: boolean; ayuda?: string; grande?: boolean; error?: string;
}) {
  return (
    <Campo
      {...props}
      prefijo={moneda === null ? undefined : moneda === 'ARS' ? '$' : 'USD'}
      keyboardType={decimales ? 'decimal-pad' : 'number-pad'}
      value={value}
      onChangeText={(t) => onChangeText(formatearMonto(t, decimales))}
    />
  );
}

/** Campo de porcentaje: número con coma decimal y "%" al final. */
export function CampoPorcentaje({ value, onChangeText, ...props }: Omit<TextInputProps, 'value' | 'onChangeText'> & {
  etiqueta: string; value: string; onChangeText: (t: string) => void; opcional?: boolean; ayuda?: string; error?: string;
}) {
  return (
    <Campo
      {...props}
      keyboardType="decimal-pad"
      value={value}
      onChangeText={(t) => onChangeText(formatearMonto(t, true))}
      derecha={<Text style={[tipo.cuerpo, { color: color.tinta500 }]}>%</Text>}
    />
  );
}

/** Campo de fecha DD/MM/AAAA: las barras se ponen solas y abajo se lee la fecha en palabras. */
export function CampoFecha({ etiqueta, value, onChangeText, opcional }: { etiqueta: string; value: string; onChangeText: (t: string) => void; opcional?: boolean }) {
  const iso = fechaDeTexto(value);
  const completa = value.length === 10;
  return (
    <Campo
      etiqueta={etiqueta}
      opcional={opcional}
      icono="calendar"
      keyboardType="number-pad"
      placeholder="DD/MM/AAAA"
      maxLength={10}
      value={value}
      onChangeText={(t) => onChangeText(mascaraFecha(t))}
      error={completa && !iso ? 'Esa fecha no existe. Revisá día y mes.' : undefined}
      ayuda={iso ? fechaLarga(iso) : undefined}
    />
  );
}

/** Bloque que se abre y se cierra ("Opciones avanzadas"). */
export function Desplegable({ titulo, detalle, children, abiertoAlInicio = false }: { titulo: string; detalle?: string; children: ReactNode; abiertoAlInicio?: boolean }) {
  const [abierto, setAbierto] = useState(abiertoAlInicio);
  return (
    <View style={{ backgroundColor: color.superficie, borderRadius: radio.l, borderWidth: 1, borderColor: color.linea }}>
      <Presionable
        accessibilityLabel={`${titulo}. ${abierto ? 'Cerrar' : 'Abrir'}`}
        accessibilityState={{ expanded: abierto }}
        onPress={() => setAbierto((a) => !a)}
        escala={0.99}
        style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.l }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={tipo.cuerpoFuerte}>{titulo}</Text>
          {!!detalle && !abierto && <Text style={tipo.secundario} numberOfLines={2}>{detalle}</Text>}
        </View>
        <Feather name={abierto ? 'chevron-up' : 'chevron-down'} size={20} color={color.tinta500} />
      </Presionable>
      {abierto && <View style={{ paddingHorizontal: espacio.l, paddingBottom: espacio.l, gap: espacio.l }}>{children}</View>}
    </View>
  );
}

/** Etiqueta de un grupo de opciones, con una acción chica a la derecha ("¿Cuál uso?"). */
export function EtiquetaGrupo({ texto, accion }: { texto: string; accion?: { titulo: string; onPress: () => void } }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={tipo.etiqueta}>{texto}</Text>
      {accion && <Text accessibilityRole="button" onPress={accion.onPress} suppressHighlighting style={{ fontFamily: fuente.semibold, fontSize: 13, color: color.pino700, paddingVertical: espacio.xs }}>{accion.titulo}</Text>}
    </View>
  );
}

/** Colores para las partes de un total (barra de composición y puntos del recibo). */
export const COLORES_PARTES = [color.pino700, color.pino300, color.terracota400, color.terracota600, color.tinta400, color.info];

/** Barra horizontal partida en proporciones: de qué está hecho un total. */
export function BarraComposicion({ partes }: { partes: number[] }) {
  const total = partes.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  return (
    <View style={{ flexDirection: 'row', height: 8, gap: 2 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {partes.map((p, i) => (p > 0 ? <View key={i} style={{ flex: p / total, backgroundColor: COLORES_PARTES[i % COLORES_PARTES.length], borderRadius: 4 }} /> : null))}
    </View>
  );
}

/** Renglón de un recibo: punto de color, concepto y detalle, monto a la derecha. */
export function FilaRecibo({ indice, concepto, detalle, monto }: { indice?: number; concepto: string; detalle?: string; monto: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: espacio.s, paddingVertical: espacio.s }} accessible accessibilityLabel={`${concepto}${detalle ? `, ${detalle}` : ''}: ${monto}`}>
      {indice !== undefined && <View style={{ width: 8, height: 8, borderRadius: 2, marginTop: 7, backgroundColor: COLORES_PARTES[indice % COLORES_PARTES.length] }} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[tipo.cuerpoFuerte, { fontSize: 15 }]}>{concepto}</Text>
        {!!detalle && <Text style={[tipo.secundario, { fontSize: 13 }]}>{detalle}</Text>}
      </View>
      <Text style={[tipo.cuerpoFuerte, { fontSize: 15 }]}>{monto}</Text>
    </View>
  );
}

export type Barra = { valor: number; etiqueta: string; estimada: boolean; hoy?: boolean };

/** Gráfico de escalones: cuánto sube el alquiler período a período. Con datos en pino, estimado en terracota. */
export function GraficoEscalones({ barras, alto = 140 }: { barras: Barra[]; alto?: number }) {
  const max = Math.max(...barras.map((b) => b.valor), 1);
  const min = Math.min(...barras.map((b) => b.valor));
  // La base del gráfico arranca un poco abajo del mínimo, para que se note la suba.
  const piso = min * 0.6;
  return (
    <View style={{ gap: espacio.s }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: alto, gap: espacio.xs }}>
        {barras.map((b, i) => (
          <View key={i} style={{ flex: 1, height: `${Math.max(8, ((b.valor - piso) / (max - piso)) * 100)}%`, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: b.estimada ? color.terracota400 : i === 0 ? color.pino300 : color.pino700 }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: espacio.xs }}>
        {barras.map((b, i) => (
          <Text key={i} numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: b.hoy ? fuente.semibold : fuente.texto, fontSize: 10, color: b.hoy ? color.tinta : color.tinta500 }}>{b.hoy ? 'hoy' : b.etiqueta}</Text>
        ))}
      </View>
    </View>
  );
}

/** Puntito de leyenda: "■ Con datos". */
export function Leyenda({ items }: { items: { texto: string; color: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', gap: espacio.m }}>
      {items.map((i) => (
        <View key={i.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.xs }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: i.color }} />
          <Text style={[tipo.secundario, { fontSize: 12 }]}>{i.texto}</Text>
        </View>
      ))}
    </View>
  );
}

type TonoFila = 'pino' | 'terracota' | 'info';
const TONOS_FILA: Record<TonoFila, [string, string]> = {
  pino: [color.pino100, color.pino700],
  terracota: [color.terracota100, color.terracota600],
  info: [color.infoFondo, color.info],
};

/** Fila de una calculadora en el inicio: ícono, qué hace y un ejemplo de lo que devuelve. */
export function FilaCalculadora({ icono, titulo, detalle, ejemplo, tono = 'pino', onPress }: {
  icono: NombreIcono; titulo: string; detalle: string; ejemplo?: string; tono?: TonoFila; onPress: () => void;
}) {
  const [fondo, tinta] = TONOS_FILA[tono];
  return (
    <Presionable
      accessibilityLabel={`${titulo}. ${detalle}${ejemplo ? `. ${ejemplo}` : ''}`}
      onPress={onPress}
      escala={0.98}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.l, borderRadius: radio.l, backgroundColor: pressed ? color.pino50 : color.superficie })}
    >
      <View style={{ width: 44, height: 44, borderRadius: radio.s + 2, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={icono} size={20} color={tinta} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={tipo.cuerpoFuerte}>{titulo}</Text>
        <Text style={[tipo.secundario, { fontSize: 13, lineHeight: 18 }]}>{detalle}</Text>
        {!!ejemplo && <Text style={{ fontFamily: fuente.medio, fontSize: 13, lineHeight: 18, color: tinta }}>{ejemplo}</Text>}
      </View>
      <Feather name="chevron-right" size={18} color={color.tinta400} />
    </Presionable>
  );
}

/** Grupo de filas del inicio con su título ("Alquileres"). */
export function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={{ gap: espacio.s }}>
      <Text accessibilityRole="header" style={tipo.seccion}>{titulo}</Text>
      <View style={{ gap: espacio.s }}>{children}</View>
    </View>
  );
}

/** Línea de nota al pie de un resultado, con ícono de información. */
export function Nota({ texto }: { texto: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: espacio.s, alignItems: 'flex-start' }}>
      <Feather name="info" size={14} color={color.tinta400} style={{ marginTop: 3 }} />
      <Text style={[tipo.secundario, { flex: 1, fontSize: 13, lineHeight: 18 }]}>{texto}</Text>
    </View>
  );
}

/** Tarjeta "Hay una versión nueva": baja el APK y abre el instalador. Solo aparece en Android cuando hay algo nuevo. */
export function AvisoActualizacion({ estado, onActualizar, onManual }: { estado: EstadoActualizacion; onActualizar: () => void; onManual: () => void }) {
  if (estado.paso === 'nada') return null;
  const { version } = estado;
  const tam = tamanoATexto(version.bytes);
  const bajando = estado.paso === 'bajando';
  return (
    <View accessibilityLiveRegion="polite" style={{ backgroundColor: color.pino50, borderRadius: radio.l, padding: espacio.l, gap: espacio.m, borderWidth: 1, borderColor: color.pino300 }}>
      <View style={{ flexDirection: 'row', gap: espacio.m, alignItems: 'flex-start' }}>
        <Feather name="download-cloud" size={20} color={color.pino700} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={tipo.cuerpoFuerte}>Hay una versión nueva del Kit ({version.version})</Text>
          <Text style={tipo.secundario} numberOfLines={3}>
            {bajando ? `Bajando… ${Math.round(estado.avance * 100)} %` : version.notas || 'Mejoras y arreglos.'}
          </Text>
          <Text style={[tipo.secundario, { fontSize: 12 }]}>Se instala encima: no perdés tus contratos ni tus datos.</Text>
        </View>
      </View>
      {bajando && (
        <View style={{ height: 6, borderRadius: 3, backgroundColor: color.pino100, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(estado.avance * 100)}%`, height: '100%', backgroundColor: color.pino700 }} />
        </View>
      )}
      {estado.paso === 'error' && <Aviso tono="peligro" texto={`${estado.mensaje} Podés reintentar o bajarla desde GitHub.`} />}
      <View style={{ flexDirection: 'row', gap: espacio.s }}>
        <Boton titulo={bajando ? 'Bajando…' : tam ? `Actualizar · ${tam}` : 'Actualizar'} icono="download" cargando={bajando} onPress={onActualizar} style={{ flex: 1 }} />
        {estado.paso === 'error' && <Boton titulo="GitHub" icono="external-link" variante="secundario" onPress={onManual} />}
      </View>
    </View>
  );
}
