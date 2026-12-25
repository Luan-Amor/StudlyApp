---
id: 4
type: bug
title: "Falha ao ler o uso ou ao salvar grava o tempo errado"
parent: epic-cronometro
covers: [E07-REQ-07, E07-REQ-10, E07-REQ-14, E07-REQ-15, E07-REQ-16, E07-REQ-17, E07-REQ-18, E07-REQ-19, E07-REQ-25, E07-REQ-26, E07-REQ-27, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-34]
invariants: [INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [3]
refined: true
hitl: false
risk: medium
severity: P2
---

# Falha ao ler o uso ou ao salvar grava o tempo errado

## Description

R1: se a leitura do uso falha depois de uma ausência, a ausência conta como estudo. O app deve pausar já nessa falha, e só uma leitura com uso ou um clique termina a pausa.

R2: depois de um "Salvar registro" que falha, o campo fica preso num tempo que já não é o contado. Ele deve voltar a seguir o cronômetro ao devolver tempo, ao contado ficar menor ou em "Voltar".

R3: um clique que falha cala "Cronômetro de volta". O aviso deve sair se a pausa terminar depois da falha.

R5 e R7 são só testes. O teste instável do Pomodoro também é corrigido aqui, sem mudar o app.

**Leitura** é uma consulta do uso do computador com a repetição dela, se houver. **Contado** são os minutos do cronômetro.

## Reproduction

Bloco de 56 min, "Com cronômetro", começado às 14:05:00. Reproduzido pela retrospectiva em 2026-12-25, com banco temporário.

R1:

1. Use o computador até 14:20 e feche o app.
2. Reabra às 16:00, com a primeira leitura falhando, e registre nesse instante.

- Atual: "O cronômetro terminou com 56 min."; grava 56 min, `ajustado` 0, nenhuma pausa. Com a página já aberta e permissão, sai "Cronômetro terminado", e o fim verdadeiro, às 16:42, não avisa.
- Esperado: pausado desde 14:20; grava 15 min, `ajustado` 0, pausa de 14:20 a 16:00. O fim das 16:42 avisa.

R2, três casos:

| Caso | Atual | Esperado |
| --- | --- | --- |
| Sem uso de 14:20 a 14:40; salvar falha às 14:50; "Eu estava estudando"; salvar | 25, `ajustado` 0 | 45, `ajustado` 0 |
| Servidor fora de 14:20 a 14:50, sem uso; salvar falha às 14:50; salvar depois da volta | 45, `ajustado` 1 | 15, `ajustado` 0 |
| Salvar falha às 14:25; "Voltar"; estudar até 15:01; salvar | 20, `ajustado` 0 | 56, `ajustado` 0 |

R3:

1. Com permissão, fique sem uso desde 14:20. O app pausa.
2. Às 14:26, acione "Continuar" com o servidor sem responder. O uso volta às 14:27.

- Atual: a notificação da pausa fecha, e nenhuma outra sai.
- Esperado: sai "Cronômetro de volta", com 7 min.

Teste instável, em `app/e2e/pomodoro.spec.ts`, "servidor sem resposta nas trocas": falhou 3 de 39 vezes sob carga, no código original. Reproduzido no refino com atraso de rede no navegador (50, 150, 300 e 1000 ms): falhou nos quatro. Esperava nenhuma notificação às 14:30 e achou "Hora da pausa".

## Cause Hypothesis

- R1: nas duas primeiras falhas nada é aplicado ao cronômetro, e a rota responde como se não houvesse ausência. Na terceira, a hora da leitura vale como uso e termina a pausa aberta.
- R2: o tempo do envio não volta a seguir o cronômetro em caso nenhum. O servidor aceita um tempo maior que o contado e o marca como ajustado.
- R3: a tela avisa o clique a todas as abas antes de enviar, e nada desfaz isso na falha.
- Teste instável: a causa é do teste, não do app. Levar a página das 14:05 às 14:29 em passos cria uma busca a cada 10 s de relógio simulado, e elas formam fila. O teste corta o servidor com buscas ainda em curso, que o corte não alcança. Elas são respondidas depois de o servidor ir para 14:30, já com a pausa gravada, e a notificação sai certa. No refino, os pedidos registrados mostraram isso. Com o corte feito só depois de a fila esvaziar, passou nos quatro atrasos em que ela esvaziou em 30 s.

## Acceptance Criteria

Leitura que falha (R1, D101):

- **BUG-01 (E07-REQ-30) — Repetir:** QUANDO a leitura do uso falhar, o servidor deve repeti-la uma vez, na hora.
- **BUG-02 (E07-REQ-30) — Uma falha:** O servidor deve contar uma só falha quando as duas tentativas falharem, e nenhuma quando a segunda der certo.
- **BUG-03 (E07-REQ-30) — Depois de três:** ENQUANTO houver três ou mais falhas seguidas, o servidor deve fazer uma só tentativa por leitura.
- **BUG-04 (E07-REQ-25, 29) — Pausar na falha:** SE a leitura falhar com 5 min ou mais desde o ponto de medida, ENTÃO o app deve pausar por inatividade desde esse ponto. Ele é o último uso conhecido, o início ou o fim da última pausa, o que for mais tarde.
- **BUG-05 (E07-REQ-25) — Menos de 5 min:** SE houver menos de 5 min desde esse ponto, ENTÃO as duas primeiras falhas não devem mudar o cronômetro.
- **BUG-06 (E07-REQ-26) — Não terminar:** O app não deve terminar uma pausa por inatividade por causa de leitura que falhou, nem na terceira falha.
- **BUG-07 (E07-REQ-30) — Três falhas:** QUANDO a terceira leitura seguida falhar, o painel deve mostrar "Este computador não informa quando você para. Pause o cronômetro ao parar."
- **BUG-08 (E07-REQ-30) — Contar até o fim:** ENQUANTO houver três ou mais falhas seguidas e nenhuma pausa aberta, o app deve tratar a hora de cada leitura como uso, salvo o BUG-04.
- **BUG-09 (E07-REQ-07, 15) — Registrar:** QUANDO o usuário registrar com a leitura falhando, o app deve descontar a ausência e gravar a pausa até a hora de salvar.
- **BUG-10 (E07-REQ-10) — Aviso certo:** QUANDO a ausência for percebida por leitura que falhou, o app deve notificar "Cronômetro pausado", e não "Cronômetro terminado".
- **BUG-11 (E07-REQ-10) — Fim verdadeiro:** QUANDO o cronômetro terminar depois dessa pausa, o app deve notificar "Cronômetro terminado" uma vez.
- **BUG-12 (E07-REQ-29) — Começado na 7.1:** SE a leitura falhar num cronômetro com `sinal_em` igual ao início, ENTÃO o app não deve criar pausa (D93).

Tempo do envio que falhou, na tela (R2, D102):

- **BUG-13 (E07-REQ-28) — Devolver solta:** QUANDO uma pausa for devolvida depois do envio que falhou, o campo deve voltar a seguir o cronômetro.
- **BUG-14 (E07-REQ-15) — Contado menor solta:** QUANDO o contado ficar menor que o campo, o campo deve voltar a seguir o cronômetro.
- **BUG-15 (E07-REQ-15) — "Voltar" solta:** QUANDO o usuário acionar "Voltar", o campo deve voltar a seguir o cronômetro.
- **BUG-16 (E07-REQ-15) — De vez:** Depois de solto, o campo deve seguir o cronômetro até outro envio, a digitação ou a saída do bloco.
- **BUG-17 (E07-REQ-16) — O que não solta:** Recarregar, pausar, continuar ou esperar não devem mudar o tempo do primeiro envio.
- **BUG-18 (E07-REQ-16) — Outro envio:** QUANDO o campo solto for enviado, o app deve fixar o tempo desse envio, com as mesmas regras.
- **BUG-19 (E07-REQ-16, 19) — Digitado e corrigido:** O campo digitado deve continuar digitado, com `ajustado` 1. O fixo por "Corrigir registro" deve seguir as regras da 7.1 e da 7.2, também com "Voltar".

Tempo do registro, no servidor (R2, D102):

- **BUG-20 (E07-REQ-16) — O menor:** QUANDO o pedido trouxer `tempoContado` verdadeiro em bloco com cronômetro, o servidor deve gravar o menor entre o tempo enviado e o contado, com `ajustado` 0.
- **BUG-21 (E07-REQ-16) — Sem a marca:** SE o pedido não trouxer `tempoContado` verdadeiro, ENTÃO o servidor deve gravar o tempo enviado, com `ajustado` 1.
- **BUG-22 (E07-REQ-16) — Pedido repetido:** SE a sessão gravada tiver `ajustado` 0 e o pedido trouxer `tempoContado`, ENTÃO o servidor não deve comparar o tempo.
- **BUG-23 (E07-REQ-16) — Resto da comparação:** O servidor deve continuar a comparar os outros campos do pedido repetido.

Clique que falha (R3, D103):

- **BUG-24 (E07-REQ-10, 14) — Volta depois da falha:** SE "Continuar" ou "Eu estava estudando" falhar e a pausa terminar sozinha depois, ENTÃO o app deve notificar "Cronômetro de volta" uma vez, em cada aba com permissão.
- **BUG-25 (E07-REQ-10) — Resposta perdida:** SE o servidor atender o clique e só a resposta se perder, ENTÃO nenhuma aba deve notificar a volta.
- **BUG-26 (E07-REQ-10) — Sem falha:** ENQUANTO o clique estiver em envio e QUANDO ele der certo, nenhuma aba deve notificar a volta.

Regras certas, só testes (R5 e R7):

- **BUG-27 — Parcial recomeçado:** SE dois inícios do mesmo bloco usarem o mesmo cronômetro, ENTÃO `npm test` deve falhar.
- **BUG-28 (E07-REQ-34) — Pausa sua antes da troca:** SE a conta das trocas que faltam ignorar as pausas anteriores, ENTÃO `npm test` deve falhar.
- **BUG-29 (E07-REQ-34) — Segunda troca:** SE "Hora da pausa" não sair na segunda troca, ENTÃO `npm test` deve falhar.
- **BUG-30 (E07-REQ-25) — Ler depois de "Continuar":** SE o servidor não voltar a ler o uso depois de "Continuar", sem página aberta, ENTÃO `npm test` deve falhar.
- **BUG-31 (E07-REQ-30) — Texto na resposta dos botões:** SE a resposta de um botão do cronômetro não disser que falta detecção, ENTÃO `npm test` deve falhar.
- **BUG-32 (E07-REQ-30) — Falhas entre blocos:** O app deve manter a contagem de falhas seguidas ao trocar de bloco, até uma leitura dar certo.

Teste instável:

- **BUG-33 — Estável:** O teste "servidor sem resposta nas trocas" deve passar também com o computador sob carga e com a rede do navegador atrasada.
- **BUG-34 — O mesmo que afirma:** O teste corrigido deve manter todas as conferências de hoje, na mesma ordem e com os mesmos horários.
- **BUG-35 — Se a causa for do app:** SE quem constrói achar causa também no app, ENTÃO deve corrigi-la e registrar a prova em Notes.

Prova:

- **BUG-36 — Testes de regressão:** QUANDO os testes novos rodarem sem a correção, os de BUG-01, 04, 06, 09 a 11, 13 a 15, 20, 22 e 24 devem falhar.
- **BUG-37 — Prova de que já está certo:** SE a reprodução de R1, R2 ou R3 passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar dos critérios dela.
- **BUG-38 — Testes que já existem:** Só os dois testes de "Testes que mudam por decisão" podem mudar de expectativa. Nenhum outro pode ser afrouxado, pulado ou apagado.

## Telas e textos

Nenhum texto, estado ou botão novo. Os que os casos usam:

| Situação | Texto |
| --- | --- |
| Pausado na falha | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00.", com "Continuar" e "Eu estava estudando"; título "Pausado · Studly" |
| Sem detecção | "Este computador não informa quando você para. Pause o cronômetro ao parar." |
| Ajuda do campo, fixo ou solto | "Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado." |
| Notificação da volta | Título "Cronômetro de volta"; texto "7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco." |
| Resumo | "Pausas: 30 min por inatividade." |

Enquanto a leitura não responde, no máximo 4 s (duas tentativas de 2 s), a tela que abre mostra "Abrindo seu próximo bloco…", e o botão acionado fica desabilitado.

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: o esquema 8; bloco sem cronômetro; as contas de pausa, foco e fim; as horas das leituras (D96); fechar o app abandona a leitura em curso, sem repetir nem gravar.
- R7 não é defeito. A contagem é do computador, não do bloco: três falhas seguidas são três falhas seguidas (E07-REQ-30), e só uma leitura certa a zera (D101). Zerá-la por bloco esconderia o texto no começo de cada bloco.
- BUG-27 a BUG-32 não mudam comportamento.
- Custos aceitos (D101): sem detecção, app fechado ou computador suspenso por 5 min ou mais pede um clique para voltar; se a leitura das 14:24:59 falhar inteira, quem voltou às 14:24:45 vê uma pausa de 5 min e pode devolvê-la.
- Custo aceito (D102): quem deixa o formulário aberto depois da falha e segue estudando sem "Voltar" salva o tempo do primeiro envio.
- Fora deste ticket: R6, que a D104 mantém como está; R4, já resolvido em `decisoes-autonomas.md`.

### Testes que mudam por decisão

| Teste | Hoje | Passa a esperar | Motivo |
| --- | --- | --- | --- |
| `app/server/uso.test.ts`, "sem detecção do começo ao fim: nenhuma pausa e termina com 56; app fechado por 20 min ainda é descontado" | A pausa das 14:20 termina sozinha às 14:40:00 | Pausa de 14:20 aberta até "Continuar"; continuado às 14:42, termina às 15:23 com 56 | D101: leitura que falha não termina pausa |
| `app/server/cronometro.test.ts`, "registro pedido direto maior que o contado" | 37 com `ajustado` 1 | 36 com `ajustado` 0 | D102: o servidor grava o menor |

O nome dos dois muda junto, para dizer o resultado novo.

### Documento de arquitetura

Quem construir deve atualizar `decisao-tecnologia-e-dados.md`:

- "Registro de fim de bloco", item "Pedido repetido", no fim: "Com `ajustado` 0 na sessão gravada e `tempoContado` no pedido, o tempo não entra na comparação (D102)."
- "Registro de fim de bloco", item "Tempo do cronômetro", no lugar das duas últimas frases: "Se ela tem cronômetro e `tempoContado` é verdadeiro, o servidor grava o menor entre o tempo enviado e os minutos inteiros que ele mesmo contou (no mínimo 1), com `ajustado` 0 nos dois registros da sessão. Senão, grava o tempo enviado, com 1 (D102)."
- "Cronômetro do bloco", item "Leituras", no lugar da última frase: "A leitura que falha é repetida uma vez, na hora; depois de três falhas seguidas, há uma só tentativa, até uma dar certo. Leitura que falha com 5 min ou mais desde o ponto de onde se mede grava a pausa por inatividade, e nunca termina uma (D101). Com três falhas seguidas e nenhuma pausa aberta, a hora de cada leitura vale como sinal, e o painel avisa que não há detecção. A contagem de falhas não vai ao banco nem recomeça em outro bloco."
- "Cronômetro do bloco", item "Inatividade": o "primeiro sinal" que termina a pausa vem de uma leitura que deu certo.

## Verification

Salvo indicação, bloco de 56 min começado às 14:05:00 com cronômetro, em uso até 14:20:00. Pausas no formato início a fim; "aberta" é fim nulo no banco. O teste controla o relógio e a leitura do uso.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-04, 07 | App fechado às 14:20 e reaberto às 16:00; a leitura falha | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00."; título "Pausado · Studly"; pausa de 14:20 aberta; sem o texto de falta de detecção | Teste automático e e2e |
| BUG-09 | Registrar nesse instante | 15 min, `ajustado` 0; pausa de 14:20 a 16:00 | Teste automático |
| BUG-04, 06 | A detecção volta às 16:00:30; "Continuar" às 16:01 | Pausado até o clique; pausa de 14:20 a 16:01; termina às 16:42 com 56 | Teste automático |
| BUG-10, 11 | O mesmo, com permissão e a página aberta desde antes | Às 16:00, só "Cronômetro pausado"; às 16:42, "Cronômetro terminado", uma vez | Teste e2e |
| BUG-06, 07, 08 | Reaberto às 16:00, e a detecção nunca volta | Às 16:00:30, sem o texto de falta de detecção; às 16:01, com ele, e ainda pausado; "Continuar" às 16:01 conta até 16:42, com 56 | Teste automático |
| BUG-04, 06 | Reaberto às 14:40, a leitura falha, e a de 14:40:30 mostra uso | Pausa de 14:20 a 14:40:30; conta sozinho; fim às 15:21 | Teste automático |
| BUG-06 | Sem detecção desde o começo; app fechado de 14:20 a 14:40; "Continuar" às 14:42 | Pausado desde 14:20 até o clique; termina às 15:23 com 56 | Teste automático: o que muda por decisão |
| BUG-06 | Último uso às 14:10; pausado; a detecção cai às 14:19; volta às 14:27, com uso | Pausa de 14:10 aberta, com o texto de falta de detecção; depois, de 14:10 a 14:27, sem o texto, e fim às 15:18 | Teste automático |
| BUG-06 | O mesmo, sem a detecção voltar | Pausado desde 14:10 até "Continuar" | Teste automático |
| BUG-01, 02 | Sem uso de 14:20:00 a 14:24:45; falha só a primeira tentativa das 14:24:59 | Duas tentativas às 14:24:59; nenhuma pausa; às 14:30, 25 min contados | Teste automático |
| BUG-05, 08 | App fechado de 14:20 a 14:24; todas as leituras falham | Nenhuma pausa; `sinal_em` fica em 14:20:00 nas duas primeiras falhas; termina às 15:01 com 56 | Teste automático |
| BUG-01, 03 | Todas as leituras falham desde 14:20:30, com o app aberto | Duas tentativas em cada uma das três primeiras leituras; uma em cada seguinte; depois de uma certa, a próxima falha volta a ter duas | Teste automático |
| BUG-04, 08 | Sem detecção há mais de três leituras; computador suspenso de 14:20 a 14:40 | Pausa de 14:20 aberta, à espera de "Continuar" | Teste automático |
| BUG-04 | Pomodoro, app fechado às 14:28 e reaberto às 16:00; a leitura falha | Pausas `pomodoro` de 14:30 a 14:35 e por inatividade de 14:35, aberta; "Faltam 31:00."; 25 min contados | Teste automático |
| BUG-12 | `sinal_em` igual ao início; a primeira leitura, às 14:50, falha, e as seguintes também | Nenhuma pausa; às 14:51, contando com 46 | Teste automático |
| BUG-13 | Sem uso de 14:20 a 14:40; salvar falha às 14:50 com 25; "Eu estava estudando"; salvar | Campo de 25 para 45; grava 45, `ajustado` 0 | Teste e2e |
| BUG-14, 20 | Servidor fora de 14:20 a 14:50, sem uso; salvar falha às 14:50 com 45; salvar depois de a tela se atualizar | Campo 15; grava 15, `ajustado` 0; "Pausas: 30 min por inatividade." | Teste e2e |
| BUG-20 | O mesmo, salvando antes de a tela se atualizar | Campo 45; grava 15, `ajustado` 0; o mesmo resumo, sem aviso | Teste automático e e2e |
| BUG-15 | Salvar falha às 14:25 com 20; "Voltar"; estudar até 15:01; abrir e salvar | Campo 56; grava 56, `ajustado` 0 | Teste e2e |
| BUG-22 | Gravado às 14:25 com 20, e a resposta se perde; "Voltar"; salvar de novo às 14:27 | Resumo com 20; uma sessão só, `ajustado` 0; sem "Este bloco já estava registrado. Vale o primeiro registro." | Teste automático e e2e |
| BUG-23, 21 | Sessão gravada com 20 e 14 feitas, `ajustado` 0: repetir com 15 feitas; repetir com 21 e `tempoContado` falso | Nos dois, "Este bloco já estava registrado. Vale o primeiro registro."; nada muda no banco | Teste automático |
| BUG-16, 18 | Caso do BUG-14 já solto: às 14:51, "Continuar"; às 14:55, salvar falha com 19; às 14:58, salvar | Campo 19 às 14:55 e às 14:58; grava 19, `ajustado` 0 | Teste e2e |
| BUG-17 | Salvar falha às 14:41 com 36; recarregar, pausar e continuar; salvar às 14:45 | 36, `ajustado` 0 | Teste e2e já existente |
| BUG-19 | Digitar 30; salvar falha; "Voltar"; abrir e salvar às 14:45 | Campo 30; grava 30, `ajustado` 1 | Teste e2e |
| BUG-19 | Registrar às 14:41 com 36; "Corrigir registro"; "Voltar"; abrir às 14:45 | Campo 36, com o cronômetro pausado; salvo assim, 36 e `ajustado` 0 | Teste e2e |
| BUG-20 | Às 14:41:59, pedido direto com 37 e `tempoContado` | 36, `ajustado` 0 | Teste automático: o que muda por decisão |
| BUG-20, INV-10 | O mesmo num bloco com 19 min de leitura | 12 passivo e 24 ativo, os dois com `ajustado` 0 | Teste automático |
| BUG-21 | Às 14:41:59, 36 com `tempoContado` falso ou ausente | 36, `ajustado` 1 | Teste já existente |
| BUG-24 | Duas abas com permissão; sem uso desde 14:20; "Continuar" falha às 14:26, sem chegar ao servidor; uso às 14:27 | Pausa de 14:20 a 14:27; nas duas abas, "Cronômetro pausado" fecha e sai "Cronômetro de volta", uma vez | Teste e2e |
| BUG-24 | O mesmo com "Eu estava estudando" | O mesmo resultado; pausa não devolvida | Teste e2e |
| BUG-25 | O mesmo, com o servidor atendendo às 14:26 e a resposta perdida, nos dois botões | Pausa de 14:20 a 14:26, devolvida só no segundo; nenhuma "Cronômetro de volta" em aba nenhuma | Teste e2e |
| BUG-26 | "Continuar" e "Eu estava estudando" que dão certo, com duas abas | Nenhuma "Cronômetro de volta" | Teste e2e já existente |
| BUG-27 | Pausa sua de 14:10 a 14:12; registrar às 14:18 com 5 feitas; recomeçar às 14:20; registrar às 14:35 | O segundo cronômetro nasce sem pausas; grava 11 e 15, `ajustado` 0; a pausa fica só no primeiro | Teste automático |
| BUG-28 | Bloco de 60 min em Pomodoro, pausa sua de 14:10 a 14:40 | Pausas `pomodoro` de 15:00 a 15:05 e de 15:30 a 15:35; termina às 15:45 com 60 | Teste automático |
| BUG-29 | Bloco de 60 min em Pomodoro, às 15:00 | "Hora da pausa", "5 min de pausa. O foco volta às 15:05." | Teste automático |
| BUG-30 | "Pausar" às 14:20 e "Continuar" às 14:30, sem mais pedidos | O servidor lê o uso às 14:30, sozinho | Teste automático |
| BUG-31 | Três falhas; "Pausar"; "Continuar" | As duas respostas trazem a falta de detecção | Teste automático |
| BUG-32 | Falhas às 14:20:30 e 14:21:00; registrar; começar outro bloco às 14:40, com a primeira leitura falhando | O texto de falta de detecção aparece; nenhuma pausa; às 14:50, contando | Teste automático |
| BUG-27 a BUG-31 | Quebrar a regra de cada um, um por vez, e devolvê-la | Um teste falha em cada caso | Execução registrada no plano |
| BUG-33, 34 | O teste, 40 vezes com o computador sob carga; e com atraso de rede de 50, 150 e 300 ms | Nenhuma falha; as mesmas conferências | Execução registrada no plano |
| BUG-36 | Rodar os testes novos sem a correção | Falham os listados em BUG-36 | Execução registrada no plano |

Verify: com uso até 14:20 e o app reaberto às 16:00 com a leitura falhando, o painel diz que pausou às 14:20, e o registro leva 15 min, sem ajuste. `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md, section Findings (R1, R2, R3, R5 e R7)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D69, D83, D89, D93, D95, D96, D101 a D104)
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Registro de fim de bloco e Cronômetro do bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D101) — leitura do uso que falha é repetida uma vez, pode começar uma pausa por inatividade e nunca termina uma. Altera a D69 e completa a D96. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D102) — o tempo do envio que falhou vale até devolver tempo, o contado ficar menor ou "Voltar"; o servidor grava o menor entre o enviado e o contado, sem ajuste. Altera a D83. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D103) — só cala "Cronômetro de volta" o clique que terminou a pausa: compara-se o fim dela com a hora da falha.
- Decision: 2026-12-25 (agente, D104) — "Eu estava estudando" continua a sair quando começa a pausa do Pomodoro; o R6 fica fora. O usuário deve conferir.
- Decision: 2026-12-25 (agente) — espera a história 3: mexe no mesmo código das três.
- Lugares apontados: `app/server/uso.ts` (`fazerLeitura`); `app/server/registro.ts` (`igual`, `registrar`); `app/web/src/Registro.tsx` (`segue`, `salvar`); `app/web/src/Inicio.tsx` (`aoVoltar`, `avisarClique`); `app/web/src/lembrete.ts` (`foiClique`, `clicar`); `app/server/cronometro.ts` (`achar`); `app/shared/cronometro.ts` (`contadoNoComeco`, `avisoPomodoro`); `app/server/index.ts` (`uso.rearmar`, `comDeteccao`).
- Conferido em 2026-12-25, em cópia descartável com um protótipo das três correções: os casos principais de R1, R2 e R3 da tabela saíram do app. Dos 456 testes de `npm test`, só falharam os dois que mudam por decisão. Os e2e do cronômetro, da inatividade e do Pomodoro passaram (80 de 80); os outros não foram rodados. Os testes de BUG-27 a BUG-31 passaram no código atual e falharam com a regra quebrada.
- Risco medium: muda o tempo gravado no registro, mas só depois de uma falha, sem mudar o esquema; "Corrigir registro" conserta um valor errado. A severidade é P2 pelo mesmo motivo.
