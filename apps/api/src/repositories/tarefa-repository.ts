import { randomUUID } from "node:crypto";
import type { Tarefa, TarefaAtualizacao, TarefaRascunho } from "../domain/tarefa.js";
import type { TarefaStore } from "./tarefa-store.js";

export class TarefaRepository implements TarefaStore {
  private readonly tarefas = new Map<string, Tarefa>();

  async listar(): Promise<Tarefa[]> {
    return [...this.tarefas.values()].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async criar(rascunho: TarefaRascunho): Promise<Tarefa> {
    const now = new Date().toISOString();
    const tarefa: Tarefa = {
      id: randomUUID(),
      ...rascunho,
      situacao: "pendente",
      criadoEm: now,
      atualizadoEm: now
    };

    this.tarefas.set(tarefa.id, tarefa);
    return tarefa;
  }

  async concluir(id: string): Promise<Tarefa | undefined> {
    const tarefa = this.tarefas.get(id);
    if (!tarefa) {
      return undefined;
    }

    const updated: Tarefa = {
      ...tarefa,
      situacao: "concluida",
      atualizadoEm: new Date().toISOString()
    };

    this.tarefas.set(id, updated);
    return updated;
  }

  async atualizar(id: string, alteracao: TarefaAtualizacao): Promise<Tarefa | undefined> {
    const tarefa = this.tarefas.get(id);
    if (!tarefa) {
      return undefined;
    }

    const updated: Tarefa = {
      ...tarefa,
      ...alteracao,
      atualizadoEm: new Date().toISOString()
    };

    this.tarefas.set(id, updated);
    return updated;
  }

  async excluir(id: string): Promise<boolean> {
    return this.tarefas.delete(id);
  }
}
