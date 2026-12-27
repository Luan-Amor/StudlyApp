---
id: 5
type: bug
title: "Linha solta, item 1 e número de \"Título\" estragam a leitura de matérias numeradas"
parent: epic-importar-edital
covers: [E08-REQ-02, E08-REQ-03, E08-REQ-12]
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [4]
refined: true
hitl: false
risk: medium
severity: P2
---

# Linha solta, item 1 e número de "Título" estragam a leitura de matérias numeradas

## Description

R3 a R5 e R7 a R9: textos com matérias numeradas em minúsculas são lidos errado por causa de uma linha solta, do item 1 ou do número de "Título", e subitens de um assunto só com símbolos somem. R6: condições da leitura sem teste. A correção estreita ou tira exceções e só mexe em `app/shared/importar.ts` e nos testes dela.

## Reproduction

Rodado pela retrospectiva em `ec70ef0`; as entradas estão nos casos do contrato:

| Achado | Caso | Atual |
| --- | --- | --- |
| R3 | 113 a 115 | A linha solta em minúsculas vira a única matéria, com as outras como assuntos |
| R4 | 122 | "1. Língua Portuguesa:" vai para "Fora", e o item 1 dela vira matéria |
| R5 | 119 e 120 | Nasce a matéria "Municípios", que engole a seguinte |
| R7 | 127 | "Reticências" e "Supressão" somem, sem ir para "Fora" |
| R8 | 123 | O texto é recusado |
| R9 | 124 | O item "2. Conhecimentos básicos" vira seção, e os itens seguintes vão para "Fora" |

Esperado: a saída escrita em `exemplos-de-edital.md`.

## Cause Hypothesis

- `lerTitulo` aceita a linha solta em minúsculas seguida de "1." sem olhar se a de baixo já começa as matérias numeradas.
- `lerNumerada` deixa o 1 recomeçar logo abaixo de um título, e aceita número que é da palavra que acabou a linha de cima.
- A D247 vale para nomes demais. `Assuntos.juntar` descarta o assunto sem nome com o que há dentro.

## Acceptance Criteria

- **BUG-01 (E08-REQ-03) — Título das numeradas:** SE uma linha solta em minúsculas vier logo acima de "1. Língua Portuguesa: …", ENTÃO o app deve mostrá-la em "Fora" (D252).
- **BUG-02 (E08-REQ-03) — Número da palavra de cima:** SE a linha de cima acabar em "Título", ENTÃO o app não deve abrir matéria com número sem ponto (D253 e D266).
- **BUG-03 (E08-REQ-03) — Item 1 do título:** SE o item 1 vier logo abaixo do título de uma matéria, ENTÃO o app deve lê-lo como assunto dela (D254).
- **BUG-04 (E08-REQ-03) — Específicos numerados:** O app deve ler "2. Conhecimentos Específicos", sozinho na linha e depois de matéria, como título de seção (D255 e D267).
- **BUG-05 (E08-REQ-03) — Básicos e gerais:** O app deve ler "2. Conhecimentos básicos" e "2. Conhecimentos gerais", sem dois-pontos, como item.
- **BUG-06 (E08-REQ-12) — Subitens sem assunto:** SE o assunto não tiver letra nem número, ENTÃO o app deve transformar cada subitem dele em assunto (D256).
- **BUG-07 (E08-REQ-02) — Condições sem uso:** A leitura não deve ter as condições que a D261 manda tirar.
- **BUG-08 (E08-REQ-02) — Condição com teste:** Cada condição das D246, D247 e D252 a D256 deve ter um teste que falha sem ela.
- **BUG-09 (E08-REQ-03) — Editais reais:** O app deve ler os 12 editais inteiros com as mesmas matérias de antes desta correção.

## Invariants & Boundaries

- Must not change: a saída dos 5 trechos e dos casos 1 a 112; a tela; o banco e a API. A leitura continua função pura, sem custo quadrático em 300.000 caracteres.
- Não some exceções novas: se um texto pedir outra regra, registre como adiado.
- Fora deste ticket: R10 e as formas da D250 que restam, inclusive "TODOS OS CARGOS" em maiúsculas.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01 a 06 | Os 5 trechos e os 127 casos de `exemplos-de-edital.md` | A árvore, a Base e as partes de fora escritas ali, iguais | Teste automático |
| BUG-07, 08 | A tabela "Um teste por condição", abaixo | A saída escrita; tirar cada condição, uma de cada vez, reprova ao menos um caso ou teste | Teste automático; mutação feita à mão, com a lista no plano |
| BUG-09 | Os 12 editais da pesquisa da história 1, inteiros, no código de antes e no novo | As mesmas matérias, na mesma ordem | Comparação rodada pelo construtor, com o resultado no plano |
| E08-REQ-05 | Os textos de 300.000 caracteres que já existem | Dentro do limite de hoje | Teste automático |

Um teste por condição, em `app/shared/importar.test.ts`:

