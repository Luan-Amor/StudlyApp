---
type: epic
title: "Ver o progresso por entregas"
parent: "initiative-app-estudos-concursos"
covers: [CAP-7]
okrs: []
invariants: [INV-3, INV-4, INV-5, INV-11]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-registro-de-bloco]
refined: false
risk: medium
---

# Ver o progresso por entregas

## Description

O painel mostra o progresso em entregas, não em horas: blocos concluídos, tópicos fechados, acerto limpo e a barra "% do edital fechado", a métrica-mãe, visível em todas as telas. As horas previstas × feitas, por semana e por dia, ficam em segundo plano. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-7.

## Outcome

O usuário vê, em qualquer tela, quanto do edital já fechou e, no painel, o que entregou.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-3 — Só questões novas decidem:** O app deve decidir avanço de revisão e fechamento de tópico só pelo acerto limpo em questões novas.
- **INV-4 — Limiar único:** O app deve usar 70% de acerto limpo como limiar de avanço de revisão e de fechamento de tópico.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.

## Done when

- O painel mostra blocos concluídos, tópicos fechados e acerto limpo.
- As horas previstas e feitas aparecem por semana e por dia, com menos destaque que as entregas.
- Um tópico com ≥ 70% de acerto limpo nas questões novas aparece como fechado e entra na barra (INV-3, INV-4).
- A barra "% do edital fechado" aparece em todas as telas (INV-11).

## Boundaries

- Non-goal: reabrir tópico pelo caderno de erros — épico 6.
- Non-goal: relatório semanal e GPS da aprovação (SHOULD v1.1).

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-7)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Decision: 2026-12-24 — entram as horas previstas × feitas, por semana e por dia, sempre em segundo plano (usuário aprovou).
