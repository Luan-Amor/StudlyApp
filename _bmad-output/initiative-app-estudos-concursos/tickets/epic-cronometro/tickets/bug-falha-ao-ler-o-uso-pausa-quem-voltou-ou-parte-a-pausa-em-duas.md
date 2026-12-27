---
id: 5
type: bug
title: "Falha ao ler o uso pausa quem voltou ou parte a pausa em duas"
parent: epic-cronometro
covers: [E07-REQ-07, E07-REQ-10, E07-REQ-11, E07-REQ-17, E07-REQ-25, E07-REQ-26, E07-REQ-28, E07-REQ-29, E07-REQ-30, E07-REQ-34, E07-REQ-36]
invariants: [INV-10]
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [4]
refined: true
hitl: false
risk: medium
severity: P2
---

# Falha ao ler o uso pausa quem voltou ou parte a pausa em duas

## Description

R9: se a leitura do uso para de funcionar pouco antes dos 5 min sem uso, o app pausa mesmo quem já voltou. Ele deve continuar contando (decisão do usuário, D105).

R8: se a leitura falha ao reabrir o app e a seguinte dá certo, uma ausência vira duas pausas, com até 5 min de uso descontados e dois avisos. A leitura certa deve corrigir a pausa aberta pela falha.

O caso principal da D101 não muda: app fechado ou computador suspenso por 5 min ou mais, com a leitura falhando na volta, pausa desde o último uso.

Termos deste ticket:

- **Leitura**: uma consulta do uso, com a repetição dela, se houver. Falha se todas as tentativas falham.
- **Ponto de medida**: o último uso conhecido, o início do bloco ou o fim da última pausa, o que for mais tarde.
- **Leitura anterior**: a última antes desta, certa ou não, feita desde que o app abriu. Logo depois de abrir, não há.
- **Pausa provisória**: pausa por inatividade aberta por uma leitura que falhou, até a primeira leitura certa ou um clique.

## Reproduction

Bloco de 56 min, "Com cronômetro", começado às 14:05:00. Reproduzido pela retrospectiva em 2026-12-26 e de novo no refino, no código atual, com banco temporário.

R9:

1. Fique sem uso de 14:20:00 a 14:24:10, com o app aberto, e volte a usar o computador.
2. Faça todas as leituras falharem depois das 14:24:10.

- Atual: às 14:25:00, "Cronômetro pausado: sem uso do computador desde 14:20." Sem clique, ficam 15 min contados.
- Esperado: segue contando e termina às 15:01 com 56 min, sem pausa.

R8:

1. Use o computador até 14:24:50, com o app fechado desde 14:20:00. Fique sem uso até 14:40:00.
2. Reabra às 14:35:00, com essa leitura falhando. As seguintes dão certo.

| | Atual | Esperado |
| --- | --- | --- |
| Pausas gravadas | 14:20:00 a 14:24:50 e 14:24:50 a 14:40:00 | só 14:24:50 a 14:40:00 |
| Às 14:41:00 | faltam 40:00 | faltam 35:10 |
| "Eu estava estudando" | devolve só a segunda | devolve a pausa inteira |
| "Cronômetro pausado" | sai duas vezes | sai uma vez |

## Cause Hypothesis

- R9: a falha pausa sempre que há 5 min desde o último uso conhecido. Não distingue o app que ficou parado do app que estava aberto e tentando ler.
- R8: a falha abre a pausa desde o último uso conhecido. A leitura certa trata um uso mais tarde como volta: fecha essa pausa e abre outra.
- Avisos do R8: a tela só guarda o último acontecimento avisado e o reconhece pelo `id` da pausa. O banco reusa o `id` de uma pausa apagada.

## Regra

**1. Leitura que falha, sem pausa aberta.** Ela só abre pausa por inatividade se já passaram 5 min ou mais desde o mais tarde entre o ponto de medida e a leitura anterior. A pausa começa no ponto de medida. Senão, as duas primeiras falhas seguidas não gravam inatividade nem uso. A partir da terceira, a hora da leitura vale como uso, sem pausa no trecho das falhas.

**2. Leitura certa com pausa provisória aberta.** Ficam as mesmas pausas, com os mesmos horários, que ela daria se as leituras que falharam não tivessem sido feitas.

**3. Todo o resto** segue as regras de hoje, inclusive a leitura certa sem pausa aberta e a pausa já aberta quando a detecção cai.

### Exemplos do R9

Uso até 14:20:00 e leituras certas até a primeira falha indicada, salvo indicação. "Falham" são leituras inteiras.

