---
title: 'Dia passa do limite ao excluir matéria e tópico recusado sem motivo'
type: bugfix
ticket: '5'
created: '2026-12-23'
status: built
baseline_revision: '5c984e0dd156c4d12ba5988d649419a83aa32bad'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/bug-dia-passa-do-limite-ao-excluir-materia-e-topico-recusado-sem-motivo.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/research-dia-passa-do-limite-ao-excluir-materia-e-topico-recusado-sem-motivo/research-dia-passa-do-limite-ao-excluir-materia-e-topico-recusado-sem-motivo.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E04-REQ-07, E04-REQ-19, E04-REQ-36

**Problem:** Excluir a matéria de um bloco concluído hoje devolve o tempo dele ao planejamento, e o dia passa do limite (R1). Depois de "Corrigir registro", o servidor pode recusar o tópico sem que a tela mostre o motivo nem deixe salvar (R2).

**Approach:** Descontar os minutos gravados da sessão concluída que ficou sem bloco (D41). Mostrar o campo "Tópico" com o motivo quando o servidor o recusar, e mantê-lo até salvar ou fechar o formulário (D43).

## Boundaries & Constraints

**Always:**
- Com o bloco no banco, inclusive de assunto retirado, o concluído desconta a duração planejada (D21).
- Sessão sem bloco: minutos gravados, no dia em que começou, na faixa da matéria, uma vez só.
- Pendentes de hoje não passam do tempo do dia menos o descontado.
- A única expectativa antiga que muda é a de hoje no teste da D42, com valores exatos.
- Testes e execuções só com banco temporário.

**Never:**
- Mudar banco, esquema, rotas, textos, registros, dias estudados ou a retirada dos blocos com a matéria.
- Reler a lista de tópicos depois da recusa.
- Corrigir R3 a R13 da retrospectiva.
- Afrouxar, pular ou apagar teste.

## I/O & Edge-Case Matrix

