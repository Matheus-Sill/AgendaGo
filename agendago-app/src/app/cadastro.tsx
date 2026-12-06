import { useState } from 'react';
import {
  Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity,
} from 'react-native';
import { COR } from '../api';
import { useAuth } from '../auth';

const GMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Cadastro() {
  const { cadastrar } = useAuth();
  const [nome, setNome] = useState('');
  const [gmail, setGmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [salvando, setSalvando] = useState(false);

  async function criar() {
    const e: string[] = [];
    if (nome.trim().length < 2) e.push('Informe seu nome (mínimo 2 letras).');
    if (!GMAIL_REGEX.test(gmail.trim())) e.push('Informe um Gmail válido.');
    if (telefone && !/^[0-9()\-\s+]{8,20}$/.test(telefone)) e.push('Telefone inválido.');
    if (senha.length < 6) e.push('A senha deve ter pelo menos 6 caracteres.');
    if (senha !== confirmar) e.push('As senhas não conferem.');
    setErros(e);
    if (e.length) return;

    setSalvando(true);
    try {
      await cadastrar({ nome: nome.trim(), gmail: gmail.trim(), telefone: telefone.trim(), senha });
      Alert.alert('Sucesso', 'Conta criada! Você já está conectado.');
    } catch (err: any) {
      setErros(String(err.message).split('\n'));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: '#f6f6f4' }}
      contentContainerStyle={s.conteudo}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <Text style={s.label}>Nome</Text>
      <TextInput style={s.input} value={nome} onChangeText={setNome} placeholder="Seu nome completo" />

      <Text style={s.label}>Gmail</Text>
      <TextInput style={s.input} value={gmail} onChangeText={setGmail}
        placeholder="seunome@gmail.com" autoCapitalize="none" autoCorrect={false}
        keyboardType="email-address" />

      <Text style={s.label}>Telefone (opcional)</Text>
      <TextInput style={s.input} value={telefone} onChangeText={setTelefone}
        placeholder="86999990000" keyboardType="phone-pad" />

      <Text style={s.label}>Senha</Text>
      <TextInput style={s.input} value={senha} onChangeText={setSenha}
        placeholder="Mínimo 6 caracteres" secureTextEntry autoCapitalize="none" />

      <Text style={s.label}>Confirmar senha</Text>
      <TextInput style={s.input} value={confirmar} onChangeText={setConfirmar}
        placeholder="Repita a senha" secureTextEntry autoCapitalize="none" />

      {erros.map((m, i) => <Text key={i} style={s.erro}>• {m}</Text>)}

      <TouchableOpacity style={[s.botao, salvando && { opacity: 0.6 }]} onPress={criar} disabled={salvando}>
        <Text style={s.botaoTxt}>{salvando ? 'Criando...' : 'Criar conta'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  conteudo: { padding: 24, paddingBottom: 60 },
  label: { fontWeight: 'bold', marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', borderRadius: 10, padding: 12 },
  erro: { color: '#d00', marginTop: 8 },
  botao: { backgroundColor: COR, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 22 },
  botaoTxt: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});