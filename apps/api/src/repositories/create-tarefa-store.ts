import { createDatabase } from "../db/database.js";
import { PostgresTarefaRepository } from "./postgres-tarefa-repository.js";
import { TarefaRepository } from "./tarefa-repository.js";
import type { TarefaStore } from "./tarefa-store.js";

export async function createTarefaStore(): Promise<TarefaStore> {
  const sql = createDatabase();

  if (!sql) {
    return new TarefaRepository();
  }

  const repository = new PostgresTarefaRepository(sql);
  await repository.init();

  return repository;
}
