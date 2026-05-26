create table if not exists usuarios (
  id uuid primary key,
  nome text not null,
  telefone text unique,
  email text unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists tarefas (
  id uuid primary key,
  usuario_id uuid references usuarios(id),
  titulo text not null,
  descricao text not null,
  tipo text not null check (tipo in ('tarefa', 'compromisso', 'lembrete')),
  origem text not null check (origem in ('manual', 'whatsapp')),
  contato text,
  prazo timestamptz,
  situacao text not null check (situacao in ('pendente', 'concluida')),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists tarefas_situacao_criado_em_idx
on tarefas (situacao, criado_em desc);

create index if not exists tarefas_usuario_id_criado_em_idx
on tarefas (usuario_id, criado_em desc);
