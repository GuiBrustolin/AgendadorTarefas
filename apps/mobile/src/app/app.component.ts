import { CommonModule, DatePipe } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Tarefa, TarefaTipo } from "./tarefas.model";
import { TarefasService } from "./tarefas.service";

const tipoLabels: Record<TarefaTipo, string> = {
  tarefa: "Tarefa",
  compromisso: "Compromisso",
  lembrete: "Lembrete"
};

@Component({
  selector: "app-root",
  standalone: true,
  imports: [CommonModule, DatePipe, ReactiveFormsModule],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css"
})
export class AppComponent {
  private readonly tarefasService = inject(TarefasService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly tarefas = signal<Tarefa[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly tipoLabels = tipoLabels;
  protected readonly pendentesCount = computed(() => this.tarefas().filter((item) => item.situacao === "pendente").length);
  protected readonly compromissosCount = computed(() => this.tarefas().filter((item) => item.tipo === "compromisso").length);
  protected readonly concluidasCount = computed(() => this.tarefas().filter((item) => item.situacao === "concluida").length);

  protected readonly form = this.formBuilder.nonNullable.group({
    titulo: ["", [Validators.required, Validators.minLength(3)]],
    descricao: ["", [Validators.required, Validators.minLength(3)]],
    tipo: ["tarefa" as TarefaTipo, Validators.required]
  });

  constructor() {
    this.loadTarefas();
  }

  protected loadTarefas() {
    this.loading.set(true);
    this.error.set(null);

    this.tarefasService.list().subscribe({
      next: (tarefas) => {
        this.tarefas.set(tarefas);
        this.loading.set(false);
      },
      error: () => {
        this.error.set("Nao foi possivel carregar as tarefas.");
        this.loading.set(false);
      }
    });
  }

  protected createTarefa() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.tarefasService.create({ ...this.form.getRawValue(), origem: "manual" }).subscribe({
      next: (tarefa) => {
        this.tarefas.update((items) => [tarefa, ...items]);
        this.form.reset({
          titulo: "",
          descricao: "",
          tipo: "tarefa"
        });
      },
      error: () => this.error.set("Nao foi possivel criar a tarefa.")
    });
  }

  protected complete(tarefa: Tarefa) {
    this.tarefasService.complete(tarefa.id).subscribe({
      next: (updated) => {
        this.tarefas.update((items) => items.map((item) => item.id === updated.id ? updated : item));
      },
      error: () => this.error.set("Nao foi possivel concluir a tarefa.")
    });
  }
}
