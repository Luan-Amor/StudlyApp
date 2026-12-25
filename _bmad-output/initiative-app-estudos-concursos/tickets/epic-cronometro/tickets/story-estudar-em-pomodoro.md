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
- **E07-REQ-34 — Tempo devolvido:** SE "Eu estava estudando" passar do fim de um foco, ou de mais de um, ENTÃO o app deve começar uma só pausa, na hora do clique, se ainda faltarem 10 minutos ou mais para terminar. Senão, deve seguir no foco, sem pausa.
- **E07-REQ-34 — Troca sem pausa:** SE essa devolução não começar pausa, ENTÃO o app deve gravar na mesma transação uma pausa `pomodoro` de 0 s, com início e fim na hora do clique, também quando ela terminar o cronômetro. Uma linha basta para todas as trocas passadas; com um foco só, nenhuma. Ela não aparece no painel, em notificação nem no resumo, e não adia o fim.
- **E07-REQ-34 — Qual troca falta:** O app deve considerar por vir só a troca cujo tempo contado é maior que o contado no começo da última pausa do Pomodoro; sem nenhuma pausa, todas. O número do foco sai do tempo contado, não do número de pausas.
- **E07-REQ-34 — Devolver depois de corrigir:** SE o cronômetro estiver parado por "Corrigir registro", ENTÃO devolver não deve gravar nada do Pomodoro. "Continuar" começa a pausa, ou grava a de 0 s, na hora do clique, pela mesma regra dos 10 minutos; se já terminou, fica terminado.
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
| Região de status, em foco, com dois ou mais focos (ao começar, ao continuar, na volta sozinha e em "Voltar ao foco") | "Foco 1 de 2.", no lugar de "Cronômetro contando."; só leitor de tela |
| Região de status, contando com um foco só | "Cronômetro contando."; só leitor de tela |
| Região de status, na pausa do Pomodoro | "Pausa de 5 min.", com a duração gravada, sem mudar durante a pausa; só leitor de tela |
| Região de status, depois de devolver e começar a pausa | "15 min devolvidos.", visível, e "Pausa de 5 min.", na mesma atualização |
| Região de status, depois de devolver sem pausa | "36 min devolvidos.", visível, e "Foco 2 de 2.", na mesma atualização |
| Notificação do começo da pausa | Título "Hora da pausa"; texto "5 min de pausa. O foco volta às 14:42." |
| Notificação do fim da pausa | Título "Fim da pausa"; texto "Foco 2 de 2, de 31 min.", com os minutos que faltam do foco quando a pausa acaba, arredondados para cima |
| Falha em "Voltar ao foco" | "Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo." |
| Resumo | "Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas." |

Na pausa do Pomodoro, a linha de horário mantém o fim previsto. No foco e na pausa, esse fim, já com as pausas do Pomodoro, ganha "de amanhã" como na história 1 (D92). Pausado pelo usuário ou por inatividade, valem os textos das histórias 1 e 2, inclusive com o dia quando a pausa começou em outro (D91); neles, "Faltam" é até terminar o bloco. A notificação do começo da pausa mostra só a hora. "Voltar ao foco" é secundário.

