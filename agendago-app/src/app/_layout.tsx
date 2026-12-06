import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { COR } from '../api';
import { AuthProvider, useAuth } from '../auth';

function Rotas() {
  const { token, carregando } = useAuth();

  if (carregando) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={COR} />
      </View>
    );
  }

  const logado = !!token;

  return (
    <Stack>
      <Stack.Protected guard={logado}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="agendar" options={{ title: 'Agendar serviço', headerTintColor: COR }} />
        <Stack.Screen name="confirmacao" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!logado}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="cadastro" options={{ title: 'Criar conta', headerTintColor: COR }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Rotas />
    </AuthProvider>
  );
}