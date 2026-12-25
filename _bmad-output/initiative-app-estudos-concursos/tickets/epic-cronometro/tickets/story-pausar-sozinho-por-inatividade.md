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
- **E07-REQ-24 — Leituras nos limites:** O servidor deve ler também 4 min 59 s e 5 min depois do último sinal, do início ou do fim da última pausa, o que for mais tarde.
- **E07-REQ-24 — Limite da volta:** ENQUANTO a pausa por inatividade estiver aberta, o servidor deve ler também 29 min 59 s depois do começo dela.
- **E07-REQ-24 — Próxima leitura:** O servidor deve fazer a leitura que vier primeiro, recomeçar os 30 s a cada uma e nunca fazer duas ao mesmo tempo.
- **E07-REQ-24 — Parado ao corrigir:** ENQUANTO o cronômetro estiver parado por "Corrigir registro", o servidor não deve ler o uso.
- **E07-REQ-24 — Botões:** O app deve tratar como sinal "Começar", "Pausar", "Continuar" e "Eu estava estudando".
- **E07-REQ-24 — Pausa sua:** ENQUANTO o usuário mantiver o cronômetro pausado, o app não deve medir inatividade.
- **E07-REQ-25 — Menos de 5 minutos:** SE o uso voltar antes de 5 minutos, ENTÃO o app deve contar o intervalo inteiro.
- **E07-REQ-25 — Limite do começo:** O app não deve começar a pausa antes do início do bloco nem do fim da pausa anterior.
- **E07-REQ-25 — Fim antes:** SE o tempo contado chegar à duração antes de 5 minutos sem uso, ENTÃO o app deve terminar sem descontar nada.
- **E07-REQ-26 — Hora da volta:** O app deve terminar a pausa na hora do primeiro sinal, e não na hora em que o percebeu.
- **E07-REQ-26 — Só leitura certa:** O app não deve terminar a pausa por inatividade por causa de leitura que falhou, nem na terceira falha.
- **E07-REQ-26 — Antes do sinal:** ENQUANTO a pausa por inatividade estiver aberta, o painel deve oferecer "Continuar".
- **E07-REQ-27 — Hora do clique:** O app deve terminar a pausa longa na hora em que o usuário acionar "Continuar".
- **E07-REQ-28 — Quando aparece:** O app deve oferecer "Eu estava estudando" para a última pausa por inatividade, aberta ou fechada, até devolvê-la, começar outra pausa ou o cronômetro terminar. O texto da volta aparece com ela fechada e some junto com o botão.
- **E07-REQ-28 — Terminado:** QUANDO o cronômetro terminar, o app deve retirar o texto da volta e o botão, com o formulário aberto ou fechado, e levar ao título o foco que estava no botão.
- **E07-REQ-28 — Pedido atrasado:** SE a devolução pedida antes do fim for atendida depois dele, ENTÃO o app deve marcar a pausa como devolvida, sem mudar o contado, o campo nem o `ajustado`.
- **E07-REQ-28 — Pausa aberta:** QUANDO a pausa devolvida estiver aberta, o app deve terminá-la e voltar a contar.
- **E07-REQ-28 — Teto:** SE o tempo devolvido completar a duração do bloco, ENTÃO o app deve terminar o cronômetro.
- **E07-REQ-28 — Não ajusta:** O app deve manter o registro como não ajustado depois de devolver tempo.
- **E07-REQ-28 — Depois de um envio que falhou:** QUANDO a pausa for devolvida depois de "Salvar registro" falhar, o campo não mexido deve voltar a seguir o cronômetro.
- **E07-REQ-28 — Depois de corrigir:** SE o cronômetro estiver parado por "Corrigir registro", ENTÃO o app deve manter o botão, devolver o tempo e mantê-lo pausado. O campo de tempo acompanha se o registro não era ajustado e o usuário não mexeu nele.
- **E07-REQ-28 — Falha:** SE a devolução falhar, ENTÃO o app deve manter o estado, avisar e permitir tentar de novo.
- **E07-REQ-29 — Volta do app:** QUANDO o app voltar, ele deve pausar desde o último sinal gravado, com o mesmo resultado de quem percebeu na hora.
- **E07-REQ-29 — Aberto na versão anterior:** SE o cronômetro tiver começado na versão da história 1, com `sinal_em` igual a `iniciado_em`, ENTÃO a primeira leitura aplicada deve só trocar `sinal_em` pela hora dela, sem criar pausa. O tempo até ali conta, também o do app fechado; depois vale a regra comum.
- **E07-REQ-29 — Valor reservado:** QUANDO o bloco começar com cronômetro, o app deve gravar `sinal_em` como o início − 1 s, e nunca gravá-lo igual ao início. Esse 1 s não entra em conta nenhuma: a inatividade é medida do maior entre `sinal_em`, o início e o fim da última pausa.
- **E07-REQ-30 — Repetir:** QUANDO a leitura falhar, o servidor deve repeti-la uma vez, na hora; só conta como falha se as duas tentativas falharem. Depois de três falhas seguidas, há uma só tentativa, até uma dar certo.
- **E07-REQ-30 — Pausar na falha:** SE a leitura falhar com 5 minutos ou mais desde o último sinal, o início ou o fim da última pausa, o que for mais tarde, ENTÃO o app deve pausar por inatividade desde ali. Com menos, as duas primeiras falhas não mudam nada.
- **E07-REQ-30 — Três falhas:** SE três leituras seguidas falharem, ENTÃO o app deve mostrar o aviso e, sem pausa aberta, usar a hora de cada leitura como sinal.
- **E07-REQ-30 — Recuperar:** QUANDO uma leitura der certo, o app deve retirar o aviso.
- **E07-REQ-10 — Notificações:** ONDE houver permissão, o app deve notificar uma vez quando pausar e uma vez quando voltar sozinho.
- **E07-REQ-10 — Aviso superado:** SE a página só perceber a pausa depois da volta, ENTÃO o app deve notificar só a volta.
- **E07-REQ-10 — Fechar a da pausa:** QUANDO a pausa terminar por qualquer caminho, o app deve fechar "Cronômetro pausado", mesmo sem permissão para a notificação seguinte. São eles: volta sozinho, "Continuar", "Eu estava estudando", "Pausar", registrar, desfazer ou bloco apagado.
- **E07-REQ-10 — Fechar a da volta:** QUANDO o tempo for devolvido, começar outra pausa ou o cronômetro terminar, o app deve fechar "Cronômetro de volta".
- **E07-REQ-10 — Pausa longa:** ENQUANTO a pausa de 30 minutos ou mais esperar o clique, o app deve manter "Cronômetro pausado", mesmo com o uso de volta.
- **E07-REQ-10 — Prazo para fechar:** O app deve fechar na hora na aba do clique e, nas outras, em até 10 s, ou 60 s se escondidas. Se o servidor não responder, nada fecha.
- **E07-REQ-10 — Clique em outra aba:** QUANDO "Continuar" ou "Eu estava estudando", acionado em uma aba, terminar a pausa, o app não deve notificar "Cronômetro de volta" em nenhuma outra.
- **E07-REQ-10 — Clique que falha:** SE esse clique falhar e a pausa terminar sozinha depois, ENTÃO o app deve notificar "Cronômetro de volta" uma vez, em cada aba com permissão. Se só a resposta se perdeu, nenhuma aba deve notificar.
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
| Depois de devolver, quando a devolução termina o cronômetro, na região de status | "50 min devolvidos." e "O cronômetro terminou com 56 min. Registre o bloco." |
| Terminado | Os textos da história 1, sem o texto da volta e sem "Eu estava estudando" |
| Falha ao devolver | "Não consegui devolver o tempo. Confira se o app ainda está rodando e tente de novo." |
| Sem detecção | "Este computador não informa quando você para. Pause o cronômetro ao parar." |
| Notificação da pausa, que fica na tela | Título "Cronômetro pausado"; texto "Sem uso do computador desde 14:20. Esse tempo não conta." |
| Notificação da pausa que começou antes do dia em que ela sai | O mesmo título; texto "Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta." |
| Notificação da volta sozinho | Título "Cronômetro de volta"; texto "7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco." |
| Resumo | "Pausas: 7 min por inatividade e 3 min suas." |

