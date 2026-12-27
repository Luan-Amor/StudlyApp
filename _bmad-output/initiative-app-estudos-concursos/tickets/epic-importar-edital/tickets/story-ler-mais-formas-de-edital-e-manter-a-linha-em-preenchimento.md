---
id: 3
type: story
title: "Ler mais formas de edital e manter a linha em preenchimento"
parent: epic-importar-edital
covers: [E08-REQ-02, E08-REQ-03, E08-REQ-09, E08-REQ-12, E08-REQ-37]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1]
refined: true
hitl: false
risk: medium
---

# Ler mais formas de edital e manter a linha em preenchimento

## Description

Quem cola um edital com cabeçalho de várias linhas, matéria em título de módulo ou matéria numerada recebe a lista certa. Quem adiciona uma linha pode começar pelo peso ou por Base. São ajustes no que a história 1 entregou, feitos antes da história 2, em que um erro de leitura tira do edital itens com registros.

## Requirements

Os textos do [épico](../epic-importar-edital.md) valem como estão. As regras exatas estão nas D229 a D233 e, onde elas foram completadas, nas D236 a D250. Detalhes:

- **E08-REQ-09 — Símbolos:** O app deve tratar "C", "C++" e "C#" como nomes diferentes (D229).
- **E08-REQ-09 — Símbolo solto:** O app deve manter iguais "Word+Excel" e "Word Excel", e "TI + redes" e "TI redes".
- **E08-REQ-02 — Cabeçalho de várias linhas:** O app deve tirar inteiro o cabeçalho de até quatro linhas que se repete junto do número em três ou mais páginas (D230).
- **E08-REQ-12 — Cada linha uma vez:** O app deve mostrar uma vez, nas partes de fora, cada linha do cabeçalho retirado.
- **E08-REQ-02 — Módulo e bloco:** QUANDO um título de módulo ou bloco trouxer um nome e a conta começar em 1, o app deve criar a matéria (D231).
- **E08-REQ-02 — Anexo:** O app deve continuar tratando todo título de anexo como título de seção.
- **E08-REQ-02 — Segunda leitura:** SE nenhuma matéria tiver título próprio, ENTÃO o app deve tentar os títulos de módulo e os numerados (D231 e D232).
- **E08-REQ-02 — Quando vale:** O app só deve aceitar a segunda leitura se ela tiver matéria da faixa base.
- **E08-REQ-03 — Contrato:** O app deve dar, nos 5 trechos e nos 112 casos de `exemplos-de-edital.md`, a saída escrita ali.
- **E08-REQ-37 — A linha:** O app deve considerar da linha da matéria o nome, o peso, Base e "×".
- **E08-REQ-37 — Assunto e tópico:** O app deve considerar da linha do assunto o nome, "×" e "Adicionar tópico"; da linha do tópico, o nome e "×".
- **E08-REQ-37 — Ao sair:** QUANDO o foco sair da linha de um item ainda vazio, o app deve tirá-lo, com a espera do clique da D224.
- **E08-REQ-37 — Só Base:** O app deve tratar como vazia a matéria sem nome, sem peso e sem assunto, mesmo com Base marcada.
- **E08-REQ-37 — Onde vale:** O app deve usar essa regra na conferência e na tela do edital.

## Invariants & Boundaries

- Binding invariants: nenhuma nova; a barra "% do edital fechado" e a leitura sem rede ficam como na história 1.
- Must not change: a saída dos 5 trechos e dos casos 1 a 52; os textos da tela; as ações da D224; o esquema do banco e a API.
- A leitura continua uma função pura, sem custo quadrático em 300.000 caracteres.
- Fora desta história: importar com matéria no edital (história 2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-02, 03, 09, 12 | Os 5 trechos e os 112 casos de `exemplos-de-edital.md` | A árvore, a Base e as partes de fora escritas ali, iguais | Teste automático |
| E08-REQ-09 | "F" e "F#"; "C++11" e "C11"; "C++." e "c++"; "C ++" e "C" | Diferentes; diferentes; iguais; iguais | Teste automático |
| E08-REQ-02 | Textos de 300.000 caracteres que obrigam a segunda leitura e que repetem cabeçalhos de quatro linhas | Dentro do limite de tempo dos outros testes; metade do texto leva cerca de metade do tempo | Teste automático |
| E08-REQ-37 | Nas duas telas, linha nova sem nome: clique de mouse no peso, digitar 10, voltar ao nome e digitar "Ética" | A linha fica, com nome e peso | Teste e2e com mouse |
| E08-REQ-37 | Linha nova sem nome: clique em Base; depois, clique fora da linha | Fica, com Base marcada; sai depois do clique | Teste e2e com mouse |
| E08-REQ-37 | Linha nova sem nome: Tab por nome, peso, Base e "×"; mais um Tab | Fica em cada passo; sai na hora no último | Teste e2e |
| E08-REQ-37 | Linha nova sem nome: Shift+Tab a partir do nome | Sai na hora | Teste e2e |
| E08-REQ-37 | Assunto novo sem nome: Tab até "Adicionar tópico" e Enter | O tópico entra nele, com o foco | Teste e2e |

Verify: colar `1. Língua Portuguesa: Crase.` e `2. Informática: Redes. Dados.`, em duas linhas, mostra Língua Portuguesa, com Base, e Informática. Na conferência, adicionar uma matéria e digitar o peso antes do nome mantém os dois.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D205, D214, D216, D222 a D224, D229 a D233 e D236 a D250)
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Edital
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Component Patterns, State Patterns, Voice and Tone

