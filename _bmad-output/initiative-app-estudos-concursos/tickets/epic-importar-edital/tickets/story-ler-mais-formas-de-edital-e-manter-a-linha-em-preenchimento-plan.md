---
title: 'Ler mais formas de edital e manter a linha em preenchimento'
type: feature
ticket: 3
created: '2026-12-26'
status: built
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
deferred:
  - summary: >-
      Reconhecer "Todos os cargos", sem ponto, logo acima de "1. …", como linha solta, e não como matéria.
    evidence: |-
      Rodado: "NÍVEL MÉDIO" com duas matérias numeradas e, depois, "NÍVEL SUPERIOR", "Todos os cargos" e "1. …": a linha vira matéria com título próprio, a segunda leitura não acontece e as matérias do primeiro nível ficam em "Fora", à vista. É a regra da D205, anterior à história. É a de maior efeito das adiadas (D250).
    location: >-
      app/shared/importar.ts (lerTitulo)
    severity: medium
  - summary: >-
      Decidir o que fazer com a linha de uma matéria que não traz conta própria no meio de matérias que trazem.
    evidence: |-
      Rodado: "1. Língua Portuguesa: 1. Crase. 2. Vírgula.", "2. Atualidades: fatos.", "3. Informática: 1. Redes.": a conta não anda, pela letra da D238, e as matérias seguintes entram na primeira (D250).
    location: >-
      app/shared/importar.ts (separarMaterias e lerNumerada)
    severity: medium
  - summary: >-
      Separar o item próprio de uma matéria do número seguinte das matérias quando os dois coincidem.
    evidence: |-
      Rodado: em "2. Informática:" com os itens 1 e 2 e "3. Banco de dados: conceitos.", o item vira matéria falsa, e "3. Direito Penal: …" vira assunto dela. É ambíguo até aparecer o segundo 3. Também é o limite escrito na D245.
    location: >-
      app/shared/importar.ts (lerNumerada)
    severity: medium
  - summary: >-
      Tratar "BLOCO II – CONHECIMENTOS ESPECÍFICOS" como título que abre o trecho específico da D237.
    evidence: |-
      Os itens numerados dele viram matérias falsas, à vista (D250).
    location: >-
      app/shared/importar.ts (separarMaterias)
    severity: low
  - summary: >-
      Aceitar "1.1" no meio da linha como sinal de que o trecho específico é de itens.
    evidence: |-
      "1. Gestão de pessoas: conceitos. 1.1 Liderança: tipos." na mesma linha dá matérias falsas, à vista (D250).
    location: >-
      app/shared/importar.ts (separarMaterias)
    severity: low
  - summary: >-
      Pular a linha entre parênteses entre o módulo genérico e as matérias numeradas dele.
    evidence: |-
      "MÓDULO I – FORMAÇÃO GERAL", "(Para todos os cargos)", "1. Língua Portuguesa: …": o módulo vira a matéria, e Língua Portuguesa, assunto dela, como antes da história (D250).
    location: >-
      app/shared/importar.ts (lerTitulo)
    severity: low
  - summary: >-
      Ler as matérias de "CONHECIMENTOS GERAIS" quando a primeira linha numerada não serve de matéria.
    evidence: |-
      "1. Atualidades." logo abaixo do título faz a seção virar matéria, e as outras viram assuntos dela, como antes da história (D250).
    location: >-
      app/shared/importar.ts (separarMaterias)
    severity: low
  - summary: >-
      Aceitar "2. Conhecimentos Específicos.", com ponto no fim, como título de seção.
    evidence: |-
      Continua assunto da matéria anterior, e a primeira matéria específica também; limite escrito na D247.
    location: >-
      app/shared/importar.ts (lerTitulo)
    severity: low
---

<intent-contract>

## Intent

**Traces:** E08-REQ-02, E08-REQ-03, E08-REQ-09, E08-REQ-12, E08-REQ-37

**Problem:** A leitura entregue na 8.1 junta "C", "C++" e "C#", põe o edital dentro de "Prefeitura de …" quando o cabeçalho tem várias linhas e recusa textos com matéria em título de módulo ou numerada em minúsculas. E a linha nova some se o usuário começa pelo peso ou por Base.

**Approach:** Aplicar as D229 a D232, completadas pelas D236 a D250, em `app/shared/importar.ts` e a D233 em `app/web/src/Edital.tsx` e `itens.ts`. Os requisitos e a tabela de verificação são os da história (em `context:`), com as decisões ao pé da letra.

## Boundaries & Constraints

