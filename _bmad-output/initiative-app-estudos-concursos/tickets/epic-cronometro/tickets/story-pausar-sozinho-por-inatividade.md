---
id: 2
type: story
title: "Pausar sozinho por inatividade"
parent: epic-cronometro
covers: [E07-REQ-10, E07-REQ-11, E07-REQ-17, E07-REQ-18, E07-REQ-24, E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30]
okrs: []
invariants: [INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1]
refined: true
hitl: false
risk: medium
---

# Pausar sozinho por inatividade

## Description

Se o computador inteiro fica 5 minutos sem uso, o cronômetro da história 1 pausa sozinho, desconta o tempo parado e avisa. Estudar no QConcursos, em outra aba ou janela, não pausa; quem lia ou escrevia no papel devolve o tempo com um clique.

## Requirements

Os textos dos E07-REQ-24 a 30 do [épico](../epic-cronometro.md) valem como estão. "Sinal" é o último uso do computador. Detalhes:

- **E07-REQ-24 — Outra aba ou janela:** ENQUANTO o usuário usar outra aba, janela ou programa, como o QConcursos, o app deve continuar a contagem.
- **E07-REQ-24 — Tela bloqueada:** O app não deve tratar tela bloqueada ou apagada como caso próprio: vale só a falta de sinal.
- **E07-REQ-24 — Quem lê:** O servidor deve ler o tempo sem uso do computador a cada 30 s, só com cronômetro em andamento e não terminado.
- **E07-REQ-24 — Botões:** O app deve tratar como sinal "Começar", "Pausar", "Continuar" e "Eu estava estudando".
- **E07-REQ-24 — Pausa sua:** ENQUANTO o usuário mantiver o cronômetro pausado, o app não deve medir inatividade.
- **E07-REQ-25 — Menos de 5 minutos:** SE o uso voltar antes de 5 minutos, ENTÃO o app deve contar o intervalo inteiro.
- **E07-REQ-25 — Limite do começo:** O app não deve começar a pausa antes do início do bloco nem do fim da pausa anterior.
- **E07-REQ-25 — Fim antes:** SE o tempo contado chegar à duração antes de 5 minutos sem uso, ENTÃO o app deve terminar sem descontar nada.
- **E07-REQ-26 — Hora da volta:** O app deve terminar a pausa na hora do primeiro sinal, e não na hora em que o percebeu.
- **E07-REQ-26 — Antes do sinal:** ENQUANTO a pausa por inatividade estiver aberta, o painel deve oferecer "Continuar".
- **E07-REQ-27 — Hora do clique:** O app deve terminar a pausa longa na hora em que o usuário acionar "Continuar".
- **E07-REQ-28 — Quando aparece:** O app deve oferecer "Eu estava estudando" para a última pausa por inatividade, aberta ou fechada, até devolvê-la ou começar outra pausa.
- **E07-REQ-28 — Pausa aberta:** QUANDO a pausa devolvida estiver aberta, o app deve terminá-la e voltar a contar.
- **E07-REQ-28 — Teto:** SE o tempo devolvido completar a duração do bloco, ENTÃO o app deve terminar o cronômetro.
- **E07-REQ-28 — Não ajusta:** O app deve manter o registro como não ajustado depois de devolver tempo.
- **E07-REQ-28 — Depois de corrigir:** SE o cronômetro estiver parado por "Corrigir registro", ENTÃO o app deve devolver o tempo e mantê-lo pausado.
- **E07-REQ-28 — Falha:** SE a devolução falhar, ENTÃO o app deve manter o estado, avisar e permitir tentar de novo.
- **E07-REQ-29 — Volta do app:** QUANDO o app voltar, ele deve pausar desde o último sinal gravado, com o mesmo resultado de quem percebeu na hora.
- **E07-REQ-30 — Três falhas:** SE três leituras seguidas falharem, ENTÃO o app deve mostrar o aviso e usar a hora de cada leitura como sinal.
- **E07-REQ-30 — Recuperar:** QUANDO uma leitura der certo, o app deve retirar o aviso.
- **E07-REQ-10 — Notificações:** ONDE houver permissão, o app deve notificar uma vez quando pausar e uma vez quando voltar sozinho.
- **E07-REQ-10 — Aviso superado:** SE a página só perceber a pausa depois da volta, ENTÃO o app deve notificar só a volta.
- **E07-REQ-11 — Substituição:** O app deve deixar de contar o tempo fechado de 5 minutos ou mais, que a história 1 contava.
- **E07-REQ-17 — Devolvida:** O app deve guardar a pausa devolvida no banco, marcada, fora da soma das pausas.
- **E07-REQ-18 — Texto:** O resumo deve mostrar os minutos por inatividade antes dos minutos de pausa do usuário.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Pausado por inatividade | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00." |
| Pausado por inatividade desde ontem | "Cronômetro pausado: sem uso do computador desde ontem, às 14:20. Faltam 41:00." |
| Pausado por inatividade desde antes de ontem | "Cronômetro pausado: sem uso do computador desde 23 de dezembro, às 14:20. Faltam 41:00." |
| Botões | "Continuar", secundário, e "Eu estava estudando", discreto |
| Título da aba, pausado | "Pausado · Studly" |
| Depois da volta | "Você ficou 7 min sem usar o computador, das 14:20 às 14:27. Esse tempo não conta." e "Eu estava estudando" |
| Depois da volta, pausa inteira em outro dia | "Você ficou 7 min sem usar o computador ontem, das 14:20 às 14:27." · "Você ficou 7 min sem usar o computador em 23 de dezembro, das 14:20 às 14:27." |
| Depois da volta, pausa que virou o dia | "Você ficou 20 min sem usar o computador, de ontem, às 23:50, até hoje, às 00:10." · "Você ficou 20 min sem usar o computador, de 23 de dezembro, às 23:50, até ontem, às 00:10." |
| Depois de devolver, na região de status | "7 min devolvidos." |
| Falha ao devolver | "Não consegui devolver o tempo. Confira se o app ainda está rodando e tente de novo." |
| Sem detecção | "Este computador não informa quando você para. Pause o cronômetro ao parar." |
| Notificação da pausa, que fica na tela | Título "Cronômetro pausado"; texto "Sem uso do computador desde 14:20. Esse tempo não conta." |
| Notificação da pausa que começou antes do dia em que ela sai | O mesmo título; texto "Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta." |
| Notificação da volta sozinho | Título "Cronômetro de volta"; texto "7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco." |
| Resumo | "Pausas: 7 min por inatividade e 3 min suas." |

