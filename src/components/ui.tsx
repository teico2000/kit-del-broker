import { Feather } from '@expo/vector-icons';
import { useState, type ComponentProps, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator, Animated, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View,
  type AccessibilityState, type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { anchoMaximo, color, espacio, fuente, radio, sombra, tipo } from './theme';

/**
 * Si la persona usa letra grande en el teléfono (130% o más): las filas con
 * un botón a la derecha pasan el botón abajo, para que el texto no se corte.
 */
export function useLetraGrande(): boolean {
  return useWindowDimensions().fontScale >= 1.3;
}

/** Área mínima para tocar (Android pide 48 dp; iOS, 44 pt): se usa la más grande. */
const MINIMO_TOCABLE = 48;

/** Cuánto agrandar el área de toque de algo de esa altura para llegar al mínimo, sin cambiar cómo se ve. */
export function margenParaTocar(alto: unknown): number | undefined {
  return typeof alto === 'number' && alto < MINIMO_TOCABLE ? Math.ceil((MINIMO_TOCABLE - alto) / 2) : undefined;
}

export type NombreIcono = ComponentProps<typeof Feather>['name'];

type Variante = 'primario' | 'secundario' | 'fantasma';

/** Botón con tres niveles de jerarquía: primario (lleno), secundario (suave) y fantasma (solo texto). */
export function Boton({ titulo, onPress, variante = 'primario', icono, cargando = false, deshabilitado = false, style }: {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icono?: NombreIcono;
  cargando?: boolean;
  deshabilitado?: boolean;
  style?: ViewStyle;
}) {
  const inactivo = deshabilitado || cargando;
  const v = VARIANTES[variante];
  const [afuera, adentro] = separarLayout(style);
  return (
    <Presionable
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      disabled={inactivo}
      onPress={onPress}
      // Si se achicó (botones de texto en una fila), el área para tocar sigue llegando a 48.
      hitSlop={margenParaTocar(adentro?.minHeight)}
      envoltura={afuera}
      style={({ pressed }) => [estilos.boton, v.caja, pressed && v.presionado, inactivo && { opacity: 0.45 }, adentro]}
    >
      {cargando ? (
        <ActivityIndicator color={v.texto.color} />
      ) : (
        <>
          {icono && <Feather name={icono} size={18} color={v.texto.color} />}
          <Text style={[estilos.botonTexto, v.texto]}>{titulo}</Text>
        </>
      )}
    </Presionable>
  );
}

/** Lo que ubica al componente en su contenedor (flex, márgenes) va en la envoltura animada; el resto, adentro. */
const CLAVES_LAYOUT = ['flex', 'flexGrow', 'flexShrink', 'flexBasis', 'alignSelf', 'margin', 'marginTop', 'marginBottom', 'marginLeft', 'marginRight', 'marginHorizontal', 'marginVertical', 'width', 'maxWidth', 'minWidth'];

function separarLayout(style?: ViewStyle): [ViewStyle, ViewStyle] {
  const afuera: Record<string, unknown> = {};
  const adentro: Record<string, unknown> = {};
  for (const [clave, valor] of Object.entries(StyleSheet.flatten(style) ?? {})) {
    (CLAVES_LAYOUT.includes(clave) ? afuera : adentro)[clave] = valor;
  }
  return [afuera as ViewStyle, adentro as ViewStyle];
}

const VARIANTES = {
  primario: StyleSheet.create({ caja: { backgroundColor: color.pino700 }, presionado: { backgroundColor: color.pino900 }, texto: { color: color.crema } }),
  secundario: StyleSheet.create({ caja: { backgroundColor: color.pino100 }, presionado: { backgroundColor: '#D3E1D9' }, texto: { color: color.pino700 } }),
  fantasma: StyleSheet.create({ caja: { backgroundColor: 'transparent' }, presionado: { backgroundColor: color.hundido }, texto: { color: color.pino700 } }),
};

/**
 * Acción rápida (llamar, WhatsApp, cómo llegar): píldora verde con ícono y
 * texto. Van en fila y se reparten el ancho; el margen separa una de otra.
 */
export function AccionRapida({ icono, titulo, onPress, deshabilitado = false }: {
  icono: NombreIcono; titulo: string; onPress: () => void; deshabilitado?: boolean;
}) {
  return (
    <Presionable
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      escala={0.95}
      envoltura={{ flex: 1, marginHorizontal: espacio.xs }}
      style={({ pressed }) => ({
        minHeight: 44, borderRadius: radio.s + 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espacio.xs + 2,
        paddingHorizontal: espacio.xs, backgroundColor: pressed ? color.pino100 : color.pino50, opacity: deshabilitado ? 0.4 : 1,
      })}
    >
      <Feather name={icono} size={15} color={color.pino700} />
      {/* Con letra grande se achica antes que cortarse: las tres entran en una fila. */}
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4} style={{ fontFamily: fuente.semibold, fontSize: 13, color: color.pino700, flexShrink: 1 }}>{titulo}</Text>
    </Presionable>
  );
}

