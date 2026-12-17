# Kit del broker

App para brokers inmobiliarios con las cuentas del día a día. Funciona **sin cuenta y sin conexión**: todo se calcula en el teléfono con los índices que vienen dentro de la app.

Lo que se guarda (contratos y datos del broker) queda solo en el teléfono, o en el localStorage del navegador en web: no hay cuentas ni usuarios.

Es un complemento de la web de PropiedadLibre: **no comparte base de datos ni servidor** con ella.

## Documentación

La explicación completa (qué es, cada cálculo con su fórmula, la arquitectura, cómo sumar una calculadora, el APK y las decisiones tomadas) está en **[docs/](docs/README.md)**.

## Instalarla en Android

1. Entrá a [Releases](../../releases/latest) con tu usuario de GitHub (el repo es privado) y bajá el archivo `kit-del-broker-<versión>.apk` desde el teléfono (o pasalo desde la PC).
2. Abrilo. Si Android lo pide, permití "instalar apps de origen desconocido" para el navegador o el administrador de archivos.
3. Listo: no pide cuenta ni internet.

**Actualizaciones:** cada cambio que entra a la rama principal publica una versión nueva en Releases. Se instala encima de la anterior y no se pierde lo guardado. La app avisa sola cuando hay una versión nueva: tocás **Actualizar** y después **Instalar** (ver [docs/5-apk.md](docs/5-apk.md#actualización-automática)).

Si tenías instalada una versión de prueba anterior a la 0.1.5, desinstalala una vez antes de instalar la nueva (estaba firmada con otra clave).

## Qué hace

**Alquileres**

| Pantalla | Qué resuelve |
| --- | --- |
| Ajuste de alquiler | Aumento por IPC (INDEC) o ICL (BCRA): cuánto paga hoy, el próximo ajuste, gráfico y cronograma con la cuenta de cada período. |
| Así le llega | Vista previa del aviso para WhatsApp, con saludo opcional, y el PDF. La usan todas las calculadoras. |
| Contratos guardados | Guarda contratos en el teléfono y los ordena por el próximo aumento. Los de los próximos 30 días aparecen en el inicio. |
| Gastos de ingreso | Lo que pone el inquilino para entrar: depósito, honorarios (Ley 10.973) y sellos de Provincia. |

**Ventas**

| Pantalla | Qué resuelve |
| --- | --- |
| Tasación rápida | Valor sugerido y rango con 3 a 5 comparables (m² homologado). Informe PDF para el dueño. |
| Crédito hipotecario UVA | Primera cuota, ingreso que pide el banco, ahorro necesario y hasta cuánto puede comprar con su ingreso. |
| Gastos de compraventa | Cuánto pone el comprador y cuánto le queda al vendedor (comisiones, escribano, sellos). |
| Descripción de aviso | Título y texto para el portal armados con una plantilla. |

**Tus números y ayuda**

| Pantalla | Qué resuelve |
| --- | --- |
| Rentabilidad | Cuánto rinde una propiedad por año y en cuántos años se recupera. |
| Mi comisión | Cuánto le queda al broker de una operación, después de repartir e impuestos. |
| Glosario | IPC, ICL, sellos, UVA, m² homologado y más, explicados en simple. |
| Mis datos | Nombre, inmobiliaria, matrícula y teléfono: firman cada WhatsApp y PDF. |

## Cómo correrla

Necesitás Node 22 (en la PC). Para verla en el teléfono durante el desarrollo, alcanza con la web o con un APK de Releases.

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
