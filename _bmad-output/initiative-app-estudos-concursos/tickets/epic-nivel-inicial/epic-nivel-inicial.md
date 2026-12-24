---
type: epic
title: "Informar o nível inicial em cada matéria"
parent: "initiative-app-estudos-concursos"
covers: [CAP-9]
okrs: []
invariants: []
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-ciclo-de-estudos, epic-importar-edital]
refined: false
risk: medium
---

# Informar o nível inicial em cada matéria

## Description

O usuário informa o próprio nível em cada matéria, e o ciclo usa esse nível na prioridade enquanto a matéria não tem acertos registrados. Hoje, sem registros, o acerto limpo vale 0 para todas. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-9.

## Outcome

O primeiro ciclo já dá mais tempo às matérias em que o usuário está mais fraco.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

Nenhum da iniciativa se aplica diretamente.

## Done when

- Com pesos iguais e sem registros, a matéria de nível mais baixo recebe prioridade maior no primeiro ciclo.
- Com registros, a prioridade volta a usar o acerto limpo.
- Sem nível informado, o ciclo sai igual ao de hoje.
- O nível não aparece como acerto nem fecha tópico no painel.

## Boundaries

- Non-goal: prova de nivelamento.
- Touch point: cálculo da prioridade; owner: epic-ciclo-de-estudos.
- Touch point: cadastro da matéria; owner: epic-onboarding.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-9)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Open question: qual a escala do nível, e quantas questões bastam para o acerto limpo substituí-lo? Owner: usuário, ao refinar o épico.
- Decision: 2026-12-24 — vem depois de importar o edital, porque os dois mudam a tela do edital.
- Decision: 2026-12-24 — épico criado a partir da comparação com o iEstudos (usuário aprovou).
