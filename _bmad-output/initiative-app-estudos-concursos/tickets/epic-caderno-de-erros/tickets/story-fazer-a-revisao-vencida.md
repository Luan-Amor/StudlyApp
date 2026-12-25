---
id: 2
type: story
title: "Fazer a revisão vencida e subir de degrau"
parent: epic-caderno-de-erros
covers: [E06-REQ-14, E06-REQ-15, E06-REQ-16, E06-REQ-17, E06-REQ-18, E06-REQ-19, E06-REQ-20]
okrs: []
invariants: [INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
after: [1, "2.2"]
refined: true
hitl: false
risk: high
---

# Fazer a revisão vencida e subir de degrau

## Description

A revisão vencida abre a sessão: aparece como próximo bloco, antes do ciclo. O usuário refaz as erradas, faz questões novas e registra; o assunto sobe de degrau, volta a 1 dia ou sai do caderno.

## Requirements

Os textos dos E06-REQ-14 a 20 do [épico](../epic-caderno-de-erros.md) valem como estão. Detalhes:

- **E06-REQ-14 — Qual primeiro:** O app deve oferecer a primeira de "A fazer", na ordem da história 1.
- **E06-REQ-14 — Ciclo intacto:** O app deve começar, desfazer, registrar e corrigir a revisão sem mudar os blocos pendentes do ciclo.
- **E06-REQ-15 — Duração:** O bloco de revisão deve ter 30 minutos, 10 para refazer as erradas e o resto para 10 questões novas, até a história 3 ajustar isso ao dia.
- **E06-REQ-16 — Recusas:** SE as refeitas faltarem, não forem número ou forem menos que as certas entre elas, ENTÃO o app deve recusar o registro e dizer o motivo no campo.
- **E06-REQ-17 a 20 — Resumo:** O resumo deve dizer a data da próxima revisão, a volta a 1 dia, a saída do caderno ou que a revisão continua vencida.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Atividade | "Revisão (ativo): refazer as erradas por 10 min; depois, questões novas por 20 min" |
| Filtro no QConcursos | "Sintaxe, só as que você errou. Depois, Sintaxe, 10 questões novas" |
| Campos novos | "Questões refeitas" · "Certas nas refeitas" |
| Resumo, avançou | "Próxima revisão em 7 dias, 31/12/2026." |
| Resumo, abaixo de 70% | "Abaixo de 70%, a revisão volta a 1 dia: 25/12/2026." |
| Resumo, saiu | "O assunto saiu do caderno de erros." |
| Resumo, menos de 10 novas | "A revisão continua vencida." |

## Invariants & Boundaries

- Must not change: a sequência, os dias e as durações do ciclo.
- Fora desta história: metade do dia, duração variável e revisões em "Meu ciclo" (história 3).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-14, INV-8 | Uma revisão vencida e o ciclo com blocos | A revisão vem primeiro; depois dela, o ciclo | Teste automático e e2e |
| E06-REQ-14 | Começar e desfazer; registrar; corrigir | Pendentes do ciclo iguais aos de antes | Teste automático |
| E06-REQ-16, INV-3 | 6 refeitas, 0 certas, e 10 novas, 8 certas | Avança | Teste automático |
| E06-REQ-17, 18 | 70% ou mais nos degraus 1, 7 e 30 | 7, 30 e sai | Teste automático |
| E06-REQ-19, INV-6, INV-7 | 60% no degrau 7 | Degrau 1; tópico reaberto | Teste automático |
| E06-REQ-20, INV-5 | 9 novas | Registro gravado; a revisão continua vencida, depois das outras vencidas; sozinha, continua a primeira | Teste automático |
| INV-10 | Revisão de 30 min | 30 min de tempo ativo | Teste automático |

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros.md

## Notes

- Decision: 2026-12-24 — o bloco de revisão só existe no banco depois de começado, fora de qualquer ciclo (`ciclo_id` nulo); desfazer o apaga (agente).
- Decision: 2026-12-24 (agente, D66) — a revisão curta vai para depois das outras vencidas, em vez de continuar a primeira. Quem constrói é o ticket 4.
