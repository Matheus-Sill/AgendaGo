import { useState } from 'react';
import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COR } from '../api';
import { useAuth } from '../auth';

const GMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [gmail, setGmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [entrando, setEntrando] = useState(false);

  async function entrar() {
    const e: string[] = [];
    if (!GMAIL_REGEX.test(gmail.trim())) e.push('Informe um Gmail válido.');
    if (!senha) e.push('Informe a senha.');
    setErros(e);
    if (e.length) return;

    setEntrando(true);
    try {
      await login(gmail.trim(), senha);
    } catch (err: any) {
      setErros(String(err.message).split('\n'));
    } finally {
      setEntrando(false);
    }
  }

  return (
    <SafeAreaView style={s.tela}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={s.conteudo} keyboardShouldPersistTaps="handled">
          <Text style={s.logo}>AgendaGo</Text>
          <Text style={s.titulo}>Entre na sua conta</Text>

          <Text style={s.label}>Gmail</Text>
          <TextInput style={s.input} value={gmail} onChangeText={setGmail}
            placeholder="Digite o seu e-mail" autoCapitalize="none" autoCorrect={false}
            keyboardType="email-address" />

          <Text style={s.label}>Senha</Text>
          <TextInput style={s.input} value={senha} onChangeText={setSenha}
            placeholder="Sua senha" secureTextEntry autoCapitalize="none" />

          {erros.map((m, i) => <Text key={i} style={s.erro}>• {m}</Text>)}

          <TouchableOpacity style={[s.botao, entrando && { opacity: 0.6 }]} onPress={entrar} disabled={entrando}>
            <Text style={s.botaoTxt}>{entrando ? 'Entrando...' : 'Entrar'}</Text>
          </TouchableOpacity>

          <View style={s.rodape}>
            <Text style={{ color: '#666' }}>Ainda não tem conta? </Text>
            <TouchableOpacity onPress={() => router.push('/cadastro')}>
              <Text style={s.link}>Criar conta</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#f6f6f4' },
  conteudo: { padding: 24, justifyContent: 'center', flexGrow: 1 },
  logo: { fontSize: 32, fontWeight: 'bold', color: COR },
  titulo: { fontSize: 18, marginBottom: 20, color: '#333' },
  label: { fontWeight: 'bold', marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 },
  erro: { color: '#d00', marginTop: 8 },
  botao: { backgroundColor: COR, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 22 },
  botaoTxt: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  rodape: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  link: { color: COR, fontWeight: 'bold' },
});
