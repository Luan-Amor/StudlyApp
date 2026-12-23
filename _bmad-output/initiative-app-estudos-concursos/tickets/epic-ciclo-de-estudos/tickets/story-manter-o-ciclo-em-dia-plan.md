---
title: 'Manter o ciclo em dia'
type: feature
ticket: '2'
created: '2026-12-23'
status: built
baseline_revision: '28dc231edc6d63b6df762dbfb537e1a09a4c8186'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, INV-2, INV-9

**Problem:** O ciclo gravado na conclusão fica parado: envelhece quando o usuário falta, ignora edições do cadastro e não tem sucessor.

**Approach:** Ao abrir "Meu ciclo" e ao salvar o cadastro, o app põe o ciclo em dia: replaneja o atraso na mesma sequência, refaz os pendentes depois de uma edição e gera o ciclo seguinte pela prioridade atualizada.

## Boundaries & Constraints

**Always:**
- INV-2: acerto limpo só conta resposta certa sem consulta e com certeza, em questões novas.
- INV-9: bloco não feito continua na sequência; nenhum bloco some ou se repete por atraso.
- Blocos `feito` e `em_andamento` não mudam em campo algum ao replanejar, refazer ou gerar.
- Salvar o cadastro e refazer o ciclo é uma transação só. Edição recusada não toca no ciclo.
- Ao refazer, os blocos feitos ou em andamento do ciclo atual contam na rotação da matéria.
- Acerto novo só vale no ciclo seguinte: refazer por edição usa os registros que existiam quando o ciclo foi gerado.
- Mudar só a data da prova replaneja os dias, na mesma sequência.
- A migração do banco só acrescenta; `schema.sql` e `decisao-tecnologia-e-dados.md` mudam juntos.
- Decisão (usuário, 2026-12-23): SE o ciclo só tiver blocos da base, ENTÃO o app deve gerar o ciclo seguinte quando todos os blocos dele estiverem feitos.
- Decisão (usuário, 2026-12-23): O app deve dar a cada específica no máximo 10 blocos por ciclo, ou a razão entre o maior e o menor peso das específicas, se ela passar de 10.
- Decisão (usuário, 2026-12-23): Na divisão dos blocos da base, o app deve contar no máximo 90% de acerto limpo por matéria.
- Decisão (usuário, 2026-12-23): QUANDO o usuário excluir uma matéria, o app deve retirar também os blocos feitos ou em andamento dela. É a única exceção à regra de não mudar esses blocos.

**Never:**
- Mudar as regras de montagem da história 2.1 ou os registros de bloco.
- Marcar bloco em andamento ou feito pela tela (épicos 3 e 4): os testes gravam direto no banco.
- Acumular a base de dias perdidos; cenários de recuperação de atraso (v1.1).

## I/O & Edge-Case Matrix

Edital de teste da história 2.1: base Português 20 e Raciocínio Lógico 10; específicas Constitucional 40, Administrativo 20 e Informática 10. 1 h por dia, salvo indicação.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-19, INV-9 | Atraso | Três dias sem estudar; aberto no quarto | Mesma sequência em cada faixa, a partir de hoje | — |
| E02-REQ-19 | Sem acúmulo | Mesmo caso, hoje com 4 h | Só 2 blocos da base hoje | — |
| E02-REQ-19 | Base acaba antes | Base feita, específicas atrasadas | A base continua o rodízio até a última específica | — |
| E02-REQ-19 | Parte do dia feita | Um dos blocos de hoje feito; pendentes replanejados | Hoje recebe só o tempo que sobra em cada faixa | — |
| E02-REQ-20 | Novo dia | Específica de 56 min vai para dia de 1 h | 42 min, 14 questões; leitura, se havia, 14 min | — |
| E02-REQ-21, 22 | Peso | Um feito e um em andamento; Informática de 10 para 40 | Os dois iguais; mais blocos pendentes de Informática | — |
| E02-REQ-21 | Salvar sem mudar | Aba salva igual, com registros novos | Mesma sequência pendente | — |
| E02-REQ-21 | Exclusão | Administrativo excluído | Nenhum bloco dele, em estado algum | — |
| E02-REQ-21 | Passa a caber | Ciclo só da base; limites aumentados | Específicas entram; o aviso some | — |
| E02-REQ-21 | Recusa | Peso 0 | "Meu ciclo" igual ao de antes | Motivo na lista de faltas |
| E02-REQ-23 | Fim | Todas as específicas feitas, base pendente | Ciclo seguinte; a base pendente vem primeiro | — |
| E02-REQ-24, INV-2 | Prioridade | Mesmo peso; A 9/10 com 6 chutes; B 5/10 | A 30%, B 50%; A antes de B no ciclo seguinte | — |
| E02-REQ-24 | Acerto total | Específica com 100% | Um bloco dela no ciclo seguinte | — |
| E02-REQ-23 | Fim, só base | Ciclo só da base: falta um bloco; depois, nenhum | Continua o mesmo; depois, ciclo seguinte | — |
| E02-REQ-24 | Teto | Informática com 98%, Constitucional com 0% | Constitucional recebe 10 blocos, não 200 | — |
| E02-REQ-24 | Base com 100% | Português com 100%, Raciocínio Lógico com 0% | Prioridades 2 e 10: Português continua no rodízio | — |
| E02-REQ-25 | No meio | Registro novo; dia vira | Sequência pendente igual | — |
| E02-REQ-26 | Prova passada | Prova ontem | Pede nova data, sem blocos; ao salvar, a sequência continua de hoje | Data recusada: motivo ao lado |
| E02-REQ-26 | Último dia | Prova em dois dias | Nada depois da prova; o dia da prova pode ter blocos | Se nada couber, a tela diz isso |

