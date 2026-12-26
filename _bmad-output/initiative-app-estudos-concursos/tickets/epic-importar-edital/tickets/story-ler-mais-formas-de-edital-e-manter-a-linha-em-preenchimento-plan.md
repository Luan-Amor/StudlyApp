---
title: 'Ler mais formas de edital e manter a linha em preenchimento'
type: feature
ticket: 3
created: '2026-12-26'
status: in-review
baseline_revision: '03d8a377a5c608c2547ac25c5b13a27325949d7c'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: pinned
lenses_ran: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
review_loop_iteration: 0
followup_review_recommended: false
context:
  - .claude/skills/epico-auto/regras.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
warnings: [oversized]
deferred: []
---

<intent-contract>

## Intent

**Traces:** E08-REQ-02, E08-REQ-03, E08-REQ-09, E08-REQ-12, E08-REQ-37

**Problem:** A leitura entregue na 8.1 junta "C", "C++" e "C#", põe o edital dentro de "Prefeitura de …" quando o cabeçalho tem várias linhas e recusa textos com matéria em título de módulo ou numerada em minúsculas. E a linha nova some se o usuário começa pelo peso ou por Base.

**Approach:** Aplicar as D229 a D232 em `app/shared/importar.ts` e a D233 em `app/web/src/Edital.tsx` e `itens.ts`. Os requisitos e a tabela de verificação são os da história (em `context:`), com as decisões ao pé da letra.

## Boundaries & Constraints

**Always:**
- Se a D205 e `exemplos-de-edital.md` divergirem, valem os exemplos. A saída dos 5 trechos e dos casos 1 a 52 não muda.
- A leitura é uma função pura, sem custo quadrático em 300.000 caracteres e sem piorar os tempos atuais mais que o inevitável da segunda leitura.
- Nenhuma matéria do conteúdo programático dos 12 editais reais muda sem uma decisão que explique.
- Todo teste novo falha sem a mudança que ele cobre.

**Never:**
- Mudar banco, `app/server/`, API, `app/web/src/lembrete.ts`, `app/e2e/app.ts`, textos da tela ou as ações da D224; dependência nova.
- Importar com matéria já no edital, acrescentar ou trocar: é da 8.2.
- Mudar teste existente além do que a história autoriza nas Notes; editar `exemplos-de-edital.md`, a história, as decisões, `.claude/` ou `_bmad/`.
- Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão). `git stash`. Commit (quem coordena faz).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-02, 03, 09, 12 | Contrato | 5 trechos e 74 casos | Árvore, Base e "Fora" iguais | Recusa: tudo em "Fora" |
| E08-REQ-09 | Símbolos | "F"/"F#"; "C++11"/"C11"; "C++."/"c++"; "C ++"/"C"; "Word+Excel"/"Word Excel"; "TI + redes"/"TI redes" | ≠; ≠; =; =; =; = | — |
| E08-REQ-02, 12 | Cabeçalho | 2, 3, 4 e 5 linhas repetidas junto do número, acima ou abaixo, em 3 páginas; em 2 páginas | Sai inteiro até 4, cada linha uma vez em "Fora"; a 5ª fica; com 2 páginas, como hoje | — |
| E08-REQ-02 | Módulo e bloco | Nome que serve com a conta em 1, na linha ou na de baixo; nome que não serve; anexo | Matéria; título de seção; título de seção | — |
| E08-REQ-02 | Segunda leitura | Nenhuma matéria com título próprio, com e sem matéria de Base entre as achadas | Vale a segunda; vale a primeira | — |
| E08-REQ-02 | Tempo | 300.000 caracteres que obrigam a segunda leitura, e com cabeçalhos de quatro linhas | Limite dos outros testes; metade do texto, cerca de metade do tempo | — |
| E08-REQ-37 | Peso antes do nome | Duas telas; mouse no peso, 10, volta ao nome, "Ética" | Fica, com nome e peso | — |
| E08-REQ-37 | Base | Clique em Base; clique fora | Fica, com Base marcada; sai depois do clique | — |
| E08-REQ-37 | Tab | Nome, peso, Base, "×"; mais um Tab | Fica em cada passo, com o foco; sai na hora no último | — |
| E08-REQ-37 | Shift+Tab a partir do nome | Linha nova sem nome | Sai na hora | — |
| E08-REQ-37 | Assunto | Sem nome: Tab até "Adicionar tópico" e Enter | O tópico entra nele, com o foco | — |

