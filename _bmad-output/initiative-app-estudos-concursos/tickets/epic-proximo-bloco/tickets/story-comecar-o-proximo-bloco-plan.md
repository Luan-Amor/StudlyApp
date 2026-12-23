---
title: 'Começar o próximo bloco'
type: feature
ticket: '1'
created: '2026-12-23'
status: built
baseline_revision: '6ba6038f4df1af555098fff6696098a44cb8ff50'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/story-comecar-o-proximo-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/research-comecar-o-proximo-bloco/research-comecar-o-proximo-bloco.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, INV-10, INV-12

**Problem:** A tela inicial é provisória: o usuário não vê o que estudar agora nem tem como começar um bloco.

**Approach:** A tela inicial mostra só o próximo bloco, com Começar. Começar grava o início (esquema 4); "Desfazer início" devolve o bloco à sequência. O épico 4 recebe o bloco em andamento com a hora.

## Boundaries & Constraints

**Always:**
- INV-10 (ativo vs. passivo): a atividade diz qual parte é ativa e qual é passiva.
- INV-12 (sem raspagem): o filtro é só texto; nenhum link ou pedido ao QConcursos.
- Textos da tela: exatamente os da tabela "Telas e textos" da história.
- Prioridade do estado: em andamento > faltam limites > prova passada > bloco > nada cabe > nenhum pendente.
- Começar e Desfazer: conferir e gravar na mesma transação, com um único `Date` por pedido.
- Bloco pendente tem `iniciado_em` nulo. Começar só muda estado e início.
- A migração só acrescenta a coluna; nenhuma linha existente muda.
- "Meu ciclo" segue só com os pendentes; montagem e replanejamento (épico 2) não mudam.
- Teste existente não é afrouxado: só o nome da tela provisória muda.

**Never:**
- Registrar, lembrar ou concluir o bloco (épico 4); barra "% do edital fechado" ou espaço para ela (INV-11, épico 5); revisão (épico 6); cronômetro ou contagem (épico 7).
- Lista de hoje, totais, faixa, botão de copiar, confirmação ao desfazer, aviso extra ao excluir matéria.
- Dependência nova, índice ou CHECK em `iniciado_em`, editar EXPERIENCE.md, a história ou outros épicos, tocar em `~/.local/share/studlyapp`.

## I/O & Edge-Case Matrix

Vale a tabela Verification da história, linha a linha, com o edital de teste dela; esta resume as saídas que decidem.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-01/02/03/04, INV-10 | Abrir | Cadastro concluído hoje | Língua Portuguesa, Sintaxe, 27 min, leitura 9 + questões 18, "Sintaxe, 10 questões", Começar | — |
| E03-REQ-05/06, INV-12 | Mesma tela | — | Um bloco, sem faixa, total ou link externo; os dois links abrem suas telas | — |
| E03-REQ-02 | Assunto excluído | Bloco em andamento | "Assunto retirado do edital"; filtro com a matéria | — |
| E03-REQ-07/11 | Adiantar | Limite de hoje zero | Aviso com o dia; ao começar, dia, duração, leitura e ordem iguais | — |
| E03-REQ-08/09 | Sem bloco | Sem limites / prova ontem / ambos / nada cabe / nenhum | Pedido ou motivo certo, sem Começar | — |
| E03-REQ-10 | Dia vira; voltar à tela | Tela aberta; nome editado | Busca de novo; "Começou ontem"; nome novo | Resposta velha é ignorada |
| E03-REQ-12 | Horário | 14:05+56; 23:40+40 às 23:50, 00:10 e 00:30; início nulo; dias atrás | Textos da história; às 00:30 sem fim; nulo sem linha | — |
| E03-REQ-13 | Repetir / outro | Mesmo conteúdo / conteúdo diferente | Primeira hora mantida, sem aviso / nada gravado e aviso | 200 com estado atual |
| E03-REQ-14 | Bloco mudou / recriado igual | Conteúdo diferente / id diferente | Nada gravado e aviso / começa | 200 com estado atual |
| E03-REQ-15 | Reabrir | Reiniciar; três dias depois | Mesmo bloco e início | — |
| E03-REQ-16 | Desfazer sem mudança | — | Todas as colunas dos pendentes iguais | — |
| E03-REQ-16 | Dia, limite, peso, matéria nova ou prova mudou | Em andamento | Volta primeiro na faixa, recalculado; não cabe até a prova = sem dia, e ganha dia ao adiar | — |
| E03-REQ-16 | Assunto saiu, faixa trocou ou não cabe | Em andamento | Pendentes refeitos; nenhum sem assunto, na faixa errada ou preso; ciclo seguinte é gerado | — |
| E03-REQ-16 | Outro em andamento / nenhum | Id ou início diferente / nada | Nada desfeito e aviso / só o estado atual | 200 |
| E03-REQ-17 | Falha de rede | Abrir, começar, desfazer | Mensagem própria; repetir funciona | Bloco fica na tela, botão reabilitado |
| E03-REQ-18 | Banco v3 | Três estados e registros | Tudo igual; em andamento sem hora | — |

