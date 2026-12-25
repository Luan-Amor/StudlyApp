---
title: 'Revisão que sempre fica curta trava as outras vencidas'
type: bugfix
ticket: 4
created: '2026-12-24'
status: built
baseline_revision: '395d98e8cec746d48ddaf4f5be01af421363e026'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/bug-revisao-que-sempre-fica-curta-trava-as-outras-vencidas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E06-REQ-02, E06-REQ-07, E06-REQ-10, E06-REQ-13, E06-REQ-14, E06-REQ-17, E06-REQ-19, E06-REQ-20, E06-REQ-22, E06-REQ-24, E06-REQ-26; INV-1, INV-3, INV-4, INV-5, INV-6, INV-8

**Problem:** A revisão com menos de 10 novas (curta, também com zero) mantém a data e volta como a primeira da fila; se sempre fica curta, as outras vencidas nunca são oferecidas (R1). O chute e a consulta não são testados nos 70% da revisão (R9), e "Próximas" vazia omite a entrada por consulta (R7).

**Approach:** Ordenar as vencidas pelo tempo de espera, contado do vencimento ou da última curta depois dele, só na leitura do caderno, de onde todas as telas tiram a ordem. Acrescentar os testes do R9 e trocar o texto (D66 e D68).

## Boundaries & Constraints

**Always:** `INV-1` (chute é erro), `INV-3` (só novas decidem), `INV-4` (limiar único), `INV-5` (bloco mínimo), `INV-6` (volta a 1 dia), `INV-8` (dívida primeiro). Só leitura: banco, esquema, data, degrau, texto de atraso, minutos gastos pela curta (D51), quantas revisões cabem no dia e a ordem de Próximas e de Encerradas não mudam.

**Never:** R2 a R6, a primeira parte do R7, R8 e R10 (D67). Mudar outra expectativa de teste além da de `app/server/caderno.test.ts:448`. Mudar código de produção por causa do R9. Mudar a configuração do Playwright. Editar o ticket, o épico ou as decisões.

## I/O & Edge-Case Matrix

Hoje é quarta-feira, 23/12/2026; T é o tempo de estudo do dia. Salvo indicação, a curta tem 8 novas em 20 min, e as outras revisões têm 10 de 10. "Reprodução": `a1`, `b1` e `a2` vencidas nessa ordem de data; por 7 dias, fazer tudo o que a tela oferecer para o dia, `a1` sempre curta.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| BUG-01, 08 | Curta de hoje | T 120; `b1` vencida em 22/12, `a1` em 23/12; `b1` curta hoje (9 novas, 5 certas) | "A fazer": `a1` 1 23/12, `b1` 1 22/12; a tela oferece `a1` | — |
| BUG-01, 06 | Reprodução, T 20 e 60 | — | Por dia: `a1` / `b1` / `a2` / `a1` / `a1` / `a1` / `a1` | — |
| BUG-01, 06 | Reprodução, T 120 | — | Assuntos por dia: `a1`,`b1` / `a2`,`a1` / `a1` / `a1` / `a1` / `a1` / `a1` | — |
| BUG-05 | Reprodução com `a1` sempre com 0 novas | T 20, 60, 120 | Os mesmos assuntos por dia | — |
| BUG-02 | Mesmo dia de espera | `p1`, de peso maior, vencida em 19/12 e curta hoje; `a1` vence hoje | `a1`, `p1` | — |
| BUG-03 | Duas curtas | Em seguida, `a1` curta hoje, mais tarde | `p1`, `a1` | — |
| BUG-04 | Empate final | Mesma data, sem curta | Maior peso; depois, ordem do edital (teste já existente) | — |
| BUG-09 | Reabrir a curta | T 120, `a1` e `b1` vencidas nessa ordem; `a1` curta; corrigir | Antes, `b1` é oferecida com 40 min; depois, `a1` em andamento e "A fazer" `a1`, `b1` | — |
| BUG-10 | Corrigida válida | Em seguida, 10 de 10 | `a1` sai de "A fazer", revisão em 7 dias; `b1` é oferecida | — |
| BUG-11 | Curta de novo | No lugar disso, 8 novas | `b1`, `a1`; `b1` é oferecida | — |
| BUG-12 | Início desfeito | No lugar disso, desfazer | `a1`, `b1`; `a1` é oferecida | — |
| BUG-07 | Adiantada e dia seguinte | T 120; `a1`, `b1`, `c1`; `a1` curta em 30 min, `b1` boa em 30 min; depois, os blocos do ciclo de hoje | Passam 2; a adiantada é `c1`, 30 min, de amanhã. Sem adiantar, "Meu ciclo" de amanhã: `c1`, `a1` | — |
| BUG-07, 08 | Telas (e2e) | T 240; Atos atrasada há 4 dias, Poderes há 3; registrar Atos com 5 novas em 20 min | Tela inicial: Poderes. "Meu ciclo": Poderes, Atos. "A fazer": Poderes "Atrasada há 3 dias", Atos "Atrasada há 4 dias" | — |
| BUG-13, INV-1 | Chute na revisão | Degrau 7, revisão em 09/12, 10 novas: 8 certas, 2 no chute | Degrau 1, 10/12 | — |
| BUG-13, INV-3 | Consulta na revisão | A mesma: 8 certas, 2 com consulta | Degrau 1, 10/12 | — |
| BUG-13, INV-4 | 70% exatos | A mesma: 9 certas, 1 no chute, 1 com consulta | Degrau 30, 08/01 | — |
| BUG-14 | "Próximas (0)" (e2e) | Abrir a aba vazia | Texto inteiro: "Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo." | — |