/** Campo de texto: etiqueta chica arriba, valor grande, error debajo. */
export function Campo({ etiqueta, error, icono, opcional = false, sinEtiqueta = false, derecha, prefijo, ayuda, grande = false, entradaRef, ...props }: TextInputProps & {
  /** Para pasar el foco a este campo desde otro ("Siguiente" en el teclado). */
  entradaRef?: Ref<ComponentRef<typeof TextInput>>;
  etiqueta: string; error?: string; icono?: NombreIcono; opcional?: boolean;
  /** La etiqueta no se ve (el ícono y el placeholder alcanzan), pero el lector de pantalla la lee. */
  sinEtiqueta?: boolean;
  /** Algo al final del campo, como "Mostrar" en una contraseña. */
  derecha?: ReactNode;
  /** Texto fijo antes del valor, como "$" o "USD". */
  prefijo?: string;
  /** Aclaración chica debajo del campo. */
  ayuda?: string;
  /** Valor en la tipografía de títulos: para el monto principal de una cuenta. */
  grande?: boolean;
}) {
  const [enfocado, setEnfocado] = useState(false);
  return (
    <View style={{ gap: espacio.s }}>
      {!sinEtiqueta && (
        <Text style={tipo.etiqueta}>
          {etiqueta}
          {opcional && <Text style={{ textTransform: 'none', letterSpacing: 0, fontFamily: fuente.texto }}> · opcional</Text>}
        </Text>
      )}
      <View style={[
        estilos.input,
        props.multiline && { minHeight: 120, alignItems: 'flex-start', paddingTop: espacio.m },
        // Enfocado: borde pino y un halo suave, para saber dónde se está escribiendo.
        enfocado && { borderColor: color.pino700, borderWidth: 1.5, boxShadow: `0 0 0 4px ${color.pino100}` },
        !!error && { borderColor: color.peligro },
      ]}>
        {icono && <Feather name={icono} size={18} color={enfocado ? color.pino700 : color.tinta400} style={props.multiline ? { marginTop: 2 } : undefined} />}
        {!!prefijo && <Text style={[estilos.inputTexto, { flex: 0, color: color.tinta500 }, grande && estilos.inputGrande]}>{prefijo}</Text>}
        <TextInput
          ref={entradaRef}
          accessibilityLabel={etiqueta}
          placeholderTextColor={color.tinta400}
          style={[estilos.inputTexto, grande && estilos.inputGrande, props.multiline && { textAlignVertical: 'top', minHeight: 96 }]}
          {...props}
          onFocus={(e) => { setEnfocado(true); props.onFocus?.(e); }}
          onBlur={(e) => { setEnfocado(false); props.onBlur?.(e); }}
        />
        {derecha}
      </View>
      {!!error && <Text style={[tipo.secundario, { color: color.peligro }]}>{error}</Text>}
      {!error && !!ayuda && <Text style={tipo.secundario}>{ayuda}</Text>}
    </View>
  );
}

