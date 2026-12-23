---
id: 2
type: story
title: "Fazer o cadastro do primeiro acesso"
parent: epic-onboarding
covers: [E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/mockups/cadastro.html
after: [1]
refined: true
hitl: false
risk: medium
---

# Fazer o cadastro do primeiro acesso

## Description

No primeiro acesso, o usuário cadastra edital com pesos e faixa base, data da prova e semana-tipo, e chega à tela inicial; tudo fica salvo e editável. Usa a tecnologia e o modelo de dados da história 1.

## Requirements

- **E01-REQ-02 — Primeiro acesso:** QUANDO o app abrir sem cadastro concluído, o app deve mostrar o passo do edital.
- **E01-REQ-02 — Ordem dos passos:** O app deve apresentar os passos na ordem edital, data da prova, semana-tipo.
- **E01-REQ-02 — Navegação livre:** O app deve permitir ir a qualquer passo mesmo com falta no passo atual.
- **E01-REQ-03 — Árvore:** O app deve permitir cadastrar matérias, assuntos dentro de matérias e tópicos dentro de assuntos.
- **E01-REQ-04 — Incluir:** O app deve permitir incluir matéria, assunto ou tópico em qualquer ponto da árvore.
- **E01-REQ-04 — Renomear:** O app deve permitir renomear matéria, assunto ou tópico.
- **E01-REQ-04 — Excluir:** QUANDO o usuário excluir um item, o app deve excluir também os itens abaixo dele.
- **E01-REQ-04 — Desfazer:** QUANDO o usuário excluir um item, o app deve oferecer Desfazer em vez de pedir confirmação.
- **E01-REQ-05 — Peso:** SE o peso de uma matéria for vazio, zero ou negativo, ENTÃO o app deve recusá-lo e explicar o motivo.
- **E01-REQ-06 — Faixa base:** O app deve permitir marcar e desmarcar cada matéria como faixa base.
- **E01-REQ-07 — Data:** O app deve registrar a data da prova informada.
- **E01-REQ-08 — Data passada:** SE a data da prova for anterior a hoje, ENTÃO o app deve recusá-la e explicar o motivo.
- **E01-REQ-09 — Semana-tipo:** O app deve permitir cadastrar faixas de horário de trabalho, curso e sono em cada dia da semana.
- **E01-REQ-09 — Madrugada:** QUANDO o fim de uma faixa for menor que o início, o app deve tratá-la como terminando no dia seguinte.
- **E01-REQ-10 — Sobreposição:** SE duas faixas se sobrepuserem, inclusive uma que cruza a meia-noite, ENTÃO o app deve apontar as duas faixas e não salvar.
- **E01-REQ-11 — Matéria sem tópico:** SE uma matéria não tiver nenhum tópico, ENTÃO o app deve impedir a conclusão e apontar a matéria.
- **E01-REQ-11 — Dado faltando:** SE faltar peso, data da prova ou sono em algum dos sete dias, ENTÃO o app deve impedir a conclusão e apontar o que falta.
- **E01-REQ-11 — Ir à falta:** QUANDO o usuário clicar numa falta da lista, o app deve levar ao campo que a resolve.
- **E01-REQ-12 — Conclusão:** QUANDO o usuário concluir o cadastro, o app deve mostrar a tela inicial.
- **E01-REQ-12 — Não repetir:** QUANDO o app abrir com cadastro concluído, o app deve mostrar a tela inicial em vez do onboarding.
- **E01-REQ-13 — Salvar no primeiro acesso:** QUANDO o usuário sair de um campo válido no primeiro acesso, o app deve salvar o valor.
- **E01-REQ-13 — Persistência:** O app deve manter edital, pesos, faixa base, data e semana-tipo depois de fechar o navegador ou reiniciar o computador.
- **E01-REQ-14 — Edição posterior:** O app deve oferecer, a partir da tela inicial, a edição de edital, pesos, faixa base, data e semana-tipo.
- **E01-REQ-14 — Mesmas regras:** O app deve aplicar na edição posterior as mesmas recusas do onboarding.
- **E01-REQ-14 — Salvar por aba:** QUANDO o usuário acionar Salvar numa aba, o app deve validar e gravar só essa aba.
- **E01-REQ-14 — Sair sem salvar:** SE o usuário sair da edição com alteração pendente, ENTÃO o app deve perguntar antes de descartar.
- **Contrato de experiência:** O app deve seguir telas, estados, textos e teclas de EXPERIENCE.md; o protótipo só ilustra.

## Invariants & Boundaries

- Binding invariants: nenhuma da iniciativa (ver épico).
- Must not change: o registro de decisão da história 1; o modelo de dados só muda com novo registro aprovado pelo usuário.
- Fora desta história: o conteúdo da tela inicial (épico 3), o 1º ciclo (épico 2) e a barra do edital (épico 5). A tela inicial pode ficar como placeholder.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-02 | App aberto pela primeira vez | Passo do edital; depois data; depois semana-tipo | Manual / teste e2e |
| E01-REQ-03/04 | Cria 2 matérias, 2 assuntos, 3 tópicos; renomeia 1; exclui 1 assunto | Árvore reflete tudo; tópicos do assunto excluído somem | Teste e2e |
| E01-REQ-04 | Exclui um assunto e aciona Desfazer | Assunto e tópicos voltam; nenhuma confirmação antes | Teste e2e |
| E01-REQ-05 | Peso vazio, 0 e −1 | Cada um recusado com motivo | Teste negativo |
| E01-REQ-06 | Marca Português e Raciocínio Lógico | As duas aparecem como faixa base | Teste e2e |
| E01-REQ-08 | Data de ontem | Recusada com motivo | Teste negativo |
| E01-REQ-10 | Trabalho 8h–17h e curso 16h–19h na segunda | Conflito apontado nas duas faixas; nada salvo | Teste negativo |
| E01-REQ-09/10 | Sono domingo 23:00–07:00 e trabalho segunda 06:00–15:00 | Conflito apontado; faixas que só se encostam (17:00/17:00) passam | Teste negativo |
| E01-REQ-11 | Matéria sem tópico; sono só de segunda a sexta | Conclusão bloqueada; "Falta o sono em: sábado, domingo."; clique leva ao campo | Teste negativo |
| E01-REQ-12 | Cadastro completo concluído; app reaberto | Tela inicial nas duas vezes | Teste e2e |
| E01-REQ-13 | Metade do edital digitada; navegador fechado e reaberto | Passo 1 com o que foi digitado | Teste e2e |
| E01-REQ-13 | Cadastro completo; computador reiniciado | Todos os dados iguais | Manual |
| E01-REQ-14 | Edita peso para 0 e data para ontem depois do onboarding | Ambos recusados; valores válidos salvos | Teste e2e |
| E01-REQ-14 | Altera a aba Edital e sai sem salvar | Diálogo "Sair sem salvar?"; aba Data intocada | Teste e2e |

Verify: Num computador Linux, o usuário cadastra o próprio edital, a data e a semana-tipo, reinicia o computador, reabre o app, vê a tela inicial e encontra tudo igual na edição.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/epic-onboarding.md, sections Requirements e Notes (decisões de 2026-12-21)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #voice-and-tone, #key-flows
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/mockups/cadastro.html

## Notes

- Decision: 2026-12-23 — o design da Sally (ux-epic-onboarding) substitui a suposição "sem design de UX"; EXPERIENCE.md vence o protótipo em caso de conflito.