</intent-contract>

## Code Map

Conferido no código em 6ba6038 (`app/` igual ao do commit da pesquisa).

- `app/server/db/open.ts:8,14` -- `SCHEMA_VERSION`, `MIGRACOES`. `schema.sql` roda antes das migrações.
- `app/server/db/schema.sql:88` -- `bloco_planejado`; coluna nova por último, depois de `ciclo_id` (há teste que compara as colunas de banco novo e migrado).
- `app/server/ciclo.ts` -- `atualizarCiclo`, `refazerCiclo`, `lerCiclo`, `temposDe`/`comPeso` (privados). `refazerCiclo` com `{ lido: null, terminou: false }` sempre refaz. `lerCiclo().blocos[0]` = primeiro pendente com dia; vem preenchido mesmo com limites faltando.
- `app/server/cadastro.ts:32` -- `agoraLocal`, privado; levar para `shared/cadastro.ts` ao lado de `hojeLocal`.
- `app/server/index.ts:131-160` -- `cicloEmDia` é o modelo; `lerJson`, `metodo`, `sendJson`. `transacao` não aninha.
- `app/web/src/api.ts:220` -- `pedir`: tudo que não é 2xx nem 422 vira `FalhaRede`.
- `app/web/src/App.tsx:92-120,562` -- `virarDia` (só para `ciclo`) e montagem de `Inicio`, que desmonta ao trocar de vista: buscar ao montar atende "voltar à tela".
- `app/web/src/MeuCiclo.tsx:9` -- `tituloDia`; textos de vazio e de falha a repetir.
- `app/web/src/styles.css` -- `.panel`, `.btn.pri`, `.link`, `.note`, `.topo`; `.home` some.
- `app/server/ciclo.test.ts` -- auxiliares `concluido`, `marcar`, `tudo`, `maisDias`; modelo de migração "banco v2 migra".
- `app/e2e/app.ts`, `app/e2e/ciclo.spec.ts` -- `semear` já cria o edital de teste; `noBanco`; relógio e falha de rede.

## Tasks & Acceptance

**Execution:**
- [x] `app/server/db/schema-v3.fixture.sql` -- copiar o `schema.sql` atual antes de mudá-lo -- teste da migração com o esquema de verdade.
- [x] `app/server/db/schema.sql`, `app/server/db/open.ts` -- esquema 4: `iniciado_em TEXT` -- E03-REQ-11, 18.
- [x] `app/shared/proximo.ts` -- tipos do estado e dos pedidos; funções puras de texto (atividade, filtro, aviso do dia, horário) que recebem "agora" -- tela e testes usam a mesma regra. `app/shared/cadastro.ts` recebe `agoraLocal` e o "quinta-feira, 24 de dezembro" que `MeuCiclo` também usa.
- [x] `app/server/ciclo.ts` -- exportar uma função que devolve o bloco a pendente e replaneja ou refaz (Design Notes) -- E03-REQ-16.
- [x] `app/server/proximo.ts`, `app/server/index.ts` -- ler, começar e desfazer, com "agora" como parâmetro para os testes; `GET /api/proximo`, `POST /api/proximo/comecar`, `POST /api/proximo/desfazer` -- 400 para corpo sem a forma esperada, 405 para outro método.
- [x] `app/web/src/api.ts`, `app/web/src/Inicio.tsx`, `app/web/src/App.tsx`, `app/web/src/MeuCiclo.tsx`, `app/web/src/styles.css` -- a tela e seus estados; relógio de minuto/foco/aba num hook usado por `App` e `Inicio`; retirar `.home`.
- [x] `app/shared/proximo.test.ts`, `app/server/proximo.test.ts`, `app/server/ciclo.test.ts` -- toda linha "automático" ou "negativo" da tabela Verification da história, mais a migração v3.
- [x] `app/e2e/proximo.spec.ts`, `app/e2e/app.ts` -- toda linha "e2e" da mesma tabela, mais clique duplo e o Verify final da história; `noBanco` vai para `app.ts`.
- [x] `app/e2e/cadastro.spec.ts`, `app/e2e/ciclo.spec.ts` -- "Tela inicial" vira "Próximo bloco"; `ciclo.spec.ts:84` passa a conferir o painel do bloco e Começar, não só o título.
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- esquema 4 (os dois lugares com a versão), linha `iniciado_em` e regras de começar e desfazer.

