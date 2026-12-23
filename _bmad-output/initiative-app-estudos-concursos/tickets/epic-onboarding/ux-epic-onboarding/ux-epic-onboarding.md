---
title: "UX do onboarding: cadastrar edital, prova e semana-tipo"
template: ux-epic
version: 1.1.0
status: final
created: 2026-12-21
updated: 2026-12-23
sources:
  - ../epic-onboarding.md
  - ../tickets/story-fazer-o-cadastro-do-primeiro-acesso.md
  - ../../../initiative-app-estudos-concursos.md
  - ../../../glossary.md
  - ../../../brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md
companions: [EXPERIENCE.md, DESIGN.md]
---

# UX do onboarding: cadastrar edital, prova e semana-tipo

## Table of Contents

- [Context and inherited system](#context-and-inherited-system): de onde vem e o que não existia
- [Screens and IA](#screens-and-ia): telas
- [Flows and journeys](#flows-and-journeys): caminho do primeiro acesso
- [States and edge cases](#states-and-edge-cases): os quatro erros
- [Component and visual deltas](#component-and-visual-deltas): componentes e tokens
- [Microcopy and accessibility](#microcopy-and-accessibility): textos
- [Mockups and visual references](#mockups-and-visual-references): protótipo
- [System impact and deferred](#system-impact-and-deferred): efeitos em outros épicos
- [Open questions](#open-questions): decisões do usuário

## Context and inherited system

Design do [épico de onboarding](../epic-onboarding.md), para a história [Fazer o cadastro do primeiro acesso](../tickets/story-fazer-o-cadastro-do-primeiro-acesso.md). A iniciativa não tem sistema visual. Por isso [DESIGN.md](DESIGN.md) traz tokens próprios. O contrato para construir é [EXPERIENCE.md](EXPERIENCE.md).

## Screens and IA

Três passos (Edital, Data da prova, Semana-tipo), a tela inicial provisória e "Seu cadastro", com as mesmas três partes em abas. Detalhes: [telas](EXPERIENCE.md#information-architecture).

Sem tela própria: plataforma (E01-REQ-01), na história [Decidir tecnologia e modelo de dados](../tickets/story-decidir-tecnologia-e-modelo-de-dados-do-app.md); persistência (E01-REQ-13), nas [regras de salvamento](EXPERIENCE.md#foundation).

## Flows and journeys

```mermaid
flowchart LR
  A[App abre] --> B{Cadastro concluído?}
  B -- não --> E[1 Edital] --> D[2 Data da prova] --> S[3 Semana-tipo]
  S --> C{Falta algo?}
  C -- sim --> L[Lista de faltas] -- clique na falta --> P[Passo e campo certos]
  P --> S
  C -- não --> H[Tela inicial]
  B -- sim --> H
  H -- Editar cadastro --> X[Seu cadastro] -- Voltar --> H
```

Jornadas passo a passo: [fluxos](EXPERIENCE.md#key-flows).

## States and edge cases

| Erro | Resposta em uma linha |
| --- | --- |
| Peso inválido | Motivo abaixo do campo; o valor inválido não é salvo |
| Data passada | Motivo abaixo do campo; hoje é aceito |
| Horários sobrepostos | Nada é salvo; as duas faixas ficam destacadas |
| Cadastro incompleto | Lista de faltas, cada uma com link para o campo |

Regras completas e demais estados: [estados](EXPERIENCE.md#state-patterns).

## Component and visual deltas

Lista de matérias, árvore, barra de desfazer, faixa de horário e abas: [componentes](EXPERIENCE.md#component-patterns). Cores, tipos e formas: [DESIGN.md](DESIGN.md).

## Microcopy and accessibility

Textos prontos: [voz](EXPERIENCE.md#voice-and-tone). Mínimo de teclado, foco e texto: [acessibilidade](EXPERIENCE.md#accessibility-floor).

## Mockups and visual references

[Protótipo clicável](mockups/cadastro.html): todas as telas e 15 estados, pelo seletor do rodapé. Ilustra o EXPERIENCE.md inteiro, que vence em caso de conflito. O protótipo não grava dados: recarregar a página apaga o que foi digitado.

## System impact and deferred

- **Modelo de dados (história 1):** uma faixa precisa poder terminar no dia seguinte, e o cadastro precisa de um estado "ainda não concluído".
- **Semana-tipo (história 2):** a checagem de sobreposição vai além do "mesmo dia" do requisito, porque o sono cruza a meia-noite.
- **Cadastro incompleto (E01-REQ-11):** o épico e a história 2 dizem só "faltar semana-tipo". Agora isso significa faltar sono em algum dos sete dias. Falta levar a regra aos dois (Sofia).
- **História 2:** a nota "sem design de UX" deixou de valer. Falta citar este design no `context` dela (Sofia).
- **Épico 2:** só lê o cadastro salvo; o efeito de uma edição no ciclo continua lá.
- **Épicos 4 e 6:** excluir um tópico que já tem registros precisa de regra própria. Rever quando os registros existirem.
- **Épico 5:** a barra "% do edital fechado" vai entrar no topo destas telas.
- **Adiado:** tema escuro, reordenar por arrastar, colar o edital como texto (COULD da iniciativa).

## Open questions

Nenhuma. Decisões do usuário em 2026-12-23:

- O sono é obrigatório nos sete dias; sem ele, o cadastro não conclui.
- Na edição, cada aba tem o próprio botão Salvar; no primeiro acesso, o app salva sozinho.
- O usuário avança de passo mesmo com faltas; só a conclusão bloqueia.
- O visual de cartão-resposta foi aprovado.
