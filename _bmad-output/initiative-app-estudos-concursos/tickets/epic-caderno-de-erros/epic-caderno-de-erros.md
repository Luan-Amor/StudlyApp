---
type: epic
title: "Pagar a dívida: caderno de erros com revisão espaçada"
parent: "initiative-app-estudos-concursos"
covers: [CAP-6]
okrs: []
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-registro-de-bloco, epic-ciclo-de-estudos, epic-painel-de-entregas]
refined: false
risk: high
---

# Pagar a dívida: caderno de erros com revisão espaçada

## Description

Erros e chutes levam o assunto ao caderno de erros. A revisão = refazer as erradas (filtro de erros do QConcursos) e depois 10–20 questões novas do mesmo assunto, conforme o tempo do dia; só as novas decidem. Revisões vencidas abrem a sessão; as que não cabem vão para o dia seguinte com prioridade. A lista do caderno tem três abas: A fazer, Próximas e Encerradas. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-6.

## Outcome

O usuário paga a dívida primeiro e vê cada assunto sair do caderno após o degrau de 30 dias, como vitória mensurável.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-1 — Chute é erro:** O app deve contar como erro todo acerto marcado como chute.
- **INV-3 — Só questões novas decidem:** O app deve decidir avanço de revisão e fechamento de tópico só pelo acerto limpo em questões novas.
- **INV-4 — Limiar único:** O app deve usar 70% de acerto limpo como limiar de avanço de revisão e de fechamento de tópico.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-6 — Degraus da revisão:** SE o acerto limpo nas novas ficar abaixo de 70%, ENTÃO o app deve voltar o assunto ao degrau de 1 dia.
- **INV-7 — Tópico reabre:** SE um tópico fechado entrar no caderno de erros, ENTÃO o app deve reabri-lo e descontá-lo da barra do edital.
- **INV-8 — Dívida primeiro:** O app deve pôr as revisões vencidas no início da sessão, antes de matéria nova.

## Done when

- Um assunto com erro ou chute entra no caderno (INV-1).
- Revisões vencidas aparecem no início da sessão, antes de matéria nova (INV-8); as que não cabem passam para o dia seguinte com prioridade.
- Com ≥ 70% nas novas o assunto avança 1 → 7 → 30 dias e sai do caderno; com < 70% volta a 1 dia (INV-3, INV-4, INV-6).
- O caderno mostra as revisões em três abas: A fazer (atrasadas em destaque), Próximas e Encerradas.
- Um tópico fechado que entra no caderno reabre e a barra do edital cai (INV-7).

## Boundaries

- Non-goal: listar ou refazer as questões erradas dentro do app — isso acontece no QConcursos.
- Non-goal: revisões em datas fixas, sem depender do acerto (1, 7, 30 e 60 dias).
- Touch point: ordem da sessão do ciclo; owner: epic-ciclo-de-estudos.
- Touch point: barra do edital; owner: epic-painel-de-entregas.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-6)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Decision: 2026-12-24 — entram as abas A fazer, Próximas e Encerradas; os degraus 1 → 7 → 30 dias com 70% ficam iguais (usuário aprovou).
