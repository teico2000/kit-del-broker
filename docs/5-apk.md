# 5. APK y publicación

## Cómo llega la app a los teléfonos

```
push a main
   │
   ▼
GitHub Actions: workflow "APK" (.github/workflows/apk.yml)
   1. npm ci y npm test
   2. Arma la clave de firma desde los secretos del repo
   3. expo prebuild          → genera el proyecto Android nativo (carpeta android/, no se versiona)
   4. gradlew assembleRelease → compila el APK firmado
   5. Lo renombra kit-del-broker-<versión>.apk y lo sube como artifact
   6. Crea el Release v<versión> con el APK adjunto
   │
   ▼
github.com/teico2000/kit-del-broker/releases → se baja e instala en Android
```

Tarda entre 30 y 45 minutos, casi todo en el paso de compilar. También se puede lanzar a mano desde la pestaña **Actions → APK → Run workflow**.

Un push a otra rama (o un PR) también compila el APK y lo deja en *Artifacts* de esa corrida, pero **no publica Release**: eso solo pasa en la rama principal.

## Versionado

- `app.config.js` toma el número de corrida del workflow (`KIT_VERSION_CODE`) y lo usa como:
  - `versionCode` de Android (tiene que subir siempre para que se instale encima), y
  - el tercer número de la versión: `0.1.<corrida>` (por ejemplo `0.1.7`).
- No hay que tocar números a mano. El `0.1` sale de `app.json`: si algún día se quiere pasar a `1.0`, se cambia ahí.

## Firma

Android solo instala una versión encima de otra si las dos están firmadas **con la misma clave**. Por eso:

- La clave se creó una vez, en la PC de Matteo, y vive **fuera del repo** (con su resguardo). Nunca se sube: `*.keystore` está en `.gitignore`.
- El workflow la recibe por cuatro **secretos** del repo (Settings → Secrets and variables → Actions): `KIT_KEYSTORE_BASE64`, `KIT_KEYSTORE_PASSWORD`, `KIT_KEY_ALIAS`, `KIT_KEY_PASSWORD`.
- `plugins/firma-release.js` es un plugin de Expo que, durante el `prebuild`, agrega al `build.gradle` una configuración de firma que lee esas variables de entorno. Sin las variables firma con la clave de debug (como un build local).
- Si los secretos no están, el workflow igual compila pero avisa con un warning y no publica Release.
- Cómo crear y cargar la clave desde cero está en el [README](../README.md#cargar-la-clave-una-sola-vez).

> **Importante:** si se pierde la clave, los teléfonos no van a poder actualizar: hay que desinstalar e instalar de nuevo (y se pierden los contratos guardados). Las versiones anteriores a la 0.1.5 estaban firmadas con la clave de debug, así que quien tenga una de esas tiene que desinstalarla una vez.

## Instalar y actualizar

1. Desde el teléfono, entrar a [Releases](https://github.com/teico2000/kit-del-broker/releases/latest) y bajar el `.apk` (solo la primera vez).
2. Abrirlo y permitir "instalar apps de origen desconocido" si Android lo pide.

### Actualización automática

Desde la versión que trae esto, **la app se fija sola si hay una versión nueva** cada vez que se abre (y al volver a ella, como mucho una vez por hora):

1. Pregunta a la API pública de GitHub por el último Release (el repo es público: no hace falta token).
2. Si el número de build del Release es mayor que el de la app, el inicio muestra **"Hay una versión nueva del Kit"** con lo que cambió.
3. Con **Actualizar**, baja el APK dentro de la app (con barra de avance) y abre el instalador de Android.
4. La persona toca **Instalar**. La primera vez Android pide además permitir instalar apps desde el Kit.

Android no deja instalar un APK sin ese toque si no viene de Play Store: es lo más automático posible sin la tienda. Sin señal, o si GitHub no responde, la app no muestra nada y sigue andando igual. Si la descarga falla, aparece un botón para bajarlo desde GitHub.

Lo que hace cada parte: `src/lib/kit/actualizacion.ts` (lee el Release y compara versiones, con tests), `src/lib/device/actualizar.ts` (red y descarga), `src/features/kit/useActualizacion.ts` (cuándo preguntar) y `modules/instalador-apk/` (módulo nativo propio de Android que abre el instalador, sin dependencias externas).

> Las versiones anteriores a esta no buscan actualizaciones: hay que instalar a mano una sola vez la primera que lo trae.

## Si el build falla

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| Falla en `npm test` | Un test roto | Correr `npm test` local y arreglar. |
| Falla en "Clave de firma" con `base64: invalid input` o `keytool` | Secretos pegados con saltos de línea de Windows o con espacios | El paso ya limpia `\r`, `\n` y BOM. Si sigue, volver a cargar el secreto copiando solo el texto. |
| Falla en "Compilar" | Cambio de dependencias nativas o del SDK | Mirar el log de Gradle; probar `npx expo prebuild --clean` y `npm run android` local. |
| Falla en "Publicar Release" con "already exists" | Dos builds con el mismo número (raro) | Inofensivo: el APK quedó en *Artifacts* de esa corrida. |
| Release sin APK | El paso de subir se cortó | Volver a correr el workflow a mano. |

## iOS

No hay build de iOS: necesita una cuenta de Apple Developer paga y una Mac o el servicio EAS de Expo. El código es compatible, así que si en algún momento se quiere, es configuración y no reescritura.
