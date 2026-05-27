# Instrucoes Para Codex/Nexo

Este repositorio usa uma memoria operacional para manter continuidade entre maquinas e sessoes.

Antes de fazer alteracoes relevantes, leia:

- `docs/architecture.md`
- `docs/mobile-database.md`
- `README.md`

## Regra obrigatoria de memoria

Sempre atualize a documentacao de memoria junto com qualquer mudanca relevante.

Atualize `docs/architecture.md` quando mudar:

- arquitetura, componentes ou fluxo entre mobile/API/banco;
- funcionalidades do app;
- comportamento de tela ou regras de negocio;
- integracoes externas, como WhatsApp, IA, Google Meet ou Calendar;
- requisitos de ambiente, build, APK ou deploy;
- decisoes tecnicas importantes;
- proximos passos e pendencias.

Atualize `docs/mobile-database.md` quando mudar:

- tecnologia de banco local;
- schema SQLite;
- tabelas, indices, triggers ou views;
- padrao de nomes SQL;
- migracoes e regras de persistencia local.

Atualize `README.md` quando mudar:

- comandos de instalacao, execucao, build ou APK;
- stack principal;
- instrucoes para nova maquina;
- informacoes que um desenvolvedor precisa para iniciar o projeto.

Antes de commitar, valide se a memoria esta coerente com o codigo alterado. Nao espere o Guilherme pedir para atualizar a documentacao; faca isso como parte normal da entrega.

## Rotina de fechamento

Antes de subir mudancas para o GitHub:

- validar `git status`;
- rodar os testes e builds relevantes;
- quando houver mudanca no app Android, gerar/sincronizar o APK debug;
- informar o caminho do APK gerado;
- confirmar se a memoria (`docs/architecture.md`, `docs/mobile-database.md` e `README.md`) esta coerente com o codigo;
- deixar claro se ainda existe algo pendente no `git status`.

## Preferencias do projeto

- Chamar o assistente de Nexo.
- Manter a interface moderna, simples e objetiva.
- Nao mostrar informacoes tecnicas desnecessarias na tela do usuario final.
- Preservar o padrao de banco em portugues com prefixos: `TB`, `TG`, `PC`, `FN`, `VW`, `IX`.
- Tratar SQLite local do Android como fonte principal offline do APK.
