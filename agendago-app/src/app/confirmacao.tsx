import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, COR, dataExtensa, horaDe, moeda } from '../api';

type Ag = {
  id: number; data_hora: string; servico_nome: string;
  profissional_nome: string; preco: string;
};

export default function Confirmacao() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ag, setAg] = useState<Ag | null>(null);

  useEffect(() => { api<Ag>(`/agendamentos/${id}`).then(setAg).catch(() => {}); }, [id]);

  const linhas = ag ? [
    ['Serviço', ag.servico_nome],
    ['Profissional', ag.profissional_nome],
    ['Data', dataExtensa(ag.data_hora)],
    ['Horário', horaDe(ag.data_hora)],
    ['Valor', moeda(ag.preco)],
  ] : [];

  return (
    <SafeAreaView style={s.tela}>
      <View style={s.centro}>
        <View style={s.icone}><Ionicons name="checkmark" size={40} color={COR} /></View>
        <Text style={s.titulo}>Agendamento confirmado</Text>
        <Text style={s.sub}>Você pode cancelar até 2 horas antes.</Text>
        {ag ? (
          <View style={s.resumo}>
            {linhas.map(([k, v]) => (
              <View key={k} style={s.linha}>
                <Text style={s.chave}>{k}</Text>
                <Text style={s.valor}>{v}</Text>
              </View>
            ))}
          </View>
        ) : <ActivityIndicator color={COR} style={{ marginTop: 20 }} />}
      </View>
      <TouchableOpacity style={s.primario} onPress={() => router.replace('/(tabs)/agenda')}>
        <Text style={s.primarioTxt}>Ver meus agendamentos</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.secundario} onPress={() => router.replace('/(tabs)')}>
        <Text style={s.secundarioTxt}>Voltar ao início</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4', padding: 16 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icone: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#cdeae6', alignItems: 'center', justifyContent: 'center' },
  titulo: { fontSize: 22, fontWeight: 'bold', marginTop: 16 },
  sub: { color: '#666', marginTop: 6, marginBottom: 20 },
  resumo: { backgroundColor: '#fff', borderRadius: 14, padding: 16, width: '100%', gap: 10 },
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  chave: { color: '#666' },
  valor: { fontWeight: 'bold' },
  primario: { backgroundColor: COR, padding: 14, borderRadius: 12, alignItems: 'center' },
  primarioTxt: { color: '#fff', fontWeight: 'bold' },
  secundario: { backgroundColor: '#fff', padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 10, borderWidth: 1, borderColor: '#e5e5e5' },
  secundarioTxt: { fontWeight: 'bold' },
});