export function Tarjeta({ children, style, onPress, onLongPress, accessibilityLabel, accessibilityRole, accessibilityState }: {
  children: ReactNode; style?: ViewStyle; onPress?: () => void; onLongPress?: () => void;
  accessibilityLabel?: string; accessibilityRole?: 'button' | 'checkbox'; accessibilityState?: AccessibilityState;
}) {
  if (!onPress) return <View style={[estilos.tarjeta, style]}>{children}</View>;
  const [afuera, adentro] = separarLayout(style);
  return (
    <Presionable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      escala={0.98}
      envoltura={afuera}
      style={({ pressed }) => [estilos.tarjeta, adentro, pressed && { backgroundColor: color.pino50 }]}
    >
      {children}
    </Presionable>
  );
}

/** Contenedor de pantalla con ancho máximo para tablet y web. */
export function Contenido({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', paddingHorizontal: espacio.xl, gap: espacio.xl }, style]}>{children}</View>;
}

/** Barra fija abajo para la acción principal de la pantalla, alcanzable con el pulgar. */
export function BarraInferior({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[estilos.barra, { paddingBottom: Math.max(insets.bottom, espacio.l) }]}>
      <View style={{ width: '100%', maxWidth: anchoMaximo, alignSelf: 'center', flexDirection: 'row', gap: espacio.m }}>{children}</View>
    </View>
  );
}