</frozen-after-approval>

## Code Map

- `app/shared/ciclo.ts` -- `montarCiclo` junta sequência e distribuição por dia; separar as duas. Reusar `dividirDia`, `dividirBlocos`, `especificasNaoCabem`, `somarDias`, `rodizio`. `vezes` divide pela menor prioridade > 0. `escolhedorDeAssunto` guarda o uso só em memória.
- `app/server/ciclo.ts` -- `garantirCiclo` só monta sem bloco algum: trocar. `materiasDe` passa `prioridade = peso` e lê o acerto por assunto. `lerCiclo` só lê, e tira o aviso das faixas gravadas.
- `app/server/cadastro.ts` -- `salvarEdital` (transação própria), `salvarProva` (sem transação), `salvarSemana` e `concluir` (chamam `garantirCiclo`). `transacao` não aninha. Rascunho pode deixar o cadastro incompleto.
- `app/server/index.ts` -- `GET /api/ciclo` chama `lerCiclo` sem data.
- `app/server/db/open.ts` -- `SCHEMA_VERSION` 2 e `MIGRACOES`. `bloco_planejado` não diz a que ciclo pertence. Excluir matéria apaga seus blocos (`CASCADE`).
- `app/web/src/MeuCiclo.tsx`, `App.tsx` -- o caso `faltamLimites` é o modelo para pedir a data: `salvarAba` e `irFalta` tratam a vista `ciclo` como aba Semana-tipo. Reusar `Data.tsx`.
- Testes da 2.1 que afirmam "salvar de novo não refaz" (`server/ciclo.test.ts:96`, `:189`), versão 2 do esquema e 4 blocos de Constitucional com registros mudam por decisão desta história. Não afrouxar os demais.

## Tasks & Acceptance

**Execution:**
- [x] `app/server/db/schema.sql`, `open.ts` -- versão 3: tabela `ciclo` (`id`, `registro_ate`) e `bloco_planejado.ciclo_id`; blocos da v2 vão para um ciclo inicial -- saber o que é do ciclo atual e quais registros ele viu.
- [x] `app/shared/ciclo.ts` + teste -- sequência por faixa que considera o já feito, e distribuição por dia com tempo já usado e data da prova -- regras puras, cobertas sem banco.
- [x] `app/server/ciclo.ts` + teste -- `atualizarCiclo` (atraso, fim e ciclo seguinte), `refazerCiclo` (edição), prioridade pelo acerto limpo da matéria, `provaPassada` em `Ciclo`.
- [x] `app/server/cadastro.ts`, `index.ts` + testes -- chamar os dois nas gravações e no `GET /api/ciclo`, na mesma transação.
- [x] `app/web/src/MeuCiclo.tsx`, `App.tsx` -- pedir a nova data em "Meu ciclo"; avisar quando nada cabe até a prova.
- [x] `app/server/ciclo.test.ts` -- simular 30 dias com faltas alternadas: nenhum bloco some nem se repete fora da sequência.
- [x] `app/e2e/ciclo.spec.ts` -- atraso, peso alterado, exclusão, peso 0 e prova passada pela tela.
- [x] `decisao-tecnologia-e-dados.md`, `EXPERIENCE.md`, `README.md` -- modelo v3, estados novos de "Meu ciclo" e textos.

