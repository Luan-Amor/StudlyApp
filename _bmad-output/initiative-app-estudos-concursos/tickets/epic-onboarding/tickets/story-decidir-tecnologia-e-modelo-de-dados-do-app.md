---
id: 1
type: story
title: "Decidir tecnologia e modelo de dados do app"
parent: epic-onboarding
covers: [E01-REQ-01]
okrs: []
invariants: [INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
after: []
refined: true
hitl: true
risk: medium
---

# Decidir tecnologia e modelo de dados do app

## Description

O usuário e o agente escolhem a tecnologia do app web local no Linux e o modelo de dados que os épicos 1 a 7 usam, e o app vazio passa a abrir no navegador. Passo do usuário: escolher entre as opções apresentadas e aprovar o registro de decisão.

## Requirements

- **E01-REQ-01 — Plataforma:** QUANDO o usuário rodar o comando de início documentado, o app deve abrir no navegador de um computador Linux.
- **E01-REQ-01 — Sem conta:** O app deve abrir sem pedir loja de apps, login ou conta de usuário.
- **Dados locais:** O app deve guardar seus dados no próprio computador, sem depender de serviço externo.
- **Opções:** O agente deve apresentar ao usuário pelo menos duas opções de tecnologia, com prós e contras, antes da escolha.
- **Registro — tecnologia:** O registro de decisão deve nomear a tecnologia escolhida e o motivo da escolha.
- **Registro — entidades:** O registro de decisão deve listar as entidades de dados e seus campos, cobrindo os termos do glossário.
- **Registro — madrugada:** O modelo de dados deve permitir uma faixa de horário que termina no dia seguinte ao do início.
- **Registro — cadastro pendente:** O modelo de dados deve distinguir cadastro concluído de cadastro ainda não concluído.
- **Registro — comando:** O registro de decisão deve trazer o comando que inicia o app.
- **Aprovação:** O agente deve obter a aprovação do usuário antes de marcar o registro de decisão como final.

## Invariants & Boundaries

- Binding invariants: `INV-12` (sem raspagem) — o modelo de dados não prevê leitura automática do QConcursos.
- Must not change: nenhuma tela de cadastro — é a história 2.
- O modelo precisa caber nos épicos 2 a 7: edital (matéria, assunto, tópico, peso, faixa base), data da prova, semana-tipo, ciclo, blocos e registros (atividade ativa ou passiva, tempo, feitas, certas, chutes) e caderno de erros (degrau, próxima revisão).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | Comando de início rodado num Linux | App vazio abre no navegador, sem login | Manual |
| Dados locais | App aberto com a rede desligada | App abre e funciona | Manual |
| Registro | Registro de decisão aberto | Tecnologia, motivo, entidades com campos, comando de início e aprovação do usuário | Leitura |
| Madrugada e pendência | Registro de decisão | Faixa que cruza a meia-noite e estado "cadastro não concluído" aparecem no modelo | Leitura |
| Entidades | Termos do glossário | Cada termo corresponde a uma entidade ou campo do registro | Leitura cruzada |

Verify: O usuário roda o comando de início do registro de decisão num computador Linux, com a rede desligada, e vê o app vazio abrir no navegador.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/epic-onboarding.md, section Requirements
- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, sections Capabilities e Invariants
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/ux-epic-onboarding.md, section System impact and deferred

## Notes

- Decision: 2026-12-23 (usuário aprovou) — o registro de decisão fica em `_bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md`, como companion da iniciativa, porque todos os épicos o adotam.
