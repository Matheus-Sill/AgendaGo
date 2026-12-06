import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';

// ---------- Configuração ----------
function exigirEnv(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    console.error(`Defina ${nome} no arquivo .env`);
    process.exit(1);
  }
  return valor;
}

const JWT_SECRET = exigirEnv('JWT_SECRET');
const PORT = Number(process.env.PORT ?? 3000);

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({ connectionString: exigirEnv('DATABASE_URL') });

// ---------- Tipos ----------
type Cliente = { id: number; nome: string; gmail: string; telefone: string | null };
type ClienteDb = Cliente & { senha_hash: string };

type Agendamento = {
  id: number;
  status: string;
  observacoes: string | null;
  cliente_id: number;
  servico_id: number;
  profissional_id: number;
  data_hora: string;
  servico_nome: string;
  preco: string;
  duracao_min: number;
  profissional_nome: string;
};

type Categoria = { id: number; nome: string };
type Profissional = {
  id: number;
  nome: string;
  categoria_id: number;
  servico_id: number;
  servico_nome: string;
  duracao_min: number;
  preco: string;
};

// ---------- Constantes ----------
const HORARIOS = ['09:00', '10:30', '14:30', '15:30', '16:30', '17:30'];
const GMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SELECT_AGENDAMENTOS = `
  SELECT a.id, a.status, a.observacoes, a.cliente_id, a.servico_id, a.profissional_id,
         to_char(a.data_hora, 'YYYY-MM-DD"T"HH24:MI:SS') AS data_hora,
         s.nome AS servico_nome, s.preco, s.duracao_min,
         p.nome AS profissional_nome
  FROM agendamentos a
  JOIN servicos s ON s.id = a.servico_id
  JOIN profissionais p ON p.id = a.profissional_id`;

// ---------- Funções auxiliares ----------
async function buscarAgendamento(id: string, clienteId: number): Promise<Agendamento | undefined> {
  const { rows } = await pool.query<Agendamento>(
    `${SELECT_AGENDAMENTOS} WHERE a.id = $1 AND a.cliente_id = $2`,
    [id, clienteId]
  );
  return rows[0];
}

function tratarErro(res: Response, err: unknown, mensagem: string) {
  console.error(err);
  const codigo = (err as { code?: string } | null)?.code;
  if (codigo === '23505') {
    return res.status(409).json({ erros: ['Este horário já está ocupado para o profissional.'] });
  }
  if (codigo === '23503') {
    return res.status(400).json({ erros: ['Cliente ou serviço informado não existe.'] });
  }
  return res.status(500).json({ erro: mensagem });
}

// ---------- Autenticação ----------
function gerarToken(id: number): string {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: '7d' });
}

function autenticar(req: Request, res: Response, next: NextFunction) {
  const [tipo, token] = (req.headers.authorization ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Faça login para continuar.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { id: number };
    req.clienteId = payload.id;
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão expirada. Faça login novamente.' });
  }
}

app.post('/auth/cadastro', async (req, res) => {
  const nome = String(req.body.nome ?? '').trim();
  const gmail = String(req.body.gmail ?? '').trim().toLowerCase();
  const telefone = String(req.body.telefone ?? '').trim();
  const senha = String(req.body.senha ?? '');

  const erros: string[] = [];
  if (nome.length < 2) erros.push('Informe seu nome (mínimo 2 letras).');
  if (!GMAIL_REGEX.test(gmail)) erros.push('Informe um Gmail válido.');
  if (telefone && !/^[0-9()\-\s+]{8,20}$/.test(telefone)) erros.push('Telefone inválido.');
  if (senha.length < 6) erros.push('A senha deve ter pelo menos 6 caracteres.');
  if (erros.length) return res.status(400).json({ erros });

  try {
    const hash = await bcrypt.hash(senha, 10);
    const { rows } = await pool.query<Cliente>(
      `INSERT INTO clientes (nome, gmail, telefone, senha_hash)
       VALUES ($1, $2, $3, $4) RETURNING id, nome, gmail, telefone`,
      [nome, gmail, telefone || null, hash]
    );
    return res.status(201).json({ token: gerarToken(rows[0].id), cliente: rows[0] });
  } catch (err) {
    if ((err as { code?: string } | null)?.code === '23505') {
      return res.status(409).json({ erros: ['Este Gmail já está cadastrado.'] });
    }
    return tratarErro(res, err, 'Erro ao criar conta');
  }
});

app.post('/auth/login', async (req, res) => {
  const gmail = String(req.body.gmail ?? '').trim().toLowerCase();
  const senha = String(req.body.senha ?? '');
  if (!gmail || !senha) return res.status(400).json({ erros: ['Informe o Gmail e a senha.'] });

  try {
    const { rows } = await pool.query<ClienteDb>('SELECT * FROM clientes WHERE gmail = $1', [gmail]);
    const c = rows[0];
    const ok = c !== undefined && (await bcrypt.compare(senha, c.senha_hash));
    if (!ok) return res.status(401).json({ erros: ['Gmail ou senha incorretos.'] });
    return res.json({
      token: gerarToken(c.id),
      cliente: { id: c.id, nome: c.nome, gmail: c.gmail, telefone: c.telefone },
    });
  } catch (err) {
    return tratarErro(res, err, 'Erro ao fazer login');
  }
});

app.get('/auth/me', autenticar, async (req, res) => {
  try {
    const { rows } = await pool.query<Cliente>(
      'SELECT id, nome, gmail, telefone FROM clientes WHERE id = $1',
      [req.clienteId]
    );
    if (!rows.length) return res.status(401).json({ erro: 'Sessão inválida.' });
    return res.json(rows[0]);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar perfil');
  }
});

