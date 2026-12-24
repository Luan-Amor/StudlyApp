---
id: 2
type: story
title: "Abrir o painel de entregas"
parent: epic-painel-de-entregas
covers: [E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-14, E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20]
okrs: []
invariants: [INV-2, INV-3, INV-4, INV-5, INV-10, INV-11]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1]
refined: true
hitl: false
risk: medium
---

# Abrir o painel de entregas

## Description

O usuário abre o painel e vê blocos concluídos, tópicos fechados e acerto limpo por matéria e, abaixo, as horas previstas e feitas da semana. Usa a conta de tópicos fechados da história 1.

## Requirements

Entregas:

- **E05-REQ-11 — Abrir:** O app deve oferecer o link "Minhas entregas" na tela inicial, com ou sem bloco em andamento.
- **E05-REQ-11 — Voltar:** O painel deve oferecer "Voltar à tela inicial", sem perder o rascunho do registro.
- **E05-REQ-12 — Blocos:** O painel deve mostrar o total de blocos com 10 ou mais questões novas, incluídos os de itens retirados do edital.
- **E05-REQ-13 — Tópicos:** O painel deve mostrar, por matéria e no total, os tópicos fechados e o total de tópicos, pela conta da história 1.
- **E05-REQ-14 — Acerto por matéria:** O painel deve mostrar, por matéria, o acerto limpo dos assuntos do edital e a quantidade de questões novas.
- **E05-REQ-14 — Acerto total:** O painel deve mostrar o acerto limpo de todas as questões novas já registradas, com a quantidade.
- **E05-REQ-14 — Itens retirados:** SE houver questões de itens retirados do edital, ENTÃO o painel deve mostrá-las em uma linha própria.
- **E05-REQ-14 — Para baixo:** O painel deve arredondar o acerto limpo para baixo, em porcentagem inteira.
- **E05-REQ-15 — Sem registros:** SE uma matéria ou o total não tiver questão nova, ENTÃO o painel deve dizer isso, sem mostrar 0%.
- **E05-REQ-16 — Falha:** SE o painel não abrir, ENTÃO o app deve avisar e oferecer "Tentar de novo".

Horas:

- **E05-REQ-17 — Semana:** O painel deve mostrar, abaixo das entregas, as horas previstas e feitas da semana, no total e por dia, de segunda a domingo.
- **E05-REQ-17 — Previsto:** O app deve usar como previsto o tempo de estudo de cada dia no cadastro atual.
- **E05-REQ-17 — Antes do cadastro:** SE o dia for anterior à conclusão do cadastro, ENTÃO o painel deve mostrá-lo sem horas previstas.
- **E05-REQ-18 — Ativo e passivo:** O painel deve mostrar as horas feitas separadas em ativo e passivo.
- **E05-REQ-19 — Dia do início:** O app deve contar as horas de cada registro no dia em que o bloco começou.
- **E05-REQ-19 — Todos os registros:** O app deve contar as horas de blocos não concluídos e de itens retirados do edital.
- **E05-REQ-20 — Semanas anteriores:** O painel deve permitir voltar, uma a uma, até a semana do primeiro registro.
- **E05-REQ-20 — Semana atual:** ENQUANTO a semana atual estiver aberta, o painel não deve oferecer a seguinte.

## Telas e textos

Nomes e números são exemplos.

| Situação | Texto |
| --- | --- |
| Link na tela inicial e título | "Minhas entregas" |
| Totais | "12 blocos concluídos" · "4 de 30 tópicos fechados" · "Acerto limpo: 71% em 168 questões novas" |
| Linha de matéria | "Português" · "2 de 8 tópicos" · "74% em 60 questões" |
| Matéria sem questão | "Ainda sem questões registradas" |
| Nenhum registro | "Ainda sem questões registradas. Conclua um bloco para ver seu acerto limpo." |
| Itens retirados | "Itens retirados do edital" · "50% em 14 questões" |
| Semana | "Semana de 21 a 27 de dezembro" · "Feitas 6 h 30 min de 14 h previstas" · "Ativo 5 h · Passivo 1 h 30 min" |
| Dia | "Segunda" · "1 h 20 min de 2 h" · "Ativo 1 h · Passivo 20 min" |
| Dia sem previsão | "Terça" · "40 min" |
| Trocar de semana | "Semana anterior" · "Próxima semana" |
| Abrindo | "Abrindo suas entregas…" |
| Falha | "Não consegui abrir suas entregas. Confira se o app ainda está rodando e tente de novo." |

