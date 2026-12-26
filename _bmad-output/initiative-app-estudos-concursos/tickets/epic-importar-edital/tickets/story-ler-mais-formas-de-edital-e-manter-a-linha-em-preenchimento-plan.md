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
followup_review_recommended: true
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

**Approach:** Aplicar as D229 a D232, completadas pelas D236 a D244, em `app/shared/importar.ts` e a D233 em `app/web/src/Edital.tsx` e `itens.ts`. Os requisitos e a tabela de verificação são os da história (em `context:`), com as decisões ao pé da letra.

## Boundaries & Constraints

**Always:**
- Se a D205 e `exemplos-de-edital.md` divergirem, valem os exemplos. A saída dos 5 trechos e dos casos 1 a 52 não muda.
- A leitura é uma função pura, sem custo quadrático em 300.000 caracteres e sem piorar os tempos atuais mais que o inevitável da segunda leitura.
- Nenhuma matéria do conteúdo programático dos 12 editais reais muda sem uma decisão que explique.
- Todo teste novo falha sem a mudança que ele cobre.

**Never:**
- Mudar banco, `app/server/`, API, `app/web/src/lembrete.ts`, `app/e2e/app.ts`, textos da tela ou as ações da D224; dependência nova.
- Importar com matéria já no edital, acrescentar ou trocar: é da 8.2.
- Mudar teste existente além do que a história autoriza nas Notes; editar as decisões; editar `exemplos-de-edital.md` e a história além do que a D244 pede; editar `.claude/` ou `_bmad/`.
- Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão). `git stash`. Commit (quem coordena faz).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-02, 03, 09, 12 | Contrato | 5 trechos e 101 casos | Árvore, Base e "Fora" iguais | Recusa: tudo em "Fora" |
| E08-REQ-09 | Símbolos | "F"/"F#"; "C++11"/"C11"; "C++."/"c++"; "C ++"/"C"; "Word+Excel"/"Word Excel"; "TI + redes"/"TI redes" | ≠; ≠; =; =; =; = | — |
| E08-REQ-02, 12 | Cabeçalho | 2, 3, 4 e 5 linhas repetidas junto do número, acima ou abaixo, em 3 páginas; em 2 páginas | Sai inteiro até 4, cada linha uma vez em "Fora"; a 5ª fica; com 2 páginas, como hoje; linha vizinha que não diz de quem é o edital fica (D242) | — |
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

- [x] Acompanhamento: `exemplos-de-edital.md`, contagem e linhas `Decision:` da história -- casos 75 a 101 (D244).
- [x] Acompanhamento: `app/shared/importar.ts` (`crescerCabecalho`) -- D242: a linha vizinha só sai se disser de quem é o edital.
- [x] Acompanhamento: `app/shared/importar.test.ts` -- contagem 101, sem as cópias dos casos 75 a 96, e nomes de linha da D230 como a D242 pede.

**Acceptance Criteria:**
- E08-REQ-03: QUANDO os 5 trechos e os 101 casos forem lidos, o app deve dar a saída escrita no contrato.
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
- Acompanhamento, D242 a D244: com os casos 75 a 101 no contrato e o código de 3d96704, falham exatamente os casos 97, 98 e 99.

## Plan Change Log

- 2026-12-26, revisão: a sonda e as lentes mostraram editais comuns que as D230 a D232, ao pé da letra, estragavam (itens de "Conhecimentos específicos" virando matérias; módulo II em "Fora"). O `epico-decisor` respondeu com as D236 a D241, que completam as D230 a D232 sem mudar os 74 casos. Onde as Design Notes divergirem das D236 a D240, valem as decisões. KEEP: D229, D233, cabeçalho, origem da matéria por bloco, segunda leitura sobre as linhas já preparadas.
- 2026-12-26, acompanhamento: a D242 restringe a D230 (a linha vizinha só sai se disser de quem é o edital) e resolve o item adiado da primeira revisão; a D243 confirma o módulo genérico; a D244 leva os casos 75 a 101 ao contrato. O `<intent-contract>` mudou só nisso, com autorização de quem coordena.

## Review Triage Log

