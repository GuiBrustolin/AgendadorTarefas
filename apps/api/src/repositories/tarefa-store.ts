import type { Tarefa, TarefaRascunho } from "../domain/tarefa.js";

export interface TarefaStore {
  listar(): Promise<Tarefa[]>;
  criar(rascunho: TarefaRascunho): Promise<Tarefa>;
  concluir(id: string): Promise<Tarefa | undefined>;
}
