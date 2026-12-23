---
type: epic
title: "Mostrar o próximo bloco"
parent: "initiative-app-estudos-concursos"
covers: [CAP-3]
okrs: []
invariants: [INV-10, INV-11, INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md
after: []
refined: true
risk: medium
---

# Mostrar o próximo bloco

## Description

A tela inicial mostra uma única coisa: o próximo bloco do ciclo (matéria, assunto, tipo de atividade, duração) com o filtro a usar no QConcursos (ex.: "Atos Administrativos, 20 questões") e o botão Começar. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-3.

## Outcome

O usuário abre o app e começa a estudar com um clique, sem escolher nada.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

A barra de INV-11 chega a esta tela pelo épico 5, porque o número depende dos registros do épico 4.

## Requirements

Tela inicial:

- **E03-REQ-01 — Próximo bloco:** QUANDO o app abrir com o cadastro concluído, o app deve mostrar o primeiro bloco pendente do ciclo e o botão Começar.
- **E03-REQ-02 — Dados do bloco:** O app deve mostrar no bloco matéria, assunto, duração, atividade e filtro do QConcursos.
- **E03-REQ-03 — Ativo ou passivo:** O app deve dizer se cada parte da atividade é ativa ou passiva.
- **E03-REQ-04 — Filtro:** O app deve escrever o filtro do QConcursos como assunto e número de questões.
- **E03-REQ-05 — Uma coisa só:** O app não deve mostrar na tela inicial outros blocos, totais ou a faixa do bloco.
- **E03-REQ-06 — Caminhos:** O app deve manter na tela inicial os links para "Meu ciclo" e "Editar cadastro".
- **E03-REQ-07 — Bloco de outro dia:** SE não houver bloco pendente para hoje, ENTÃO o app deve mostrar o primeiro do próximo dia e dizer de que dia ele é.
- **E03-REQ-08 — Ciclo pede dado:** SE faltarem limites ou a data da prova tiver passado, ENTÃO o app deve levar a "Meu ciclo" em vez de oferecer Começar.
- **E03-REQ-09 — Nenhum bloco:** SE nenhum bloco puder ser mostrado, ENTÃO o app deve dizer o motivo e não oferecer Começar.
- **E03-REQ-10 — Tela atual:** QUANDO o dia virar ou o usuário voltar à tela inicial, o app deve mostrar o estado atual do ciclo.

Começar e desfazer:

- **E03-REQ-11 — Começar:** QUANDO o usuário acionar Começar, o app deve pôr o bloco em andamento e gravar a data e a hora do início.
- **E03-REQ-12 — Bloco em andamento:** ENQUANTO houver bloco em andamento, a tela inicial deve mostrar esse bloco, a hora do início e o fim previsto.
- **E03-REQ-13 — Um por vez:** SE já houver bloco em andamento, ENTÃO o app não deve começar outro.
- **E03-REQ-14 — Bloco mudou:** SE o próximo bloco não for mais o que a tela mostrava, ENTÃO o app não deve começá-lo e deve mostrar o atual.
- **E03-REQ-15 — Início mantido:** O app deve manter o bloco em andamento e o seu início depois de fechar o app ou virar o dia.
- **E03-REQ-16 — Desfazer início:** QUANDO o usuário desfizer o início, o app deve apagar a hora gravada e devolver o bloco à sequência como pendente.
- **E03-REQ-16 — Bloco sem lugar:** SE o assunto saiu do edital, a matéria trocou de faixa ou a faixa não cabe mais, ENTÃO desfazer deve refazer os pendentes como numa edição.
- **E03-REQ-17 — Falha:** SE o app não conseguir abrir, começar ou desfazer, ENTÃO o app deve dizer o que falhou e permitir tentar de novo.
- **E03-REQ-18 — Dados existentes:** QUANDO um banco da versão anterior for aberto, o app deve manter o cadastro, o ciclo e os registros iguais.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Próximo bloco na tela inicial, com Começar e Desfazer início | E03-REQ-01 a E03-REQ-18 | INV-10, INV-12 | — |
| **2** (correção) | Duração em uma linha com nomes longos e testes de quatro regras já prontas | E03-REQ-02, E03-REQ-14, E03-REQ-16 | — | — |

INV-11 não tem história aqui: é do épico 5 (ver Notes).

## Done when

- A tela inicial mostra só o próximo bloco e o botão Começar.
- O bloco mostra matéria, assunto, atividade (ativa ou passiva), duração e o filtro do QConcursos (INV-10, INV-12).
- Começar marca o início do bloco, que o registro (épico 4) usa.
- Um bloco começado continua na tela depois de reiniciar o app, e o início pode ser desfeito sem mudar a sequência do ciclo.
- Sem bloco para começar, a tela diz o motivo e o que fazer.

## Boundaries

- Non-goal: abrir o QConcursos ou ler dados dele automaticamente (INV-12).
- Non-goal: cronômetro — épico 7.
- Non-goal: lembrar, registrar ou concluir o bloco — épico 4.
- Non-goal: barra "% do edital fechado" — épico 5.
- Non-goal: bloco de revisão do caderno de erros — épico 6.
- Touch point: ciclo e estados do bloco — lidos e postos em dia; owner: epic-ciclo-de-estudos.
- Touch point: início do bloco — gravado aqui, lido pelo registro; owner do registro: epic-registro-de-bloco.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-3)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Modelo de dados
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Meu ciclo, Estados por tela, Voice and Tone
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/decisoes-autonomas.md

