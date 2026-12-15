# 2. Funcionalidades y cálculos

Cada pantalla vive en `src/app/<nombre>.tsx` y su cuenta en `src/lib/kit/<nombre>.ts`. Las fórmulas de abajo son las del código; los nombres entre `backticks` son las funciones que las hacen.

> **Valores por defecto:** los porcentajes legales son los de **Provincia de Buenos Aires** a diciembre de 2026 y **todos se pueden editar** en la pantalla. Están marcados en el código como "A CONFIRMAR" con el colegio de martilleros, escribanos y ARBA antes de usarlos con clientes reales.

## Mapa de pantallas

```
Inicio (index)
├── Alquileres
│   ├── Ajuste de alquiler (alquiler) ──► Cronograma (cronograma) ──► Así le llega (mandar)
│   ├── Contratos guardados (contratos) ──► Cronograma / Editar
│   └── Gastos de ingreso (gastos)
├── Ventas
│   ├── Tasación rápida (tasacion)
│   ├── Crédito hipotecario UVA (credito)
│   ├── Gastos de compraventa (compra)
│   └── Descripción de aviso (descripcion)
├── Tus números
│   ├── Rentabilidad (rentabilidad)
│   └── Mi comisión (comision)
├── Glosario (glosario)        ← también desde la tarjeta "¿IPC o ICL?"
└── Mis datos (perfil)
```

**Así le llega** (`mandar`) es compartida: todas las calculadoras que mandan un aviso pasan por ahí para ver la vista previa antes de abrir WhatsApp.

---

## Inicio

- Tarjeta oscura con los **últimos índices** que trae la app (último IPC mensual y último ICL, con la fecha de actualización).
- **Aumentos que se vienen:** los contratos guardados que ajustan en los próximos 30 días (`proximosAjustes`, `DIAS_AVISO = 30`). Reemplaza a las notificaciones push.
- Accesos a cada calculadora, agrupados, con un ejemplo en vivo debajo de cada uno.
- Tarjeta "¿IPC o ICL?" que lleva al glosario.

## Ajuste de alquiler (IPC o ICL)

**Pide:** índice (IPC o ICL), alquiler inicial, fecha de inicio, duración, cada cuántos meses ajusta (3, 4, 6 o 12), y para IPC qué rezago usar (1 o 2 meses). Opcional: referencia del contrato y un "supuesto mensual" para completar meses sin dato.

**Calcula** (`calcularCronograma` en `ajuste.ts`):

- **Fechas de ajuste:** inicio + k × frecuencia, mientras caigan dentro del contrato.
- **IPC:** en cada ajuste se toman los `frecuencia` meses que terminan `rezago` meses antes de la fecha de ajuste (con rezago 2, al ajustar el 1/12 el último mes es octubre, que es el último publicado). El factor es el producto de las variaciones mensuales:
  `factor = Π (1 + variación_mes / 100)` y `alquiler nuevo = alquiler anterior × factor`, redondeado al peso.
- **ICL:** `factor = ICL(fecha de ajuste) / ICL(fecha del ajuste anterior)`. Si ese día no hay publicación, se usa el último valor anterior (`valorICL`, búsqueda binaria).
- **Meses sin dato:** si hay supuesto mensual, se completan con él y el período queda marcado como **estimado**. Si no hay, queda **pendiente** y se dice qué mes falta. El supuesto que se sugiere es el promedio de los últimos 3 IPC (`promedioIPC`).
- Cada período guarda su **detalle** ("oct: +2,3 %… Acumulado: 7,1 % · $ 500.000 × 1,071234 = $ 535.617"), que es lo que se muestra y se manda.

**Muestra:** cuánto paga hoy, el próximo ajuste, un gráfico en escalones y el cronograma completo. Se puede guardar como contrato.