As horas ficam no fim da página, em texto de apoio, sem cor de alerta quando o feito é menor que o previsto. Sem gráficos nesta versão.

## Invariants & Boundaries

- Binding invariants: `INV-2`, `INV-3`, `INV-4`, `INV-5`, `INV-10`, `INV-11`
- Must not change: a tela inicial continua com um só botão primário; "Meu ciclo" continua só com os pendentes.
- Fora desta história: relatório semanal, projeção até a prova e tela de constância (v1.1); lista ou correção de registros antigos; reabrir pelo caderno de erros (épico 6).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-11 | Abrir com o formulário de registro preenchido; voltar | O painel abre; o rascunho continua | Teste e2e |
| E05-REQ-12 | Registros com 10, 14 e 9 novas; um dos válidos em assunto retirado | 2 blocos concluídos | Teste automático |
| E05-REQ-13 | O mesmo banco da história 1, com 2 tópicos fechados | Soma das matérias igual ao total e coerente com a barra | Teste automático |
| E05-REQ-14 | Matéria com 10 novas, 7 limpas, e 9 novas, 3 limpas | "52% em 19 questões" (10 ÷ 19) | Teste automático |
| E05-REQ-14 | Mais 14 novas, 7 limpas, em assunto retirado | Linha própria com 50% em 14; total de 51% em 33 (17 ÷ 33) | Teste automático |
| E05-REQ-15 | Nenhum registro; só uma matéria com registro | Textos de vazio, sem "0%" de acerto | Teste e2e |
| E05-REQ-16 | A busca falha; "Tentar de novo" com o servidor de volta | Aviso; depois o painel | Teste e2e |
| E05-REQ-17 | Limite de 2 h de segunda a sexta, 0 no fim de semana, com tempo livre maior | Total previsto de 10 h | Teste automático |
| E05-REQ-17 | O mesmo, com o cadastro concluído na quarta | Segunda e terça sem previsão; total de 6 h | Teste automático |
| E05-REQ-17 | Mudar o limite para 3 h e abrir a semana passada | Previsto da semana passada usa 3 h por dia | Teste automático |
| E05-REQ-18, INV-10 | Bloco de 60 min gravado como 20 de leitura e 40 de questões | Ativo 40 min, passivo 20 min, feitas 1 h | Teste automático |
| E05-REQ-19 | Bloco começado no domingo às 23:40, com 40 min | Os 40 min ficam no domingo e naquela semana | Teste automático |
| E05-REQ-19 | Bloco com 5 novas e 30 min; bloco de matéria retirada com 20 min | 50 min feitos | Teste automático |
| E05-REQ-20 | Primeiro registro há 2 semanas; e nenhum registro | Volta 2 semanas e para; sem registro, só a semana atual | Teste e2e |
| INV-11 | Painel em 1280 e 375 px | Barra no topo, sem rolagem lateral | Teste e2e |

Verify: Com registros em duas semanas, o painel mostra blocos, tópicos, acerto limpo e horas iguais a uma conta manual, e a semana anterior abre pelo botão.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/epic-painel-de-entregas.md, sections Requirements e Notes
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Risco medium: só leitura; um número errado confunde, mas não perde dado.
- Decision: 2026-12-24 — a tela se chama "Minhas entregas" e não tem gráficos nesta versão (usuário aprovou).
- Decision: 2026-12-24 — a linha de cada matéria conta só os assuntos que estão no edital, como na prioridade do ciclo; o total conta tudo (usuário aprovou).
- Sem dependência npm nova e sem mudança no banco.
