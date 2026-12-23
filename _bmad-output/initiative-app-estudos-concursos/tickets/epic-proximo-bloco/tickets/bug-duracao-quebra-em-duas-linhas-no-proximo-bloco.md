---
id: 2
type: bug
title: "Duração quebra em duas linhas no próximo bloco"
parent: epic-proximo-bloco
covers: [E03-REQ-02, E03-REQ-14, E03-REQ-16]
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/epic-proximo-bloco-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
after: [1]
refined: true
hitl: false
risk: low
severity: P3
---

# Duração quebra em duas linhas no próximo bloco

## Description

Na tela inicial, a duração do bloco quebra em duas linhas ("40 / min") quando o nome da matéria é longo. Em 375 px, uma palavra única muito longa também passa da borda do painel (F1). A duração deve ficar em uma linha, e o texto deve ficar dentro do painel.

O ticket fecha também quatro lacunas de teste do servidor (F2). O código dessas regras está certo e não muda: só faltam testes que falhem se elas forem alteradas.

## Reproduction

App com banco temporário, Chrome, cadastro concluído com uma só matéria. Medido em 2026-12-23, com blocos de 1 h e de 45 min.

1. Cadastre a matéria com o nome da tabela e abra a tela inicial na largura indicada.
2. Olhe a duração, à direita do nome da matéria, e a borda direita do painel.

| Caso | Nome | 1280 px | 375 px |
| --- | --- | --- | --- |
| A | Matéria "Conhecimentos Específicos de Administração Financeira e Orçamentária Pública" | Duração em 2 linhas | Duração em 2 linhas |
| B | Matéria "Raciocínio Lógico e Matemático" | Certo | Duração em 2 linhas |
| C | Matéria com uma palavra de 67 letras, sem espaço | Duração em 2 linhas | Duração em 2 linhas; o texto passa do painel e a página rola para o lado |
| D | Assunto com uma palavra de 67 letras, sem espaço | Certo | O texto passa do painel e a página rola para o lado |

Esperado em todos: duração em uma linha, texto dentro do painel e página sem rolagem lateral.

## Cause Hypothesis

A duração divide uma linha flexível com o nome da matéria e pode encolher, então o texto dela quebra no espaço. O painel não tem regra para partir palavra maior que a largura dele. É só estilo; os dados estão certos.

## Acceptance Criteria

Tela (F1):

- **BUG-01 (E03-REQ-02) — Duração inteira:** ENQUANTO mostrar um bloco, a tela inicial deve escrever a duração em uma só linha, em 1280 e em 375 px.
- **BUG-02 (E03-REQ-02) — Texto no painel:** SE uma palavra for maior que a largura do painel, ENTÃO a tela inicial deve quebrá-la em linhas dentro do painel.
- **BUG-03 (E03-REQ-02) — Texto completo:** A tela inicial não deve cortar nem abreviar matéria, assunto, atividade ou filtro.
- **BUG-04 — Teste da tela:** QUANDO os e2e rodarem sem a correção, os testes de BUG-01 e BUG-02 devem falhar.

Regras do servidor (F2):

- **BUG-05 (E03-REQ-16) — Faixa trocada:** SE a conferência de faixa trocada for retirada do desfazer, ENTÃO `npm test` deve falhar.
- **BUG-06 (E03-REQ-16) — Em nenhum dia:** SE o desfazer refizer os pendentes quando a faixa não cabe em algum dia, em vez de em nenhum, ENTÃO `npm test` deve falhar.
- **BUG-07 (E03-REQ-16) — Faixa base:** SE a regra de faixa que não cabe deixar de valer para a base, ENTÃO `npm test` deve falhar.
- **BUG-08 (E03-REQ-14) — Tela de ontem:** SE Começar deixar de pôr o ciclo em dia antes de comparar, ENTÃO `npm test` deve falhar.

Sem mudança a fazer:

- **BUG-09 — Prova de que já está certo:** SE a reprodução passar no código atual, ENTÃO quem constrói deve registrar a prova em Notes, no lugar de BUG-01 a BUG-04.

## Invariants & Boundaries

- Must not change: regras, rotas, textos e banco. Se um teste novo falhar no código atual, é defeito novo: relate, não ajuste a regra nem o teste.
- Fora deste ticket: F3 a F10 da retrospectiva e as outras telas.

## Verification

Edital dos casos de BUG-05 e BUG-06: P (peso 20, base), Q (peso 20, base), X e Y (peso 25, específicas, dois assuntos cada). Hoje é quarta-feira, 23 de dezembro de 2026.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01 | Casos A, B e C em 1280 e 375 px | Duração em uma linha | Teste e2e que mede as linhas do texto |
| BUG-01 | Caso A com o bloco em andamento, em 375 px | Duração em uma linha | Teste e2e |
| BUG-02/03 | Casos C e D em 375 px | Texto completo; painel e página sem conteúdo além da largura | Teste e2e que compara largura do conteúdo e largura visível |
| BUG-04 | Mesmos testes, sem a correção de estilo | Falham | Execução registrada no plano |
| BUG-05 | 1 h por dia; X em andamento; X passa a base e Y segue específica; desfazer | Nenhum pendente em faixa diferente da faixa da sua matéria | Teste automático |
| BUG-06 | 1 h por dia e zero no sábado; X em andamento; peso de Y sobe para 60; desfazer | O primeiro pendente da faixa tem o mesmo id, a mesma matéria e o mesmo assunto do bloco desfeito | Teste automático |
| BUG-07 | Base com peso 40 e específica com peso 30, 20 min por dia; base em andamento; o peso dela cai para 10; desfazer | Há pendentes; todos são da específica e têm dia | Teste automático |
| BUG-08 | Tela lida às 23:55; Começar às 00:05, sem nova leitura antes; mesmo limite nos dois dias | O bloco começa sem aviso e com o dia novo como dia planejado | Teste automático |
| BUG-08 | Igual, com limite de 90 min no dia novo e de 60 min no antigo | Aviso de que o próximo bloco mudou; nenhum bloco em andamento | Teste negativo |
| BUG-05 a BUG-08 | Alterar cada regra, uma por vez, e rodar `npm test` | O teste correspondente falha; com a regra de volta, passa | Execução registrada no plano |

Quem constrói abre as capturas dos casos A a D, em 1280 e 375 px, e confere a olho antes de concluir.

Verify: Com a matéria "Raciocínio Lógico e Matemático" em uma janela de 375 px, a duração aparece em uma linha; `npm run typecheck`, `npm test` e `npm run test:e2e` passam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/epic-proximo-bloco.md, section Requirements
- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/epic-proximo-bloco-retrospective.md, section Findings (F1 e F2)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md (D9, D12, D21, D22)
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md, section Layout & Spacing

## Notes

- Lugares apontados pela retrospectiva: `app/web/src/Inicio.tsx:231` e `.topo` em `app/web/src/styles.css:568` (F1); `app/server/ciclo.ts:225` (BUG-05) e `:226` (BUG-06 e BUG-07); `app/server/proximo.ts:76` (BUG-08).
- Os cenários de BUG-05 a BUG-08 foram rodados em 2026-12-23 em uma cópia: passam no código atual e cada um falha com a sua regra alterada.
- BUG-05: use a troca de específica para base. No sentido contrário, o cenário testado passou mesmo sem a regra.
- BUG-06: `conferirVolta` compara só o id, que o SQLite reaproveita. Sem comparar também matéria e assunto, o teste não acusa a troca.
- Os testes alteram a regra só em cópia ou de forma temporária; nenhuma alteração de regra entra no commit.
- Risco low: muda só estilo e testes, sem banco nem regra.
