---
title: 'Dosar as revisões no dia de estudo'
type: feature
ticket: 3
created: '2026-12-24'
status: built
baseline_revision: 'e7d8afb44f2ae24439710ef7de131e8dad593172'
route: full
route_source: auto
risk: high
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-dosar-as-revisoes-no-dia-de-estudo.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/research-dosar-as-revisoes-no-dia-de-estudo/research-dosar-as-revisoes-no-dia-de-estudo.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E06-REQ-21, E06-REQ-22, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26; INV-5, INV-8, INV-9

**Problem:** As revisões vencidas têm 30 min fixos e não saem do tempo do dia: podem ocupar o dia inteiro, somam com o ciclo além do limite, e "Meu ciclo" não as mostra.

**Approach:** Calcular a dose de hoje (até metade do dia, 30 a 60 min cada), dar o resto ao ciclo na sequência de sempre, oferecer as que passam como adiantadas e mostrá-las em "Meu ciclo".

## Boundaries & Constraints

**Always:**
- INV-5: revisão com menos de 10 novas não conta como concluída; gasta os minutos gravados e segue vencida.
- INV-8: a revisão que cabe hoje vem antes do ciclo de hoje.
- INV-9: a sequência de cada faixa nunca muda, e nenhum bloco some.
- Valem as D49 a D65; onde a pesquisa divergir, valem as decisões (D59 corrige a D54; D60 dá a exceção da base).
- Revisões mais ciclo marcados para hoje nunca passam de T, salvo cadastro incompleto (D65).
- Abrir de novo sem mudança não grava nada.
- Teste existente só muda como dizem as D51, D62 e D63, sem perder verificação. `app/server/registro.test.ts:940` fica igual (só podem entrar sementes).

**Never:** tabela, coluna, migração ou dependência nova; mudar degraus, abas ou textos do caderno; reservar revisão em dia futuro; mexer na configuração do Playwright; tocar no banco real.

## I/O & Edge-Case Matrix

Cada linha é a linha de mesma ordem da tabela "Verification" do ticket, que traz entrada e resultado completos.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| V1 E06-REQ-21, 23, 25 | Uma vencida | T 14, 20, 31, 40, 44, 45, 60, 120, 240 | Revisão 0, 20, 31, 40, 44, 30, 30, 60, 60; ciclo 0, 0, 0, 0, 0, 15, 30, 60, 180 | — |
| V2 E06-REQ-21, 23, 24 | 5 vencidas | T 60, 120, 240, 250 | 30; 30+30; 30×4; 32+31+31+31; passam 4, 3, 1, 1 | — |
| V3 E06-REQ-25 | Resto do dia | T 120 com 2; T 60 com 1 | 24/36; 0/30 | — |
| V4 E06-REQ-21 | Varredura | T 0 a 960, 1 a 20 vencidas | Soma ≤ T; T ≥ 60: revisões ≤ metade | — |
| V5 E06-REQ-22, 24 | Ordem | Datas, pesos, tudo igual | Data, peso, edital; ordem mantida no dia seguinte | — |
| V6 E06-REQ-23, INV-5 | Curta | T 60 com 5 e 20 min; T 120 com 20 | Volta com 25; não volta, ciclo 16/24; volta com 40, ciclo 60 | — |
| V7 E06-REQ-21 | Ciclo já feito | T 120, 2 vencidas, 60, 80, 100, 106 feitos | 30+30; 40; 20; nenhuma | — |
| V8 E06-REQ-24, INV-8 | Adiantada | Hoje 60, amanhã 120, 5 vencidas | Revisão, ciclo de hoje, 2 revisões com dia de amanhã, ciclo de amanhã | — |
| V9 E06-REQ-24 | Dia sem estudo | Hoje 0, amanhã 240 | Vencida oferecida com dia de amanhã; a que só vence amanhã, não | — |
| V10 E06-REQ-24 | Só há dia depois da prova | — | Não oferecida; "não cabe até a data da prova" | — |
| V11 E06-REQ-21, 24 | T 40, 2 vencidas | 3 dias | 40; 40; ciclo 40 | — |
| V12 E06-REQ-25, INV-9 | Começada hoje | Começar, desfazer, 10 novas, curta, corrigir | Pendentes iguais no fim (curta corrigida: só base a mais, D32) | — |
| V13 E06-REQ-25 (D59) | Adiantadas feitas | Começar e desfazer o ciclo de amanhã | Pendentes iguais; amanhã sem revisão, ciclo 60, 2 passam | — |
| V14 E06-REQ-25, E04-REQ-25 (D60) | Bloco de ontem com erro hoje | Registrar, corrigir | Encolhe; tudo igual, mesmos ids | — |
| V15 E06-REQ-25, INV-8 (D61) | Revisão de ontem registrada hoje | T 120, 6/10 e 8/10 | 60 e ciclo 60; ciclo idêntico 120; corrigir devolve | — |
| V16 E06-REQ-21, 24 (D62) | Prova hoje, T 40 | 8/10 | 40; 7 dias; `nadaAteProva`; `provaPassada` | — |
| V17 E06-REQ-21, 24 (D62) | Prova hoje, T 0 | — | `nadaAteProva`; em "A fazer"; 1 não cabe | — |
| V18 E06-REQ-25 (D64) | T 60, 60%/40% | 1 vencida; depois nenhuma | 30, 30/0; 36/24, mesma 1ª específica | — |
| V19 E06-REQ-25, INV-8 (D65) | Peso nulo | T 120 | Revisão 60, ciclo intacto 120; salvo o peso, 60 | — |
| V20 E06-REQ-25 | Vira o dia | Sem atrasado, com vencida; reabrir | Encolhe na sequência; 2ª abertura não grava | — |
| V21 E06-REQ-26 | "Meu ciclo" | Cabem e passam; só revisões; dia sem estudo | Linhas, total e frase, singular e plural | e2e |
| V22 E06-REQ-26 | 375 px | — | Sem rolagem lateral | e2e |

