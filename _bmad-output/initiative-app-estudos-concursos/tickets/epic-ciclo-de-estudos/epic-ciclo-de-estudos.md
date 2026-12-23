---
type: epic
title: "Gerar o ciclo de estudos em 2 faixas"
parent: "initiative-app-estudos-concursos"
covers: [CAP-2]
okrs: []
invariants: [INV-2, INV-9]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-onboarding]
refined: false
risk: high
---

# Gerar o ciclo de estudos em 2 faixas

## Description

O app monta o ciclo de estudos a partir do cadastro: faixa base (Português, Raciocínio Lógico) em doses diárias e específicas em rotação, ambas dimensionadas pelo tempo livre do dia, com prioridade = peso × (1 − acerto limpo). Ao fim do onboarding, entrega o 1º ciclo. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-2.

## Outcome

O usuário nunca decide o que estudar: o ciclo diz a sequência, se ajusta ao tempo livre e, com atraso, só desloca.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-9 — Atraso desloca:** SE um bloco planejado não for feito, ENTÃO o ciclo deve continuar daquele bloco, sem descartar a sequência.

## Done when

- Ao concluir o onboarding, o app entrega um 1º ciclo com as duas faixas (CAP-1, CAP-2).
- Com o mesmo edital, um dia com menos tempo livre recebe doses menores que um dia com mais.
- Com acerto limpo diferente em duas matérias de mesmo peso, a de menor acerto aparece antes (INV-2).
- Um bloco não feito continua no dia seguinte sem perder a sequência (INV-9).

## Boundaries

- Non-goal: inserir revisões do caderno de erros no início da sessão — épico 6.
- Non-goal: cenários de recuperação de atraso (SHOULD v1.1).
- Touch point: acerto limpo por matéria — lido dos registros; owner: epic-registro-de-bloco.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-2)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Assumption: o ciclo só agenda estudo nas janelas livres da semana-tipo, e é delas que sai o tempo livre do dia.
- Assumption: antes do primeiro registro, o acerto limpo de cada matéria vale 0, então a prioridade inicial é só o peso.
