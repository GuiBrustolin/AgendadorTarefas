PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS TBUSUARIOS (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  telefone TEXT UNIQUE,
  email TEXT UNIQUE,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS TBTAREFAS (
  id TEXT PRIMARY KEY,
  usuario_id TEXT REFERENCES TBUSUARIOS(id),
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('tarefa', 'compromisso', 'lembrete')),
  origem TEXT NOT NULL CHECK (origem IN ('manual', 'whatsapp')),
  contato TEXT,
  prazo TEXT,
  link_reuniao TEXT,
  situacao TEXT NOT NULL CHECK (situacao IN ('pendente', 'concluida')),
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS IXTBTAREFAS_SITUACAO_CRIADO_EM
ON TBTAREFAS (situacao, criado_em DESC);

CREATE INDEX IF NOT EXISTS IXTBTAREFAS_USUARIO_ID_CRIADO_EM
ON TBTAREFAS (usuario_id, criado_em DESC);