Hoje é 23/12/2026. Edital A: Língua Portuguesa (LP, peso 25, base), Direito Administrativo (50, dois assuntos), Informática (6). Edital B: igual, com 25, 28 e 28. Limite de 120 min nos dois. Edital C: LP (20, base) e Direito Administrativo (25), limite de 60. "Excluir" é salvar o edital sem o item.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-36 (BUG-01, 04) | Reprodução de R1 | A; concluir LP (37) e Direito (42) com o tempo planejado; excluir Direito | 41 min pendentes hoje; estudado + pendente = 120 | — |
| E04-REQ-36 (BUG-01, 04) | Tempo real diferente | C; concluir a base em 20 / 30 / 50 / 90 min; excluir LP | Pendentes hoje: 40 / 30 / 0 / 0 | — |
| E04-REQ-36 (BUG-01) | Bloco de amanhã concluído hoje | Excluir a matéria | Minutos gravados saem de hoje; amanhã com o tempo todo | — |
| E04-REQ-36 (BUG-01) | Sessão começada ontem | Excluir a matéria hoje | Hoje inteiro para os pendentes | — |
| E04-REQ-36 (BUG-02) | Faixa | B; 42 min concluídos de Direito; excluir Direito | Hoje: base 57, específica 21 | — |
| E04-REQ-36 (BUG-03) | Leitura e questões | Mesmo caso, gravado em 14 + 28 | 42 descontados, não 28 nem 84 | — |
| BUG-05 | Bloco no banco | Concluir com tempo diferente do planejado; excluir só o assunto | Duração planejada descontada | — |
| E04-REQ-19 (BUG-06) | Parcial, assunto excluído | B; parcial de 20 em Direito; excluir só o assunto | Hoje: base 37, específica 63 | — |
| E04-REQ-19 (BUG-06) | Parcial, matéria excluída | Mesmo parcial; excluir Direito | Hoje: base 57, específica 43 | — |
| E04-REQ-19 (BUG-12) | Parcial da base, com duas bases | LP 25 e Raciocínio Lógico 25 (bases), Direito 28, Informática 28, limite 120; parcial de 20 em LP; excluir LP | Hoje: base 17, específica 83 | — |
| E04-REQ-07 (BUG-07) | Tópico recusado | Reprodução de R2; um clique em "Salvar registro" | Campo "Tópico" com "Esse tópico saiu do edital. Escolha outro ou “O assunto todo”." e o foco | 422; nada gravado |
| E04-REQ-07 (BUG-08, 09) | Escolher "O assunto todo" e salvar | Depois da recusa | Motivo some, campo e foco ficam; o clique envia; uma sessão com o id do tópico novo; resumo com 57% | — |
| E04-REQ-07 (BUG-08) | "Voltar", reabrir e salvar sem mudar | Depois da recusa | Campo e motivo de novo, com o foco | 422; nada gravado |
| BUG-10 | Sem recusa | Assunto com 0 e com 1 tópico | Campo fora da tela | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`. Conferidos no commit 5c984e0.

- `server/ciclo.ts:89-118`, `usadosDe` -- a única conta do tempo usado; só `planejar` a chama. O `HAVING MAX(r.novas) < ?` (109) deixa de fora a concluída sem bloco. O `GROUP BY r.iniciado_em, r.bloco_id` já junta leitura e questões, e a faixa já cai na da matéria quando não há bloco.
- `server/cadastro.ts` (`tirarAusentes`, ~213) -- apaga os blocos da matéria; `bloco_id` fica nulo por `ON DELETE SET NULL`; depois `refazerCiclo` replaneja. Não mudar.
- `server/excluir.test.ts:263-287` -- teste da D42; só a linha 279 muda.
- `server/registro.test.ts` -- testes novos aqui. Reusar `materia`, `com` (edital, limites), `iniciar`, `forcar`, `pedido`, `reg`, `editar`, `semAssunto`, `sorteio`, `CINCO`; falta só `semMateria`.
- `web/src/Registro.tsx:151-154` (`topicoSaiu`, `mantemTopico`), `:174` (`mudar` limpa `doServidor`), `:261` (condição do campo, fica como está).
- `e2e/registro.spec.ts` -- `registrarBloco`, `sessoes`, `registros`, `campo`, `botao`, `resumo`; modelo: teste "tópico escolhido sai do edital em outra aba" (228). `e2e/app.ts` `semear` dá dois tópicos a Sintaxe: retirar um pelo `put` antes de abrir a página.
- `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md:190` -- linha "Concluído (D21)".

## Tasks & Acceptance

**Execution:**
- [x] `app/server/registro.test.ts` -- um teste por linha de servidor da matriz, com um ajudante que soma os pendentes por faixa e dia -- prova R1 e protege a regra do parcial.
- [x] `app/server/registro.test.ts` -- sorteio com semente: cadastros, concluídos, parciais e exclusões de matéria; pendentes de hoje ≤ tempo do dia − descontado; registros (salvo `bloco_id`) e dias estudados iguais -- verificação além dos critérios.
- [x] `app/server/ciclo.ts` -- contar também a sessão sem bloco em `usadosDe`; atualizar o comentário -- R1.
- [x] `app/server/excluir.test.ts` -- expectativa de hoje na forma exata da D42, com comentário que cite a D41.
- [x] `app/e2e/registro.spec.ts` -- linhas de tela da matriz, contando os envios por `page.on('request')` -- prova que o clique seguinte envia.
- [x] `app/web/src/Registro.tsx` -- a recusa do servidor também liga `mantemTopico`; atualizar o comentário -- R2.
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- registrar a exceção da D41 na linha "Concluído (D21)".
- [x] `## Implementation Notes` deste plano -- resultado de BUG-11 e BUG-12, com o nome dos testes que falharam em cada alteração.

**Acceptance Criteria:**
- BUG-11: WHEN os testes novos rodarem sem a correção, the system shall falhar nos de BUG-01 a BUG-04 e de BUG-07 a BUG-09. A sessão de ontem é teste negativo e pode passar.
- BUG-12: IF os parciais de assunto retirado, ou os de matéria retirada, deixarem de contar, ou a faixa sem bloco for sempre "específica" ou sempre "base", THEN `npm test` shall falhar; com a regra de volta, passar.
- BUG-13: IF uma reprodução passar no código atual, THEN registrar a prova em `## Implementation Notes`.

## Implementation Notes