</intent-contract>

## Code Map

Caminhos em `app/`.

- `shared/ciclo.ts` -- `dividirDia`, `dividirBlocos`, `sobra`, `montarCiclo` (`geraBase` no laço de dias), `EntradaCiclo`, `Ciclo`.
- `server/ciclo.ts` -- `usadosDe`, `planejar` (único que grava pendentes, sempre com UPDATE de todos), `atrasado`, `atualizarCiclo`, `voltarCiclo`, `devolverBloco`, `lerCiclo`.
- `server/caderno.ts` -- `lerCaderno`: `[...aFazer, ...proximas]` já está na ordem do E06-REQ-22. Import circular com `ciclo.ts` funciona (só uso em função).
- `server/proximo.ts` -- `lerEstado`, `comecar` (grava `hoje` como `dia`), `desfazer`. `shared/proximo.ts` -- `REVISAO_MIN` sai.
- `server/registro.ts` -- chama `devolverBloco` no parcial. A curta fica `feito`.
- `web/src/MeuCiclo.tsx`, `web/src/styles.css` (`.dia`, `.blocos`, `.note`); `plural` e `tempo` em `shared/cadastro.ts`.
- Testes que quebram e o ajuste de cada um: pesquisa, seção "Testes existentes", corrigida pelas D60, D62 e D63.
- `e2e/app.ts`: `semear` usa 60 min; mude com `app.put('semana', …)`. `e2e/caderno.spec.ts` tem `edital` e `registro`.

## Tasks & Acceptance

