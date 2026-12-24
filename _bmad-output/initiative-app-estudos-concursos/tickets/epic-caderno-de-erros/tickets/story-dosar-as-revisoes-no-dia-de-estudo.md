---
id: 3
type: story
title: "Dosar as revisões no dia de estudo"
parent: epic-caderno-de-erros
covers: [E06-REQ-21, E06-REQ-22, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26]
okrs: []
invariants: [INV-5, INV-8, INV-9]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: high
---

# Dosar as revisões no dia de estudo

## Description

As revisões vencidas ocupam até metade do dia, com 30 a 60 minutos cada, e o ciclo fica com o resto. As que não cabem passam para o próximo dia de estudo. "Meu ciclo" mostra as de hoje antes dos blocos.

## Requirements

Os textos dos E06-REQ-21 a 26 do [épico](../epic-caderno-de-erros.md) valem como estão. As contas completas e os exemplos estão nas [decisões](../decisoes-autonomas.md) D49 a D58. **T** é o tempo de estudo do dia. Detalhes:

- **E06-REQ-21 — Parte das revisões:** ENQUANTO T for de 60 minutos ou mais, o app deve reservar às revisões a metade de T, arredondada para baixo.
- **E06-REQ-21 — Dia curto:** ENQUANTO T for menor que 60, o app deve reservar 30 minutos com T de 45 a 59, e T inteiro de 15 a 44.
- **E06-REQ-21 — Dia sem estudo:** SE T for menor que 15 minutos, ENTÃO o app deve não marcar revisão para esse dia.
- **E06-REQ-21 — O que já foi feito:** O app deve descontar o tempo já gasto no dia, por revisões e pelo ciclo, como dizem a D51 e a D52.
- **E06-REQ-22 — Empate final:** SE a data e o peso forem iguais, ENTÃO o app deve seguir a ordem do edital.
- **E06-REQ-23 — Quantas cabem:** O app deve pôr uma revisão a cada 30 minutos da parte, no mínimo uma, até o número de vencidas.
- **E06-REQ-23 — Divisão:** O app deve dividir a parte por igual, com diferença máxima de 1 minuto e no máximo 60 minutos por revisão.
- **E06-REQ-23 — Resto da parte:** SE só restarem de 15 a 29 minutos da parte, ENTÃO o app deve oferecer uma revisão com esse tempo; com menos de 15, nenhuma.
- **E06-REQ-23 — Revisão curta:** SE a revisão tiver menos de 10 novas, ENTÃO o app deve descontar os minutos gravados e repeti-la hoje só se couber.
- **E06-REQ-24 — Depois de hoje:** QUANDO acabarem as revisões e os blocos de hoje, o app deve oferecer, como adiantada, a revisão já vencida que cabe no próximo dia de estudo.
- **E06-REQ-24 — Adiantada:** O app deve dar à revisão adiantada a duração e o dia do dia de destino, como diz a D53.
- **E06-REQ-24 — Data no caderno:** O app deve manter a data da revisão que passa de dia; o caderno não muda.
- **E06-REQ-25 — Sequência:** O app deve manter a sequência dos blocos do ciclo e passar para os dias seguintes os que não couberem.
- **E06-REQ-25 — Só hoje:** O app deve dosar só o dia de hoje e refazer cada dia quando ele chega ou quando as revisões de hoje mudam.
- **E06-REQ-25 — Sem mudança:** SE nada mudou desde a última abertura, ENTÃO o app deve não gravar nada no ciclo.
- **E06-REQ-26 — Lista:** "Meu ciclo" deve mostrar, no painel de hoje, as revisões que cabem e não começaram, antes dos blocos e na ordem do E06-REQ-22.
- **E06-REQ-26 — As que passam:** "Meu ciclo" deve dizer quantas revisões vencidas não cabem hoje, no fim do painel de hoje ou, sem ele, acima dos dias.

O bloco de revisão mantém as regras da história 2: um terço da duração para refazer as erradas e uma questão nova a cada 3 minutos do bloco, de 10 a 20.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Linha em "Meu ciclo" | "Revisão" · "Atos" · "Direito" · "30 min · 10 questões novas" · "Refaça as erradas nos primeiros 10 min" |
| Total do dia | "Revisões 1 h · Base 24 min · Específicas 36 min"; parte zerada não aparece |
| Não cabem hoje | "1 revisão passa para o próximo dia de estudo." · "3 revisões passam para o próximo dia de estudo." |
| Sem dia de estudo até a prova | "1 revisão não cabe até a data da prova." · "3 revisões não cabem até a data da prova." |
| Só revisões hoje | O painel de hoje aparece só com elas |
| Sem painel de hoje | A frase vira nota acima dos dias; os textos de lista vazia continuam |
| Revisão em andamento | Não aparece em "Meu ciclo"; o tempo dela já está descontado |
| Adiantada, na tela inicial | O aviso que já existe: "Nada pendente para hoje. Este bloco é de amanhã, … Se quiser, adiante." |
| Faltam limites, ou prova passada | Como hoje, sem revisões |

## Invariants & Boundaries

- Binding invariants: `INV-5` (bloco mínimo), `INV-8` (dívida primeiro), `INV-9` (atraso desloca)
- Must not change: a regra dos degraus; as abas e os textos do caderno; a sequência do ciclo; os dias sem revisão.
- Começar, desfazer e registrar uma revisão com 10 ou mais novas não mudam os pendentes. Registrar uma curta pode mudar a duração, a leitura e o dia deles; corrigi-la os devolve (D58).
- Fora desta história: reservar tempo de revisão nos dias futuros (D54); marcar no caderno as que não cabem (D56).

