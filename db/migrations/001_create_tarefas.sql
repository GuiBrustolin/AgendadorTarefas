create table if not exists TBUSUARIOS (
  id uuid primary key,
  nome text not null,
  telefone text unique,
  email text unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists TBTAREFAS (
  id uuid primary key,
  usuario_id uuid references TBUSUARIOS(id),
  titulo text not null,
  descricao text not null,
  tipo text not null check (tipo in ('tarefa', 'compromisso', 'lembrete')),
  origem text not null check (origem in ('manual', 'whatsapp')),
  contato text,
  prazo timestamptz,
  link_reuniao text,
  situacao text not null check (situacao in ('pendente', 'concluida')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists IXTBTAREFAS_SITUACAO_CRIADO_EM
on TBTAREFAS (situacao, criado_em desc);

create index if not exists IXTBTAREFAS_USUARIO_ID_CRIADO_EM
on TBTAREFAS (usuario_id, criado_em desc);
