---
id: 3
type: story
title: "Corrigir o registro recém-salvo"
parent: epic-registro-de-bloco
covers: [E04-REQ-24, E04-REQ-25, E04-REQ-26]
okrs: []
invariants: [INV-9]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: medium
---

# Corrigir o registro recém-salvo

## Description

O usuário percebe no resumo da história 2 que digitou errado, corrige e salva de novo, sem falsear os dias estudados nem o ciclo.

## Requirements

- **E04-REQ-24 — Botão:** ENQUANTO o resumo estiver na tela, o app deve mostrar nele o botão secundário "Corrigir registro".
- **E04-REQ-24 — Formulário preenchido:** QUANDO o usuário acionar "Corrigir registro", o app deve reabrir o formulário com todos os valores salvos.
- **E04-REQ-24 — Sem botão:** SE o bloco não tinha hora de início ou o parcial não voltou ao ciclo, ENTÃO o app não deve mostrar o botão.
- **E04-REQ-24 — Desistir:** SE o usuário acionar "Voltar" sem salvar, ENTÃO o bloco deve continuar em andamento, com os valores guardados no formulário.
- **E04-REQ-25 — Registro e bloco:** QUANDO o usuário corrigir, o app deve apagar os registros da sessão e pôr o bloco em andamento com o mesmo início.
- **E04-REQ-25 — Ciclo novo:** SE o registro tinha gerado o ciclo seguinte, ENTÃO o app deve retirá-lo e refazer os pendentes do ciclo do bloco.
- **E04-REQ-25 — Parcial:** SE o bloco tinha voltado a pendente, ENTÃO o app deve devolver a duração, a leitura e o dia de antes do registro.
- **E04-REQ-25 — Tudo ou nada:** O app deve gravar a correção inteira ou não mudar nada.
- **E04-REQ-26 — Ciclo mudou:** SE a sessão não for a última, o bloco não existir ou houver outro em andamento, ENTÃO o app deve manter tudo e avisar.
- **E04-REQ-26 — Pedido repetido:** SE o bloco já estiver em andamento com o mesmo início, ENTÃO o app deve mostrar o formulário, sem erro.
- **E04-REQ-26 — Falha:** SE o pedido falhar, ENTÃO o app deve manter o resumo, mostrar a mensagem e permitir tentar de novo.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Botão no resumo | "Corrigir registro" |
| Ciclo mudou | "O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava." |
| Falha | "Não consegui abrir o registro para corrigir. Confira se o app ainda está rodando e tente de novo." |

"Começar" continua o único botão primário. Depois de "Corrigir registro", valem a tela e as regras do bloco em andamento da história 2.

## Invariants & Boundaries

- Binding invariants: `INV-9` (atraso desloca)
- Must not change: registros de outras sessões; blocos feitos de outros registros; regras de montagem do ciclo (épico 2).
- Fora desta história: lista de registros; correção depois que o resumo saiu da tela.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-24/25 | Registrar 20 feitas e 15 certas; corrigir para 5 certas; salvar | Formulário com os valores salvos; no fim, uma sessão só, com 25% | Teste e2e |
| E04-REQ-24 | Bloco com leitura, tópico escolhido e consulta | Todos os campos voltam como foram salvos | Teste automático e e2e |
| E04-REQ-25 | Registrar bloco no meio do ciclo e corrigir | Todos os blocos iguais aos de antes de salvar; nenhum registro da sessão | Teste automático |
| E04-REQ-25 | Registrar a última específica, que gera o ciclo seguinte, e corrigir; repetir em cadastros diferentes | Ciclo novo retirado; blocos iguais aos de antes; ao salvar de novo, o ciclo seguinte nasce com os números corrigidos | Teste automático |
| E04-REQ-25 | Registrar parcial de 5 questões, com leitura, e corrigir | Bloco em andamento com duração, leitura e dia de antes; os minutos voltam ao dia | Teste automático |
| E04-REQ-24/25 | Corrigir e depois "Voltar" e "Desfazer início" | O bloco volta ao ciclo, sem registro | Teste e2e |
| E04-REQ-24 | Bloco sem hora de início; parcial de assunto retirado | Resumo sem "Corrigir registro" | Teste automático |
| E04-REQ-26 | Outra aba começa outro bloco, registra outro ou exclui a matéria; corrigir na aba antiga | Nada muda; aviso | Teste negativo |
| E04-REQ-26 | Clique duplo; pedido repetido depois de resposta perdida | Formulário aberto, sem erro | Teste automático |
| E04-REQ-26 | Servidor parado ao corrigir; depois volta | Resumo e mensagem na tela; a segunda tentativa funciona | Teste e2e |
| E04-REQ-25 | Falha provocada no meio da correção | Registro, bloco e ciclo iguais aos de antes | Teste negativo |

Verify: Registrar 15 certas por engano, acionar "Corrigir registro", trocar por 5 e salvar deixa um só registro, com 5 certas.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D17, D24)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-23 (agente, D17) — "Corrigir registro", no resumo, apaga o registro, volta o bloco a em andamento e reabre o formulário preenchido; vale enquanto o resumo está na tela.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- "Corrigir registro" apaga a sessão na hora; até salvar de novo, o bloco conta como em andamento e o dia pode deixar de contar. Os valores ficam no rascunho da história 2.
- Conferido pelo decisor em 2026-12-23, com banco em memória: gerar o ciclo seguinte e corrigir deixou os blocos iguais aos de antes em 6 de 6 cadastros.
- Se o registro de decisão de tecnologia descrever o efeito do registro no ciclo, acrescentar a correção na mesma mudança.
- Risco medium: apaga registro e volta um ciclo já gerado, só dentro do que a própria sessão mudou.