## Notes

- Decision: 2026-12-23 (agente) — sem PRD nem UX próprios do épico: projeto pessoal, com as decisões delegadas; os textos e estados da tela ficam na história.
- Decision: 2026-12-23 (agente, D1) — a tela inicial se chama "Próximo bloco" e tem um só painel, sem lista de hoje nem faixa; "Meu ciclo" e "Editar cadastro" ficam como links.
- Decision: 2026-12-23 (agente, D2) — a atividade diz o que é ativo e passivo, separando a leitura ou o resumo inicial das questões.
- Decision: 2026-12-23 (agente, D3) — o filtro é "assunto, N questões", sem matéria, tópicos, link ou botão de copiar.
- Decision: 2026-12-23 (agente, D4) — bloco sem assunto mostra "Assunto retirado do edital" e usa a matéria no filtro.
- Decision: 2026-12-23 (agente, D5) — sem pendente hoje, a tela mostra o bloco do próximo dia, diz o dia e deixa adiantar.
- Decision: 2026-12-23 (agente, D6) — bloco adiantado mantém dia, duração, leitura e ordem planejados.
- Decision: 2026-12-23 (agente, D7) — o início fica em `bloco_planejado.iniciado_em`, no esquema 4; o épico 4 o usa no registro.
- Decision: 2026-12-23 (agente, D8) — em andamento, a tela mostra o mesmo painel com início e fim previsto, e avisa que o registro ainda não existe.
- Decision: 2026-12-23 (agente, D9) — "Desfazer início" não pede confirmação e redistribui os pendentes na mesma transação.
- Decision: 2026-12-23 (agente, D10) — só um bloco em andamento por vez; repetir o Começar do mesmo bloco mantém a primeira hora.
- Decision: 2026-12-23 (agente, D11) — o bloco em andamento atravessa a virada do dia e o fechamento do app.
- Decision: 2026-12-23 (agente, D12) — Começar compara o conteúdo mostrado na tela, não o id nem o dia do bloco.
- Decision: 2026-12-23 (agente, D13) — falhas ao abrir, começar e desfazer têm texto próprio e podem ser repetidas; os links do topo continuam.
- Decision: 2026-12-23 (agente, D14) — limites faltando e prova passada levam a "Meu ciclo"; o bloco em andamento vem antes dos dois.
- Decision: 2026-12-23 (agente, D15) — sem bloco a mostrar, valem os textos de "Meu ciclo"; o aviso das específicas fica só lá.
- Decision: 2026-12-23 (agente, D16) — excluir a matéria apaga também o bloco em andamento, sem aviso extra; nome novo aparece no bloco.
- Decision: 2026-12-23 (agente, D17) — "Meu ciclo" continua só com os pendentes.
- Decision: 2026-12-23 (agente, D18) — a tela inicial se atualiza sozinha quando o dia vira.
- Decision: 2026-12-23 (agente, D19) — a barra "% do edital fechado" não aparece neste épico; INV-11 fica pendente do épico 5.
- Decision: 2026-12-23 (agente, D20) — uma história só, com a tela, Começar, Desfazer e a mudança no banco; ela espera a história 2.2, e não o aceite do épico 2 inteiro.
- Decision: 2026-12-23 (agente, D21) — se a faixa do bloco não cabe mais em nenhum dia da semana, desfazer refaz os pendentes como numa edição: o bloco sai e o ciclo segue com a outra faixa, sem aviso novo.
- Decision: 2026-12-23 (agente, D22) — peso, matéria nova ou data da prova mudados seguem a regra de dia ou limite (D9): o bloco volta primeiro na faixa, recalculado; se não couber até a prova, volta sem dia e ganha um quando ela for adiada.
- Parked: INV-11 — cobrar no épico 5 a barra também nesta tela.
