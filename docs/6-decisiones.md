# 6. Decisiones tomadas

Registro de las decisiones del proyecto, con la fecha y el motivo. Si alguna se revisa, conviene agregar una línea nueva en vez de borrar la anterior.

| Fecha | Decisión | Por qué |
| --- | --- | --- |
| 09/12/2026 | Para la tesis, una **app complementaria** en lugar de una app que comparta la base con la web. | Propuesta de Octavio: compartir base acopla la app a la web y complica la demo. El "Kit del broker" se puede hacer en pocos días y se demuestra sin depender de nada. |
| 10/12/2026 | Se hace el **Kit del broker**. MVP: ajuste IPC/ICL con WhatsApp y PDF, gastos de ingreso y rentabilidad, todo sin conexión. | A Octavio le gustó la calculadora de IPC. Es útil de verdad para un broker y se demuestra en 5 minutos. |
| 10/12/2026 | Tres perfiles de usuario: broker de inmobiliaria, desarrolladora sin inmobiliaria y martillero. | Pedido de Octavio. |
| 10/12/2026 | Jurisdicción: **Provincia de Buenos Aires** (Ley 10.973 y Ley Impositiva). | Es donde trabajan los usuarios. Los porcentajes son editables para otras jurisdicciones. |
| 10/12/2026 | Los **índices van dentro de la app** y se actualizan con un script. | Funciona sin internet (plan B de la demo) y evita depender de las APIs de INDEC y BCRA, que a veces no responden. |
| 13/12/2026 | La app es un complemento de la web y **no comparte base de datos** con ella. | Confirmado por Matteo. |
| 14/12/2026 | El Laravel de la web **no se modifica** por la app. | Confirmado por Matteo: la web es de Octavio. |
| 15/12/2026 | **Repo propio** para el Kit (`teico2000/kit-del-broker`), solo con las calculadoras: sin login, sin gestión de propiedades y sin Laravel. Nada se borró del repo original. | Que la app de la tesis sea simple de entender, de correr y de presentar. |
| 15/12/2026 | **Todo local:** sin cuentas, sin usuarios, sin servidor. Lo que se guarda queda en el teléfono (archivos JSON) o en `localStorage` en web. | Más útil para el broker (abre y usa) y sin costos ni mantenimiento de servidor. |
| 15/12/2026 | **Sin IA.** La descripción de aviso usa una plantilla. | La IA necesitaba un servidor con una clave de API, que choca con "todo local". |
| 15/12/2026 | **Sin notificaciones push.** El inicio muestra los aumentos de los próximos 30 días. | Las notificaciones suman permisos y complejidad; el aviso en el inicio cubre lo mismo. |
| 15/12/2026 | Funcionalidades sumadas: tasación rápida, gastos de compraventa, contratos guardados, descripción de aviso, Mis datos, crédito UVA, mi comisión y glosario. | Cubren los tres perfiles y siguen siendo 100 % locales. |
| 15/12/2026 | Pantallas rediseñadas según el **Figma** (página "Kit del broker") con el sistema visual de `theme.ts`. | Consistencia visual con PropiedadLibre. |
| 15/12/2026 | **APK por GitHub Actions**, firmado siempre con la misma clave y publicado en Releases en cada push a la rama principal. | Que Octavio y los que prueban tengan siempre la última versión, instalable encima sin perder datos. |
| 15/12/2026 | Rama principal: **`main`**. | Es lo que espera cualquiera que abre el repo. |
| 15/12/2026 | Octavio entra al repo como **colaborador**. | Para que pruebe el APK. En un repo de cuenta personal GitHub no permite acceso de solo lectura. |

## Abierto

- Confirmar los porcentajes por defecto (honorarios, sellos, escribano) con el colegio de martilleros, el colegio de escribanos y ARBA.
- Si se publica fuera de la tesis: build de iOS y publicación en tiendas.
- Funcionalidades para desarrolladoras (índice CAC, planes de pago en pozo) quedaron para después del MVP.
| 17/12/2026 | **Actualización automática desde GitHub Releases:** la app avisa, baja el APK y abre el instalador (un toque). Módulo nativo propio en `modules/instalador-apk/`, sin dependencias nuevas. APK solo para procesadores ARM. | Matteo quiere que quien tenga el APK (Octavio) reciba cada versión sola. Sin Play Store, Android siempre pide tocar "Instalar". EAS Update necesitaba cuenta y servidores de Expo. |
