---
id: 1
type: story
title: "Ver no caderno os assuntos com erro"
parent: epic-caderno-de-erros
covers: [E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06, E06-REQ-07, E06-REQ-08, E06-REQ-09, E06-REQ-10, E06-REQ-11, E06-REQ-12, E06-REQ-13]
okrs: []
invariants: [INV-1, INV-4, INV-5, INV-7]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["4.3", "5.1"]
refined: true
hitl: false
risk: medium
---

# Ver no caderno os assuntos com erro

## Description

Ao registrar um bloco com erro ou chute, o assunto entra sozinho no caderno. O usuário abre "Caderno de erros" e vê o que está a fazer, o que vem depois e o que já saiu. Fazer a revisão é a história 2.

## Requirements

Os textos dos E06-REQ-01 a 13 do [épico](../epic-caderno-de-erros.md) valem como estão. Detalhes:

- **E06-REQ-06 — Histórico:** O app deve ligar o caderno na primeira abertura com esta versão, com a data da revisão contada do último bloco com questões novas de cada assunto.
- **E06-REQ-09 — Voltar:** O caderno deve oferecer "Voltar à tela inicial", sem perder o rascunho do registro.
- **E06-REQ-10 — Um lugar só:** O caderno deve mostrar em Encerradas só a última saída, e só enquanto o assunto não voltar ao caderno.
- **E06-REQ-10 — Ordem:** O caderno deve ordenar A fazer como diz o E06-REQ-22; Próximas, pela data mais perto; Encerradas, pela saída mais recente.
- **E06-REQ-13 — Atualizar:** O caderno deve se atualizar ao voltar à janela e na virada do dia.

## Telas e textos

| Situação | Texto |
| --- | --- |
| Link na tela inicial e título | "Caderno de erros" |
| Abas | "A fazer (2)" · "Próximas (5)" · "Encerradas (0)" |
| Item | "Sintaxe" · "Língua Portuguesa" · "Revisão de 1 dia" |
| Data em A fazer | "Vence hoje" · "Atrasada há 1 dia" · "Atrasada há 3 dias" |
| Data em Próximas e Encerradas | "Em 31/12/2026" · "Saiu em 24/12/2026" |
| A fazer vazia | "Nenhuma revisão para hoje." |
| Próximas vazia | "Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo." |
| Encerradas vazia | "Nenhum assunto saiu do caderno ainda. Ele sai depois da revisão de 30 dias com 70% ou mais de acerto limpo." |
| Abrindo | "Abrindo seu caderno…" |
| Falha | "Não consegui abrir seu caderno. Confira se o app ainda está rodando e tente de novo." |

## Invariants & Boundaries

- Binding invariants: `INV-1`, `INV-4`, `INV-5`, `INV-7`
- Must not change: a conta da barra e dos tópicos fechados; a tela inicial com um só botão primário.
- Fora desta história: começar e registrar a revisão (história 2); limite de metade do dia (história 3); lista das questões erradas.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-01, INV-1 | 14 novas e 12 certas; 10 de 10 com 1 chute; 5 novas e 4 certas; 10 de 10 | Os três primeiros entram, para o dia seguinte; o último, não | Teste automático |
| E06-REQ-02 | 10 certas de 10, com 3 e com 4 consultadas; 5 de 5, todas consultadas | Só a de 4 entra | Teste automático |
| E06-REQ-03, 04 | No degrau de 7: bloco de 60%; de 80%; de 5 novas com erro | Volta a 1; não muda; não muda | Teste automático |
| E06-REQ-05, INV-7 | 12 de 14, depois 6 de 10 | Fechado e no caderno; depois reaberto | Teste automático |
| E06-REQ-06 | Banco antigo: assunto com 5/10 e depois 10/10; outro com 10/10 e depois 8/10 | Só o segundo entra; os outros dados não mudam | Teste automático |
| E06-REQ-07 | Registrar com erro, corrigir para 10 de 10 | Entra e sai do caderno, sem ficar em Encerradas | Teste automático |
| E06-REQ-08 | Retirar o assunto do edital e trazê-lo de volta | Some e volta com a mesma data | Teste automático |
| E06-REQ-09 | Abrir com o formulário preenchido e voltar | O rascunho continua | Teste e2e |
| E06-REQ-10 a 12 | Revisões de hoje, atrasada, futura e encerrada | Cada uma na sua aba, na ordem, com os textos | Teste e2e |
| E06-REQ-13 | Caderno vazio; busca falha e volta | Textos de vazio; aviso e "Tentar de novo" | Teste e2e |

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/epic-caderno-de-erros.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Caderno de erros

## Notes

- Decision: 2026-12-24 — o caderno é calculado dos registros, sem estado gravado; o esquema 7 guarda só onde termina o histórico (agente).
- A regra das revisões (avançar, sair, voltar) já entra na conta, para a aba Encerradas poder ser testada; a tela que as registra é a história 2 (agente).
- Decision: 2026-12-24 (agente, D66) — "A fazer" segue a ordem do E06-REQ-22: a revisão curta vai para depois das outras vencidas. Quem constrói é o ticket 4.
- Decision: 2026-12-24 (agente, D68) — o texto de "Próximas" vazia cita também a entrada abaixo de 70%. Quem constrói é o ticket 4.