### 2026-12-26 — Review pass
- verdicts: 36 findings — high 0, medium 11, low 20, false 5, maybe-false 0
- findings (SO = sonda de editais comuns, minha; BH = blind-hunter, EC = edge-case-hunter, VG = verification-gap, IA = intent-alignment):
  - `[medium]` `[patch]` SO1 — conteúdo numerado dispensado depois de título de seção põe a matéria 2 dentro da 1 — rodado; dispensa retirada, com teste
  - `[medium]` `[defer]` SO2 — título ou item repetido em todas as páginas sai como cabeçalho — rodado; é a D230 ao pé da letra, e mudar pede decisão
  - `[medium]` `[patch]` SO3 — "4. Atualidades.", sem dois-pontos, para a conta — D238
  - `[low]` `[reject]` BH1 — cabeçalho no alto e número no pé, colado desde o alto — igual a antes da história; limite aceito na D241
  - `[medium]` `[patch]` BH2 — uma matéria numerada recusada leva todas as seguintes — rodado; D238
  - `[medium]` `[patch]` BH3 — item que só cita Português liga a segunda leitura — rodado, piorava leitura certa; D236
  - `[medium]` `[patch]` BH4 — "Módulo 2: Cabos" em lista cortava a matéria — rodado, piora; volta a ser item, com teste
  - `[low]` `[reject]` BH5 — Safari não dá foco à caixa clicada — real no Safari; o app é local, aberto no Chrome, e a correção pede outro mecanismo
  - `[low]` `[reject]` BH6 — `preencheu` verdadeiro com item que já saiu — só pede uma gravação que a comparação com a última descarta
  - `[low]` `[reject]` BH7 — `editar` roda com a linha mantida — só no clique entre controles da linha vazia; a mensagem que apagaria já saiu ao criar a linha
  - `[low]` `[patch]` BH8 — teste da metade do tempo passa sem medir nada — confere a contagem, folga de 20 ms
  - `[low]` `[patch]` BH9 — textos grandes não conferem o caminho tomado — passam a conferir o resultado
  - `[low]` `[patch]` BH10 — nenhuma leitura nova vista na tela — teste e2e com matérias numeradas e cabeçalho
  - `[low]` `[patch]` BH11 — troca de janela testada pela metade — inclui Base e a saída depois da volta; assunto e tópico usam o mesmo tratamento
  - `[low]` `[reject]` BH12 — esperas fixas nos e2e — conferem que nada some, e não há evento a esperar; é o padrão do arquivo
  - `[low]` `[patch]` BH13 — regra de título de módulo escrita duas vezes — `ehDeModulo`
  - `[low]` `[patch]` BH14 — `propria` não diz o que faz — `temTituloProprio`, e a conta passou a ser a do nome (D239)
  - `[medium]` `[patch]` EC1 — "1. Ensino da Língua Portuguesa: …" nos específicos — mesma causa do BH3; D236
  - `[medium]` `[patch]` EC2 — itens dos específicos viram matérias depois de gerais numerados — rodado, piora; D237, com limite aceito quando nada os separa do caso 69
  - `[false]` `[reject]` EC3 — "BLOCO I – DISCIPLINAS BÁSICAS" impede as numeradas — rodado: "disciplinas" é nome de seção, e as duas matérias saem certas; o caso vizinho, de nome genérico, foi resolvido pela D240
  - `[medium]` `[patch]` EC4 — número recusado no meio da conta — mesma causa do BH2; D238
  - `[low]` `[patch]` EC5 — seção numerada no meio não anda a conta — anda, com teste
  - `[medium]` `[defer]` EC6 — "LÍNGUA PORTUGUESA" em todas as páginas sai — mesma causa do SO2
  - `[low]` `[reject]` EC7 — "MÓDULO II – CONHECIMENTOS ESPECÍFICOS" vai para "Fora" — a D231 diz que esse nome não serve; o texto era recusado e agora aparece à vista
  - `[medium]` `[patch]` EC8 — módulos com itens 1.1 e 2.1 — rodado; D239
  - `[low]` `[reject]` EC9 — "– 10 QUESTÕES" no nome do módulo — a D231 exclui nome com algarismo; igual a antes
  - `[low]` `[reject]` EC10 — Safari — mesmo motivo do BH5
  - `[low]` `[patch]` VG1 — a folga do teste de tempo aceita custo quadrático — mesma correção do BH8
  - `[low]` `[patch]` VG2 — nome de módulo com nível, emprego, especialidade ou ponto sem teste — acrescentado
  - `[low]` `[patch]` VG3 — pontuação do cabeçalho só com ponto — vírgula, ponto e vírgula e dois-pontos acrescentados
  - `[low]` `[patch]` IA1 — leituras novas só testadas na função — mesma correção do BH10
  - `[false]` `[reject]` IA2 — peso e nome gravados só conferidos na tela do edital — a conferência não grava por regra (E08-REQ-11)
  - `[low]` `[reject]` IA3 — só Chrome — mesmo motivo do BH5
  - `[false]` `[reject]` IA4 — troca de janela simulada — descrição de limite do teste, sem defeito; anotada nos riscos
  - `[false]` `[reject]` IA5 — folga de tempo maior que "cerca de metade" — sem defeito no código: medido, a metade leva de 0,35 a 0,55 do tempo na maioria; o teste foi apertado
  - `[false]` `[reject]` IA6 — D229 não exercitada na história 2 — fora desta história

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

