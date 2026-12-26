---
title: 'Linha solta, item 1 e número de "Título" na leitura de matérias numeradas'
type: bugfix
ticket: 5
created: '2026-12-26'
status: built
baseline_revision: '815269a3202626905eec03e02bf4dbf451041460'
route: 'oneshot'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: true
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: []
deferred:
  - summary: >-
      Linha entre parênteses entre o título em minúsculas e as matérias numeradas impede a D252.
    evidence: |-
      Rodado: "Conteúdo Programático:", "(comum a todos)" e "1. Língua Portuguesa: …" dão uma matéria só. Igual a antes desta correção.
    location: >-
      app/shared/importar.ts (lerTitulo, lerNumerada)
    severity: low
  - summary: >-
      Linha solta em minúsculas vai para "Fora" com as numeradas de baixo, se estas não podem ser matérias.
    evidence: |-
      Rodado: "1. Língua Portuguesa: 1. Crase.", "Comunicação", "1. Português: variação." e "2. Redação: Coesão.": as três últimas vão para "Fora", à vista. Antes, "Comunicação" ficava e a primeira ia para "Fora".
    location: >-
      app/shared/importar.ts (lerTitulo, lerNumerada)
    severity: low
  - summary: >-
      "1. Conhecimentos Específicos" logo abaixo de "2. Informática:" vira título, e Informática vai para "Fora".
    evidence: |-
      Rodado; igual a antes desta correção.
    location: >-
      app/shared/importar.ts (lerTitulo, lerNumerada)
    severity: low
---

<intent-contract>

## Intent

**Traces:** E08-REQ-02, E08-REQ-03, E08-REQ-12 (BUG-01 a BUG-09 do ticket)

**Problem:** Textos com matérias numeradas em minúsculas são lidos errado por causa de uma linha solta, do item 1 ou do número de "Título", e subitens de um assunto só com símbolos somem sem ir para "Fora" (R3 a R9 da retrospectiva).

**Approach:** Em `app/shared/importar.ts`, estreitar ou tirar as exceções da segunda leitura como mandam as D252 a D256 e D261, ao pé da letra. O contrato são os 5 trechos e os 127 casos; a tabela "Um teste por condição" do ticket entra em `app/shared/importar.test.ts`. Nenhuma regra nova para formato raro: vira adiado. Só mudam os testes que o ticket autoriza. Nada em tela, servidor, banco, API, `lembrete.ts` ou `e2e/app.ts`. A leitura continua pura e sem custo quadrático, e os 12 editais dão as mesmas matérias, na mesma ordem.

</intent-contract>

## Implementation Notes

- Rota direta: cerca de 40 linhas de código e 25 de teste, em um arquivo de cada.
- Antes da mudança, em 815269a, falham em `importar.test.ts` exatamente os 12 testes esperados.
- Causa do teste de textos sorteados: o R7. O sorteio inclui as entradas do contrato, e com o caso 127 passou a sortear "...: reticências; supressão." no meio de outra matéria. `Assuntos.juntar` descarta o assunto sem nome com os subitens dentro. A D256 resolve no código; teste e semente não mudam.
- Passos: tirar as condições da D261; D254 e D255 em `lerNumerada` e `lerTitulo`; D252 em `lerTitulo`, com a segunda leitura liberada; D253 em uma função usada pela matéria e pela conta; D256 em `Assuntos.juntar`.

**Depois da revisão**
- Decisões novas: D265 e D266 (estreitam a D253: só "Título" pede o número; sai a exceção de título de seção) e D267 (a D255 vale com qualquer matéria já aberta no texto). A D266 veio do `epico-decisor`. O texto do ticket (BUG-02 e nota da D253) ainda diz "Título", "nº" ou "Lei".
- `TRAZ_ITEM_UM` aceita "01": sem a guarda que a D261 tirou, o item "01." recomeçava a conta das matérias.
- 12 editais, 815269a contra o código final, em duas extrações, inteiros e em dois recortes: 52 leituras iguais, matérias, ordem e "Fora".
- CPU em 300.000 caracteres, com a máquina livre (ms, antes → depois; metade do texto): `modUm` 838 → 827 (391), o maior; `modNomes` 739 → 692 (343); `marcadores` 500 → 550 (259); `numVariado` 215 → 221 (104); `materias` 410 → 394 (181). Os outros 16 textos também ficam perto de antes.
- Sorteio de combinações de linhas, antes contra depois: as perdas novas achadas foram as corrigidas acima. O que resta segue a letra das D252 a D256.
- Sorteio de perda calada, com nomes só de símbolos: de 30 perdas para 3, todas de subitem que é só um número de até 3 algarismos.