export function Segmentado<T extends string>({ opciones, valor, onCambio }: {
  opciones: { valor: T; texto: string }[]; valor: T; onCambio: (v: T) => void;
}) {
  // En Android, achicar para que entre achica aunque ya entre: solo con letra grande.
  const grande = useLetraGrande();
  return (
    <View accessibilityRole="tablist" style={estilos.segmentado}>
      {opciones.map((o) => {
        const activo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            accessibilityRole="tab"
            accessibilityState={{ selected: activo }}
            onPress={() => onCambio(o.valor)}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[estilos.segmento, activo && [estilos.segmentoActivo, sombra.tarjeta]]}
          >
            {/* Con letra muy grande, se achica antes que cortar la palabra al medio. */}
            <Text numberOfLines={1} adjustsFontSizeToFit={grande} maxFontSizeMultiplier={1.6} style={[tipo.secundario, { fontFamily: fuente.semibold, color: activo ? color.tinta : color.tinta500 }]}>{o.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Iniciales en círculo: identifica al contacto de un vistazo. */
export function Avatar({ nombre, tamano = 40, tono = 'neutro' }: { nombre: string; tamano?: number; tono?: 'neutro' | 'pino' | 'terracota' }) {
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  const [fondo, tinta] = { neutro: [color.hundido, color.tinta700], pino: [color.pino100, color.pino700], terracota: [color.terracota100, color.terracota600] }[tono];
  return (
    <View style={{ width: tamano, height: tamano, borderRadius: radio.pill, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fuente.semibold, fontSize: tamano * 0.36, color: tinta }}>{iniciales || '?'}</Text>
    </View>
  );
}

/** Fila de dato: etiqueta tenue a la izquierda, valor firme a la derecha. */
export function Dato({ etiqueta, valor, ultimo = false }: { etiqueta: string; valor: string | number | null | undefined; ultimo?: boolean }) {
  if (valor === null || valor === undefined || valor === '') return null;
  return (
    <View style={[estilos.dato, !ultimo && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: color.lineaFuerte }]}>
      <Text style={tipo.secundario}>{etiqueta}</Text>
      <Text style={[tipo.cuerpoFuerte, { fontSize: 15, flexShrink: 1, textAlign: 'right' }]}>{String(valor)}</Text>
    </View>
  );
}

export function Cargando() {
  return (
    <View style={{ paddingVertical: espacio.xxxl, alignItems: 'center' }}>
      <ActivityIndicator color={color.pino700} />
    </View>
  );
}

export function Aviso({ texto, tono = 'info' }: { texto: string; tono?: 'info' | 'exito' | 'advertencia' | 'peligro' }) {
  const t = {
    info: [color.pino50, color.pino700],
    exito: [color.exitoFondo, color.exito],
    advertencia: [color.terracota100, color.terracota600],
    peligro: [color.peligroFondo, color.peligro],
  }[tono];
  const icono: NombreIcono = { info: 'info', exito: 'check-circle', advertencia: 'alert-triangle', peligro: 'alert-circle' }[tono] as NombreIcono;
  return (
    <View accessibilityRole={tono === 'peligro' ? 'alert' : undefined} style={{ flexDirection: 'row', gap: espacio.m, padding: espacio.l, borderRadius: radio.m, backgroundColor: t[0] }}>
      <Feather name={icono} size={18} color={t[1]} style={{ marginTop: 2 }} />
      <Text style={[tipo.secundario, { color: t[1], flex: 1 }]}>{texto}</Text>
    </View>
  );
}

export function MensajeError({ texto, onReintentar }: { texto: string; onReintentar?: () => void }) {
  return (
    <View style={{ gap: espacio.m }}>
      <Aviso tono="peligro" texto={texto} />
      {onReintentar && <Boton titulo="Reintentar" icono="refresh-cw" variante="secundario" onPress={onReintentar} />}
    </View>
  );
}

/** Estado vacío: ícono, frase corta y, si corresponde, qué hacer. */
export function Vacio({ icono, titulo, texto, accion }: {
  icono: NombreIcono; titulo: string; texto?: string; accion?: { titulo: string; onPress: () => void };
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: espacio.xxxl, paddingHorizontal: espacio.xl, gap: espacio.m }}>
      <View style={{ width: 64, height: 64, borderRadius: radio.pill, backgroundColor: color.hundido, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={icono} size={26} color={color.tinta400} />
      </View>
      <Text style={[tipo.subtitulo, { textAlign: 'center' }]}>{titulo}</Text>
      {!!texto && <Text style={[tipo.secundario, { textAlign: 'center', maxWidth: 280 }]}>{texto}</Text>}
      {accion && <Boton titulo={accion.titulo} variante="secundario" onPress={accion.onPress} style={{ marginTop: espacio.s }} />}
    </View>
  );
}

/**
 * Superficie que se hunde apenas al tocarla (escala 0,97 con resorte):
 * confirma el toque al instante, antes de que pase cualquier otra cosa.
 * Base de botones, tarjetas y filas tocables.
 */
export function Presionable({ onPress, onLongPress, disabled, style, envoltura, children, accessibilityLabel, accessibilityRole = 'button', accessibilityState, hitSlop, escala = 0.97 }: {
  /** Mantener apretado (por ejemplo, para empezar a elegir varias). */
  onLongPress?: () => void;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle> | ((estado: { pressed: boolean }) => StyleProp<ViewStyle>);
  /** Ubicación en el contenedor (flex, márgenes): va en la capa que se anima. */
  envoltura?: StyleProp<ViewStyle>;
  children: ReactNode | ((estado: { pressed: boolean }) => ReactNode);
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'checkbox' | 'tab' | 'link';
  accessibilityState?: AccessibilityState;
  hitSlop?: number;
  escala?: number;
}) {
  const [valor] = useState(() => new Animated.Value(1));
  const animar = (a: number) => Animated.spring(valor, { toValue: a, useNativeDriver: true, speed: 50, bounciness: a === 1 ? 6 : 0 }).start();
  return (
    <Animated.View style={[envoltura, { transform: [{ scale: valor }] }]}>
      <Pressable
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        hitSlop={hitSlop}
        disabled={disabled}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={350}
        onPressIn={() => animar(escala)}
        onPressOut={() => animar(1)}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Chip para elegir o filtrar: se rellena de verde al activarse; `numero` dice cuántos hay. */
export function Chip({ texto, activo = false, onPress, numero, alerta = false, icono }: {
  texto: string; activo?: boolean; onPress: () => void; numero?: number | null; alerta?: boolean; icono?: NombreIcono;
}) {
  const resaltar = alerta && !!numero && !activo;
  const tinta = activo ? color.superficie : resaltar ? color.terracota600 : color.tinta700;
  return (
    <Presionable
      accessibilityState={{ selected: activo }}
      accessibilityLabel={numero == null ? texto : `${texto}: ${numero}`}
      onPress={onPress}
      hitSlop={margenParaTocar(40)}
      escala={0.95}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: espacio.xs + 2, minHeight: 40, paddingHorizontal: espacio.l, borderRadius: radio.pill, borderWidth: 1,
        borderColor: activo ? color.pino700 : resaltar ? color.terracota600 : color.lineaFuerte,
        backgroundColor: activo ? color.pino700 : pressed ? color.hundido : color.superficie,
      })}
    >
      {activo && !icono && <Feather name="check" size={14} color={tinta} />}
      {icono && <Feather name={icono} size={15} color={tinta} />}
      <Text style={{ fontFamily: activo ? fuente.semibold : fuente.medio, fontSize: 14, color: tinta }}>{texto}</Text>
      {numero != null && (
        <Text style={{ fontFamily: fuente.semibold, fontSize: 13, color: activo ? color.pino100 : resaltar ? color.terracota600 : color.tinta500 }}>{numero}</Text>
      )}
    </Presionable>
  );
}

/** Botón redondo solo con ícono, para la barra inferior junto a la acción principal. */
export function BotonIcono({ icono, etiqueta, onPress, deshabilitado = false }: { icono: NombreIcono; etiqueta: string; onPress: () => void; deshabilitado?: boolean }) {
  return (
    <Presionable
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 52, height: 52, borderRadius: radio.m, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? '#D3E1D9' : color.pino100, opacity: deshabilitado ? 0.45 : 1,
      })}
    >
      <Feather name={icono} size={20} color={color.pino700} />
    </Presionable>
  );
}

