---
title: 'Ver a barra do edital em todas as telas'
type: feature
ticket: 1
created: '2026-12-24'
status: built
baseline_revision: '315f0b4d2061adbcaab696f12c0cf4ac85aa9c98'
route: full
route_source: auto
risk: high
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

**Traces:** E05-REQ-01 a E05-REQ-10; INV-2, INV-3, INV-4, INV-5, INV-11

**Problem:** O usuário registra blocos, mas nenhuma tela diz quanto do edital já fechou.

**Approach:** Uma conta única de tópicos fechados, ponderada pelo peso da matéria, mostrada numa barra no topo de todas as telas e refeita quando um registro ou o edital muda.

## Boundaries & Constraints

**Always:** INV-2 (acerto limpo sem chute nem consulta), INV-3 (só questões novas), INV-4 (70% exato), INV-5 (menos de 10 novas não conta), INV-11 (todas as telas). A atualização não tira foco nem apaga o digitado. Vale só o edital salvo e não retirado.

**Never:** painel, totais e horas (5.2); reabrir pelo caderno de erros (épico 6); mudança no banco; dependência nova; mudar ciclo, prioridade ou resumo.

## I/O & Edge-Case Matrix

A: peso 30, 3 tópicos. B: peso 10, 2 tópicos.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-01 | Fecha | A: 10 novas, 7 limpas | 25% | — |
| E05-REQ-01 | Sem arredondar | 13 novas, 9 limpas | 0% | — |
| INV-2 | Chute e consulta | 10 novas, 8 certas, 1 e 1 | 0% | — |
| INV-5 | Bloco pequeno | 9 de 9; depois de fechado, 9 novas e 0 limpas | Não fecha; não reabre | — |
| E05-REQ-04 | Último bloco | 0/10 e depois 7/10; depois 6/10 | Fecha; reabre | — |
| E05-REQ-02 | Assunto todo | 3 tópicos, 10 de 14; depois um com 5/10 | 75%; 50% | — |
| E05-REQ-03 | Assunto sem tópico | Ao lado de um com 1 tópico | Conta como tópico | — |
| E05-REQ-05 | Pesos; retirada | 1 de A e 1 de B; excluir B | 37% (37,5% para baixo); 33% | — |
| E05-REQ-06 | Arredondar | Pesos 20 e 10, 3 tópicos cada, 1 fechado; todos | 22%; 100% | — |
| E05-REQ-07 | Telas | Passos, inicial, ciclo, cadastro, falha; 1280 e 375 px | Barra em todas, sem rolagem lateral | — |
| E05-REQ-08 | Atualiza | Registrar, corrigir, salvar edital | Muda sem recarregar; edição não salva não muda | — |
| E05-REQ-09 | Incompleto | Cadastro não concluído | 0% | — |
| E05-REQ-10 | Falha | Só a busca da barra falha | Aviso no lugar; o resto funciona | Volta na próxima atualização |

</frozen-after-approval>

## Code Map

- `app/shared/registro.ts` -- `NOVAS_MIN`, reusar. O limiar de 70% ainda não existe no código.
- `app/server/cadastro.ts` -- `lerCadastro` já exclui retirados e traz `concluido`; reusar.
- `app/server/index.ts` -- rotas em `createHandler`; copiar o padrão de `/api/dias-estudados`.
- `app/web/src/api.ts` -- `pedir` é o único ponto de rede das telas: avisa dali que algo mudou.
- `app/web/src/main.tsx` -- monta `App`; a barra entra ao lado, fora das vistas, então vale em todas.
- `app/web/src/relogio.ts` -- `useRelogio`: minuto, foco e volta à aba.
- Não usar `role="alert"` nem `role="status"` na barra: as telas já os usam, e a barra não deve interromper a leitura.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/entregas.ts` -- conta pura: tópicos por matéria e porcentagem
- [x] `app/server/entregas.ts`, `app/server/index.ts` -- ler registros e servir `GET /api/edital-fechado`
- [x] `app/web/src/api.ts`, `Barra.tsx`, `main.tsx`, `styles.css` -- barra e atualização
- [x] `app/server/entregas.test.ts`, `app/e2e/barra.spec.ts` -- matriz inteira

**Acceptance Criteria:**
- E05-REQ-08: QUANDO a barra se atualizar, o app deve manter o foco e o que está digitado.

## Implementation Notes

- A barra fica ao lado de `App`, em `main.tsx`, e busca sozinha: `api.ts` avisa depois de cada pedido, inclusive quando a resposta de um registro se perde.
- O exemplo de peso da história e desta matriz estava errado (5% por tópico de B, 30% no total). A regra de E05-REQ-05 dá 12,5% e 37%; corrigi os exemplos, não a regra.

- Conferência extra do risco alto: segunda conta, em SQL e frações exatas, contra a do app em 300 bancos aleatórios (8.278 registros); nenhuma diferença.
- Verificação: 219 testes do servidor e 132 no navegador passam; telas vistas em 1280 e 375 px e na falha da barra.

## Plan Change Log

## Review Triage Log

Passada 1, lente quick, 2026-12-24: 0 high, 1 medium, 3 low, 0 false.

| # | Achado | Veredito | Rota | Evidência |
| --- | --- | --- | --- | --- |
| 1 | E05-REQ-09 sem e2e com edital pela metade | low | patch | O e2e só abria banco vazio, que dá 0% com ou sem a guarda. Teste novo grava um registro que fecharia o tópico. |
| 2 | Tela de abertura sem teste | low | patch | A barra é irmã de `App`; teste novo segura a leitura do cadastro. |
| 3 | Foco e texto digitado durante a atualização sem teste direto | low | patch | Teste novo muda a barra no meio da digitação. |
| 4 | O contrato de dados não dizia quais registros valem no assunto que perdeu os tópicos | medium | patch | A 5.2 e o épico 6 leem o contrato e poderiam contar diferente; linha "Tópico fechado" corrigida. |

## Design Notes

A conta devolve fechados e total por matéria, porque a história 5.2 mostra esses números. A comparação com 70% é feita em inteiros (`limpas × 100 ≥ novas × 70`).

## Verification

**Commands:**
- `cd app && npm test && npm run typecheck` -- expected: tudo passa
- `cd app && npm run test:e2e` -- expected: tudo passa