| Caso | O que ocorre |
| --- | --- |
| De volta às 14:24:10; falham 14:24:30, 14:24:59, 14:25:00 e todas depois | Conta sempre. O texto de falta de detecção aparece às 14:25:00. Termina às 15:01 com 56, sem pausa |
| Última certa às 14:24:59, ainda sem uso; falham 14:25:00 e todas depois | O mesmo; o texto aparece às 14:26:00. A ausência conta, se a pessoa não voltou (custo aceito, D105) |
| Última certa às 14:25:00, ainda sem uso; falham todas depois | A leitura certa já pausou desde 14:20. Fica pausado até "Continuar" |
| Voltou antes de 3 falhas, com uso: falham 14:24:59 e 14:25:00; às 14:25:30 há uso | Conta até 14:25:30. Aí, pausa já fechada de 14:20:00 a 14:25:30, com 15 min, que se pode devolver (D106) |
| Voltou antes de 3 falhas, seguiu ausente: o mesmo, com último uso às 14:20 | Às 14:25:30, pausado desde 14:20 |
| Voltou depois de 3 falhas, com uso: falham 14:24:59, 14:25:00 e 14:25:30; às 14:26:00 há uso | Nenhuma pausa. Termina às 15:01 com 56 |
| Voltou depois de 3 falhas, seguiu ausente até 14:40: às 14:26:00, último uso às 14:20 | Segue contando. Às 14:30:30, pausado desde 14:25:30, com 20 min (D107) |
| Falha isolada às 14:24:59; de volta desde 14:24:45; às 14:25:00 há uso | Pausa já fechada de 14:20:00 a 14:25:00 (D106) |
| Falha isolada às 14:25:00; às 14:25:30, último uso às 14:20 | Às 14:25:30, pausado desde 14:20 |
| App fechado de 14:20 a 14:25 ou mais; falha ao reabrir | Pausado desde 14:20, já na primeira falha |
| App fechado de 14:20 a 14:24:30; falham todas depois | Conta e termina às 15:01 com 56 (D108) |
| Uso até 14:17, app fechado de 14:20 a 14:24; falha ao reabrir | Pausado desde 14:17: o app não sabe quando foi fechado (D108) |
| App aberto, computador suspenso de 14:20 a 14:40; falha na volta | Pausado desde 14:20 |
| Uso até 14:17, computador suspenso de 14:20 a 14:24; falham todas depois | Conta: ficou parado só 4 min (D108) |
| Falham 14:24:59 e 14:25:00; suspenso de 14:25 a 14:40; falha na volta | Pausado desde 14:20 |
| Falham 14:24:59 a 14:26:00; suspenso até 14:40; falha na volta | Pausado desde 14:26:00, a última falha que valeu como uso |
| Pomodoro: uso até 14:29, pausa do Pomodoro de 14:30 a 14:35; falham 14:39:59 e todas depois | Conta desde 14:35. Termina às 15:06 com 56 |
| Pomodoro: uso até 14:24:45; falham 14:29:44 e todas depois | Pausa do Pomodoro de 14:30 a 14:35. Termina às 15:06 com 56, sem outra pausa |
| Uso até 14:10, pausado; a detecção cai às 14:19 | Segue pausado desde 14:10 até uma leitura com uso ou "Continuar" |

## Acceptance Criteria

A numeração continua a do ticket 7.4, porque os testes usam os ids no nome.

A detecção cai (R9):

- **BUG-39 (E07-REQ-25, 29) — Quando pausar na falha:** SE a leitura falhar 5 min ou mais depois do ponto de medida e da leitura anterior, ENTÃO o app deve pausar desde esse ponto.
- **BUG-40 (E07-REQ-29) — App recém-aberto:** SE não houver leitura anterior, ENTÃO o app deve medir os 5 min só do ponto de medida.
- **BUG-41 (E07-REQ-30) — Continuar contando:** SE a leitura falhar sem as condições de BUG-39 ou BUG-40, ENTÃO o app não deve abrir pausa por inatividade.
- **BUG-42 (E07-REQ-30) — Duas primeiras falhas:** ENQUANTO BUG-41 valer e houver uma ou duas falhas seguidas, o app deve manter o último uso conhecido.
- **BUG-43 (E07-REQ-30) — Terceira falha:** QUANDO a terceira falha seguida ocorrer sob BUG-41, o app deve contar todo o trecho desde o ponto de medida.
- **BUG-44 (E07-REQ-25) — Volta antes de três:** QUANDO uma leitura der certo depois de uma ou duas falhas, o app deve medir a ausência desde o último uso conhecido.
- **BUG-45 (E07-REQ-25) — Volta depois de três:** QUANDO uma leitura der certo depois de três ou mais falhas contadas como uso, o app deve medir a ausência desde a última delas.
- **BUG-46 (E07-REQ-26) — Pausa já aberta:** ENQUANTO houver pausa por inatividade aberta, a leitura que falha não deve mudar essa pausa.
- **BUG-47 (E07-REQ-34) — Trocas do Pomodoro:** O app deve gravar cada pausa do Pomodoro com o mesmo início e fim, com ou sem falha de detecção sob BUG-41.

