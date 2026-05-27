# Agendador de Tarefas

Aplicativo Android/APK para organizar tarefas, compromissos e lembretes. O app usa SQLite local no celular para funcionar bem offline, com uma API opcional para desenvolvimento, integracoes e sincronizacao futura.

## Stack

- Node.js 24 LTS para a API.
- Angular 21 para o app mobile web.
- Capacitor 8 para empacotar o Angular como APK Android.
- Fastify para API HTTP leve.
- SQLite local no Android via Capacitor.
- PostgreSQL 17 como banco opcional de backend/sincronizacao.
- TypeScript em todo o projeto.

## Como rodar

Instale Node.js 24 LTS e npm 11+ ou use o Node portatil em `tools/`.

```bash
npm install
npm run dev:api
npm run dev:mobile
```

Para usar PostgreSQL local:

```bash
npm run db:up
```

A API cria as tabelas necessarias automaticamente quando `DATABASE_URL` estiver configurada. Sem `DATABASE_URL`, ela usa memoria para desenvolvimento rapido.

## Banco de dados

As tabelas e colunas foram definidas em portugues do Brasil:

- `TBUSUARIOS`: dados basicos do usuario.
- `TBTAREFAS`: tarefas, compromissos e lembretes.

Colunas principais de `TBTAREFAS`: `titulo`, `descricao`, `tipo`, `origem`, `contato`, `prazo`, `link_reuniao`, `situacao`, `criado_em`, `atualizado_em`.

No APK Android, o banco principal e SQLite local. O schema espelhado fica em [db/mobile/schema.sql](db/mobile/schema.sql).

## App mobile

O app exibe quatro paineis principais: `Tarefas`, `Compromissos`, `Lembretes` e `Concluidos`. A lista do painel selecionado aparece logo abaixo dos paineis.

A criacao de tarefa acontece pelo botao flutuante `+`, que abre um modal. O mesmo modal e usado para alterar tarefas pendentes.

Nos paineis de itens pendentes, arrastar um card para a esquerda revela as acoes `Alterar` e `Excluir`. A exclusao usa uma confirmacao propria em portugues do Brasil. No painel `Concluidos`, os cards sao somente leitura.

O seletor de data e hora e proprio do app, em portugues do Brasil, para evitar textos em ingles do seletor nativo do Android/WebView.

## Endpoints

- `GET /health`
- `GET /tarefas`
- `POST /tarefas`
- `PATCH /tarefas/:id`
- `PATCH /tarefas/:id/concluir`
- `DELETE /tarefas/:id`
- `POST /webhooks/whatsapp`

Enquanto o provedor real de WhatsApp nao estiver definido, o webhook aceita um formato simples:

```json
{
  "from": "+5511999999999",
  "text": "me lembrar de revisar a agenda amanha 9h"
}
```

Use o header `x-webhook-token` com o valor de `WHATSAPP_WEBHOOK_TOKEN`.

## Android

Para gerar/sincronizar o projeto Android:

```bash
npm run android:sync
npm run android:open
```

Para compilar APK localmente com Gradle, a maquina tambem precisa de JDK 21 e Android SDK configurado em `ANDROID_HOME` ou em `apps/mobile/android/local.properties`.

O APK debug fica em:

```text
apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

## Continuidade com Codex/Nexo

Em outra maquina, depois de clonar o repositorio, peca para o Codex/Nexo ler:

- [AGENTS.md](AGENTS.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/mobile-database.md](docs/mobile-database.md)
- [README.md](README.md)

Esses arquivos guardam o contexto principal do projeto, decisoes tecnicas, padroes de banco e estado atual.

O `AGENTS.md` registra a regra de manter essa memoria sempre atualizada junto com mudancas relevantes de codigo, banco, build ou produto.
