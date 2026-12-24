---
title: 'Rascunho de aba antiga apaga os pesos e a barra mostra null%'
type: bugfix
ticket: 3
created: '2026-12-24'
status: built
baseline_revision: '968db20b98c9173c702359a94fee3c696aa63a87'
route: full
route_source: auto
risk: medium
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/bug-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/research-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null/research-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/decisoes-autonomas.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E05-REQ-02, E05-REQ-09, E05-REQ-10, E05-REQ-13, E05-REQ-14, E05-REQ-16, E05-REQ-17, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23; INV-3, INV-5, INV-11

**Problem:** Uma aba esquecida no primeiro acesso ainda grava rascunho depois da conclusão, apaga pesos, prova e semana, e a barra vira "null%". Regras certas do épico podem quebrar sem que um teste falhe.

**Approach:** O servidor recusa o rascunho com o cadastro concluído; a tela avisa, mantém o digitado e oferece a tela inicial; a barra mostra o aviso de falha se faltar peso. Entram os testes de R2 e R5.

## Boundaries & Constraints

**Always:** INV-3, INV-5, INV-11. Textos exatos de "Telas e textos" do ticket. Decisões D44 a D48. Os números e casos da seção Verification do ticket são a referência de cada teste.

**Never:** mudar banco, esquema, a edição por "Editar cadastro", o primeiro acesso antes da conclusão ou a conta com todos os pesos; juntar a aba antiga com o gravado; ir sozinho à tela inicial; mudar produção por causa de R2 ou R5 (defeito achado: relatar); R3, R4 e R6 da retrospectiva, nem fixá-los em teste; mudar `playwright.config.ts`; dependência nova.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| BUG-01 a 04 (E05-REQ-21) | Rascunho após concluir | Cada seção, vazia ou com outros erros | Banco igual | 422, `erros` só com o texto da conclusão |
| BUG-05, 06 | Malformado; `modo: 'aba'` | Lista trocada por texto, id repetido, limites com uma posição | — / 200 | 400 |
| BUG-07 a 10 (E05-REQ-22) | Mudança na aba antiga | Passos 1, 2 e 3; troca de passo; "Não consegui salvar." à vista | Um só aviso novo; digitado e foco ficam; barra em 37% | — |
| BUG-11 | "Concluir cadastro" com o aviso, ou com a mudança em envio e recusada | Com e sem faltas | Foco no aviso; nenhum pedido de conclusão | — |
| BUG-12 a 14 | "Ir para a tela inicial" | Leitura boa; leitura falhando; recusa atrasada chegando já em "Editar cadastro" | Tela inicial e edição com o gravado, sem avisos | "Não consegui abrir seu cadastro" |
| BUG-15 | Aba sem mudança | Completa; com faltas | Tela inicial; "Falta isto para concluir" | — |
| BUG-26 | Mudança durante o próprio "Concluir cadastro" | Inclusive no campo com foco | Passo 3, digitado mantido, foco no aviso | Outra falha: "Não consegui salvar." |
| BUG-16 a 18 (E05-REQ-23) | Concluído, sem matéria ou com peso faltando | 0, 1 e todos os tópicos fechados | 200 `{"porcento":null}`; barra com o aviso de falha | — |
| BUG-19, 20 | Pesos salvos; não concluído | 30 e 10; sem pesos | 25% sem recarregar; 0% | — |
| BUG-21, 22 (E05-REQ-02) | Tópico novo | "O assunto todo"; id de outro tópico | 37, 60, 45 ou 0; 37, 0, 0; 75, 37 | — |
| BUG-23 | "Regras já certas" do ticket | Cada linha da tabela | O valor da tabela | — |

</intent-contract>

## Code Map

Caminhos em `app/`. O desenho da pesquisa foi conferido contra o código neste commit.

