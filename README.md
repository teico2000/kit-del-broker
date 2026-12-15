# Kit del broker

App para brokers inmobiliarios con las cuentas del día a día. Funciona **sin cuenta y sin conexión**: todo se calcula en el teléfono con los índices que vienen dentro de la app.

Lo que se guarda (contratos y datos del broker) queda solo en el teléfono, o en el localStorage del navegador en web: no hay cuentas ni usuarios.

Es un complemento de la web de PropiedadLibre: **no comparte base de datos ni servidor** con ella.

## Qué hace

| Calculadora | Qué resuelve |
| --- | --- |
| Ajuste de alquiler | Aumento por IPC (INDEC) o ICL (BCRA), con proyección y cronograma. Sale como aviso por WhatsApp o PDF. |
| Gastos de ingreso | Lo que pone el inquilino para entrar: depósito, honorarios (Ley 10.973) y sellado (Provincia de Buenos Aires). |
| Rentabilidad | Cuánto rinde una propiedad por año y en cuántos años se recupera. |
| Contratos guardados | Guarda contratos de alquiler en el teléfono y los ordena por el próximo aumento. Los de los próximos 30 días aparecen en el inicio. |
| Tasación rápida | Valor sugerido y rango con 3 a 5 comparables (m² homologado). Informe PDF para el dueño. |
| Descripción de aviso | Título y texto para el portal armados con una plantilla, sin conexión. |
| Mis datos | Nombre, inmobiliaria, matrícula y teléfono: firman cada WhatsApp y PDF. |
| Gastos de compraventa | Cuánto pone el comprador y cuánto le queda al vendedor (comisiones, escribano, sellos PBA). |

## Cómo correrla

Necesitás Node 22.

```bash
npm install
npm start          # Expo: abrí con la app de desarrollo o con "w" para web
npm run web        # directo en el navegador
```

## Antes de subir cambios

```bash
npm run typecheck
npm run lint
npm test
```

GitHub Actions corre lo mismo en cada push.

## Actualizar los índices

Los valores de IPC e ICL están en `src/lib/kit/datosIndices.ts`. Para bajarlos de nuevo desde INDEC y BCRA, desde una PC con internet:

```bash
npm run indices
```

## Estructura

```
src/app/            pantallas (Expo Router): una por calculadora
src/components/     sistema visual (theme.ts: papel cálido, verde pino, terracota; Fraunces + Inter) y piezas de UI
src/features/kit/   piezas compartidas del Kit (barra de WhatsApp/PDF, cifras)
src/lib/kit/        motor de cálculo, sin dependencias de React (tiene tests)
src/lib/device/     PDF y compartir, con versión web
scripts/            descarga de índices
tests/              tests con node:test
```

Origen: el Kit nació dentro de `mobile/` en la rama `feature/movil-v2` de propiedadlibre3 y se separó acá.

## APK actualizable

GitHub Actions arma un APK en cada push (pestaña **Actions**, en *Artifacts*). En la rama principal, si están cargados los secretos de la clave, además lo firma siempre con la misma clave y lo publica en **Releases**: cada versión nueva se instala encima de la anterior y no se pierde lo guardado. El número de versión sube solo con cada build.

### Cargar la clave (una sola vez)

1. En la PC, crear la clave (pide una contraseña y unos datos; usá la misma contraseña para todo). Con Android Studio instalado, `keytool` está en `C:\Program Files\Android\Android Studio\jbr\bin`:

   ```powershell
   keytool -genkeypair -v -keystore kit.keystore -alias kit -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Pasarla a texto y copiarla:

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("kit.keystore")) | Set-Clipboard
   ```

3. En GitHub: **Settings → Secrets and variables → Actions → New repository secret**, cargar:

   | Secreto | Valor |
   | --- | --- |
   | `KIT_KEYSTORE_BASE64` | lo que quedó copiado en el paso 2 |
   | `KIT_KEYSTORE_PASSWORD` | la contraseña |
   | `KIT_KEY_ALIAS` | `kit` |
   | `KIT_KEY_PASSWORD` | la contraseña |

4. Guardar `kit.keystore` y la contraseña en un lugar seguro, **fuera del repo**. Si se pierden, los teléfonos tienen que desinstalar la app para instalar la siguiente.

Un APK firmado con la clave de prueba (antes de cargar los secretos) no se actualiza con uno firmado con la clave nueva: esa única vez hay que desinstalar e instalar.
