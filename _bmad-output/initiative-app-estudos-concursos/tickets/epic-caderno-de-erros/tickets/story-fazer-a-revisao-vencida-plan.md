---
title: 'Fazer a revisão vencida e subir de degrau'
type: feature
ticket: 2
created: '2026-12-24'
status: built
baseline_revision: '1bae316edf61e81375fbde6160b913a9aab50cb9'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-fazer-a-revisao-vencida.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E06-REQ-14 a E06-REQ-20; INV-3 a INV-8, INV-10

**Problem:** O caderno mostra a dívida, mas o app não deixa pagá-la.

**Approach:** Oferecer a revisão vencida como próximo bloco e reaproveitar começar, desfazer, registrar e corrigir.

**Never:** mudar os pendentes do ciclo; dosar o dia (história 3).

</frozen-after-approval>

## Tasks & Acceptance

- [x] `shared/proximo.ts`, `shared/registro.ts` -- textos, campos novos, resumo
- [x] `server/proximo.ts`, `server/registro.ts`, `server/ciclo.ts`, `server/caderno.ts`
- [x] `web/src/Inicio.tsx`, `Registro.tsx`, `api.ts`
- [x] testes de servidor e e2e

## Implementation Notes

- A revisão não ocupa lugar no ciclo; `usadosDe` a ignora até a história 3.
- `server/registro.test.ts`: o auxiliar `iniciar` pula a revisão que estiver na frente, porque aqueles testes são do ciclo. As conferências não mudaram, salvo os números de um registro, que ficou sem erros.
- Verificação: 246 testes do servidor e 149 no navegador passam; telas vistas em 1280 e 375 px.
- Revisão (2026-12-24): o servidor passou a recusar a revisão sem as refeitas; o resumo usa a situação do caderno logo depois daquela revisão; "1 certa de 1". O resto foram testes. Nada da história 3 foi antecipado.

## Review Triage Log

### 2026-12-24 — Review pass

