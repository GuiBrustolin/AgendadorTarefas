import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Capacitor } from "@capacitor/core";
import { from } from "rxjs";
import { LocalTarefaDatabaseService } from "./local-tarefa-database.service";
import { Tarefa, TarefaAtualizacao, TarefaRascunho } from "./tarefas.model";

@Injectable({ providedIn: "root" })
export class TarefasService {
  private readonly http = inject(HttpClient);
  private readonly localDatabase = inject(LocalTarefaDatabaseService);
  private readonly apiBaseUrl = Capacitor.isNativePlatform()
    ? "http://10.0.2.2:3000"
    : "http://localhost:3000";

  list() {
    if (this.localDatabase.isEnabled()) {
      return from(this.localDatabase.listar());
    }

    return this.http.get<Tarefa[]>(`${this.apiBaseUrl}/tarefas`);
  }

  create(draft: TarefaRascunho) {
    if (this.localDatabase.isEnabled()) {
      return from(this.localDatabase.criar(draft));
    }

    return this.http.post<Tarefa>(`${this.apiBaseUrl}/tarefas`, draft);
  }

  complete(id: string) {
    if (this.localDatabase.isEnabled()) {
      return from(this.localDatabase.concluir(id));
    }

    return this.http.patch<Tarefa>(`${this.apiBaseUrl}/tarefas/${id}/concluir`, {});
  }

  update(id: string, changes: TarefaAtualizacao) {
    if (this.localDatabase.isEnabled()) {
      return from(this.localDatabase.atualizar(id, changes));
    }

    return this.http.patch<Tarefa>(`${this.apiBaseUrl}/tarefas/${id}`, changes);
  }

  delete(id: string) {
    if (this.localDatabase.isEnabled()) {
      return from(this.localDatabase.excluir(id));
    }

    return this.http.delete<void>(`${this.apiBaseUrl}/tarefas/${id}`);
  }
}
