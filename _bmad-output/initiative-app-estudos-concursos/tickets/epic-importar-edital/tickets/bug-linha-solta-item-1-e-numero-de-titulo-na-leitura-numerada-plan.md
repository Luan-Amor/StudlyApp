---
title: 'Linha solta, item 1 e número de "Título" na leitura de matérias numeradas'
type: bugfix
ticket: 5
created: '2026-12-26'
status: in-review
baseline_revision: '815269a3202626905eec03e02bf4dbf451041460'
route: 'oneshot'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: []
deferred: []
---

<intent-contract>

## Intent

**Traces:** E08-REQ-02, E08-REQ-03, E08-REQ-12 (BUG-01 a BUG-09 do ticket)

**Problem:** Textos com matérias numeradas em minúsculas são lidos errado por causa de uma linha solta, do item 1 ou do número de "Título", e subitens de um assunto só com símbolos somem sem ir para "Fora" (R3 a R9 da retrospectiva).

**Approach:** Em `app/shared/importar.ts`, estreitar ou tirar as exceções da segunda leitura como mandam as D252 a D256 e D261, ao pé da letra. O contrato são os 5 trechos e os 127 casos; a tabela "Um teste por condição" do ticket entra em `app/shared/importar.test.ts`. Nenhuma regra nova para formato raro: vira adiado. Só mudam os testes que o ticket autoriza. Nada em tela, servidor, banco, API, `lembrete.ts` ou `e2e/app.ts`. A leitura continua pura e sem custo quadrático, e os 12 editais dão as mesmas matérias, na mesma ordem.

</intent-contract>

## Implementation Notes

- Rota direta: cerca de 40 linhas de código e 25 de teste, em um arquivo de cada.
- Antes da mudança, em 815269a, falham em `importar.test.ts` exatamente os 12 testes esperados.
- Causa do teste de textos sorteados: o R7. O sorteio inclui as entradas do contrato, e com o caso 127 passou a sortear "...: reticências; supressão." no meio de outra matéria. `Assuntos.juntar` descarta o assunto sem nome com os subitens dentro. A D256 resolve no código; teste e semente não mudam.
- Passos: tirar as condições da D261; D254 e D255 em `lerNumerada` e `lerTitulo`; D252 em `lerTitulo`, com a segunda leitura liberada; D253 em uma função usada pela matéria e pela conta; D256 em `Assuntos.juntar`.

## Plan Change Log

## Review Triage Log

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: tudo passa
- `npm run typecheck` -- expected: sem erro
- `npx vite build` e, ao mesmo tempo, `npx playwright test --shard=N/3 --output=<pasta própria>` (N de 1 a 3) -- expected: tudo passa
- comparação dos 12 editais, inteiros e em recortes, antes (815269a) e depois -- expected: mesmas matérias, na mesma ordem
- CPU de `lerEdital` em 300.000 e 150.000 caracteres, antes e depois -- expected: dentro do limite, sem custo quadrático
- cada condição das D246, D247 e D252 a D256 retirada, uma de cada vez -- expected: ao menos um caso ou teste reprova
- `git diff --stat 815269a -- app/web app/server app/e2e` -- expected: vazio