**Acceptance Criteria:**
- E03-REQ-13: QUANDO o usuário der dois cliques seguidos em Começar, o app deve deixar o bloco em andamento, sem que o segundo clique acione "Desfazer início" (nem o inverso).
- E03-REQ-10: ENQUANTO a tela estiver aberta, a linha de horário deve acompanhar o relógio a cada minuto, sem nova busca enquanto a data for a mesma.
- E03-REQ-12, E03-REQ-16: QUANDO o bloco começar ou for desfeito, o foco deve ir ao título, e não ao outro botão.
- E03-REQ-15, E03-REQ-16: O usuário começa com um clique, fecha e reabre o app, vê o mesmo início, desfaz, e "Meu ciclo" mostra a mesma sequência de antes.

## Implementation Notes

- Um subagente implementou o plano; as correções da revisão foram feitas por ele e conferidas no diff.
- `devolverBloco` (`app/server/ciclo.ts`) concentra o desfazer; `useRelogio` (`app/web/src/relogio.ts`) serve a `App` e a `Inicio`.
- "Editar cadastro" passou de botão a link (D1). Bloco de 60 min aparece como "1 h", igual a "Meu ciclo".
- O fim previsto ainda aparece no minuto exato em que cai e some no minuto seguinte.
- O implementador relatou capturas da tela com bloco, em andamento e pedindo limites: no máximo um botão primário.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass
- verdicts: 34 findings — high 0, medium 2, low 24, false 8, maybe-false 0
- findings:
  - Blind Hunter
  - `[low]` `[patch]` Foco se perde quando Começar ou Desfazer falha — real em navegador que tira o foco de botão desabilitado (Firefox, pela pesquisa); o foco volta ao botão acionado.
  - `[low]` `[patch]` "Tentar de novo" perde o foco — o botão sai da tela; o foco vai ao título.
  - `[low]` `[reject]` A tela de falha não se recupera sozinha — E03-REQ-17 pede mensagem e "Tentar de novo", e "Meu ciclo" faz igual; servidor local raramente falha, e repetir sozinho acrescenta estado (D13 o descartou).
  - `[low]` `[reject]` Pedido sem limite de tempo — só com o processo local suspenso; vale para todo o app, e exigiria tratamento novo.
  - `[low]` `[reject]` A linha de horário pode atrasar até 59 s — D18 define conferência a cada minuto; alinhar o relógio acrescenta lógica sem ganho prático.
  - `[low]` `[reject]` POST aceita pedido simples de outro site — exige adivinhar o conteúdo do bloco, ou id e início, e o efeito é reversível; `POST /api/cadastro/concluir` já era assim. A guarda seria regra nova para o servidor todo.
  - `[medium]` `[patch]` Proteção contra resposta atrasada sem teste — e2e com a resposta velha solta depois de Começar; o implementador confirmou que ele falha sem a proteção.
  - `[low]` `[patch]` Busca da virada do dia que falha sem teste — e2e da mensagem e da recuperação.
  - `[low]` `[patch]` Ramos da tela nunca desenhados em teste — e2e de assunto retirado, sem início e "Nenhum bloco pendente."; "Questões (ativo)" fica no teste automático, que é o que a história pede.
  - `[false]` `[reject]` O teste de `nenhum` usa estado irreal — com cadastro concluído, `atualizarCiclo` gera o ciclo seguinte quando não há bloco em aberto; o estado é defensivo e não há caminho normal a testar.
  - `[low]` `[reject]` Caminho feliz fora do teste de rota, e reversão só no desfazer — os e2e fazem começar e desfazer por HTTP; as duas ações usam a mesma `transacao`, e Começar grava num só UPDATE.
  - `[low]` `[patch]` Registro de decisão contraditório e sem D22 — ressalva e regra do bloco sem dia incluídas.
  - `[false]` `[reject]` Sobras nos documentos — o registro da revisão é este, preenchido ao fim dela; a fixture v3 segue o formato das v1 e v2.
  - Edge Case Hunter
  - `[low]` `[patch]` Foco perdido em falha pelo teclado — mesma correção do primeiro item.
  - `[low]` `[patch]` Foco perdido em "Tentar de novo" — mesma correção do segundo item.
  - `[low]` `[reject]` Servidor que aceita e não responde — igual ao item do limite de tempo.
  - `[low]` `[reject]` Início em data futura aparece como de hoje — só com o relógio do computador atrasado depois de começar; exigiria um ramo e um texto que a história não prevê.
  - Verification Gap
  - `[low]` `[patch]` "Assunto retirado do edital" nunca conferido na tela — e2e incluído.
  - `[medium]` `[patch]` Resposta atrasada pode sobrepor Começar sem teste falhar — mesmo e2e da resposta velha.
  - `[low]` `[patch]` Botão desabilitado durante o envio sem teste — e2e com os dois POST retidos.
  - Intent Alignment
  - `[low]` `[patch]` Assunto retirado testado abaixo da tela — mesmo e2e.
  - `[low]` `[patch]` Sem início gravado testado só no servidor — mesmo e2e.
  - `[low]` `[reject]` Em andamento com prova passada ou sem limites só no servidor — a tela desenha o estado recebido, sem regra própria; a história pede teste automático.
  - `[false]` `[reject]` "Questões (ativo)" não desenhado — a história pede teste automático, e ele existe.
  - `[low]` `[patch]` "Nenhum bloco pendente." não conferido — e2e com resposta simulada.
  - `[false]` `[reject]` "Começou em 21 de dezembro" só na função pura — a tela só escreve o texto da função, cujo uso o e2e de "ontem" exercita.
  - `[low]` `[patch]` "Abrindo…" e botão desabilitado sem teste — o botão ganhou e2e; o texto de abertura, igual ao da história, foi conferido no código.
  - `[false]` `[reject]` Variantes de Desfazer só no servidor — é o método pedido pela história.
  - `[low]` `[reject]` Aba antiga desfaz: o e2e muda o início, não o bloco — o teste do servidor cobre id diferente e início diferente.
  - `[false]` `[reject]` Virada do dia só no relógio do navegador — a história pede relógio simulado; a mudança de data no servidor tem teste automático.
  - `[false]` `[reject]` "Três dias depois" só no servidor — a história aceita os dois métodos.
  - `[false]` `[reject]` Limite muda pela API, não por outra aba — é o mesmo pedido que a outra aba faz.
  - `[low]` `[reject]` Peso, matéria nova e prova sem conferir a duração — o recálculo é o mesmo caminho, conferido na mudança de limite.
  - `[low]` `[reject]` Precedência sem teste combinado — `devolverBloco` decide refazer sem olhar dia, limite ou prova; não há ordem a errar.

