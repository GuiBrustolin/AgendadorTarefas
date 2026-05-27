import { z } from "zod";

export const criarTarefaSchema = z.object({
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  tipo: z.enum(["tarefa", "compromisso", "lembrete"]).default("tarefa"),
  origem: z.enum(["manual", "whatsapp"]).default("manual"),
  contato: z.string().optional(),
  prazo: z.string().datetime().optional(),
  linkReuniao: z.string().url().optional()
});

export const atualizarTarefaSchema = z.object({
  titulo: z.string().min(1),
  descricao: z.string().min(1),
  tipo: z.enum(["tarefa", "compromisso", "lembrete"]),
  prazo: z.string().datetime().optional(),
  linkReuniao: z.string().url().optional()
});

export const whatsappWebhookSchema = z.object({
  from: z.string().min(1),
  text: z.string().min(1)
});
