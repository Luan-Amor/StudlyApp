---
id: 1
type: story
title: "Excluir do edital sem perder registros"
parent: epic-registro-de-bloco
covers: [E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-30]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["3.2"]
refined: true
hitl: false
risk: medium
---

# Excluir do edital sem perder registros

## Description

O usuário exclui assunto, tópico ou matéria que já tem registros, e a edição funciona sem apagar o que ele estudou. Prepara o banco e a edição do edital para o registro da história 2.

## Requirements

Excluir:

- **E04-REQ-27 — Item com registros:** QUANDO o usuário salvar o edital sem um assunto ou tópico que tem registros, o app deve guardá-lo como retirado.
- **E04-REQ-27 — Item sem registros:** QUANDO o usuário salvar o edital sem um item que não tem registros nem bloco feito ou em andamento, o app deve apagá-lo.
- **E04-REQ-27 — Assunto com bloco:** SE o assunto excluído tiver bloco feito ou em andamento, ENTÃO o app deve guardá-lo como retirado, ligado a esse bloco.
- **E04-REQ-27 — Assunto com tópico guardado:** SE o assunto excluído tiver tópico retirado, ENTÃO o app deve guardar também o assunto.
- **E04-REQ-27 — Matéria:** QUANDO o usuário excluir uma matéria, o app deve apagar todos os blocos dela, inclusive feitos e em andamento.
- **E04-REQ-27 — Matéria com assunto guardado:** SE a matéria excluída ainda tiver assunto guardado, ENTÃO o app deve guardá-la como retirada.
- **E04-REQ-27 — Fora das telas:** O app não deve mostrar item retirado em tela alguma.
- **E04-REQ-27 — Fora das regras:** O app não deve usar item retirado em faltas, pesos, prioridade ou montagem do ciclo.
- **E04-REQ-27 — Bloco de assunto retirado:** SE o assunto do bloco em andamento foi retirado, ENTÃO o app deve tratá-lo como bloco sem assunto na tela e no "Desfazer início".

Contagens e histórico:

- **E04-REQ-28 — Registros intactos:** O app não deve apagar nem alterar resultado, tempo, data ou assunto de um registro ao salvar o edital.
- **E04-REQ-28 — Bloco apagado:** QUANDO o bloco de um registro for apagado com a matéria, o app deve manter o registro sem o bloco.
- **E04-REQ-29 — Desfazer antes de salvar:** QUANDO o usuário desfizer a exclusão antes de salvar, o app deve manter o item com o mesmo id e os registros dele.
- **E04-REQ-29 — Item retirado que volta:** QUANDO o edital for salvo com o id de um item retirado, o app deve devolvê-lo ao edital com os registros dele.
- **E04-REQ-29 — Mesmo nome:** SE o usuário criar um item com o nome de um retirado, ENTÃO o app deve tratá-lo como novo, sem histórico.
- **E04-REQ-29 — Renomear ou mover:** QUANDO o usuário renomear um item ou mudá-lo de lugar, o app deve manter os registros ligados a ele.
- **E04-REQ-30 — Dados existentes:** QUANDO um banco do esquema 4 for aberto, o app deve manter cadastro, ciclo, blocos e registros iguais, sem item retirado.

Ao salvar, a ordem é: blocos da matéria, tópicos, assuntos, matérias. A barra de exclusão e os textos da edição não mudam.

## Invariants & Boundaries

- Binding invariants: nenhum próprio. `INV-9` (atraso desloca) continua valendo no ciclo.
- Must not change: excluir a matéria retira os blocos dela (decisão do usuário no épico 2); a migração só acrescenta; item com registros continua protegido contra exclusão direta no banco.
- O acerto limpo da matéria continua a usar só os assuntos que estão no edital.
- Fora desta história: tela de registro (história 2); caderno de erros de assunto retirado (épico 6).

## Verification

