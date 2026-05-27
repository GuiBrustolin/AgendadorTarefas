import type { Tarefa, TarefaAtualizacao, TarefaRascunho } from "../domain/tarefa.js";

export interface TarefaStore {
  listar(): Promise<Tarefa[]>;
  criar(rascunho: TarefaRascunho): Promise<Tarefa>;
  concluir(id: string): Promise<Tarefa | undefined>;
  atualizar(id: string, alteracao: TarefaAtualizacao): Promise<Tarefa | undefined>;
  excluir(id: string): Promise<boolean>;
}
