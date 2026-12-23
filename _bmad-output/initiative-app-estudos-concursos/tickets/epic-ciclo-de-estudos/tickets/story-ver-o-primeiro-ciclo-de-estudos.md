---
id: 1
type: story
title: "Ver o primeiro ciclo de estudos"
parent: epic-ciclo-de-estudos
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["1.1", "1.2"]
refined: true
hitl: false
risk: high
---

# Ver o primeiro ciclo de estudos

## Description

O usuário informa o limite de estudo de cada dia e, ao concluir o cadastro, vê em "Meu ciclo" os blocos das duas faixas, dimensionados pelo tempo de cada dia. Entrega à história 2 o ciclo gravado.

## Requirements

- **E02-REQ-01 — Limite por dia:** O app deve permitir informar, no passo e na aba Semana-tipo, o limite de estudo de cada dia da semana.
- **E02-REQ-01 — Descanso:** O app deve aceitar limite zero como dia sem estudo.
- **E02-REQ-01 — Valor inválido:** SE o limite for negativo, não numérico ou maior que 24 horas, ENTÃO o app deve recusá-lo e explicar o motivo.
- **E02-REQ-01 — Persistência:** O app deve manter os limites depois de fechar o navegador ou reiniciar o computador.
- **E02-REQ-02 — Limite faltando:** SE faltar o limite de algum dia, ENTÃO o app deve impedir a conclusão e apontar os dias.
- **E02-REQ-02 — Semana sem estudo:** SE os sete limites forem zero, ENTÃO o app deve impedir a conclusão e explicar o motivo.
- **E02-REQ-03 — Tempo do dia:** O app deve usar como tempo de estudo do dia o menor valor entre o limite e o tempo livre.
- **E02-REQ-04 — Cadastro antigo:** SE o cadastro concluído não tiver os limites, ENTÃO "Meu ciclo" deve levar ao preenchimento deles.
- **E02-REQ-04 — Gerar depois:** QUANDO os limites que faltavam forem salvos, o app deve gerar o 1º ciclo.
- **E02-REQ-05 — Primeiro ciclo:** QUANDO o usuário concluir o cadastro, o app deve gravar o 1º ciclo com blocos a partir de hoje.
- **E02-REQ-06 — Divisão entre faixas:** O app deve dar à base o tempo do dia × peso da base ÷ peso total, arredondado ao minuto.
- **E02-REQ-06 — Resto:** O app deve dar às específicas o restante do tempo do dia.
- **E02-REQ-06 — Faixa única:** SE uma das faixas não tiver matérias, ENTÃO o app deve dar todo o tempo do dia à outra.
- **E02-REQ-07 — Piso:** SE a parte de uma faixa ficar abaixo de 15 minutos, ENTÃO o app deve passar esse tempo para a outra faixa.
- **E02-REQ-07 — Dia sem blocos:** SE o tempo de estudo do dia for menor que 15 minutos, ENTÃO o app não deve planejar blocos nesse dia.
- **E02-REQ-08 — Tamanho do bloco:** O app deve dividir a parte da faixa no menor número de blocos de até 60 minutos.
- **E02-REQ-08 — Blocos iguais:** O app deve manter em no máximo 1 minuto a diferença entre blocos da mesma faixa no dia.
- **E02-REQ-09 — Bloco menor:** SE a parte da faixa tiver de 15 a 29 minutos, ENTÃO o app deve criar um único bloco com essa duração.
- **E02-REQ-10 — Questões:** O app deve indicar duração ÷ 3 questões, arredondado ao inteiro, entre 10 e 20.
- **E02-REQ-11 — Rotação:** O app deve dar a cada específica prioridade ÷ menor prioridade blocos por ciclo, arredondado ao inteiro, com mínimo de um.
- **E02-REQ-12 — Matéria da base:** O app deve distribuir os blocos da base entre as matérias da faixa na proporção da prioridade.
- **E02-REQ-13 — Ordem por prioridade:** O app deve pôr o primeiro bloco de cada matéria em ordem decrescente de prioridade dentro da faixa.
- **E02-REQ-13 — Ordem no dia:** O app deve pôr os blocos da base antes dos específicos em cada dia.
- **E02-REQ-14 — Assunto:** O app deve escolher o assunto de menor acerto limpo da matéria, desempatando pela ordem do edital.
- **E02-REQ-15 — Sem repetir:** O app deve usar todos os assuntos da matéria no ciclo antes de repetir algum.
- **E02-REQ-16 — Assunto novo:** QUANDO o assunto não tiver registro nem bloco anterior, o app deve indicar o primeiro terço do bloco como leitura ou resumo.
- **E02-REQ-17 — Abrir:** O app deve oferecer na tela inicial um link para "Meu ciclo".
- **E02-REQ-17 — Sequência:** "Meu ciclo" deve mostrar os blocos pendentes em sequência, separados por dia.
- **E02-REQ-18 — Dados do bloco:** "Meu ciclo" deve mostrar em cada bloco matéria, assunto, faixa, duração e número de questões.
- **E02-REQ-18 — Leitura:** QUANDO o assunto do bloco for novo, "Meu ciclo" deve mostrar os minutos de leitura.