Os registros são gravados direto no banco temporário: a tela deles só existe na história 2. Edital de teste: Língua Portuguesa (peso 20, base, assuntos Sintaxe e Crase, um tópico cada) e Direito Administrativo (peso 25, específica, assunto Atos).

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-27/28 | Excluir Sintaxe, com 2 registros, e salvar | "Alterações salvas."; Sintaxe fora do edital, de "Meu ciclo" e da tela inicial; os 2 registros iguais | Teste automático e e2e |
| E04-REQ-27 | Excluir um tópico com registro; excluir outro sem registro | O primeiro fica guardado; o segundo é apagado | Teste automático |
| E04-REQ-27 | Excluir assunto sem registro, com bloco feito; com bloco em andamento | Assunto guardado; o bloco mantém o vínculo; a tela inicial mostra "Assunto retirado do edital" | Teste automático |
| E04-REQ-27 | "Desfazer início" do bloco cujo assunto foi retirado | Os pendentes são refeitos; nenhum pendente do assunto retirado | Teste automático |
| E04-REQ-27/28 | Excluir a matéria com registros e blocos nos três estados | Nenhum bloco dela; registros iguais, sem bloco; matéria fora das telas | Teste automático |
| E04-REQ-27 | Matéria retirada; salvar o edital de novo e gerar um ciclo | Pesos, faltas, participação e ciclo só com o que está no edital | Teste automático |
| E04-REQ-27 | Excluir matéria sem registros | Matéria, assuntos e tópicos apagados, como antes | Teste automático |
| E04-REQ-29 | Pela API: gravar o edital sem Sintaxe e depois com o id antigo dela | Mesmo id, `retirado_em` nulo e os 2 registros iguais; o acerto limpo dela volta a contar | Teste automático (API) |
| E04-REQ-29 | Em uma aba: excluir Sintaxe, "Desfazer" e "Salvar edital"; depois excluir de novo e salvar | Primeiro, mesmo id e 2 registros; depois, "Alterações salvas." e nenhum botão "Desfazer" | e2e |
| E04-REQ-29 | Em duas abas: a B abre a edição antes de a A excluir Sintaxe e salvar; na B, excluir Sintaxe, "Desfazer" e "Salvar edital" | Sintaxe volta com o mesmo id e os 2 registros | e2e |
| E04-REQ-29 | Excluir Sintaxe, salvar e criar outro "Sintaxe" | Assunto novo, sem registros | Teste automático |
| E04-REQ-29 | Renomear Sintaxe; mover o tópico para outro assunto, pela gravação do edital | Registros ligados aos mesmos itens | Teste automático |
| E04-REQ-27 | Edição recusada (peso 0) junto com exclusão | Nada muda no banco | Teste negativo |
| E04-REQ-28 | Contar as datas de registros com 10 ou mais novas antes e depois de excluir a matéria | Mesma contagem | Teste automático |
| E04-REQ-30 | Banco do esquema 4 com blocos nos três estados e registros | Todos os dados iguais; nada retirado | Teste automático |

Verify: Com registros gravados em um assunto, excluir o assunto e depois a matéria salva sem erro, e o banco continua com os mesmos registros.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D18, D24, D25)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Excluir e desfazer, Recusas

## Notes

- Decision: 2026-12-23 (agente, D18) — o item com registros sai do edital e fica guardado como retirado (esquema 5); nenhum registro é apagado, e os blocos da matéria excluída saem.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- Decision: 2026-12-23 (agente, D25) — o "Desfazer" vale até salvar, como hoje, e nenhuma tela muda; no servidor, salvar com o id de um item retirado limpa `retirado_em` nele e no que vier abaixo dele, e os registros voltam a valer.
- O registro de decisão de tecnologia e o esquema mudam juntos nesta história (esquema 5: data e hora de retirada em matéria, assunto e tópico). A história 3 traz a outra, o esquema 6 (D31).
- Conferido em 2026-12-23 com banco temporário: hoje, excluir assunto ou matéria com registro falha com erro genérico, porque o banco protege o registro.
- Risco medium: muda o banco do usuário e a gravação do edital. Testar sempre com banco temporário.