- verdicts: 27 findings — high 0, medium 9, low 15, false 3, maybe-false 0
- findings:
  - Blind Hunter
    - `[medium]` `[patch]` O servidor aceita revisão sem `refeitas` e grava 0 — confirmado em `registrar`: `conferir` só olha a chave se ela vier, e uma aba de versão anterior não a manda. Contraria o E06-REQ-16. Agora recusa no campo; com teste.
    - `[low]` `[reject]` Refeitas enviadas num bloco do ciclo fazem o pedido repetido dar `jaRegistrado` — a tela nunca as envia fora da revisão; só um POST feito à mão chega lá.
    - `[low]` `[patch]` O resumo usa a situação atual do caderno, e não a de depois da revisão — real só se a resposta se perder e outro bloco do assunto for registrado antes. `situacaoDe` lê até o último registro da sessão; com teste.
    - `[false]` `[reject]` "Abaixo de 70%" deduzido do degrau 1 — a revisão só começa com o assunto no caderno; com 10 ou mais novas, `situacoes` só dá degrau 1 se ficou abaixo de 70%, e só tira do caderno no degrau de 30 dias. Não há situação nula.
    - `[medium]` `[reject]` Assunto com menos de 10 questões restantes prende a tela inicial na revisão — é o que o E06-REQ-20 pede nesta história; a D51 resolve na história 3.
    - `[medium]` `[reject]` Várias vencidas ocupam o dia todo — a história exclui a dosagem e a deixa para a história 3 (E06-REQ-21 a 26).
    - `[low]` `[reject]` Filtro com o nome da matéria se o assunto sai do edital durante a revisão — é o texto que o bloco do ciclo já usa; o painel diz "Assunto retirado do edital". Raro, e pediria texto novo.
    - `[low]` `[reject]` `iniciar` de `registro.test.ts` pula a revisão por SQL — está documentado; `comecar` é testado em `proximo.test.ts` e `caderno.test.ts`.
    - `[low]` `[patch]` Faltava o caso trocado no teste E04-REQ-17 — novo teste: bloco com erro de ontem, registrado hoje, já traz a revisão.
    - `[medium]` `[patch]` Faltam testes de meia-noite, de correção após edição e de estados sem ciclo — acrescentados; o código já passava. Vários tópicos usam o mesmo caminho do bloco normal, já testado.
    - `[low]` `[reject]` `comecar` procura a revisão duas vezes — as duas leituras estão na mesma transação e não divergem; o custo é pequeno num banco pessoal.
    - `[low]` `[patch]` "1 certas de 1" — usa `plural`. Com 0 refeitas a frase continua de fora: não há o que contar.
    - `[low]` `[patch]` Comentários longos e tipos — comentários quebrados; os tipos ficam, sem dano apontado.
  - Edge Case Hunter
    - `[medium]` `[patch]` Refeitas ausentes no servidor — mesma causa do primeiro item.
    - `[low]` `[reject]` Registrada dias depois, o resumo diz "em 7 dias" com data mais próxima — os dias contam do dia da revisão (E06-REQ-17), e a data mostrada está certa.
    - `[low]` `[patch]` Situação posterior no resumo repetido — mesma causa do item de `situacaoDe`.
    - `[low]` `[reject]` Refeitas fora da revisão — mesmo motivo do segundo item.
  - Verification Gap
    - `[medium]` `[patch]` Nada testava replanejar o dia depois de uma revisão — novo teste com revisão inteira e curta; ele falha se qualquer dos dois filtros de `usadosDe` sair (conferido).
    - `[medium]` `[patch]` Nada testava a revisão sem bloco do ciclo que caiba — novo teste até `nadaAteProva` e `provaPassada`.
    - `[medium]` `[patch]` Refeitas ausentes no servidor — mesma causa do primeiro item.
  - Intent Alignment
    - `[medium]` `[patch]` D1, refeitas ausentes — mesma causa do primeiro item.
    - `[false]` `[reject]` D2, limites faltando e prova passada vêm antes da revisão — é o comportamento esperado; a D55 o confirma.
    - `[false]` `[reject]` D3, textos além do ticket — o próprio relatório diz que não contradizem a história.
    - `[low]` `[patch]` D4, situação atual no resumo — mesma causa do item de `situacaoDe`.
    - `[low]` `[reject]` D5, testes antigos fora do caminho da tela — mesmo motivo do item de `iniciar`.
    - `[low]` `[patch]` D6, e2e não corrigia a revisão curta — agora corrige e avança.
    - `[low]` `[patch]` Tabela de verificação: recusa pelo servidor, mesma revisão na frente de outra e ciclo no e2e — acrescentados.

## Verification

- `cd app && npm test && npm run typecheck`
- `cd app && npx vite build && npx playwright test --workers=6 --fully-parallel`

## Auto Run Result

Status: built

- Resumo: a revisão vencida abre a sessão, é registrada com as refeitas e move os degraus do caderno. A revisão independente (thorough) corrigiu a recusa no servidor e o resumo de um pedido repetido, e acrescentou testes.
- Arquivos da revisão: `app/server/registro.ts` (recusa sem as refeitas), `app/server/caderno.ts` (situação até um registro), `app/shared/registro.ts` (singular e plural), `app/server/ciclo.ts` (só comentário), `app/server/caderno.test.ts` (8 testes novos), `app/e2e/caderno.spec.ts` (corrige a revisão curta). O código da história está no commit 937d78d.
- Achados: 27. Corrigidas 10 causas: 0 high, 4 medium e 6 low. Nenhum adiado. Recusados: 12, com o motivo de cada um em "Review Triage Log".
- Nova revisão recomendada: não. Foram corrigidas 4 causas medium, mas não resta risco sem verificar que se possa nomear: uma era a recusa no servidor, agora testada, e três eram só falta de teste, com o código já certo.
- Verificação: `npm test`, 264 de 264; `npm run typecheck`, sem erros; `vite build` e `playwright test --workers=6 --fully-parallel`, 175 de 175 em 4,1 min.
- Risco restante, já previsto: até a história 3, as revisões vencidas não têm limite no dia, e um assunto com menos de 10 questões novas disponíveis continua na frente do ciclo.
