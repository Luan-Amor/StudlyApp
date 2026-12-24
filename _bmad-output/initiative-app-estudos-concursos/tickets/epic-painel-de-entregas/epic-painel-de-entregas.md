---
type: epic
title: "Ver o progresso por entregas"
parent: "initiative-app-estudos-concursos"
covers: [CAP-7]
okrs: []
invariants: [INV-2, INV-3, INV-4, INV-5, INV-10, INV-11]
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

# Ver o progresso por entregas

## Description

O painel mostra o progresso em entregas, não em horas: blocos concluídos, tópicos fechados, acerto limpo e a barra "% do edital fechado", a métrica-mãe, visível em todas as telas. As horas previstas × feitas, por semana e por dia, ficam em segundo plano. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-7.

## Outcome

O usuário vê, em qualquer tela, quanto do edital já fechou e, no painel, o que entregou.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-3 — Só questões novas decidem:** O app deve decidir avanço de revisão e fechamento de tópico só pelo acerto limpo em questões novas.
- **INV-4 — Limiar único:** O app deve usar 70% de acerto limpo como limiar de avanço de revisão e de fechamento de tópico.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.

## Requirements

Fechar tópicos e barra do edital:

- **E05-REQ-01 — Tópico fechado:** O app deve considerar fechado o tópico cujo último bloco com 10 ou mais questões novas teve 70% ou mais de acerto limpo.
- **E05-REQ-02 — Assunto todo:** O app deve contar o registro de "O assunto todo" como bloco de cada tópico do assunto.
- **E05-REQ-03 — Assunto sem tópico:** O app deve tratar o assunto sem tópico cadastrado como um tópico.
- **E05-REQ-04 — Reabre no último bloco:** SE o último bloco válido de um tópico fechado ficar abaixo de 70%, ENTÃO o app deve reabrir o tópico.
- **E05-REQ-05 — Cálculo da barra:** O app deve calcular a barra dividindo o peso de cada matéria igualmente entre os tópicos dela e somando a parte dos fechados.
- **E05-REQ-06 — Arredondamento:** O app deve arredondar a barra para baixo, em porcentagem inteira.
- **E05-REQ-07 — Todas as telas:** O app deve mostrar a barra "% do edital fechado" em todas as telas, com o número escrito.
- **E05-REQ-08 — Atualizar:** QUANDO um registro ou o edital for salvo ou corrigido, o app deve atualizar a barra sem recarregar a página.
- **E05-REQ-09 — Cadastro incompleto:** ENQUANTO o cadastro não estiver concluído, o app deve mostrar a barra em 0%.
- **E05-REQ-10 — Falha na barra:** SE a barra não puder ser calculada, ENTÃO o app deve avisar no lugar dela e manter o resto da tela em uso.

Painel de entregas:

- **E05-REQ-11 — Abrir o painel:** O app deve oferecer na tela inicial um link para o painel de entregas.
- **E05-REQ-12 — Blocos concluídos:** O painel deve mostrar o total de blocos concluídos, incluídos os de itens retirados do edital.
- **E05-REQ-13 — Tópicos fechados:** O painel deve mostrar, por matéria e no total, os tópicos fechados e o total de tópicos do edital.
- **E05-REQ-14 — Acerto limpo:** O painel deve mostrar o acerto limpo, por matéria e no total, com a quantidade de questões novas usada na conta.
- **E05-REQ-15 — Sem registros:** SE não houver questão nova registrada, ENTÃO o painel deve dizer que ainda não há acerto, sem mostrar 0%.
- **E05-REQ-16 — Falha no painel:** SE o painel não abrir, ENTÃO o app deve avisar e permitir tentar de novo.

Horas, em segundo plano:

- **E05-REQ-17 — Horas da semana:** O painel deve mostrar, abaixo das entregas, as horas previstas e feitas da semana, no total e por dia.
- **E05-REQ-18 — Ativo e passivo:** O painel deve mostrar as horas feitas separadas em ativo e passivo.
- **E05-REQ-19 — Dia do estudo:** O app deve contar as horas de cada registro no dia em que o bloco começou.
- **E05-REQ-20 — Semanas anteriores:** O painel deve permitir ver as semanas anteriores desde o primeiro registro.

Cadastro concluído em outra aba e peso faltando (correção):

