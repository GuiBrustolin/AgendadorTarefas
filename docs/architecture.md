# Arquitetura do MVP

## Componentes

- `apps/mobile`: aplicativo Angular empacotado com Capacitor para gerar APK Android.
- `apps/api`: API Node.js/Fastify que cria tarefas e expoe dados ao app.
- `TarefaAgent`: camada de IA. Hoje tenta usar um provedor via `OPENAI_API_KEY` e `AI_MODEL`; se nao houver configuracao, usa regras locais simples.
- `POST /webhooks/whatsapp`: ponto de entrada para mensagens vindas do WhatsApp.
- `SQLite Android`: fonte local de verdade dentro do APK.
- `PostgreSQL`: opcional no backend para sincronizacao, backup e painel administrativo.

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

## Proximos passos tecnicos

1. Implementar autenticacao do usuario do app.
2. Escolher gateway de WhatsApp e validar assinatura real do webhook.
3. Adicionar agendamento e notificacoes push no Android.
4. Criar testes para parser, webhook e fluxo de criacao de tarefas.
5. Evoluir sincronizacao entre SQLite local e backend.
