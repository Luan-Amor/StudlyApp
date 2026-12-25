---
id: 4
type: bug
title: "Revisão que sempre fica curta trava as outras vencidas"
parent: epic-caderno-de-erros
covers: [E06-REQ-02, E06-REQ-07, E06-REQ-10, E06-REQ-13, E06-REQ-14, E06-REQ-17, E06-REQ-19, E06-REQ-20, E06-REQ-22, E06-REQ-24, E06-REQ-26]
invariants: [INV-1, INV-3, INV-4, INV-5, INV-6, INV-8]
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
after: [3]
refined: true
hitl: false
risk: medium
severity: P2
---

# Revisão que sempre fica curta trava as outras vencidas

## Description

R1: a revisão com menos de 10 questões novas mantém a data e volta como a primeira da fila. Se ela sempre fica curta, as outras vencidas nunca são oferecidas. Ela deve ir para depois das outras vencidas, sem mudar a data nem o degrau.

R9: só testes. O chute e a consulta não são testados na decisão dos 70% da revisão.

R7, segunda parte: o texto de "Próximas" vazia não cita a entrada por consulta abaixo de 70%.

Neste ticket, **curta** é a revisão registrada com menos de 10 novas, também com zero.

## Reproduction

R1 foi reproduzido pela retrospectiva e de novo em 2026-12-24, numa cópia do código:

1. Deixe `a1`, `b1` e `a2` com revisão vencida, nessa ordem de data.
2. Durante 7 dias, faça todas as revisões que a tela oferecer para o dia: `a1` sempre com 8 novas em 20 min, as outras com 10 de 10.
3. Repita com tempo de estudo de 20, 60 e 120 min por dia.

- Atual: só `a1` é oferecida, nos 7 dias, com os três tempos.
- Esperado: `b1` e `a2` são oferecidas até o terceiro dia, como na tabela de "Verification".

## Cause Hypothesis

O caderno ordena as vencidas só pela data da revisão e pelo peso. A curta não muda a data, então continua a primeira. As outras telas usam essa mesma ordem.

## Acceptance Criteria

Ordem das vencidas (R1, D66):

- **BUG-01 (E06-REQ-22) — Espera:** O app deve pôr primeiro a vencida que espera há mais tempo, contando do vencimento ou, se for posterior, do dia da última curta.
- **BUG-02 (E06-REQ-22) — Mesmo dia:** SE duas esperam desde o mesmo dia, ENTÃO o app deve pôr antes a que não teve curta desde o vencimento.
- **BUG-03 (E06-REQ-22) — Duas curtas:** SE as duas tiveram curta nesse dia, ENTÃO o app deve pôr antes a da curta que começou primeiro.
- **BUG-04 (E06-REQ-22) — Empate final:** SE o empate continuar, ENTÃO o app deve seguir o maior peso da matéria e, depois, a ordem do edital.
- **BUG-05 (E06-REQ-20) — Zero novas:** O app deve tratar como curta também a revisão registrada com zero questões novas.
- **BUG-06 (E06-REQ-20) — Sozinha:** ENQUANTO a curta for a única vencida, o app deve continuar a oferecê-la, se couber no dia.
- **BUG-07 (E06-REQ-10, 14, 24, 26) — Uma só ordem:** O app deve usar essa ordem em "A fazer", na tela inicial, em "Meu ciclo", nas que passam de dia e nas adiantadas.
- **BUG-08 (E06-REQ-20) — O que fica:** A curta deve manter a data, o degrau e o texto de atraso.

Corrigir a curta (R1, D66):

- **BUG-09 (E06-REQ-07) — Reabrir:** QUANDO a curta for corrigida, o app deve voltar a revisão a em andamento e desfazer a ida dela para o fim.
- **BUG-10 (E06-REQ-07) — Válida:** QUANDO o registro corrigido tiver 10 ou mais novas, o app deve aplicar o resultado dele.
- **BUG-11 (E06-REQ-07) — Curta de novo:** QUANDO o registro corrigido tiver menos de 10 novas, o app deve pôr a revisão depois das outras vencidas.
- **BUG-12 (E06-REQ-07) — Início desfeito:** QUANDO o início for desfeito depois da correção, o app deve devolver a revisão ao lugar de antes da curta.

