# Banco local Android

O banco que roda dentro do APK Android e SQLite, via `@capacitor-community/sqlite`.

## Decisao

- Android/APK: SQLite local.
- Navegador durante desenvolvimento: API HTTP em `localhost:3000`.
- Backend futuro: PostgreSQL opcional para sincronizacao, backup, painel administrativo e IA.

Isso deixa o app preparado para funcionar offline e evita depender de um servidor de banco dentro do celular.

## Schema

O schema espelhado para Android esta em [db/mobile/schema.sql](../db/mobile/schema.sql). A implementacao usada pelo app esta em [local-tarefa-database.service.ts](../apps/mobile/src/app/local-tarefa-database.service.ts).

Tabelas iniciais:

- `usuarios`
- `tarefas`

As tabelas e colunas usam portugues do Brasil: `titulo`, `descricao`, `tipo`, `origem`, `situacao`, `criado_em` e `atualizado_em`.

## Fluxo atual

Quando `Capacitor.isNativePlatform()` for verdadeiro, o app grava e le as tarefas no SQLite local. Quando estiver no navegador, ele usa a API HTTP para facilitar desenvolvimento.

## Proxima etapa

Quando o WhatsApp estiver conectado, a API pode continuar interpretando mensagens com IA e devolver comandos estruturados para o app sincronizar com SQLite, ou gravar no backend e sincronizar depois. A regra principal e: a fonte local do APK deve continuar sendo SQLite.