Rodado em 2026-12-23, com banco temporário. Cada alteração abaixo foi desfeita; com a correção de volta, `npm test` passou em 207 de 207.

**BUG-11, testes novos sem a correção:**

- `npm test`, com o `HAVING` antigo: 6 falhas.
  - "BUG-01/04 …: dois blocos concluídos no tempo planejado…"
  - "BUG-01/04 …: tempo real diferente do planejado…"
  - "BUG-01 …: bloco de amanhã concluído hoje…"
  - "BUG-02/03 …: leitura e questões da matéria excluída…"
  - "BUG-04 …: cadastros variados…" (o sorteio)
  - "E04-REQ-27: matéria retirada não entra em pesos, faltas nem ciclo…", com a expectativa nova da D42
- E2e, com `mantemTopico` antigo: falham "BUG-07/08/09 …" e "BUG-08 …", os dois porque `#e-registro-topico` não existe na tela.

**BUG-12, uma alteração por vez em `usadosDe`:**

| Alteração | Testes que falharam |
| --- | --- |
| Parcial de assunto retirado não conta | "BUG-06 …: parcial: excluir o assunto ou a matéria…" |
| Parcial de matéria retirada não conta | "BUG-06 …", "BUG-06/12 …: parcial de matéria da base excluída…" e "BUG-04 …: cadastros variados…" |
| Faixa sem bloco sempre "especifica" | "BUG-06/12 …" |
| Faixa sem bloco sempre "base" | "BUG-02/03 …" e "BUG-06 …" |

**BUG-13, o que já passava sem a correção:** BUG-05, BUG-06 (os três casos), BUG-10 e a sessão começada ontem. Ficam como testes de proteção.

**Sessão começada ontem:** usa o Edital C, e não o B. Sem Direito Administrativo, o Edital B só tem um bloco de Informática no ciclo (32 min), e o dia não enche nem quando está todo livre. No C, hoje fica com 60 de 60.

**Depois da revisão:** mais um teste, "BUG-01/04 …: matéria devolvida ao edital com o id antigo…"; `npm test` passou a 208.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass
- verdicts: 22 findings — high 0, medium 3, low 13, false 6, maybe-false 0
- findings:
  - blind-hunter
    - `[low]` `[reject]` o sorteio só confere o teto, e não desconto em excesso nem faixa — os casos fixos conferem valores exatos por faixa; um limite inferior no sorteio teria de repetir a regra do piso de 15 min.
    - `[low]` `[reject]` matéria excluída com bloco em andamento não é testada — sem registro não há linha a somar, e o comportamento não mudou.
    - `[medium]` `[patch]` matéria devolvida ao edital sem teste — caso novo, com valores exatos. A parte de voltar com outra faixa fica como está: a D41 manda usar a faixa da matéria.
    - `[low]` `[reject]` assunto movido no mesmo salvamento: a faixa é a da matéria nova — a tela não move assunto, o total do dia continua certo, e corrigir pediria guardar a faixa no registro.
    - `[low]` `[reject]` duas sessões sem bloco com o mesmo segundo de início somam na mesma faixa — exige começar, registrar e começar outro bloco no mesmo segundo; o total continua certo.
    - `[low]` `[reject]` o campo ainda oferece o tópico recusado — a D43 decide isso: escolhê-lo de novo leva à mesma recusa, com o motivo.
    - `[low]` `[patch]` o e2e não explica por que "O assunto todo" grava o tópico novo — comentário que cita a D1. Mostrar a troca na tela mudaria textos, o que o ticket proíbe.
    - `[low]` `[reject]` o e2e de "Voltar" para na segunda recusa — o caminho seguinte é o mesmo do teste anterior, no mesmo componente recém-aberto.
    - `[low]` `[patch]` o documento não diz a faixa do parcial sem bloco nem o caso da matéria que volta — as duas linhas completadas.
  - edge-case-hunter
    - `[low]` `[reject]` sessões sem bloco com o mesmo segundo de início — igual ao item do blind-hunter.
    - `[low]` `[reject]` a lista de tópicos não é relida depois da recusa — o ticket exclui a releitura (D43).
  - verification-gap
    - `[medium]` `[patch]` matéria devolvida ao edital sem teste — mesma correção; com `AND m.retirado_em IS NOT NULL` na regra, só o teste novo falha.
    - `[low]` `[reject]` assunto movido no mesmo salvamento — igual ao item do blind-hunter.
  - intent-alignment
    - `[low]` `[reject]` R1 não é exercitado pela tela nem por HTTP — a tabela do ticket pede teste automático, e a tela não mudou; a mesma função atende a rota.
    - `[false]` `[reject]` os testes de R1 começam o bloco por SQL — registrar e excluir usam as funções reais, e o sorteio usa o início real.
    - `[low]` `[reject]` outra aba simulada por API e cliques repetidos sem mudar o tópico não testados — é o padrão do arquivo; repetir não envia, mas o motivo está à vista, como o ticket espera.
    - `[false]` `[reject]` "escolher outro valor" só testado com "O assunto todo" — no cenário do ticket é a única outra opção.
    - `[medium]` `[patch]` limites do ticket sem teste próprio: matéria devolvida e bloco em andamento — o primeiro ganhou teste; o segundo não mudou.
    - `[false]` `[reject]` o sorteio recalcula o descontado com a mesma regra — parte das tabelas, sem a consulta, e os valores fixos conferem o resto.
    - `[false]` `[reject]` o teste de BUG-10 vai além do critério — não o contradiz.
    - `[false]` `[reject]` BUG-11 e BUG-12 fora do diff, sem resultado de typecheck e e2e — os resultados estão neste plano; a parte de servidor de BUG-11 foi repetida fora do implementador, com as mesmas 6 falhas.
    - `[false]` `[reject]` prova de BUG-13 no plano, e não no ticket — o fluxo não deixa escrever no ticket.