**Acceptance Criteria:**
- E02-REQ-19: QUANDO "Meu ciclo" for aberto duas vezes no mesmo dia, o app deve mostrar os mesmos blocos.
- E02-REQ-21: SE refazer o ciclo falhar, ENTÃO o app deve manter o cadastro e o ciclo anteriores.
- E02-REQ-22: QUANDO um banco v2 for aberto, o app deve manter cadastro e blocos iguais.

## Implementation Notes

- 2026-12-23: implementado e revisado na mesma sessão, sem subagentes (o usuário não os autorizou).
- `refazerCiclo` compara o que o ciclo lê do cadastro antes e depois: salvar igual, ou só renomear, não regrava os pendentes. Sem isso, a base herdada do ciclo anterior mudaria de ordem.
- O aviso "específicas não couberam" sai do cadastro atual, porque toda edição agora refaz o ciclo.
- `transacao` foi de `cadastro.ts` para `db/open.ts`, para a rota do ciclo usar também.
- Verificação final: typecheck sem erros; 72 testes de servidor e regras; 22 e2e (4 em paralelo). Cópia do banco real migrada com as tabelas iguais e o original intacto.

## Plan Change Log

## Review Triage Log

**2026-12-23, passe 1 (quick, feito pela própria sessão, sem revisor independente):** high 0, medium 1, low 1, false 0, maybe-false 0. `lenses_ran` fica vazio porque nenhum revisor separado foi lançado.

| Achado | Veredito | Rota | Evidência |
|---|---|---|---|
| Excluir um assunto deixa nulo o `assunto_id` dos blocos feitos dele | medium | defer | Vem do `ON DELETE SET NULL` da história 1.1; a regra de exclusão é dos épicos 4 e 6. |
| Na edição, clicar em "Salvar edital" logo após digitar peso inválido pode não salvar nem avisar | low | defer | O texto do erro surge ao sair do campo e empurra o botão. Já existia; visto no e2e. |

## Design Notes

- **Teto:** dividir pelo maior entre a menor prioridade > 0 e a maior prioridade ÷ teto. No 1º ciclo dá o mesmo que hoje.
- **Virada do dia:** não há relógio no servidor. O app compara as datas em cada leitura do ciclo; se não há pendente com `dia` anterior a hoje, não grava nada.
- **Refazer sem embaralhar:** gerar a sequência inteira com as contagens novas e tirar, por matéria, as primeiras N ocorrências já feitas. Sem mudança no cadastro, o resto sai idêntico.
- **Base:** continua o rodízio repetindo o crédito dos blocos já existentes no ciclo.
- **Assunto:** escolher por (vezes usado no ciclo, acerto limpo, ordem do edital). Num ciclo novo equivale à regra atual.
- **Tempo já usado hoje:** divide-se o dia entre as faixas e depois desconta-se de cada uma a duração dos blocos feitos ou em andamento com `dia` = hoje; sobra menor que 15 min não vira bloco.
- **Além da prova:** o bloco fica na sequência com `dia` nulo, fora da tela, e volta quando a data mudar.
- **`registro_ate`:** maior `registro_bloco.id` na geração do ciclo; não depende de relógio.
- **Base pendente no fim do ciclo:** passa para o ciclo novo, no começo da base.

## Verification

**Commands:**
- `cd app && npm test` -- expected: tudo passa, incluindo a matriz e os 30 dias
- `cd app && npm run typecheck` -- expected: sem erros
- `cd app && npm run test:e2e` -- expected: tudo passa

**Manual checks (if no CLI):**
- Copiar o banco real (com `-wal` e `-shm`) para pasta temporária, abrir a cópia e comparar cadastro e blocos com o original. Nunca abrir o original.

## Code Review

### 2026-12-23

**Code review complete.** 2 `decision-needed`, 14 `patch`, 2 `defer`, 12 rejected.