Nos textos de depois da volta em outro dia, só a primeira frase muda: "Esse tempo não conta." e "Eu estava estudando" ficam. A notificação usa sempre a data, nunca "ontem", porque fica parada na tela. De resto, o dia segue as regras da história 1, inclusive "de amanhã" no fim previsto depois de voltar ou devolver tempo.

Devolver e continuar com clique não geram notificação, nem nas outras abas. Fechar uma notificação também não gera outra. Anúncios, título e o resto do painel seguem a história 1.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: a pausa do usuário, o fim, o registro e a correção da história 1; o esquema 8; bloco sem cronômetro, que nunca lê o uso do computador.
- O app só lê há quanto tempo o computador está sem uso: nunca o que foi digitado, nem qual programa está aberto.
- O significado de `sinal_em` igual a `iniciado_em` fica em uma função só, com nome e comentário que o digam (D93). O `schema.sql` não muda.
- Quem construir deve levar para `decisao-tecnologia-e-dados.md`, seção "Cronômetro do bloco", estes dois textos exatos da D93:
  - na linha de `sinal_em` da tabela, no lugar da regra atual: "último uso conhecido do computador; nasce com o início − 1 s. Igual ao início = começado na versão 7.1, uso nunca lido (D93)";
  - na lista abaixo da tabela: "**Cronômetro da versão 7.1 (D93):** ela gravava `sinal_em` igual ao início e não lia o uso. Por isso esse valor é reservado: a primeira leitura só o troca pela hora dela, sem criar pausa. A partir da 7.2, `sinal_em` nasce 1 s antes do início e nunca é gravado igual a ele. O 1 s não muda o tempo contado."