**Always:**
- Se a D205 e `exemplos-de-edital.md` divergirem, valem os exemplos. A saída dos 5 trechos e dos casos 1 a 52 não muda.
- A leitura é uma função pura, sem custo quadrático em 300.000 caracteres e sem piorar os tempos atuais mais que o inevitável da segunda leitura.
- Nenhuma matéria do conteúdo programático dos 12 editais reais muda sem uma decisão que explique.
- Todo teste novo falha sem a mudança que ele cobre.

**Never:**
- Mudar banco, `app/server/`, API, `app/web/src/lembrete.ts`, `app/e2e/app.ts`, textos da tela ou as ações da D224; dependência nova.
- Importar com matéria já no edital, acrescentar ou trocar: é da 8.2.
- Mudar teste existente além do que a história autoriza nas Notes; editar as decisões; editar `exemplos-de-edital.md` e a história além do que a D244 e a D250 pedem; editar `.claude/` ou `_bmad/`.
- Tocar, rodar ou encerrar algo em `/home/usuario/develop/projetos/studlyApp` (outra sessão). `git stash`. Commit (quem coordena faz).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E08-REQ-02, 03, 09, 12 | Contrato | 5 trechos e 112 casos | Árvore, Base e "Fora" iguais | Recusa: tudo em "Fora" |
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
- [x] Acompanhamento, revisão: `app/shared/importar.ts` e `app/shared/importar.test.ts` -- D245 a D249, com os casos 102 a 112 (D250), no contrato desde o fechamento.

**Acceptance Criteria:**
- E08-REQ-03: QUANDO os 5 trechos e os 112 casos forem lidos, o app deve dar a saída escrita no contrato.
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
- Acompanhamento, revisão: com a D242, os 12 editais voltam a ser lidos exatamente como antes da história (52 leituras).
- Mutações numa cópia descartável: 18 condições das D230, D236, D238, D242 e D245 a D249, uma por vez; todas reprovam ao menos um teste.
- A linha "quinta linha" e as de pontuação e número da D230 mudaram de nome nos testes, para cada teste voltar a depender da regra que nomeia (a D242 as segurava antes).

## Plan Change Log

- 2026-12-26, revisão: a sonda e as lentes mostraram editais comuns que as D230 a D232, ao pé da letra, estragavam (itens de "Conhecimentos específicos" virando matérias; módulo II em "Fora"). O `epico-decisor` respondeu com as D236 a D241, que completam as D230 a D232 sem mudar os 74 casos. Onde as Design Notes divergirem das D236 a D240, valem as decisões. KEEP: D229, D233, cabeçalho, origem da matéria por bloco, segunda leitura sobre as linhas já preparadas.
- 2026-12-26, acompanhamento: a D242 restringe a D230 (a linha vizinha só sai se disser de quem é o edital) e resolve o item adiado da primeira revisão; a D243 confirma o módulo genérico; a D244 leva os casos 75 a 101 ao contrato. O `<intent-contract>` mudou só nisso, com autorização de quem coordena.
- 2026-12-26, revisão do acompanhamento: as lentes acharam formas comuns de lista numerada lidas errado (sem ponto no fim das linhas; "1. Atualidades." no começo; "2. Conhecimentos Específicos" sem dois-pontos). O `epico-decisor` respondeu com as D245 a D250, que completam as D232, D238 e D240. Os casos 102 a 112 ficaram primeiro nos testes unitários.
- 2026-12-26, fechamento, com autorização de quem coordena: os casos 102 a 112 entram no contrato, saem as cópias unitárias, a história ganha as linhas `Decision:` das D245 a D250 e os adiados vão para `deferred-work.md`. Sem mudança no código da leitura.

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

