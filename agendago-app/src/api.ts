import { API_URL } from './config';

export const COR = '#0f766e';

let tokenAtual: string | null = null;
let aoNaoAutorizado: (() => void) | null = null;

export const setToken = (t: string | null) => { tokenAtual = t; };
export const setOnNaoAutorizado = (fn: (() => void) | null) => { aoNaoAutorizado = fn; };

export async function api<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  const url = `${API_URL}${caminho}`;
  try {
    const resp = await fetch(url, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        ...(tokenAtual ? { Authorization: `Bearer ${tokenAtual}` } : {}),
      },
    });
    if (resp.status === 204) return undefined as T;
    const json = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      if (resp.status === 401 && tokenAtual) aoNaoAutorizado?.();
      throw new Error((json.erros ?? [json.erro ?? `Erro ${resp.status}`]).join('\n'));
    }
    return json as T;
  } catch (e: any) {
    console.log('ERRO API:', url, '->', e?.message);
    throw e;
  }
}

export const moeda = (v: number | string) => `R$ ${Number(v).toFixed(2).replace('.', ',')}`;

export const iniciais = (nome: string) =>
  nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

export const pad = (n: number) => String(n).padStart(2, '0');

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// a API devolve "AAAA-MM-DDTHH:MM:SS" (horário local, sem fuso)
export function parseLocal(iso: string) {
  const [d, h] = iso.split('T');
  const [a, m, dd] = d.split('-').map(Number);
  const [hh, mi] = h.split(':').map(Number);
  return new Date(a, m - 1, dd, hh, mi);
}
export const horaDe = (iso: string) => iso.split('T')[1].slice(0, 5);
export function dataExtensa(iso: string) {
  const d = parseLocal(iso);
  return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}