**Execution:**
- [x] `shared/ciclo.ts` -- `dosarRevisoes` (pesquisa, item 1); função única com a parte do ciclo num dia (`t = max(0, T − revisões)`; `sobra(t, dividirDia(t), usado)`), usada por `montarCiclo` e pela detecção; `EntradaCiclo` ganha os minutos de revisão de hoje, descontados só no primeiro dia (D59), e a opção de não criar base (D60); `Ciclo` ganha as revisões de hoje (assunto, matéria, duração, questões), quantas passam e se há dia de estudo (T ≥ 15) depois de hoje até a prova.
- [x] `server/ciclo.ts` -- `usadosDe` separa a parte `revisao` (tabela da pesquisa: concluída e em andamento, duração no `dia`; curta ou sem bloco, minutos no dia do início); leitura única das revisões do dia, sem a em andamento, vazia se não concluído, sem limites ou com a prova passada; `planejar` desconta a dose de hoje em todos os caminhos.
- [x] `server/ciclo.ts` -- `atualizarCiclo`: sem ciclo ou terminado, gera; `replanejar` ou atrasado, replaneja como antes; senão, se os pendentes de hoje de alguma faixa não são os primeiros da fila com as durações da parte de hoje, ou sobra pendente marcado para hoje, redistribui sem criar base. Exceção: base com parte hoje, sem pendentes bastantes, e ainda há específica pendente → redistribui criando base; essa falta, sozinha, também é motivo (é como a base "aparece quando o dia chega", D60). Fora do ciclo só de base, para não regravar sempre.
- [x] `server/ciclo.ts`, `server/proximo.ts`, `server/registro.ts` -- `devolverBloco` pelo "Desfazer início" não cria base (mesma exceção; com pendente atrasado, cria); pelo parcial, cria como antes.
- [x] `server/proximo.ts` -- ordem: 1ª revisão de hoje; bloco do ciclo de hoje ou de antes; adiantada já vencida, procurando de amanhã até o dia do 1º pendente (ou a prova, se não houver), dentro da prova, com a dose do dia de destino contando as que vencem até lá; bloco do ciclo; `nadaAteProva` também quando só restam revisões que não cabem. `comecar` grava o `dia` do estado e o assunto oferecido.
- [x] `web/src/MeuCiclo.tsx` (e CSS só se preciso) -- textos e lugares da tabela "Telas e textos" e da D55.
- [x] `server/*.test.ts`, `shared/ciclo.test.ts` -- ajustar os testes que quebram; cobrir V1 a V20, com o ID do requisito no nome; simulação rápida de 60 dias (boas, ruins, curtas, desfazer, corrigir) conferindo T, metade, sequência, nenhum bloco perdido e reabertura sem gravar.
- [x] `e2e/caderno.spec.ts` -- V21, V22 e o "Verify" do ticket.
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` ("Fazer a revisão") e `EXPERIENCE.md` ("Meu ciclo") -- uma ou duas frases: o texto atual diz que o tempo da revisão não sai do dia.

**Acceptance Criteria:**
- E06-REQ-14, E06-REQ-21: WHEN T é 120 e há três vencidas, a tela inicial shall oferecer duas revisões de 30 min e depois o ciclo.
- E06-REQ-25: WHILE nunca houver erro nos registros, o banco shall ficar idêntico ao do código de antes desta história.
- INV-8 (D61): WHEN uma revisão de ontem registrada hoje vencer hoje, o app shall pô-la na fila de hoje e dosar o dia.

## Implementation Notes

- `blocosDoDia` é a conta única da parte do ciclo num dia; `conferirHoje` a compara com os pendentes, sem gravar.
- A falta de base para hoje, com específica pendente, é motivo para redistribuir mesmo sem mudança nas revisões: é assim que ela "aparece quando o dia chega" (D60).
- `server/ciclo.test.ts` (banco v2): as decisões não falam deste teste. Os registros com erro passam a marcar revisão e encurtam o pendente de 13 para 10 min de leitura. O caso antigo roda com registros sem erro, com as mesmas verificações, e os registros originais ficaram num segundo caso, com os valores novos.
- `server/registro.test.ts:940` passa sem nenhuma mudança, nem sementes.
- Limite conhecido: com mais de 15 h numa só faixa no mesmo dia, dividir o resto pode dar um bloco a menos (15 de 56 min viram 14 de 60), e concluir o primeiro bloco reagrupa os outros. O total e a sequência não mudam.

## Plan Change Log

## Review Triage Log

### 2026-12-24 — Review pass

- verdicts: 30 findings — high 0, medium 6, low 20, false 4, maybe-false 0
- findings:
  - Blind Hunter
    - `[low]` `[reject]` Ciclo parado, dias passados e T de 0 hoje: o bloco antigo vem antes da vencida — só com peso nulo no banco, estado que o app já não produz (D65); o bloco atrasado conta como de hoje, que a D53 põe antes da adiantada.
    - `[low]` `[reject]` No mesmo estado, "Hoje" aparece acima de dias passados — mesma raridade; ordenar pediria código só para isso.
    - `[low]` `[reject]` `haOutroDia` olha só o tempo do dia, não o que resta dele — é a letra da D55 ("sem dia de estudo até a prova"); só difere quando a pessoa já adiantou tudo do último dia.
    - `[false]` `[reject]` `nadaAteProva` com vencidas sem texto novo — a D53 manda usar esse estado e esse texto.
    - `[low]` `[patch]` Documento diz "até metade" também para dias com menos de 60 min — corrigido por tamanho de dia.
    - `[low]` `[patch]` Documento omite o `dia` da adiantada e o gasto da curta — acrescentados.
    - `[low]` `[patch]` `EXPERIENCE.md` omite a adiantada e a em andamento — acrescentadas.
    - `[medium]` `[patch]` Faltava teste da adiantada curta — acrescentado; o código já seguia a D53.
    - `[medium]` `[patch]` Teste do banco v2 perdeu os registros com erro — agora roda com os dois conjuntos.
    - `[low]` `[patch]` Teste "sem criar base" não distingue os dois modos — refeito com a mesma entrada.
    - `[low]` `[patch]` O e2e da adiantada para no aviso — agora começa e desfaz. A virada da meia-noite nos testes já era assim.
    - `[low]` `[patch]` `temposDe` repetido, um terço calculado em dois lugares e caderno lido duas vezes — o primeiro saiu; os outros ficam: a conta é de uma linha, e o custo é pequeno num banco pessoal.
  - Edge Case Hunter
    - `[false]` `[reject]` O painel só com revisões esconde "Nenhum outro bloco cabe…" — é o que a D55 pede ("menos quando há revisão na lista").
    - `[low]` `[reject]` A frase diz que todas passam, mesmo que nem todas caibam até a prova — é a letra da D55; a D54 não prevê os dias futuros.
    - `[low]` `[patch]` Com o ciclo parado e a prova antecipada, a adiantada podia cair depois da prova — a busca para na prova; o teste falha com a conta antiga.
  - Verification Gap
    - `[medium]` `[patch]` Nenhum teste prova que as que vencem no dia de destino contam na divisão — caso com T de 120: 60 antes, 30 depois.
    - `[medium]` `[patch]` Nenhum teste cobre a base que falta hoje (D60) — acrescentado; falha se a regra sair (conferido).
    - `[low]` `[patch]` Nada verifica que os outros dias ficam sem revisões — acrescentado no e2e.
    - `[low]` `[patch]` Teste "sem criar base" — mesma causa do item do Blind Hunter.
  - Intent Alignment
    - `[low]` `[reject]` Varredura de T só nas funções puras — `montarCiclo` e o banco são testados em 12 valores de T, e a simulação sorteia outros.
    - `[low]` `[reject]` T de 31 e 44 só nas funções puras — mesmo motivo.
    - `[low]` `[patch]` Ciclo já feito testado só com registro sem bloco — acrescentado um caso com blocos concluídos.
    - `[medium]` `[patch]` Adiantada registrada no dia de destino (D61) sem teste — acrescentado, com T de 120 e de 240.
    - `[low]` `[reject]` Simulação do repositório com duas sementes e sem contar adiantadas — precisa ser rápida; a simulação de fora teve 373 adiantadas em 42 cadastros.
    - `[low]` `[reject]` Peso faltando (D65) sem e2e — a tela usa os mesmos campos e linhas já testados.
    - `[low]` `[patch]` Limites faltando e prova passada com vencida, em "Meu ciclo", sem teste — acrescentado no servidor.
    - `[low]` `[patch]` e2e não começa a adiantada — mesma causa do item do Blind Hunter.
    - `[medium]` `[patch]` Teste do banco v2 — mesma causa do item do Blind Hunter.
    - `[false]` `[reject]` `nadaAteProva` com vencida e sem bloco — o próprio relatório diz que segue a D53.
    - `[false]` `[reject]` Documentos atualizados sem o ticket pedir — o texto antigo passaria a ser falso.

## Design Notes

- Uma só função para a parte do ciclo no dia: se `montarCiclo` e a detecção calculassem separado, uma diferença faria o app regravar a cada abertura.
- Nenhuma dose é gravada: ela sai de T, dos registros e do gasto. Por isso, corrigir e desfazer a devolvem sozinhos.
- `lerCiclo` já calcula as revisões de hoje; `lerEstado` deve reaproveitar essa leitura em vez de reler o caderno.

## Verification

**Commands:**
- `cd app && npm test` -- expected: todos passam
- `cd app && npm run typecheck` -- expected: sem erros
- `cd app && npx vite build && npx playwright test --workers=6 --fully-parallel` -- expected: todos passam (cerca de 4 min)

**Manual checks (if no CLI):**
- "Meu ciclo" em 1280 e 375 px, com `STUDLY_DB` temporário e outra `PORT`: revisões antes dos blocos, total, frase e sem rolagem lateral.
- Simulação de 60 dias por vários cadastros, fora do repositório, em cerca de um minuto; sem erros, banco igual ao do commit de partida.

## Auto Run Result

Status: built

- Resumo: as revisões vencidas ocupam até metade do dia, e o ciclo recebe o resto na mesma sequência. As que não cabem são oferecidas como adiantadas, e "Meu ciclo" mostra as de hoje antes dos blocos.
- Arquivos:
  - `app/shared/ciclo.ts` (dose e parte do ciclo no dia);
  - `app/server/ciclo.ts` (gasto das revisões, detecção de mudança e base da D60);
  - `app/server/proximo.ts` (ordem da tela inicial e adiantada);
  - `app/server/registro.ts` e `app/server/cadastro.ts` (só o parâmetro);
  - `app/shared/proximo.ts` (sai `REVISAO_MIN`);
  - `app/web/src/MeuCiclo.tsx` (linhas, total e frase);
  - testes: `app/server/dosar.test.ts` (novo), `caderno.test.ts`, `ciclo.test.ts`, `app/shared/ciclo.test.ts` e `app/e2e/caderno.spec.ts`;
  - documentos: `decisao-tecnologia-e-dados.md` e `EXPERIENCE.md`.
- Achados: 30. Corrigidos 18 (5 causas medium e 10 low), nenhum adiado. Recusados 12, com o motivo de cada um em "Review Triage Log".
- Nova revisão recomendada: não. As 5 causas medium eram só falta de teste, com o código já certo, e agora têm teste. Não resta risco sem verificar que se possa nomear.
- Verificação:
  - `npm test`, 295 de 295; `npm run typecheck`, sem erros;
  - `vite build` e `playwright test --workers=6 --fully-parallel`, 178 de 178 em 4,7 min;
  - simulação de 60 dias, fora do repositório: 42 cadastros antes das correções da revisão e outros 24 depois, sem falha. Confere T, metade, dose, ordem, sequência, nenhum bloco perdido, desfazer, corrigir e reabrir sem gravar;
  - sem erros nos registros, 20 cadastros por 60 dias: banco idêntico ao do commit de partida, passo a passo;
  - "Meu ciclo" visto em 1280 e 375 px, com banco temporário.
- Riscos restantes:
  - o usuário deve conferir a D64 (com 60 min por dia e dívida diária, a faixa menor quase para) e a D65 (com peso faltando, a soma pode passar de T);
  - o reagrupamento descrito em "Implementation Notes", só com mais de 15 h numa faixa.
