import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR, iniciais } from '../../api';
import { useAuth } from '../../auth';

export default function Perfil() {
  const { cliente, sair } = useAuth();

  function confirmarSaida() {
    Alert.alert('Sair', 'Deseja sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => sair() },
    ]);
  }

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      {cliente && (
        <View style={s.centro}>
          <View style={s.avatar}><Text style={s.avatarTxt}>{iniciais(cliente.nome)}</Text></View>
          <Text style={s.nome}>{cliente.nome}</Text>
          <Text style={s.info}>Perfil: {cliente.gmail}</Text>
          <Text style={s.info}>Telefone: {cliente.telefone ?? 'não informado'}</Text>
          <TouchableOpacity style={s.sair} onPress={confirmarSaida}>
            <Text style={s.sairTxt}>Sair da conta</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4' },
  centro: { alignItems: 'center', marginTop: 40, paddingHorizontal: 24 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#cdeae6', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontSize: 28, fontWeight: 'bold', color: COR },
  nome: { fontSize: 22, fontWeight: 'bold', marginTop: 12 },
  info: { color: '#666', marginTop: 6 },
  sair: { marginTop: 30, borderWidth: 1, borderColor: '#d00', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  sairTxt: { color: '#d00', fontWeight: 'bold' },
});