</intent-contract>

## Code Map

Caminhos em `app/`.

- `server/caderno.ts` -- `lerCaderno`: o único lugar que ordena; `registrosCaderno` ignora `novas = 0` e alimenta `situacoes` e o resumo: não mude esse filtro.
- `shared/registro.ts` -- `NOVAS_MIN` (10), a reusar. `shared/caderno.ts` -- `situacoes`: não muda.
- `server/ciclo.ts` (`lerRevisoes`: `[...aFazer, ...proximas]`) e `server/proximo.ts` (`lerOferta`: primeira de `itens`) -- já seguem a ordem de `lerCaderno`; não mudam.
- `server/registro.ts` -- cada revisão grava um só registro, `atividade = 'revisao'`, com o `iniciado_em` do bloco; `corrigir` o apaga.
- `web/src/Caderno.tsx` -- `ABAS`, texto de `proximas`.
- `server/caderno.test.ts` -- `com`, `reg`, `depois`, `revisar`, `nomes`; `:448` é o teste que muda. `server/dosar.test.ts` -- `com`, `vencidas`, `oferta`, `iniciar`, `gravar`, `fazer`, `voltar`, `largar`, `doDia`, `meuCiclo`; o `em()` padrão é sempre 14:00: na ordem entre curtas, passe horas diferentes.
- `e2e/caderno.spec.ts` -- `edital`, `registro`, `limites`, `comBase`, `abrirCiclo`, `painelHoje`; `:59` confere só o começo do texto de "Próximas".

## Tasks & Acceptance

**Execution:**
- [x] `server/caderno.test.ts`, `server/dosar.test.ts`, `e2e/caderno.spec.ts` -- escrever antes os testes da matriz, com o ID (BUG-nn) no nome e as mesmas entradas e saídas; trocar a expectativa e o nome do teste `:448`, citando a D66; no e2e `:59`, a frase inteira de "Próximas".
- [x] `server/*.test.ts`, `e2e/caderno.spec.ts` -- rodar os testes novos sem a correção e anotar em Implementation Notes quais falharam -- BUG-15. Se a reprodução de R1 passar no código atual, pare e relate (BUG-16).
- [x] `server/caderno.ts` -- em `lerCaderno`, ordenar as vencidas pela espera -- ver Design Notes.
- [x] `web/src/Caderno.tsx` -- texto novo de "Próximas" vazia.
- [x] Prova do R9 -- em `shared/caderno.ts`, tirar `- r.chutes` da conta de `ruim` e rodar; devolver; tirar só `- r.consultadas` e rodar; devolver. Anotar que testes falharam; o arquivo fica sem mudança.