- Prazo máximo do aviso: até 30 s depois dos 5 minutos no servidor, mais até 10 s com a aba visível ou 60 s escondida.
- Fora desta história: Pomodoro (história 3); mudar os 5 ou os 30 minutos pela tela; detecção fora do GNOME.

## Verification

Bloco de 56 min começado às 14:05:00, último sinal às 14:20:00. O teste controla o relógio e a leitura de uso.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-24 | A leitura informa uso o tempo todo, sem nenhum evento na página do app, por 56 min | Nenhuma pausa; termina às 15:01 com 56 | Teste e2e |
| E07-REQ-24 | Bloco sem cronômetro; cronômetro pausado pelo usuário por 20 min; parado por "Corrigir registro"; terminado | Nenhuma leitura em nenhum; nenhuma pausa por inatividade | Teste automático |
| E07-REQ-24 | Último sinal às 14:20:00 e nenhum uso depois; leitura mais demorada que o intervalo | Além das de 30 em 30 s, lê às 14:24:59, 14:25:00 e 14:49:59; nunca há duas leituras ao mesmo tempo | Teste automático |
| E07-REQ-24, 25 | Sem uso de 14:20:00 a 14:24:45 e uso seguido depois, com a leitura de 30 s feita às 14:24:40, cuja seguinte cairia às 14:25:10 | Nenhuma pausa; conta tudo | Teste automático |
| E07-REQ-24, 26 | Sem uso de 14:20:00 a 14:49:45 e uso seguido depois, com a leitura de 30 s feita às 14:49:40, cuja seguinte cairia às 14:50:10 | Volta sozinho, sem esperar "Continuar" | Teste automático |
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
| E07-REQ-28 | Devolver às 15:10 a pausa aberta desde 14:20 | Na região de status, "50 min devolvidos." e "O cronômetro terminou com 56 min. Registre o bloco."; o botão some | Teste e2e |
| E07-REQ-28 | Pausa de 14:20 a 14:27, não devolvida, até terminar às 15:08, com o foco em "Eu estava estudando"; formulário aberto e fechado | Somem o texto da volta e o botão; o foco vai ao título; registro de 56, com "Pausas: 7 min por inatividade." | Teste e2e |
| E07-REQ-28 | A mesma pausa, com a devolução pedida antes do fim e atendida às 15:08 ou às 15:40 | Pausa marcada como devolvida; contado 56, campo e `ajustado` iguais | Teste automático |
| E07-REQ-28 | Pausa de 14:20 a 14:27, salvar às 14:50, corrigir e devolver sem continuar | O botão está lá; o campo na tela passa de 38 para 45, sem ficar com o valor antigo; `ajustado` 0, e o cronômetro segue pausado | Teste automático e e2e |
| E07-REQ-28 | Sem uso de 14:20 a 14:40; salvar falha às 14:50 com 25; "Eu estava estudando"; salvar | Campo 45; grava 45 com `ajustado` 0 | Teste e2e |
| E07-REQ-25, 17 | Servidor fora de 14:20 a 14:50, sem uso; salvar falha às 14:50 com 45; salvar depois de a tela se atualizar; ou antes | Campo 15; ou 45. Nos dois, grava 15 com `ajustado` 0 e "Pausas: 30 min por inatividade." | Teste e2e |
| E07-REQ-29, 11 | App fechado de 14:20 a 14:24; de 14:20 a 14:40; de 14:20 às 9:00 do dia seguinte | Conta; pausa de 20 min e volta sozinho; pausado, à espera de "Continuar", com 15 min | Teste automático |
| E07-REQ-29 | As mesmas leituras aplicadas a cada 30 s ou de uma vez no fim | Pausas e tempo contado iguais | Teste automático |
| E07-REQ-29 | Cronômetro com `sinal_em` igual ao início: primeira leitura às 14:50; às 15:20; às 14:30, e sem uso de 14:35 a 14:42 | Segue contando, com 45 e sem pausa; segue terminado, com 56 e sem pausa; uma pausa só, de 14:35 a 14:42 | Teste automático |
| E07-REQ-29, 25 | Cronômetro novo, sem uso desde o clique em "Começar" | `sinal_em` nasce às 14:04:59; às 14:10:00, pausado desde 14:05, com 0 min contados | Teste automático |
| E07-REQ-29 | Sinal que daria o próprio início, como o de um relógio atrasado | `sinal_em` gravado às 14:04:59, nunca às 14:05:00 | Teste automático |
| E07-REQ-30 | Duas falhas; três falhas; uma leitura certa depois; comando ausente ou sem resposta | Sem aviso; aviso; o aviso some; o app não trava, e o cronômetro termina na duração | Teste automático e e2e |
| E07-REQ-30, 29 | App fechado às 14:20 e reaberto às 16:00, com a leitura falhando; registrar nesse instante | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00."; 15 min, `ajustado` 0 e pausa de 14:20 a 16:00 | Teste automático e e2e |
| E07-REQ-30, 26, 27 | O mesmo, sem registrar: a detecção volta às 16:00:30; ou nunca volta. "Continuar" às 16:01 | Nos dois, pausado até o clique e fim às 16:42 com 56; no segundo, o aviso aparece às 16:01 | Teste automático |
| E07-REQ-30, 26 | Reaberto às 14:40: uma leitura falha, e a de 14:40:30 mostra uso; ou nenhuma dá certo | Pausa de 14:20 a 14:40:30, e volta sozinho; pausado até "Continuar" | Teste automático |
| E07-REQ-30, 26 | Sem uso desde 14:10, pausado; a detecção cai às 14:19 e volta às 14:27, com uso; ou não volta | Pausa de 14:10 a 14:27; pausado até "Continuar" | Teste automático |
| E07-REQ-30, 25 | Sem uso de 14:20:00 a 14:24:45; falha só a primeira tentativa das 14:24:59 | Nenhuma pausa | Teste automático |
| E07-REQ-10 | Permissão dada: pausa e volta com a página aberta; a página só percebe depois da volta | Duas notificações, a primeira fica na tela; só a da volta | Teste e2e |
| E07-REQ-10 | "Cronômetro pausado" na tela, e a pausa termina por cada caminho: volta sozinho, "Continuar", "Eu estava estudando", "Pausar", registrar, desfazer, bloco apagado; volta sozinho já sem permissão | Ela fecha em todos; só a volta sozinho com permissão gera outra | Teste automático e e2e |
| E07-REQ-10 | "Cronômetro de volta" na tela: devolver; começar outra pausa; terminar | Ela fecha nos três | Teste automático |
| E07-REQ-10 | Pausa de 30 min ou mais com o uso de volta; servidor sem resposta | "Cronômetro pausado" continua até o clique; nada fecha | Teste automático |
| E07-REQ-10 | Duas abas com permissão e o cronômetro pausado por inatividade: "Continuar" em uma; o mesmo com "Eu estava estudando" | A outra não avisa "Cronômetro de volta" e fecha "Cronômetro pausado" em até 10 s, ou 60 s se escondida | Teste e2e |
| E07-REQ-10 | Duas abas com permissão, sem uso desde 14:20: "Continuar" falha às 14:26 e o uso volta às 14:27; o servidor atende às 14:26 e só a resposta se perde. O mesmo com "Eu estava estudando" | "Cronômetro de volta" uma vez em cada aba; nenhuma | Teste e2e |
| E07-REQ-10 | Bloco começado às 23:35 de 24 de dezembro: último sinal às 23:50, com a notificação ainda no dia 24; último sinal às 23:58, com a notificação já no dia 25 | "Sem uso do computador desde 23:50. Esse tempo não conta."; "Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta." | Teste automático |
| E07-REQ-17, 18 | Pausa de 7 min por inatividade e de 3 do usuário; a primeira devolvida | "Pausas: 7 min por inatividade e 3 min suas."; "Pausas: 3 min suas.", com a devolvida guardada | Teste automático |

