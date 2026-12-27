---
type: epic
title: "Cronômetro de apoio"
parent: "initiative-app-estudos-concursos"
covers: [CAP-4]
okrs: []
invariants: [INV-10]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: []
refined: true
risk: high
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

## Requirements

Ligar e contar:

- **E07-REQ-01 — Escolha:** No próximo bloco, o app deve permitir escolher "Sem cronômetro", "Com cronômetro" ou "Pomodoro", antes de "Começar".
- **E07-REQ-02 — Última escolha:** O app deve trazer marcada a última opção usada neste navegador e, na primeira vez, "Sem cronômetro".
- **E07-REQ-03 — Iniciar:** QUANDO o usuário acionar "Começar" com cronômetro, o app deve iniciar a contagem na mesma gravação do início do bloco.
- **E07-REQ-04 — Sem cronômetro:** ENQUANTO o bloco estiver sem cronômetro, o app deve manter a tela, o fim previsto e o registro como no épico 4.
- **E07-REQ-05 — Contagem:** ENQUANTO houver cronômetro, o painel deve mostrar o estado e quanto falta, em minutos e segundos.
- **E07-REQ-06 — Pausar:** QUANDO o usuário acionar "Pausar", o app deve parar a contagem até ele acionar "Continuar".
- **E07-REQ-07 — Tempo contado:** O app deve contar o tempo desde o início menos as pausas não devolvidas, sem passar da duração do bloco.
- **E07-REQ-08 — Fim:** QUANDO o tempo contado chegar à duração do bloco, o app deve terminar o cronômetro e não somar mais nada.
- **E07-REQ-09 — Fim previsto:** QUANDO houver pausa, o app deve adiar o fim previsto pelo tempo dela.
- **E07-REQ-10 — Avisos:** QUANDO o cronômetro terminar, pausar ou voltar sozinho, o app deve avisar no painel, no título e, com permissão, por notificação.
- **E07-REQ-11 — Estado guardado:** O app deve manter o cronômetro certo depois de recarregar a página, fechar o navegador ou reiniciar o app.
- **E07-REQ-12 — Duas abas:** QUANDO uma aba mudar o cronômetro, o app deve mostrar a mudança nas outras em até 10 s, ou 60 s se escondidas.
- **E07-REQ-13 — Bloco saiu:** SE outra aba tirar o bloco de andamento, ENTÃO o app deve retirar só o cronômetro do painel e manter o digitado.
- **E07-REQ-14 — Falha:** SE um pedido do cronômetro falhar, ENTÃO o app deve manter o estado, avisar e permitir tentar de novo.

Registrar:

- **E07-REQ-15 — Tempo pronto:** O app deve preencher "Tempo de estudo" com os minutos inteiros contados, no mínimo 1.
- **E07-REQ-16 — Ajustado:** O app deve gravar o registro como não ajustado só se o tempo contado for aceito sem mudança.
- **E07-REQ-17 — Pausas gravadas:** O app deve gravar cada pausa com tipo, início e fim, separada do tempo de estudo.
- **E07-REQ-18 — Pausas no resumo:** QUANDO o registro for salvo, o resumo deve mostrar os minutos de cada tipo de pausa.
- **E07-REQ-19 — Corrigir:** QUANDO o usuário corrigir o registro, o app deve devolver o cronômetro parado, com o tempo gravado no campo.
- **E07-REQ-20 — Desfazer e excluir:** QUANDO o início for desfeito ou o bloco em andamento for apagado, o app deve apagar o cronômetro e as pausas dele.
- **E07-REQ-21 — Dados existentes:** QUANDO um banco da versão anterior for aberto, o app deve manter iguais todos os dados existentes.

Corrigir o que veio do épico 4:

- **E07-REQ-22 — Lembrete entre abas:** QUANDO uma aba começar um bloco ou salvar o edital, o app deve atualizar o lembrete das outras abas.
- **E07-REQ-23 — Mesmo segundo:** SE o bloco recomeçar no segundo de uma sessão já registrada, ENTÃO o app deve gravar um início próprio, posterior.

Pausar por inatividade:

- **E07-REQ-24 — O que é inatividade:** O app deve tratar como atividade qualquer uso de teclado, mouse ou touchpad no computador, em qualquer programa.
- **E07-REQ-25 — Cinco minutos:** QUANDO passarem 5 minutos sem atividade, o app deve pausar e descontar o tempo desde o último uso.
- **E07-REQ-26 — Volta sozinho:** QUANDO uma leitura mostrar uso antes de 30 minutos de pausa, o app deve continuar a contagem sozinho.
- **E07-REQ-27 — Pausa longa:** SE a pausa por inatividade chegar a 30 minutos, ENTÃO o app deve esperar "Continuar".
- **E07-REQ-28 — Eu estava estudando:** QUANDO o usuário acionar "Eu estava estudando", o app deve devolver o tempo da última pausa por inatividade.
- **E07-REQ-29 — App parado:** SE o app ou o computador ficar parado por 5 minutos ou mais, ENTÃO o app deve tratar o período como inatividade.
- **E07-REQ-30 — Sem detecção:** SE o computador não informar o uso, ENTÃO o app deve dizer isso no painel e, sem pausa aberta, continuar a contagem até o fim.

Pomodoro:

- **E07-REQ-31 — Focos:** O app deve dividir a duração do bloco em focos de 25 minutos, com pausas de 5 minutos por fora.
- **E07-REQ-32 — Sobra:** SE a sobra for menor que 10 minutos, ENTÃO o app deve juntá-la ao último foco.
- **E07-REQ-33 — Aviso da divisão:** ENQUANTO "Pomodoro" estiver marcado, o painel deve dizer quantos focos e pausas o bloco terá.
- **E07-REQ-34 — Troca:** QUANDO um foco ou uma pausa acabar, o app deve passar sozinho ao seguinte e avisar.
- **E07-REQ-35 — Voltar ao foco:** QUANDO o usuário acionar "Voltar ao foco", o app deve terminar a pausa do Pomodoro na hora.
- **E07-REQ-36 — Quem não volta:** SE não houver uso nos 5 minutos depois da pausa do Pomodoro, ENTÃO o app deve pausar desde o início do foco.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Contar o bloco com o cronômetro e levar o tempo ao registro, com a mudança no banco | E07-REQ-01 a E07-REQ-23 | INV-10 | — |
| **2** | Pausar sozinho por inatividade e devolver o tempo | E07-REQ-10, 11, 17, 18, 24 a 30 | INV-10 | — |
| **3** | Modo Pomodoro, com as pausas registradas | E07-REQ-01, 03, 05, 09, 10, 17 a 19, 31 a 36 | INV-10 | — |
| **4** (bug) | Falha ao ler o uso ou ao salvar grava o tempo errado | E07-REQ-07, 10, 14 a 19, 25 a 30, 34 | INV-10 | — |
| **5** (bug) | Falha ao ler o uso pausa quem voltou ou parte a pausa em duas | E07-REQ-07, 10, 11, 17, 25, 26, 28 a 30, 34, 36 | INV-10 | — |

## Done when

- O cronômetro inicia pelo Começar e termina sozinho no fim previsto do bloco.
- Sem interação por um tempo, o cronômetro pausa e desconta o tempo parado.
- Ao parar ou pausar, o app avisa.
- No modo Pomodoro, opcional, o app alterna foco e pausa e registra as pausas separadas do tempo de estudo.
- O tempo contado aparece preenchido no registro, e o registro continua funcionando sem cronômetro.

## Boundaries

- Non-goal: bloqueio de distrações no PC (COULD).
- Non-goal: cronômetro no celular.
- Non-goal: ligar, desligar ou trocar o modo com o bloco em andamento; contar além da duração do bloco.
- Non-goal: som próprio, pausa longa e campos para mudar os minutos de foco, de pausa ou de inatividade.
- Non-goal: pausas em "Minhas entregas" ou nas horas do painel.
- Touch point: tela inicial — ganha a escolha e a contagem; owner: epic-proximo-bloco.
- Touch point: registro, resumo, correção e lembrete — ganham o tempo contado e as pausas; owner: epic-registro-de-bloco.
- Touch point: exclusão no edital — apaga o cronômetro do bloco em andamento; owner: epic-onboarding.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-4)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Registro de fim de bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections State Patterns, Voice and Tone
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md

## Notes