| O que protege | Entrada | Saída |
| --- | --- | --- |
| D246: o número sozinho na linha anda a conta com o texto da linha de baixo | `1. Língua Portuguesa: Crase.⏎2.⏎Atualidades.⏎3. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Atualidades *(=)*<br>**Informática**: Redes *(=)* |
| D246: número seguido de minúscula não anda a conta | `1. Língua Portuguesa: Crase, em no mínimo⏎2 textos.⏎3. Verbo: tempos.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase, em no mínimo / 2 textos / Verbo: tempos *(=)*<br>**Informática**: Redes *(=)* |
| D246: o título de seção sem número não apaga a conta | `1. Língua Portuguesa: Crase.⏎2. Atualidades.⏎CONHECIMENTOS ESPECÍFICOS⏎3. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase / Atualidades *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: CONHECIMENTOS ESPECÍFICOS |
| D246: só o 1 recomeça a conta em nome que autoriza | `1. Informática: Redes.⏎5. Português: variação.⏎2. Língua Portuguesa: Crase.` | **Informática**: Redes / Português: variação *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)* |
| D246: depois de uma matéria que autoriza, o 1 é item | `1. Língua Portuguesa: Crase.⏎1. Português: variação.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Português: variação *(=)*<br>**Informática**: Redes *(=)* |
| D246: o 1 só recomeça com nome que autoriza | `1. Informática: itens abaixo.⏎1. Redes: LAN.⏎2. Língua Portuguesa: Crase.` | **Informática**: Itens abaixo / Redes: LAN *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)* |
| D247: só na segunda leitura | `Informática: Redes.⏎2. Conhecimentos Específicos⏎3. Dados: tipos.` | **Informática**: Redes / Conhecimentos Específicos / Dados: tipos *(=)* |
| D247: …e não depois de matéria em maiúsculas | `MÓDULO I – LÍNGUA PORTUGUESA⏎1. Crase⏎2. Conhecimentos específicos⏎3. Vírgula` | **Língua Portuguesa** (Base): Crase / Conhecimentos específicos / Vírgula *(=)* |
| D247: …e com o número de um nível | `1. Língua Portuguesa: Crase.⏎1.1 Conhecimentos Específicos⏎1.2 Vírgula.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Conhecimentos Específicos / Vírgula *(=)*<br>**Informática**: Redes *(=)* |
| D247: …sem ponto nem outras palavras | `1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos.⏎3. Conhecimentos específicos de redes⏎4. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Conhecimentos Específicos / Conhecimentos específicos de redes *(=)*<br>**Informática**: Redes *(=)* |
| D252: o título com conteúdo na linha continua matéria | `Informática: Redes⏎1. Língua Portuguesa: Crase.⏎2. Direito Penal: Crime.` | **Informática**: Redes / Língua Portuguesa: Crase / Direito Penal: Crime *(=)* |
| D253: logo abaixo de título de seção, o número é de matéria | `ANEXO⏎1 Língua Portuguesa: Crase.⏎2 Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: ANEXO |
| D253: …e anda a conta | `ANEXO⏎1 Atualidades.⏎2 Língua Portuguesa: Crase.⏎3 Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: ANEXO / 1 Atualidades. |
| D246: a conta anda também depois de matéria sem número | `Módulo I – Língua Portuguesa⏎Crase.⏎2. Conhecimentos Básicos:⏎3. Atualidades.⏎4. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 2. Conhecimentos Básicos: / 3. Atualidades. |
| D256: subitens numerados de um item só com símbolos viram assuntos | `PORTUGUÊS⏎1 Crase.⏎2 “...”.⏎2.1 Reticências.⏎2.2 Supressão.` | **Português** (Base): Crase / Reticências / Supressão *(=)* |

Verify: colar "Conteúdo Programático", `1. Língua Portuguesa: Crase.` e `2. Informática: Redes. Dados.`, uma por linha, mostra duas matérias, e a primeira linha em "Partes do texto que ficaram de fora".

## References

- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md, section Findings (R3 a R9)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D205, D216, D232, D236 a D250, D252 a D256, D261 e D265 a D267)
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md (casos 113 a 127)

## Notes

- Decision: 2026-12-26 (agente, D252) — linha em minúsculas sozinha, logo acima de matérias numeradas que começam por nome que autoriza, vai para "Fora".
- Decision: 2026-12-26 (agente, D253) — número sem ponto, abaixo de linha que acaba em "Título", não é matéria nem anda a conta. Só essa palavra vale (D266).
- Decision: 2026-12-26 (agente, D254) — logo abaixo de um título de matéria, o 1 é conteúdo dele.
- Decision: 2026-12-26 (agente, D255) — só "Conhecimentos Específicos", numerado e depois de matéria, é título de seção sem dois-pontos. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D256) — subitem de assunto sem nome vira assunto, em vez de sumir.
- Decision: 2026-12-26 (agente, D261) — saem as condições da leitura sem texto que as exija; o resto das formas raras continua adiado.
- Decision: 2026-12-26 (agente, D265) — "cargo A" no fim da linha de cima não pede o número da de baixo.
- Decision: 2026-12-26 (agente, D266) — só "Título" pede o número da linha de baixo; sai a exceção para título de seção.
- Decision: 2026-12-26 (agente, D267) — "Conhecimentos Específicos" numerado também é título abaixo de título de cargo, se alguma matéria já abriu no texto.
- Decision: 2026-12-26 (agente) — risco médio: função pura, sem gravação; o que for lido errado o usuário vê na conferência. Vem depois da correção 4 só pela ordem de construção.
- O código do commit `38c6ebc` reprova os casos 113, 114, 115, 119, 120, 122, 123, 124, 126 e 127. Os 116, 117, 118, 121 e 125 são de proteção.
- Testes que mudam por decisão, em `app/shared/importar.test.ts`: a contagem vai de 112 a 127; em "D247: com ponto no fim ou com mais palavras…", "Conhecimentos básicos de redes" passa a "Conhecimentos específicos de redes"; em "D247: …e também depois de matéria em maiúsculas", "Conhecimentos gerais" passa a "Conhecimentos específicos". Sem essa troca, os dois deixam de proteger a regra.
- O último teste da tabela fica só como teste unitário: no contrato, ele atrapalha o teste de textos sorteados.
- Ao concluir, marque `resolved` em `deferred-work.md` o item "Todos os cargos", sem ponto (caso 115).
