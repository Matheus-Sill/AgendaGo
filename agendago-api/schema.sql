<<<<<<< HEAD
=======

>>>>>>> dd118bd (Atualizações da API AgendaGo)
DROP TABLE IF EXISTS agendamentos, servicos, profissionais, categorias, clientes CASCADE;

CREATE TABLE categorias (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
<<<<<<< HEAD
  email VARCHAR(120) UNIQUE,
=======
  gmail VARCHAR(120) UNIQUE,
>>>>>>> dd118bd (Atualizações da API AgendaGo)
  telefone VARCHAR(20)
);

CREATE TABLE profissionais (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  categoria_id INTEGER NOT NULL REFERENCES categorias(id)
);

CREATE TABLE servicos (
  id SERIAL PRIMARY KEY,
  profissional_id INTEGER NOT NULL REFERENCES profissionais(id) ON DELETE CASCADE,
  nome VARCHAR(100) NOT NULL,
  duracao_min INTEGER NOT NULL CHECK (duracao_min > 0),
  preco NUMERIC(10,2) NOT NULL CHECK (preco >= 0)
);

CREATE TABLE agendamentos (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  servico_id INTEGER NOT NULL REFERENCES servicos(id),
  profissional_id INTEGER NOT NULL REFERENCES profissionais(id),
  data_hora TIMESTAMP NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'agendado'
    CHECK (status IN ('agendado', 'concluido', 'cancelado')),
  observacoes TEXT
);

<<<<<<< HEAD
-- impede dois agendamentos ativos no mesmo horário do mesmo profissional
=======
>>>>>>> dd118bd (Atualizações da API AgendaGo)
CREATE UNIQUE INDEX uq_horario_profissional
  ON agendamentos (profissional_id, data_hora) WHERE status <> 'cancelado';

INSERT INTO categorias (nome) VALUES ('Beleza'), ('Casa'), ('Saúde'), ('Auto');
<<<<<<< HEAD
INSERT INTO clientes (nome, email, telefone) VALUES ('Mariana', 'mariana@gmail.com', '86999990000');
=======
INSERT INTO clientes (nome, gmail, telefone) VALUES ('Mariana', 'mariana@gmail.com', '86999990000');
>>>>>>> dd118bd (Atualizações da API AgendaGo)
INSERT INTO profissionais (nome, categoria_id) VALUES
  ('Ana Souza', 1), ('Carlos Lima', 1), ('Julia Menezes', 1),
  ('Marcos Dias', 2), ('Paula Reis', 3), ('Rafael Costa', 4);
INSERT INTO servicos (profissional_id, nome, duracao_min, preco) VALUES
  (1, 'Corte e escova', 60, 80), (2, 'Barba e cabelo', 45, 60), (3, 'Manicure', 60, 40),
<<<<<<< HEAD
  (4, 'Reparo elétrico', 60, 120), (5, 'Fisioterapia', 50, 150), (6, 'Lavagem completa', 90, 70);
=======
  (4, 'Reparo elétrico', 60, 120), (5, 'Fisioterapia', 50, 150), (6, 'Lavagem completa', 90, 70);
>>>>>>> dd118bd (Atualizações da API AgendaGo)