### 2026-12-26 — Review pass (acompanhamento)
- verdicts: 41 findings — high 0, medium 13, low 24, false 4, maybe-false 0
- findings (o objeto foi o código das D236 a D244; a numeração recomeça, com o prefixo A):
  - `[low]` `[patch]` A-VG1 — limite de quatro linhas sem teste que o prenda — a "quinta linha" ficava pela D242; agora é "Universidade V", e a mutação reprova
  - `[low]` `[patch]` A-VG2 — guardas de pontuação e de número do cabeçalho testadas por outro motivo — linhas trocadas por "Conselho Tutelar" e "II – EDITAL DE LICITAÇÃO"
  - `[low]` `[patch]` A-VG3 — "Concurso de crimes" sem teste — acrescentado
  - `[low]` `[patch]` A-VG4 — linha com cara de cabeçalho ("TRE-SP – CONCURSO PÚBLICO") sem teste — acrescentado
  - `[low]` `[patch]` A-VG5 — numeração própria que começa na linha do título sem teste — acrescentado
  - `[low]` `[patch]` A-VG6 — "Raciocínio Lógico-Matemático" e "Noções Básicas de…" sozinhos sem teste — acrescentados
  - `[medium]` `[patch]` A-VG7 — matéria numerada depois de linha comprida sem ponto vira texto da anterior; nos específicos, desfaz o trecho — rodado: três matérias viravam um assunto só; D245
  - `[medium]` `[patch]` A-VG8 — linha numerada dentro de "Observação:" para a conta, e o resto vai para "Fora" — rodado; D246
  - `[low]` `[patch]` A-VG9 — `conferir([])` vazio e comentário falso no teste — retirados
  - `[low]` `[reject]` A-IA1 — "viraria matéria" é lido pelo tipo do título, e não pela linha de baixo — forma rara ("Leia tudo." entre "Conhecimentos específicos" e o 1), sem perda; corrigir pede mais estado
  - `[medium]` `[patch]` A-IA2 — sinal da D237 mais largo que a lista dela — o motivo plausível (linha comprida) saiu com a D245; nome de mais de 80 caracteres e falta da conta "1" ainda contam, e aí o trecho volta à leitura anterior, à vista
  - `[low]` `[reject]` A-IA3 — "2. CONHECIMENTOS ESPECÍFICOS: 1. Atos…" na mesma linha não abre trecho — só dá matéria falsa à vista; forma rara
  - `[false]` `[reject]` A-IA4 — título de seção numerado também anda a conta — escolha já registrada na primeira revisão, com teste; sem defeito mostrado
  - `[low]` `[reject]` A-IA5 — módulo ou cargo de nome recusado, em minúsculas, conta como título próprio — duas condições raras juntas
  - `[low]` `[reject]` A-IA6 — módulo genérico depois de primeira matéria com conteúdo numerado — segue a D232; forma rara
  - `[low]` `[patch]` A-IA7 — `concurso(?! de)` pega "CONCURSO DETRAN" — a D242 fala em palavras inteiras: `de\b`, com teste
  - `[low]` `[patch]` A-IA8 — testes da D230 esvaziados pela D242 — mesma correção das duas primeiras linhas
  - `[false]` `[reject]` A-IA9 — D236 a D243 quase só testadas na função — a função é a leitura inteira, e a tela tem o e2e das numeradas e do cabeçalho; sem defeito
  - `[medium]` `[patch]` A-BH1 — "1. Atualidades." no começo recusa o edital inteiro — rodado; D246
  - `[medium]` `[patch]` A-BH2 — linha comprida sem ponto desfaz o trecho específico — mesma causa; D245
  - `[medium]` `[defer]` A-BH3 — item próprio que coincide com o número seguinte das matérias — ambíguo; D250
  - `[low]` `[reject]` A-BH4 — "2. Conhecimentos Específicos:" solta itens como matérias a partir do 3 — matéria falsa à vista, aceitável nesta rodada
  - `[false]` `[reject]` A-BH5 — "NÍVEL MÉDIO" não encerra os específicos — "CONHECIMENTOS ESPECÍFICOS / NÍVEL SUPERIOR / CARGO 1" é a ordem comum, e nela o cargo é dos específicos; encerrar erraria nela
  - `[low]` `[defer]` A-BH6 — módulo genérico com parêntese embaixo — visível, e igual a antes da história; D250
  - `[low]` `[reject]` A-BH7 — módulo com a conta seguindo a do anterior vai para "Fora" — a D248 decidiu manter: a outra leitura junta matérias certas; caso 110
  - `[medium]` `[patch]` A-BH8 — "Observação:" para a conta — mesma causa; D246
  - `[medium]` `[patch]` A-BH9 — linha solta depois do título de seção impede o 1 de recomeçar — rodado: as primeiras matérias do nível iam para "Fora"; D249
  - `[low]` `[defer]` A-BH10 — "BLOCO II – CONHECIMENTOS ESPECÍFICOS" não abre trecho — matéria falsa à vista; D250
  - `[low]` `[patch]` A-BH11 — sobras nos testes e no comentário do topo — retiradas; "Ministério Público" fora da lista é limite escrito na D242
  - `[medium]` `[patch]` A-EC1 — linha comprida sem ponto como sinal da D237 — D245
  - `[medium]` `[patch]` A-EC2 — linha comprida sem ponto fora dos específicos — D245
  - `[low]` `[defer]` A-EC3 — "1.1" no meio da linha dos específicos — matéria falsa à vista; D250
  - `[medium]` `[patch]` A-EC4 — "2. Conhecimentos Específicos" sem dois-pontos vira assunto, e a matéria seguinte também — rodado; D247
  - `[medium]` `[defer]` A-EC5 — matéria sem conta própria no meio de matérias que a têm — letra da D238; formato misto; D250
  - `[medium]` `[defer]` A-EC6 — item próprio que coincide com o número seguinte — ambíguo; D250
  - `[low]` `[reject]` A-EC7 — recusa por falta da conta "1" marca o trecho específico — sem o sinal, a matéria recusada entraria na anterior, o que é pior
  - `[low]` `[defer]` A-EC8 — módulo genérico com parêntese embaixo — D250
  - `[low]` `[reject]` A-EC9 — módulo com "Observação:", linha vazia e "1. Nome:" — o próprio revisor o dá como raro
  - `[false]` `[reject]` A-EC10 — "3. LIBRAS: …" conta como título próprio — é a letra da D232 e do E08-REQ-02, como o revisor diz
  - `[low]` `[reject]` A-EC11 — depois de "CONHECIMENTOS COMPLEMENTARES", matéria sem conta própria vai para "Fora" — letra da D232, formato misto, à vista
  - `[low]` `[patch]` A-EC12 — bloco vazio e comentário falso no teste — retirados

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

