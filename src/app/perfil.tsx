import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { espacio, tipo } from '../components/theme';
import { Aviso, BarraInferior, Boton, Campo, Cargando, Contenido, Tarjeta } from '../components/ui';
import { Encabezado } from '../features/kit/piezas';
import { usePerfil } from '../features/kit/usePerfil';
import { firma, type Perfil } from '../lib/kit/perfil';

function Formulario({ inicial, onGuardar }: { inicial: Perfil; onGuardar: (p: Perfil) => Promise<void> }) {
  const [p, setP] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const campo = (k: keyof Perfil) => (v: string) => setP((x) => ({ ...x, [k]: v }));
  const vista = firma(p);
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: espacio.m, paddingBottom: espacio.xxxl }}>
        <Contenido style={{ gap: espacio.xl }}>
          <Encabezado antes="Tu firma, " acento="en cada aviso" bajada="Va al pie de cada WhatsApp y de cada PDF. Se guarda solo en este teléfono: no hay cuenta ni servidor." />
          <Campo etiqueta="Tu nombre" placeholder="Ej.: Ana Pérez" value={p.nombre} onChangeText={campo('nombre')} maxLength={120} />
          <Campo etiqueta="Inmobiliaria" opcional placeholder="Ej.: Propiedades Sur" value={p.inmobiliaria} onChangeText={campo('inmobiliaria')} maxLength={120} />
          <View style={{ flexDirection: 'row', gap: espacio.m }}>
            <View style={{ flex: 1 }}><Campo etiqueta="Matrícula" opcional value={p.matricula} onChangeText={campo('matricula')} maxLength={40} /></View>
            <View style={{ flex: 1 }}><Campo etiqueta="Teléfono" opcional keyboardType="phone-pad" value={p.telefono} onChangeText={campo('telefono')} maxLength={40} /></View>
          </View>
          {vista && (
            <Tarjeta style={{ gap: espacio.xs }}>
              <Text style={tipo.etiqueta}>Así se ve la firma</Text>
              <Text style={tipo.cuerpo}>— {vista}</Text>
            </Tarjeta>
          )}
          {!!error && <Aviso tono="peligro" texto={error} />}
        </Contenido>
      </ScrollView>
      <BarraInferior>
        <Boton titulo="Guardar" icono="check" onPress={() => { onGuardar(p).then(() => router.back()).catch(() => setError('No se pudo guardar en el teléfono.')); }} style={{ flex: 1 }} />
      </BarraInferior>
    </KeyboardAvoidingView>
  );
}

export default function MisDatos() {
  const { perfil, guardar } = usePerfil();
  if (!perfil) return <Cargando />;
  return <Formulario inicial={perfil} onGuardar={guardar} />;
}
