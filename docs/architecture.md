# Memoria do Projeto AgendadorTarefas

Este arquivo deve ser lido no inicio de uma nova sessao do Codex/Nexo em outra maquina. Ele resume as decisoes, padroes, estado atual e proximos passos para continuar o projeto sem depender do historico da conversa anterior.

Regra permanente: sempre que houver mudanca relevante no projeto, atualizar este arquivo e os documentos relacionados antes de commitar. Essa regra tambem esta registrada em [AGENTS.md](../AGENTS.md), para que o Codex/Nexo siga automaticamente em qualquer maquina.

## Identidade e contexto

- Usuario principal: Guilherme.
- Assistente no projeto: Nexo.
- Repositorio GitHub: `GuiBrustolin/AgendadorTarefas`.
- Objetivo do produto: aplicativo Android para organizar tarefas, compromissos e lembretes, com foco em uso simples, offline e futuro apoio de IA/WhatsApp.
- Primeiro alvo: APK Android funcional para teste no celular.
- Interface: deve ser moderna, objetiva, com tema claro/escuro, paineis clicaveis e sem informacoes tecnicas desnecessarias na tela.

## Componentes

- `apps/mobile`: aplicativo Angular empacotado com Capacitor para gerar APK Android.
- `apps/api`: API Node.js/Fastify que cria tarefas e expoe dados ao app.
- `TarefaAgent`: camada de IA. Hoje tenta usar um provedor via `OPENAI_API_KEY` e `AI_MODEL`; se nao houver configuracao, usa regras locais simples.
- `POST /webhooks/whatsapp`: ponto de entrada para mensagens vindas do WhatsApp.
- `SQLite Android`: fonte local de verdade dentro do APK.
- `PostgreSQL`: opcional no backend para sincronizacao, backup e painel administrativo.

## Estado atual do app

- O app mobile tem tema claro/escuro salvo em `localStorage`.
- A tela inicial tem quatro paineis clicaveis:
  - `Tarefas`: mostra somente tarefas pendentes.
  - `Compromissos`: mostra somente compromissos pendentes.
  - `Lembretes`: mostra somente lembretes pendentes.
  - `Concluidos`: mostra todos os itens concluidos.
- A lista do painel selecionado aparece logo abaixo dos paineis de controle.
- A criacao manual de itens fica em um modal aberto pelo botao flutuante `+`, para nao empurrar a lista para baixo na tela inicial.
- Os cards de tarefas podem ser arrastados para a esquerda para revelar as acoes `Alterar` e `Excluir`, exibidas uma abaixo da outra.
- A acao `Alterar` reutiliza o modal de tarefa preenchido com os dados atuais. A acao `Excluir` abre uma confirmacao propria em portugues do Brasil antes de remover o item do SQLite local ou da API usada no navegador.
- No painel `Concluidos`, os cards sao somente leitura e nao exibem as acoes `Alterar` e `Excluir`.
- Ao concluir um item, ele sai do painel pendente e passa para `Concluidos`.
- O formulario cria item manual com:
  - titulo;
  - descricao;
  - tipo: `tarefa`, `compromisso` ou `lembrete`;
  - data e hora opcional (`prazo`);
  - link de reuniao opcional (`linkReuniao` no TypeScript e `link_reuniao` no banco).
- A escolha de data e hora no mobile usa um seletor proprio em portugues do Brasil, evitando textos em ingles do seletor nativo do Android/WebView.
- O app abre links de reuniao salvos com `target="_blank"`.
- O selo tecnico `API + SQLite` foi removido da interface porque nao e informacao relevante para o usuario final.

## Fluxo mobile/API

- Em plataforma nativa (`Capacitor.isNativePlatform()`), o app usa SQLite local via `LocalTarefaDatabaseService`.
- No navegador durante desenvolvimento, o app usa a API HTTP:
  - `http://localhost:3000` no browser;
  - `http://10.0.2.2:3000` quando nativo/emulador.
- A API usa PostgreSQL se `DATABASE_URL` estiver configurada.
- Sem `DATABASE_URL`, a API usa memoria para desenvolvimento rapido.

## Entrada via WhatsApp

O MVP usa um payload neutro para nao acoplar cedo demais a um gateway:

```json
{
  "from": "+5511999999999",
  "text": "me lembrar de revisar a agenda"
}
```

Quando o provedor for escolhido, crie um adaptador que traduza o payload real para esse formato interno. Isso preserva o agente e o restante da API.

## Banco de dados

No Android, o banco precisa rodar dentro do app. Por isso o app usa SQLite local via Capacitor. O schema mobile fica em [db/mobile/schema.sql](../db/mobile/schema.sql).

