import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Sistema visual de PropiedadLibre.
 * Escalas fijas (Refactoring UI): ningún valor suelto en las pantallas.
 * Neutros cálidos (papel, tinta), un verde pino como marca y un terracota
 * solo para lo que pasa hoy.
 */

export const color = {
  // Neutros cálidos, del fondo a la tinta.
  papel: '#F6F3EE',
  superficie: '#FFFFFF',
  hundido: '#EFEBE4',
  linea: '#E7E2DA',
  lineaFuerte: '#D6CFC4',
  tinta: '#1C1A17',
  tinta700: '#3F3B35',
  tinta500: '#6E6860',
  tinta400: '#878078', // 3.3:1 sobre papel: íconos, bordes de controles y texto deshabilitado (no para texto común)

  // Marca: verde pino.
  pino950: '#0D241F',
  pino900: '#12302A',
  pino700: '#1D4A3F',
  pino600: '#24594C',
  pino300: '#9DBDB0', // íconos y texto secundario sobre pino900
  pino100: '#E3ECE7',
  pino50: '#F1F5F2',

  // Acento: terracota, para "hoy" y lo urgente.
  terracota600: '#A64B25', // 4.7:1 sobre terracota100 y 5.2:1 sobre papel
  terracota400: '#D9895F', // solo sobre fondos oscuros (pino900)
  terracota100: '#F6E4D9',

  // Texto sobre fondos oscuros y fotos.
  crema: '#FBF8F2',

  // Estados.
  exito: '#2F6B47',
  exitoFondo: '#E4F0E7',
  info: '#2C5282',
  infoFondo: '#E6EDF6',
  peligro: '#9B2C2C',
  peligroFondo: '#FBEAEA',
} as const;

export const espacio = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/** s: chips y miniaturas · m: botones y campos · l: tarjetas · xl: hojas y la tarjeta de la próxima visita. */
export const radio = { s: 8, m: 16, l: 20, xl: 28, pill: 999 } as const;

export const fuente = {
  display: 'Fraunces_600SemiBold',
  displayItalica: 'Fraunces_400Regular_Italic',
  /** Para destacar una palabra dentro de un título ("Buen día, *Bruno*"). */
  displayItalicaFuerte: 'Fraunces_600SemiBold_Italic',
  texto: 'Inter_400Regular',
  medio: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

/** Escala tipográfica (~1.2). */
export const tipo = {
  /** La hora de una visita: el dato que se lee desde lejos. */
  hero: { fontFamily: fuente.display, fontSize: 56, lineHeight: 60, color: color.tinta, letterSpacing: -2 },
  display: { fontFamily: fuente.display, fontSize: 34, lineHeight: 38, color: color.tinta, letterSpacing: -1.2 },
  titulo: { fontFamily: fuente.display, fontSize: 28, lineHeight: 32, color: color.tinta, letterSpacing: -0.8 },
  /** Título de sección ("Para hacer", "Fotos"): reemplaza a las etiquetas en mayúscula. */
  seccion: { fontFamily: fuente.display, fontSize: 22, lineHeight: 26, color: color.tinta, letterSpacing: -0.4 },
  subtitulo: { fontFamily: fuente.semibold, fontSize: 18, lineHeight: 24, color: color.tinta },
  cuerpoFuerte: { fontFamily: fuente.semibold, fontSize: 16, lineHeight: 22, color: color.tinta },
  cuerpo: { fontFamily: fuente.texto, fontSize: 16, lineHeight: 24, color: color.tinta700 },
  secundario: { fontFamily: fuente.texto, fontSize: 14, lineHeight: 20, color: color.tinta500 },
  etiqueta: { fontFamily: fuente.semibold, fontSize: 11, lineHeight: 14, color: color.tinta500, letterSpacing: 0.9, textTransform: 'uppercase' },
  numero: { fontFamily: fuente.display, fontSize: 20, lineHeight: 24, color: color.tinta },
} satisfies Record<string, TextStyle>;

/** Sombras: una chica para tarjetas, una grande para lo que flota. */
export const sombra = {
  tarjeta: Platform.select<ViewStyle>({
    android: { elevation: 1.5, shadowColor: '#1C1A17' },
    default: { shadowColor: '#1C1A17', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  }),
  flotante: Platform.select<ViewStyle>({
    android: { elevation: 8, shadowColor: '#1C1A17' },
    default: { shadowColor: '#1C1A17', shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: -4 } },
  }),
} as const;

/** Ancho máximo del contenido en pantallas grandes (tablet, web). */
export const anchoMaximo = 640;
