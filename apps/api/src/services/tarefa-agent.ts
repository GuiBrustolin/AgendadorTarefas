import type { TarefaRascunho, TarefaTipo } from "../domain/tarefa.js";

interface AgentInput {
  text: string;
  origem: TarefaRascunho["origem"];
  contato?: string;
}

export class TarefaAgent {
  async parse(input: AgentInput): Promise<TarefaRascunho> {
    const rascunhoComIa = await this.tryAiParse(input);
    if (rascunhoComIa) {
      return rascunhoComIa;
    }

    return this.parseLocally(input);
  }

  private async tryAiParse(input: AgentInput): Promise<TarefaRascunho | undefined> {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = process.env.AI_MODEL;

    if (!apiKey || !model) {
      return undefined;
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "authorization": `Bearer ${apiKey}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: "system",
            content:
              "Transforme mensagens curtas de WhatsApp em JSON de tarefa ou agenda. Responda apenas JSON valido com titulo, descricao, tipo e prazo opcional ISO-8601. tipo deve ser tarefa, compromisso ou lembrete."
          },
          {
            role: "user",
            content: input.text
          }
        ]
      })
    });

    if (!response.ok) {
      return undefined;
    }

    const payload = await response.json() as unknown;
    const outputText = this.extractOutputText(payload);
    if (!outputText) {
      return undefined;
    }

    try {
      const parsed = JSON.parse(outputText) as Partial<TarefaRascunho>;
      return {
        titulo: String(parsed.titulo ?? input.text),
        descricao: String(parsed.descricao ?? input.text),
        tipo: this.normalizeTipo(parsed.tipo),
        prazo: typeof parsed.prazo === "string" ? parsed.prazo : undefined,
        origem: input.origem,
        contato: input.contato
      };
    } catch {
      return undefined;
    }
  }

  private parseLocally(input: AgentInput): TarefaRascunho {
    const normalized = input.text.trim();
    const lower = normalized.toLowerCase();
    const tipo = this.detectTipo(lower);
    const titulo = this.createTitulo(normalized, tipo);

    return {
      titulo,
      descricao: normalized,
      tipo,
      origem: input.origem,
      contato: input.contato
    };
  }

  private extractOutputText(payload: unknown): string | undefined {
    if (!payload || typeof payload !== "object") {
      return undefined;
    }

    if ("output_text" in payload && typeof payload.output_text === "string") {
      return payload.output_text;
    }

    const output = "output" in payload && Array.isArray(payload.output) ? payload.output : [];
    for (const item of output) {
      if (!item || typeof item !== "object" || !("content" in item) || !Array.isArray(item.content)) {
        continue;
      }

      for (const content of item.content) {
        if (content && typeof content === "object" && "text" in content && typeof content.text === "string") {
          return content.text;
        }
      }
    }

    return undefined;
  }

  private detectTipo(text: string): TarefaTipo {
    if (text.includes("reuniao") || text.includes("reunião") || text.includes("consulta")) {
      return "compromisso";
    }

    if (text.includes("lembrar") || text.includes("lembrete")) {
      return "lembrete";
    }

    return "tarefa";
  }

  private normalizeTipo(tipo: unknown): TarefaTipo {
    if (tipo === "tarefa" || tipo === "compromisso" || tipo === "lembrete") {
      return tipo;
    }

    return "tarefa";
  }

  private createTitulo(text: string, tipo: TarefaTipo): string {
    const cleanText = text.replace(/^me lembrar( para)?/i, "").trim();
    const fallback = cleanText || text;

    if (tipo === "compromisso") {
      return `Compromisso: ${fallback}`;
    }

    if (tipo === "lembrete") {
      return `Lembrete: ${fallback}`;
    }

    return fallback[0]?.toUpperCase() + fallback.slice(1);
  }
}
