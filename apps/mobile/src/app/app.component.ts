import { CommonModule, DatePipe } from "@angular/common";
import { Component, HostBinding, computed, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Tarefa, TarefaTipo } from "./tarefas.model";
import { TarefasService } from "./tarefas.service";

const tipoLabels: Record<TarefaTipo, string> = {
  tarefa: "Tarefa",
  compromisso: "Compromisso",
  lembrete: "Lembrete"
};

type PainelTipo = TarefaTipo | "concluida";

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
  private readonly themeStorageKey = "agendador-tarefas-theme";

  protected readonly tarefas = signal<Tarefa[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly theme = signal<"light" | "dark">("light");
  protected readonly selectedPanel = signal<PainelTipo>("tarefa");
  protected readonly tipoLabels = tipoLabels;
  protected readonly tarefasPendentesCount = computed(() => this.countPendentes("tarefa"));
  protected readonly compromissosPendentesCount = computed(() => this.countPendentes("compromisso"));
  protected readonly lembretesPendentesCount = computed(() => this.countPendentes("lembrete"));
  protected readonly concluidasCount = computed(() => this.tarefas().filter((item) => item.situacao === "concluida").length);
  protected readonly selectedPanelTitle = computed(() => this.selectedPanel() === "concluida" ? "Concluidos" : tipoLabels[this.selectedPanel() as TarefaTipo]);
  protected readonly visibleTarefas = computed(() => {
    const panel = this.selectedPanel();
    const items = panel === "concluida"
      ? this.tarefas().filter((item) => item.situacao === "concluida")
      : this.tarefas().filter((item) => item.situacao === "pendente" && item.tipo === panel);

    return this.sortTarefas(items);
  });

  protected readonly form = this.formBuilder.nonNullable.group({
    titulo: ["", [Validators.required, Validators.minLength(3)]],
    descricao: ["", [Validators.required, Validators.minLength(3)]],
    tipo: ["tarefa" as TarefaTipo, Validators.required],
    prazoLocal: [""],
    linkReuniao: [""]
  });

  constructor() {
    this.loadTheme();
    this.loadTarefas();
  }

  @HostBinding("attr.data-theme")
  get hostTheme() {
    return this.theme();
  }

  protected toggleTheme() {
    const nextTheme = this.theme() === "dark" ? "light" : "dark";
    this.theme.set(nextTheme);
    localStorage.setItem(this.themeStorageKey, nextTheme);
  }

  protected loadTarefas() {
    this.loading.set(true);
    this.error.set(null);

    this.tarefasService.list().subscribe({
      next: (tarefas) => {
        this.tarefas.set(this.sortTarefas(tarefas));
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

    const values = this.form.getRawValue();
    const prazo = values.prazoLocal ? new Date(values.prazoLocal).toISOString() : undefined;
    const linkReuniao = values.linkReuniao.trim() || undefined;

    this.tarefasService.create({
      titulo: values.titulo,
      descricao: values.descricao,
      tipo: values.tipo,
      origem: "manual",
      prazo,
      linkReuniao
    }).subscribe({
      next: (tarefa) => {
        this.tarefas.update((items) => this.sortTarefas([tarefa, ...items]));
        this.selectedPanel.set(tarefa.tipo);
        this.form.reset({
          titulo: "",
          descricao: "",
          tipo: "tarefa",
          prazoLocal: "",
          linkReuniao: ""
        });
      },
      error: () => this.error.set("Nao foi possivel criar a tarefa.")
    });
  }

  protected complete(tarefa: Tarefa) {
    this.tarefasService.complete(tarefa.id).subscribe({
      next: (updated) => {
        this.tarefas.update((items) => this.sortTarefas(items.map((item) => item.id === updated.id ? updated : item)));
        this.selectedPanel.set("concluida");
      },
      error: () => this.error.set("Nao foi possivel concluir a tarefa.")
    });
  }

  protected selectPanel(panel: PainelTipo) {
    this.selectedPanel.set(panel);
  }

  private loadTheme() {
    const savedTheme = localStorage.getItem(this.themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") {
      this.theme.set(savedTheme);
      return;
    }

    const prefersDark = globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    this.theme.set(prefersDark ? "dark" : "light");
  }

  private countPendentes(tipo: TarefaTipo): number {
    return this.tarefas().filter((item) => item.situacao === "pendente" && item.tipo === tipo).length;
  }

  private sortTarefas(tarefas: Tarefa[]): Tarefa[] {
    return [...tarefas].sort((a, b) => {
      if (a.situacao !== b.situacao) {
        return a.situacao === "pendente" ? -1 : 1;
      }

      const aDate = a.prazo ?? a.criadoEm;
      const bDate = b.prazo ?? b.criadoEm;
      return bDate.localeCompare(aDate);
    });
  }
}