**Resumo:** a leitura separa "C", "C++" e "C#", tira o cabeçalho de até quatro linhas que diz de quem é o edital, aceita matéria em título de módulo ou bloco e matéria numerada em minúsculas, também em lista sem ponto no fim das linhas. A linha nova sem nome fica enquanto o foco estiver em qualquer controle dela, na conferência e na tela do edital.

**Arquivos:**
- `app/shared/importar.ts` — D229 a D232, D236 a D240, D242 e D245 a D249
- `app/shared/importar.test.ts` — 112 casos do contrato, limites e tempo
- `app/web/src/Edital.tsx`, `app/web/src/itens.ts` — D233
- `app/e2e/importar.spec.ts` — E08-REQ-37 com mouse e teclado; as leituras novas na tela
- `exemplos-de-edital.md` e a história — casos 75 a 112, contagem e linhas `Decision:` (D244 e D250)
- `deferred-work.md` — os 8 itens adiados
- `decisoes-autonomas.md` — D236 a D250, do `epico-decisor`

**Revisão de acompanhamento:** 41 achados, nenhum `high`. Corrigidos, por causa: 5 médios (linha comprida sem ponto; "1. Atualidades." no começo; "Observação:" que parava a conta; linha solta depois do título de seção; "2. Conhecimentos Específicos" sem dois-pontos) e 8 baixos ("CONCURSO DETRAN", seis lacunas de teste e sobras de comentário). Adiados: 8 itens em `deferred`, os da D250; nenhum apaga conteúdo em silêncio. Recusados: 13, com o motivo no registro acima.

**Nova revisão recomendada: não.** Nenhum achado `high` foi corrigido. O código das D245 a D249 não foi lido por lente independente; cada condição dele tem teste que falha sem ela, conferido por mutação.

**Verificação:**
- `npm test`: 646 de 646. `npm run typecheck`: sem erro.
- e2e completo, um build e três partes, sobre o código final: 247 de 247 (148, 42 e 57). Depois dele, só entrou um teste unitário.
- 12 editais inteiros e em recortes, em duas extrações: as 52 leituras são iguais às de antes da história, matérias e "Fora".
- CPU em 300.000 caracteres: maior tempo, 840 ms (`modUm`; antes, 192), com 414 na metade. Sem segunda leitura, perto de antes (`marcadores` 509 → 500; `materias` 391 → 435). Cabeçalho de quatro linhas, 242 → 127.
- `git diff --stat 03d8a37 -- app/server app/web/src/lembrete.ts app/e2e/app.ts`: vazio.

**Riscos que ficam:**
- As D230 a D232, D236 a D240, D242, D243 e D245 a D249 têm evidência fraca: nenhum dos 12 editais traz matéria em título de módulo ou numerada em minúsculas.
- "Todos os cargos", sem ponto, logo acima de "1. …", ainda deixa em "Fora" as matérias numeradas de antes (primeiro item de `deferred`).
- A troca de janela é simulada no e2e, porque o navegador de teste não perde o foco.
