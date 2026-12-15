# 3. Arquitectura

## Stack

| Pieza | Qué es | Equivalente en Laravel |
| --- | --- | --- |
| **Expo SDK 58** | Plataforma sobre React Native: compila la app a Android (e iOS) y también a web. | El framework |
| **React Native 0.88 + React 19** | La UI se escribe con componentes (`<View>`, `<Text>`) en vez de HTML. | Las vistas Blade |
| **Expo Router** | Rutas por archivo: cada `src/app/x.tsx` es la pantalla `/x`. | `routes/web.php` + controladores, pero por convención de archivos |
| **TypeScript estricto** | Todo el código está tipado. | — |
| **node:test** | Tests del motor de cálculo, sin librerías extra. | PHPUnit |
| **GitHub Actions** | Tests en cada push y APK firmado. | CI / deploy |

No hay backend, base de datos ni variables de entorno. La app arranca sin configuración.

## Capas

El código está separado para que **la matemática no dependa de la pantalla**:

```
src/
├── app/              PANTALLAS (Expo Router). Una por ruta. Leen lo que tipea el usuario,
│                     llaman al motor y dibujan el resultado. No hacen cuentas.
├── features/kit/     PIEZAS DEL KIT compartidas entre pantallas: cifras grandes, barra de
│                     WhatsApp/PDF, gráfico en escalones, campos de monto/fecha/% y hooks
│                     que leen lo guardado (useContratos, usePerfil).
├── components/       SISTEMA VISUAL: theme.ts (colores, tipografías, espacios) y ui.tsx
│                     (Boton, Campo, Tarjeta, Chip, Aviso, Segmentado…).
└── lib/
    ├── kit/          MOTOR: funciones puras en TypeScript, sin React ni Expo. Todas las
    │                 cuentas, validaciones, textos de WhatsApp y HTML del PDF. Tiene tests.
    ├── device/       Lo que toca el teléfono: guardar archivos y generar/compartir PDF.
    │                 Cada archivo tiene su versión .web.ts para el navegador.
    └── formato.ts    Formato de precios y escape de HTML.
scripts/              actualizar-indices.ts: baja IPC e ICL y regenera datosIndices.ts.
tests/                Tests del motor (node:test).
plugins/              firma-release.js: plugin de Expo que agrega la firma al build de Android.
```

La regla es que **`src/lib/kit/` no importa nada de React ni de Expo**. Por eso se prueba con Node directo y se podría reusar en otro lado (por ejemplo en la web de PropiedadLibre) copiando la carpeta.

En términos de Laravel: `lib/kit/` es como tener las cuentas en clases de servicio puras, `app/` son los controladores con sus vistas, y `components/` es el layout y los componentes Blade.

## Recorrido de un cálculo (ejemplo: ajuste de alquiler)

```
alquiler.tsx            el usuario carga los datos
   │  entradaAjuste.ts  los pasa a parámetros de URL (aParametros)
   ▼
cronograma.tsx          lee los parámetros (useLocalSearchParams → deParametros)
   │  ajuste.ts         calcularCronograma(datos + INDICES_EMPAQUETADOS)
   │                    dibuja cifras, gráfico y cronograma con piezas de features/kit
   │  aviso.ts          textoAvisoAjuste / htmlAjuste + firma de "Mis datos"
   ▼
mandar.tsx              vista previa del WhatsApp (envio.ts guarda el aviso en memoria)
   └─► WhatsApp (link wa.me; si no abre, menú de compartir)   o   PDF (lib/device/kit.ts)
```

Las demás calculadoras son más simples: una sola pantalla que calcula en vivo mientras se tipea (`useMemo` sobre la función del motor) y la misma barra de WhatsApp/PDF abajo.

## Navegación

- `src/app/_layout.tsx` carga las fuentes y define un **Stack** con todas las pantallas y sus títulos.
- Se navega con `router.push('/ruta')` o `router.push({ pathname, params })`.
- Los parámetros viajan como texto en la URL (por eso existe `entradaAjuste.ts`, que convierte ida y vuelta).
- En web cada pantalla tiene su URL real (`/tasacion`, `/cronograma?indice=IPC&…`).

## Dónde se guardan los datos

Solo se guardan dos cosas: los **contratos** y **Mis datos**. Ambos pasan por `almacen` (`src/lib/device/almacen.ts`), que tiene dos métodos, `leer(nombre)` y `guardar(nombre, texto)`:

| Plataforma | Dónde |
| --- | --- |
| Android / iOS | Un archivo JSON por nombre en la carpeta privada de la app: `Documentos/kit/contratos.json`, `Documentos/kit/perfil.json` (`expo-file-system`). |
| Web | `localStorage`, con claves `kitdelbroker.contratos` y `kitdelbroker.perfil`. |

- Expo elige el archivo solo: en web usa `almacen.web.ts` y en el teléfono `almacen.ts`. Es la misma convención para `kit.ts` / `kit.web.ts`.
- Lo que se lee se **valida** (`leerContratos`, `leerPerfil`): si el JSON está roto o viene de una versión vieja, se descarta lo que no sirve en lugar de romper la app.
- Al **actualizar** el APK los datos se mantienen. Al **desinstalar** se borran. No hay copia en la nube.

## Índices (IPC e ICL)

- Vienen **dentro de la app** en `src/lib/kit/datosIndices.ts` (generado, no se edita a mano): IPC mensual desde 2017 y ICL diario desde julio de 2020.
- Las funciones del motor reciben los índices **por parámetro**, así los tests usan series inventadas y la app usa las empaquetadas.
- Para tener índices nuevos en los teléfonos hay que regenerar el archivo y publicar un APK nuevo. Ver [4-desarrollo.md](4-desarrollo.md#actualizar-los-índices).

## WhatsApp y PDF

- `src/lib/kit/aviso.ts` arma, para cada calculadora, el **texto** (con formato de WhatsApp: `*negrita*`, `_cursiva_`) y el **HTML** del PDF (con su CSS, A4).
- `src/lib/device/kit.ts` pasa el HTML a PDF con `expo-print` y lo comparte con `expo-sharing`. En web (`kit.web.ts`) abre una pestaña e imprime.
- `src/features/kit/piezas.tsx` → `AccionesDeAviso` es la barra con los dos botones que usan todas las pantallas.

## Sistema visual

- Definido en `src/components/theme.ts`: papel cálido de fondo, **verde pino** como color principal, **terracota** como acento; tipografías **Fraunces** (cifras y títulos) e **Inter** (texto).
- Las pantallas siguen el Figma del proyecto, página "Kit del broker" (pedirle el acceso a Matteo).
- No se usan colores ni tamaños sueltos: todo sale de `color`, `espacio`, `radio`, `tipo` y `sombra`.
- Ancho máximo de 640 px para que en web o tablet no se estire.

## Dependencias

Solo las de Expo necesarias: `expo-router`, `expo-file-system`, `expo-print`, `expo-sharing`, `expo-font` con las fuentes de Google, y `@expo/vector-icons` (íconos Feather). Al separar el Kit del repo original se sacaron cámara, ubicación, notificaciones, almacenamiento seguro y selector de fechas, porque no se usan. La regla del proyecto es **no sumar dependencias sin consultarlo**.
