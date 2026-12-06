import { useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, COR, iniciais, moeda } from '../../api';
import { useAuth } from '../../auth';

type Categoria = { id: number; nome: string };
type Profissional = {
  id: number; nome: string; categoria_id: number;
  servico_id: number; servico_nome: string; duracao_min: number; preco: string;
};

const MSG_ERRO = 'Não foi possível conectar à API. Confira o IP em src/config.ts e se o servidor está rodando.';

export default function Inicio() {
  const router = useRouter();
  const { cliente } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [busca, setBusca] = useState('');
  const [lista, setLista] = useState<Profissional[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api<Categoria[]>('/categorias')
      .then((c) => { setCategorias(c); setCategoriaId(c[0]?.id ?? null); })
      .catch(() => setErro(MSG_ERRO));
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        setErro('');
        const q: string[] = [];
        if (categoriaId) q.push(`categoria_id=${categoriaId}`);
        if (busca.trim()) q.push(`busca=${encodeURIComponent(busca.trim())}`);
        setLista(await api<Profissional[]>(`/profissionais${q.length ? '?' + q.join('&') : ''}`));
      } catch {
        setErro(MSG_ERRO);
      } finally {
        setCarregando(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [categoriaId, busca]);

  function agendar(p: Profissional) {
    router.push({
      pathname: '/agendar',
      params: {
        profissional_id: String(p.id), profissional_nome: p.nome,
        servico_id: String(p.servico_id), servico_nome: p.servico_nome,
        duracao_min: String(p.duracao_min), preco: p.preco,
      },
    });
  }

  return (
    <SafeAreaView style={s.tela} edges={['top']}>
      <FlatList
        contentContainerStyle={{ padding: 16 }}
        data={lista}
        keyExtractor={(p) => String(p.id)}
        ListHeaderComponent={
          <View>
            <Text style={s.ola}>Olá, {cliente?.nome?.split(' ')[0] ?? ''}</Text>
            <Text style={s.titulo}>O que você precisa hoje?</Text>
            <TextInput style={s.busca} value={busca} onChangeText={setBusca}
              placeholder="Buscar serviço ou profissional" />
            <View style={s.chips}>
              {categorias.map((c) => (
                <TouchableOpacity key={c.id}
                  style={[s.chip, categoriaId === c.id && s.chipAtivo]}
                  onPress={() => setCategoriaId(categoriaId === c.id ? null : c.id)}>
                  <Text style={[s.chipTxt, categoriaId === c.id && { color: '#fff' }]}>{c.nome}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={s.secao}>Profissionais disponíveis</Text>
            {erro ? <Text style={s.erro}>{erro}</Text> : null}
            {carregando ? <ActivityIndicator style={{ marginTop: 20 }} color={COR} /> : null}
          </View>
        }
        ListEmptyComponent={!carregando && !erro ? <Text style={s.vazio}>Nenhum profissional encontrado.</Text> : null}
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={s.avatar}><Text style={s.avatarTxt}>{iniciais(item.nome)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.nome}>{item.nome}</Text>
              <Text style={s.sub}>{item.servico_nome} · {item.duracao_min} min · {moeda(item.preco)}</Text>
            </View>
            <TouchableOpacity style={s.botao} onPress={() => agendar(item)}>
              <Text style={s.botaoTxt}>Agendar</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4' },
  ola: { color: '#666', marginTop: 8 },
  titulo: { fontSize: 24, fontWeight: 'bold', marginBottom: 14 },
  busca: { backgroundColor: '#fff', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#e5e5e5' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e5e5' },
  chipAtivo: { backgroundColor: COR, borderColor: COR },
  chipTxt: { fontWeight: '600' },
  secao: { fontSize: 16, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 14, marginBottom: 10, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#cdeae6', alignItems: 'center', justifyContent: 'center' },
  avatarTxt: { fontWeight: 'bold', color: COR },
  nome: { fontWeight: 'bold', fontSize: 15 },
  sub: { color: '#666', marginTop: 2, fontSize: 12 },
  botao: { backgroundColor: COR, paddingVertical: 9, paddingHorizontal: 14, borderRadius: 10 },
  botaoTxt: { color: '#fff', fontWeight: 'bold' },
  erro: { color: '#d00', marginBottom: 8 },
  vazio: { textAlign: 'center', color: '#666', marginTop: 20 },
});