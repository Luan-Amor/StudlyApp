---
title: 'Excluir do edital sem perder registros'
type: feature
ticket: '1'
created: '2026-12-23'
status: built
baseline_revision: '8504494ff25ed44ace4932675207b1df0a309b43'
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
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-excluir-do-edital-sem-perder-registros.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/research-excluir-do-edital-sem-perder-registros/research-excluir-do-edital-sem-perder-registros.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-30

**Problem:** Excluir do edital um assunto, tópico ou matéria que tem registros falha com erro genérico, porque o banco protege o registro.

**Approach:** Ao salvar o edital, o item ausente que ainda tem vínculo fica guardado como retirado (`retirado_em`, esquema 5) e fora das telas e das regras; o que não tem vínculo é apagado, como hoje. Salvar com o id antigo devolve o item e os registros.

## Boundaries & Constraints

**Always:**
- O salvamento do edital é uma transação só; recusa ou falha não muda nada.
- Ordem para o que não veio: blocos da matéria (nos três estados), tópicos, assuntos, matérias.
- Nenhum registro é apagado nem tem resultado, tempo, data, assunto ou tópico alterado. Só `bloco_id` fica nulo, quando o bloco sai com a matéria.
- A migração só acrescenta. `RESTRICT` em `registro_bloco` continua.
- O acerto limpo da matéria usa só os assuntos que estão no edital. INV-9 continua valendo no ciclo.
- O registro de decisão de tecnologia e o esquema mudam juntos.
- Testes e execuções manuais só com banco temporário.

**Never:**
- Mudar tela, barra de exclusão ou textos; oferecer recuperação depois de salvar (D25).
- Religar item pelo nome.
- Tela, rota ou regra de registro (história 4.2); corrigir registro (4.3); lembrete (4.4); caderno de erros de assunto retirado (épico 6).
- Afrouxar, pular ou apagar teste.

## I/O & Edge-Case Matrix

Edital de teste: Língua Portuguesa (peso 20, base, Sintaxe e Crase, um tópico cada) e Direito Administrativo (peso 25, específica, Atos).

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-27/28 | Assunto com registros | Excluir Sintaxe, com 2 registros, e salvar | Guardada como retirada; fora do edital, de "Meu ciclo" e da tela inicial; 2 registros iguais | "Alterações salvas." |
| E04-REQ-27 | Tópicos | Excluir um com registro e outro sem | O primeiro é guardado; o segundo, apagado | — |
| E04-REQ-27 | Assunto só com tópico guardado | Excluir assunto sem registro próprio cujo tópico (movido) tem registro | Tópico e assunto guardados | — |
| E04-REQ-27 | Assunto sem registro, com bloco feito / em andamento | Excluir e salvar | Assunto guardado; o bloco mantém `assunto_id`; a tela inicial mostra "Assunto retirado do edital" no que está em andamento | — |
| E04-REQ-27 | "Desfazer início" | Bloco cujo assunto foi retirado | Pendentes refeitos; nenhum do assunto retirado nem sem assunto | — |
| E04-REQ-27/28 | Matéria com registros e blocos nos três estados | Excluir e salvar | Nenhum bloco dela; registros iguais, com `bloco_id` nulo; matéria e assunto guardados, fora das telas | — |
| E04-REQ-27 | Depois de matéria retirada | Salvar de novo e gerar ciclo | Pesos, faltas, participação e ciclo só com o edital; data da retirada não muda | — |
| E04-REQ-27 | Matéria sem registros | Excluir, com bloco feito | Matéria, assuntos, tópicos e blocos apagados | — |
| E04-REQ-29 | Id antigo, pela API | Salvar sem Sintaxe, depois com o id dela | Mesmo id, `retirado_em` nulo, 2 registros iguais, acerto limpo volta a contar | — |
| E04-REQ-29 | Matéria inteira volta | Salvar sem a matéria e depois com ids antigos | Matéria, assuntos e tópicos com os mesmos ids; `retirado_em` nulo | — |
| E04-REQ-29 | Mesmo nome | Excluir Sintaxe, salvar, criar "Sintaxe" | Id novo, sem registros | — |
| E04-REQ-29 | Renomear ou mover | Renomear Sintaxe; mover o tópico para outro assunto | Registros nos mesmos ids | — |
| E04-REQ-27 | Edição recusada | Peso 0 junto com exclusão | Nada muda no banco | 422 |
| E04-REQ-28 | Datas de registros com 10+ novas | Antes e depois de excluir a matéria | Mesma contagem | — |
| E04-REQ-30 | Banco do esquema 4 | Três estados e registros; abrir | Versão 5; dados iguais; nada retirado | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `server/db/open.ts` -- `SCHEMA_VERSION` (7) e `MIGRACOES` (13). O `schema.sql` roda **antes** das migrações: índice em `retirado_em` quebraria a abertura de um banco v4; não criar.
- `server/db/schema.sql` -- `materia`, `assunto`, `topico`; a coluna nova vai por último, como o `ADD COLUMN` a põe.
- `server/cadastro.ts` -- `lerCadastro` (53), leituras de `materia`, `assunto`, `topico`; tudo que é faltas, peso e ciclo parte daí. `salvarEdital` (194): `existe` e `marcas` (41) continuam **sem** filtro; três `UPDATE` por id; `excluirAusentes`, apagado e substituído.
- `server/ciclo.ts` -- `devolverBloco` (218): `assuntoId === null` já manda refazer os pendentes. `refazerCiclo` (190): com o ciclo terminado só tira pendente com `assunto_id` nulo; sem limites, sai logo. `materiasDe` já ignora assunto fora de `c.edital`.
- `server/proximo.ts` -- `emAndamento` (15): `LEFT JOIN assunto`; a tela já troca nome nulo por "Assunto retirado do edital".
- `web/src/App.tsx`, `web/src/api.ts` (`mapaIds`, casa a resposta por posição) -- não mudar.
- Testes: `server/ciclo.test.ts` (`retrato` 72, colunas 114, `registrar`/`marcar` 261, v2 488, v3 527); `server/proximo.test.ts` (`iniciarEspecifica`, `editar`, `voltar`, 69-77); `server/cadastro.test.ts` (137); `e2e/app.ts` (`semear`, `noBanco`).