## Design Notes

**Desfazer** (dentro da transação): conferir `id` e início (nulo-seguro) contra o bloco em andamento de menor ordem; pôr `pendente` e início nulo; depois:

```ts
const refazer = bloco.assunto_id === null
  || (bloco.faixa === 'base') !== materia.faixaBase
  || tempos.every((t) => !dividirDia(t, materias)[bloco.faixa]);
```

Se `refazer`, `refazerCiclo(db, { lido: null, terminou: false }, c, hoje)`; senão, `atualizarCiclo(db, c, hoje, true)`. Só replanejar deixaria pendente sem assunto, na faixa errada, ou travaria o ciclo só da base (medido na pesquisa).

**Começar:** `atualizarCiclo`; há bloco em andamento? igual nos quatro valores = sucesso sem gravar, diferente = aviso "outro"; senão comparar com o próximo: igual = gravar, diferente ou sem bloco = aviso "mudou". Quem não tem estado `bloco` conta como sem bloco. As três rotas devolvem o mesmo estado, com aviso opcional em código; o texto fica na tela.

**Tela:**
- O segundo clique de um clique duplo tem `event.detail > 1`: ignorá-lo em Começar e em Desfazer (o teclado dá 0). `disabled` não basta, porque o servidor responde antes do segundo clique.
- Aceitar só a resposta do pedido mais novo. A virada do dia não busca durante um envio; confere de novo no minuto seguinte. Falha de Começar ou Desfazer mantém o bloco e reabilita o botão.
- Na virada do dia, manter o conteúdo até a resposta chegar, sem voltar a "Abrindo…". Se essa busca falhar, vale a mensagem de falha ao abrir.
- Avisos e falhas com `role` de aviso, como em "Meu ciclo". Os links do topo aparecem em todos os estados.
- O fim previsto é comparado em minutos: início sem os segundos, mais a duração.