**Mutações** (retirada de uma condição por vez, em cópia; todas reprovam ao menos um caso ou teste):
- D246 e D261: o 1 recomeça a conta (caso 112); o 1 só sem matéria aberta (69); numeração própria (89) e só com matéria aberta (105); número sozinho na linha, linha terminada em preposição e minúscula depois do número (testes D246 e D238); título de seção sem número (D246) e numerado (D232); conta antes da observação (105); número da última matéria (88) e da conta (87); título pendente conta como matéria (122); recomeço (107), só com o 1, sem autorizada antes e com nome que autoriza (D246); item "01" (D238/D261).
- D247, D255 e D267: segunda leitura, estilo, um nível e só o nome (testes D247); matéria já aberta (123); de qualquer lugar do texto (D267).
- D252: sem conteúdo na linha (teste D252); não autoriza (116); numeradas embaixo (117); só na segunda leitura (118); origem (113).
- D253 e D266: na matéria (119); na conta (120); só "Título" (120); número sem ponto (teste D253).
- Uma troca, e não retirada, passa sem reprovar: `temAutorizada` contar qualquer matéria de nome que autoriza, e não só as achadas por módulo ou número. Não achei texto comum em que o resultado mude; reaproveita uma variável que já existia, sem condição própria.
- D254: caso 122. D256: caso 127, e o retorno, no teste "…e a matéria que só tem esse item".

## Plan Change Log

## Review Triage Log

### 2026-12-26 — Review pass
- verdicts: 33 findings — high 0, medium 8, low 21, false 4, maybe-false 0
- findings (IA = intent-alignment, VG = verification-gap, BH = blind-hunter, EC = edge-case-hunter, SO = sonda minha):
  - `[false]` `[reject]` IA1 expectativa na tela, testes na função — a tela não muda, e o próprio ticket dá a função como meio de verificação
  - `[false]` `[reject]` IA2 D265 se afasta da letra da D253 — é decisão registrada, que corrige regressão; depois, D266
  - `[low]` `[patch]` IA3 exceção de título mais larga que a D253 — a exceção saiu (D266)
  - `[medium]` `[patch]` IA4 BUG-04 no sentido de "qualquer matéria antes" não atendido — mesma causa do BH1; D267
  - `[false]` `[reject]` IA5 a leitura cresce no total — as adições são as das D252 a D256; a revisão tirou a segunda lista e a exceção de seção
  - `[low]` `[patch]` IA6 mutações e comparação dos 12 editais ausentes do plano — registradas acima
  - `[low]` `[patch]` IA7 "Todos os cargos" sem `resolved` — marcado
  - `[false]` `[reject]` IA8 casos 113 a 127 fora do diff — já estavam no contrato
  - `[medium]` `[patch]` VG1 o retorno da D256 sem teste — teste acrescentado; sem o retorno, a matéria apareceria também em "Fora"
  - `[low]` `[patch]` VG2 `resolved` em `deferred-work.md` — marcado
  - `[low]` `[patch]` VG3 resultados no plano — registrados
  - `[medium]` `[patch]` BH1 "Conhecimentos Específicos" numerado abaixo de título de cargo perde a matéria — rodado, regressão; D267, com teste
  - `[medium]` `[patch]` BH2 "cargo N" pede número — rodado, regressão; D266
  - `[medium]` `[patch]` BH3 "lei", "artigo", "item" no fim de conteúdo comum — rodado, as matérias seguintes sumiam dentro da primeira; D266, com teste
  - `[low]` `[reject]` BH4 "Gramática" acima de "1. Português: …" vai para "Fora" — limite já aceito na D252 ("Comunicação")
  - `[low]` `[patch]` BH5 D253 só testada com "Título" — agora só essa palavra vale; teste do número com ponto acrescentado
  - `[low]` `[patch]` BH6 `acima` vazio depois de título desliga outra checagem — a mudança saiu
  - `[low]` `[reject]` BH7 subitem só com número some ao subir — só até 3 algarismos ("1988" fica); número só não é nome (D256), e antes também sumia; exigiria mais uma condição
  - `[low]` `[patch]` BH8 plano sem as evidências — registradas
  - `[low]` `[patch]` BH9 plano sem a D265 e sem os adiados — registrados; R10 e "TODOS OS CARGOS" já estão em `deferred-work.md`
  - `[low]` `[patch]` BH10 D253 cita `REFERENCIA`, que não existia mais — a lista voltou a ser uma só, e a D253 remete à D266
  - `[low]` `[patch]` BH11 item de `deferred-work.md` aberto — marcado
  - `[low]` `[patch]` BH12 cabeçalho e nome dos testes novos — corrigidos
  - `[medium]` `[patch]` EC1 item "01." recomeça a conta e "02. Dados: …" vira matéria — rodado, regressão; `TRAZ_ITEM_UM` aceita "01", com teste
  - `[medium]` `[patch]` EC2 "gênero e número" no fim da linha — mesma causa do BH3; D266
  - `[low]` `[defer]` EC3 parêntese entre o título e as numeradas — rodado; igual a antes
  - `[low]` `[defer]` EC4 "1. Conhecimentos Específicos" abaixo de "2. Informática:" — rodado; igual a antes
  - `[low]` `[reject]` EC5 "Título" / "3 Conhecimentos Específicos" — rodado; igual a antes, forma rara, e pediria outra condição
  - `[low]` `[patch]` EC6 número sozinho na linha depois de "Lei" — a palavra saiu da regra (D266); fica igual a antes
  - `[low]` `[reject]` EC7 número de "Título" seguido de aspas — rodado; igual a antes, forma rara
  - `[low]` `[defer]` SO1 numeradas abaixo de "Comunicação" que não podem ser matérias vão para "Fora" — rodado; troca uma perda visível por outra
  - `[medium]` `[patch]` SO2 "cargo A" pede número — rodado, regressão achada antes das lentes; D265 e D266
  - `[low]` `[patch]` SO3 "número sem ponto" sem teste depois da D266 — a mutação passava; teste acrescentado

