---
id: 1
type: story
title: "Contar o bloco com o cronômetro"
parent: epic-cronometro
covers: [E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, E07-REQ-06, E07-REQ-07, E07-REQ-08, E07-REQ-09, E07-REQ-10, E07-REQ-11, E07-REQ-12, E07-REQ-13, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-20, E07-REQ-21, E07-REQ-22, E07-REQ-23]
okrs: []
invariants: [INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["3.1", "4.4"]
refined: true
hitl: false
risk: high
---

# Contar o bloco com o cronômetro

## Description

O usuário escolhe "Com cronômetro", aciona "Começar" e vê quanto falta; pode pausar e continuar. O cronômetro termina sozinho, avisa, e o tempo contado já vem no registro. Entrega às histórias 2 e 3 o cronômetro e o banco no esquema 8.

## Requirements

Os textos dos E07-REQ-01 a 23 do [épico](../epic-cronometro.md) valem como estão, menos a opção "Pomodoro", que é da história 3, e as pausas por inatividade, da história 2. Detalhes:

Ligar:

- **E07-REQ-01 — Opções desta história:** O painel do próximo bloco deve mostrar o grupo "Cronômetro" com "Sem cronômetro" e "Com cronômetro", abaixo do filtro e acima de "Começar".
- **E07-REQ-01 — Bloco sem assunto:** SE o próximo bloco não tiver assunto, ENTÃO o app não deve mostrar o grupo e deve começar sem cronômetro.
- **E07-REQ-01 — No meio do bloco:** ENQUANTO houver bloco em andamento, o app não deve permitir ligar, desligar ou trocar o modo.
- **E07-REQ-01 — Modo desconhecido:** SE o pedido trouxer um modo que esta versão não tem, inclusive Pomodoro, ENTÃO o servidor deve recusá-lo sem começar o bloco.
- **E07-REQ-02 — Gravar:** QUANDO o usuário marcar uma opção, o app deve guardá-la no navegador.
- **E07-REQ-02 — Sem valor válido:** SE a opção guardada for desconhecida ou não puder ser lida, ENTÃO o app deve marcar "Sem cronômetro".
- **E07-REQ-03 — Repetir:** SE "Começar" for enviado de novo, ENTÃO o app deve manter a primeira hora e o primeiro modo.
- **E07-REQ-03 — Revisão:** O app deve permitir o cronômetro também no bloco de revisão do caderno.

Contar:

- **E07-REQ-05 — Formulário aberto:** ENQUANTO o formulário de registro estiver aberto, o app deve manter a contagem e os botões do cronômetro visíveis acima dele.
- **E07-REQ-05 — Leitor de tela:** O app deve anunciar uma vez cada mudança de estado e nunca a contagem a cada segundo.
- **E07-REQ-05 — Assunto que deixou de existir:** SE o bloco em andamento ficar sem assunto no banco, ENTÃO o app deve pedir para desfazer, sem contagem, botões nem avisos do cronômetro.
- **E07-REQ-05 — Outras telas:** Nas outras telas, o app deve mostrar o estado só no título da aba e nas notificações.
- **E07-REQ-06 — Sem limite:** ENQUANTO o usuário não acionar "Continuar", o app deve manter a pausa, mesmo depois de virar o dia.
- **E07-REQ-07 — Relógio atrasado:** SE o relógio do computador voltar para antes do início, ENTÃO o app deve contar 0, nunca um valor negativo.
- **E07-REQ-08 — Definitivo:** QUANDO o cronômetro terminar, o app deve manter o bloco em andamento até registrar ou desfazer, sem "Pausar" nem "Continuar".
- **E07-REQ-09 — Linha de horário:** ENQUANTO o cronômetro estiver pausado ou terminado, o app deve mostrar só o início do bloco, sem fim previsto.
- **E07-REQ-10 — Uma vez:** ONDE houver permissão, o app deve notificar o fim uma vez por início, só de página aberta antes do fim, depois de conferir no servidor.
- **E07-REQ-10 — Clique próprio:** QUANDO o usuário acionar "Pausar" ou "Continuar", o app não deve notificar.
- **E07-REQ-10 — Fim de E04:** ENQUANTO houver cronômetro, o lembrete dos E04-REQ-31 e 32 deve usar o fim do cronômetro.
- **E07-REQ-11 — App fechado:** ENQUANTO não existir a história 2, o app deve contar também o tempo em que ficou fechado, até a duração do bloco.
- **E07-REQ-12 — Buscar:** ENQUANTO houver cronômetro, a página deve buscar o estado a cada 10 s, no fim previsto, ao focar e ao voltar à aba.
- **E07-REQ-12 — Busca falhou:** SE essa busca falhar, ENTÃO o app deve manter a tela, sem mensagem, e tentar na volta seguinte.
- **E07-REQ-13 — Volta:** SE a outra aba corrigir o registro, ENTÃO o app deve mostrar o cronômetro de novo.
- **E07-REQ-13 — Tempo digitado:** SE o bloco sair com o formulário aberto, ENTÃO o app deve manter o foco e parar o tempo no último valor mostrado.
- **E07-REQ-13 — Foco no cronômetro:** SE o foco estava em um botão do cronômetro que saiu, ENTÃO o app deve levá-lo ao título.
- **E07-REQ-14 — Pedido atrasado:** SE o pedido já tiver sido atendido ou o estado já for outro, ENTÃO o app deve só devolver o estado atual.
- **E07-REQ-14 — Bloco mudou:** SE o bloco do pedido não for o que está em andamento, ENTÃO o app não deve mudar nada e deve avisar.

Registrar:

- **E07-REQ-15 — Seguir:** ENQUANTO o usuário não mexer no campo nem salvar, o campo deve seguir o tempo contado.
- **E07-REQ-15 — Leitura inicial:** O app deve manter a divisão proporcional do tempo entre leitura ou resumo e questões.
- **E07-REQ-16 — Quem decide:** O servidor deve gravar `ajustado` 0 só com cronômetro na sessão e campo não mexido, com o menor entre o tempo enviado e o contado por ele.
- **E07-REQ-16 — Mexeu:** SE o usuário mexer no campo, mesmo voltando ao mesmo número, ENTÃO o app deve gravar `ajustado` 1.
- **E07-REQ-16 — Nova tentativa:** SE o envio falhar e for repetido, ENTÃO o app deve manter o tempo do primeiro envio e o mesmo `ajustado`, também depois de recarregar, pausar ou continuar.
- **E07-REQ-16 — Soltar o tempo:** QUANDO uma pausa for devolvida depois desse envio, o contado ficar menor que o campo ou o usuário acionar "Voltar", o campo deve voltar a seguir o cronômetro.
- **E07-REQ-16 — Pedido repetido:** SE a sessão gravada tiver `ajustado` 0 e o campo não foi mexido, ENTÃO o servidor não deve comparar o tempo do pedido repetido.
- **E07-REQ-17 — Registrar pausado:** QUANDO o bloco for registrado durante uma pausa, o app deve terminar a pausa na hora de salvar.
- **E07-REQ-17 — Fora das horas:** O app não deve somar pausas às horas de "Minhas entregas" nem ao tempo usado do dia.
- **E07-REQ-18 — Conta:** O resumo deve somar os segundos de cada tipo, arredondar ao minuto mais próximo e omitir o tipo com zero.
- **E07-REQ-19 — Estado:** O cronômetro corrigido deve voltar terminado, se já tinha terminado, ou pausado pelo usuário desde a hora de salvar.
- **E07-REQ-19 — Só ao continuar:** O app deve gravar o tempo entre salvar e "Continuar" como pausa do usuário, só se ele acionar "Continuar".
- **E07-REQ-19 — Ajustado:** O app deve manter o `ajustado` anterior se o tempo não mudar, e gravar 1 se mudar.
- **E07-REQ-19 — Campo:** QUANDO o usuário acionar "Continuar" depois de corrigir, o campo deve voltar a seguir o cronômetro só se o `ajustado` era 0.
- **E07-REQ-20 — Bloco já registrado:** QUANDO um bloco registrado for apagado com a matéria, o app deve guardar o cronômetro e as pausas dele.
- **E07-REQ-21 — Bloco aberto na atualização:** SE houver bloco em andamento na atualização, ENTÃO o app deve mantê-lo sem cronômetro, com o lembrete de hoje.
- **E07-REQ-22 — O que muda:** O app deve atualizar só lembrete e título nas outras abas; o painel e o formulário ficam como estão.
- **E07-REQ-22 — Falha:** SE a leitura do estado falhar nessas abas, ENTÃO o app não deve mudar o lembrete.
- **E07-REQ-23 — Valor:** O início próprio deve ser o maior início registrado desse bloco mais 1 segundo.

## Telas e textos

Nomes e horas são exemplos.

| Situação | Texto | Botões do cronômetro | Título da aba |
| --- | --- | --- | --- |
| Contando | "Faltam 41:20 para terminar." | "Pausar" | "42 min · Studly" |
| Pausado por você | "Cronômetro pausado por você às 14:20. Faltam 41:20." | "Continuar" | "Pausado · Studly" |
| Terminado, no lugar da nota "Quando terminar, registre…" | "O cronômetro terminou com 56 min. Registre o bloco." | nenhum | "Registrar bloco · Studly" |

| Situação | Texto |
| --- | --- |
| Pausado por você desde ontem | "Cronômetro pausado por você ontem, às 14:20. Faltam 41:20." |
| Pausado por você desde antes de ontem | "Cronômetro pausado por você em 23 de dezembro, às 14:20. Faltam 41:20." |
| Linha de horário, contando, tudo hoje | "Começou às 14:05. Fim previsto: 15:08." |
| Linha de horário, bloco de hoje que termina amanhã | "Começou às 23:40. Fim previsto: 00:20 do dia seguinte." |
| Linha de horário, bloco de outro dia que termina hoje | "Começou ontem, às 23:40. Fim previsto: 00:20." |
| Linha de horário, bloco de outro dia que termina amanhã | "Começou ontem, às 14:05. Fim previsto: 00:20 de amanhã." · "Começou em 23 de dezembro, às 14:05. Fim previsto: 00:20 de amanhã." |
| Linha de horário, pausado ou terminado | "Começou às 14:05." · em outro dia, "Começou ontem, às 23:50." |
| Anúncios ao leitor de tela | "Cronômetro pausado." · "Cronômetro contando." · o texto de terminado |
| Botão discreto de permissão, antes do fim | "Avisar quando pausar ou terminar" |
| Permissão aceita | "O aviso vai aparecer quando o cronômetro pausar ou terminar." |
| Permissão negada | "O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba." |
| Notificação do fim | Título "Cronômetro terminado"; texto "Raciocínio Lógico, Porcentagem: 56 min contados. Registre o resultado." |
| Ajuda do campo de tempo, sem mexer | "Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado." |
| Ajuda do campo de tempo, depois de mexer | "Em minutos, como 42, ou 1h10." |
| Última frase do resumo | "Pausas: 3 min suas." |
| Falha ao pausar | "Não consegui pausar o cronômetro. Confira se o app ainda está rodando e tente de novo." |
| Falha ao continuar | "Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo." |
| Bloco em andamento mudou | "O bloco em andamento mudou enquanto esta tela estava aberta. O cronômetro não mudou." |
| Outra aba tirou o bloco | Somem contagem, estado, botões e pedido de permissão; fica "Começou às 14:05." e, com o formulário fechado, a nota de hoje |

O dia, sem ano, vem do relógio da página. Se ela estiver visível quando o dia vira, os textos mudam em até 10 s, na volta da busca. Pausa com hora no futuro, por relógio atrasado, usa o texto de hoje. Fim à meia-noite em ponto já é amanhã. Sem cronômetro, os textos da linha de horário são os de antes deste épico.

O que falta e os minutos do título são arredondados para cima. "Registrar bloco" continua o único botão primário; "Pausar" e "Continuar" são secundários. O grupo de opções usa o estilo de "Como você começou?". O botão fica desabilitado durante o envio, o segundo clique de um clique duplo é ignorado, e em falha o foco volta ao botão.

## Banco (esquema 8)

O esquema inteiro nasce aqui, igual ao SQL da D80, com a leitura da D89 para `parado_em`: tabelas `cronometro` e `pausa`, sem mudar as existentes. `decisao-tecnologia-e-dados.md` muda junto: versão 8, tabelas, `ajustado` e correção.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: sem cronômetro, os requisitos e textos do épico 4, salvo os E07-REQ-22 e 23; com cronômetro, os E04-REQ-33 a 35, menos os textos da tabela acima.
- Must not change: a duração planejada é a que gasta o tempo do dia; o registro conta para o dia do início.
- Fora desta história: inatividade (história 2); Pomodoro (história 3). `sinal_em` nasce com a hora do início e ainda não decide nada.

## Verification

Salvo indicação, bloco de 56 min começado às 14:05:00 com cronômetro. Relógio do servidor e do navegador controlados pelo teste.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-01, 02 | Primeira vez; marcar "Com cronômetro" e recarregar; valor inválido guardado | "Sem cronômetro"; "Com cronômetro"; "Sem cronômetro" | Teste e2e |
| E07-REQ-01 | Bloco sem assunto; pedido com modo `pomodoro` | Sem o grupo, começa sem cronômetro; recusado, nada começa | Teste negativo |
| E07-REQ-03 | Começar; repetir o pedido sem cronômetro; começar uma revisão com cronômetro | Um cronômetro, com o mesmo início do bloco; hora e modo iguais; a revisão conta | Teste automático |
| E07-REQ-04 | Bloco sem cronômetro, do início ao registro | Nenhuma linha em `cronometro`, nenhuma busca de 10 s, `ajustado` 1; os testes do épico 4 passam sem afrouxar | Teste automático e e2e |
| E07-REQ-05 | Às 14:19:40, na tela inicial, em "Meu ciclo" e com o formulário aberto | "Faltam 41:20 para terminar." e título "42 min · Studly"; só o título; contagem e botões acima do formulário | Teste e2e |
| E07-REQ-05 | Passar 2 minutos; pausar; continuar | A região de status só muda nos dois cliques | Teste e2e |
| E07-REQ-06 a 09 | Pausar às 14:20 e continuar às 14:27 | Pausado, "Faltam 41:00." sem fim previsto; depois, fim às 15:08; termina às 15:08 com 56 min | Teste automático e e2e |
| E07-REQ-06 | Pausar às 14:20 de 24 de dezembro; olhar no mesmo dia, em 25 e em 26 | Continua pausado, com 15 min contados: "Cronômetro pausado por você às 14:20. Faltam 41:00."; "… por você ontem, às 14:20. …"; "… por você em 24 de dezembro, às 14:20. …" | Teste automático |
| E07-REQ-06 | A mesma pausa, com a página visível quando vira 25 de dezembro; relógio às 14:10 do dia 24 | O texto ganha "ontem" em até 10 s; texto de hoje, sem dia | Teste automático e e2e |
| E07-REQ-09 | A mesma pausa; "Continuar" às 23:50 de 25 de dezembro; página visível até 00:00:10 | "Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã."; depois, "Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31." | Teste automático e e2e |
| E07-REQ-09 | A mesma pausa; "Continuar" às 23:19 de 25; às 23:50 de 26 | "Fim previsto: 00:00 de amanhã."; "Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31 de amanhã." | Teste automático |
| E07-REQ-09, 04 | Bloco começado às 23:40, com e sem cronômetro; olhar às 23:45 e às 00:05 | Nos dois, "Começou às 23:40. Fim previsto: 00:36 do dia seguinte."; depois, "Começou ontem, às 23:40. Fim previsto: 00:36." | Teste automático |
| E07-REQ-07 | Relógio vai a 13:50; depois volta a 14:20 | "Faltam 56:00"; depois, 15 min contados | Teste automático |
| E07-REQ-08 | Início às 14:05:40; olhar às 15:01:39, 15:01:40 e 16:00 | Falta 1 s; terminado; terminado com 56 | Teste automático |
| E07-REQ-10 | Permissão dada: pausar, continuar e chegar ao fim, com duas abas; recarregar depois do fim | Uma notificação visível, só a do fim, com os textos certos; nenhuma nova depois de recarregar | Teste e2e |
| E07-REQ-10 | Às 15:01, pausado desde 14:20; aberto, aceito e negado o pedido de permissão | Nenhum lembrete; textos da tabela | Teste e2e |
| E07-REQ-11 | Recarregar; reiniciar o app às 14:30; app fechado das 14:30 às 16:00 | Mesmo estado e mesmo fim; nos dois casos, nada se perde; o último volta terminado com 56 | Teste e2e |
| E07-REQ-12 | Aba A pausa; aba B só olha; as buscas de B falham duas vezes | B mostra "Pausado" em até 10 s; com falha, a tela fica e se acerta na volta seguinte | Teste e2e |
| E07-REQ-13 | Aba A registra com o formulário de B aberto e "14" digitado; A corrige | Em B some só o cronômetro, e digitado, foco e formulário ficam; depois, o cronômetro reaparece | Teste e2e |
| E07-REQ-14 | Servidor parado ao pausar e ao continuar; pausar duas vezes; pausar um bloco já trocado | Textos da tabela, estado igual, foco no botão; uma pausa só; aviso de bloco mudado | Teste e2e e automático |
| E07-REQ-15, 16 | Registrar às 14:41:59; às 14:05:20; mudar para 30; mudar e voltar ao mesmo número; pedido direto às 14:41:59 com 37, maior que o contado | 36 e `ajustado` 0; 1 e 0; 30 e 1; 36 e 1; 36 e 0 | Teste automático e e2e |
| E07-REQ-16 | Envio falha às 14:41 e é repetido às 14:45 | 36 min e `ajustado` 0 | Teste e2e |
| E07-REQ-16 | Envio falha às 14:25 com 20; "Voltar"; estudar até 15:01; salvar | Campo 56; 56 min e `ajustado` 0 | Teste e2e |
| E07-REQ-16 | Gravado às 14:25 com 20, e a resposta se perde; "Voltar"; salvar de novo | 20 min, `ajustado` 0, um registro só, sem "Vale o primeiro registro" | Teste automático e e2e |
| E07-REQ-15, INV-10 | Bloco de 56 com 19 de leitura, registrado no fim | Dois registros, 19 passivo e 37 ativo, os dois com `ajustado` 0 e um só cronômetro | Teste automático |
| E07-REQ-17, 18, INV-10 | Pausa de 14:20 a 14:27 e registro às 15:08; registrar pausado às 14:30; pausa de 20 s | "Pausas: 7 min suas." e 56 min em "Minhas entregas"; a pausa termina às 14:30; sem a frase | Teste automático e e2e |
| E07-REQ-19 | Pausa de 14:20 a 14:27, salvo às 14:50, corrigido às 14:55, "Continuar" às 15:00 | Volta com 38 no campo e "Cronômetro pausado por você às 14:50. Faltam 18:00."; termina às 15:18; "Pausas: 17 min suas." | Teste automático e e2e |
| E07-REQ-19 | O mesmo, salvo de novo às 14:56 sem continuar; corrigir depois de terminado; corrigir um registro que tinha `ajustado` 1 | 38 min, `ajustado` 0 e "Pausas: 7 min suas."; terminado, sem botões; continua 1 | Teste automático |
| E07-REQ-20 | Desfazer; excluir a matéria com o bloco em andamento; excluir com o bloco registrado | Sem cronômetro e sem pausas, nos dois primeiros; no terceiro, ficam guardados, sem bloco | Teste automático |
| E07-REQ-21 | Banco no esquema 7 com cadastro, ciclo, registros e um bloco em andamento | Esquema 8, dados iguais, bloco em andamento sem cronômetro e com o lembrete de hoje | Teste automático |
| E07-REQ-22 | Aba B aberta antes; A começa um bloco sem cronômetro; A exclui a matéria dele; a leitura de B falha | O título de B muda no fim; o lembrete de B some, e o painel fica; nada muda | Teste e2e |
| E07-REQ-23 | Registrar parcial e recomeçar o mesmo bloco no mesmo segundo; corrigir a segunda sessão | Dois inícios, com 1 s de diferença; só a segunda é apagada | Teste automático |

Verify: começar um bloco com cronômetro, pausar 7 minutos e continuar. O fim previsto anda 7 minutos, o cronômetro termina com a duração do bloco, e o registro já traz esse tempo.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D73 a D77, D80 a D87, D89, D91, D92, D102)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Registro de fim de bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D73) — nenhuma permissão nova; com cronômetro, mudam os textos do pedido de notificação que já existe.
- Decision: 2026-12-25 (agente, D74) — a escolha fica no painel do próximo bloco, começa em "Sem cronômetro", lembra a última opção e não muda no meio do bloco. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D75) — contagem regressiva em minutos e segundos no painel; título da aba com o que falta; leitor de tela só ouve mudanças de estado. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D76) — o cronômetro termina quando o tempo contado chega à duração, então as pausas adiam o fim previsto. Só com cronômetro, E04-REQ-31 e E04-REQ-32 usam esse fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D77) — painel e título sempre; com permissão, uma notificação por acontecimento, sem som e sem repetir.
- Decision: 2026-12-25 (agente, D80) — esquema 8 com as tabelas `cronometro` e `pausa`, só acrescentadas; os três tipos de pausa são gravados com início e fim. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D81) — as pausas aparecem no painel e no fim do resumo; "Minhas entregas" não muda.
- Decision: 2026-12-25 (agente, D82) — a verdade fica no banco, pelo servidor; a página busca a cada 10 s e nunca soma segundos.
- Decision: 2026-12-25 (agente, D83) — o campo vem com os minutos inteiros contados; o servidor decide o `ajustado`; a leitura inicial continua proporcional. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D84) — textos de falha, pedidos repetidos sem efeito duplo, e revisão do caderno com cronômetro como os outros blocos.
- Decision: 2026-12-25 (agente, D85) — entram dois itens adiados do épico 4: o lembrete entre abas (R3) e duas sessões no mesmo segundo (R9), com e sem cronômetro.
- Decision: 2026-12-25 (agente, D86) — três histórias em série, porque mexem no mesmo código, com o esquema inteiro na primeira.
- Decision: 2026-12-25 (agente, D87) — quando outra aba tira o bloco de andamento, some só o cronômetro; o resto do painel e o digitado ficam.
- Decision: 2026-12-25 (agente, D89) — corrigir mantém `parado_em` e não cria pausa; "Continuar" grava a pausa sua desde essa hora. Altera a gravação da D80 e da D83.
- Decision: 2026-12-25 (agente, D91) — pausa que começou em outro dia mostra o dia ("ontem" ou "em 23 de dezembro"); a de hoje mostra só a hora; a notificação usa a data, nunca "ontem".
- Decision: 2026-12-25 (agente, D92) — com cronômetro, bloco começado antes de hoje e com fim previsto depois de hoje mostra a hora com "de amanhã"; os outros casos ficam como estão.
- Decision: 2026-12-25 (agente, D102) — o tempo do envio que falhou vale até devolver tempo, o contado ficar menor ou "Voltar"; o servidor grava o menor entre o enviado e o contado, sem ajuste. Altera a D83. O usuário deve conferir. Quem constrói é o ticket 4.
- Decision: 2026-12-25 (agente) — a história espera a 3.1 ("Começar") e a 4.4 (lembrete, que já inclui registrar e corrigir).
- Risco alto: muda o banco e mexe em começar, registrar, corrigir e lembrar, por onde passa todo registro. Conferência extra: abrir no app novo uma cópia de banco de teste no esquema 7 e fazer um bloco inteiro sem cronômetro, comparando registros e ciclo com a versão anterior.
- Os e2e de hoje simulam só o relógio do navegador. O servidor precisa receber o relógio ao subir, só pelos testes, sem variável nova no app do usuário (D69).
- O texto do pedido de permissão já fala em "pausar", que passa a ocorrer na história 2.
- Ao concluir, marcar como resolvidos em `deferred-work.md` os dois itens do épico 4 tratados pela D85.