- Decision: 2026-12-24 — entra o Pomodoro opcional, com registro das pausas (usuário aprovou).
- Decision: 2026-12-25 (agente, D69) — inatividade é ficar sem teclado, mouse e touchpad no computador inteiro; usar o QConcursos em outra aba ou janela conta como estudo. O servidor lê o tempo ocioso do GNOME a cada 30 s.
- Decision: 2026-12-25 (agente, D70) — 5 minutos sem sinal, fixos, sem campo na tela. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D71) — desconta tudo desde o último sinal; "Eu estava estudando" devolve a última pausa por inatividade, sem tornar o registro ajustado.
- Decision: 2026-12-25 (agente, D72) — pausa por inatividade de menos de 30 min volta sozinha; de 30 min ou mais, só com "Continuar". A pausa do usuário existe e não tem limite.
- Decision: 2026-12-25 (agente, D73) — nenhuma permissão nova; com cronômetro, mudam os textos do pedido de notificação que já existe.
- Decision: 2026-12-25 (agente, D74) — a escolha fica no painel do próximo bloco, começa em "Sem cronômetro", lembra a última opção e não muda no meio do bloco. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D75) — contagem regressiva em minutos e segundos no painel; título da aba com o que falta; leitor de tela só ouve mudanças de estado. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D76) — o cronômetro termina quando o tempo contado chega à duração, então as pausas adiam o fim previsto. Só com cronômetro, E04-REQ-31 e E04-REQ-32 usam esse fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D77) — painel e título sempre; com permissão, uma notificação por acontecimento, sem som e sem repetir.
- Decision: 2026-12-25 (agente, D78) — foco de 25 min e pausa de 5 min, sem pausa longa e sem campo para mudar; as durações usadas ficam gravadas. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D79) — os focos somam a duração e as pausas ficam por fora; sobra menor que 10 min se junta ao último foco; a troca é automática. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D80) — esquema 8 com as tabelas `cronometro` e `pausa`, só acrescentadas; os três tipos de pausa são gravados com início e fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D81) — as pausas aparecem no painel e no fim do resumo; "Minhas entregas" não muda.
- Decision: 2026-12-25 (agente, D82) — a verdade fica no banco, pelo servidor; a página busca a cada 10 s e nunca soma segundos.
- Decision: 2026-12-25 (agente, D83) — o campo vem com os minutos inteiros contados; o servidor decide o `ajustado`; a leitura inicial continua proporcional. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D84) — textos de falha, pedidos repetidos sem efeito duplo, e revisão do caderno com cronômetro como os outros blocos.
- Decision: 2026-12-25 (agente, D85) — entram dois itens adiados do épico 4: o lembrete entre abas (R3) e duas sessões no mesmo segundo (R9), com e sem cronômetro.
- Decision: 2026-12-25 (agente, D86) — três histórias em série, porque mexem no mesmo código, com o esquema inteiro na primeira.
- Decision: 2026-12-25 (agente, D87) — quando outra aba tira o bloco de andamento, some só o cronômetro; o resto do painel e o digitado ficam.
- Decision: 2026-12-25 (agente, D88) — ao continuar depois de corrigir, a pausa do Pomodoro cortada pelo registro vale como feita, e vem o foco seguinte.
- Decision: 2026-12-25 (agente, D89) — corrigir mantém `parado_em` e não cria pausa; "Continuar" grava a pausa sua desde essa hora. Altera a gravação da D80 e da D83.
- Decision: 2026-12-25 (agente, D91) — pausa que começou em outro dia mostra o dia ("ontem" ou "em 23 de dezembro"); a de hoje mostra só a hora; a notificação usa a data, nunca "ontem".
- Decision: 2026-12-25 (agente, D92) — com cronômetro, bloco começado antes de hoje e com fim previsto depois de hoje mostra a hora com "de amanhã"; os outros casos ficam como estão.
- Decision: 2026-12-25 (agente, D93) — cronômetro começado na versão da história 1 não perde tempo: `sinal_em` igual ao início é reservado para ele, e a primeira leitura só o troca pela hora dela. Os novos nascem com início − 1 s. Substitui a D90 e, na história 2, o valor inicial da D86. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D94) — terminado o cronômetro, somem o texto da volta e "Eu estava estudando": o contado já é a duração. Pedido atrasado é aceito, sem mudar o tempo. Altera a D71 só nesse ponto.
- Decision: 2026-12-25 (agente, D95) — a página fecha a notificação de inatividade quando o que ela diz deixa de valer; clique em uma aba não gera "Cronômetro de volta" nas outras.
- Decision: 2026-12-25 (agente, D96) — além de a cada 30 s, o servidor lê 4 min 59 s e 5 min depois do último sinal, do início ou do fim da última pausa, e 29 min 59 s depois do começo da pausa por inatividade. Completa a D69.
- Decision: 2026-12-25 (agente, D97) — tempo devolvido que passa do fim do foco só abre pausa, na hora do clique, se faltarem 10 min ou mais; senão, o foco segue e o banco guarda uma pausa `pomodoro` de 0 s, que não aparece na tela. Altera a D71 só nesse ponto. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D98) — devolver passando de duas trocas abre uma só pausa, que vale por todas; o número do foco sai do tempo contado. Substitui a condição da D88, sem mudar o resultado dela. Custo aceito: em bloco de 60 min, devolver com 46 a 49 min contados dá pausa, foco de 1 a 4 min e outra pausa.
- Decision: 2026-12-25 (agente, D99) — "Fim da pausa" diz os minutos que faltam do foco quando a pausa acaba, arredondados para cima; a linha sob a opção continua com o planejado.
- Decision: 2026-12-25 (agente, D100) — com dois ou mais focos, a região de status anuncia "Foco 1 de 2." no lugar de "Cronômetro contando."; depois de devolver, traz também "15 min devolvidos.", visível. Completa a D75.
- Decision: 2026-12-25 (agente, D101) — leitura do uso que falha é repetida uma vez, pode começar uma pausa por inatividade e nunca termina uma. Altera a D69 e completa a D96. O usuário deve conferir. Muda o texto dos E07-REQ-26 e 30.
- Decision: 2026-12-25 (agente, D102) — o tempo do envio que falhou vale até devolver tempo, o contado ficar menor ou "Voltar"; o servidor grava o menor entre o enviado e o contado, sem ajuste. Altera a D83. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D103) — só cala "Cronômetro de volta" o clique que terminou a pausa; se o pedido falhou, a volta seguinte avisa.
- Decision: 2026-12-25 (agente, D104) — "Eu estava estudando" continua a sair quando começa a pausa do Pomodoro. O usuário deve conferir.
- Decision: 2026-12-25 (agente) — o ticket 4 reúne R1, R2, R3, R5 e R7 da [retrospectiva](epic-cronometro-retrospective.md) e o teste instável do Pomodoro; vem depois da história 3, porque mexe no mesmo código. O R7 não é defeito: a contagem de falhas é do computador, e só uma leitura certa a zera (D101).
- Decision: 2026-12-25 (agente) — sem PRD nem UX próprios do épico: projeto pessoal, com as decisões delegadas; os textos e estados das telas ficam nas histórias.
- Decision: 2026-12-25 (agente) — os épicos 3 e 4 saem do `after` deste arquivo: as histórias deles que este usa já estão feitas, e esperar o aceite dos épicos travaria a execução. A dependência passa para a história 1 (3.1 e 4.4).
- Decision: 2026-12-27 (usuário, D105) — se a leitura do uso para de funcionar pouco antes dos 5 min sem uso, "continue contando". Custo apresentado: conta uma ausência, se a pessoa não tiver voltado. Altera o item 2 da D101.
- Decision: 2026-12-27 (usuário) — os achados R8 e R9 da segunda [retrospectiva](epic-cronometro-retrospective.md) são corrigidos no mesmo ticket, o 5.
- Decision: 2026-12-27 (agente, D106 a D108) — se a detecção volta antes da terceira falha, a leitura certa decide; se volta depois, o trecho contado fica; o limite para pausar na falha é 5 min parado, medido da leitura anterior. O usuário deve conferir.
- Decision: 2026-12-27 (agente, D109 a D111) — a pausa aberta por uma falha é provisória até a leitura certa, que a corrige sem outro aviso, ou a apaga sem "Cronômetro de volta"; o que o usuário fez antes disso fica. O usuário deve conferir a D109 e a D110.
- Decision: 2026-12-27 (agente) — o ticket 5 vem depois do 4, porque corrige o código dele. R10 a R13 ficam de fora.
