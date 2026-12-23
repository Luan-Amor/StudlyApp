---
title: 'Decidir tecnologia e modelo de dados do app'
type: chore
ticket: '1'
created: '2026-12-23'
status: built
baseline_revision: '02a433088c528e98609c68bc91b8a98a66e04e2c'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/tickets/story-decidir-tecnologia-e-modelo-de-dados-do-app.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/ux-epic-onboarding.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, INV-12

**Problem:** O app não existe: não há tecnologia escolhida nem modelo de dados, e os épicos 1 a 7 dependem dos dois.

**Decision (usuário, 2026-12-23):** opção A — Node 24 + TypeScript no servidor, SQLite embutido do Node (`node:sqlite`), telas em React + Vite. Descartadas: B (Python/FastAPI + HTMX) e C (só navegador com IndexedDB).

**Approach:** Registrar a tecnologia escolhida pelo usuário e o modelo de dados em `decisao-tecnologia-e-dados.md`, e entregar o app vazio que abre no navegador do Linux com um comando, sem conta e sem rede.

## Boundaries & Constraints

**Always:**
- INV-12 — sem raspagem: o modelo não prevê leitura automática do QConcursos.
- Dados guardados no próprio computador; o app funciona com a rede desligada.
- Sem login, conta ou loja de apps.
- O modelo cobre todos os termos do glossário, a faixa que termina no dia seguinte e o estado "cadastro não concluído".
- O registro só fica final com a aprovação do usuário.

**Never:**
- Telas de cadastro, validações ou regras de negócio — história 1.2.
- Ciclo, registros de bloco, painel, caderno de erros — épicos 2 a 7 (o modelo só os descreve).
- Serviços em nuvem, dependências que exigem rede em tempo de execução, fontes ou scripts de CDN.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01 | Início | Comando de início rodado num Linux | App vazio abre no navegador, sem login | Porta ocupada: mensagem clara com a porta |
| E01-REQ-01 | Sem rede | Rede desligada | App abre e responde | No error expected |
| E01-REQ-01 | Dados persistem | App fechado e reaberto | Arquivo de dados continua no mesmo lugar e é reaberto | Arquivo ausente: criado vazio |
| INV-12 | Modelo | Registro de decisão lido | Nenhuma entidade ou campo de leitura automática do QConcursos | No error expected |

</frozen-after-approval>

## Code Map

- Repositório sem código: só `_bmad/`, `_bmad-output/`, `.claude/`, `skills-lock.json`.
- `_bmad-output/initiative-app-estudos-concursos/glossary.md` -- termos que o modelo precisa cobrir.
- `_bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md` -- dois modos de salvar (campo a campo no primeiro acesso, por aba na edição) e faixa que cruza a meia-noite; o modelo precisa permitir os dois.
- `_bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md` -- fonte do sistema, sem rede: nada de fontes externas.
- Ambiente: Node 24.12 + npm 11; Python 3.12 + uv 0.11; Docker 29. Sem pnpm, bun, sqlite3 CLI.
- Não tocar: `_bmad/`, `.claude/`, arquivos de ticket.

## Tasks & Acceptance

**Execution:**
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- escrever tecnologia escolhida, motivo, opções descartadas, entidades e campos, comando de início, local do arquivo de dados; status `rascunho` até o usuário aprovar -- é o contrato que os épicos adotam.
- [x] `app/package.json`, `app/server/index.ts`, `app/server/db/schema.sql`, `app/server/db/open.ts`, `app/web/` (Vite + React, página vazia "Studly") -- esqueleto conforme Design Notes -- prova E01-REQ-01 e que o modelo roda.
- [x] `app/server/index.test.ts` -- teste automático: o servidor sobe, a página responde, o esquema é criado num arquivo temporário -- cobre a matriz.
- [x] `README.md` -- comando de início, requisitos e onde ficam os dados -- E01-REQ-01 pede comando documentado.

**Acceptance Criteria:**
- E01-REQ-01: QUANDO o usuário rodar o comando do README, o app deve abrir em `http://localhost:<porta>` sem pedir login.
- QUANDO o app iniciar pela primeira vez, o app deve criar o arquivo de dados com o esquema completo do modelo.
- O registro de decisão deve listar uma entidade ou campo para cada termo do glossário.

## Implementation Notes

- `registro_bloco` ganhou `assunto_id` (obrigatório; `topico_id` ficou opcional) porque o registro de ~10 s pede o assunto e o caderno de erros é por assunto.
- `registro_bloco` ganhou `novas_consultadas`: o glossário exclui do acerto limpo o acerto com consulta, e só `novas_chutes` não bastava para calcular o termo.
- `registro_bloco.tempo_tipo` é o campo "ativo|passivo"; um CHECK amarra o valor à `atividade` (INV-10).
- `cadastro` nasce com a linha `id = 1` e `concluido_em` nulo, então o estado "não concluído" existe desde a primeira abertura.
- `caderno_erro` tem índice único parcial: um assunto aberto por vez.
- Scripts `start`/`serve` usam `--disable-warning=ExperimentalWarning` para esconder o aviso do `node:sqlite` no Node 24.
- Extras fora da lista: `app/vite.config.ts`, `app/tsconfig.json` (+ `npm run typecheck`), `app/.gitignore` (node_modules, dist, *.db).
- Teste de rede desligada não automatizado (sem `unshare` sem privilégio); o servidor ouve só em 127.0.0.1 e as telas geradas não carregam nada externo.
- Auditoria da matriz (build): linha "Sem rede" ganhou teste — servidor só em 127.0.0.1 e nenhuma URL externa nas fontes das telas. Corte real da rede não é possível aqui (`unshare` sem permissão); fica como checagem manual.