## Invariants & Boundaries

- Binding invariants: nenhuma nesta história; INV-2 e INV-9 são provadas na história 2.
- Must not change: as demais regras do cadastro da história 1.2; os dados que o usuário já cadastrou.
- O espaço do "Próximo bloco" na tela inicial continua livre para o épico 3.
- Fora desta história: atraso, refazer o ciclo na edição e ciclo seguinte (história 2).

## Verification

Edital de teste (peso total 100): base Português 20 e Raciocínio Lógico 10; específicas Constitucional 40, Administrativo 20 e Informática 10. Sem registros. Tempo livre maior que o limite, salvo onde indicado.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-01 | Limites salvos; app reiniciado | Os sete valores iguais | Teste e2e |
| E02-REQ-01 | Limite −1, "abc" e 25 h | Cada um recusado com motivo | Teste negativo |
| E02-REQ-02 | Sem limite na terça; depois os sete em zero | Conclusão bloqueada nos dois casos, com a falta apontada | Teste negativo |
| E02-REQ-03 | Limite 4 h num dia com 2 h livres | Dia planejado com 120 min | Teste automático |
| E02-REQ-04 | Banco com cadastro concluído antes desta história | "Meu ciclo" pede os limites; ao salvar, mostra o ciclo; cadastro intacto | Teste automático |
| E02-REQ-06/08/10 | Limite 4 h | Base: 2 blocos de 36 min, 12 questões; específicas: 3 de 56 min, 19 questões | Teste automático |
| E02-REQ-09/10 | Limite 1 h | Base: 1 bloco de 18 min, 10 questões; específicas: 1 de 42 min, 14 questões | Teste automático |
| E02-REQ-07 | Limite 40 min (base daria 12) | Só um bloco específico de 40 min, 13 questões | Teste automático |
| E02-REQ-07 | Limite 10 min; limite zero | Nenhum bloco no dia | Teste automático |
| E02-REQ-06 | Nenhuma matéria marcada como base | Todo o tempo nas específicas | Teste automático |
| E02-REQ-11/13 | Edital de teste | Ciclo com 4 blocos de Constitucional, 2 de Administrativo e 1 de Informática, com estreia nessa ordem | Teste automático |
| E02-REQ-12 | Seis blocos seguidos da base | 4 de Português e 2 de Raciocínio Lógico | Teste automático |
| E02-REQ-14/15 | Constitucional com 3 assuntos e 4 blocos | Assuntos 1, 2, 3 e 1 do edital | Teste automático |
| E02-REQ-16/18 | Primeiro e segundo bloco do mesmo assunto, 42 min | Primeiro mostra 14 min de leitura; segundo não mostra leitura | Teste automático |
| E02-REQ-05/17 | Cadastro concluído pela tela | Link na tela inicial abre "Meu ciclo" com as duas faixas a partir de hoje | Teste e2e |

Verify: O usuário informa os limites do próprio cadastro, abre "Meu ciclo" e confere à mão que os minutos de cada faixa em um dia curto e em um dia longo batem com os pesos.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/epic-ciclo-de-estudos.md, sections Requirements e Notes
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Modelo de dados
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Faixa de horário, Recusas, Voice and Tone

## Notes

- Decision: 2026-12-23 (usuário confirmou) — o modelo de dados ganha onde guardar o limite por dia; o registro de decisão e o esquema mudam juntos nesta história.
- Decision: 2026-12-23 (usuário confirmou) — "Meu ciclo" não tem design próprio; segue os componentes e o tom de DESIGN.md e EXPERIENCE.md.
- Verificação extra (risco alto): conferir a migração numa cópia do banco real do usuário antes de abrir o app com ele.