## Design Notes

- R1: `HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL`. Um só `HAVING`: o parcial sem bloco não conta duas vezes.
- R2: `mantemTopico.current ||= topicoSaiu || doServidor.topico !== undefined;`. Só mudar a condição do campo não basta: `mudar` limpa a recusa, e o campo sumiria.
- Expectativas em números escritos no teste, sem repetir a consulta. No sorteio, o descontado sai das tabelas: planejado dos blocos não pendentes de hoje, mais os minutos das sessões de hoje sem bloco ou com menos de 10 novas. Usar "não passa de": o piso de 15 min pode deixar sobra.
- Bloco de amanhã: B e C só geram blocos de hoje. Medido na pesquisa: LP 20 (base), Direito 50 com dois assuntos, Informática 10, limite 60; bloco da base de amanhã gravado em 20 min, LP excluída: 40 hoje e 60 amanhã.
- Para BUG-11 e BUG-12, alterar o código, rodar, anotar e desfazer; o diff final só tem a correção.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Auto Run Result

Status: built

**Resumo:** excluir a matéria de um bloco concluído não devolve mais o tempo dele ao dia: os minutos gravados continuam descontados, no dia em que a sessão começou e na faixa da matéria (D41). Quando o servidor recusa o tópico, o campo "Tópico" aparece com o motivo e o foco, e fica até salvar ou fechar o formulário (D43).

**Arquivos:**
- `app/server/ciclo.ts` — `usadosDe` conta também a sessão sem bloco.
- `app/web/src/Registro.tsx` — a recusa do servidor mantém o campo "Tópico" na tela.
- `app/server/registro.test.ts` — 10 testes novos, com sorteio.
- `app/server/excluir.test.ts` — só a expectativa da D42, com valores exatos.
- `app/e2e/registro.spec.ts` — 3 testes novos.
- `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` — exceção da D41 e faixa do parcial sem bloco.

**Revisão:** 22 achados. Corrigidos: 1 medium (teste; três revisores o apontaram) e 2 low (comentário e documento). Adiados: 0. Rejeitados: 17, com o motivo no Review Triage Log.

**Nova revisão recomendada:** não. Nenhum achado high e um só medium, resolvido com teste; o código de produção não mudou depois da revisão.

**Verificação** (em `app/`, depois das correções): `npm run typecheck` sem erros; `npm test` 208 de 208; `npm run test:e2e` 126 de 126.

**Riscos:** ao atualizar o app nada é replanejado: um dia que já passou do limite só se acerta no próximo replanejamento.