## Verification

Nos exemplos, a base tem 40% dos pesos e as específicas, 60%.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-21, 23, 25 | Uma vencida, com T de 14, 20, 31, 40, 44, 45, 60, 120 e 240 | Revisão de 0, 20, 31, 40, 44, 30, 30, 60 e 60 min; ciclo de 0, 0, 0, 0, 0, 15, 30, 60 e 180 | Teste automático |
| E06-REQ-21, 23, 24 | 5 vencidas, com T de 60, 120, 240 e 250 | 30; 30 + 30; 30 × 4; 32 + 31 + 31 + 31. Passam 4, 3, 1 e 1 | Teste automático |
| E06-REQ-25 | T de 120 e duas vencidas; T de 60 e uma | Base 24 e específicas 36; base 0 e específicas 30 | Teste automático |
| E06-REQ-21 | T de 0 a 960, de 1 a 20 vencidas | Revisões mais ciclo nunca passam de T; com T de 60 ou mais, as revisões não passam da metade | Teste automático |
| E06-REQ-22, 24 | Datas diferentes; mesma data com pesos diferentes; tudo igual | Mais antiga; maior peso; ordem do edital. As que passam mantêm a ordem no dia seguinte | Teste automático |
| E06-REQ-23, INV-5 | Uma vencida e revisão curta: T de 60 com 5 e com 20 min; T de 120 com 20 min | Volta com 25; não volta e o ciclo tem 40 (16 / 24); volta com 40 e o ciclo tem 60 | Teste automático |
| E06-REQ-21 | T de 120, duas vencidas, com 60, 80, 100 e 106 min do ciclo já feitos | 30 + 30; uma de 40; uma de 20; nenhuma | Teste automático |
| E06-REQ-24, INV-8 | Hoje T de 60, amanhã 120, 5 vencidas | Revisão de 30, ciclo de hoje, duas revisões de 30 com o dia de amanhã, ciclo de amanhã | Teste automático |
| E06-REQ-24 | Hoje T de 0, amanhã 240, uma vencida; outra só vence amanhã | A vencida é oferecida com o aviso de amanhã; a outra não é adiantada | Teste automático |
| E06-REQ-24 | Só há dia de estudo depois da prova | A revisão não é oferecida; "Meu ciclo" diz que ela não cabe até a data da prova | Teste automático |
| E06-REQ-21, 24 | T de 40 todo dia e duas vencidas | Uma de 40 hoje, a outra amanhã; no terceiro dia, o ciclo recebe 40 | Teste automático |
| E06-REQ-25, INV-9 | Começar, desfazer, registrar com 10 novas; registrar curta e corrigir | Pendentes iguais aos de antes no fim de cada caminho; a sequência nunca muda | Teste automático |
| E06-REQ-25 | O dia vira sem pendente atrasado e com revisão vencida; depois, abrir de novo | O ciclo de hoje encolhe na mesma sequência; a segunda abertura não grava nada | Teste automático |
| E06-REQ-26 | "Meu ciclo" com revisões que cabem e que passam; só revisões; dia sem estudo | Linhas, total e frase como na tabela de textos, no singular e no plural | Teste e2e |
| E06-REQ-26 | Janela de 375 px | As linhas de revisão não criam rolagem lateral | Teste e2e |

Verify: com T de 120 e três revisões vencidas, "Meu ciclo" mostra duas de 30 min antes dos blocos e diz que uma passa. A tela inicial oferece as duas e, depois, o ciclo.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros.md
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md, D49 a D58
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Caderno de erros
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, section Meu ciclo

## Notes

- Decision: 2026-12-24 (agente, D49) — com T de 60 ou mais, a parte das revisões é a metade; abaixo disso, vale a revisão garantida.
- Decision: 2026-12-24 (agente, D50) — de 31 a 44 min, a revisão absorve a sobra que não daria um bloco.
- Decision: 2026-12-24 (agente, D51) — a concluída e a em andamento gastam a duração planejada; a curta, os minutos gravados; a garantia não se renova no dia.
- Decision: 2026-12-24 (agente, D52) — as revisões ficam no que sobra do dia depois do ciclo já feito.
- Decision: 2026-12-24 (agente, D53) — depois dos blocos de hoje, a revisão já vencida é adiantada antes do ciclo do dia seguinte.
- Decision: 2026-12-24 (agente, D54) — só hoje é dosado; os dias futuros aparecem sem revisões.
- Decision: 2026-12-24 (agente, D55) — textos e lugar das revisões em "Meu ciclo".
- Decision: 2026-12-24 (agente, D56) — a aba "A fazer" não muda.
- Decision: 2026-12-24 (agente, D57) — com T de 15 a 44, a matéria nova só anda nos dias sem revisão vencida.
- Decision: 2026-12-24 (agente, D58) — substitui, a partir desta história, "os dias e as durações do ciclo" no "Must not change" da história 2; a sequência continua protegida.
- Risco alto: a conta mexe na distribuição do ciclo e no próximo bloco. Conferência extra: simular 60 dias, com revisões boas, ruins e curtas, sem passar de T e sem perder bloco do ciclo.
- Os testes da história 2 com duas revisões no mesmo dia, ou com a curta de volta na hora, precisam de um dia maior. As verificações não podem ser afrouxadas.
- A revisão curta fica `feito` no banco. O desconto do dia precisa distingui-la pela contagem de novas, ou gastará a duração planejada.