/** Estado en una píldora: punto de color + texto, sin gritar. */
export function Pildora({ texto, tono }: { texto: string; tono: 'exito' | 'info' | 'alerta' | 'neutro' | 'peligro' }) {
  const [fondo, tinta] = {
    exito: [color.exitoFondo, color.exito],
    info: [color.infoFondo, color.info],
    alerta: [color.terracota100, color.terracota600],
    neutro: [color.hundido, color.tinta500],
    peligro: [color.peligroFondo, color.peligro],
  }[tono];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.xs + 2, alignSelf: 'flex-start', paddingHorizontal: espacio.s + 2, paddingVertical: espacio.xs, borderRadius: radio.pill, backgroundColor: fondo }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tinta }} />
      <Text style={{ fontFamily: fuente.semibold, fontSize: 12, color: tinta }}>{texto}</Text>
    </View>
  );
}

/**
 * Fila de acción dentro de una tarjeta: ícono en baldosa, título, detalle y flecha.
 * Toda la fila es el botón (no un botón chico al costado que aprieta el texto).
 */
export function FilaAccion({ icono, titulo, detalle, onPress, tono = 'pino' }: {
  icono: NombreIcono; titulo: string; detalle?: string; onPress: () => void; tono?: 'pino' | 'neutro';
}) {
  const lineas = useLetraGrande() ? 5 : 2;
  return (
    <Presionable
      // El lector de pantalla lee las dos líneas, no solo el título.
      accessibilityLabel={detalle ? `${titulo}. ${detalle}` : titulo}
      onPress={onPress}
      escala={0.98}
      style={({ pressed }) => [estilos.tarjeta, { flexDirection: 'row', alignItems: 'center', gap: espacio.m, backgroundColor: pressed ? color.pino50 : color.superficie }]}
    >
      <View style={{ width: 44, height: 44, borderRadius: radio.s + 2, backgroundColor: tono === 'pino' ? color.pino100 : color.hundido, alignItems: 'center', justifyContent: 'center' }}>
        <Feather name={icono} size={20} color={tono === 'pino' ? color.pino700 : color.tinta700} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={tipo.cuerpoFuerte} numberOfLines={lineas}>{titulo}</Text>
        {!!detalle && <Text style={tipo.secundario} numberOfLines={lineas}>{detalle}</Text>}
      </View>
      <Feather name="chevron-right" size={18} color={color.tinta400} />
    </Presionable>
  );
}

/**
 * Contador para cantidades chicas (ambientes, baños): dos toques en vez de
 * abrir el teclado. Vacío muestra "—" y el primer + lo lleva a `inicial`.
 */
