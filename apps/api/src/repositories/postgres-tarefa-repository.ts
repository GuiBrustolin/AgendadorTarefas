import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { Tarefa, TarefaRascunho, TarefaSituacao, TarefaTipo } from "../domain/tarefa.js";
import type { TarefaStore } from "./tarefa-store.js";

interface TarefaRow {
  id: string;
  titulo: string;
  descricao: string;
  tipo: TarefaTipo;
  origem: "manual" | "whatsapp";
  contato: string | null;
  prazo: Date | string | null;
  situacao: TarefaSituacao;
  criado_em: Date | string;
  atualizado_em: Date | string;
}

export class PostgresTarefaRepository implements TarefaStore {
  constructor(private readonly sql: Sql) {}

  async init(): Promise<void> {
    await this.sql`
      create table if not exists usuarios (
        id uuid primary key,
        nome text not null,
        telefone text unique,
        email text unique,
        criado_em timestamptz not null default now(),
        atualizado_em timestamptz not null default now()
      )
    `;

    await this.sql`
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
      )
    `;

    await this.sql`
      create index if not exists tarefas_situacao_criado_em_idx
      on tarefas (situacao, criado_em desc)
    `;

    await this.sql`
      create index if not exists tarefas_usuario_id_criado_em_idx
      on tarefas (usuario_id, criado_em desc)
    `;
  }

  async listar(): Promise<Tarefa[]> {
    const rows = await this.sql`
      select id, titulo, descricao, tipo, origem, contato, prazo, situacao, criado_em, atualizado_em
      from tarefas
      order by criado_em desc
    ` as TarefaRow[];

    return rows.map((row) => this.toTarefa(row));
  }

  async criar(rascunho: TarefaRascunho): Promise<Tarefa> {
    const id = randomUUID();
    const rows = await this.sql`
      insert into tarefas (id, titulo, descricao, tipo, origem, contato, prazo, situacao)
      values (
        ${id},
        ${rascunho.titulo},
        ${rascunho.descricao},
        ${rascunho.tipo},
        ${rascunho.origem},
        ${rascunho.contato ?? null},
        ${rascunho.prazo ?? null},
        'pendente'
      )
      returning id, titulo, descricao, tipo, origem, contato, prazo, situacao, criado_em, atualizado_em
    ` as TarefaRow[];

    return this.toTarefa(rows[0]);
  }

  async concluir(id: string): Promise<Tarefa | undefined> {
    const rows = await this.sql`
      update tarefas
      set situacao = 'concluida', atualizado_em = now()
      where id = ${id}
      returning id, titulo, descricao, tipo, origem, contato, prazo, situacao, criado_em, atualizado_em
    ` as TarefaRow[];

    const [row] = rows;
    return row ? this.toTarefa(row) : undefined;
  }

  private toTarefa(row: TarefaRow): Tarefa {
    return {
      id: row.id,
      titulo: row.titulo,
      descricao: row.descricao,
      tipo: row.tipo,
      origem: row.origem,
      contato: row.contato ?? undefined,
      prazo: row.prazo ? new Date(row.prazo).toISOString() : undefined,
      situacao: row.situacao,
      criadoEm: new Date(row.criado_em).toISOString(),
      atualizadoEm: new Date(row.atualizado_em).toISOString()
    };
  }
}
