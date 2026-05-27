export type TarefaSituacao = "pendente" | "concluida";

export type TarefaTipo = "tarefa" | "compromisso" | "lembrete";

export interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  tipo: TarefaTipo;
  origem: "manual" | "whatsapp";
  contato?: string;
  prazo?: string;
  linkReuniao?: string;
  situacao: TarefaSituacao;
  criadoEm: string;
  atualizadoEm: string;
}

export interface TarefaRascunho {
  titulo: string;
  descricao: string;
  tipo: TarefaTipo;
  origem: Tarefa["origem"];
  contato?: string;
  prazo?: string;
  linkReuniao?: string;
}

export interface TarefaAtualizacao {
  titulo: string;
  descricao: string;
  tipo: TarefaTipo;
  prazo?: string;
  linkReuniao?: string;
}
