import { Fraunces_400Regular_Italic, Fraunces_600SemiBold, Fraunces_600SemiBold_Italic } from '@expo-google-fonts/fraunces';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { color, fuente } from '../components/theme';

/** El Kit del broker no pide cuenta ni conexión: todo se calcula en el teléfono. */
export default function Layout() {
  const [fuentesListas, errorFuentes] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Fraunces_400Regular_Italic,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* Si las fuentes fallan, la app sigue con las del sistema. */}
      {!fuentesListas && !errorFuentes ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: color.papel }}>
          <ActivityIndicator color={color.pino700} />
        </View>
      ) : (
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: color.papel },
            headerTintColor: color.pino700,
            headerTitleStyle: { fontFamily: fuente.semibold, fontSize: 16, color: color.tinta },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: color.papel },
          }}
        >
          <Stack.Screen name="index" options={{ title: 'Kit del broker', headerShown: false }} />
          <Stack.Screen name="alquiler" options={{ title: 'Ajuste de alquiler' }} />
          <Stack.Screen name="cronograma" options={{ title: 'Cronograma' }} />
          <Stack.Screen name="mandar" options={{ title: 'Mandar el aviso' }} />
          <Stack.Screen name="contratos" options={{ title: 'Contratos guardados' }} />
          <Stack.Screen name="gastos" options={{ title: 'Gastos de ingreso' }} />
          <Stack.Screen name="tasacion" options={{ title: 'Tasación rápida' }} />
          <Stack.Screen name="credito" options={{ title: 'Crédito hipotecario UVA' }} />
          <Stack.Screen name="compra" options={{ title: 'Gastos de compraventa' }} />
          <Stack.Screen name="descripcion" options={{ title: 'Descripción de aviso' }} />
          <Stack.Screen name="rentabilidad" options={{ title: 'Rentabilidad' }} />
          <Stack.Screen name="comision" options={{ title: 'Mi comisión' }} />
          <Stack.Screen name="glosario" options={{ title: 'Glosario' }} />
          <Stack.Screen name="perfil" options={{ title: 'Mis datos' }} />
        </Stack>
      )}
    </SafeAreaProvider>
  );
}
