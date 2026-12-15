# 1. Qué es y por qué

## El problema

Un broker inmobiliario hace todos los días las mismas cuentas: cuánto aumenta un alquiler por IPC o ICL, cuánto tiene que poner un inquilino para entrar, cuánto vale un departamento, cuánto le queda al vendedor o cuánto cobra él de comisión. Hoy las hace con planillas de Excel, con calculadoras web sueltas o a mano, y después le escribe al cliente explicando de dónde sale cada número.

## La solución

El **Kit del broker** junta esas cuentas en una sola app de bolsillo:

- Hace la cuenta con los datos oficiales (IPC de INDEC, ICL del BCRA) y las escalas de Provincia de Buenos Aires.
- Muestra **de dónde sale cada número**, línea por línea, para que el broker lo pueda explicar.
- Arma el mensaje para el cliente y lo manda por **WhatsApp** o como **PDF**, firmado con el nombre, la inmobiliaria y la matrícula del broker.
- Funciona **sin internet y sin cuenta**: se instala y se usa.

## Para quién

Lo pidió Octavio el 10/12/2026, con tres perfiles en mente:

| Perfil | Qué usa más |
| --- | --- |
| Broker de inmobiliaria | Ajuste de alquiler, gastos de ingreso, contratos guardados, mandar avisos por WhatsApp. |
| Desarrolladora que vende sin inmobiliaria | Gastos de compraventa, crédito UVA, rentabilidad (para el inversor). |
| Martillero / corredor público | Tasación rápida con informe PDF, comisión, escalas de la Ley 10.973. |

## Relación con PropiedadLibre

- Es un **complemento** de la web de PropiedadLibre (que es de Octavio, en Laravel).
- **No comparte base de datos ni servidor** con la web, y no la modifica. Es un repo aparte.
- Nació dentro de `mobile/` en la rama `feature/movil-v2` del repo `propiedadlibre3` y el 15/12/2026 se separó en este repo.

## Para qué se hizo

Es la app de la **tesis** (presentación el 21/12/2026). La demo dura unos 5 minutos y, como la app no necesita internet, no hay riesgo de que falle la conexión en el momento.

## Qué entra y qué no

| Entra | No entra (por decisión) |
| --- | --- |
| Calculadoras de alquiler, venta y números propios | Login, cuentas o usuarios |
| Guardar contratos y datos del broker en el teléfono | Servidor o API propia |
| WhatsApp y PDF | IA (la descripción de aviso usa una plantilla) |
| APK que se actualiza solo desde Releases | Notificaciones push (en su lugar, el inicio muestra los aumentos de los próximos 30 días) |
| Versión web para probar en la PC | Publicación en Play Store o App Store |

El detalle de cada decisión está en [6-decisiones.md](6-decisiones.md).