Nos textos de depois da volta em outro dia, só a primeira frase muda: "Esse tempo não conta." e "Eu estava estudando" ficam. A notificação usa sempre a data, nunca "ontem", porque fica parada na tela. De resto, o dia segue as regras da história 1, inclusive "de amanhã" no fim previsto depois de voltar ou devolver tempo.

Devolver e continuar com clique não geram notificação. Anúncios, título e o resto do painel seguem a história 1.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: a pausa do usuário, o fim, o registro e a correção da história 1; o esquema 8; bloco sem cronômetro, que nunca lê o uso do computador.
- O app só lê há quanto tempo o computador está sem uso: nunca o que foi digitado, nem qual programa está aberto.
- Prazo do aviso: até 30 s depois dos 5 minutos no servidor, mais até 10 s com a aba visível ou 60 s escondida.
- Fora desta história: Pomodoro (história 3); mudar os 5 ou os 30 minutos pela tela; detecção fora do GNOME.

## Verification

Bloco de 56 min começado às 14:05:00, último sinal às 14:20:00. O teste controla o relógio e a leitura de uso.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-24 | A leitura informa uso o tempo todo, sem nenhum evento na página do app, por 56 min | Nenhuma pausa; termina às 15:01 com 56 | Teste e2e |
| E07-REQ-24 | Bloco sem cronômetro; cronômetro pausado pelo usuário por 20 min; cronômetro terminado | Nenhuma leitura; nenhuma pausa por inatividade; nenhuma leitura | Teste automático |
| E07-REQ-25 | Sinal de volta às 14:24:59; sem sinal às 14:25:00 | Conta tudo; pausado desde 14:20, com 15 min contados | Teste automático |
| E07-REQ-25 | Pausa do usuário de 14:20 a 14:30 e nenhum sinal depois | A pausa por inatividade começa às 14:30 | Teste automático |
| E07-REQ-25 | Último sinal às 14:58 | Termina às 15:01 com 56, sem pausa | Teste automático |
| E07-REQ-26 | Sinal às 14:27 | Pausa de 14:20 a 14:27; texto da volta; termina às 15:08; registro de 56 com `ajustado` 0 | Teste automático e e2e |
| E07-REQ-25, 29 | Pausa aberta desde 14:20 de 24 de dezembro; olhar em 24, 25 e 26 | "… desde 14:20. Faltam 41:00."; "… desde ontem, às 14:20. …"; "… desde 24 de dezembro, às 14:20. …" | Teste automático |
| E07-REQ-26 | Pausa de 14:20 a 14:27 de 24 de dezembro; olhar em 24, 25 e 26 | "…, das 14:20 às 14:27."; "… ontem, das 14:20 às 14:27."; "… em 24 de dezembro, das 14:20 às 14:27."; sempre com "Esse tempo não conta." e o botão | Teste automático |
| E07-REQ-26 | Bloco começado às 23:35 de 24 de dezembro, sem uso de 23:50 a 00:10; olhar em 25 e 26 | "Você ficou 20 min sem usar o computador, de ontem, às 23:50, até hoje, às 00:10."; "…, de 24 de dezembro, às 23:50, até ontem, às 00:10." | Teste automático |
| E07-REQ-26, 27 | Sinal às 14:49:59; sinal às 14:50:00 e "Continuar" às 15:00 | Volta sozinho; espera o clique, com pausa de 40 min, e termina às 15:41 | Teste automático |
| E07-REQ-28 | Devolver às 14:28 a pausa de 14:20 a 14:27; devolver às 14:31 a pausa ainda aberta; devolver às 15:10 a pausa ainda aberta | Termina às 15:01; volta a contar com "Faltam 30:00" e termina às 15:01; termina na hora com 56 | Teste automático e e2e |
| E07-REQ-28 | Devolver duas vezes; começar outra pausa; servidor parado | Uma devolução só; o botão some; texto de falha e estado igual | Teste e2e |
| E07-REQ-28 | Pausa de 14:20 a 14:27, salvar às 14:50, corrigir e devolver sem continuar | O campo passa de 38 para 45, `ajustado` 0, e o cronômetro segue pausado | Teste automático |
| E07-REQ-29, 11 | App fechado de 14:20 a 14:24; de 14:20 a 14:40; de 14:20 às 9:00 do dia seguinte | Conta; pausa de 20 min e volta sozinho; pausado, à espera de "Continuar", com 15 min | Teste automático |
| E07-REQ-29 | As mesmas leituras aplicadas a cada 30 s ou de uma vez no fim | Pausas e tempo contado iguais | Teste automático |
| E07-REQ-30 | Duas falhas; três falhas; uma leitura certa depois; comando ausente ou sem resposta | Sem aviso; aviso; o aviso some; o app não trava, e o cronômetro termina na duração | Teste automático e e2e |
| E07-REQ-10 | Permissão dada: pausa e volta com a página aberta; a página só percebe depois da volta | Duas notificações, a primeira fica na tela; só a da volta | Teste e2e |
| E07-REQ-10 | Bloco começado às 23:35 de 24 de dezembro: último sinal às 23:50, com a notificação ainda no dia 24; último sinal às 23:58, com a notificação já no dia 25 | "Sem uso do computador desde 23:50. Esse tempo não conta."; "Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta." | Teste automático |
| E07-REQ-17, 18 | Pausa de 7 min por inatividade e de 3 do usuário; a primeira devolvida | "Pausas: 7 min por inatividade e 3 min suas."; "Pausas: 3 min suas.", com a devolvida guardada | Teste automático |