A leitura certa corrige a pausa (R8):

- **BUG-48 (E07-REQ-25) — Mesmas pausas:** QUANDO a primeira leitura certa encontrar uma pausa provisória, o app deve deixar as pausas que ela daria sem as leituras que falharam.
- **BUG-49 (E07-REQ-25) — Mudar o começo:** SE a correção só mudar o começo da pausa provisória, ENTÃO o app deve manter a mesma pausa, com o mesmo `id`.
- **BUG-50 (E07-REQ-25) — Tirar a pausa:** SE a leitura certa não der pausa por inatividade nenhuma, ENTÃO o app deve apagar a pausa provisória.
- **BUG-51 (E07-REQ-11) — App reaberto no meio:** SE o app for reaberto entre a falha e a leitura certa, ENTÃO a correção deve ser a mesma.
- **BUG-52 (E07-REQ-28) — Devolver:** QUANDO "Eu estava estudando" for acionado depois da correção, o app deve devolver a pausa corrigida inteira.
- **BUG-53 (E07-REQ-07, 28) — O usuário agiu antes:** SE o usuário acionar "Continuar" ou "Eu estava estudando", ou registrar, antes da leitura certa, ENTÃO nenhuma leitura posterior deve mudar essa pausa.
- **BUG-54 (E07-REQ-10) — Um aviso só:** QUANDO a pausa provisória só mudar de começo, nenhuma aba deve notificar de novo.
- **BUG-55 (E07-REQ-10) — Pausa que sai:** QUANDO a pausa provisória for apagada, o app deve fechar "Cronômetro pausado", sem notificar "Cronômetro de volta".
- **BUG-56 (E07-REQ-10) — Sem aviso antigo:** QUANDO a pausa provisória for apagada, o app não deve repetir a notificação de uma pausa anterior.
- **BUG-57 (E07-REQ-10) — Pausa seguinte avisa:** QUANDO uma pausa nova começar depois de a provisória ser apagada, o app deve notificar "Cronômetro pausado" uma vez.

Prova:

- **BUG-58 — Testes de regressão:** QUANDO os testes novos rodarem sem a correção, os de BUG-41, 43, 48 a 52, 54 e 55 devem falhar.
- **BUG-59 — Testes que já existem:** Nenhum teste existente pode mudar de expectativa, ser pulado ou ser apagado.
- **BUG-60 — Prova de que já está certo:** SE a reprodução de R8 ou R9 passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar dos critérios dela.

## Telas e textos

Nenhum texto, estado ou botão novo. Os que os casos usam:

| Situação | O que aparece |
| --- | --- |
| R9, contando sem detecção | "Este computador não informa quando você para. Pause o cronômetro ao parar.", a partir da terceira falha |
| R8, entre a falha e a leitura certa | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00." |
| R8, depois da correção | "Cronômetro pausado: sem uso do computador desde 14:24. Faltam 36:10." |
| R8, notificação já aberta | Continua com "Sem uso do computador desde 14:20. Esse tempo não conta." (custo aceito, D109) |
| R8, pausa apagada | O painel e o título voltam a contar, sem "Você ficou … min sem usar o computador" nem "Eu estava estudando" para ela |

## Invariants & Boundaries

- Binding invariants: `INV-10` (ativo vs. passivo)
- Must not change: o esquema 8; as horas das leituras (D96); a repetição e a contagem das falhas (D101); a hora em que o texto de falta de detecção aparece; o cronômetro começado na versão 7.1 (D93); bloco sem cronômetro.
- A correção do R8 vale só para leituras certas. O clique do usuário termina a pausa, como hoje, e nunca a corrige.
- Uso achado 5 min ou mais depois do começo da pausa provisória dá duas pausas verdadeiras, como sem a falha. A segunda avisa.
- Custos aceitos: os da D105 (usuário) e os da D106 a D111 (agente).
- Fora deste ticket: R10 a R13 da retrospectiva.
- Os requisitos do épico não mudam de texto: E07-REQ-25, 29 e 30 já dizem a regra.

