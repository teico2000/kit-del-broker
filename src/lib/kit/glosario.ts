// Las palabras del oficio, en simple: para explicárselas a un cliente (y a la mesa).

export type Termino = { clave: string; termino: string; explicacion: string };
export type GrupoGlosario = { titulo: string; terminos: Termino[] };

export const GLOSARIO: GrupoGlosario[] = [
  {
    titulo: 'Alquileres',
    terminos: [
      { clave: 'ipc', termino: 'IPC', explicacion: 'Índice de Precios al Consumidor. Mide cuánto subieron los precios en general, mes a mes. Lo publica el INDEC a mediados del mes siguiente. Si el contrato ajusta por IPC, se multiplican las variaciones de los meses del período.' },
      { clave: 'icl', termino: 'ICL', explicacion: 'Índice para Contratos de Locación. Mezcla, en partes iguales, la inflación y la suba de los salarios (RIPTE). Lo publica el BCRA todos los días. Lo usan los contratos de vivienda firmados con la Ley 27.551, entre julio de 2020 y diciembre de 2023.' },
      { clave: 'libre', termino: 'Libre acuerdo', explicacion: 'Desde el DNU 70/2023 (fines de 2023), dueño e inquilino acuerdan el índice, cada cuánto se ajusta y la duración. Por eso conviene leer qué dice el contrato antes de calcular.' },
      { clave: 'rezago', termino: 'Rezago del índice', explicacion: 'El IPC de un mes sale unas semanas después. Al ajustar el 1 de diciembre, el último publicado suele ser el de octubre: por eso se usa el de dos meses atrás.' },
      { clave: 'deposito', termino: 'Depósito en garantía', explicacion: 'Plata que deja el inquilino al entrar, normalmente un mes. Se devuelve al final del contrato, descontando lo que haya que arreglar o deber.' },
      { clave: 'sellos', termino: 'Impuesto de sellos', explicacion: 'Impuesto provincial que se paga al firmar un contrato. En Provincia de Buenos Aires lo cobra ARBA. La vivienda única del inquilino puede estar exenta.' },
      { clave: 'honorarios', termino: 'Honorarios (Ley 10.973)', explicacion: 'Lo que cobra el corredor matriculado en Provincia. La ley fija la escala: en alquileres, de 1 % a 2 % del total del contrato por cada parte; en compraventas, de 1 % a 3 % por parte.' },
    ],
  },
  {
    titulo: 'Compraventa y crédito',
    terminos: [
      { clave: 'boleto', termino: 'Boleto y escritura', explicacion: 'El boleto es el compromiso de compra, con una seña. La escritura la firma un escribano y es la que pasa la propiedad a nombre del comprador.' },
      { clave: 'uva', termino: 'UVA', explicacion: 'Unidad de Valor Adquisitivo. Su valor en pesos sube todos los días con la inflación. En un crédito UVA la deuda está en UVAs: la cuota en pesos sube con la inflación.' },
      { clave: 'tna', termino: 'TNA', explicacion: 'Tasa nominal anual: el interés que cobra el banco, además de la actualización por UVA.' },
      { clave: 'frances', termino: 'Sistema francés', explicacion: 'Todas las cuotas son iguales (en UVAs). Al principio se paga más interés y al final más capital.' },
      { clave: 'cuota-ingreso', termino: 'Relación cuota-ingreso', explicacion: 'Los bancos piden que la primera cuota no pase un porcentaje del ingreso neto del hogar, normalmente el 25 %.' },
    ],
  },
  {
    titulo: 'Tasación e inversión',
    terminos: [
      { clave: 'homologado', termino: 'm² homologado', explicacion: 'El precio por metro cuadrado de una propiedad parecida, corregido por lo que la hace mejor o peor que la tuya: estado, piso, cochera, ubicación.' },
      { clave: 'negociacion', termino: 'Descuento por negociación', explicacion: 'Lo publicado no es lo que se cierra: las operaciones suelen cerrar unos puntos por debajo. Por eso a las publicadas se les descuenta un porcentaje.' },
      { clave: 'mediana', termino: 'Mediana', explicacion: 'El valor del medio cuando se ordenan los comparables. A diferencia del promedio, una propiedad rara no la mueve.' },
      { clave: 'rentabilidad', termino: 'Rentabilidad bruta y neta', explicacion: 'Bruta: alquiler de un año sobre el precio. Neta: lo mismo, descontando los meses vacía y los gastos del dueño.' },
      { clave: 'vacancia', termino: 'Vacancia', explicacion: 'Los meses que la propiedad queda sin inquilino entre un contrato y otro.' },
    ],
  },
];
