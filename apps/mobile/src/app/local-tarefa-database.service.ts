import { Injectable } from "@angular/core";
import { Capacitor } from "@capacitor/core";
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from "@capacitor-community/sqlite";
import { Tarefa, TarefaAtualizacao, TarefaRascunho, TarefaTipo } from "./tarefas.model";

const DATABASE_NAME = "agendador_tarefas";

const SCHEMA = `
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
`;

type TarefaRow = Record<string, string | null>;

@Injectable({ providedIn: "root" })
export class LocalTarefaDatabaseService {
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private connection?: Promise<SQLiteDBConnection>;

  isEnabled(): boolean {
    return Capacitor.isNativePlatform();
  }

  async listar(): Promise<Tarefa[]> {
    const db = await this.getConnection();
    const result = await db.query(`
      SELECT id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
      FROM TBTAREFAS
      ORDER BY situacao ASC, criado_em DESC
    `);

    return (result.values ?? []).map((row) => this.toTarefa(row as TarefaRow));
  }

  async criar(rascunho: TarefaRascunho): Promise<Tarefa> {
    const db = await this.getConnection();
    const now = new Date().toISOString();
    const tarefa: Tarefa = {
      id: this.createId(),
      titulo: rascunho.titulo,
      descricao: rascunho.descricao,
      tipo: rascunho.tipo,
      origem: rascunho.origem,
      prazo: rascunho.prazo,
      linkReuniao: rascunho.linkReuniao,
      situacao: "pendente",
      criadoEm: now,
      atualizadoEm: now
    };

    await db.run(
      `INSERT INTO TBTAREFAS (id, titulo, descricao, tipo, origem, prazo, link_reuniao, situacao, criado_em, atualizado_em)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tarefa.id,
        tarefa.titulo,
        tarefa.descricao,
        tarefa.tipo,
        tarefa.origem,
        tarefa.prazo ?? null,
        tarefa.linkReuniao ?? null,
        tarefa.situacao,
        tarefa.criadoEm,
        tarefa.atualizadoEm
      ]
    );

    return tarefa;
  }

  async concluir(id: string): Promise<Tarefa> {
    const db = await this.getConnection();
    const atualizadoEm = new Date().toISOString();
    await db.run(
      `UPDATE TBTAREFAS SET situacao = 'concluida', atualizado_em = ? WHERE id = ?`,
      [atualizadoEm, id]
    );

    const result = await db.query(
      `SELECT id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
       FROM TBTAREFAS
       WHERE id = ?`,
      [id]
    );

    const row = result.values?.[0] as TarefaRow | undefined;
    if (!row) {
      throw new Error("tarefa_nao_encontrada");
    }

    return this.toTarefa(row);
  }

  async atualizar(id: string, alteracao: TarefaAtualizacao): Promise<Tarefa> {
    const db = await this.getConnection();
    const atualizadoEm = new Date().toISOString();
    await db.run(
      `UPDATE TBTAREFAS
       SET titulo = ?, descricao = ?, tipo = ?, prazo = ?, link_reuniao = ?, atualizado_em = ?
       WHERE id = ?`,
      [
        alteracao.titulo,
        alteracao.descricao,
        alteracao.tipo,
        alteracao.prazo ?? null,
        alteracao.linkReuniao ?? null,
        atualizadoEm,
        id
      ]
    );

    const result = await db.query(
      `SELECT id, titulo, descricao, tipo, origem, contato, prazo, link_reuniao, situacao, criado_em, atualizado_em
       FROM TBTAREFAS
       WHERE id = ?`,
      [id]
    );

    const row = result.values?.[0] as TarefaRow | undefined;
    if (!row) {
      throw new Error("tarefa_nao_encontrada");
    }

    return this.toTarefa(row);
  }

  async excluir(id: string): Promise<void> {
    const db = await this.getConnection();
    await db.run("DELETE FROM TBTAREFAS WHERE id = ?", [id]);
  }

  private async getConnection(): Promise<SQLiteDBConnection> {
    this.connection ??= this.openConnection();
    return this.connection;
  }

  private async openConnection(): Promise<SQLiteDBConnection> {
    const existing = await this.sqlite.isConnection(DATABASE_NAME, false);
    const db = existing.result
      ? await this.sqlite.retrieveConnection(DATABASE_NAME, false)
      : await this.sqlite.createConnection(DATABASE_NAME, false, "no-encryption", 1, false);

    await db.open();
    await db.execute(SCHEMA);
    await this.ensureColumns(db);
    return db;
  }

  private async ensureColumns(db: SQLiteDBConnection): Promise<void> {
    const result = await db.query("PRAGMA table_info(TBTAREFAS)");
    const columns = new Set((result.values ?? []).map((row) => String((row as Record<string, unknown>)["name"])));
    if (!columns.has("link_reuniao")) {
      await db.execute("ALTER TABLE TBTAREFAS ADD COLUMN link_reuniao TEXT");
    }
  }

  private toTarefa(row: TarefaRow): Tarefa {
    return {
      id: String(row["id"]),
      titulo: String(row["titulo"]),
      descricao: String(row["descricao"]),
      tipo: this.toTipo(row["tipo"]),
      origem: row["origem"] === "whatsapp" ? "whatsapp" : "manual",
      contato: row["contato"] ?? undefined,
      prazo: row["prazo"] ?? undefined,
      linkReuniao: row["link_reuniao"] ?? undefined,
      situacao: row["situacao"] === "concluida" ? "concluida" : "pendente",
      criadoEm: String(row["criado_em"]),
      atualizadoEm: String(row["atualizado_em"])
    };
  }

  private toTipo(tipo: string | null): TarefaTipo {
    if (tipo === "compromisso" || tipo === "lembrete" || tipo === "tarefa") {
      return tipo;
    }

    return "tarefa";
  }

  private createId(): string {
    return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }
}
