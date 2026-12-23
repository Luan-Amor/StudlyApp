- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/tickets/story-decidir-tecnologia-e-modelo-de-dados-do-app-plan.md`
  summary: Decidir no épico 4 se o registro de fim de bloco pede o tópico ou se o "tópico fechado" cai para o assunto; sem isso a barra "% do edital fechado" (épico 5) não tem como fechar tópicos.
  evidence: CAP-5 define o registro de ~10 s com assunto, tempo e questões, sem tópico; o modelo calcula tópico fechado por registro_bloco.topico_id, que é opcional (revisão da história 1.1, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia-plan.md`
  summary: Decidir nos épicos 4 e 6 o que acontece com blocos feitos e registros quando o usuário exclui um assunto do edital.
  evidence: bloco_planejado.assunto_id vira nulo na exclusão (ON DELETE SET NULL), então o bloco feito perde o assunto; com registro, a exclusão falha (RESTRICT).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia-plan.md`
  summary: Na edição do edital, o clique em "Salvar edital" logo depois de digitar um peso inválido pode se perder.
  evidence: O motivo aparece ao sair do campo e empurra o botão antes de o clique terminar; visto no e2e da história 2.2, que usa Tab antes de salvar, como o da 1.2.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/story-comecar-o-proximo-bloco-plan.md`
  summary: Decidir se a tela inicial mantém o bloco em andamento e tenta de novo sozinha quando falha a busca automática da virada do dia.
  evidence: Hoje o painel some, o título volta a "Próximo bloco" e só "Tentar de novo" recupera; nenhum dado se perde (app/web/src/Inicio.tsx:69; F3 da retrospectiva do épico 3, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/story-comecar-o-proximo-bloco-plan.md`
  summary: Decidir no épico 4 como registrar o primeiro terço do bloco com leitura inicial (leitura, passivo, ou resumo, ativo), separado das questões (INV-10).
  evidence: O bloco guarda uma só atividade, questoes, e registro_bloco aceita um só tempo_tipo por registro (decisao-tecnologia-e-dados.md, tabelas bloco_planejado e registro_bloco; F4 da retrospectiva do épico 3, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/bug-duracao-quebra-em-duas-linhas-no-proximo-bloco-plan.md`
  summary: Em "Meu ciclo", quebrar palavras muito longas de matéria e assunto para não passarem da borda.
  evidence: Uma palavra de 67 letras sem espaço passa da borda e, em 375 px, a página rola 324 px para o lado; o ticket 3.2 corrigiu só a tela inicial (app/web/src/MeuCiclo.tsx; F11 da retrospectiva do épico 3, 2026-12-23).

## Deferred from: code review of story-manter-o-ciclo-em-dia-plan (2026-12-23)

- Excluir um assunto deixa sem assunto os blocos já feitos dele [app/server/db/schema.sql] — pré-existente (história 1.1); já anotado em deferred-work.md para os épicos 4 e 6
- História 2.2 e épico 2 não registram as quatro decisões do plano [story-manter-o-ciclo-em-dia.md] — a correção edita arquivo de ticket; cabe à Sofia (PO)