## Tasks & Acceptance

**Execution:**
- [x] `app/server/db/schema-v4.fixture.sql` -- copiar o `schema.sql` de hoje **antes** de editá-lo, com a primeira linha no padrão da fixture v3 -- base do teste de migração.
- [x] `app/server/db/schema.sql`, `app/server/db/open.ts` -- esquema 5: `retirado_em TEXT` nas três tabelas e `MIGRACOES[5]` com três `ALTER TABLE`.
- [x] `app/server/cadastro.ts` -- ler só `retirado_em IS NULL`; limpar `retirado_em` nos três `UPDATE`; trocar `excluirAusentes` pela sequência das Design Notes; `agora = new Date()` como último parâmetro de `salvarEdital`; atualizar o comentário da função.
- [x] `app/server/ciclo.ts`, `app/server/proximo.ts` -- `devolverBloco` larga o assunto retirado; `emAndamento` não lê o nome dele. Ajustar os comentários que mudarem.
- [x] `app/server/ciclo.test.ts` -- ajustar o esperado das migrações v1, v2 e v3 (linha antiga mais `retirado_em: null`; versão `SCHEMA_VERSION`), conferir as colunas das três tabelas do edital e acrescentar a migração v4.
- [x] `app/server/*.test.ts` -- um teste para cada linha da matriz; o caso do id antigo passa pela API HTTP.
- [x] `app/e2e/cadastro.spec.ts` -- registros via `noBanco`; três casos: excluir e salvar (some do edital, de "Meu ciclo" e da tela inicial; registros iguais); uma aba, "Desfazer" e salvar, depois excluir e salvar sem botão "Desfazer"; duas abas.
- [x] `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` -- `schema_version: 5`, "hoje `5`", `retirado_em` na tabela do edital e a regra de exclusão no lugar da frase sobre `RESTRICT`, "Exclusão" do ciclo, "Desfazer depois de editar", `registro_bloco.bloco_id`.