Chute e consulta na revisão (R9, D68; só testes):

- **BUG-13 (E06-REQ-17, 19) — Acerto limpo:** SE a conta dos 70% da revisão deixar de descontar o chute ou a consulta, ENTÃO `npm test` deve falhar.

Texto (R7, D68):

- **BUG-14 (E06-REQ-02, 13) — Próximas vazia:** ENQUANTO "Próximas" estiver vazia, o caderno deve mostrar o texto de "Telas e textos".

Prova:

- **BUG-15 — Testes de regressão:** QUANDO os testes novos rodarem sem a correção, os de BUG-01 a BUG-03, BUG-05, BUG-07, BUG-11 e BUG-14 devem falhar.
- **BUG-16 — Prova de que já está certo:** SE a reprodução de R1 passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar dos critérios dela.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Próximas vazia | "Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo." |

Nenhum outro texto muda. "A fazer" pode mostrar uma atrasada há mais dias abaixo de outra, sem explicação nova.

## Invariants & Boundaries

- Binding invariants: `INV-1` (chute é erro), `INV-3` (só novas decidem), `INV-4` (limiar único), `INV-5` (bloco mínimo), `INV-6` (volta a 1 dia), `INV-8` (dívida primeiro)
- Must not change: banco e esquema; data e degrau; os minutos que a curta gasta (D51); quantas revisões cabem no dia; a ordem de Próximas e de Encerradas.
- O teste do R9 não muda código de produção.
- Efeito aceito (D66): o assunto com menos de 10 questões novas continua a voltar, na vez dele, e não sai do caderno.
- Fora deste ticket: R2 a R6, a primeira parte do R7, R8 e R10. O destino de cada um está na D67 e em `deferred-work.md`.

## Verification

