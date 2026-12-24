---
type: epic
title: "Importar o edital colando o texto"
parent: "initiative-app-estudos-concursos"
covers: [CAP-8]
okrs: []
invariants: [INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-onboarding]
refined: false
risk: medium
---

# Importar o edital colando o texto

## Description

O usuário cola o conteúdo programático do edital, o app monta a árvore (matéria → assunto → tópico) e o usuário a revisa antes de salvar. Tudo no computador, sem rede e sem IA. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-8.

## Outcome

O usuário cadastra um edital inteiro sem digitar item por item.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Done when

- Um texto colado de um edital real vira uma árvore que o usuário corrige antes de salvar.
- Nada é gravado antes de o usuário confirmar.
- A importação funciona com a rede desligada.
- O edital importado gera o ciclo igual a um digitado.

## Boundaries

- Non-goal: ler PDF, usar IA ou buscar o edital na internet.
- Non-goal: catálogo de editais prontos.
- Touch point: tela do edital, onde a árvore é revisada; owner: epic-onboarding.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-8)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Open question: o que acontece com o edital já cadastrado ao importar outro texto: substitui ou acrescenta? Owner: usuário, ao refinar o épico.
- Decision: 2026-12-24 — épico criado a partir da comparação com o iEstudos (usuário aprovou).
