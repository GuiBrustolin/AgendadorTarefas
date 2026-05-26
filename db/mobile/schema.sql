PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT UNIQUE,
  email TEXT UNIQUE,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tarefas (
  id TEXT PRIMARY KEY,
  usuario_id TEXT REFERENCES usuarios(id),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('tarefa', 'compromisso', 'lembrete')),
  origem TEXT NOT NULL CHECK (origem IN ('manual', 'whatsapp')),
  contato TEXT,
  prazo TEXT,
  situacao TEXT NOT NULL CHECK (situacao IN ('pendente', 'concluida')),
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS tarefas_situacao_criado_em_idx
ON tarefas (situacao, criado_em DESC);

CREATE INDEX IF NOT EXISTS tarefas_usuario_id_criado_em_idx
ON tarefas (usuario_id, criado_em DESC);
