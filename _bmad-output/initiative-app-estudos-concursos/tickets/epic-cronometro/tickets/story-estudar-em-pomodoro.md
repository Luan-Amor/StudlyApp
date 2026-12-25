---
id: 3
type: story
title: "Estudar em Pomodoro"
parent: epic-cronometro
covers: [E07-REQ-01, E07-REQ-03, E07-REQ-05, E07-REQ-09, E07-REQ-10, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-31, E07-REQ-32, E07-REQ-33, E07-REQ-34, E07-REQ-35, E07-REQ-36]
okrs: []
invariants: [INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: medium
---

# Estudar em Pomodoro

## Description

O usuário escolhe "Pomodoro" e o app alterna sozinho focos de 25 minutos e pausas de 5, avisando a cada troca. As pausas usam o banco da história 1 e ficam registradas à parte: o tempo de estudo do bloco não muda.

## Requirements

Os textos dos E07-REQ-31 a 36 do [épico](../epic-cronometro.md) valem como estão. Detalhes:

- **E07-REQ-01 — Terceira opção:** O grupo "Cronômetro" deve ganhar a opção "Pomodoro", lembrada como as outras.
- **E07-REQ-03 — Durações gravadas:** QUANDO o bloco começar em Pomodoro, o app deve gravar com o cronômetro os minutos de foco e de pausa usados.
- **E07-REQ-31 — Tempo de estudo:** Os focos devem somar a duração do bloco, sem contar as pausas.
- **E07-REQ-31 — Pausa no meio:** SE o foco for pausado pelo usuário ou por inatividade, ENTÃO o app deve continuá-lo de onde parou.
- **E07-REQ-32 — Quando há pausa:** QUANDO 25 minutos forem contados, o app deve começar uma pausa só se ainda faltarem 10 minutos ou mais.
- **E07-REQ-32 — Um foco só:** SE o bloco tiver menos de 35 minutos, ENTÃO o app deve usar um foco só, sem pausa.
- **E07-REQ-34 — Hora exata:** O app deve trocar na hora exata, mesmo com a página ou o app fechados.
- **E07-REQ-34 — Durante a pausa:** ENQUANTO durar a pausa do Pomodoro, o app não deve oferecer "Pausar" nem medir inatividade.
- **E07-REQ-34 — Tempo devolvido:** SE "Eu estava estudando" passar do fim do foco, ENTÃO o app deve começar a pausa na hora do clique.
- **E07-REQ-35 — Sinal:** O app deve tratar "Voltar ao foco" como uso do computador.
- **E07-REQ-05 — Estado:** O painel deve dizer o número do foco atual, o total de focos e quanto falta para a pausa ou o fim.
- **E07-REQ-09 — Fim previsto:** O app deve somar ao fim previsto as pausas do Pomodoro em curso e as que ainda virão.
- **E07-REQ-10 — Notificações:** ONDE houver permissão, o app deve notificar uma vez cada troca automática, e não a feita com clique.
- **E07-REQ-17 — Registrar na pausa:** QUANDO o bloco for registrado durante a pausa do Pomodoro, o app deve terminá-la na hora de salvar.
- **E07-REQ-18 — Ordem:** O resumo deve mostrar as pausas do Pomodoro antes das outras.
- **E07-REQ-19 — Pausa cortada:** QUANDO o usuário corrigir esse registro e continuar, o app deve começar o foco seguinte, sem repetir a pausa.

## Telas e textos

| Situação | Texto | Botões do cronômetro | Título da aba |
| --- | --- | --- | --- |
| Foco, com pausa depois | "Foco 1 de 2. Faltam 12:30 para a pausa." | "Pausar" | "13 min · Studly" |
| Último foco | "Foco 2 de 2. Faltam 30:59 para terminar." | "Pausar" | "31 min · Studly" |
| Pausa do Pomodoro | "Pausa. O foco volta sozinho em 04:10." | "Voltar ao foco" | "Pausa · Studly" |
| Um foco só | Os textos de "Contando" da história 1 | "Pausar" | "20 min · Studly" |

| Situação | Texto |
| --- | --- |
| Sob a opção, 56 min | "2 focos, de 25 e 31 min, com pausa de 5 min entre eles." |
| Sob a opção, 60 min | "3 focos, de 25, 25 e 10 min, com pausas de 5 min entre eles." |
| Sob a opção, 15 a 34 min | "Este bloco cabe em um foco só, sem pausa." |
| Anúncios ao leitor de tela | "Pausa de 5 min." · "Foco 2 de 2." |
| Notificação do começo da pausa | Título "Hora da pausa"; texto "5 min de pausa. O foco volta às 14:42." |
| Notificação do fim da pausa | Título "Fim da pausa"; texto "Foco 2 de 2, de 31 min." |
| Falha em "Voltar ao foco" | "Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo." |
| Resumo | "Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas." |

Na pausa do Pomodoro, a linha de horário mantém o fim previsto. No foco e na pausa, esse fim, já com as pausas do Pomodoro, ganha "de amanhã" como na história 1 (D92). Pausado pelo usuário ou por inatividade, valem os textos das histórias 1 e 2, inclusive com o dia quando a pausa começou em outro (D91); neles, "Faltam" é até terminar o bloco. A notificação do começo da pausa mostra só a hora. "Voltar ao foco" é secundário.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: o modo "Com cronômetro"; o tempo de estudo do bloco, que é o mesmo nos dois modos; o esquema 8; as horas de "Minhas entregas".
- Fora desta história: pausa longa; mudar 25 e 5 pela tela; estender a pausa ou pausar durante ela.

## Verification

Salvo indicação, bloco de 56 min começado às 14:05:00 em Pomodoro, com uso do computador o tempo todo.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-31, 32, 33 | Blocos de 15, 34, 35, 45, 50, 56, 59 e 60 min | Focos 15; 34; 25 + 10; 25 + 20; 25 + 25; 25 + 31; 25 + 34; 25 + 25 + 10, com o texto certo sob a opção | Teste automático |
| E07-REQ-01, 03 | Marcar "Pomodoro", recarregar e começar | A opção continua marcada; o cronômetro guarda 25 e 5 | Teste e2e |
| E07-REQ-05, 09, 34 | Olhar às 14:17:30, 14:30:50 e 14:35:01 | "Foco 1 de 2. Faltam 12:30 para a pausa."; "Pausa. O foco volta sozinho em 04:10."; "Foco 2 de 2. Faltam 30:59 para terminar."; fim previsto 15:06 nos três | Teste e2e |
| E07-REQ-31, 34 | Bloco de 60 min até o fim | Pausas de 14:30 a 14:35 e de 15:00 a 15:05; termina às 15:15 com 60 | Teste automático |
| E07-REQ-31, 34 | Página e app fechados por menos de 5 min, das 14:28 às 14:32 | Pausa gravada de 14:30 a 14:35 | Teste automático |
| E07-REQ-35 | "Voltar ao foco" às 14:32; clicar duas vezes; servidor parado | Pausa de 14:30 a 14:32 e fim às 15:03; uma mudança só; texto de falha, e a pausa segue | Teste automático e e2e |
| E07-REQ-36 | Sem uso de 14:30 a 14:50 | Pausa do Pomodoro até 14:35 e por inatividade de 14:35 a 14:50; termina às 15:21 | Teste automático |
| E07-REQ-31, 17, 18 | Sem uso de 14:20 a 14:27; registrar no fim | Pausa do Pomodoro de 14:37 a 14:42; termina às 15:13; 56 min, `ajustado` 0; "Pausas: 5 min do Pomodoro e 7 min por inatividade." | Teste automático e e2e |
| E07-REQ-34 | O mesmo, com "Eu estava estudando" às 14:28; sem uso de 14:20 a 14:35 e devolver às 14:36 | Pausa de 14:30 a 14:35 e fim às 15:06; pausa de 14:36 a 14:41 e fim às 15:06 | Teste automático |
| E07-REQ-10 | Permissão dada, até o fim; "Voltar ao foco" com clique | Uma notificação por troca e uma no fim, com os textos certos; nenhuma pelo clique | Teste e2e |
| E07-REQ-17, 19 | Salvar às 14:32, corrigir às 14:33 e continuar às 14:40 | "Cronômetro pausado por você às 14:32. Faltam 31:00."; depois "Foco 2 de 2. Faltam 31:00 para terminar." e fim às 15:11; Pomodoro de 14:30 a 14:32 e pausa sua de 14:32 a 14:40 | Teste automático |
| E07-REQ-31 | Pausar às 14:20 de 24 de dezembro; olhar em 25 | "Cronômetro pausado por você ontem, às 14:20. Faltam 41:00." | Teste automático |
| E07-REQ-09 | A mesma pausa; "Continuar" às 23:45 de 25; olhar às 23:50, no foco, e às 23:56, na pausa do Pomodoro | "Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã." nos dois | Teste automático |
| INV-10 | Bloco de 56 min em Pomodoro, registrado no fim | "Minhas entregas" soma 56, sem as pausas | Teste automático |

Verify: em um bloco de 56 min com Pomodoro, o app avisa a pausa depois de 25 minutos, volta ao foco sozinho 5 minutos depois e termina com 56 minutos de estudo. O resumo mostra a pausa à parte.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D74 a D81, D88, D91, D92)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Registro de fim de bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D74) — a escolha fica no painel do próximo bloco, começa em "Sem cronômetro", lembra a última opção e não muda no meio do bloco. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D75) — contagem regressiva em minutos e segundos no painel; título da aba com o que falta; leitor de tela só ouve mudanças de estado. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D76) — o cronômetro termina quando o tempo contado chega à duração, então as pausas adiam o fim previsto. Só com cronômetro, E04-REQ-31 e E04-REQ-32 usam esse fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D77) — painel e título sempre; com permissão, uma notificação por acontecimento, sem som e sem repetir.
- Decision: 2026-12-25 (agente, D78) — foco de 25 min e pausa de 5 min, sem pausa longa e sem campo para mudar; as durações usadas ficam gravadas. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D79) — os focos somam a duração e as pausas ficam por fora; sobra menor que 10 min se junta ao último foco; a troca é automática. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D80) — esquema 8 com as tabelas `cronometro` e `pausa`, só acrescentadas; os três tipos de pausa são gravados com início e fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D81) — as pausas aparecem no painel e no fim do resumo; "Minhas entregas" não muda.
- Decision: 2026-12-25 (agente, D88) — ao continuar depois de corrigir, a pausa do Pomodoro cortada pelo registro vale como feita, e vem o foco seguinte.
- Decision: 2026-12-25 (agente, D91) — pausa que começou em outro dia mostra o dia ("ontem" ou "em 23 de dezembro"); a de hoje mostra só a hora; a notificação usa a data, nunca "ontem".
- Decision: 2026-12-25 (agente, D92) — com cronômetro, bloco começado antes de hoje e com fim previsto depois de hoje mostra a hora com "de amanhã"; os outros casos ficam como estão.
- Decision: 2026-12-25 (agente, D94) — terminado o cronômetro, somem o texto da volta e "Eu estava estudando": o contado já é a duração. Pedido atrasado é aceito, sem mudar o tempo. Altera a D71 só nesse ponto.
- Decision: 2026-12-25 (agente, D96) — além de a cada 30 s, o servidor lê 4 min 59 s e 5 min depois do último sinal, do início ou do fim da última pausa, e 29 min 59 s depois do começo da pausa por inatividade. Completa a D69.
- Decision: 2026-12-25 (agente) — espera a história 2: quem não volta da pausa é tratado pela inatividade, e a devolução de tempo pode começar uma pausa.
