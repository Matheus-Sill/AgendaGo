import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { api, setToken, setOnNaoAutorizado } from './api';

export type Cliente = { id: number; nome: string; gmail: string; telefone: string | null };
type Resposta = { token: string; cliente: Cliente };
type DadosCadastro = { nome: string; gmail: string; telefone: string; senha: string };

type Ctx = {
  cliente: Cliente | null;
  token: string | null;
  carregando: boolean;
  login: (gmail: string, senha: string) => Promise<void>;
  cadastrar: (dados: DadosCadastro) => Promise<void>;
  sair: () => Promise<void>;
};

const CHAVE = 'agendago_sessao';

// no navegador (web) o SecureStore não existe, então usamos o localStorage
const armazenamento = {
  async ler(): Promise<string | null> {
    if (Platform.OS === 'web') return (globalThis as any).localStorage?.getItem(CHAVE) ?? null;
    return SecureStore.getItemAsync(CHAVE);
  },
  async gravar(valor: string) {
    if (Platform.OS === 'web') (globalThis as any).localStorage?.setItem(CHAVE, valor);
    else await SecureStore.setItemAsync(CHAVE, valor);
  },
  async apagar() {
    if (Platform.OS === 'web') (globalThis as any).localStorage?.removeItem(CHAVE);
    else await SecureStore.deleteItemAsync(CHAVE);
  },
};

const AuthContext = createContext<Ctx>({} as Ctx);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function iniciarSessao(t: string, c: Cliente) {
    setToken(t);
    setTokenState(t);
    setCliente(c);
    await armazenamento.gravar(JSON.stringify({ token: t, cliente: c }));
  }

  async function sair() {
    setToken(null);
    setTokenState(null);
    setCliente(null);
    await armazenamento.apagar();
  }

  useEffect(() => {
    setOnNaoAutorizado(() => { sair(); });
    (async () => {
      try {
        const salvo = await armazenamento.ler();
        if (salvo) {
          const { token: t, cliente: c } = JSON.parse(salvo);
          setToken(t);
          setTokenState(t);
          setCliente(c);
        }
      } catch {
        // sem sessão salva
      } finally {
        setCarregando(false);
      }
    })();
  }, []);

  async function login(gmail: string, senha: string) {
    const r = await api<Resposta>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ gmail, senha }),
    });
    await iniciarSessao(r.token, r.cliente);
  }

  async function cadastrar(dados: DadosCadastro) {
    const r = await api<Resposta>('/auth/cadastro', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
    await iniciarSessao(r.token, r.cliente);
  }

  return (
    <AuthContext.Provider value={{ cliente, token, carregando, login, cadastrar, sair }}>
      {children}
    </AuthContext.Provider>
  );
}