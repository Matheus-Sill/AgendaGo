import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, COR, DIAS, moeda, pad } from '../api';

type Horario = { hora: string; disponivel: boolean };
const chaveDia = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function Agendar() {
  const p = useLocalSearchParams<{
    profissional_id: string; profissional_nome: string; servico_id: string;
    servico_nome: string; duracao_min: string; preco: string;
  }>();
  const router = useRouter();

  const dias = useMemo(
    () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }),
    []
  );
  const [diaIdx, setDiaIdx] = useState(0);
  const [horarios, setHorarios] = useState<Horario[]>([]);
  const [hora, setHora] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const dia = dias[diaIdx];

  const carregarHorarios = useCallback(async () => {
    try {
      setHorarios(await api<Horario[]>(`/profissionais/${p.profissional_id}/horarios?data=${chaveDia(dia)}`));
    } catch {
      Alert.alert('Erro', 'Não foi possível carregar os horários.');
    }
  }, [p.profissional_id, diaIdx]);

  useEffect(() => { setHora(null); carregarHorarios(); }, [carregarHorarios]);

  function passou(h: string) {
    const [hh, mm] = h.split(':').map(Number);
    const t = new Date(dia); t.setHours(hh, mm, 0, 0);
    return t <= new Date();
  }

  async function confirmar() {
    if (!hora) return Alert.alert('Atenção', 'Escolha um horário.');
    setSalvando(true);
    try {
      const novo = await api<{ id: number }>('/agendamentos', {
        method: 'POST',
        body: JSON.stringify({
          servico_id: Number(p.servico_id),
          data_hora: `${chaveDia(dia)}T${hora}:00`,
        }),
      });
      router.replace({ pathname: '/confirmacao', params: { id: String(novo.id) } });
    } catch (e: any) {
      Alert.alert('Não foi possível agendar', e.message);
      carregarHorarios();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SafeAreaView style={s.tela} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <View style={s.resumo}>
          <View style={{ flex: 1 }}>
            <Text style={s.nome}>{p.servico_nome}</Text>
            <Text style={s.sub}>com {p.profissional_nome} · {p.duracao_min} min</Text>
          </View>
          <Text style={s.preco}>{moeda(p.preco)}</Text>
        </View>

        <Text style={s.secao}>Escolha o dia</Text>
        <View style={s.grade}>
          {dias.map((d, i) => (
            <TouchableOpacity key={i} style={[s.dia, diaIdx === i && s.ativo]} onPress={() => setDiaIdx(i)}>
              <Text style={[s.diaSem, diaIdx === i && s.txtAtivo]}>{DIAS[d.getDay()].slice(0, 3)}</Text>
              <Text style={[s.diaNum, diaIdx === i && s.txtAtivo]}>{d.getDate()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.secao}>Horários disponíveis</Text>
        <View style={s.grade}>
          {horarios.map((h) => {
            const livre = h.disponivel && !passou(h.hora);
            return (
              <TouchableOpacity key={h.hora} disabled={!livre}
                style={[s.hora, hora === h.hora && s.ativo, !livre && s.bloqueado]}
                onPress={() => setHora(h.hora)}>
                <Text style={[hora === h.hora && s.txtAtivo, !livre && { color: '#aaa' }]}>{h.hora}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={s.rodape}>
        <View style={s.rodapeLinha}>
          <Text style={s.sub}>
            {hora ? `${DIAS[dia.getDay()]}, ${dia.getDate()}/${pad(dia.getMonth() + 1)} · ${hora}` : 'Escolha um horário'}
          </Text>
          <Text style={s.nome}>{moeda(p.preco)}</Text>
        </View>
        <TouchableOpacity style={[s.confirmar, (!hora || salvando) && { opacity: 0.5 }]}
          disabled={!hora || salvando} onPress={confirmar}>
          <Text style={s.confirmarTxt}>{salvando ? 'Agendando...' : 'Confirmar agendamento'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4' },
  resumo: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 14 },
  nome: { fontWeight: 'bold', fontSize: 15 },
  sub: { color: '#666', fontSize: 12, marginTop: 2 },
  preco: { color: COR, fontWeight: 'bold', fontSize: 16 },
  secao: { fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dia: { width: 48, paddingVertical: 8, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', borderWidth: 1, borderColor: '#e5e5e5' },
  diaSem: { fontSize: 11, color: '#666' },
  diaNum: { fontWeight: 'bold', fontSize: 16 },
  hora: { width: '31%', paddingVertical: 12, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', borderWidth: 1, borderColor: '#e5e5e5' },
  ativo: { backgroundColor: COR, borderColor: COR },
  txtAtivo: { color: '#fff' },
  bloqueado: { backgroundColor: '#eee' },
  rodape: { padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderColor: '#e5e5e5' },
  rodapeLinha: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  confirmar: { backgroundColor: COR, padding: 14, borderRadius: 12, alignItems: 'center' },
  confirmarTxt: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});