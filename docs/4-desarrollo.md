# 4. Trabajar en el código

## Correrla en la PC

Hace falta **Node 22** y nada más (no hay base de datos ni `.env`).

```bash
npm install
npm run web        # abre la app en el navegador: es la forma más rápida de probar
npm start          # servidor de Expo; con "w" abre web, con "a" un emulador Android
```

Para probar en el teléfono sin compilar nada, alcanza con instalar el APK de [Releases](https://github.com/teico2000/kit-del-broker/releases/latest). Para desarrollo con recarga en vivo en Android se usa `npm run android` (necesita Android Studio y el SDK) o el APK de desarrollo.

## Los checks

Antes de subir cualquier cambio:

```bash
npm run typecheck   # TypeScript sin errores
npm run lint        # ESLint (config de Expo)
npm test            # tests del motor
```

GitHub Actions corre exactamente lo mismo en cada push y en cada PR (workflow **Tests**). El workflow **APK** además vuelve a correr los tests antes de compilar.

### Los tests

- Están en `tests/*.test.ts` y usan `node:test` con `--experimental-strip-types`: Node ejecuta TypeScript directo, sin compilar ni instalar Jest.
- Por eso los archivos de `src/lib/kit/` se importan entre sí **con la extensión `.ts`** (`import … from './fechas.ts'`). Si se olvida, los tests fallan aunque la app ande.
- Cubren el motor: ajuste IPC/ICL (con series inventadas), gastos, tasación, compraventa, crédito, comisión, contratos guardados, perfil, lectura de las fuentes oficiales y el formato de los campos.
- Las pantallas se revisan a mano en web y en el APK.

| Archivo | Qué prueba |
| --- | --- |
| `kit.test.ts` | Fechas, ajuste IPC e ICL (rezago, proyecciones, pendientes), validaciones, gastos de ingreso, rentabilidad, textos de aviso, lectura de INDEC y BCRA |
| `nuevas.test.ts` | Tasación, compraventa, contratos guardados, aumentos del inicio, descripción de aviso, perfil |
| `credito.test.ts` | Cuota francesa, crédito, alcance con ingreso, comisión, avisos de crédito y rentabilidad |
| `entrada.test.ts` | Montos con puntos de miles, máscara de fecha, parámetros de la ruta |

## Sumar una calculadora nueva

Ejemplo: una calculadora de "expensas".

1. **Motor:** crear `src/lib/kit/expensas.ts` con un tipo `DatosExpensas`, un tipo de resultado y una función pura `expensas(d)` que devuelva `null` si los datos no sirven. Importar otros archivos del motor con `.ts`.
2. **Test:** crear `tests/expensas.test.ts` con casos de ejemplo calculados a mano y casos inválidos. Correr `npm test`.
3. **Aviso (opcional):** en `src/lib/kit/aviso.ts`, sumar `textoAvisoExpensas` y `htmlExpensas` siguiendo los existentes (usan `documento()`, `escapar()` y la firma).
4. **Pantalla:** crear `src/app/expensas.tsx`. Copiar la estructura de una parecida (`rentabilidad.tsx` es la más simple): `Encabezado`, campos (`CampoMonto`, `CampoPorcentaje`), resultado con `TarjetaOscura` / `Cifra`, y `AccionesDeAviso` abajo.
5. **Ruta:** registrarla en `src/app/_layout.tsx` con su título.
6. **Inicio:** sumar una `FilaCalculadora` en el grupo que corresponda de `src/app/index.tsx`.
7. **Glosario (opcional):** si usa términos nuevos, agregarlos en `src/lib/kit/glosario.ts`.
8. Correr los tres checks, probar en web y actualizar [2-funcionalidades.md](2-funcionalidades.md).

## Actualizar los índices

Los índices viven en `src/lib/kit/datosIndices.ts` (generado). Para traer los últimos:

```bash
npm run indices
```

- Baja el **IPC** del CSV de INDEC (`serie_ipc_divisiones.csv`, nivel general nacional). Si INDEC no responde, usa la API de Series de Tiempo de datos.gob.ar.
- Baja el **ICL** de la API de estadísticas del BCRA (v4.0, variable 40), desde julio de 2020.
- Reescribe `datosIndices.ts` con la fecha del día.
- Hay que correrlo **desde una PC con internet común**: algunos entornos en la nube bloquean esos sitios.

Después: correr los checks, hacer commit y push a `main`. GitHub Actions arma el APK nuevo y los teléfonos lo instalan encima.

**Cuándo:** INDEC publica el IPC a mediados de cada mes; el BCRA publica el ICL todos los días hábiles. Una vez por mes, después del IPC, alcanza.

## Ramas y cambios

- `main` es la rama principal: cada push publica un APK nuevo en Releases.
- Para cambios, mejor una rama aparte y un PR a `main`: los tests corren en el PR y el APK se publica recién al mergear.
- Nunca subir la clave de firma ni contraseñas (`*.keystore` está en `.gitignore`).
