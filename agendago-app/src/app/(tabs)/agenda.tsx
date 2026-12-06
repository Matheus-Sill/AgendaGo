import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, COR, dataExtensa, horaDe, moeda } from '../../api';

type Ag = {
  id: number; status: string; data_hora: string; servico_nome: string;
  profissional_nome: string; preco: string;
};

export default function Agenda() {
  const [dados, setDados] = useState<Ag[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    try {
      setErro('');
      setDados(await api<Ag[]>('/agendamentos'));
    } catch {
      setErro('Não foi possível carregar seus agendamentos.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

  function cancelar(a: Ag) {
    Alert.alert('Cancelar', `Cancelar ${a.servico_nome} com ${a.profissional_nome}?`, [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Cancelar agendamento', style: 'destructive',
        onPress: async () => {
          try {
            await api(`/agendamentos/${a.id}/cancelar`, { method: 'PATCH' });
            Alert.alert('Sucesso', 'Agendamento cancelado.');
            carregar();
          } catch (e: any) { Alert.alert('Não foi possível cancelar', e.message); }
        },
      },
    ]);
  }

  function excluir(a: Ag) {
    Alert.alert('Excluir', 'Remover este agendamento do histórico?', [
      { text: 'Voltar', style: 'cancel' },
      {
        text: 'Excluir', style: 'destructive',
        onPress: async () => {
          try {
            await api(`/agendamentos/${a.id}`, { method: 'DELETE' });
            carregar();
          } catch (e: any) { Alert.alert('Erro', e.message); }
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <Text style={s.titulo}>Meus agendamentos</Text>
      {erro ? <Text style={s.erro}>{erro}</Text> : null}
      {carregando ? <ActivityIndicator color={COR} style={{ marginTop: 30 }} /> : (
        <FlatList
          contentContainerStyle={{ padding: 16 }}
          data={dados}
          keyExtractor={(a) => String(a.id)}
          refreshControl={<RefreshControl refreshing={false} onRefresh={carregar} />}
          ListEmptyComponent={!erro ? <Text style={s.vazio}>Você ainda não tem agendamentos.</Text> : null}
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={{ flex: 1 }}>
                <Text style={s.nome}>{item.servico_nome} · {moeda(item.preco)}</Text>
                <Text style={s.sub}>com {item.profissional_nome}</Text>
                <Text style={s.sub}>{dataExtensa(item.data_hora)} às {horaDe(item.data_hora)}</Text>
                <Text style={[s.status, item.status === 'cancelado' && { color: '#d00' }]}>{item.status}</Text>
              </View>
              {item.status === 'agendado' && (
                <TouchableOpacity onPress={() => cancelar(item)}><Text style={s.acao}>Cancelar</Text></TouchableOpacity>
              )}
              {item.status === 'cancelado' && (
                <TouchableOpacity onPress={() => excluir(item)}><Text style={s.acao}>Excluir</Text></TouchableOpacity>
              )}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4' },
  titulo: { fontSize: 22, fontWeight: 'bold', padding: 16, paddingBottom: 0 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 14, marginBottom: 10 },
  nome: { fontWeight: 'bold' },
  sub: { color: '#666', marginTop: 2, fontSize: 12 },
  status: { color: COR, fontWeight: 'bold', marginTop: 4, fontSize: 12, textTransform: 'capitalize' },
  acao: { color: '#d00', fontWeight: 'bold' },
  erro: { color: '#d00', padding: 16 },
  vazio: { textAlign: 'center', color: '#666', marginTop: 40 },
});