### Testes que mudam por decisão

Nenhum. Quem construir pode acrescentar um parâmetro às chamadas de um teste de unidade, sem mudar o que ele espera.

### Documento de arquitetura

Quem construir deve atualizar `decisao-tecnologia-e-dados.md`, seção "Cronômetro do bloco", item "Leituras". No lugar da frase que começa em "Leitura que falha com 5 min ou mais" e termina em "(D101).":

> "Leitura que falha nunca termina uma pausa por inatividade (D101). Só abre uma, desde o ponto de onde se mede, se passaram 5 min ou mais desde esse ponto e desde a leitura anterior, certa ou não, feita desde que o app abriu; a hora dessa leitura fica só em memória (D105, D108). Senão, as duas primeiras falhas não mudam o sinal. A pausa aberta por uma falha é provisória: a primeira leitura certa deixa as mesmas pausas que daria sem a falha, e para isso pode mudar o começo dela, com o mesmo `id`, ou apagá-la (D109, D110). Um clique ou o registro a torna definitiva (D111)."

## Verification

Bloco de 56 min começado às 14:05:00, em uso até 14:20:00, salvo indicação. O teste controla o relógio e a leitura do uso. "Aberta" é fim nulo no banco.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-39 a 47 | Cada linha de "Exemplos do R9" | O resultado da linha: pausas no banco, minutos e fim | Teste automático |
| BUG-42 | Sem uso desde 14:20; falham 14:24:59 e 14:25:00 | `sinal_em` em 14:20:00, nenhuma pausa, "Faltam 36:00 para terminar." | Teste automático |
| BUG-41, 43 | R9, com a página aberta e permissão | Nenhuma "Cronômetro pausado"; o texto de falta de detecção; "Cronômetro terminado" às 15:01 | Teste e2e |
| BUG-48, 49 | R8, principal | Às 14:35, pausa de 14:20 aberta; às 14:35:30, a mesma pausa desde 14:24:50; às 14:41, pausa de 14:24:50 a 14:40:00 e faltam 35:10 | Teste automático |
| BUG-48 | R8, com três falhas antes da leitura certa das 14:36:30 | O mesmo às 14:41 | Teste automático |
| BUG-48 | R8, com o computador suspenso no lugar do app fechado | O mesmo às 14:41 | Teste automático |
| BUG-51 | R8; reaberto de novo às 14:36:00, com a leitura certa | O mesmo às 14:41 | Teste automático |
| BUG-48 | Uso até 14:26:00, sem uso até 14:40; reaberto às 14:35 com falha | Pausas de 14:20 a 14:26 e de 14:26 a 14:40; às 14:41 faltam 40:00, como sem a falha | Teste automático |
| BUG-48 | Uso até 14:24:50, sem uso até 14:58; reaberto às 14:52 com falha | Pausa de 14:24:50 aberta, à espera de "Continuar"; faltam 36:10 | Teste automático |
| BUG-48 | Pausa sua de 14:12 a 14:20; app fechado; último uso às 14:15; reaberto às 14:35 com falha | Uma pausa por inatividade só, desde 14:20; nenhuma de 0 s | Teste automático |
| BUG-48, 47 | Pomodoro; app fechado às 14:22, uso até 14:26, sem uso até 14:50; reaberto às 14:45 com falha | Às 14:45:30, pausa do Pomodoro de 14:30 a 14:35 e por inatividade desde 14:35, com o `id` da provisória; às 14:51, "Foco 2 de 2. Faltam 30:00 para terminar." | Teste automático |
| BUG-48 | Sequências sorteadas de uso, com o app reaberto e uma ou duas falhas antes da leitura certa | As mesmas pausas que reabrir o app só na hora da leitura certa | Teste automático |
| BUG-50 | Reaberto às 14:26:00 com falha; às 14:26:30, uso até 14:24:50; sem uso até 14:40 | Às 14:26:30, nenhuma pausa e 21 min; às 14:29:50, pausa desde 14:24:50 | Teste automático |
| BUG-52 | R8, às 14:41: "Eu estava estudando" | Faltam 20:00; a pausa de 14:24:50 fica devolvida | Teste automático |
| BUG-53 | R8, às 14:35: "Continuar" | Pausa de 14:20 a 14:35, igual depois da leitura certa | Teste automático |
| BUG-53 | R8, às 14:35: "Eu estava estudando" | A mesma pausa, devolvida; 30 min contados | Teste automático |
| BUG-53, INV-10 | R8, às 14:35: registrar | 15 min, `ajustado` 0; pausa de 14:20 a 14:35 | Teste automático |
| BUG-54 | R8, com duas abas abertas desde antes e permissão | Em cada aba, "Cronômetro pausado" uma vez e, depois das 14:40, "Cronômetro de volta" uma vez | Teste e2e |
| BUG-55, 57 | Caso do BUG-50, com a página aberta desde antes e permissão | Às 14:26:30, "Cronômetro pausado" fechada e nenhuma outra; às 14:29:50, sai "Cronômetro pausado" de novo | Teste e2e |
| BUG-56 | O mesmo, com uma ausência já avisada de 14:08 a 14:15 | Às 14:26:30, nenhuma "Cronômetro de volta" repetida | Teste e2e |
| BUG-56 | O mesmo em Pomodoro, com "Fim da pausa" já avisada antes da pausa provisória | "Fim da pausa" não se repete | Teste e2e |
| BUG-59 | Os testes de hoje, sem mudar expectativas | Todos passam | `npm test` e `npm run test:e2e` |
| BUG-58 | Rodar os testes novos sem a correção | Falham os listados em BUG-58 | Execução registrada no plano |