`page.clock` muda só o navegador: nos e2e de "Começou ontem", gravar o início no banco.

## Verification

**Commands:** (em `app/`)
- `npm test` -- expected: tudo passa.
- `npm run typecheck` -- expected: sem erro.
- `npm run test:e2e` -- expected: tudo passa, sem teste pulado.

**Manual checks:**
- Captura da tela com bloco, em andamento e com pedido de limites: um só botão primário, legível, no estilo de DESIGN.md.

## Auto Run Result

Status: built

**Resumo:** A tela inicial mostra só o próximo bloco, com Começar. Começar grava data e hora locais do início (esquema 4); "Desfazer início" devolve o bloco à sequência ou, se o cadastro o invalidou, refaz os pendentes.

**Arquivos:**
- `app/server/db/schema.sql`, `app/server/db/open.ts`, `app/server/db/schema-v3.fixture.sql` -- esquema 4 e esquema 3 congelado para o teste.
- `app/server/proximo.ts`, `app/server/index.ts` -- ler, começar e desfazer, e as três rotas.
- `app/server/ciclo.ts`, `app/server/cadastro.ts` -- `devolverBloco`; `agoraLocal` foi para `shared/`.
- `app/shared/proximo.ts`, `app/shared/cadastro.ts` -- tipos e textos puros; data e hora local e dia por extenso.
- `app/web/src/Inicio.tsx`, `App.tsx`, `MeuCiclo.tsx`, `api.ts`, `relogio.ts`, `styles.css` -- a tela, seus estados e o relógio comum.
- `app/server/proximo.test.ts`, `app/server/ciclo.test.ts`, `app/shared/proximo.test.ts`, `app/e2e/*` -- testes novos; "Tela inicial" virou "Próximo bloco" nos antigos.
- `decisao-tecnologia-e-dados.md` -- esquema 4 e regras de começar e desfazer.

**Revisão (thorough):** 34 achados. Corrigidos: 1 grupo medium e 7 low. Adiados: nenhum. Os rejeitados estão no Review Triage Log, cada um com o motivo.

**Nova revisão recomendada:** false (nenhum high e um só medium corrigido, que era falta de teste).

**Verificação, depois das correções, em `app/`:**
- `npm run typecheck` -- sem erro.
- `npm test` -- 120 passaram, 0 falhas, 0 pulados.
- `npm run test:e2e` -- 39 passaram, nenhum pulado.

**Riscos que ficam:**
- Os e2e rodam só no Chrome; a volta do foco ao botão depois de uma falha não foi testada no Firefox.
- E2e que usam a data real podem falhar se rodarem na virada da meia-noite, como os que já existiam.
- Depois de aberto nesta versão, o banco não abre na versão anterior do app.
- INV-11 (barra "% do edital fechado") continua pendente do épico 5.