**Acceptance Criteria:**
- BUG-15: WHEN os testes novos rodarem sem a correção, os de BUG-01 a BUG-03, BUG-05, BUG-07, BUG-11 e BUG-14 shall falhar.
- BUG-13: IF a conta dos 70% da revisão deixar de descontar o chute ou a consulta, THEN `npm test` shall falhar.
- BUG-08: WHEN a curta for registrada, `GET /api/caderno` shall manter a data e o degrau dela.

## Implementation Notes

- **Antes da correção (BUG-15):** com os testes novos e o código antigo, `caderno.test.ts` e `dosar.test.ts` deram 51 certos e 14 falhas: BUG-01/08, BUG-01/06 e BUG-05/06 (T de 20, 60 e 120), BUG-02, BUG-03, BUG-07 e BUG-09 a BUG-12. Em `e2e/caderno.spec.ts`, 8 certos e 2 falhas: BUG-14 e BUG-07/08. BUG-10 e BUG-12 falham já na preparação comum, que exige `b1` na frente antes de corrigir. R1 foi reproduzido, e BUG-16 não se aplica. BUG-13 passou, como previsto.
- **BUG-03:** a ordem `p1`, `a1` da matriz é também a da regra antiga. O teste faz mais uma curta de `p1`, às 16 h, e espera `a1`, `p1`.
- **Correção:** a espera é calculada em `lerCaderno`, com uma leitura a mais de `registro_bloco`; `registrosCaderno` e `situacoes` não mudaram.
- **Depois da correção:** `npm run typecheck` sem erros; `npm test` 309 de 309; `e2e/caderno.spec.ts` 10 de 10. A suíte e2e inteira não foi rodada; fica para depois da revisão.
- **Prova do R9 (BUG-13), com `npm test`:** sem `- r.chutes` na conta de `ruim`, falha 1 teste, o BUG-13; sem `- r.consultadas`, falham 2, o BUG-13 e "E06-REQ-02: consulta sem erro…". `shared/caderno.ts` voltou ao original, sem diferença no git.
- **Depois da revisão:** três testes novos em `caderno.test.ts`, a data e o degrau conferidos no fim dos 7 dias, e dois comentários. Suíte: `npm test` 312 de 312.

## Plan Change Log

## Review Triage Log

### 2026-12-24 — Review pass

- verdicts: 18 findings — high 0, medium 3, low 13, false 2, maybe-false 0
- findings:
  - Blind Hunter
    - `[medium]` `[patch]` Sem teste da curta anterior ao vencimento atual — caso novo em `caderno.test.ts`; falha ao trocar o maior valor pela última curta (mutação feita).
    - `[low]` `[patch]` A condição `data <= hoje` parece sobrar e não está explicada — comentário acrescentado: mantém a ordem de Próximas mesmo se o relógio voltar.
    - `[low]` `[patch]` Sem teste da ordem de Próximas com curta antiga — conferida no mesmo caso novo.
    - `[low]` `[reject]` O teste de T 120 tira repetidos do dia — é a letra da tabela ("Assuntos por dia"); os minutos e a volta no mesmo dia já são do teste do E06-REQ-23.
    - `[low]` `[patch]` Os 7 dias não conferem a data e o degrau de `a1` — conferidos no fim, com 8 e com 0 novas.
    - `[low]` `[patch]` Sem teste da curta de ontem contra a que vence hoje — caso novo em `caderno.test.ts`.
    - `[false]` `[reject]` `>` e `localeCompare` misturados — comparei as duas formas em todos os pares destes formatos: a ordem é a mesma.
    - `[low]` `[reject]` O teste de BUG-04 não traz o ID no nome — o ticket o aponta como teste já existente; nada no comportamento muda.
    - `[low]` `[reject]` BUG-09 a BUG-12 dividem uma preparação com conferências — a falha mostra a linha; separar só duplicaria código.
    - `[low]` `[patch]` Comentário de seção fora do estilo — refeito.
  - Edge Case Hunter
    - `[low]` `[reject]` Curta gravada com o relógio adiantado fica no fim até a data real chegar — só com o relógio do computador errado e depois acertado; pediria mais uma condição, e a revisão continua na fila.
  - Verification Gap
    - `[medium]` `[patch]` Nada prova que a curta anterior ao vencimento é ignorada — mesmo caso novo do primeiro achado.
    - `[medium]` `[patch]` Nada prova que bloco normal curto e leitura não mandam para o fim — caso novo em `caderno.test.ts`; falha sem o filtro `atividade = 'revisao'` (mutação feita).
  - Intent Alignment
    - `[low]` `[patch]` Curta de ontem e outra que vence hoje: o código segue o BUG-01, mas sem teste — mesmo caso novo.
    - `[low]` `[reject]` A adiantada não é conferida na tela com a ordem nova — a tabela pede só teste automático; a tela mostra o que o servidor devolve, e já há e2e da adiantada.
    - `[low]` `[reject]` Corrigir a curta não é conferido na tela com a ordem nova — a tabela pede só teste automático; já há e2e de corrigir a curta.
    - `[low]` `[reject]` T 120 compara sem repetidos — igual ao achado do Blind Hunter.
    - `[false]` `[reject]` As provas de BUG-13 e BUG-15 não aparecem no diff — estão em Implementation Notes.

