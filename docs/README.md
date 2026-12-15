# Documentación del Kit del broker

Esta carpeta explica la app completa: qué es, qué calcula, cómo está hecha y cómo se publica. Está pensada para alguien que abre el repo por primera vez y viene de la web (Laravel), sin experiencia previa en Expo.

## Orden de lectura

| # | Documento | Para qué |
| --- | --- | --- |
| 1 | [Qué es y por qué](1-que-es.md) | El propósito, para quién es, qué entra y qué no, y la relación con la web de PropiedadLibre. |
| 2 | [Funcionalidades y cálculos](2-funcionalidades.md) | Cada pantalla, qué datos pide, la fórmula que usa y de dónde salen los valores por defecto (leyes, índices). |
| 3 | [Arquitectura](3-arquitectura.md) | Las capas del código, la navegación, dónde se guardan los datos, cómo se arman el WhatsApp y el PDF, y el sistema visual. Con equivalencias a Laravel. |
| 4 | [Trabajar en el código](4-desarrollo.md) | Cómo correrla, los checks, cómo sumar una calculadora nueva paso a paso y cómo actualizar los índices. |
| 5 | [APK y publicación](5-apk.md) | Cómo GitHub Actions arma, firma y publica el APK, el versionado y qué hacer si falla. |
| 6 | [Decisiones tomadas](6-decisiones.md) | Lo que se decidió y por qué (sin servidor, sin cuentas, sin IA, etc.), con fecha. |

## Resumen en cinco líneas

- App Android (y web) para brokers inmobiliarios, con 12 pantallas de cálculo y consulta.
- Funciona **sin internet y sin cuenta**: los índices IPC e ICL vienen dentro de la app y lo que se guarda queda en el teléfono.
- Hecha con **Expo SDK 58 + Expo Router + TypeScript**. Toda la matemática está en `src/lib/kit/`, en funciones puras con tests.
- Cada cálculo se puede **mandar por WhatsApp o como PDF**, firmado con los datos del broker.
- Cada push a `main` arma un **APK firmado** y lo publica en Releases: se instala encima del anterior sin perder datos.
