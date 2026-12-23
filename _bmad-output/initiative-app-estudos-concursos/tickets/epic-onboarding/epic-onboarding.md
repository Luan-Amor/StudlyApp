---
type: epic
title: "Cadastrar edital, prova e semana-tipo"
parent: "initiative-app-estudos-concursos"
covers: [CAP-1]
okrs: []
invariants: [INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
  - _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/ux-epic-onboarding.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/mockups/cadastro.html
after: []
refined: true
risk: medium
---

# Cadastrar edital, prova e semana-tipo

## Description

Primeiro épico: põe o app web local de pé no Linux e cadastra o que todo o resto usa — o edital em árvore (matéria → assunto → tópico) com o peso de cada matéria, a data da prova e a semana-tipo (trabalho, curso, sono). Também é a casa das decisões de tecnologia e modelo de dados que todos os épicos adotam. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-1.

## Outcome

O usuário abre o app no navegador do computador e, em um cadastro único, deixa registrados edital, pesos, faixa base, data da prova e semana-tipo.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma. (Aqui: o modelo de dados não prevê leitura automática.)

A barra "% do edital fechado" (INV-11) chega a todas as telas pelo épico 5.

## Requirements

- **E01-REQ-01 — Plataforma:** O app deve abrir no navegador de um computador Linux, sem loja de apps nem conta de usuário.
- **E01-REQ-02 — Primeiro acesso:** QUANDO o app abrir sem cadastro concluído, o app deve conduzir o usuário pelos passos edital → data da prova → semana-tipo.
- **E01-REQ-03 — Árvore do edital:** O app deve permitir cadastrar o edital como árvore de matérias, assuntos e tópicos.
- **E01-REQ-04 — Edição da árvore:** O app deve permitir incluir, renomear e excluir matérias, assuntos e tópicos.
- **E01-REQ-05 — Peso:** O app deve exigir um peso numérico maior que zero para cada matéria.
- **E01-REQ-06 — Faixa base:** O app deve permitir marcar quais matérias formam a faixa base.
- **E01-REQ-07 — Data da prova:** O app deve registrar a data da prova informada pelo usuário.
- **E01-REQ-08 — Data passada:** SE a data da prova for anterior a hoje, ENTÃO o app deve recusá-la e explicar o motivo.
- **E01-REQ-09 — Semana-tipo:** O app deve permitir cadastrar, para cada dia da semana, os horários de trabalho, curso e sono.
- **E01-REQ-10 — Horários sobrepostos:** SE duas faixas da semana-tipo se sobrepuserem, inclusive na madrugada, ENTÃO o app deve apontar o conflito e não salvar.
- **E01-REQ-11 — Cadastro incompleto:** SE faltar matéria com tópico, peso, data da prova ou sono em algum dia, ENTÃO o app deve impedir a conclusão e apontar o que falta.
- **E01-REQ-12 — Conclusão:** QUANDO o usuário concluir o cadastro, o app deve sair do onboarding e mostrar a tela inicial.
- **E01-REQ-13 — Persistência:** O app deve manter todos os dados cadastrados depois de fechar o navegador ou reiniciar o computador.
- **E01-REQ-14 — Edição posterior:** O app deve permitir alterar edital, pesos, faixa base, data da prova e semana-tipo depois do onboarding.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Decidir tecnologia e modelo de dados; app vazio abre no Linux | E01-REQ-01 | INV-12 | — |
| **2** | Cadastro do primeiro acesso, salvo e editável | E01-REQ-02 a E01-REQ-14 | — | — |

## Done when

- O app abre no navegador de um computador Linux, sem loja nem conta (E01-REQ-01).
- Num primeiro acesso, o usuário passa por edital → data → semana-tipo e chega à tela inicial (E01-REQ-02, E01-REQ-12).
- Um edital com matérias, assuntos, tópicos, pesos e faixa base é cadastrado, editado e volta igual após reiniciar o computador (E01-REQ-03 a 06, 13, 14).
- Uma data no passado, horários sobrepostos e um cadastro incompleto são recusados com o motivo (E01-REQ-08, 10, 11).
- A decisão de tecnologia e modelo de dados está registrada e serve de base para os épicos 2 a 7 (história 1).

## Boundaries

- Non-goal: gerar e mostrar o 1º ciclo — épico 2 (epic-ciclo-de-estudos); este épico só entrega os dados.
- Non-goal: barra "% do edital fechado" — épico 5 (epic-painel-de-entregas).
- Non-goal: importar o edital a partir de texto (COULD).
- Non-goal: dizer como uma mudança de cadastro reorganiza o ciclo — épico 2.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-1)
- source — _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md, seções "Escopo v1 — MUST" item 1 e "Definições-chave" (peso)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/ux-epic-onboarding.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md (contrato de experiência; vence o protótipo)
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/mockups/cadastro.html

## Notes

- Decision: 2026-12-21 — as decisões de tecnologia e modelo de dados compartilhadas por todos os épicos ficam numa história feita com o usuário (hitl) neste épico, em vez de uma arquitetura à parte (usuário aprovou).
- Decision: 2026-12-21 — sem PRD do épico: projeto pessoal, e a iniciativa e o documento de intenção já definem o onboarding.
- Decision: 2026-12-21 (usuário confirmou) — o peso é um número que o usuário copia do edital (ex.: nº de questões ou pontos da matéria); o app usa só a proporção entre os pesos.
- Decision: 2026-12-21 (usuário confirmou) — o usuário marca a faixa base no cadastro (no caso dele, Português e Raciocínio Lógico); o app não deduz pelo nome.
- Decision: 2026-12-21 (usuário confirmou) — um assunto sem subdivisão no edital é cadastrado com um único tópico de mesmo nome, mantendo os 3 níveis.
- Decision: 2026-12-21 (usuário confirmou) — a semana-tipo é um conjunto de faixas de horário por dia da semana; o que sobra são as janelas livres que o épico 2 usa.
- Decision: 2026-12-21 (usuário confirmou) — sem edital publicado ou data marcada, o usuário cadastra o edital anterior e uma data estimada, e corrige depois (E01-REQ-14).
- Decision: 2026-12-23 (usuário, com Sally) — sono é obrigatório nos sete dias; trabalho e curso são opcionais.
- Decision: 2026-12-23 (usuário, com Sally) — no primeiro acesso o app salva cada valor válido sozinho; na edição posterior cada aba tem o próprio Salvar.
- Decision: 2026-12-23 (usuário, com Sally) — o usuário pode ir a qualquer passo mesmo com faltas; só a conclusão bloqueia.
- Decision: 2026-12-23 (usuário) — visual de cartão-resposta aprovado (DESIGN.md).
