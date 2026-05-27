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

const meses = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro"
];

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
  protected readonly isComposerOpen = signal(false);
  protected readonly editingTarefa = signal<Tarefa | null>(null);
  protected readonly openedActionId = signal<string | null>(null);
  protected readonly deleteCandidate = signal<Tarefa | null>(null);
  protected readonly isPrazoPickerOpen = signal(false);
  protected readonly prazoLabel = signal("Sem data definida");
  protected readonly meses = meses;
  protected readonly dias = Array.from({ length: 31 }, (_, index) => index + 1);
  protected readonly anos = Array.from({ length: 6 }, (_, index) => new Date().getFullYear() + index);
  protected readonly horas = Array.from({ length: 24 }, (_, index) => index);
  protected readonly minutos = Array.from({ length: 12 }, (_, index) => index * 5);
  protected readonly prazoDia = signal(new Date().getDate());
  protected readonly prazoMes = signal(new Date().getMonth() + 1);
  protected readonly prazoAno = signal(new Date().getFullYear());
  protected readonly prazoHora = signal(9);
  protected readonly prazoMinuto = signal(0);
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
  protected readonly composerTitle = computed(() => this.editingTarefa() ? "Alterar tarefa" : "Nova tarefa");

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
    const editing = this.editingTarefa();

    if (editing) {
      this.tarefasService.update(editing.id, {
        titulo: values.titulo,
        descricao: values.descricao,
        tipo: values.tipo,
        prazo,
        linkReuniao
      }).subscribe({
        next: (updated) => {
          this.tarefas.update((items) => this.sortTarefas(items.map((item) => item.id === updated.id ? updated : item)));
          this.selectedPanel.set(updated.tipo);
          this.closeComposer();
          this.resetForm();
        },
        error: () => this.error.set("Nao foi possivel alterar a tarefa.")
      });
      return;
    }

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
        this.closeComposer();
        this.resetForm();
      },
      error: () => this.error.set("Nao foi possivel criar a tarefa.")
    });
  }

  protected openComposer() {
    this.error.set(null);
    this.resetForm();
    this.editingTarefa.set(null);
    this.openedActionId.set(null);
    this.isComposerOpen.set(true);
  }

  protected openEditComposer(tarefa: Tarefa) {
    this.error.set(null);
    this.openedActionId.set(null);
    this.editingTarefa.set(tarefa);
    this.form.reset({
      titulo: tarefa.titulo,
      descricao: tarefa.descricao,
      tipo: tarefa.tipo,
      prazoLocal: this.toPrazoLocal(tarefa.prazo),
      linkReuniao: tarefa.linkReuniao ?? ""
    });
    this.prazoLabel.set(tarefa.prazo ? this.formatPrazoLabel(new Date(tarefa.prazo)) : "Sem data definida");
    this.isPrazoPickerOpen.set(false);
    this.isComposerOpen.set(true);
  }

  protected closeComposer() {
    this.isComposerOpen.set(false);
    this.isPrazoPickerOpen.set(false);
  }

  protected openPrazoPicker() {
    this.syncPrazoDraft();
    this.isPrazoPickerOpen.set(!this.isPrazoPickerOpen());
  }

  protected setPrazoDia(value: string) {
    this.prazoDia.set(Number(value));
  }

  protected setPrazoMes(value: string) {
    this.prazoMes.set(Number(value));
  }

  protected setPrazoAno(value: string) {
    this.prazoAno.set(Number(value));
  }

  protected setPrazoHora(value: string) {
    this.prazoHora.set(Number(value));
  }

  protected setPrazoMinuto(value: string) {
    this.prazoMinuto.set(Number(value));
  }

  protected applyPrazo() {
    const ultimoDia = new Date(this.prazoAno(), this.prazoMes(), 0).getDate();
    const dia = Math.min(this.prazoDia(), ultimoDia);
    const prazoLocal = `${this.prazoAno()}-${this.pad(this.prazoMes())}-${this.pad(dia)}T${this.pad(this.prazoHora())}:${this.pad(this.prazoMinuto())}`;

    this.form.controls.prazoLocal.setValue(prazoLocal);
    this.prazoDia.set(dia);
    this.prazoLabel.set(this.formatPrazoLabel(new Date(prazoLocal)));
    this.isPrazoPickerOpen.set(false);
  }

  protected clearPrazo() {
    this.form.controls.prazoLocal.setValue("");
    this.prazoLabel.set("Sem data definida");
    this.isPrazoPickerOpen.set(false);
  }

  protected complete(tarefa: Tarefa) {
    this.openedActionId.set(null);
    this.tarefasService.complete(tarefa.id).subscribe({
      next: (updated) => {
        this.tarefas.update((items) => this.sortTarefas(items.map((item) => item.id === updated.id ? updated : item)));
        this.selectedPanel.set("concluida");
      },
      error: () => this.error.set("Nao foi possivel concluir a tarefa.")
    });
  }

  protected selectPanel(panel: PainelTipo) {
    this.openedActionId.set(null);
    this.selectedPanel.set(panel);
  }

  protected revealActions(tarefa: Tarefa) {
    if (tarefa.situacao === "concluida") {
      return;
    }

    this.openedActionId.set(this.openedActionId() === tarefa.id ? null : tarefa.id);
  }

  protected closeActions() {
    this.openedActionId.set(null);
  }

  protected onCardPointerStart(event: PointerEvent, tarefa: Tarefa) {
    if (tarefa.situacao === "concluida") {
      this.swipeStartX = null;
      this.swipeStartY = null;
      return;
    }

    this.swipeStartX = event.clientX;
    this.swipeStartY = event.clientY;
  }

  protected onCardPointerEnd(event: PointerEvent, tarefa: Tarefa) {
    if (tarefa.situacao === "concluida") {
      return;
    }

    if (this.swipeStartX === null || this.swipeStartY === null) {
      return;
    }

    const deltaX = event.clientX - this.swipeStartX;
    const deltaY = event.clientY - this.swipeStartY;
    this.swipeStartX = null;
    this.swipeStartY = null;

    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      return;
    }

    if (deltaX < -48) {
      this.openedActionId.set(tarefa.id);
      return;
    }

    if (deltaX > 32) {
      this.openedActionId.set(null);
    }
  }

  protected deleteTarefa(tarefa: Tarefa) {
    this.deleteCandidate.set(tarefa);
    this.openedActionId.set(null);
  }

  protected cancelDelete() {
    this.deleteCandidate.set(null);
  }

  protected confirmDelete() {
    const tarefa = this.deleteCandidate();
    if (!tarefa) {
      return;
    }

    this.tarefasService.delete(tarefa.id).subscribe({
      next: () => {
        this.tarefas.update((items) => items.filter((item) => item.id !== tarefa.id));
        this.deleteCandidate.set(null);
      },
      error: () => this.error.set("Nao foi possivel excluir a tarefa.")
    });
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

  private resetForm() {
    this.form.reset({
      titulo: "",
      descricao: "",
      tipo: "tarefa",
      prazoLocal: "",
      linkReuniao: ""
    });
    this.editingTarefa.set(null);
    this.prazoLabel.set("Sem data definida");
    this.isPrazoPickerOpen.set(false);
  }

  private syncPrazoDraft() {
    const value = this.form.controls.prazoLocal.value;
    const date = value ? new Date(value) : new Date();

    this.prazoDia.set(date.getDate());
    this.prazoMes.set(date.getMonth() + 1);
    this.prazoAno.set(date.getFullYear());
    this.prazoHora.set(value ? date.getHours() : 9);
    this.prazoMinuto.set(value ? Math.min(55, Math.round(date.getMinutes() / 5) * 5) : 0);
  }

  protected pad(value: number): string {
    return value.toString().padStart(2, "0");
  }

  private formatPrazoLabel(date: Date): string {
    return `${date.getDate()} de ${meses[date.getMonth()]} de ${date.getFullYear()} às ${this.pad(date.getHours())}:${this.pad(date.getMinutes())}`;
  }

  private toPrazoLocal(prazo: string | undefined): string {
    if (!prazo) {
      return "";
    }

    const date = new Date(prazo);
    return `${date.getFullYear()}-${this.pad(date.getMonth() + 1)}-${this.pad(date.getDate())}T${this.pad(date.getHours())}:${this.pad(date.getMinutes())}`;
  }

  private swipeStartX: number | null = null;
  private swipeStartY: number | null = null;
}