Hoje é quarta-feira, 23 de dezembro de 2026. **T** é o tempo de estudo do dia. Salvo quando a linha diz outra coisa, a curta tem 8 novas em 20 min, e as outras revisões têm 10 de 10.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01, BUG-08 | T de 120. `b1` vencida em 22/12, `a1` em 23/12; `b1` curta em 23/12 (9 novas, 5 certas) | "A fazer": `a1` com 23/12, `b1` com 22/12, ambas no degrau 1; a tela oferece `a1` | Teste automático: `app/server/caderno.test.ts:448`, trocado e citando a D66 |
| BUG-01, BUG-06 | A reprodução, por 7 dias, com T de 20 e de 60 | Oferecidas por dia: `a1` / `b1` / `a2` / `a1` / `a1` / `a1` / `a1` | Teste automático |
| BUG-01, BUG-06 | A reprodução, por 7 dias, com T de 120 | Assuntos por dia: `a1`, `b1` / `a2`, `a1` / `a1` / `a1` / `a1` / `a1` / `a1` | Teste automático |
| BUG-05 | A reprodução, com `a1` sempre com 0 novas em 20 min | Os mesmos assuntos por dia, com os três valores de T | Teste automático |
| BUG-02 | `p1`, de peso maior, vencida em 19/12 e curta hoje; `a1` vence hoje | `a1`, `p1` | Teste automático |
| BUG-03 | Em seguida, `a1` também curta hoje, mais tarde | `p1`, `a1` | Teste automático |
| BUG-04 | Mesma data, sem curta: pesos diferentes; tudo igual | Maior peso; ordem do edital | Teste já existente |
| BUG-09 | T de 120, `a1` e `b1` vencidas nessa ordem; `a1` curta; corrigir | Antes de corrigir, `b1` é oferecida com 40 min; depois, `a1` em andamento e "A fazer" com `a1`, `b1` | Teste automático |
| BUG-10 | Em seguida, 10 novas e 10 certas | `a1` sai de "A fazer", com revisão em 7 dias; `b1` é oferecida | Teste automático |
| BUG-11 | No lugar disso, 8 novas de novo | `b1`, `a1`; `b1` é oferecida | Teste automático |
| BUG-12 | No lugar disso, desfazer o início | `a1`, `b1`; `a1` é oferecida | Teste automático |
| BUG-07 | T de 120, três vencidas `a1`, `b1`, `c1`; `a1` curta em 30 min, `b1` boa em 30 min; depois, os blocos do ciclo de hoje | Passam 2; a adiantada oferecida é `c1`, com 30 min de amanhã. Sem adiantar, "Meu ciclo" de amanhã mostra `c1` e `a1`, nessa ordem | Teste automático |
| BUG-07, BUG-08 | T de 240. Atos atrasada há 4 dias, Poderes há 3; na tela, registrar Atos com 5 novas em 20 min | A tela inicial oferece Poderes. "Meu ciclo" mostra Poderes e depois Atos. "A fazer" mostra Poderes, "Atrasada há 3 dias", e depois Atos, "Atrasada há 4 dias" | Teste e2e |
| BUG-13, INV-1 | No degrau 7, revisão em 09/12 de 10 novas: 8 certas, 2 no chute | Degrau 1, em 10/12 | Teste automático |
| BUG-13, INV-3 | A mesma, com 8 certas, 2 com consulta | Degrau 1, em 10/12 | Teste automático |
| BUG-13, INV-4 | A mesma, com 9 certas, 1 no chute e 1 com consulta (70% exatos) | Degrau 30, em 08/01 | Teste automático |
| BUG-13 | Tirar da conta o desconto do chute; depois, só o da consulta | Um teste falha em cada caso; com a conta de volta, passa | Execução registrada no plano |
| BUG-14 | Abrir "Próximas (0)" | A frase inteira de "Telas e textos", e não só o começo | Teste e2e |
| BUG-15 | Rodar os testes novos sem a correção | Falham os listados em BUG-15 | Execução registrada no plano |

Verify: com três revisões vencidas e a mais antiga sempre com 8 novas em 20 min, as outras duas são oferecidas até o terceiro dia, com T de 20, 60 e 120. `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md, section Findings (R1, R7 e R9)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md (D51, D56, D66 a D68)
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Caderno de erros

## Notes

- Decision: 2026-12-24 (agente, D66) — a curta vai para o fim da fila das vencidas, sem mudar data, degrau nem minutos gastos. Muda o E06-REQ-22 e corrige a D51 e a D56. O usuário deve conferir.
- Decision: 2026-12-24 (agente, D67) — dos achados R3 a R8, só entra a segunda parte do R7.
- Decision: 2026-12-24 (agente, D68) — os três casos do teste do R9 e o texto de "Próximas" vazia.
- Zero novas (BUG-05) é a letra do E06-REQ-20, "menos de 10 novas". Atenção: a leitura dos registros do caderno ignora os de zero novas; a ordem precisa vê-los.
- Lugares apontados: `app/server/caderno.ts` (`lerCaderno`); `app/web/src/Caderno.tsx` (`ABAS`); `app/server/caderno.test.ts`; `app/server/dosar.test.ts`; `app/e2e/caderno.spec.ts:59`.
- Conferido em 2026-12-24, numa cópia do código com a ordem nova só em `lerCaderno`: os resultados de BUG-01 a BUG-03, BUG-05, BUG-06, BUG-09 a BUG-12 e o caso das adiantadas saíram das funções reais. Dos testes que já existem, só falharam o de `caderno.test.ts:448` e o "sem rede", que precisa da pasta `web`, fora da cópia. Os e2e não foram rodados.
- Risco medium: muda qual é o próximo bloco em quatro lugares da tela, mas só na leitura; nada gravado muda, e a ordem antiga volta trocando a ordenação. A severidade é P2 porque exige a mesma revisão curta repetida e não perde dados.
