---
type: epic
title: "Gerar o ciclo de estudos em 2 faixas"
parent: "initiative-app-estudos-concursos"
covers: [CAP-2]
okrs: []
invariants: [INV-2, INV-9]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: []
refined: true
risk: high
---

# Gerar o ciclo de estudos em 2 faixas

## Description

O app monta o ciclo de estudos a partir do cadastro: faixa base (Português, Raciocínio Lógico) em doses diárias e específicas em rotação, ambas dimensionadas pelo tempo de estudo do dia, com prioridade = peso × (1 − acerto limpo). Ao fim do onboarding, entrega o 1º ciclo, visível na tela "Meu ciclo". Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-2.

## Outcome

O usuário nunca decide o que estudar: o ciclo diz a sequência, se ajusta ao tempo do dia e, com atraso, só desloca.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-9 — Atraso desloca:** SE um bloco planejado não for feito, ENTÃO o ciclo deve continuar daquele bloco, sem descartar a sequência.

## Requirements

Tempo de estudo do dia:

- **E02-REQ-01 — Limite por dia:** O app deve permitir informar o limite de estudo de cada dia da semana, inclusive zero para descanso.
- **E02-REQ-02 — Limite faltando:** SE faltar o limite de algum dia ou todos forem zero, ENTÃO o app deve impedir a conclusão do cadastro e apontar a falta.
- **E02-REQ-03 — Tempo do dia:** O app deve usar como tempo de estudo do dia o menor valor entre o limite e o tempo livre.
- **E02-REQ-04 — Cadastro antigo:** SE o cadastro concluído não tiver os limites, ENTÃO o app deve pedi-los em "Meu ciclo" em vez de gerar o ciclo.

Montagem do ciclo:

- **E02-REQ-05 — Primeiro ciclo:** QUANDO o usuário concluir o cadastro, o app deve gerar o 1º ciclo.
- **E02-REQ-06 — Divisão entre faixas:** O app deve dividir o tempo do dia entre base e específicas na proporção da soma dos pesos de cada faixa.
- **E02-REQ-07 — Piso de 15 minutos:** SE a parte de uma faixa no dia ficar abaixo de 15 minutos, ENTÃO o app deve passar esse tempo para a outra faixa.
- **E02-REQ-08 — Tamanho do bloco:** O app deve dividir a parte de cada faixa em blocos iguais de 30 a 60 minutos, no menor número possível.
- **E02-REQ-09 — Bloco menor:** SE a parte da faixa tiver de 15 a 29 minutos, ENTÃO o app deve criar um único bloco com essa duração.
- **E02-REQ-10 — Questões do bloco:** O app deve indicar uma questão a cada 3 minutos do bloco, com mínimo de 10 e máximo de 20.
- **E02-REQ-11 — Rotação:** O app deve dar a cada matéria específica um número de blocos no ciclo proporcional à prioridade, com mínimo de um.
- **E02-REQ-12 — Matéria da base:** O app deve distribuir os blocos da base entre as matérias da faixa na proporção da prioridade.
- **E02-REQ-13 — Ordem por prioridade:** O app deve pôr o primeiro bloco da matéria de maior prioridade antes do primeiro bloco das outras da mesma faixa.
- **E02-REQ-14 — Assunto:** O app deve escolher o assunto de menor acerto limpo da matéria, desempatando pela ordem do edital.
- **E02-REQ-15 — Sem repetir assunto:** O app deve usar todos os assuntos da matéria no ciclo antes de repetir algum.
- **E02-REQ-16 — Assunto novo:** QUANDO o assunto do bloco não tiver registro nem bloco anterior, o app deve reservar o primeiro terço do bloco para leitura ou resumo.

Tela "Meu ciclo":

- **E02-REQ-17 — Ver o ciclo:** O app deve mostrar, a partir de um link na tela inicial, os blocos pendentes em sequência, separados por dia.
- **E02-REQ-18 — Dados do bloco:** O app deve mostrar em cada bloco matéria, assunto, faixa, duração, número de questões e minutos de leitura, quando houver.

O ciclo ao longo do tempo:

- **E02-REQ-19 — Atraso:** QUANDO o dia virar com blocos pendentes, o app deve replanejá-los a partir de hoje na mesma sequência de cada faixa.
- **E02-REQ-20 — Duração no novo dia:** QUANDO um bloco mudar de dia, o app deve recalcular a duração pelo tempo do novo dia.
- **E02-REQ-21 — Edição do cadastro:** QUANDO o usuário salvar edital, pesos, faixa base, limites ou semana-tipo, o app deve refazer os blocos pendentes.
- **E02-REQ-22 — Blocos feitos:** O app deve manter sem alteração os blocos feitos ou em andamento ao refazer o ciclo.
- **E02-REQ-23 — Ciclo seguinte:** QUANDO todos os blocos específicos do ciclo estiverem feitos, o app deve gerar o ciclo seguinte.
- **E02-REQ-24 — Prioridade atualizada:** QUANDO gerar um ciclo, o app deve calcular a prioridade como peso × (1 − acerto limpo) dos registros até aquele momento.
- **E02-REQ-25 — Estável no meio:** O app deve manter a sequência do ciclo atual quando um registro novo mudar o acerto limpo.
- **E02-REQ-26 — Prova passada:** SE a data da prova tiver passado, ENTÃO o app deve pedir uma nova data em vez de planejar blocos.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Limite por dia no cadastro e 1º ciclo na tela "Meu ciclo" | E02-REQ-01 a E02-REQ-18 | — | — |
| **2** | Ciclo que se mantém: atraso, edição e ciclo seguinte pelo acerto | E02-REQ-19 a E02-REQ-26 | INV-2, INV-9 | — |

## Done when

- Ao concluir o onboarding, o app entrega um 1º ciclo com as duas faixas, visível em "Meu ciclo" (CAP-1, CAP-2).
- Com o mesmo edital, um dia com menos tempo de estudo recebe menos minutos em cada faixa que um dia com mais.
- Com acerto limpo diferente em duas matérias de mesmo peso, a de menor acerto aparece antes no ciclo seguinte (INV-2).
- Um bloco não feito continua no dia seguinte sem perder a sequência (INV-9).
- Editar um peso refaz os pendentes e mantém os blocos feitos.

## Boundaries

- Non-goal: inserir revisões do caderno de erros no início da sessão — épico 6.
- Non-goal: cenários de recuperação de atraso (SHOULD v1.1).
- Non-goal: botão Começar e tela "Próximo bloco" — épico 3.
- Non-goal: encaixar blocos em horários do dia; o ciclo só usa o total de minutos.
- Touch point: acerto limpo por matéria e assunto — lido dos registros; owner: epic-registro-de-bloco.
- Touch point: estado "em andamento" e "feito" do bloco — lido pelo ciclo; owners: epic-proximo-bloco, epic-registro-de-bloco.
- Touch point: cadastro — ganha o limite de estudo por dia; owner: epic-onboarding.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-2)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Modelo de dados
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md

## Notes

- Decision: 2026-12-23 (usuário) — o usuário informa um limite de estudo por dia da semana; o ciclo nunca passa dele nem do tempo livre.
- Decision: 2026-12-23 (usuário) — blocos de 30 a 60 min, com 10 a 20 questões conforme a duração.
- Decision: 2026-12-23 (usuário) — base e específicas dividem o dia pelo peso; em dia curto a base pode ter bloco menor que 30 min, com piso de 15 min.
- Decision: 2026-12-23 (usuário) — a prioridade define quantos blocos a matéria recebe, e toda matéria específica aparece pelo menos uma vez por ciclo.
- Decision: 2026-12-23 (usuário) — dentro da matéria, o pior acerto limpo vem primeiro; assunto nunca estudado vale 0.
- Decision: 2026-12-23 (usuário) — cada bloco é de questões; em assunto novo, o primeiro terço é de leitura ou resumo.
- Decision: 2026-12-23 (usuário) — editar o cadastro refaz os pendentes na hora; acerto novo só vale no ciclo seguinte.
- Decision: 2026-12-23 (usuário) — o ciclo aparece numa tela própria e permanente, "Meu ciclo".
- Decision: 2026-12-23 — sem PRD do épico: projeto pessoal, e o usuário respondeu às regras em aberto no refinamento.
- Decision: 2026-12-23 (usuário confirmou) — antes do primeiro registro, o acerto limpo de cada matéria e assunto vale 0, então a prioridade inicial é só o peso.
- Decision: 2026-12-23 (usuário confirmou) — o piso de 15 minutos vale para as duas faixas; um dia com menos de 15 minutos de estudo não recebe blocos.
- Decision: 2026-12-23 (usuário confirmou) — no dia, os blocos da base vêm antes dos específicos.
- Decision: 2026-12-23 (usuário confirmou) — com atraso, os blocos da base não se acumulam; cada dia recebe só a dose daquele dia, começando pelo bloco que ficou para trás.
- Decision: 2026-12-23 (usuário confirmou) — o limite passa a ser obrigatório no cadastro, na aba Semana-tipo, e o modelo de dados ganha onde guardá-lo.
- Decision: 2026-12-23 (usuário confirmou) — depois da data da prova o app não planeja blocos e pede uma nova data (E02-REQ-26).
- Decision: 2026-12-23 — a história 1 espera as histórias 1.1 e 1.2, e não o fechamento do épico 1 inteiro; a história 2 espera a 1, que gera o ciclo que ela mantém.
