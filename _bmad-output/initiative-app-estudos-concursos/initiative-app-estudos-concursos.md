---
type: initiative
title: "App pessoal de estudos para concursos — v1"
okrs: [OKR-1]
sources:
  - _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md
  - _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/ideas.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
risk: medium
---

# App pessoal de estudos para concursos — v1

## Description

App web local, no computador (Linux), que rege a rotina de estudos de um único usuário: plano → bloco → registro → revisão → progresso. As questões continuam no QConcursos; o app diz o que fazer, registra o resultado e mostra progresso real (honesto, visível e sem decisão). Origem: [documento de intenção](brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md), escopo MUST v1 validado em 2026-12-21.

## Outcome

O usuário, que hoje faz questões aleatórias e perde a constância, abre o app, segue o próximo bloco sem decidir nada e fecha sabendo se estudou o bastante e se estudou bem.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Dias estudados | a definir | a definir | a definir | a definir | Contagem de dias com bloco concluído, a partir dos registros de fim de bloco | epic-registro-de-bloco |

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Onboarding: edital em árvore (matéria → assunto → tópico) com peso por matéria, data da prova e semana-tipo (trabalho, curso, sono); ao final entrega o 1º ciclo | epic-onboarding | — |
| CAP-2 | Ciclo de estudos em 2 faixas: base (Português, Raciocínio Lógico) em doses diárias + específicas em rotação, ambas dimensionadas pelo tempo livre do dia; prioridade = peso × (1 − acerto limpo) | epic-ciclo-de-estudos | — |
| CAP-3 | Tela "Próximo bloco": uma única coisa (matéria, assunto, atividade, duração, filtro do QConcursos) e o botão Começar | epic-proximo-bloco | — |
| CAP-4 | Cronômetro de apoio, opcional: blocos com fim definido, pausa por inatividade, aviso ao parar; Pomodoro opcional, com as pausas registradas | epic-cronometro | — |
| CAP-5 | Registro de fim de bloco em ~10 s: assunto, tempo, questões feitas/certas/chutes; lembrete no fim do bloco previsto | epic-registro-de-bloco | OKR-1 |
| CAP-6 | Caderno de erros com revisão espaçada (1 → 7 → 30 dias): refazer as erradas e depois 10–20 questões novas; revisões vencidas abrem a sessão; lista em três abas (A fazer, Próximas, Encerradas) | epic-caderno-de-erros | — |
| CAP-7 | Painel de entregas: blocos concluídos, tópicos fechados, acerto limpo e barra "% do edital fechado"; horas previstas × feitas, por semana e por dia, em segundo plano | epic-painel-de-entregas | — |
| CAP-8 | Importar o edital colando o texto: o app monta a árvore e o usuário a revisa antes de salvar; sem rede e sem IA | epic-importar-edital | — |
| CAP-9 | Nível inicial em cada matéria, informado pelo usuário, que orienta a prioridade enquanto não há acertos registrados | epic-nivel-inicial | — |

## Invariants

- **INV-1 — Chute é erro:** O app deve contar como erro todo acerto marcado como chute.
- **INV-2 — Acerto limpo:** O app deve contar como acerto limpo só a resposta certa dada sem consulta e com certeza.
- **INV-3 — Só questões novas decidem:** O app deve decidir avanço de revisão e fechamento de tópico só pelo acerto limpo em questões novas.
- **INV-4 — Limiar único:** O app deve usar 70% de acerto limpo como limiar de avanço de revisão e de fechamento de tópico.
- **INV-5 — Bloco mínimo:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve não contá-lo como concluído nem aplicar o limiar de 70%.
- **INV-6 — Degraus da revisão:** SE o acerto limpo nas novas ficar abaixo de 70%, ENTÃO o app deve voltar o assunto ao degrau de 1 dia.
- **INV-7 — Tópico reabre:** SE o último bloco válido de um tópico fechado, de revisão ou não, ficar abaixo de 70% de acerto limpo, ENTÃO o app deve reabri-lo e descontá-lo da barra do edital.
- **INV-8 — Dívida primeiro:** O app deve pôr as revisões vencidas no início da sessão, antes de matéria nova.
- **INV-9 — Atraso desloca:** SE um bloco planejado não for feito, ENTÃO o ciclo deve continuar daquele bloco, sem descartar a sequência.
- **INV-10 — Ativo vs. passivo:** O app deve registrar tempo ativo (questões, resumo, revisão) separado do passivo (leitura, aulas).
- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Done when

