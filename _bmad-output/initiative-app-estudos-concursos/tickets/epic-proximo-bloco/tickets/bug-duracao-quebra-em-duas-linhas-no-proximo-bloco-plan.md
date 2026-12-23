---
title: 'Duração quebra em duas linhas no próximo bloco'
type: bugfix
ticket: '2'
created: '2026-12-23'
status: built
baseline_revision: 'd5f7404437684836bbfee0d5f4d9cf3b0fb25d7c'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/epic-proximo-bloco-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/bug-duracao-quebra-em-duas-linhas-no-proximo-bloco.md
warnings: []
deferred: []
---

<intent-contract>

## Intent

**Traces:** E03-REQ-02, E03-REQ-14, E03-REQ-16

**Problem:** Na tela inicial, a duração do bloco quebra em duas linhas com matéria de nome longo, e uma palavra maior que o painel passa da borda (F1). Quatro regras certas do servidor não têm teste que falhe se elas mudarem (F2).

**Approach:** Só estilo, limitado ao painel `.proximo`: a duração não encolhe e palavra longa quebra dentro do painel, sem cortar texto. E2e dos casos A a D em 1280 e 375 px (A também em andamento), e quatro testes do servidor (BUG-05 a BUG-08) com os cenários da tabela Verification do ticket. Regras, rotas, textos e banco não mudam; teste novo que falhe no código atual é defeito a relatar, não a ajustar.

</intent-contract>

## Implementation Notes

- Rota direta: cerca de 95 linhas em três arquivos, quase tudo teste, com causa e correção já conferidas no código.
- O resultado passou da estimativa: 118 linhas novas e 17 trocadas.
- `app/web/src/styles.css`: `overflow-wrap: anywhere` em `.proximo` e `flex: none` em `.proximo .topo .num`. Nenhum outro uso de `.topo` ou `.num` é alcançado.
- `app/server/proximo.test.ts`: quatro testes (BUG-05 a BUG-08); `conferirVolta` recebe a linha lida antes de desfazer e compara também matéria e assunto, porque o SQLite reaproveita ids.
- `app/e2e/proximo.spec.ts`: um teste por caso, A a D, cada um em 1280 e 375 px, antes e depois de Começar. Além do painel, mede cada elemento dentro dele, para acusar também texto cortado na largura.
- A primeira palavra de 67 letras dos testes era estreita e, sem a correção, o caso C passava em 1280 px. Troquei por uma mais larga, que reproduz o que o ticket mediu.
- As alterações de regra e de estilo foram feitas só em uma cópia fora do repositório; nenhuma entrou aqui.

**Execuções que falham (BUG-04 a BUG-08), na cópia:**

| Alteração | Resultado |
| --- | --- |
| Sem a correção de estilo | 4 de 4 falham. A: 2 linhas em 1280 e 375 px. B: 2 linhas em 375 px. C: 2 linhas nas duas larguras; o painel passa 87 px em 1280 e 464 px em 375, e a página, 429 px em 375. D: painel passa 4 px em 1280 e 325 px em 375, e a página, 290 px em 375. Em andamento, igual |
| Só sem `overflow-wrap: anywhere` | C e D falham |
| Só sem `flex: none` | A, B e C falham |
| BUG-05: sem a conferência de faixa trocada (`ciclo.ts:225`) | `npm test`: 123 passam, 1 falha, o de BUG-05 |
| BUG-06: `every` por `some` (`ciclo.ts:226`) | 123 passam, 1 falha, o de BUG-06 |
| BUG-07: a regra de `ciclo.ts:226` só para a específica | 123 passam, 1 falha, o de BUG-07 |
| BUG-08: Começar sem `atualizarCiclo` (`proximo.ts:76`) | 123 passam, 1 falha, o de BUG-08 |
| Regras e estilo de volta | 124 de 124; casos A a D, 4 de 4 |

**Capturas:** abri os casos A a D em 1280 e 375 px, antes de começar e em andamento (16 capturas). Em todas, "1 h" aparece em uma linha, à direita; matéria, assunto, atividade e filtro estão completos dentro do painel; não há conteúdo além da borda.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass
- verdicts: 0 findings — high 0, medium 0, low 0, false 0, maybe-false 0
- findings: nenhum. O revisor leu o código sem rodar testes e notou que faltava registrar a verificação completa; ela está em Auto Run Result.

## Verification

**Commands:** (em `app/`)
- `npm run typecheck` -- expected: sem erro.
- `npm test` -- expected: tudo passa, com BUG-05 a BUG-08.
- `npm run test:e2e` -- expected: tudo passa, com os casos A a D.
- Os e2e novos sem o estilo, e `npm test` com cada regra de BUG-05 a BUG-08 alterada, uma por vez -- expected: falha o teste correspondente; alteração desfeita depois.

**Manual checks:**
- Capturas dos casos A a D em 1280 e 375 px: duração em uma linha, texto completo dentro do painel.

## Auto Run Result

Status: built

**Resumo:** Na tela inicial, a duração do bloco fica em uma linha e palavra longa quebra dentro do painel, sem cortar texto. Quatro regras do servidor, sem mudança, ganharam testes que falham se elas forem alteradas.

**Arquivos:**
- `app/web/src/styles.css` -- duas declarações, só no painel `.proximo`.
- `app/e2e/proximo.spec.ts` -- casos A a D em 1280 e 375 px, antes e depois de Começar.
- `app/server/proximo.test.ts` -- testes de BUG-05 a BUG-08; `conferirVolta` compara também matéria e assunto.

**Revisão (quick):** nenhum achado; nada corrigido, adiado ou rejeitado.

**Nova revisão recomendada:** false.

**Verificação, no código final, em `app/`:**
- `npm run typecheck` -- sem erro.
- `npm test` -- 124 passaram, 0 falhas, 0 pulados.
- `npm run test:e2e` -- 43 passaram, nenhum pulado.
- Execuções que falham sem a correção ou com cada regra alterada, e capturas conferidas a olho: em Implementation Notes.

**Riscos que ficam:** a tela foi medida só no Chrome; Firefox e Safari não foram testados.