- **E05-REQ-21 — Rascunho recusado:** SE o cadastro já estiver concluído, ENTÃO o app deve recusar o rascunho do primeiro acesso e manter o que está gravado.
- **E05-REQ-22 — Aviso da recusa:** QUANDO esse rascunho for recusado, a tela deve avisar, manter o digitado e oferecer a tela inicial.
- **E05-REQ-23 — Peso faltando:** SE o cadastro concluído estiver sem matéria ou tiver matéria sem peso, ENTÃO o app deve mostrar o aviso de E05-REQ-10, sem porcentagem.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Ver a barra do edital em todas as telas | E05-REQ-01 a E05-REQ-10 | INV-2, INV-3, INV-4, INV-5, INV-11 | — |
| **2** | Abrir o painel de entregas | E05-REQ-11 a E05-REQ-20 | INV-2, INV-3, INV-4, INV-5, INV-10, INV-11 | — |
| **3** (correção) | Rascunho de aba antiga recusado, barra com peso faltando e testes que faltavam | E05-REQ-02, E05-REQ-09, E05-REQ-10, E05-REQ-13, E05-REQ-14, E05-REQ-16, E05-REQ-17, E05-REQ-19 a E05-REQ-23 | INV-3, INV-5, INV-11 | — |

## Done when

- O painel mostra blocos concluídos, tópicos fechados e acerto limpo.
- As horas previstas e feitas aparecem por semana e por dia, com menos destaque que as entregas.
- Um tópico cujo último bloco válido teve ≥ 70% de acerto limpo aparece como fechado e entra na barra (INV-3, INV-4, INV-5).
- A barra bate com uma conta manual pelo peso das matérias.
- A barra "% do edital fechado" aparece em todas as telas (INV-11).

## Boundaries

- Non-goal: reabrir tópico pelo caderno de erros — épico 6.
- Non-goal: relatório semanal e GPS da aprovação (SHOULD v1.1).

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-7)
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md

## Notes

- Decision: 2026-12-24 — entram as horas previstas × feitas, por semana e por dia, sempre em segundo plano (usuário aprovou).
- Decision: 2026-12-24 — o tópico fecha ou reabre pelo último bloco com 10 ou mais novas, não pela soma de todos (usuário).
- Decision: 2026-12-24 — a barra é ponderada pelo peso da matéria, dividido por igual entre os tópicos dela (usuário).
- Decision: 2026-12-24 — assunto sem tópico conta como um tópico (usuário).
- Decision: 2026-12-24 — horas feitas aparecem separadas em ativo e passivo (usuário).
- Decision: 2026-12-24 — a hora prevista de um dia é o tempo de estudo do cadastro atual; mudar a semana-tipo ou os limites muda também o previsto das semanas passadas, porque o app não guarda os valores antigos (usuário aprovou).
- Decision: 2026-12-24 — a semana vai de segunda a domingo, e dias antes da conclusão do cadastro não têm horas previstas (usuário aprovou).
- Decision: 2026-12-24 — o acerto limpo do painel soma todas as questões novas já registradas, também as de blocos com menos de 10, como na prioridade do ciclo (usuário aprovou).
- Decision: 2026-12-24 — duas histórias: a barra primeiro, por ter a conta mais arriscada; o painel depois, porque usa a mesma conta (usuário aprovou).
- Decision: 2026-12-24 (agente, D44) — o tópico criado depois de um registro de "O assunto todo" herda esse registro e pode nascer fechado; o registro gravado com o id de um tópico não passa para os novos.
- Decision: 2026-12-24 (agente, D45) — com o cadastro concluído, o rascunho do primeiro acesso é recusado no edital, na prova e na semana; a tela avisa, mantém o digitado e oferece "Ir para a tela inicial".
- Decision: 2026-12-24 (agente, D46) — com o cadastro concluído e sem matéria, ou com qualquer matéria sem peso, a barra mostra o aviso de falha, e não 0% nem 100%.
- Decision: 2026-12-24 (agente) — a história 3 corrige R1 e cobre com testes R2 e R5 da retrospectiva; espera a 2, porque testa também o painel. R3, R4 e R6 estão em deferred-work.md.
- Decision: 2026-12-24 (agente) — a dependência do épico 4 fica no `after` da história 1 ("4.5"), e não no do épico; no épico, ela seguraria a história 3 até o épico 4 ser encerrado, embora as histórias dele já estejam concluídas.
