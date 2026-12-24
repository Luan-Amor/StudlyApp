---
type: epic
title: "Cronômetro de apoio"
parent: "initiative-app-estudos-concursos"
covers: [CAP-4]
okrs: []
invariants: [INV-10]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: [epic-proximo-bloco, epic-registro-de-bloco]
refined: false
risk: low
---

# Cronômetro de apoio

## Description

Cronômetro opcional para o bloco: tem fim definido, pausa sozinho por inatividade e avisa ao parar. Quem preferir usa o modo Pomodoro, com as pausas registradas. O tempo contado já vai preenchido no registro (épico 4). A verdade do progresso continua vindo das entregas, não do cronômetro. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-4.

## Outcome

Quem quiser usa um cronômetro em que pode confiar, sem inflar horas; quem não quiser registra sem ele.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).

## Done when

- O cronômetro inicia pelo Começar e termina sozinho no fim previsto do bloco.
- Sem interação por um tempo, o cronômetro pausa e desconta o tempo parado.
- Ao parar ou pausar, o app avisa.
- No modo Pomodoro, opcional, o app alterna foco e pausa e registra as pausas separadas do tempo de estudo.
- O tempo contado aparece preenchido no registro, e o registro continua funcionando sem cronômetro.

## Boundaries

- Non-goal: bloqueio de distrações no PC (COULD).
- Non-goal: cronômetro no celular.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-4)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Open question: quais as durações de foco e de pausa do Pomodoro, e elas podem ser mudadas? Owner: usuário, ao refinar o épico.
- Decision: 2026-12-24 — entra o Pomodoro opcional, com registro das pausas (usuário aprovou).
- Open question: quantos minutos sem interação contam como inatividade? Owner: usuário, ao refinar o épico.
