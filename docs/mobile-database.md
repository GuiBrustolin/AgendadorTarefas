# Banco local Android

O banco que roda dentro do APK Android e SQLite, via `@capacitor-community/sqlite`.

## Decisao

- Android/APK: SQLite local.
- Navegador durante desenvolvimento: API HTTP em `localhost:3000`.
- Backend futuro: PostgreSQL opcional para sincronizacao, backup, painel administrativo e IA.

Isso deixa o app preparado para funcionar offline e evita depender de um servidor de banco dentro do celular.

Para Android nativo puro, a recomendacao oficial atual do Android e Room como camada sobre SQLite. Como este projeto usa Angular + Capacitor para gerar o APK, o equivalente pratico e manter SQLite nativo via `@capacitor-community/sqlite`, com schema versionado e acesso encapsulado em servicos.

## Padrao de nomes

O projeto usa nomes de objetos de banco em caixa alta, com prefixos por tipo de objeto:

- Tabela: `TB` + entidade no plural. Exemplo: `TBTAREFAS`.
- Trigger: `TG` + entidade + acao. Exemplo: `TGTAREFAS_ATUALIZAR_DATA`.
- Procedure: `PC` + acao + entidade. Exemplo: `PCGRAVATAREFAS`.
- Funcao: `FN` + acao/retorno. Exemplo: `FNTOTALTAREFASPENDENTES`.
- View: `VW` + consulta/entidade. Exemplo: `VWTAREFASPENDENTES`.
- Indice: `IX` + tabela + colunas principais. Exemplo: `IXTBTAREFAS_SITUACAO_CRIADO_EM`.

Observacao: SQLite, usado dentro do Android, suporta tabelas, indices, views e triggers, mas nao possui stored procedures. Procedures como `PCGRAVATAREFAS` devem ficar no backend PostgreSQL quando forem necessarias.

## Schema

O schema espelhado para Android esta em [db/mobile/schema.sql](../db/mobile/schema.sql). A implementacao usada pelo app esta em [local-tarefa-database.service.ts](../apps/mobile/src/app/local-tarefa-database.service.ts).

Tabelas iniciais:

- `TBUSUARIOS`
- `TBTAREFAS`

As tabelas e colunas usam portugues do Brasil: `titulo`, `descricao`, `tipo`, `origem`, `situacao`, `criado_em` e `atualizado_em`.

## Fluxo atual

Quando `Capacitor.isNativePlatform()` for verdadeiro, o app grava e le as tarefas no SQLite local. Quando estiver no navegador, ele usa a API HTTP para facilitar desenvolvimento.

O SQLite local tambem executa as operacoes de alteracao, conclusao e exclusao de tarefas dentro do APK. A tela revela as acoes de alteracao e exclusao ao arrastar um card para a esquerda.

## Proxima etapa

Quando o WhatsApp estiver conectado, a API pode continuar interpretando mensagens com IA e devolver comandos estruturados para o app sincronizar com SQLite, ou gravar no backend e sincronizar depois. A regra principal e: a fonte local do APK deve continuar sendo SQLite.