## Notes

- Decision: 2026-12-26 (agente, D229) — "+" e "#" colados à direita de uma letra, sem letra depois, fazem parte do nome: "C", "C++" e "C#" são diferentes.
- Decision: 2026-12-26 (agente, D230) — cabeçalho de até quatro linhas sai inteiro se repetido em três ou mais páginas. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D231) — título de módulo ou bloco traz o nome da matéria se a conta começa em 1; anexo, nunca. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D232) — "1. Língua Portuguesa: Crase." só é matéria numa segunda leitura, quando nenhuma tem título próprio, e se houver matéria de Base. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D233) — a linha nova sem nome fica enquanto o foco estiver em qualquer controle dela.
- Decision: 2026-12-26 (agente, D236) — a segunda leitura só vale se uma matéria achada tiver nome de Base de verdade, e não um que só cite Português. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D237) — em "Conhecimentos específicos", linhas numeradas que não são todas matérias são itens dela. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D238) — uma linha numerada que não serve de matéria não para a conta das seguintes. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D239) — título de módulo não conta como título próprio. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D240 e D243) — módulo de nome genérico seguido de matérias numeradas é seção, menos se a primeira matéria do texto veio em maiúsculas. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D241) — o cabeçalho colado desde o alto da página, com o número no pé, fica como antes.
- Decision: 2026-12-26 (agente, D242) — a linha vizinha do cabeçalho só sai se disser de quem é o edital: na dúvida, ela fica à vista. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D244) — os casos 75 a 101 entram no contrato.
- Decision: 2026-12-26 (agente, D245) — a matéria numerada vale também depois de linha comprida sem ponto no fim; basta continuar o número. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D246) — a conta das matérias anda também pelas linhas numeradas que ficam em "Fora", como "1. Atualidades." no começo do texto. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D247) — "2. Conhecimentos Específicos", sozinho na linha e sem pontuação no fim, é título de seção. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D248) — módulo com a conta seguindo a das matérias numeradas de cima é seção, e não matéria. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D249) — depois de título de seção, o 1 pode recomeçar enquanto nenhuma matéria abriu, mesmo com linha no meio. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D250) — os casos 102 a 112 entram no contrato; oito formas ficam adiadas em `deferred-work.md`.
- Decision: 2026-12-26 (agente) — risco médio: muda uma leitura e uma tela já entregues, sem tocar banco nem gravação; o que for lido errado o usuário vê na conferência.
- Testes que mudam por decisão, e só estes: em `app/shared/importar.test.ts`, a contagem de casos vai de 52 a 112; em `app/e2e/importar.spec.ts`, no teste "a linha vazia espera o clique; … com Tab, sai na hora", o trecho final do Tab.
- Nesse trecho, Tab leva ao peso e a linha fica (5 linhas); de volta ao nome, Shift+Tab a tira na hora (4 linhas). Ajuste o nome do teste e o comentário de `materiaSemNome`, que deixa de ser verdade.
- No Tab, o destino vem em `relatedTarget`: durante o `blur`, `document.activeElement` ainda não é ele.
- Casos que a leitura de hoje reprova: 53, 55, 56, 59 a 62 e 67 a 70. Nos outros novos, a regra não deve agir.
- Evidência fraca: só um dos 12 atos estudados tem cabeçalho de várias linhas, e nenhum traz matéria em título de módulo. Por isso as D230 a D232 estão marcadas para o usuário conferir.
- Mudanças posteriores (D252 a D256, D261 e D265 a D267) são da correção 5: casos 113 a 127, título em minúsculas acima das numeradas, número depois de "Título" (D266), item 1 logo abaixo do título, e a D247 só para "Conhecimentos Específicos".