Verify: com o cronômetro ligado, usar só o QConcursos em outra janela por mais de 5 minutos não pausa. Largar o computador por 6 minutos pausa, avisa e desconta os 6 minutos; "Eu estava estudando" os devolve.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D69 a D72, D75, D77, D81, D82, D89 a D92)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Registro de fim de bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D69) — inatividade é ficar sem teclado, mouse e touchpad no computador inteiro; usar o QConcursos em outra aba ou janela conta como estudo. O servidor lê o tempo ocioso do GNOME a cada 30 s.
- Decision: 2026-12-25 (agente, D70) — 5 minutos sem sinal, fixos, sem campo na tela. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D71) — desconta tudo desde o último sinal; "Eu estava estudando" devolve a última pausa por inatividade, sem tornar o registro ajustado.
- Decision: 2026-12-25 (agente, D72) — pausa por inatividade de menos de 30 min volta sozinha; de 30 min ou mais, só com "Continuar". A pausa do usuário existe e não tem limite.
- Decision: 2026-12-25 (agente, D75) — contagem regressiva em minutos e segundos no painel; título da aba com o que falta; leitor de tela só ouve mudanças de estado. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D77) — painel e título sempre; com permissão, uma notificação por acontecimento, sem som e sem repetir.
- Decision: 2026-12-25 (agente, D81) — as pausas aparecem no painel e no fim do resumo; "Minhas entregas" não muda.
- Decision: 2026-12-25 (agente, D82) — a verdade fica no banco, pelo servidor; a página busca a cada 10 s e nunca soma segundos.
- Decision: 2026-12-25 (agente, D89) — corrigir mantém `parado_em` e não cria pausa; "Continuar" grava a pausa sua desde essa hora. Altera a gravação da D80 e da D83.
- Decision: 2026-12-25 (agente, D90) — cronômetro aberto entre a história 1 e a 2 não tem regra própria nem teste.
- Decision: 2026-12-25 (agente, D91) — pausa que começou em outro dia mostra o dia ("ontem" ou "em 23 de dezembro"); a de hoje mostra só a hora; a notificação usa a data, nunca "ontem".
- Decision: 2026-12-25 (agente, D92) — com cronômetro, bloco começado antes de hoje e com fim previsto depois de hoje mostra a hora com "de amanhã"; os outros casos ficam como estão.
- Decision: 2026-12-25 (agente) — espera a história 1, que cria o cronômetro, a pausa e o banco.
- A conferência com o GNOME de verdade é uma leitura simples, sem esperar 5 minutos: o comando da D69 responde neste computador. Os testes não dependem dele.
