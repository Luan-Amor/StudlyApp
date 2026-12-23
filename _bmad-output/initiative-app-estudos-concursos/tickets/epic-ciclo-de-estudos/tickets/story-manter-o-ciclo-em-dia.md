---
id: 2
type: story
title: "Manter o ciclo em dia"
parent: epic-ciclo-de-estudos
covers: [E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26]
okrs: []
invariants: [INV-2, INV-9]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1]
refined: true
hitl: false
risk: high
---

# Manter o ciclo em dia

## Description

O ciclo da história 1 desloca com atraso, se refaz quando o cadastro muda e, ao terminar, dá lugar a um novo, priorizado pelo acerto limpo.

## Requirements

- **E02-REQ-19 — Atraso:** QUANDO o dia virar com blocos pendentes, o app deve replanejá-los a partir de hoje.
- **E02-REQ-19 — Mesma sequência:** O app deve manter a ordem dos blocos pendentes de cada faixa ao replanejar por atraso.
- **E02-REQ-19 — Base sem acúmulo:** O app deve planejar em cada dia só a dose da base daquele dia, mesmo depois de dias perdidos.
- **E02-REQ-20 — Duração no novo dia:** QUANDO um bloco mudar de dia, o app deve recalcular duração, questões e leitura pelo tempo do novo dia.
- **E02-REQ-21 — Edição do cadastro:** QUANDO o usuário salvar edital, pesos, faixa base, limites ou semana-tipo, o app deve refazer os blocos pendentes.
- **E02-REQ-21 — Matéria excluída:** QUANDO o usuário excluir uma matéria, o app deve retirar do ciclo os blocos pendentes dela.
- **E02-REQ-21 — Edição recusada:** SE o app recusar a edição, ENTÃO o app deve manter o ciclo como estava.
- **E02-REQ-22 — Blocos feitos:** O app deve manter sem alteração os blocos feitos ou em andamento ao refazer o ciclo.
- **E02-REQ-23 — Ciclo seguinte:** QUANDO todos os blocos específicos do ciclo estiverem feitos, o app deve gerar o ciclo seguinte.
- **E02-REQ-24 — Prioridade atualizada:** QUANDO gerar um ciclo, o app deve calcular a prioridade como peso × (1 − acerto limpo) dos registros até aquele momento.
- **E02-REQ-24 — Acerto total:** SE a prioridade de uma específica for zero, ENTÃO o app deve dar a ela um bloco no ciclo.
- **E02-REQ-25 — Estável no meio:** O app deve manter a sequência do ciclo atual quando um registro novo mudar o acerto limpo.
- **E02-REQ-26 — Prova passada:** SE a data da prova tiver passado, ENTÃO "Meu ciclo" deve pedir uma nova data em vez de mostrar blocos.
- **E02-REQ-26 — Último dia:** O app não deve planejar blocos em dias posteriores à data da prova.

## Invariants & Boundaries

- Binding invariants: `INV-2` (acerto limpo), `INV-9` (atraso desloca)
- Must not change: as regras de montagem da história 1; os registros de bloco.
- Fora desta história: marcar bloco como em andamento ou feito pela tela (épicos 3 e 4). Os testes gravam esses estados direto no banco.

## Verification

Usa o edital de teste da história 1.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-19 / INV-9 | Três dias sem fazer nada; app aberto no quarto | Mesma sequência em cada faixa, começando hoje | Teste automático com data simulada |
| E02-REQ-19 | Mesmo caso, hoje com limite de 4 h | Só 2 blocos da base hoje | Teste automático |
| E02-REQ-20 | Bloco específico de 56 min passa para um dia de 1 h | 42 min e 14 questões | Teste automático |
| E02-REQ-21/22 | Um bloco feito e um em andamento; peso de Informática vai de 10 para 40 | Os dois iguais; pendentes refeitos com mais blocos de Informática | Teste automático |
| E02-REQ-21 | Exclui Administrativo | Nenhum bloco pendente de Administrativo | Teste e2e |
| E02-REQ-21 | Salva peso 0 | Recusado; "Meu ciclo" igual ao de antes | Teste negativo |
| E02-REQ-23/24 / INV-2 | Duas específicas de mesmo peso; A com 9 certas em 10, das quais 6 chutes; B com 5 certas em 10, sem chute | Acerto limpo A 30% e B 50%; no ciclo seguinte, A aparece antes de B | Teste automático |
| E02-REQ-24 | Uma específica com 100% de acerto limpo | Um bloco dela no ciclo seguinte | Teste automático |
| E02-REQ-25 | Registro novo no meio do ciclo | Sequência pendente igual | Teste automático |
| E02-REQ-26 | Data da prova foi ontem | "Meu ciclo" pede nova data e não mostra blocos | Teste automático |
| E02-REQ-26 | Prova daqui a dois dias | Nenhum bloco depois da data da prova | Teste automático |

Verify: O usuário deixa passar um dia sem estudar e vê a mesma sequência a partir de hoje; depois muda um peso e vê os pendentes mudarem.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/epic-ciclo-de-estudos.md, sections Requirements e Notes
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Seu cadastro, Voice and Tone

## Notes

- Verificação extra (risco alto): simular 30 dias com faltas alternadas e conferir que nenhum bloco some nem se repete fora da sequência.
- Da 2.1: garantirCiclo (app/server/ciclo.ts) só monta quando não há bloco algum; ao refazer na edição, trocar essa regra e conferir que o aviso de específicas que não cabem some quando elas passarem a caber. Ciclo só da base (7 dias) não tem bloco específico, então E02-REQ-23 precisa de outro gatilho de fim para ele.