Verify: com o cronômetro ligado, usar só o QConcursos em outra janela por mais de 5 minutos não pausa. Largar o computador por 6 minutos pausa, avisa e desconta os 6 minutos; "Eu estava estudando" os devolve.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D69 a D72, D75, D77, D81, D82, D89, D91 a D96, D101 a D103)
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
- Decision: 2026-12-25 (agente, D91) — pausa que começou em outro dia mostra o dia ("ontem" ou "em 23 de dezembro"); a de hoje mostra só a hora; a notificação usa a data, nunca "ontem".
- Decision: 2026-12-25 (agente, D92) — com cronômetro, bloco começado antes de hoje e com fim previsto depois de hoje mostra a hora com "de amanhã"; os outros casos ficam como estão.
- Decision: 2026-12-25 (agente, D93) — cronômetro começado na versão da história 1 não perde tempo: `sinal_em` igual ao início é reservado para ele, e a primeira leitura só o troca pela hora dela. Os novos nascem com início − 1 s. Substitui a D90 e, na história 2, o valor inicial da D86. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D94) — terminado o cronômetro, somem o texto da volta e "Eu estava estudando": o contado já é a duração. Pedido atrasado é aceito, sem mudar o tempo. Altera a D71 só nesse ponto.
- Decision: 2026-12-25 (agente, D95) — a página fecha a notificação de inatividade quando o que ela diz deixa de valer; clique em uma aba não gera "Cronômetro de volta" nas outras.
- Decision: 2026-12-25 (agente, D96) — além de a cada 30 s, o servidor lê 4 min 59 s e 5 min depois do último sinal, do início ou do fim da última pausa, e 29 min 59 s depois do começo da pausa por inatividade. Completa a D69.
- Decision: 2026-12-25 (agente, D101) — leitura do uso que falha é repetida uma vez, pode começar uma pausa por inatividade e nunca termina uma. Altera a D69 e completa a D96. O usuário deve conferir. Quem constrói é o ticket 4.
- Decision: 2026-12-25 (agente, D102) — o tempo do envio que falhou vale até devolver tempo, o contado ficar menor ou "Voltar"; o servidor grava o menor entre o enviado e o contado, sem ajuste. Altera a D83. O usuário deve conferir. Quem constrói é o ticket 4.
- Decision: 2026-12-25 (agente, D103) — só cala "Cronômetro de volta" o clique que terminou a pausa; se o pedido falhou, a volta seguinte avisa. Quem constrói é o ticket 4.
- Decision: 2026-12-25 (agente) — espera a história 1, que cria o cronômetro, a pausa e o banco.
- A conferência com o GNOME de verdade é uma leitura simples, sem esperar 5 minutos: o comando da D69 responde neste computador. Os testes não dependem dele.
