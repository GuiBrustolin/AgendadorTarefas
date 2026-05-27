import cors from "@fastify/cors";
import Fastify from "fastify";
import { createTarefaStore } from "../repositories/create-tarefa-store.js";
import { TarefaAgent } from "../services/tarefa-agent.js";
import { atualizarTarefaSchema, criarTarefaSchema, whatsappWebhookSchema } from "./schemas.js";

interface ServerOptions {
  logger?: boolean;
}

export async function buildServer(options: ServerOptions = {}) {
  const server = Fastify({ logger: options.logger ?? true });
  const tarefas = await createTarefaStore();
  const agent = new TarefaAgent();

  server.register(cors, {
    origin: true
  });

  server.get("/health", async () => ({
    status: "ok",
    service: "agendador-tarefas-api"
  }));

  server.get("/tarefas", async () => tarefas.listar());

  server.post("/tarefas", async (request, reply) => {
    const parsed = criarTarefaSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "tarefa_invalida", issues: parsed.error.issues });
    }

    return tarefas.criar(parsed.data);
  });

  server.patch<{ Params: { id: string } }>("/tarefas/:id/concluir", async (request, reply) => {
    const tarefa = await tarefas.concluir(request.params.id);
    if (!tarefa) {
      return reply.status(404).send({ error: "tarefa_nao_encontrada" });
    }

    return tarefa;
  });

  server.patch<{ Params: { id: string } }>("/tarefas/:id", async (request, reply) => {
    const parsed = atualizarTarefaSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "tarefa_invalida", issues: parsed.error.issues });
    }

    const tarefa = await tarefas.atualizar(request.params.id, parsed.data);
    if (!tarefa) {
      return reply.status(404).send({ error: "tarefa_nao_encontrada" });
    }

    return tarefa;
  });

  server.delete<{ Params: { id: string } }>("/tarefas/:id", async (request, reply) => {
    const deleted = await tarefas.excluir(request.params.id);
    if (!deleted) {
      return reply.status(404).send({ error: "tarefa_nao_encontrada" });
    }

    return reply.status(204).send();
  });

  server.post("/webhooks/whatsapp", async (request, reply) => {
    const expectedToken = process.env.WHATSAPP_WEBHOOK_TOKEN;
    const receivedToken = request.headers["x-webhook-token"];

    if (expectedToken && receivedToken !== expectedToken) {
      return reply.status(401).send({ error: "invalid_webhook_token" });
    }

    const parsed = whatsappWebhookSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "invalid_whatsapp_payload", issues: parsed.error.issues });
    }

    const draft = await agent.parse({
      text: parsed.data.text,
      origem: "whatsapp",
      contato: parsed.data.from
    });

    const tarefa = await tarefas.criar(draft);

    return reply.status(201).send({
      tarefa,
      reply: `Anotado: ${tarefa.titulo}`
    });
  });

  return server;
}
