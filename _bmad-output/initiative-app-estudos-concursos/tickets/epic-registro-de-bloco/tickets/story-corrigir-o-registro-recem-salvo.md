---
id: 3
type: story
title: "Corrigir o registro recém-salvo"
parent: epic-registro-de-bloco
covers: [E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-30]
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

- **E04-REQ-24 — Botão:** ENQUANTO o resumo estiver na tela e nenhum outro bloco estiver em andamento nela, o app deve mostrar nele o botão secundário "Corrigir registro".
- **E04-REQ-24 — Formulário preenchido:** QUANDO o usuário acionar "Corrigir registro", o app deve reabrir o formulário com todos os valores gravados, mesmo que o último envio tenha sido diferente.
- **E04-REQ-24 — Sem botão:** SE o bloco não tinha hora de início, o parcial não voltou ao ciclo ou a aba não tem o plano de antes de um parcial, ENTÃO o app não deve mostrar o botão.
- **E04-REQ-24 — Desistir:** SE o usuário acionar "Voltar" sem salvar, ENTÃO o bloco deve continuar em andamento, com os valores guardados no formulário.
- **E04-REQ-25 — Registro e bloco:** QUANDO o usuário corrigir, o app deve apagar os registros da sessão e pôr o bloco em andamento com o mesmo início.
- **E04-REQ-25 — Ciclo novo:** SE o registro tinha gerado o ciclo seguinte, ENTÃO o app deve retirá-lo e devolver ao ciclo do bloco os mesmos pendentes de antes de salvar.
- **E04-REQ-25 — Edição no meio:** SE uma edição refez os pendentes depois do registro de um bloco concluído, ENTÃO o app deve corrigir e deixar os pendentes conforme o cadastro novo.
- **E04-REQ-25 — Parcial:** SE o bloco tinha voltado a pendente, ENTÃO o app deve devolver a duração, a leitura e o dia de antes, sem tirar nem mudar outros blocos; os da base que o parcial acrescentou no fim podem ficar.
- **E04-REQ-25 — Tudo ou nada:** O app deve gravar a correção inteira ou não mudar nada.
- **E04-REQ-26 — Ciclo mudou:** SE a sessão não for a última, o bloco não existir ou houver outro em andamento, ENTÃO o app deve manter tudo e avisar.
- **E04-REQ-26 — Parcial e edição:** SE o bloco parcial deixou de existir porque uma edição refez os pendentes, ENTÃO o app deve manter tudo e avisar.
- **E04-REQ-26 — Pedido repetido:** SE o bloco já estiver em andamento com o mesmo início, ENTÃO o app deve mostrar o formulário, sem erro.
- **E04-REQ-26 — Falha:** SE o pedido falhar, ENTÃO o app deve manter o resumo, mostrar a mensagem e permitir tentar de novo.
- **E04-REQ-30 — Dados existentes:** QUANDO um banco do esquema 5 for aberto, o app deve manter cadastro, ciclo, blocos e registros iguais.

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
| E04-REQ-25 | Registrar a última específica, que gera o ciclo seguinte, e corrigir; repetir em cadastros diferentes, com e sem sobra da base, com parciais e com registro no dia seguinte | Ciclo novo retirado; blocos e ids iguais aos de antes; registros de outras sessões iguais; ao salvar de novo, o ciclo seguinte nasce com os números corrigidos | Teste automático |
| E04-REQ-25 | Registrar parcial de 5 questões, com leitura, e corrigir | Bloco em andamento com duração, leitura e dia de antes; os minutos voltam ao dia; nenhum outro bloco some, muda ou troca de posição; só pode haver blocos da base a mais no fim da base | Teste automático |
| E04-REQ-24/25 | Corrigir e depois "Voltar" e "Desfazer início" | O bloco volta ao ciclo, sem registro | Teste e2e |
| E04-REQ-24 | Bloco sem hora de início; parcial de assunto retirado; parcial sem plano guardado; outro bloco em andamento na tela | Resumo sem "Corrigir registro" | Teste automático |
| E04-REQ-26 | Outra aba começa outro bloco, registra outro ou exclui a matéria; corrigir na aba antiga | Nada muda; aviso | Teste negativo |
| E04-REQ-26 | Clique duplo; pedido repetido depois de resposta perdida | Formulário aberto, sem erro | Teste automático |
| E04-REQ-26 | Servidor parado ao corrigir; depois volta | Resumo e mensagem na tela; a segunda tentativa funciona | Teste e2e |
| E04-REQ-25 | Falha provocada no meio da correção | Registro, bloco e ciclo iguais aos de antes | Teste negativo |
| E04-REQ-24 | Resposta perdida, com registro concluído e com parcial; recarregar; corrigir | Resumo com o botão; formulário com os valores gravados; no parcial, duração, leitura e dia de antes | Teste e2e |
| E04-REQ-24 | "Vale o primeiro registro"; corrigir | Formulário com os valores gravados, não os do último envio | Teste automático |
| E04-REQ-25 | Concluído que gerou ciclo; mudar um peso em outra aba; corrigir | Bloco em andamento; ciclo novo retirado; pendentes conforme o peso novo | Teste automático |
| E04-REQ-26 | Parcial; mudar um peso em outra aba; corrigir | Nada muda; aviso | Teste negativo |
| E04-REQ-26 | Plano com forma errada | 400; nada muda | Teste negativo |
| E04-REQ-30 | Banco do esquema 5 com ciclos, blocos nos três estados e registros | Versão 6; dados iguais; `bloco_ate` 0 | Teste automático |

Verify: Registrar 15 certas por engano, acionar "Corrigir registro", trocar por 5 e salvar deixa um só registro, com 5 certas.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D17, D24, D31 a D34)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-23 (agente, D17) — "Corrigir registro", no resumo, apaga o registro, volta o bloco a em andamento e reabre o formulário preenchido; vale enquanto o resumo está na tela.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- Decision: 2026-12-23 (agente, D31) — o ciclo guarda em `bloco_ate` o maior id de bloco de quando foi gerado (esquema 6); corrigir devolve os mesmos blocos, em vez de refazê-los.
- Decision: 2026-12-23 (agente, D32) — corrigir um parcial pode deixar blocos da base a mais no fim da base; nenhum outro bloco muda.
- Decision: 2026-12-23 (agente, D33) — a aba guarda o plano de antes junto do pedido enviado; os valores do formulário vêm do servidor, no resumo.
- Decision: 2026-12-23 (agente, D34) — parcial seguido de edição que refaz o ciclo não se corrige; o botão some enquanto outro bloco estiver em andamento na tela.
- "Corrigir registro" apaga a sessão na hora; até salvar de novo, o bloco conta como em andamento e o dia pode deixar de contar. Os valores ficam no rascunho da história 2.
- O "6 de 6" da D17 não cobria sobra da base. Conferido de novo em 2026-12-23: com `bloco_ate` e a limpeza final, 0 diferenças em 2173 casos (D31).
- `decisao-tecnologia-e-dados.md` muda junto: esquema 6, `ciclo.bloco_ate` e a correção do registro.
- Risco medium: apaga registro e volta um ciclo já gerado, só dentro do que a própria sessão mudou.