## Plan Change Log

## Review Triage Log

**Passada 1 (quick), 2026-12-23** — high 0 · medium 2 · low 8 · false 3 · maybe-false 0. Rotas: 10 patch, 1 também deferido (pergunta de produto), 3 rejeitados.

| # | Achado | Veredito | Rota | Evidência / ação |
|---|---|---|---|---|
| 1 | `import.meta.main` só existe no Node ≥ 24.2; docs diziam ≥ 24 | low | patch | engines `>=24.2`, README e registro corrigidos |
| 2 | listener de `error` fecha o banco depois de subir | low | patch | `onError` removido após `listen` |
| 3 | segundo Ctrl+C fecha o banco duas vezes | low | patch | `close()` idempotente (`closing ??=`) |
| 4a | banco aberto antes de testar a porta | false | rejeitado | cria/migra arquivo idempotente; sem dano observável |
| 4b | esquema mais novo imprime pilha, não mensagem | low | patch | catch imprime `err.message` para qualquer `Error` |
| 5 | tópico não fecha: registro de ~10 s não pede tópico, `topico_id` opcional | medium | patch + defer | registro marca ponto aberto do épico 4; entrada em deferred-work.md |
| 6 | "Tópico fechado" omitia INV-5 | low | patch | registro cita blocos com ≥ 10 novas |
| 7 | "Tempo ativo/passivo" sem dado de origem | low | patch | registro cita `registro_bloco` do mesmo assunto; janela no épico 4 |
| 8 | `fim_min = inicio_min` aceito como 24 h; EXPERIENCE recusa | low | patch | `CHECK (fim_min <> inicio_min)` + teste + regra no registro |
| 9 | dias estudados: bloco que cruza meia-noite | low | patch | registro declara: conta no dia de início |
| 10 | backup só do `.db` perde dados do WAL após queda | medium | patch | README e registro: copiar `-wal` e `-shm` juntos |
| 11 | registro ainda `rascunho` | false | rejeitado | estado esperado; aprovação é passo do usuário (hitl) |
| 12 | rede desligada não testada de verdade | false | rejeitado | já registrado como checagem manual; teste cobre bind local e ausência de URL externa |
| 13 | proxy do Vite fixo na 5317 | low | patch | usa `PORT` com padrão 5317 |

Verificação após patches: `npm test` 8/8, `typecheck` limpo, `build` ok, `npm start` responde `/api/health` e libera a porta.

## Design Notes

- **Estrutura:** `app/server/` (Node, TypeScript rodando direto no Node 24 por remoção de tipos, sem passo de build) e `app/web/` (React + Vite). `npm start` gera as telas e sobe o servidor, que serve as telas prontas e `/api/*`.
- **Servidor:** `node:http` puro, sem framework, ouvindo só em `127.0.0.1`, porta `5317` (sobrescrita por `PORT`). Porta ocupada → mensagem "Porta 5317 ocupada; rode com PORT=<outra>" e saída com erro.
- **Dados:** arquivo `studly.db` em `$XDG_DATA_HOME/studlyapp/` (padrão `~/.local/share/studlyapp/`), sobrescrito por `STUDLY_DB`. Esquema em `app/server/db/schema.sql`, aplicado com `CREATE TABLE IF NOT EXISTS` na abertura; versão do esquema em `PRAGMA user_version`.
- **Modelo (entidades):** `materia` (nome, peso, faixa_base, ordem) → `assunto` → `topico`; `prova` (data, linha única); `cadastro` (concluido_em, nulo = não concluído); `faixa_horario` (tipo trabalho|curso|sono, dia_semana 0–6, inicio_min, fim_min; fim ≤ inicio = termina no dia seguinte, pertence ao dia do início); `bloco_planejado` (faixa base|especifica, materia, assunto, atividade, duração, ordem no ciclo, estado); `registro_bloco` (bloco, tópico, atividade, ativo|passivo, início, minutos, refeitas, refeitas_certas, novas, novas_certas, novas_chutes, ajustado); `caderno_erro` (assunto, degrau 1|7|30, próxima_revisão, entrou_em, saiu_em). Termos calculados (acerto limpo, bloco concluído, tópico fechado, prioridade, ritmo, dias estudados) ficam no registro como "calculado de", sem coluna.
- **Testes:** `node --test` sobre o servidor, com banco num arquivo temporário. Playwright fica para a história 1.2.

## Verification

**Commands:**
- `cd app && npm install` -- expected: instala sem erro
- `cd app && npm test` -- expected: todos os testes do servidor passam (sobe, responde, cria esquema em banco temporário, porta ocupada)
- `cd app && npm run build` -- expected: gera as telas sem erro
- `cd app && STUDLY_DB=$(mktemp -d)/t.db PORT=5399 timeout 5 npm start` -- expected: sobe e informa `http://localhost:5399`

**Manual checks (if no CLI):**
- Registro de decisão: cada termo do glossário tem entidade, campo ou "calculado de"; status `rascunho`.