Verify: app fechado às 14:20, computador em uso até 14:24:50 e app reaberto às 14:35 com uma leitura falhando: às 14:41 faltam 35:10, com uma pausa só. `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/epic-cronometro-retrospective.md, section Findings (R8 e R9)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-cronometro/decisoes-autonomas.md (D69, D77, D95, D96, D101, D105 a D111)
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Cronômetro do bloco
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-27 (usuário, D105) — se a leitura do uso para de funcionar pouco antes dos 5 min sem uso, "continue contando". Custo apresentado: conta uma ausência, se a pessoa não tiver voltado. Altera o item 2 da D101 e confirma o item 4.
- Decision: 2026-12-27 (usuário) — R8 e R9 são corrigidos no mesmo ticket.
- Decision: 2026-12-27 (agente, D106) — se a detecção volta antes da terceira falha, a leitura certa decide; a pausa que ela der pode ser devolvida. O usuário deve conferir.
- Decision: 2026-12-27 (agente, D107) — se volta depois da terceira, o trecho contado fica. O usuário deve conferir.
- Decision: 2026-12-27 (agente, D108) — o limite é 5 min parado, medido da leitura anterior; app recém-aberto mede do último uso. O usuário deve conferir.
- Decision: 2026-12-27 (agente, D109) — a pausa aberta por uma falha é provisória; a leitura certa a corrige, sem outro aviso. O usuário deve conferir.
- Decision: 2026-12-27 (agente, D110) — pausa que não devia existir sai sem "Cronômetro de volta". O usuário deve conferir.
- Decision: 2026-12-27 (agente, D111) — o que o usuário fez antes da leitura certa fica.
- Decision: 2026-12-27 (agente) — espera a história 4: corrige o código dela.
- Lugares apontados: `app/server/uso.ts` (`fazerLeitura`, `ultima`); `app/shared/cronometro.ts` (`aplicarLeitura`, `aplicarFalha`); `app/server/cronometro.ts` (`gravarMudanca`); `app/web/src/lembrete.ts` (`verPausa`, `acontecimento`, `visto`).
- Pista para o BUG-51: dá para reconhecer a pausa provisória sem guardar nada. Pausa aberta por leitura certa só vê uso novo 5 min ou mais depois do próprio começo; se o uso é de antes disso, foi uma falha que a abriu. A exceção é o relógio do computador atrasado, em que a pausa não deve passar a sair por engano num clique.
- Conferido em 2026-12-27, em cópia descartável com um protótipo no servidor, sem mudar as telas: os exemplos do R9 e os casos de pausas e tempos do R8 saíram do app. Os 489 testes de `npm test` e os e2e do cronômetro, da inatividade e do Pomodoro (98) passaram sem mudar expectativa; os outros e2e não foram rodados. Em uma aba, BUG-54 e o fechamento de BUG-55 já saíram certos.
- No mesmo protótipo, 400 sequências sorteadas, nos dois modos, com uma ou duas falhas ao reabrir: nenhuma diferença nas pausas contra reabrir o app só na hora da leitura certa.
- BUG-56 e BUG-57 não foram reproduzidos: o defeito na tela foi só lido no código (D110). Aparecem quando a pausa é apagada.
- Risco medium: muda o tempo gravado, mas só depois de uma falha de leitura, sem mudar o esquema; "Corrigir registro" conserta um valor errado.
