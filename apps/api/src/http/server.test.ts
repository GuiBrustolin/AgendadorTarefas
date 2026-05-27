import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import type { FastifyInstance } from "fastify";
import { buildServer } from "./server.js";

describe("tarefa API", () => {
  let server: FastifyInstance;

  beforeEach(async () => {
    delete process.env.DATABASE_URL;
    process.env.WHATSAPP_WEBHOOK_TOKEN = "test-token";
    server = await buildServer({ logger: false });
  });

  afterEach(async () => {
    await server.close();
    delete process.env.WHATSAPP_WEBHOOK_TOKEN;
  });

  it("returns health status", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/health"
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), {
      status: "ok",
      service: "agendador-tarefas-api"
    });
  });

  it("creates and lists a manual task", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/tarefas",
      payload: {
        titulo: "Atualizar cadastro",
        descricao: "Validar contrato e retorno",
        tipo: "tarefa",
        origem: "manual"
      }
    });

    assert.equal(createResponse.statusCode, 200);
    assert.equal(createResponse.json().titulo, "Atualizar cadastro");

    const listResponse = await server.inject({
      method: "GET",
      url: "/tarefas"
    });

    assert.equal(listResponse.statusCode, 200);
    assert.equal(listResponse.json().length, 1);
    assert.equal(listResponse.json()[0].tipo, "tarefa");
  });

  it("rejects WhatsApp webhook calls with invalid token", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/webhooks/whatsapp",
      headers: {
        "x-webhook-token": "wrong-token"
      },
      payload: {
        from: "+5511999999999",
        text: "me lembrar de alterar script Y"
      }
    });

    assert.equal(response.statusCode, 401);
    assert.equal(response.json().error, "invalid_webhook_token");
  });

  it("creates a task from WhatsApp text", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/webhooks/whatsapp",
      headers: {
        "x-webhook-token": "test-token"
      },
      payload: {
        from: "+5511999999999",
        text: "me lembrar de alterar script Y"
      }
    });

    const body = response.json();
    assert.equal(response.statusCode, 201);
    assert.equal(body.tarefa.tipo, "lembrete");
    assert.equal(body.tarefa.origem, "whatsapp");
    assert.equal(body.tarefa.contato, "+5511999999999");
    assert.equal(body.reply, "Anotado: Lembrete: de alterar script Y");
  });

  it("marks a task as done", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/tarefas",
      payload: {
        titulo: "Conferir agenda",
        descricao: "Conferir reunioes do dia",
        tipo: "tarefa",
        origem: "manual"
      }
    });

    const tarefa = createResponse.json();
    const completeResponse = await server.inject({
      method: "PATCH",
      url: `/tarefas/${tarefa.id}/concluir`
    });

    assert.equal(completeResponse.statusCode, 200);
    assert.equal(completeResponse.json().situacao, "concluida");
  });

  it("updates a task", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/tarefas",
      payload: {
        titulo: "Revisar agenda",
        descricao: "Agenda antiga",
        tipo: "tarefa",
        origem: "manual"
      }
    });

    const tarefa = createResponse.json();
    const updateResponse = await server.inject({
      method: "PATCH",
      url: `/tarefas/${tarefa.id}`,
      payload: {
        titulo: "Revisar agenda atualizada",
        descricao: "Agenda nova",
        tipo: "compromisso"
      }
    });

    assert.equal(updateResponse.statusCode, 200);
    assert.equal(updateResponse.json().titulo, "Revisar agenda atualizada");
    assert.equal(updateResponse.json().tipo, "compromisso");
  });

  it("deletes a task", async () => {
    const createResponse = await server.inject({
      method: "POST",
      url: "/tarefas",
      payload: {
        titulo: "Excluir depois",
        descricao: "Item temporario",
        tipo: "tarefa",
        origem: "manual"
      }
    });

    const tarefa = createResponse.json();
    const deleteResponse = await server.inject({
      method: "DELETE",
      url: `/tarefas/${tarefa.id}`
    });

    assert.equal(deleteResponse.statusCode, 204);

    const listResponse = await server.inject({
      method: "GET",
      url: "/tarefas"
    });

    assert.equal(listResponse.json().length, 0);
  });
});