</intent-contract>

## Code Map

Caminhos a partir de `app/`.

- `shared/importar.ts` -- `chaveNome` (comparação, usada em toda parte: cuidado com o custo); `limpar` e `ehCabecalho` (cabeçalho, `vezes` já tem o total de cada linha); `Titulo`, `SECAO*`, `Contexto`, `lerTitulo`; `EmMontagem`, `separarMaterias` (`abrir`, `pendente`, `estilo`); `lerEdital` (montagem). Reusar `cabecaAlta`, `primeiroItem`, `doisPontos`, `comNumeroInicial`, `SO_NUMERO`, `COMECA_EM_UM`, `LINHA_COMECA_EM_UM`, `parentesesDeCargo`, `EH_BASE`.
- `shared/importar.test.ts` -- contagem de casos 52 → 74 (e o texto do nome e do comentário); `conferir`, `encher`, `GRANDES`; teste sorteado, que usa os casos do contrato.
- `web/src/Edital.tsx` -- `Nome` (`onBlur`), `sair`, `mrow`, `.ass`/`.item`, `add-topico-*`. `web/src/itens.ts` -- `tirarVazio(edital, chave, emUso)`, `estaVazio`. `web/src/tocados.ts` -- `aposClique` executa na hora se o mouse não está apertado; não deve precisar mudar. `Importar.tsx` e `App.tsx` usam o mesmo `Edital`.
- `e2e/importar.spec.ts` -- `materiaSemNome`, `clicarComMouse`, `TELAS`, `comLinhaVazia`, `novaLinha`, `AS_TRES`; teste "a linha vazia espera o clique; … com Tab, sai na hora".
- `/tmp/claude-1000/s/560539133802/scratchpad/d225/importar.ts` -- referência das D229 a D232, não código pronto: ver os desvios em Design Notes.
- `/tmp/claude-1000/s/560539133802/scratchpad/k83/` -- `antes.ts` (leitura de hoje), `reais.mjs` (12 editais, antes × depois, em `out/`) e `perf.mjs` (CPU antes, depois e metade). Rodar com `node`.

## Tasks & Acceptance

**Execution:**
- [x] `app/shared/importar.ts` -- D229 em `chaveNome`; D230 em `limpar`; D231 e D232 em `lerTitulo`, `separarMaterias` e `lerEdital` -- regras nas decisões, detalhes em Design Notes. Atualizar o comentário do topo.
- [x] `app/shared/importar.test.ts` -- contagem 74; pares de nomes; casos próprios de cada limite das D229 a D232 e de cada desvio das Design Notes; textos de 300.000 caracteres da segunda leitura (aceita e recusada) e do cabeçalho de quatro linhas.
- [x] `app/web/src/Edital.tsx`, `app/web/src/itens.ts` -- D233: a linha vale como um todo, na conferência e na tela do edital.
- [x] `app/e2e/importar.spec.ts` -- as linhas da matriz do E08-REQ-37, nas duas telas (`TELAS`), com mouse de verdade (`clicarComMouse`) e com teclado; ajuste autorizado do trecho do Tab, do nome desse teste e do comentário de `materiaSemNome`.

**Acceptance Criteria:**
- E08-REQ-03: QUANDO os 5 trechos e os 74 casos forem lidos, o app deve dar a saída escrita no contrato.
- E08-REQ-02: ENQUANTO um texto tiver matéria com título próprio, o app não deve usar a segunda leitura.
- E08-REQ-37: SE a janela perder o foco com o foco numa linha vazia, ENTÃO o app deve manter a linha.
- E08-REQ-37: QUANDO "×" da própria linha vazia for acionado, o app deve tirar o item, sem "Desfazer".

