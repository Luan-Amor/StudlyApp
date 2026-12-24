---
title: 'Abrir o painel de entregas'
type: feature
ticket: 2
created: '2026-12-24'
status: built
baseline_revision: '91d34ac15f89e89bf3617b7d38b470af1a13cfe7'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-11 a E05-REQ-20; INV-2, INV-3, INV-4, INV-5, INV-10, INV-11

**Problem:** O usuário vê a barra, mas não vê o que entregou nem quanto estudou diante do previsto.

**Approach:** Uma tela só de leitura, "Minhas entregas", com blocos, tópicos e acerto limpo e, embaixo, as horas da semana.

## Boundaries & Constraints

**Always:** INV-2, INV-3, INV-4, INV-5, INV-10 (ativo e passivo separados), INV-11 (barra no topo). Tópicos fechados saem da mesma conta da barra. Horas abaixo das entregas, sem cor de alerta.

**Never:** gráficos; relatório semanal, projeção ou constância (v1.1); lista ou correção de registros; caderno de erros (épico 6); mudança no banco; segundo botão primário na tela inicial.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-11 | Abrir e voltar | Formulário preenchido | O rascunho continua | — |
| E05-REQ-12 | Blocos | 10, 14 e 9 novas; um válido em assunto retirado | 2 | — |
| E05-REQ-13 | Tópicos | 2 fechados | Soma das matérias = total = conta da barra | — |
| E05-REQ-14 | Acerto | 7/10 e 3/9; mais 7/14 em retirado | 52% em 19; 50% em 14; total 51% em 33 | — |
| E05-REQ-15 | Vazio | Nenhum registro; uma matéria só | Texto de vazio, sem 0% de acerto | — |
| E05-REQ-16 | Falha | Busca falha | Aviso | "Tentar de novo" |
| E05-REQ-17 | Previsto | 2 h de seg a sex; concluído na quarta; limite muda para 3 h | 10 h; 6 h, com seg e ter sem previsão; semana passada com 3 h por dia | — |
| E05-REQ-18 | Ativo e passivo | 20 de leitura e 40 de questões | 40 min, 20 min, 1 h | — |
| E05-REQ-19 | Dia e parciais | Domingo 23:40, 40 min; 5 novas, 30 min; matéria retirada, 20 min | No domingo; 50 min feitos | — |
| E05-REQ-20 | Semanas | Primeiro registro há 2 semanas; nenhum | Volta 2 e para; só a atual | Data inválida: 400 |

</frozen-after-approval>

## Code Map

- `app/shared/entregas.ts` -- `topicosFechados`, `EditalFechado`; os tipos e textos da tela entram aqui.
- `app/server/entregas.ts` -- `registrosNovas`; acrescentar a leitura da tela.
- `app/server/index.ts` -- rota ao lado de `/api/edital-fechado`; `transacao` não é preciso, só lê.
- `app/shared/cadastro.ts` -- `tempoEstudo`, `tempo`, `diaMes`, `NOME_DIA`, `dataValida`, `plural`; reusar.
- `app/web/src/MeuCiclo.tsx` -- modelo de tela com abrindo, falha e "Voltar à tela inicial".
- `app/web/src/App.tsx` -- nova vista; o clique na notificação (`useLembrete`) também deve sair dela.
- `app/web/src/Inicio.tsx` -- link ao lado de "Meu ciclo"; o rascunho já fica na sessão do navegador.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/entregas.ts`, `app/server/entregas.ts`, `app/server/index.ts` -- conta e `GET /api/entregas`
- [x] `app/web/src/Entregas.tsx`, `App.tsx`, `Inicio.tsx`, `api.ts`, `styles.css` -- tela
- [x] `app/server/entregas.test.ts`, `app/e2e/entregas.spec.ts` -- matriz inteira

**Acceptance Criteria:**
- E05-REQ-11: QUANDO o usuário clicar na notificação com o painel aberto, o app deve ir à tela inicial.

## Implementation Notes

- Dia com previsão zero mostra só o feito, como o dia sem previsão.
- "Semana anterior" e "Próxima semana" somem na ponta; o foco passa ao título da semana.
- Verificação: 227 testes do servidor e 143 no navegador passam; tela vista em 1280 e 375 px, com as contas refeitas à mão.

## Plan Change Log

## Review Triage Log

| Achado (quick, 2026-12-24) | Veredito | Rota | Evidência |
| --- | --- | --- | --- |
| Com o painel aberto, um registro de outra aba muda a barra e não os números | medium | patch | Confirmado: o painel só buscava na virada do dia. Agora busca nos mesmos momentos que a barra; se falhar sozinho, mantém os números. Teste novo. |
| Clique duplo em "Semana anterior" cai em "Próxima semana" | medium | patch | Confirmado no navegador, quando as duas semanas têm horas. O lugar do botão que some fica guardado; a guarda `detail > 1` travaria quem clica rápido por várias semanas. Teste novo. |
| Ao voltar à semana atual, a tela fica presa àquela data se a semana virar | low | patch | Confirmado: agora volta a pedir "a atual". Teste novo. |
| README aponta só `shared/entregas.ts` | low | patch | Confirmado: cita também `server/entregas.ts`. |

## Design Notes

O servidor manda números, e a tela escreve os textos. A semana é pedida por uma data qualquer dentro dela; o servidor a limita entre a do primeiro registro e a atual.

## Verification

**Commands:**
- `cd app && npm test && npm run typecheck` -- expected: tudo passa
- `cd app && npm run test:e2e` -- expected: tudo passa