## Auto Run Result

Status: built

**Resumo:** a leitura separa "C", "C++" e "C#", tira o cabeçalho de até quatro linhas, aceita matéria em título de módulo ou bloco e matéria numerada em minúsculas. A linha nova sem nome fica enquanto o foco estiver em qualquer controle dela, na conferência e na tela do edital.

**Arquivos:**
- `app/shared/importar.ts` — D229 a D232 e D236 a D240
- `app/shared/importar.test.ts` — 74 casos do contrato, casos 75 a 96 das decisões, limites e tempo
- `app/web/src/Edital.tsx`, `app/web/src/itens.ts` — D233
- `app/e2e/importar.spec.ts` — E08-REQ-37 com mouse e teclado; as leituras novas na tela
- `decisoes-autonomas.md` — D236 a D241, do `epico-decisor`, a pedido da revisão

**Revisão:** 36 achados. Corrigidos, por causa: 6 médios (portão da Base; itens dos específicos; conta interrompida; módulo como título próprio; módulo em lista; conteúdo numerado depois de seção) e 8 baixos. Adiado: 1 médio (D230 com título ou item repetido em todas as páginas). Recusados, com o motivo no registro acima: BH1, BH5, BH6, BH7, BH12, EC3, EC7, EC9, EC10, IA2 a IA6.

**Nova revisão recomendada: sim.** Risco concreto: o código das D236 a D240 (trecho específico, conta que anda e módulo genérico) foi escrito depois da revisão, e nenhuma lente o leu.

**Verificação:**
- `npm test`: 621 de 621. `npm run typecheck`: sem erro.
- e2e completo, um build e três partes: 247 de 247 (148, 42 e 57).
- D233: com a tela de 03d8a37 numa cópia descartável, 12 dos 13 testes de linha vazia falham. O que passa, "o nome que chega com o botão do mouse apertado", guarda um comportamento que já existia.
- 12 editais inteiros, em duas extrações: a lista de matérias é a mesma em todos; só mudam linhas de tabelas fora do conteúdo programático (CPNU, Paulínia e TRT-2), pela D230.
- CPU em 300.000 caracteres: maior tempo, 784 ms (`modUm`; antes, 199), com 385 na metade. Sem segunda leitura, perto de antes (`marcadores` 476 → 558; `materias` 340 → 369).
- `git diff --stat 03d8a37 -- app/server app/web/src/lembrete.ts app/e2e/app.ts`: vazio.

**Riscos que ficam:**
- As D230 a D232 e as D236 a D240 têm evidência fraca: nenhum dos 12 editais traz matéria em título de módulo ou numerada em minúsculas.
- A troca de janela é simulada no e2e, porque o navegador de teste não perde o foco.
- O módulo genérico em texto cuja primeira matéria veio em maiúsculas continua matéria, e não seção: desvio pequeno da letra da D240, para o conteúdo não ir para "Fora"; sem teste próprio.