## Implementation Notes

- Antes da mudança, em 03d8a37: 533 testes, 521 passam e 12 falham: a contagem de casos e exatamente os casos 53, 55, 56, 59 a 62 e 67 a 70.
- A cópia de referência, nos 12 editais: só muda linhas fora do conteúdo programático (tabelas do CPNU, de Paulínia e do TRT-2), pela D230.
- Construído: nos 12 editais, 7 das leituras mudam, todas só em tabelas fora do conteúdo programático, pela D230.
- CPU em 300.000 caracteres (`perf.mjs`, ms, antes → depois; metade do texto): sem segunda leitura, `materias` 343 → 393 (190) e `marcadores` 510 → 504 (260); cabeçalho de quatro linhas 190 → 76 (30); com segunda leitura, `numVariado` 121 → 312 (132), `modUm` 194 → 448 (208), `modNomes` 239 → 654 (377, o maior).
- Escolhas onde as decisões são omissas:
  - módulo com a conta em 1 conta como título próprio: não há segunda leitura depois dele;
  - módulo em minúsculas com conteúdo sem "1" na linha é título de seção também se a linha é comprida ou vem depois de linha curta (antes, virava a matéria "Módulo I – …");
  - na segunda leitura, "1. Conhecimentos Gerais:" sozinho é título de seção, e o 1 recomeça depois dele;
  - na segunda leitura, a exigência do conteúdo numerado não vale logo depois de título de seção, como na D205, parte 2(d);
  - "MÓDULO I –" sozinho numa linha, com o nome na de baixo, aparece em "Fora" (D216).
- Depois da revisão, com as D236 a D240:
  - 12 editais: saída idêntica à da primeira versão (as mesmas 7 leituras mudam, só pela D230).
  - CPU (ms, antes → depois; metade): `materias` 347 → 372 (190), `marcadores` 478 → 534 (236), `cab4` 261 → 153 (43); com segunda leitura, `numVariado` 126 → 308 (129), `modNomes` 220 → 621 (301), `modUm` 193 → 766 (374, o maior: pela D239, agora também tem segunda leitura).
  - Escolhas acima que mudaram: o módulo com a conta em 1 já não vale como título próprio (D239); a dispensa do conteúdo numerado depois de título de seção saiu; na primeira leitura, módulo em minúsculas com conteúdo sem "1" na linha segue as regras de antes da história, e a matéria que sair daí conta como vinda de módulo (D239).
  - Escolhas novas: o número de título de seção numerado anda a conta, sem impedir que o 1 recomece nem que a conta de antes siga; módulo genérico (D240) cuja primeira linha numerada não pode ser matéria, porque a primeira do texto veio em maiúsculas, continua sendo a matéria, para o conteúdo não ir para "Fora".

## Plan Change Log

- 2026-12-26, revisão: a sonda e as lentes mostraram editais comuns que as D230 a D232, ao pé da letra, estragavam (itens de "Conhecimentos específicos" virando matérias; módulo II em "Fora"). O `epico-decisor` respondeu com as D236 a D241, que completam as D230 a D232 sem mudar os 74 casos. Onde as Design Notes divergirem das D236 a D240, valem as decisões. KEEP: D229, D233, cabeçalho, origem da matéria por bloco, segunda leitura sobre as linhas já preparadas.

## Review Triage Log

## Design Notes

**D229.** "Todo o resto continua virando espaço" e a D202 não conta espaços: "C++11" e "C++ 11" são iguais hoje e devem continuar; mas diferentes de "C11". Na cópia de referência ficam diferentes. Uma saída: o símbolo guardado engole a pontuação que o segue e deixa um espaço. "+++…a" não pode custar mais que linear.