A tabela `TBTAREFAS` guarda:

- `tipo`: `tarefa`, `compromisso` ou `lembrete`.
- `origem`: `manual` ou `whatsapp`.
- `contato`: telefone ou identificador do contato de WhatsApp.
- `situacao`: `pendente` ou `concluida`.
- `prazo`: data futura quando a IA conseguir extrair essa informacao.
- `link_reuniao`: link externo de reuniao, como Google Meet, quando informado.

Com `DATABASE_URL` configurada, a API inicializa o schema PostgreSQL ao subir. Sem `DATABASE_URL`, ela usa memoria apenas para desenvolvimento rapido. Esse backend nao substitui o SQLite do Android; ele serve para integracoes e sincronizacao.

## Padrao de nomes SQL

Os objetos de banco seguem prefixos fixos:

- `TB` para tabelas, como `TBTAREFAS`.
- `TG` para triggers, como `TGTAREFAS_ATUALIZAR_DATA`.
- `PC` para procedures, como `PCGRAVATAREFAS`.
- `FN` para funcoes, como `FNTOTALTAREFASPENDENTES`.
- `VW` para views, como `VWTAREFASPENDENTES`.
- `IX` para indices, como `IXTBTAREFAS_SITUACAO_CRIADO_EM`.

No SQLite local do Android, procedures nao existem. Quando essa regra for necessaria, ela deve entrar no PostgreSQL do backend ou na camada de servico do app.

## Google Meet

O app ja aceita e salva um link de reuniao manualmente.

Para criar reunioes automaticamente no Google Meet, a integracao correta deve ser feita em uma etapa futura usando APIs Google com OAuth. A API oficial do Google Meet permite criar um `space`, mas exige autenticacao e escopo `https://www.googleapis.com/auth/meetings.space.created`. Outra opcao e criar eventos pelo Google Calendar API com `conferenceData`.

Nao implementar criacao automatica de Meet sem antes definir:

- fluxo de login Google/OAuth;
- armazenamento seguro de tokens;
- tela de autorizacao/conta conectada;
- politica de privacidade do app.

## Como rodar em uma nova maquina

1. Clonar o repositorio:

```bash
git clone https://github.com/GuiBrustolin/AgendadorTarefas.git
cd AgendadorTarefas
```

2. Instalar dependencias:

```bash
npm install
```

3. Rodar API e mobile:

```bash
npm run dev:api
npm run dev:mobile
```

4. Abrir o mobile em desenvolvimento:

```text
http://localhost:4200
```

## Como gerar APK

Passos usados na maquina de trabalho original:

1. Gerar web build e sincronizar Capacitor:

```bash
npm run android:sync
```

2. Compilar APK debug:

```bash
cd apps/mobile/android
.\gradlew.bat assembleDebug
```

3. Caminho esperado do APK:

```text
apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Requisitos locais para gerar APK:

- JDK 21.
- Android SDK com `platforms;android-36`, `build-tools;36.0.0` e `platform-tools`.
- `ANDROID_HOME` apontando para o SDK ou arquivo `apps/mobile/android/local.properties` com `sdk.dir=...`.

Na maquina original foi usado SDK local em:

```text
C:\projetos\AgendadorTarefas\tools\android-sdk
```

Esse caminho nao deve ser assumido em outra maquina. Ajuste conforme o ambiente.

## Como orientar o Nexo em outra maquina

Ao abrir uma nova sessao do Codex/Nexo em outra maquina, use esta mensagem:

```text
Nexo, este e o projeto AgendadorTarefas. Leia primeiro docs/architecture.md, docs/mobile-database.md e README.md para recuperar o contexto, decisoes e estado atual antes de fazer qualquer alteracao.
```

Depois disso, pedir para validar o ambiente:

```text
Valide git status, dependencias, scripts npm e se o projeto compila antes de implementar novas mudancas.
```

O arquivo `AGENTS.md` tambem deve ser respeitado. Ele instrui o Nexo a manter a documentacao de memoria sempre atualizada automaticamente quando fizer mudancas relevantes.

## Proximos passos tecnicos

1. Implementar autenticacao do usuario do app.
2. Escolher gateway de WhatsApp e validar assinatura real do webhook.
3. Adicionar agendamento e notificacoes push no Android.
4. Criar testes para parser, webhook e fluxo de criacao de tarefas.
5. Evoluir sincronizacao entre SQLite local e backend.
6. Implementar integracao Google OAuth/Meet/Calendar para criacao automatica de links de reuniao.
7. Preparar build release assinado para distribuicao fora do modo debug.