## Verification

**Commands** (em `app/`):
- `npm test` -- expected: tudo passa
- `npm run typecheck` -- expected: sem erro
- `npx vite build` e, ao mesmo tempo, `npx playwright test --shard=N/3 --output=<pasta própria>` (N de 1 a 3) -- expected: tudo passa
- comparação dos 12 editais, inteiros e em recortes, antes (815269a) e depois -- expected: mesmas matérias, na mesma ordem
- CPU de `lerEdital` em 300.000 e 150.000 caracteres, antes e depois -- expected: dentro do limite, sem custo quadrático
- cada condição das D246, D247 e D252 a D256 retirada, uma de cada vez -- expected: ao menos um caso ou teste reprova
- `git diff --stat 815269a -- app/web app/server app/e2e` -- expected: vazio

## Auto Run Result

Status: built

**Resumo:** título em minúsculas acima das matérias numeradas vai para "Fora"; o item 1 abaixo de um título de matéria é conteúdo dele; o número de "Título" não abre matéria; só "Conhecimentos Específicos", numerado e depois de matéria, é título de seção; subitem de assunto sem nome vira assunto. Saíram as condições da D261.

**Arquivos:**
- `app/shared/importar.ts` — D252 a D256, D261 e D265 a D267
- `app/shared/importar.test.ts` — 127 casos, um teste por condição e os da revisão
- `decisoes-autonomas.md` — D265 a D267, com remissões na D253 e na D255
- `deferred-work.md` — "Todos os cargos" resolvido e três itens novos

**Revisão:** 33 achados, nenhum `high`. Corrigidos: 4 causas médias (palavras que não pedem número; específicos abaixo de título de cargo; item "01"; retorno da D256 sem teste) e os baixos marcados `patch`. Adiados: 3. Recusados: os marcados `reject`, com o motivo no registro.

**Nova revisão recomendada: sim.** Mais de uma causa média foi corrigida, e o código dessas correções (D266, D267 e item "01") não foi lido por lente independente. O risco é outra regressão em lista numerada em minúsculas. Contra ele há mutações, sorteio de antes contra depois e os 12 editais.

**Verificação:**
- `npm test`: 742 de 742. `npm run typecheck`: sem erro.
- e2e completo, um build e três partes ao mesmo tempo: 316 de 316 (148, 78 e 90). Depois dele só entrou um teste unitário.
- 12 editais: 52 leituras iguais às de 815269a. CPU em 300.000 caracteres: maior tempo, 827 ms (antes, 838), com 391 na metade.
- Mutações: toda condição retirada reprova ao menos um caso ou teste; uma troca equivalente passa (Implementation Notes).
- `git diff --stat 815269a -- app/web app/server app/e2e`: vazio.

**Riscos que ficam:** as regras da segunda leitura seguem sem edital real que as traga: nenhum dos 12 tem matéria numerada em minúsculas. "Gramática", ou outro nome que não autoriza, sozinho acima de "1. Português: …", vai para "Fora".
