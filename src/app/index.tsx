import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color, espacio, fuente, radio, tipo } from '../components/theme';
import { Aviso, Contenido, Presionable } from '../components/ui';
import { AvisoActualizacion, FilaCalculadora, Grupo, SinConexion, TarjetaOscura } from '../features/kit/piezas';
import { useActualizacion } from '../features/kit/useActualizacion';
import { useContratos } from '../features/kit/useContratos';
import { usePerfil } from '../features/kit/usePerfil';
import { precio } from '../lib/formato';
import { calcularCronograma } from '../lib/kit/ajuste';
import { cuandoAjusta, proximosAjustes } from '../lib/kit/contratos';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { fechaATexto, hoyIso, nombreMes, sumarMesesFecha } from '../lib/kit/fechas';
import { gastosDeIngreso, GASTOS_POR_DEFECTO } from '../lib/kit/gastos';
import { promedioIPC, ultimaFechaICL, ultimoMesIPC } from '../lib/kit/indices';
import { rentabilidad } from '../lib/kit/rentabilidad';

const p1 = (n: number) => `${n >= 0 ? '+' : ''}${n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

/** Ejemplos de lo que devuelve cada calculadora, calculados con los índices de la app. */
function useEjemplos() {
  return useMemo(() => {
    const hoy = hoyIso();
    const inicio = `${sumarMesesFecha(hoy, -9).slice(0, 7)}-01`;
    const supuesto = promedioIPC(INDICES_EMPAQUETADOS.ipc, 3);
    const ajuste = calcularCronograma({ indice: 'IPC', alquilerInicial: 450000, inicio, frecuencia: 3, duracion: 24, indices: INDICES_EMPAQUETADOS, supuestoMensual: supuesto, hoy }).vigente;
    const gastos = gastosDeIngreso({ ...GASTOS_POR_DEFECTO, alquilerMensual: 450000, duracion: 24 });
    const renta = rentabilidad({ precioCompra: 120000, alquilerMensual: 700, mesesVacios: 1, gastosAnuales: 900 });
    return {
      ajuste: ajuste.alquiler === null ? undefined : `Ej.: $ 450.000 → ${precio('ARS', ajuste.alquiler)} hoy`,
      gastos: `Ej.: ${precio('ARS', gastos.total)} · ${gastos.enAlquileres.toLocaleString('es-AR', { maximumFractionDigits: 1 })} alquileres`,
      renta: renta ? `Ej.: ${renta.netaPct.toLocaleString('es-AR', { maximumFractionDigits: 1 })} % neta · ${renta.anosDeRecupero?.toLocaleString('es-AR', { maximumFractionDigits: 1 })} años de recupero` : undefined,
    };
  }, []);
}

function Indice({ nombre, valor, nota }: { nombre: string; valor: string; nota: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.pino950, borderRadius: radio.m, padding: espacio.m, gap: 2 }}>
      <Text style={[tipo.etiqueta, { color: color.pino300 }]}>{nombre}</Text>
      <Text style={[tipo.titulo, { color: color.crema }]}>{valor}</Text>
      <Text style={[tipo.secundario, { color: color.pino300, fontSize: 12 }]}>{nota}</Text>
    </View>
  );
}

export default function KitInicio() {
  const insets = useSafeAreaInsets();
  const { ipc, icl, actualizado, provisorio } = INDICES_EMPAQUETADOS;
  const ultimoIpc = ultimoMesIPC(ipc);
  const ultimoIcl = ultimaFechaICL(icl);
  const { lista } = useContratos();
  const { perfil, firma } = usePerfil();
  const proximos = useMemo(() => (lista ? proximosAjustes(lista, INDICES_EMPAQUETADOS, hoyIso()) : []), [lista]);
  const ej = useEjemplos();
  const { estado: actualizacion, actualizar, abrirDescargaManual } = useActualizacion();
  const iclAlDia = ultimoIcl !== null && ultimoIcl >= actualizado;

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + espacio.l, paddingBottom: espacio.xxxl + insets.bottom }}>
      <Contenido style={{ gap: espacio.xl }}>
        <View style={{ gap: espacio.l }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={[tipo.etiqueta, { color: color.terracota600 }]}>PropiedadLibre · Kit</Text>
            <SinConexion />
          </View>
          <View style={{ gap: espacio.s }}>
            <Text accessibilityRole="header" style={tipo.display}>Las cuentas del día, <Text style={{ fontFamily: fuente.displayItalicaFuerte, color: color.pino700 }}>en el bolsillo</Text>.</Text>
            <Text style={tipo.secundario}>Sin cuenta y sin conexión. Cada cálculo sale con un aviso listo para WhatsApp o PDF.</Text>
          </View>
        </View>

        <AvisoActualizacion estado={actualizacion} onActualizar={() => { void actualizar(); }} onManual={abrirDescargaManual} />

        <TarjetaOscura>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[tipo.etiqueta, { color: color.pino300 }]}>Índices cargados</Text>
            <Text style={[tipo.secundario, { color: color.pino300, fontSize: 12 }]}>al {fechaATexto(actualizado)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: espacio.s }}>
            <Indice nombre="IPC · INDEC" valor={ultimoIpc ? p1(ipc[ultimoIpc]!) : '—'} nota={ultimoIpc ? nombreMes(ultimoIpc) : 'sin datos'} />
            <Indice nombre="ICL · BCRA" valor={iclAlDia ? 'Al día' : ultimoIcl ? fechaATexto(ultimoIcl) : '—'} nota={ultimoIcl ? `hasta el ${fechaATexto(ultimoIcl)}` : 'sin datos'} />
          </View>
          <Text style={[tipo.secundario, { color: color.pino300, fontSize: 12 }]}>Vienen dentro de la app: no hace falta señal para calcular.</Text>
        </TarjetaOscura>
        {provisorio && <Aviso tono="advertencia" texto="Índices provisorios: verificalos contra INDEC / BCRA antes de mandarle un cálculo a un cliente." />}

        {proximos.length > 0 && (
          <Grupo titulo="Aumentos que se vienen">
            {proximos.slice(0, 3).map(({ contrato: c, proximo, diasParaAjuste }) => (
              <Presionable
                key={c.id}
                accessibilityLabel={`${c.referencia || 'Contrato sin nombre'}. ${cuandoAjusta(diasParaAjuste)}`}
                onPress={() => router.push(`/contratos`)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.l, borderRadius: radio.l, backgroundColor: pressed ? '#F2DCCD' : color.terracota100 })}
              >
                <Feather name="bell" size={18} color={color.terracota600} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={tipo.cuerpoFuerte} numberOfLines={1}>{c.referencia || 'Contrato sin nombre'}</Text>
                  <Text style={[tipo.secundario, { color: color.terracota600 }]}>{cuandoAjusta(diasParaAjuste)}{proximo?.alquiler != null ? ` · ${precio('ARS', proximo.alquiler)}${proximo.estado === 'proyectado' ? ' (estimado)' : ''}` : ''}</Text>
                </View>
                <Feather name="chevron-right" size={18} color={color.terracota600} />
              </Presionable>
            ))}
          </Grupo>
        )}

        <Grupo titulo="Alquileres">
          <FilaCalculadora icono="trending-up" titulo="Ajuste de alquiler" detalle="Por IPC o ICL, con cronograma" ejemplo={ej.ajuste} onPress={() => router.push('/alquiler')} />
          <FilaCalculadora icono="log-in" tono="terracota" titulo="Gastos de ingreso" detalle="Lo que pone el inquilino para entrar" ejemplo={ej.gastos} onPress={() => router.push('/gastos')} />
          <FilaCalculadora icono="bookmark" titulo="Contratos guardados" detalle="Cuándo toca el próximo aumento de cada uno" ejemplo={lista?.length ? `${lista.length} ${lista.length === 1 ? 'contrato' : 'contratos'} en este teléfono` : undefined} onPress={() => router.push('/contratos')} />
        </Grupo>

        <Grupo titulo="Ventas">
          <FilaCalculadora icono="bar-chart-2" titulo="Tasación rápida" detalle="Valor por m² con 3 a 5 propiedades parecidas" ejemplo="Informe en PDF para el dueño" onPress={() => router.push('/tasacion')} />
          <FilaCalculadora icono="home" tono="info" titulo="Crédito hipotecario UVA" detalle="Cuota, ingreso que pide el banco y ahorro" ejemplo="Y hasta cuánto puede comprar con su sueldo" onPress={() => router.push('/credito')} />
          <FilaCalculadora icono="file-text" tono="terracota" titulo="Gastos de compraventa" detalle="Cuánto pone el comprador y cuánto le queda al vendedor" onPress={() => router.push('/compra')} />
          <FilaCalculadora icono="edit-3" titulo="Descripción de aviso" detalle="Título y texto para el portal, armados al toque" onPress={() => router.push('/descripcion')} />
        </Grupo>

        <Grupo titulo="Tus números">
          <FilaCalculadora icono="percent" tono="info" titulo="Rentabilidad" detalle="Cuánto rinde una propiedad por año" ejemplo={ej.renta} onPress={() => router.push('/rentabilidad')} />
          <FilaCalculadora icono="dollar-sign" titulo="Mi comisión" detalle="Cuánto te queda de una operación" onPress={() => router.push('/comision')} />
        </Grupo>

        <Presionable
          accessibilityLabel="¿IPC o ICL? Ver el glosario"
          onPress={() => router.push('/glosario')}
          escala={0.99}
          style={({ pressed }) => ({ backgroundColor: pressed ? color.linea : color.hundido, borderRadius: radio.l, padding: espacio.l, gap: espacio.s })}
        >
          <Text style={tipo.cuerpoFuerte}>¿IPC o ICL?</Text>
          <Text style={tipo.secundario}><Text style={{ fontFamily: fuente.semibold, color: color.tinta }}>IPC:</Text> cuánto subieron los precios en general, mes a mes. Lo publica el INDEC.</Text>
          <Text style={tipo.secundario}><Text style={{ fontFamily: fuente.semibold, color: color.tinta }}>ICL:</Text> mezcla inflación y salarios. Lo publica el BCRA; lo usan muchos contratos firmados entre 2020 y 2023.</Text>
          <Text style={{ fontFamily: fuente.semibold, fontSize: 14, color: color.pino700 }}>Más palabras del oficio, en simple →</Text>
        </Presionable>

        <Presionable
          accessibilityLabel={`Mis datos. ${firma ?? 'Tu nombre y matrícula al pie de cada aviso'}`}
          onPress={() => router.push('/perfil')}
          escala={0.99}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: espacio.m, padding: espacio.l, borderRadius: radio.l, borderWidth: 1, borderColor: color.lineaFuerte, borderStyle: firma ? 'solid' : 'dashed', backgroundColor: pressed ? color.pino50 : 'transparent' })}
        >
          <Feather name="user" size={20} color={color.pino700} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={tipo.cuerpoFuerte}>Mis datos</Text>
            <Text style={tipo.secundario} numberOfLines={2}>{firma ?? (perfil ? 'Cargá tu nombre y matrícula una vez: salen al pie de cada aviso y PDF.' : ' ')}</Text>
          </View>
          <Feather name="chevron-right" size={18} color={color.tinta400} />
        </Presionable>
      </Contenido>
    </ScrollView>
  );
}