**D230.** Seguir a decisão. A contagem de `vezes` serve; crescer por camadas (2ª, 3ª e 4ª linha) partindo só das linhas marcadas vizinhas de número.

**D231 e D232, onde a cópia de referência erra ou é omissa:**
- *Título próprio.* "CONHECIMENTOS GERAIS: 1 Ética." e "ANALISTA: 1 Atos." na mesma linha também são seção virando matéria. Marque a origem no título, nos dois caminhos, e decida pelas matérias que **ficaram** (com conteúdo), não pelas separadas.
- *Base que autoriza a segunda leitura* precisa ser matéria achada por módulo ou número. "CARGO 1: PROFESSOR DE LÍNGUA PORTUGUESA" virando matéria não autoriza partir os itens numerados de "Conhecimentos gerais".
- *Nome do módulo.* Parêntese não conta, como na D205, parte 2(d), e o de cargo ou nível sai do nome (D214): "MÓDULO I – LÍNGUA PORTUGUESA (NÍVEL SUPERIOR)" serve.
- *Conteúdo em maiúsculas depois dos dois-pontos*, na segunda leitura, só é conteúdo se termina frase, como já é com "CONHECIMENTOS": "BLOCO 1 – SEGURIDADE: SAÚDE E TRABALHO" é título.
- *Marcador:* item com "•" não é módulo só porque a linha de baixo começa em 1.
- *Número "continua o da matéria anterior".* Matéria anterior sem número não tem o que continuar: depois dela, numerada só com 1 logo após título de seção. E nunca depois de a primeira matéria vir em maiúsculas (condição da 2(d)): "MÓDULO I – LÍNGUA PORTUGUESA" / "Interpretação." / "1. Crase: uso." é item.
- *Título numerado sem conteúdo* ("1. Redação:" / "2. Informática: Redes.") conta na sequência.
- *Conteúdo numerado das outras* pode estar na linha de baixo ("2. Informática:" / "2.1 Redes"); "2.1" não é "2.10".
- *Seções numeradas em minúsculas:* só as da parte 3 que valem em minúsculas. "3. Conhecimentos Específicos: x." com conteúdo na linha é matéria; "3. Conhecimentos Básicos de Informática: x." também. "1. Conhecimentos Gerais:" sozinho, não. "2. Programa de Integridade: x." é matéria.
- *Custo.* A segunda leitura reusa linhas limpas, parênteses e títulos juntados, e só monta itens se há matéria de Base entre os títulos achados.

**D233.** Um atributo na linha (`data-linha={chave}`: na `mrow`, no `.item` do assunto e do tópico e no botão "Adicionar tópico") e um só `onBlur` no contêiner bastam. Destino: no `blur`, `e.relatedTarget`; se nulo, `document.activeElement` (ao trocar de janela ele continua sendo o campo; ao sair com Tab é o `body`). Na retirada adiada pelo mouse, `document.activeElement` do momento. O item de cima usa a mesma pergunta. `editar` limpa a mensagem da tela e a chamada extra deve ser evitada quando a linha não está vazia. Gravar ao sair do nome continua como hoje, inclusive com nome que chega depois.

## Verification

Em `app/`. Nunca duas suítes completas de e2e ao mesmo tempo; rode juntos os comandos lentos independentes. Encerre só os processos que iniciou.

**Commands:**
- `npm test` -- expected: tudo passa
- `npm run typecheck` -- expected: sem erro
- `npx vite build` e depois, ao mesmo tempo, `npx playwright test --shard=N/3 --output=<pasta própria>` para N de 1 a 3 -- expected: tudo passa. O agente que programa roda só `e2e/importar.spec.ts` e `e2e/cadastro.spec.ts`; a suíte completa é de quem coordena.
- `node /tmp/claude-1000/s/560539133802/scratchpad/k83/reais.mjs` e `perf.mjs` -- expected: só mudanças explicadas; tempos anotados em Implementation Notes
- `git diff --stat 03d8a37 -- app/server app/web/src/lembrete.ts app/e2e/app.ts` -- expected: vazio
