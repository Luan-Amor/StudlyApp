---
type: epic
title: "Pagar a dívida: caderno de erros com revisão espaçada"
parent: "initiative-app-estudos-concursos"
covers: [CAP-6]
okrs: []
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions: []
after: []
refined: true
risk: high
---

# Pagar a dívida: caderno de erros com revisão espaçada

## Description

Erros e chutes levam o assunto ao caderno de erros. A revisão = refazer as erradas (filtro de erros do QConcursos) e depois 10–20 questões novas do mesmo assunto, conforme o tempo do dia; só as novas decidem. Revisões vencidas abrem a sessão; as que não cabem vão para o dia seguinte com prioridade. A lista do caderno tem três abas: A fazer, Próximas e Encerradas. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-6.

## Outcome

O usuário paga a dívida primeiro e vê cada assunto sair do caderno após o degrau de 30 dias, como vitória mensurável.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-1 — Chute é erro:** O app deve contar como erro todo acerto marcado como chute.
- **INV-3 — Só questões novas decidem:** O app deve decidir avanço de revisão e fechamento de tópico só pelo acerto limpo em questões novas.
- **INV-4 — Limiar único:** O app deve usar 70% de acerto limpo como limiar de avanço de revisão e de fechamento de tópico.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-6 — Degraus da revisão:** SE o acerto limpo nas novas ficar abaixo de 70%, ENTÃO o app deve voltar o assunto ao degrau de 1 dia.
- **INV-7 — Tópico reabre:** SE o último bloco válido de um tópico fechado, de revisão ou não, ficar abaixo de 70% de acerto limpo, ENTÃO o app deve reabri-lo e descontá-lo da barra do edital.
- **INV-8 — Dívida primeiro:** O app deve pôr as revisões vencidas no início da sessão, antes de matéria nova.

## Requirements

Entrar no caderno:

- **E06-REQ-01 — Entrada:** QUANDO um bloco registrado tiver erro ou chute em questões novas, o app deve pôr o assunto no caderno, no degrau de 1 dia, com revisão para o dia seguinte.
- **E06-REQ-02 — Consulta:** O app deve pôr no caderno o assunto com acerto consultado só quando o bloco tiver 10 ou mais novas e menos de 70% de acerto limpo.
- **E06-REQ-03 — Bloco normal ruim:** SE um assunto do caderno tiver um bloco normal com 10 ou mais novas e menos de 70%, ENTÃO o app deve voltá-lo ao degrau de 1 dia.
- **E06-REQ-04 — Bloco normal bom:** QUANDO um assunto do caderno tiver qualquer outro bloco normal, o app deve manter o degrau e a data da revisão.
- **E06-REQ-05 — Tópico continua fechado:** O app deve manter fechado o tópico cujo assunto entrou no caderno com 70% ou mais no último bloco válido.
- **E06-REQ-06 — Histórico:** QUANDO o caderno for ligado, o app deve pôr nele cada assunto do edital cujo último bloco registrado atenda à regra de entrada.
- **E06-REQ-07 — Correção:** QUANDO um registro for corrigido, o app deve desfazer o que ele mudou no caderno.
- **E06-REQ-08 — Assunto retirado:** ENQUANTO um assunto estiver fora do edital, o app deve esconder a revisão dele e guardá-la para o caso de ele voltar.

Ver o caderno:

- **E06-REQ-09 — Abrir:** O app deve oferecer na tela inicial um link para o caderno de erros.
- **E06-REQ-10 — Abas:** O caderno deve separar os assuntos em A fazer (vencidas até hoje), Próximas (datas futuras) e Encerradas (já saíram).
- **E06-REQ-11 — Item:** O caderno deve mostrar em cada item a matéria, o assunto, o degrau e a data da revisão ou da saída.
- **E06-REQ-12 — Atrasadas:** O caderno deve destacar, com texto, há quantos dias uma revisão está atrasada.
- **E06-REQ-13 — Vazio e falha:** O caderno deve explicar a aba vazia e, SE não abrir, avisar e permitir tentar de novo.

Fazer a revisão:

- **E06-REQ-14 — Dívida primeiro:** ENQUANTO houver revisão marcada para hoje, o app deve oferecê-la como próximo bloco antes dos blocos do ciclo.
- **E06-REQ-15 — O que fazer:** O bloco de revisão deve dizer para refazer as erradas, com o filtro do QConcursos, e depois quantas questões novas fazer.
- **E06-REQ-16 — Registro:** O registro da revisão deve pedir, além das questões novas, quantas foram refeitas e quantas dessas foram certas, sem que isso decida o resultado.
- **E06-REQ-17 — Avança:** QUANDO a revisão tiver 10 ou mais novas e 70% ou mais, o app deve passar de 1 para 7 e de 7 para 30 dias, contados do dia da revisão, mesmo que haja erros.
- **E06-REQ-18 — Sai:** QUANDO a revisão do degrau de 30 dias tiver esse resultado, o app deve encerrar o assunto no caderno.
- **E06-REQ-19 — Volta:** SE a revisão tiver 10 ou mais novas e menos de 70%, ENTÃO o app deve voltar o assunto ao degrau de 1 dia.
- **E06-REQ-20 — Revisão curta:** SE a revisão tiver menos de 10 novas, ENTÃO o app deve gravar o registro e manter a revisão vencida.

Dosar as revisões no dia:

- **E06-REQ-21 — Metade do dia:** O app deve limitar as revisões do dia à metade do tempo de estudo do dia, e garantir pelo menos uma se o dia comportar um bloco.
- **E06-REQ-22 — Ordem:** O app deve pôr primeiro a revisão que espera há mais tempo, contando do vencimento ou, se depois dele houve revisão curta, da última curta; no empate, a da matéria de maior peso.
- **E06-REQ-23 — Duração:** O app deve dividir a parte das revisões entre as que cabem, com 30 a 60 minutos cada; num dia com menos de 30, a revisão usa o dia todo.
- **E06-REQ-24 — O que não cabe:** O app deve passar as revisões que não couberem para o próximo dia de estudo, na mesma ordem.
- **E06-REQ-25 — Resto do dia:** O app deve dividir o tempo que sobra entre base e específicas na proporção de sempre, sem descartar blocos.
- **E06-REQ-26 — Meu ciclo:** "Meu ciclo" deve mostrar as revisões de hoje antes dos blocos do dia.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Ver no caderno os assuntos com erro | E06-REQ-01 a E06-REQ-13 | INV-1, INV-4, INV-5, INV-7 | — |
| **2** | Fazer a revisão vencida e subir de degrau | E06-REQ-14 a E06-REQ-20 | INV-3, INV-4, INV-5, INV-6, INV-7, INV-8 | — |
| **3** | Dosar as revisões no dia de estudo | E06-REQ-21 a E06-REQ-26 | INV-8 | — |
| **4** (bug) | Revisão que sempre fica curta trava as outras vencidas | E06-REQ-02, 07, 10, 13, 14, 17, 19, 20, 22, 24, 26 | INV-1, INV-3, INV-4, INV-5, INV-6, INV-8 | — |

## Done when

- Um assunto com erro ou chute entra no caderno (INV-1).
- Revisões vencidas aparecem no início da sessão, antes de matéria nova (INV-8); as que não cabem passam para o dia seguinte com prioridade.
- Com ≥ 70% nas novas o assunto avança 1 → 7 → 30 dias e sai do caderno; com < 70% volta a 1 dia (INV-3, INV-4, INV-6).
- O caderno mostra as revisões em três abas: A fazer (atrasadas em destaque), Próximas e Encerradas.
- Um tópico fechado continua fechado ao entrar no caderno com ≥ 70%; uma revisão abaixo de 70% o reabre e a barra cai (INV-7).
- As revisões ocupam no máximo metade do dia, e a matéria nova continua.

## Boundaries

- Non-goal: listar ou refazer as questões erradas dentro do app — isso acontece no QConcursos.
- Non-goal: revisões em datas fixas, sem depender do acerto (1, 7, 30 e 60 dias).
- Touch point: ordem da sessão do ciclo; owner: epic-ciclo-de-estudos.
- Touch point: barra do edital; owner: epic-painel-de-entregas.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-6)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Decision: 2026-12-24 — entram as abas A fazer, Próximas e Encerradas; os degraus 1 → 7 → 30 dias com 70% ficam iguais (usuário aprovou).
- Decision: 2026-12-24 — qualquer erro ou chute leva ao caderno, mas o tópico só reabre se o último bloco ficar abaixo de 70% (usuário).
- Decision: 2026-12-24 — revisões ocupam até metade do tempo do dia, com pelo menos uma (usuário).
- Decision: 2026-12-24 — bloco normal só mexe na revisão se ficar abaixo de 70%, e aí volta a 1 dia (usuário).
- Decision: 2026-12-24 — o histórico entra pelo último bloco de cada assunto (usuário).
- Decision: 2026-12-24 — acerto só com consulta não leva ao caderno, salvo abaixo de 70% (E06-REQ-02; usuário aprovou).
- Decision: 2026-12-24 — bloco com menos de 10 novas também leva ao caderno se tiver erro, sem aplicar os 70% (E06-REQ-01; usuário aprovou).
- Decision: 2026-12-24 — cada revisão tem de 30 a 60 min, e o primeiro terço é para refazer as erradas (E06-REQ-23; usuário aprovou).
- Decision: 2026-12-24 — três histórias: ver o caderno, fazer a revisão, dosar no dia (usuário aprovou).
- Decision: 2026-12-24 (agente, D57) — em "Done when", "no máximo metade do dia" vale a partir de 60 min de estudo; abaixo disso, a revisão garantida pelos E06-REQ-21 e 23 pode passar da metade ou usar o dia todo.
- Decision: 2026-12-24 (agente) — a conta das revisões no dia e os textos de "Meu ciclo" estão em [decisoes-autonomas.md](decisoes-autonomas.md), D49 a D65.
- Decision: 2026-12-24 (agente) — os épicos 2, 4 e 5 saem do `after` deste arquivo: as histórias deles que este usa já estão feitas, e esperar o aceite dos épicos travaria a história 3. A dependência passa para as histórias 1 (4.3 e 5.1) e 2 (2.2).
- Decision: 2026-12-24 (agente, D66) — a revisão curta vai para depois das outras vencidas (E06-REQ-22), sem mudar data nem degrau; antes, voltava como a primeira e travava as outras. No empate de dia, quem não teve curta vem antes; entre curtas, a mais antiga; depois, o peso. O texto anterior era proposta do agente, sem aprovação registrada do usuário. O usuário deve conferir a mudança.
- Decision: 2026-12-24 (agente, D67 e D68) — o ticket 4 reúne os achados R1, R9 e a segunda parte do R7 da [retrospectiva](epic-caderno-de-erros-retrospective.md). R2, R3 e R4 são perguntas ao usuário; os outros adiados estão em [deferred-work.md](../../deferred-work.md).