- [x] [Review][Patch] O rodízio da base recomeça a cada ciclo — Com ciclos curtos, só a primeira matéria da base aparece: em seis ciclos seguidos, Raciocínio Lógico não recebeu nenhum bloco. Corrigir muda a regra "o primeiro bloco do ciclo é da matéria de maior prioridade" (E02-REQ-13) para a base. Options: (a) continuar o rodízio da base de um ciclo para o outro; (b) recomeçar e esticar o ciclo até toda matéria da base aparecer. Recommended: (a) — mantém a proporção dos pesos sem alongar o ciclo. **Decisão (usuário, 2026-12-23): (a)**, continuar o rodízio da base entre ciclos.
- [x] [Review][Patch] O mesmo assunto repete em ciclos seguidos — Assunto estudado com 0% empata com assunto nunca visto, e o desempate é a ordem do edital (E02-REQ-14). Matéria com um bloco por ciclo fica presa no primeiro. Options: (a) no empate, primeiro o assunto nunca visto; (b) manter a ordem do edital e insistir no assunto até sair do 0%. Recommended: (a) — cobre o edital inteiro antes de repetir. **Decisão (usuário, 2026-12-23): (a)**, no empate, primeiro o assunto nunca visto.
- [x] [Review][Patch] Com a última específica em andamento, a base some ao editar ou acaba antes do fim do ciclo [app/shared/ciclo.ts:269]
- [x] [Review][Patch] Ciclo só da base pode nascer vazio e criar uma linha em `ciclo` a cada leitura [app/server/ciclo.ts:138]
- [x] [Review][Patch] Editar um ciclo só da base recomeça os 7 dias [app/shared/ciclo.ts:269]
- [x] [Review][Patch] Editar logo depois de terminar o ciclo estica o ciclo velho, com o acerto antigo [app/server/ciclo.ts:165]
- [x] [Review][Patch] "Meu ciclo" aberto depois da meia-noite continua com os blocos de ontem [app/web/src/App.tsx:421]
- [x] [Review][Patch] Falta teste: mudar os horários da semana-tipo refaz o ciclo [app/server/ciclo.ts:158]
- [x] [Review][Patch] Falta teste: trocar matéria entre base e específica refaz o ciclo [app/server/ciclo.ts:158]
- [x] [Review][Patch] Falta teste: incluir ou excluir assunto refaz o ciclo [app/server/ciclo.ts:158]
- [x] [Review][Patch] Falta teste: edição feita com a prova vencida vale depois da nova data [app/server/ciclo.ts:165]
- [x] [Review][Patch] Falta teste: o acerto limpo da base decide o ciclo seguinte no servidor [app/server/ciclo.ts:78]
- [x] [Review][Patch] Falta teste: a migração preenche `ciclo_id` e `registro_ate` com registros existentes [app/server/db/open.ts:17]
- [x] [Review][Patch] Falta teste: o aviso de que nada cabe até a prova aparece na tela [app/web/src/MeuCiclo.tsx:108]
- [x] [Review][Patch] O aviso de que nada cabe até a prova engana quando o dia já foi todo feito [app/web/src/MeuCiclo.tsx:108]
- [x] [Review][Patch] Abrir "Meu ciclo" falha se outro processo estiver gravando no banco [app/server/db/open.ts:42]
- [x] [Review][Defer] Excluir um assunto deixa sem assunto os blocos já feitos dele [app/server/db/schema.sql] — deferred: pré-existente (história 1.1); já anotado em deferred-work.md para os épicos 4 e 6
- [x] [Review][Defer] História 2.2 e épico 2 não registram as quatro decisões do plano [story-manter-o-ciclo-em-dia.md] — deferred: a correção edita arquivo de ticket; cabe à Sofia (PO)

Correções aplicadas em 2026-12-23, com teste para cada uma. Verificação: typecheck sem erros; 87 testes de servidor e regras; 24 e2e.

**Rejected**

- false: Matéria nova na base ganha vários blocos seguidos — é a regra aprovada: blocos feitos contam na rotação ao refazer.
- false: registro_ate depende de id que pode ser reaproveitado — nada no app apaga ou corrige registro hoje; vale lembrar no épico 4.
- false: Id de bloco reaproveitado após edição — nenhuma tela guarda ou envia id de bloco hoje; vale lembrar no épico 3.
- low: Sem aviso quando só parte do ciclo cabe até a prova — é o fim natural do plano; avisar seria função nova.
- low: Salvar a data não confirma nem move o foco — o ciclo aparece no lugar do pedido, como nos limites da 2.1.
- low: Data digitada e não salva continua no campo ao voltar — nada é gravado, e o botão Salvar data continua à vista.
- low: Banco v2 com edição antiga continua desatualizado — só atinge banco usado entre a 2.1 e a 2.2; o do usuário é v1 e vazio.
- false: Excluir matéria leva os blocos feitos — decisão do usuário no plano.
- false: Teto de 10 blocos e de 90% — decisões do usuário no plano.
- false: Regras da 2.1 alteradas — o 1º ciclo sem registros sai igual; com registros, vale E02-REQ-24.
- false: Bloco em andamento atrasado não aparece — E02-REQ-17 pede só os pendentes; a tela do bloco em andamento é do épico 3.
- false: e2e do peso 0 compara só nomes de matéria — o teste de servidor compara as linhas inteiras do banco.
