import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { color, espacio, tipo } from '../components/theme';
import { Aviso, Contenido, FilaAccion } from '../components/ui';
import { INDICES_EMPAQUETADOS } from '../lib/kit/datosIndices';
import { fechaATexto, nombreMesCorto } from '../lib/kit/fechas';
import { ultimaFechaICL, ultimoMesIPC } from '../lib/kit/indices';

export default function KitInicio() {
  const { ipc, icl, actualizado, provisorio } = INDICES_EMPAQUETADOS;
  const ultimoIpc = ultimoMesIPC(ipc);
  const ultimoIcl = ultimaFechaICL(icl);
  return (
    <ScrollView contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
      <Contenido style={{ gap: espacio.xl }}>
        <View style={{ gap: espacio.xs }}>
          <Text accessibilityRole="header" style={tipo.titulo}>Las cuentas del día, <Text style={{ fontFamily: 'Fraunces_600SemiBold_Italic', color: color.pino700 }}>en el bolsillo</Text>.</Text>
          <Text style={tipo.secundario}>Sin cuenta y sin conexión. Cada cálculo sale con un aviso listo para WhatsApp o PDF.</Text>
        </View>

        <View style={{ gap: espacio.m }}>
          <FilaAccion icono="trending-up" titulo="Ajuste de alquiler" detalle="Por IPC o ICL, con proyección y cronograma" onPress={() => router.push('/alquiler')} />
          <FilaAccion icono="bookmark" titulo="Contratos guardados" detalle="Cuándo toca el próximo aumento de cada uno" onPress={() => router.push('/contratos')} />
          <FilaAccion icono="log-in" titulo="Gastos de ingreso" detalle="Qué tiene que poner el inquilino para entrar" onPress={() => router.push('/gastos')} />
          <FilaAccion icono="percent" titulo="Rentabilidad" detalle="Cuánto rinde una propiedad por año" onPress={() => router.push('/rentabilidad')} />
          <FilaAccion icono="bar-chart-2" titulo="Tasación rápida" detalle="Valor por m² con propiedades parecidas, en PDF" onPress={() => router.push('/tasacion')} />
          <FilaAccion icono="edit-3" titulo="Descripción de aviso" detalle="Título y texto para el portal, armados al toque" onPress={() => router.push('/descripcion')} />
          <FilaAccion icono="file-text" titulo="Gastos de compraventa" detalle="Cuánto pone el comprador y cuánto le queda al vendedor" onPress={() => router.push('/compra')} />
        </View>

        <View style={{ gap: espacio.s }}>
          <Text style={tipo.etiqueta}>Datos de los índices</Text>
          <Text style={tipo.secundario}>
            IPC (INDEC) hasta {ultimoIpc ? nombreMesCorto(ultimoIpc) : 'sin datos'} · ICL (BCRA) {ultimoIcl ? `hasta el ${fechaATexto(ultimoIcl)}` : 'sin datos cargados'} · armados el {fechaATexto(actualizado)}
          </Text>
          {provisorio && <Aviso tono="advertencia" texto="Datos provisorios: todavía no se contrastaron con la fuente oficial. Verificá los valores antes de mandarle un cálculo a un cliente." />}
        </View>
      </Contenido>
    </ScrollView>
  );
}