export function Contador({ etiqueta, valor, onCambio, inicial = 1, maximo = 20 }: {
  etiqueta: string; valor: number | null; onCambio: (v: number | null) => void; inicial?: number; maximo?: number;
}) {
  const boton = (icono: 'minus' | 'plus', deshabilitado: boolean, hacer: () => void) => (
    <Presionable
      accessibilityLabel={`${icono === 'plus' ? 'Sumar' : 'Restar'} ${etiqueta.toLowerCase()}`}
      accessibilityState={{ disabled: deshabilitado }}
      disabled={deshabilitado}
      onPress={hacer}
      escala={0.9}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 36, height: 36, borderRadius: radio.pill, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? '#D3E1D9' : color.pino100, opacity: deshabilitado ? 0.35 : 1,
      })}
    >
      <Feather name={icono} size={16} color={color.pino700} />
    </Presionable>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: espacio.m, paddingVertical: espacio.m }}>
      <Text style={[tipo.cuerpo, { flex: 1, color: color.tinta700 }]}>{etiqueta}</Text>
      {boton('minus', valor === null, () => onCambio(valor !== null && valor > 0 ? valor - 1 : null))}
      <Text accessibilityLiveRegion="polite" style={{ minWidth: 28, textAlign: 'center', fontFamily: fuente.display, fontSize: 20, color: valor === null ? color.tinta400 : color.tinta }}>
        {valor ?? '—'}
      </Text>
      {boton('plus', valor !== null && valor >= maximo, () => onCambio(valor === null ? inicial : valor + 1))}
    </View>
  );
}

/**
 * Degradé sobre fotos (para leer texto o íconos encima). Usa el
 * `backgroundImage` de React Native: sin librerías. `desde` y `hasta`
 * son colores CSS; `direccion`, hacia dónde va el degradé.
 */
export function Degrade({ desde, hasta, direccion = 'to bottom', style }: {
  desde: string; hasta: string; direccion?: 'to bottom' | 'to top'; style?: StyleProp<ViewStyle>;
}) {
  return <View pointerEvents="none" style={[{ backgroundImage: `linear-gradient(${direccion}, ${desde}, ${hasta})` }, style]} />;
}

/** Título de sección en Fraunces, con un número tenue y, si hace falta, una acción a la derecha. */
export function TituloSeccion({ titulo, numero, accion }: {
  titulo: string; numero?: string | number | null; accion?: { titulo: string; onPress: () => void };
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: espacio.s }}>
      <Text accessibilityRole="header" style={tipo.seccion}>{titulo}</Text>
      {numero != null && <Text style={[tipo.secundario, { color: color.tinta400 }]}>{numero}</Text>}
      <View style={{ flex: 1 }} />
      {accion && (
        <Text accessibilityRole="button" onPress={accion.onPress} suppressHighlighting style={{ fontFamily: fuente.semibold, fontSize: 15, color: color.pino700, padding: espacio.xs }}>
          {accion.titulo}
        </Text>
      )}
    </View>
  );
}

export const estilos = StyleSheet.create({
  boton: { minHeight: 56, paddingHorizontal: espacio.xl, borderRadius: radio.m, flexDirection: 'row', gap: espacio.s, alignItems: 'center', justifyContent: 'center' },
  botonTexto: { fontFamily: fuente.semibold, fontSize: 16 },
  input: { flexDirection: 'row', alignItems: 'center', gap: espacio.m, minHeight: 56, paddingHorizontal: espacio.l, backgroundColor: color.superficie, borderWidth: 1, borderColor: color.lineaFuerte, borderRadius: radio.m },
  // En web, el borde del campo ya marca el foco: sin el recuadro del navegador.
  inputTexto: { flex: 1, fontFamily: fuente.texto, fontSize: 16, color: color.tinta, paddingVertical: espacio.m, outlineWidth: 0, minWidth: 0 },
  inputGrande: { fontFamily: fuente.display, fontSize: 22 },
  tarjeta: { backgroundColor: color.superficie, borderRadius: radio.l, padding: espacio.l, gap: espacio.m, ...sombra.tarjeta },
  barra: { backgroundColor: color.superficie, paddingTop: espacio.m, paddingHorizontal: espacio.xl, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.lineaFuerte },
  segmentado: { flexDirection: 'row', backgroundColor: color.hundido, borderRadius: radio.m, padding: espacio.xs },
  segmento: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radio.s + 2 },
  segmentoActivo: { backgroundColor: color.superficie },
  dato: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: espacio.l, paddingVertical: espacio.m },
});