## Design Notes

Uma só chave de texto resolve BUG-01 a BUG-03. Leia o início da última curta de cada assunto (`MAX(iniciado_em)` com `atividade = 'revisao'` e `novas < NOVAS_MIN`, zero incluído). A espera é esse início, se a revisão já venceu e ele é do dia do vencimento ou de depois; senão, a data da revisão:

```
'2026-12-23' < '2026-12-23T10:00:00' < '2026-12-23T15:00:00' < '2026-12-24'
```

Assim, no mesmo dia, quem não teve curta vem antes, e entre curtas vale a que começou primeiro. Depois, peso e a ordem do edital, pela ordenação estável, como hoje. A curta anterior ao vencimento atual não conta: houve outro resultado depois dela. Só vale para vencidas, para Próximas não mudar.

## Verification

**Commands** (em `app/`):
- `npm run typecheck` -- expected: sem erros
- `npm test` -- expected: tudo passa
- `npx vite build && npx playwright test --workers=6 --fully-parallel` -- expected: tudo passa (cerca de 4,5 min). Quem programa roda só `e2e/caderno.spec.ts`; a suíte inteira fica para o fim, depois da revisão.

## Auto Run Result

Status: built

**Resumo:** a revisão com menos de 10 novas, também com zero, vai para depois das outras vencidas em todas as telas. Data, degrau, texto de atraso, minutos gastos e banco não mudam. Entraram os testes do chute e da consulta na revisão e o texto de "Próximas" vazia.

**Arquivos** (em `app/`):
- `server/caderno.ts` -- `lerCaderno` ordena as vencidas pela espera (D66).
- `web/src/Caderno.tsx` -- texto de "Próximas" vazia (D68).
- `server/caderno.test.ts`, `server/dosar.test.ts`, `e2e/caderno.spec.ts` -- testes de BUG-01 a BUG-14; só o antigo `caderno.test.ts:448` trocou de expectativa, citando a D66.

**Revisão:** 18 achados das quatro lentes. Corrigidos: 2 pontos médios (3 achados) e 6 achados baixos. Rejeitados: 7 baixos e 2 falsos, com o motivo de cada um no Review Triage Log. Nenhum adiado.

**Nova revisão:** `false`. Os dois pontos médios eram falta de teste, com o código já certo; cada teste novo foi visto falhar com o defeito posto de propósito. Não há risco sem verificação a nomear.

**Verificação** (em `app/`):
- `npm run typecheck`: sem erros.
- `npm test`: 312 de 312.
- `npx vite build && npx playwright test --workers=6 --fully-parallel`: 179 de 179, em 4,1 min.

**Riscos que ficam:**
- Se o relógio do computador adiantar e depois for acertado, a curta gravada nesse meio-tempo espera no fim até a data chegar.
- A condição que protege a ordem de Próximas quando o relógio volta não tem teste.
- O usuário deve conferir a D66, que mudou o E06-REQ-22 por decisão do agente.