- `shared/cadastro.ts:150` -- constantes de texto; entra `JA_CONCLUIDO`, usada pelo servidor e pela tela.
- `server/cadastro.ts` -- `salvarEdital` (recusar entre o `forEach` e `if (modo === 'aba')`), `salvarProva` (depois de `const data`), `salvarSemana` (depois de `lerLimites`): assim o malformado, inclusive id repetido, continua 400. `lerCadastro(db).concluido` já existe.
- `shared/entregas.ts` -- `EditalFechado.porcento` e `porcentoFechado`. `server/entregas.ts:32` já dá 0 sem conclusão.
- `web/src/Barra.tsx` -- `buscar`; o nulo vira `'falha'`, o que já refaz a busca no pedido seguinte.
- `web/src/App.tsx` -- `fila`, `limparAvisos`, `concluirCadastro`, `avisos`, `abrir`, `focar`; `modo.current` diz a tela atual.
- `web/src/api.ts` (`Fila`) -- não mudar. `falhas` se esvazia se o usuário desfaz a mudança: o aviso novo não pode depender dela.
- Testes: ajudantes e lugar de cada um na pesquisa, "Onde pôr cada teste", e as "Armadilhas" dela (ler antes de escrever os e2e). Sessão de revisão na tela: `e2e/caderno.spec.ts:102`.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/cadastro.ts`, `app/server/cadastro.ts` -- constante e recusa nas três seções
- [x] `app/shared/entregas.ts`, `app/web/src/Barra.tsx` -- nulo com o edital vazio ou qualquer peso nulo, antes dos atalhos de 0 e 100; `?? 'falha'` na barra
- [x] `app/web/src/App.tsx` -- sinal, aviso, saída e as duas esperas de "Concluir cadastro" (Design Notes)
- [x] `app/server/cadastro.test.ts`, `app/server/entregas.test.ts` -- casos "Teste automático" e "Teste negativo" do ticket
- [x] `app/e2e/cadastro.spec.ts`, `app/e2e/barra.spec.ts`, `app/e2e/entregas.spec.ts` -- casos "Teste e2e" do ticket; mais a recusa atrasada em "Editar cadastro"; mais, em BUG-26, outra falha durante a espera
- [x] Prova de BUG-24 -- rodar os testes novos sem a correção (só produção revertida, em cópia ou com `git stash` dos arquivos de produção) e, depois, quebrar uma por vez cada regra de "Regras já certas", BUG-21 e BUG-22; registrar em Implementation Notes uma linha por quebra, com o teste que falhou

**Acceptance Criteria:**
- BUG-24: QUANDO os testes novos rodarem sem a correção, os de BUG-01 a 04, 07 a 14, 16 a 18 e 26 devem falhar.
- BUG-23: SE uma regra da tabela for quebrada, ENTÃO pelo menos um teste deve falhar.
- INV-11: ENQUANTO qualquer destes avisos estiver na tela, a barra deve continuar no topo.

## Implementation Notes

- R2 e R5 não mostraram defeito: nenhuma mudança de produção por causa deles.
- "Mudar o nome" na aba antiga foi testado com a barra já em 37%: o teste volta à janela depois da conclusão por fora, como na reprodução do ticket. O rascunho de prova e o de semana não fazem a barra buscar de novo, como antes.

**Prova de BUG-24, em cópia fora do repositório.** Sem a correção (`server/cadastro.ts`, `shared/entregas.ts`, `App.tsx` e `Barra.tsx` de `968db20`; só a constante de texto ficou, porque os testes a importam):

- `npm test` (os dois arquivos mudados): falham 2, o de BUG-01 a 04 (E05-REQ-21) e o de BUG-16 a 18 (E05-REQ-23). Os de BUG-05 e de BUG-20 a 23 passam.
- e2e (os três arquivos mudados): falham 16, os 15 de `cadastro.spec.ts` que dependem do aviso (BUG-07 a 14, 26 e a segunda parte de BUG-15) e o de BUG-16/19 em `barra.spec.ts`. Os de R5 e o de BUG-15 com a aba completa passam.

**Regras quebradas uma por vez; em todas, um teste falhou** (S = `server/entregas.test.ts`; E = `e2e/entregas.spec.ts`; B = `e2e/barra.spec.ts`; C = `e2e/cadastro.spec.ts`):

| Quebra | Teste que falhou |
| --- | --- |
| REQ-14: acerto dos retirados zerado | S "retirar o assunto leva o acerto para "retirados"…" |
| REQ-14: total sem os retirados | S o mesmo |
| REQ-13/14: acerto do tópico retirado some da matéria | S o mesmo |
| REQ-14: linha dos retirados some da tela | E "o acerto do que saiu do edital fica na linha…" |
| REQ-20: primeiro registro ignora leitura | S "o primeiro registro pode ser só de leitura…" |
| REQ-20: primeiro registro ignora item retirado | S o mesmo |
| REQ-14: 29 em 100 com erro de fração | S "textos" |
| REQ-17: limite zero vira "sem previsão" | S "dia com limite zero tem previsto zero…" |
| REQ-17: texto com "de 0" | S o mesmo |
| REQ-17: dia de limite zero fora do feito da semana | S o mesmo |
| REQ-19: dia em UTC na rota | S "a semana é a do relógio deste computador…" |
| REQ-16: "Tentar de novo" volta à semana atual | E "se a troca de semana falhar…" |
| REQ-20: resposta velha não é descartada | E "a resposta atrasada de uma troca de semana…" |
| REQ-13: o painel não busca depois do registro | E "o registro que termina de salvar com o painel aberto…" |
| REQ-02: a revisão não fecha tópico | B "a revisão, com "O assunto todo" pré-escolhido…" |
| REQ-02: "O assunto todo" não vem pré-escolhido | B o mesmo |
| BUG-21: nulo ignorado em tópico sem registro próprio | S "o tópico criado depois herda…" |
| BUG-21: só o registro bom é herdado | S "herda também o registro ruim…" |
| BUG-22: registro de outro tópico é herdado | S "o tópico novo não herda…" |
| BUG-20: conta sem conclusão | S "0% enquanto o cadastro não está concluído…" |
| BUG-12: recusa atrasada sem conferir a tela (aviso; e, à parte, falha) | C "recusa que chega depois da saída…" |
| BUG-26: não sai do campo com foco | C "mudança durante o "Concluir cadastro", no campo ainda com foco…" |
| BUG-26: resposta atrasada tira da edição | C "a resposta atrasada do "Concluir cadastro"…" |

- Correções da revisão: a lista de faltas some com o aviso na tela, e a resposta de "Concluir cadastro" confere o aviso antes de tudo. Quatro e2e novos; sem `avisou()` ou sem `saiu()` no `catch`, e sem `avisou()` depois da resposta, o teste de cada um falha.

## Plan Change Log

## Review Triage Log

### 2026-12-24 — Review pass
- verdicts: 27 findings — high 0, medium 4, low 18, false 5, maybe-false 0
- findings (alinhamento com a intenção):
  - `[low]` `[reject]` A matriz de BUG-17 roda na função, e a rota só em uma combinação — a rota só repassa a função (`sendJson(res, 200, editalFechado(db))`).
  - `[low]` `[reject]` Na tela, BUG-16 cobre só todos os pesos nulos — os três casos chegam à barra como o mesmo nulo.
  - `[false]` `[reject]` Soma zero com pesos zero ainda daria `NaN` — peso 0 é recusado nas duas gravações (`pesoErro`), e o ticket fala de peso faltando.
  - `[low]` `[reject]` BUG-26 fica no passo aberto, não força o passo 3 — só difere se o usuário trocar de passo durante o pedido; ali a tela mantém o que ele acabou de mudar.
  - `[false]` `[reject]` REQ-13 prende o pedido, não a resposta — com o registro já gravado, o painel abriria com o bloco contado e o teste não provaria nada.
  - `[false]` `[reject]` "Semana anterior" duas vezes não distingue a resposta velha — o mesmo teste traz também a sequência que distingue.
  - `[low]` `[reject]` "29%" e "40 min" são testados na função de texto — o ticket pede "Teste automático", e a tela usa essas funções.
  - `[false]` `[reject]` BUG-06 sem teste novo — o ticket aponta os testes já existentes, que passaram.
  - `[false]` `[reject]` Execuções de BUG-23 e BUG-24 fora do diff — estão em Implementation Notes.
- findings (blind-hunter):
  - `[medium]` `[patch]` "Falta isto para concluir" continua ao lado do aviso — confirmado; a lista some enquanto o aviso está na tela.
  - `[medium]` `[patch]` O teste desse caso não acusa — `soOAviso` confere também a ausência da lista.
  - `[low]` `[patch]` `!r.ok` da conclusão não confere o aviso — agora confere logo depois da resposta; e2e novo.
  - `[low]` `[reject]` Aviso pode ficar fora da vista em edital longo — a D45 manda usar o lugar de "Não consegui salvar.", que já é assim.
  - `[low]` `[reject]` A tela reconhece a recusa pelo texto — constante única, e a tela vem do mesmo servidor; um campo a mais mudaria a resposta sem ganho no uso.
  - `[low]` `[reject]` Com peso faltando, a barra busca a cada pedido — consulta local e barata; separar os dois casos acrescenta estado.
  - `[low]` `[reject]` `recusarRascunho` lê o cadastro inteiro — banco local pequeno, já relido a cada gravação.
  - `[low]` `[patch]` `catch` sem teste de resposta perdida — dois e2e novos; cada um falha sem a sua guarda.
  - `[low]` `[reject]` BUG-26 só com o limite — nome, peso e data passam pela mesma fila e pela mesma espera, já testadas nos passos 1 e 2.
  - `[low]` `[reject]` O teste de 400 não compara o banco — o erro é lançado antes de qualquer escrita.
  - `[low]` `[reject]` Esperas fixas de 200 ms — vêm depois da resposta observada, e as quebras foram acusadas.
  - `[low]` `[reject]` Ajudante de resposta presa repetido — só testes; juntar muda três arquivos sem mudar resultado.
- findings (edge-case-hunter):
  - `[low]` `[reject]` Faixa preenchida e não adicionada durante a conclusão se perde — a D48 a deixa de fora por escrito.
  - `[low]` `[reject]` Valor inválido digitado durante a conclusão se perde — idem.
  - `[medium]` `[patch]` Lista de faltas e aviso juntos — mesma causa e mesma correção do primeiro achado do blind-hunter.
- findings (verification-gap):
  - `[medium]` `[patch]` Nenhum teste de 422 por outro motivo no primeiro acesso — e2e novo.
  - `[low]` `[patch]` Falha atrasada da conclusão sem teste — os dois e2e do `catch`, acima.
  - `[low]` `[patch]` Comentário de `pronto` em `server/ciclo.ts` com motivo vencido — comentário corrigido.

## Design Notes

Tela, tudo em `App.tsx`:

- Sinal próprio em estado **e** referência (`concluirCadastro` tem closures velhas). Quem o liga é a função de envio da fila, ao ver `JA_CONCLUIDO` em `r.erros`, antes de lançar como hoje, e só com `modo.current === 'onboarding'`. A mesma condição vale para o `setFalhaSalvar` da fila: sem ela, uma recusa que chega depois da saída mostraria "Não consegui salvar." em "Editar cadastro". `limparAvisos` desliga os dois; `ir` não.
- As três ramificações da fila repetem `if (!r.ok) throw`: consolidar num ajudante, porque a regra nova valeria três vezes.
- Aviso: primeiro em `avisos`, com `className="gaps" role="alert" tabIndex={-1}` e `id` para `focar`; "Não consegui salvar." só sem ele.
- Saída: `limparAvisos()`, tocados e formulário vazios, `void abrir()`. Não esperar `ocioso()`: com o servidor preso a tela não sairia.

`concluirCadastro`:

```
refazerConcluir = false
sinal? focar(aviso); sair            // antes de adicionarFaixa e de faltas
... como hoje até ocioso(); sinal? focar(aviso); sair
r = api.concluir()
saiu do primeiro acesso? sair        // resposta retida não tira o usuário da tela para onde foi
!r.ok: como hoje
campo com foco (input): blur()       // grava o valor válido pelo onBlur que já existe
await ocioso()
saiu do primeiro acesso? sair
sinal? focar(aviso); sair
falhas? refazerConcluir = true; "Não consegui salvar."; devolver o foco ao campo; sair
abrir a tela inicial, como hoje
catch: saiu? sair; sinal? focar(aviso); senão como hoje
```

"Semana anterior" duas vezes pede a mesma semana e não prova o descarte da resposta velha. Teste também: voltar uma semana; reter o próximo "Semana anterior"; "Próxima semana"; soltar; fica na semana pedida por último.

## Verification

**Commands:**
- `cd app && npm run typecheck && npm test` -- expected: tudo passa
- `cd app && npx vite build && npx playwright test --workers=4` -- expected: tudo passa. Durante o trabalho, só os arquivos mudados; nunca dois Playwright ao mesmo tempo, nem build durante os e2e. Falha só com workers paralelos: repetir isolado e relatar, sem afrouxar

## Auto Run Result

Status: built

- **Resumo:** com o cadastro concluído, o servidor recusa o rascunho das três seções; a aba antiga avisa, mantém o digitado e oferece a tela inicial; a barra mostra o aviso de falha se faltar matéria ou peso. Entraram os testes de R2 e R5, sem mudança de produção por causa deles.
- **Arquivos (em `app/`):**
  - `shared/cadastro.ts`, `server/cadastro.ts` — texto único e recusa
  - `shared/entregas.ts`, `web/src/Barra.tsx` — nulo sem matéria ou peso, tratado como falha
  - `web/src/App.tsx` — aviso, saída e esperas de "Concluir cadastro"
  - `server/ciclo.ts` — só um comentário
  - `server/cadastro.test.ts`, `server/entregas.test.ts`, `e2e/cadastro.spec.ts`, `e2e/barra.spec.ts`, `e2e/entregas.spec.ts` — testes
- **Revisão (thorough, 4 lentes):** 27 achados. Corrigidas 5 causas: 2 médias (lista de faltas ao lado do aviso; 422 por outro motivo sem teste) e 3 baixas. Nada adiado. Os recusados, com o motivo de cada um, estão em Review Triage Log.
- **Nova revisão recomendada:** não. Houve duas correções médias, mas cada uma é de uma condição ou só de teste, tem e2e próprio e não deixou risco sem verificação.
- **Verificação:**
  - `npm run typecheck` — sem erros
  - `npm test` — 256 de 256
  - `npx vite build && npx playwright test --workers=4` — 174 de 174, com o código de produção final; depois entrou mais um e2e (conclusão recusada com o aviso à vista; falha sem a guarda), e `e2e/cadastro.spec.ts` passou inteiro, 36 de 36
  - BUG-23 e BUG-24 — execuções em Implementation Notes, feitas antes das correções da revisão
- **Riscos restantes:** a tela reconhece a recusa pelo texto da constante compartilhada. O aviso não foi conferido por captura de tela; usa o quadro que já existe.
