---
type: epic
title: "Mostrar o próximo bloco"
parent: "initiative-app-estudos-concursos"
covers: [CAP-3]
okrs: []
invariants: [INV-10, INV-11, INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-ciclo-de-estudos]
refined: false
risk: low
---

# Mostrar o próximo bloco

## Description

A tela inicial mostra uma única coisa: o próximo bloco do ciclo (matéria, assunto, tipo de atividade, duração) com o filtro a usar no QConcursos (ex.: "Atos Administrativos, 20 questões") e o botão Começar. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-3.

## Outcome

O usuário abre o app e começa a estudar com um clique, sem escolher nada.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Done when

- A tela inicial mostra só o próximo bloco e o botão Começar.
- O bloco mostra matéria, assunto, atividade (ativa ou passiva), duração e o filtro do QConcursos (INV-10, INV-12).
- Começar marca o início do bloco, que o registro (épico 4) usa.

## Boundaries

- Non-goal: abrir o QConcursos ou ler dados dele automaticamente (INV-12).
- Non-goal: cronômetro — épico 7.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-3)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