**Fuentes:** IPC nivel general nacional (INDEC) e ICL (BCRA, variable 40). Ver [4-desarrollo.md](4-desarrollo.md#actualizar-los-índices).

## Contratos guardados

- Guarda en el teléfono los datos del ajuste más una referencia ("Depto Av. Rivadavia 3º B").
- Los ordena por el **próximo aumento** ("Ajusta en 12 días") y los terminados van al final.
- Tocar uno abre su cronograma; también se puede editar o quitar.
- Lo guardado se valida al leerlo: si un registro está roto, se descarta sin romper la app (`leerContratos`).

## Gastos de ingreso

**Lo que pone el inquilino para entrar** (`gastosDeIngreso` en `gastos.ts`):

| Concepto | Cuenta | Por defecto |
| --- | --- | --- |
| Alquiler adelantado | alquiler × meses | 1 mes |
| Depósito en garantía | alquiler × meses | 1 mes |
| Honorarios | alquiler × duración × % | 2 % (Ley 10.973 art. 54: de 1 % a 2 % del contrato por parte) |
| Sellado | alquiler × duración × % | 0 % (vivienda única exenta). Opciones: 0,5 % vivienda sobre el tope, 1,2 % otros alquileres |
| Otros | monto fijo | 0 |

Avisa si los honorarios quedan fuera de la escala legal (`avisoHonorarios`). Muestra el total y a cuántos alquileres equivale.

## Tasación rápida

**Pide:** metros de la propiedad, entre 2 y 5 comparables (precio, metros, si es publicado o vendido, y un ajuste en % por diferencias), el descuento por negociación (5 % por defecto) y, si lo hay, lo que pide el dueño.

**Calcula** (`tasar` en `tasacion.ts`):

- `m² = precio / metros` de cada comparable.
- `m² homologado = m² × (1 − negociación %)` (solo a los publicados) `× (1 + ajuste %)`.
- **Valor sugerido = mediana del m² homologado × metros.** Se usa la mediana y no el promedio para que un comparable raro no mueva todo.
- Rango = m² homologado mínimo y máximo × metros.
- Avisos: con menos de 3 comparables el valor es "poco firme"; si la dispersión (máx − mín) / mediana supera 40 %, "comparables desparejos".
- Lo que pide el dueño: dentro de ±5 % está "en precio"; arriba, "puede tardar en venderse"; abajo, "se puede pedir más" (`veredictoPrecio`).

Genera un informe PDF para el dueño.

## Crédito hipotecario UVA

**Pide:** precio en dólares, % financiado, plazo, TNA, tipo de cambio, gastos (%) y tope de cuota sobre ingreso. Por defecto: 75 % financiado, 20 años, TNA 7 %, gastos 8 %, cuota hasta 25 % del ingreso (referencias de prensa, diciembre de 2026).

**Calcula** (`credito` en `credito.ts`), con **sistema francés**:

- `i = TNA / 12`, `n = años × 12`, `cuota = préstamo × i / (1 − (1 + i)^−n)` (`factorCuota`).
- Se calcula en dólares y se pasa a pesos con el tipo de cambio: no hace falta el valor diario de la UVA para la primera cuota.
- `ingreso necesario = cuota en pesos / 25 %`.
- `efectivo que hace falta = anticipo (precio − préstamo) + gastos`.
- **Al revés** (`alcanceConIngreso`): con un ingreso neto, hasta cuánto le prestan y qué propiedad puede comprar.

## Gastos de compraventa

**Lo que pone el comprador y lo que le queda al vendedor** (`gastosDeCompra` en `compra.ts`):

| | Comprador | Vendedor |
| --- | --- | --- |
| Comisión | 3 % del precio | 3 % del precio |
| Sellos (2 % total, mitad cada uno; vivienda única puede ser 0 %) | 1 % | 1 % |
| Escribano | 1,5 % | — |
| Certificados e inscripción | 0,5 % | — |
| Certificados y deudas | — | monto fijo |

Resultado: total que pone el comprador (precio + gastos) y neto del vendedor (precio − gastos). Avisa si una comisión sale de la escala de la Ley 10.973 para compraventas (1 % a 3 % por parte).

## Descripción de aviso

Arma **título y texto para el portal** con una plantilla, sin IA y sin internet (`tituloAviso`, `descripcionAviso` en `descripcion.ts`). Pide operación, tipo de propiedad, ambientes, dormitorios, baños, metros, barrio, precio, expensas y características (luminoso, balcón, cochera, apto crédito, acepta mascotas, etc.). Cada característica tiene su frase ("con cochera", "apto crédito hipotecario"). Se copia o se manda.

## Rentabilidad

`rentabilidad` en `rentabilidad.ts`:

- `bruta = alquiler × 12 / precio`
- `neta = (alquiler × (12 − meses vacíos) − gastos anuales) / precio`
- `años de recupero = precio / ingreso neto anual` (si el neto es positivo)

## Mi comisión

`comision` en `comision.ts`: `total = precio × (% comprador + % vendedor)`, después lo que queda para tu inmobiliaria si se comparte (100 % o 50 %), tu participación dentro de la inmobiliaria y los descuentos por impuestos (Ingresos Brutos, monotributo). Muestra la cadena completa hasta el **neto** del broker.

## Glosario

17 términos explicados en simple, sin conexión (`glosario.ts`): IPC, ICL, libre acuerdo, rezago del índice, depósito en garantía, impuesto de sellos, honorarios (Ley 10.973), boleto y escritura, UVA, TNA, sistema francés, relación cuota-ingreso, m² homologado, descuento por negociación, mediana, rentabilidad bruta y neta, vacancia.

## Mis datos

Nombre, inmobiliaria, matrícula y teléfono. Se guardan en el teléfono y **firman cada WhatsApp y PDF** ("Ana Pérez · Inmobiliaria Sur · Mat. 1234 · 11 5555-5555", función `firma` en `perfil.ts`).

## Mandar el aviso (WhatsApp y PDF)

Todas las calculadoras que generan algo para el cliente tienen la misma barra abajo:

- **WhatsApp:** arma el texto (`textoAviso…` en `aviso.ts`), muestra la vista previa en "Así le llega" con un saludo opcional, y abre WhatsApp con el mensaje cargado.
- **PDF:** arma un HTML (`html…` en `aviso.ts`), lo pasa a PDF A4 y abre el menú de compartir del teléfono. En web abre el diálogo de imprimir.

Los dos llevan la firma de "Mis datos" y, cuando corresponde, los avisos (valores estimados, comparables desparejos, fuera de escala).