**Acceptance Criteria:**
- E04-REQ-27: WHEN o usuário salvar o edital sem um item com registros, the system shall mostrar "Alterações salvas." e não mostrar o item em tela alguma.
- E04-REQ-29: WHEN o usuário acionar "Desfazer" e salvar, the system shall manter o item com o mesmo id e os mesmos registros, na mesma aba ou em outra aberta antes da exclusão.
- E04-REQ-30: WHEN um banco do esquema 4 for aberto, the system shall manter cadastro, ciclo, blocos e registros iguais.

## Implementation Notes

- A função nova `tirarAusentes` (`app/server/cadastro.ts`) faz a sequência das Design Notes. Os testes da história ficam em `app/server/excluir.test.ts`; o da migração v4, em `app/server/ciclo.test.ts`.
- `consultar` passou de `app/e2e/proximo.spec.ts` para `app/e2e/app.ts`, para ser usada nos dois arquivos de e2e. O plano não previa.
- `lerCiclo` não filtra o assunto retirado: nenhum pendente fica ligado a ele, porque `tirarAusentes` e `devolverBloco` soltam o vínculo.
- Nota deixada na história 4.2: o registro usa o `assunto_id` do banco, e o bloco parcial volta por `devolverBloco`.

## Plan Change Log

## Review Triage Log

### 2026-12-23 — Review pass
- verdicts: 24 findings — high 0, medium 1, low 18, false 5, maybe-false 0
- findings:
  - blind-hunter
    - `[low]` `[reject]` `caderno_erro` não segura o assunto e some em cascata — nenhum código grava nessa tabela hoje; a história manda apagar o item sem registro nem bloco e deixa o caderno para o épico 6.
    - `[low]` `[reject]` excluir a matéria devolve o tempo já usado hoje — a história manda apagar os blocos dela, inclusive feitos; já era assim para matéria sem registros.
    - `[low]` `[patch]` o documento não diz que a matéria que volta fica sem os blocos — frase acrescentada.
    - `[false]` `[reject]` aba antiga devolve o item sem "Desfazer" — é a regra da D25: salvar com o id de um item retirado o devolve.
    - `[low]` `[reject]` repetir "Começar" em aba antiga dá "outro em andamento" se o assunto saiu — já era assim, porque o vínculo ficava nulo; o início e a hora não mudam.
    - `[false]` `[reject]` `lerCiclo` sem filtro — `tirarAusentes` e `devolverBloco` soltam todo pendente do assunto retirado; não há caminho que deixe um. Nota deixada na 4.2.
    - `[low]` `[patch]` item sem vínculo fica guardado até o próximo salvamento, e o comentário nega isso — comentário e documento corrigidos.
    - `[low]` `[patch]` comentário de `retirado_em` ambíguo e incompleto — reescrito.
    - `[low]` `[patch]` documento com a ordem dos pendentes e o texto da tela inicial imprecisos — corrigidos.
    - `[low]` `[reject]` sem e2e do assunto retirado com bloco em andamento — o servidor devolve assunto nulo (teste novo) e um e2e existente confere o texto; a história pede teste automático.
    - `[low]` `[reject]` sem e2e de matéria ou tópico com registros — a tela não muda, e a história pede teste automático.
    - `[low]` `[reject]` o teste da migração v4 não exclui itens depois — as colunas migradas são conferidas contra as de um banco novo, onde a exclusão é testada.
    - `[low]` `[reject]` `comRetirada` depende da posição — a lista é fixa no arquivo, e trocar a ordem faria o teste falhar, não passar.
  - intent-alignment
    - `[low]` `[reject]` matéria com registros não passa pelo navegador — igual ao item do blind-hunter.
    - `[low]` `[reject]` tópico com registro não passa pelo navegador — idem.
    - `[low]` `[reject]` nenhum teste vai da exclusão ao texto "Assunto retirado do edital" — as duas metades estão cobertas.
    - `[low]` `[reject]` "Desfazer início" testado na função, não no botão — o botão não mudou e tem e2e próprio.
    - `[low]` `[patch]` a linha Verify (assunto, depois matéria) não era testada em sequência — teste acrescentado.
    - `[false]` `[reject]` o edital do e2e tem dois tópicos em Sintaxe — vem do `semear` existente; os testes do servidor usam o da história, e nenhum resultado depende disso.
    - `[false]` `[reject]` tópico retirado antes não volta só com o assunto — a D25 devolve o que vier no salvamento; o que não veio continua fora.
  - verification-gap
    - `[medium]` `[patch]` mover assunto com registros para outra matéria, com a antiga excluída no mesmo salvamento, não era testado — teste acrescentado.
  - edge-case-hunter
    - `[false]` `[reject]` aba antiga reverte a exclusão — igual ao item do blind-hunter: regra da D25.
    - `[low]` `[reject]` `caderno_erro` some em cascata — igual ao item do blind-hunter.
    - `[low]` `[patch]` "mesmos registros" não vale para o `bloco_id` da matéria que volta — E04-REQ-28 manda manter o registro sem o bloco; o documento agora diz isso.