Pausado e terminado, a região de status segue as histórias 1 e 2. "15 min devolvidos." sai na mudança seguinte de estado ou no próximo clique do cronômetro, e só aparece na aba do clique. A linha sob a opção, antes de "Começar", continua com os minutos planejados.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: o modo "Com cronômetro"; o tempo de estudo do bloco, que é o mesmo nos dois modos; o esquema 8; as horas de "Minhas entregas".
- Com o relógio atrasado, a pausa que começa no clique, também a de 0 s, nunca começa antes do início do bloco nem do fim da última pausa (D97).
- Quem construir deve levar para `decisao-tecnologia-e-dados.md`, seção "Cronômetro do bloco":
  - na lista abaixo da tabela, este texto exato da D97: "**Troca sem pausa (D97):** pausa `pomodoro` com início igual ao fim quer dizer que um foco acabou sem descanso, porque o tempo devolvido deixou menos de 10 min por contar ou terminou o cronômetro. Também é o que fica se "Voltar ao foco" for acionado no segundo em que a pausa começou. Não soma tempo nem aparece na tela.";
  - nas linhas de `modo` e de `tipo` da tabela, a retirada do trecho que diz que `pomodoro` ainda é recusado ou não é gravado.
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
| E07-REQ-32, 34, 18 | Sem uso desde 14:20; devolver às 14:51 | Contado 46: pausa de 14:51 a 14:56 e fim às 15:06; "Pausas: 5 min do Pomodoro." | Teste automático |
| E07-REQ-32, 34, 18 | O mesmo, devolvendo às 14:56; e às 15:03 | Contado 51: "Foco 2 de 2. Faltam 05:00 para terminar." e fim às 15:01; contado 56: terminado. Nos dois, uma pausa `pomodoro` de 0 s no banco, na hora do clique, e resumo sem "Pausas:" | Teste automático |
| E07-REQ-34 | Bloco de 60 min, sem uso desde 14:20; devolver às 14:40 | Pausas de 14:40 a 14:45 e de 15:00 a 15:05; depois da primeira, "Foco 2 de 3. Faltam 15:00 para a pausa."; termina às 15:15 com 60 | Teste automático |
| E07-REQ-34, 18 | O mesmo, devolvendo às 14:55; e às 14:56 | Uma só pausa, de 14:55 a 15:00, depois "Foco 3 de 3. Faltam 10:00 para terminar.", fim às 15:10 e "Pausas: 5 min do Pomodoro."; sem pausa, com uma só linha de 0 s, "Foco 3 de 3. Faltam 09:00 para terminar." e fim às 15:05 | Teste automático |
| E07-REQ-32, 34 | Bloco de 30 min, sem uso desde 14:20; devolver às 14:33 | Contado 28, fim às 14:35, sem nenhuma pausa `pomodoro` no banco | Teste automático |
| E07-REQ-34 | Sem uso desde 14:20; salvar às 14:36, corrigir, devolver e só depois "Continuar", às 14:40 | Antes de "Continuar", `parado_em` 14:36, nenhuma pausa `pomodoro` e "Cronômetro pausado por você às 14:36. Faltam 25:00."; depois, pausa sua de 14:36 a 14:40, do Pomodoro de 14:40 a 14:45 e fim às 15:10 | Teste automático |
| E07-REQ-34 | O mesmo, salvando às 14:56 e com "Continuar" às 15:00; e salvando às 15:03 | Linha de 0 s só às 15:00, "Foco 2 de 2. Faltam 05:00 para terminar." e fim às 15:05; terminado com 56, sem pausa `pomodoro` | Teste automático |
| E07-REQ-05, 34 | Região de status: começar; pausar e continuar; volta sozinha; "Voltar ao foco"; bloco de 30 min | "Foco 1 de 2." nos três primeiros; "Foco 2 de 2."; "Cronômetro contando." | Teste e2e |
| E07-REQ-34 | Região de status: sem uso de 14:20 a 14:35 e devolver às 14:36; sem uso desde 14:20 e devolver às 14:56 | "15 min devolvidos." e "Pausa de 5 min."; "36 min devolvidos." e "Foco 2 de 2.". Nos dois, só a primeira frase é visível | Teste e2e |
| E07-REQ-10 | Com permissão, sem uso de 14:20 a 14:35: devolver às 14:36; às 14:36:20. Bloco de 60 min sem uso desde 14:20: devolver às 14:40 | Nenhuma notificação no clique; no fim da pausa, "Foco 2 de 2, de 25 min." nos dois primeiros, também com o aviso 60 s atrasado; "Foco 2 de 3, de 15 min." | Teste automático |
| E07-REQ-10 | Permissão dada, até o fim; "Voltar ao foco" com clique | Uma notificação por troca e uma no fim, com os textos certos; nenhuma pelo clique | Teste e2e |
| E07-REQ-17, 19 | Salvar às 14:32, corrigir às 14:33 e continuar às 14:40 | "Cronômetro pausado por você às 14:32. Faltam 31:00."; depois "Foco 2 de 2. Faltam 31:00 para terminar." e fim às 15:11; Pomodoro de 14:30 a 14:32 e pausa sua de 14:32 a 14:40 | Teste automático |
| E07-REQ-31 | Pausar às 14:20 de 24 de dezembro; olhar em 25 | "Cronômetro pausado por você ontem, às 14:20. Faltam 41:00." | Teste automático |
| E07-REQ-09 | A mesma pausa; "Continuar" às 23:45 de 25; olhar às 23:50, no foco, e às 23:56, na pausa do Pomodoro | "Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã." nos dois | Teste automático |
| INV-10 | Bloco de 56 min em Pomodoro, registrado no fim | "Minhas entregas" soma 56, sem as pausas | Teste automático |

Verify: em um bloco de 56 min com Pomodoro, o app avisa a pausa depois de 25 minutos, volta ao foco sozinho 5 minutos depois e termina com 56 minutos de estudo. O resumo mostra a pausa à parte.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D71, D74 a D81, D88, D89, D91, D92, D94, D96 a D101, D104)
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
- Decision: 2026-12-25 (agente, D97) — tempo devolvido que passa do fim do foco só abre pausa, na hora do clique, se faltarem 10 min ou mais; senão, o foco segue e o banco guarda uma pausa `pomodoro` de 0 s, que não aparece na tela. Altera a D71 só nesse ponto. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D98) — devolver passando de duas trocas abre uma só pausa, que vale por todas; o número do foco sai do tempo contado. Substitui a condição da D88, sem mudar o resultado dela. Custo aceito: em bloco de 60 min, devolver com 46 a 49 min contados dá pausa, foco de 1 a 4 min e outra pausa.
- Decision: 2026-12-25 (agente, D99) — "Fim da pausa" diz os minutos que faltam do foco quando a pausa acaba, arredondados para cima; a linha sob a opção continua com o planejado.
- Decision: 2026-12-25 (agente, D100) — com dois ou mais focos, a região de status anuncia "Foco 1 de 2." no lugar de "Cronômetro contando."; depois de devolver, traz também "15 min devolvidos.", visível. Completa a D75.
- Decision: 2026-12-25 (agente, D101) — leitura do uso que falha é repetida uma vez, pode começar uma pausa por inatividade e nunca termina uma. Altera a D69 e completa a D96. O usuário deve conferir. Vale igual em Pomodoro. Quem constrói é o ticket 4.
- Decision: 2026-12-25 (agente, D104) — "Eu estava estudando" continua a sair quando começa a pausa do Pomodoro. O usuário deve conferir. Nada muda nesta história.
- Decision: 2026-12-25 (agente) — espera a história 2: quem não volta da pausa é tratado pela inatividade, e a devolução de tempo pode começar uma pausa.