// ---------- Consulta pública ----------
app.get('/categorias', async (_req, res) => {
  try {
    const { rows } = await pool.query<Categoria>('SELECT * FROM categorias ORDER BY id');
    return res.json(rows);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar categorias');
  }
});

app.get('/profissionais', async (req, res) => {
  try {
    const { rows } = await pool.query<Profissional>(
      `SELECT p.id, p.nome, p.categoria_id,
              s.id AS servico_id, s.nome AS servico_nome, s.duracao_min, s.preco
       FROM profissionais p
       JOIN servicos s ON s.profissional_id = p.id
       WHERE ($1::int IS NULL OR p.categoria_id = $1)
         AND ($2::text IS NULL OR p.nome ILIKE '%' || $2 || '%' OR s.nome ILIKE '%' || $2 || '%')
       ORDER BY p.nome`,
      [req.query.categoria_id || null, req.query.busca || null]
    );
    return res.json(rows);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar profissionais');
  }
});

app.get('/profissionais/:id/horarios', async (req, res) => {
  const data = String(req.query.data ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    return res.status(400).json({ erros: ['Informe data=AAAA-MM-DD'] });
  }
  try {
    const { rows } = await pool.query<{ hora: string }>(
      `SELECT to_char(data_hora, 'HH24:MI') AS hora
       FROM agendamentos
       WHERE profissional_id = $1 AND data_hora::date = $2::date AND status <> 'cancelado'`,
      [req.params.id, data]
    );
    const ocupados = rows.map((r) => r.hora);
    return res.json(HORARIOS.map((hora) => ({ hora, disponivel: !ocupados.includes(hora) })));
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar horários');
  }
});

// ---------- Agendamentos (exigem login) ----------
app.get('/agendamentos', autenticar, async (req, res) => {
  try {
    const { rows } = await pool.query<Agendamento>(
      `${SELECT_AGENDAMENTOS} WHERE a.cliente_id = $1 ORDER BY a.data_hora`,
      [req.clienteId]
    );
    return res.json(rows);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar agendamentos');
  }
});

app.get('/agendamentos/:id', autenticar, async (req, res) => {
  try {
    const ag = await buscarAgendamento(req.params.id, req.clienteId!);
    if (!ag) return res.status(404).json({ erro: 'Agendamento não encontrado' });
    return res.json(ag);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao buscar agendamento');
  }
});

app.post('/agendamentos', autenticar, async (req, res) => {
  const { servico_id, data_hora, observacoes } = req.body;
  const erros: string[] = [];
  if (!Number.isInteger(Number(servico_id))) erros.push('servico_id inválido');
  if (!data_hora || isNaN(Date.parse(data_hora))) erros.push('data_hora inválida');
  else if (new Date(data_hora) < new Date()) erros.push('Escolha um horário futuro');
  if (erros.length) return res.status(400).json({ erros });

  try {
    const { rows } = await pool.query<{ id: number }>(
      `INSERT INTO agendamentos (servico_id, profissional_id, cliente_id, data_hora, observacoes)
       SELECT s.id, s.profissional_id, $2, $3, $4 FROM servicos s WHERE s.id = $1
       RETURNING id`,
      [servico_id, req.clienteId, data_hora, observacoes || null]
    );
    if (!rows.length) return res.status(400).json({ erros: ['Serviço não existe'] });
    const criado = await buscarAgendamento(String(rows[0].id), req.clienteId!);
    return res.status(201).json(criado);
  } catch (err) {
    return tratarErro(res, err, 'Erro ao criar agendamento');
  }
});

// remarcar
app.put('/agendamentos/:id', autenticar, async (req, res) => {
  const { data_hora } = req.body;
  if (!data_hora || isNaN(Date.parse(data_hora)) || new Date(data_hora) < new Date()) {
    return res.status(400).json({ erros: ['Informe uma data_hora futura e válida'] });
  }
  try {
    const { rowCount } = await pool.query(
      `UPDATE agendamentos SET data_hora = $1
       WHERE id = $2 AND cliente_id = $3 AND status = 'agendado'`,
      [data_hora, req.params.id, req.clienteId]
    );
    if (!rowCount) {
      return res.status(404).json({ erro: 'Agendamento não encontrado ou não pode ser remarcado' });
    }
    return res.json(await buscarAgendamento(req.params.id, req.clienteId!));
  } catch (err) {
    return tratarErro(res, err, 'Erro ao remarcar agendamento');
  }
});

// cancelar (regra: até 2 horas antes)
app.patch('/agendamentos/:id/cancelar', autenticar, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      `UPDATE agendamentos SET status = 'cancelado'
       WHERE id = $1 AND cliente_id = $2 AND status = 'agendado'
         AND data_hora > localtimestamp + interval '2 hours'`,
      [req.params.id, req.clienteId]
    );
    if (!rowCount) {
      return res.status(400).json({
        erros: ['Não foi possível cancelar: o agendamento não existe, já foi cancelado ou falta menos de 2 horas.'],
      });
    }
    return res.json(await buscarAgendamento(req.params.id, req.clienteId!));
  } catch (err) {
    return tratarErro(res, err, 'Erro ao cancelar agendamento');
  }
});

app.delete('/agendamentos/:id', autenticar, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM agendamentos WHERE id = $1 AND cliente_id = $2',
      [req.params.id, req.clienteId]
    );
    if (!rowCount) return res.status(404).json({ erro: 'Agendamento não encontrado' });
    return res.status(204).send();
  } catch (err) {
    return tratarErro(res, err, 'Erro ao excluir agendamento');
  }
});

app.listen(PORT, () => console.log(`API rodando na porta ${PORT}`));