## Design Notes

Sequência em `salvarEdital`, depois de gravar o que veio e antes de `refazerCiclo`, para os ids da tabela que não vieram (inclusive os já retirados):

1. Matéria: apaga todos os blocos dela.
2. Assunto: `assunto_id = NULL` só nos blocos **pendentes** dele. Sem isso, a sobra da base de um ciclo terminado, ou um cadastro sem limites, continua presa ao retirado.
3. Tópico: há registro dele? guarda; senão, apaga.
4. Assunto: há registro, tópico restante ou bloco restante? guarda; senão, apaga.
5. Matéria: há assunto restante? guarda; senão, apaga.

"Restante" basta: os passos anteriores já apagaram o que podia sair, e o que foi movido já mudou de pai. Guardar é `retirado_em = COALESCE(retirado_em, ?)` com `agoraLocal(agora)`: vale a primeira data. Decidir antes do `DELETE`: `RESTRICT` age na hora, e `SET NULL` do bloco feito nem daria erro.

`devolverBloco`, ao voltar a pendente: `assunto_id = (SELECT id FROM assunto WHERE id = assunto_id AND retirado_em IS NULL)`, com a coluna de fora qualificada (`bloco_planejado.assunto_id`). Em `emAndamento`, a condição `a.retirado_em IS NULL` fica no `ON`; no `WHERE` esconderia o bloco.

Assunto guardado só por um bloco em andamento desfeito sai no próximo salvamento do edital: segue a regra do item sem registros.

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: todos passam
- `npm run typecheck` -- expected: sem erros
- `npm run test:e2e` -- expected: todos passam

## Auto Run Result

Status: built

**Resumo:** excluir do edital um assunto, tópico ou matéria com registros agora salva sem erro. O que tem vínculo fica guardado como retirado (esquema 5) e fora das telas e do ciclo; o resto é apagado. Salvar com o id antigo devolve o item e os registros. Nenhuma tela mudou.

**Arquivos:**
- `app/server/db/schema.sql`, `app/server/db/open.ts` — `retirado_em` em matéria, assunto e tópico, e a migração 4 → 5.
- `app/server/db/schema-v4.fixture.sql` — esquema 4 congelado, só para testes.
- `app/server/cadastro.ts` — leitura sem os retirados e `tirarAusentes` no salvamento.
- `app/server/ciclo.ts`, `app/server/proximo.ts` — bloco de assunto retirado tratado como bloco sem assunto.
- `app/server/excluir.test.ts`, `app/server/ciclo.test.ts` — testes da história e das migrações.
- `app/e2e/cadastro.spec.ts`, `app/e2e/app.ts`, `app/e2e/proximo.spec.ts` — três casos novos; `consultar` compartilhada.
- `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md` — contrato atualizado.
- História 4.2 — uma nota.

**Revisão:** 24 achados. Corrigidos: 1 medium (teste) e 6 low (1 teste, o resto em comentário e documento). Adiados: 0. Rejeitados: 17, com o motivo no Review Triage Log.

**Nova revisão recomendada:** não. Nenhum achado high e um só medium, resolvido com teste; o código de produção não mudou depois da revisão.

**Verificação** (em `app/`, depois das correções): `npm run typecheck` sem erros; `npm test` 146 de 146; `npm run test:e2e` 46 de 46.

**Riscos:** depois de aberto por esta versão, o banco passa ao esquema 5 e a `main` atual o recusa. Uma aba aberta antes da exclusão, ao salvar o edital, devolve o item (D25).