- A partir de um edital em árvore, uma data de prova e uma semana-tipo, o onboarding entrega um 1º ciclo com as duas faixas (CAP-1, CAP-2).
- Um ciclo completo roda no Linux: Próximo bloco → Começar → registro em ~10 s → painel atualizado, sem o usuário escolher o que estudar (CAP-3, CAP-5, CAP-7).
- Um roteiro de teste mostra o caderno de erros avançando 1 → 7 → 30 dias com ≥ 70%, voltando a 1 dia com < 70% e retirando o assunto após 30 dias (INV-3, INV-4, INV-6).
- Um roteiro de teste mostra um tópico fechado reabrindo e a barra do edital caindo quando uma revisão fica abaixo de 70% (INV-7, INV-11).
- Um bloco com menos de 10 questões novas não conta como concluído (INV-5).
- Os registros permitem contar os dias estudados em qualquer janela, e o resultado bate com uma contagem manual (OKR-1).

## Boundaries

- Non-goal: SHOULD v1.1 — relatório semanal, GPS da aprovação, cenários de recuperação de atraso, dia mínimo e constância tolerante, aulas do curso como blocos fixos.
- Non-goal: COULD — redação semanal, linha do tempo e espelho de progresso, bloqueio de distrações, percepção vs. realidade, botão "travei", mapa curso × edital, importação do edital por PDF ou IA.
- Non-goal: WON'T — app nativo de iPhone ou conta Apple, banco de questões próprio, raspagem do QConcursos, nota de corte histórica, PDFs dentro do app, catálogo de editais prontos.
- Non-goal: vários concursos ao mesmo tempo e uso no celular (2026-12-24).
- Touch point: QConcursos — o app aponta filtros e recebe resultados digitados; owner: CAP-3, CAP-5.

## References

- source — _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md, seções "Escopo v1 — MUST" e "Definições-chave"
- source — _bmad-output/initiative-app-estudos-concursos/brainstorm-app-estudos-concursos/ideas.md, decisões de 2026-12-21
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md (base visual que os próximos épicos herdam)

## Notes

- Assumption: o ciclo só agenda estudo nas janelas livres da semana-tipo, e o "tempo disponível do dia" (que define 10–20 questões) vem dela.
- Assumption: a v1 não tem componente de celular; notificações no celular ficam para depois.
- Assumption: dia estudado = dia com pelo menos 1 bloco concluído; a v1 conta a partir dos registros, sem tela de constância (essa é SHOULD v1.1).
- Open question: OKR-1 — qual janela (ex.: últimos 14 dias) e quais faixas aceitável / boa / excelente? Owner: usuário.
- Decision: 2026-12-21 — a medida de sucesso da v1 é "dias estudados" (usuário).
- Decision: 2026-12-21 — a dose diária da faixa base e a rotação das específicas dependem do tempo livre do dia (usuário).
- Decision: 2026-12-21 — divisão em 7 épicos, um por capacidade, na ordem onboarding → ciclo → próximo bloco → registro → painel → caderno de erros → cronômetro (usuário aprovou).
- Decision: 2026-12-21 — "Próximo bloco" e "Registro" ficam em épicos separados, cada um verificável sozinho (usuário aprovou).
- Decision: 2026-12-21 — cronômetro por último, por ser opcional; o registro funciona sem ele (usuário aprovou).
- Decision: 2026-12-21 — tecnologia e modelo de dados decididos na 1ª história do epic-onboarding, com o usuário, sem arquitetura à parte (usuário aprovou).
- Decision: 2026-12-24 — depois da comparação com o iEstudos (https://iestudos.com.br/), entram horas previstas × feitas (CAP-7), abas de revisão (CAP-6), Pomodoro (CAP-4), importar o edital por texto (CAP-8) e nível inicial (CAP-9); ordem: painel → caderno → cronômetro → importar → nível (usuário aprovou).
- Decision: 2026-12-24 — os degraus 1 → 7 → 30 dias com 70% ficam; as datas fixas 1, 7, 30 e 60 dias do iEstudos não entram (usuário aprovou).
- Decision: 2026-12-24 — ficam fora vários concursos e celular, por mexerem na base do app, e o catálogo de editais, que os termos do iEstudos proíbem copiar (usuário aprovou).
- Decision: 2026-12-24 — INV-7 muda: entrar no caderno não reabre o tópico; só um último bloco abaixo de 70% reabre. Antes, um bloco com 12 de 14 fechava e reabria o tópico na mesma hora (usuário).
- Parked: regra para excluir um tópico que já tem registros ou está no caderno de erros — rever nos épicos 4 e 6 (levantado pela Sally em 2026-12-23).
