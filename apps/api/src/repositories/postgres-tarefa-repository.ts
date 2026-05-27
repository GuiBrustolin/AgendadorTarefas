import { randomUUID } from "node:crypto";
import type { Sql } from "postgres";
import type { Tarefa, TarefaAtualizacao, TarefaRascunho, TarefaSituacao, TarefaTipo } from "../domain/tarefa.js";
import type { TarefaStore } from "./tarefa-store.js";

interface TarefaRow {
  id: string;
  titulo: string;
  descricao: string;
  tipo: TarefaTipo;
  origem: "manual" | "whatsapp";
  contato: string | null;
  prazo: Date | string | null;
  link_reuniao: string | null;
  situacao: TarefaSituacao;
  criado_em: Date | string;
  atualizado_em: Date | string;
}

export class PostgresTarefaRepository implements TarefaStore {
  constructor(private readonly sql: Sql) {}

  async init(): Promise<void> {
    await this.sql`
      create table if not exists TBUSUARIOS (
        id uuid primary key,
        nome text not null,
        telefone text unique,
        email text unique,
        criado_em timestamptz not null default now(),
        atualizado_em timestamptz not null default now()
      )
    `;

    await this.sql`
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
      )
    `;

    await this.sql`
      alter table TBTAREFAS
      add column if not exists link_reuniao text
    `;

    await this.sql`
      create index if not exists IXTBTAREFAS_SITUACAO_CRIADO_EM
      on TBTAREFAS (situacao, criado_em desc)
    `;

    await this.sql`
      create index if not exists IXTBTAREFAS_USUARIO_ID_CRIADO_EM
      on TBTAREFAS (usuario_id, criado_em desc)
    `;
  }

  async listar(): Promise<Tarefa[]> {
    const rows = await this.sql`
      select id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
      from TBTAREFAS
      order by criado_em desc
    ` as TarefaRow[];

    return rows.map((row) => this.toTarefa(row));
  }

  async criar(rascunho: TarefaRascunho): Promise<Tarefa> {
    const id = randomUUID();
    const rows = await this.sql`
      insert into TBTAREFAS (id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao)
      values (
        ${id},
        ${rascunho.titulo},
        ${rascunho.descricao},
        ${rascunho.tipo},
        ${rascunho.origem},
        ${rascunho.contato ?? null},
        ${rascunho.prazo ?? null},
        ${rascunho.linkReuniao ?? null},
        'pendente'
      )
      returning id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
    ` as TarefaRow[];

    return this.toTarefa(rows[0]);
  }

  async concluir(id: string): Promise<Tarefa | undefined> {
    const rows = await this.sql`
      update TBTAREFAS
      set situacao = 'concluida', atualizado_em = now()
      where id = ${id}
      returning id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
    ` as TarefaRow[];

    const [row] = rows;
    return row ? this.toTarefa(row) : undefined;
  }

  async atualizar(id: string, alteracao: TarefaAtualizacao): Promise<Tarefa | undefined> {
    const rows = await this.sql`
      update TBTAREFAS
      set
        titulo = ${alteracao.titulo},
        descricao = ${alteracao.descricao},
        tipo = ${alteracao.tipo},
        prazo = ${alteracao.prazo ?? null},
        link_reuniao = ${alteracao.linkReuniao ?? null},
        atualizado_em = now()
      where id = ${id}
      returning id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
    ` as TarefaRow[];

    const [row] = rows;
    return row ? this.toTarefa(row) : undefined;
  }

  async excluir(id: string): Promise<boolean> {
    const rows = await this.sql`
      delete from TBTAREFAS
      where id = ${id}
      returning id
    ` as { id: string }[];

    return rows.length > 0;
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
      linkReuniao: row.link_reuniao ?? undefined,
      situacao: row.situacao,
      criadoEm: new Date(row.criado_em).toISOString(),
      atualizadoEm: new Date(row.atualizado_em).toISOString()
    };
  }
}
