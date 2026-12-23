# Decisões autônomas — epic-proximo-bloco

Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto.

## D1 — Composição da tela inicial
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que a tela mostra além do bloco e do Começar? Qual o título? A faixa aparece?
- Decisão: Título (h1) "Próximo bloco". No topo, "Meu ciclo" e "Editar cadastro" como links discretos. Abaixo, um único painel com matéria, assunto, duração (ex.: "56 min"), atividade (D2), filtro (D3) e o botão "Começar", o único primário. Não aparecem a lista de hoje, totais nem a faixa. Os e2e que procuram "Tela inicial" passam a procurar "Próximo bloco"; "Voltar à tela inicial" continua igual.
- Motivo: O épico pede uma única coisa na tela. Os links são o único caminho para "Meu ciclo" e a edição. A faixa não ajuda a começar e já está em "Meu ciclo".
- Descartadas: lista de hoje — repete "Meu ciclo" e convida a escolher; mostrar a faixa — fora da lista de dados do épico.
- Fontes: tickets/epic-proximo-bloco/epic-proximo-bloco.md (Description, Done when); tickets/epic-ciclo-de-estudos/epic-ciclo-de-estudos.md:64 (link na tela inicial); tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md:82
- Para trocar: acrescentar a linha ou a lista em `app/web/src/Inicio.tsx`; nenhum dado muda.

## D2 — Atividade, ativo e passivo
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Como mostrar a atividade, com e sem leitura inicial?
- Decisão: Rótulo "Atividade". Sem leitura: "Questões (ativo)". Com leitura: "Leitura (passivo) ou resumo (ativo) por 14 min; depois, questões (ativo) por 28 min", em que o segundo número é a duração menos a leitura. Só há texto para `questoes`, a única atividade que o ciclo grava; o épico 6 acrescenta a revisão.
- Motivo: Mostra o que é ativo e passivo sem mudar o dado e respeita a escolha do usuário entre leitura e resumo.
- Descartadas: chamar o bloco novo só de "Questões (ativo)" — esconde o tempo passivo; dividir em dois blocos — contraria a regra do primeiro terço.
- Fontes: glossary.md (Tempo ativo / passivo); epic-ciclo-de-estudos.md:118; decisao-tecnologia-e-dados.md:136
- Para trocar: só o texto da tela.

## D3 — Filtro do QConcursos
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Qual o texto do filtro? Inclui matéria, tópicos ou botão de copiar?
- Decisão: Rótulo "Filtro no QConcursos" e valor "Atos Administrativos, 14 questões" (assunto e número de questões). Sem matéria, que já está logo acima; sem tópicos, botão de copiar, link ou busca. O texto pode ser selecionado.
- Motivo: É o formato dado pelo próprio épico e pelo documento de intenção.
- Descartadas: matéria no filtro — repetição; tópicos — o bloco é por assunto; botão de copiar — função não pedida.
- Fontes: epic-proximo-bloco.md (Description); brainstorm-app-estudos-concursos/brainstorm-app-estudos-concursos.md:25; INV-12. A busca na internet não achou ajuda oficial do QConcursos sobre os nomes dos filtros.
- Para trocar: só o texto da tela.

## D4 — Assunto retirado do edital
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que mostrar quando o bloco ficou sem assunto?
- Decisão: No assunto, "Assunto retirado do edital". No filtro, a matéria: "Direito Administrativo, 14 questões". A duração e a atividade não mudam.
- Motivo: Repete o texto de "Meu ciclo" e deixa um filtro que ainda serve. O nome antigo não está mais no banco.
- Descartadas: guardar uma cópia do nome — dado novo para caso raro; esconder o filtro — deixa o usuário sem ação.
- Fontes: app/web/src/MeuCiclo.tsx (texto do assunto nulo); app/server/db/schema.sql (`ON DELETE SET NULL`); deferred-work.md (a regra de exclusão com registros é dos épicos 4 e 6)
- Para trocar: só o texto da tela.

## D5 — Hoje sem bloco pendente
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-proximo-bloco
- Pergunta: Mostrar o bloco do próximo dia, com Começar, ou dizer que hoje acabou?
- Decisão: Mostra o primeiro bloco com dia, com "Começar" habilitado e, acima do painel, o aviso: "Nada pendente para hoje. Este bloco é de amanhã, quinta-feira, 24 de dezembro. Se quiser, adiante." De dois dias em diante: "Nada pendente para hoje. Este bloco é de sábado, 26 de dezembro. Se quiser, adiante." Bloco de hoje não mostra dia.
- Motivo: A tela sempre tem um próximo passo, diz que hoje não há cobrança e deixa adiantar. O plano continua dentro do limite; passar dele é ato do usuário.
- Descartadas: esconder Começar — impede quem tem tempo de estudar; mostrar o bloco sem dizer o dia — parece cobrança num dia de descanso.
- Fontes: epic-proximo-bloco.md (Outcome); epic-ciclo-de-estudos.md:113 (o ciclo não passa do limite: vale para o que o app planeja); initiative-app-estudos-concursos.md (Outcome)
- Para trocar: esconder "Começar" quando o dia do bloco não for hoje e trocar o aviso; nenhum dado muda.

## D6 — Dia e duração do bloco adiantado
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Ao começar um bloco de outro dia, o `dia` passa a ser hoje? A duração muda?
- Decisão: Não. `dia`, duração, leitura e ordem ficam como planejados; `iniciado_em` (D7) diz quando o estudo aconteceu. Se o ciclo for replanejado, o tempo é descontado do dia planejado: o que foi adiantado libera aquele dia.
- Motivo: `dia` é, por contrato, o dia planejado. Mudar para hoje faria uma edição encher de novo o dia seguinte e obrigaria o Desfazer a lembrar o dia antigo. Os dias estudados usam `registro_bloco.iniciado_em`, não `dia`.
- Descartadas: `dia` = hoje — perde o plano e complica o desfazer; recalcular a duração por hoje — num dia de limite zero daria zero.
- Fontes: decisao-tecnologia-e-dados.md:135 e a definição de dias estudados; app/server/ciclo.ts (`usadosDe`); epic-ciclo-de-estudos.md:72
- Para trocar: gravar `dia` = hoje no Começar e guardar o dia anterior para o Desfazer.

## D7 — O que Começar grava
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-proximo-bloco
- Pergunta: Onde guardar o início? E um bloco em andamento sem início?
- Decisão: Esquema 4, com a coluna `bloco_planejado.iniciado_em TEXT`, data e hora local `AAAA-MM-DDTHH:MM:SS`, nula por padrão e sem CHECK. Começar grava, numa transação, `estado = 'em_andamento'` e `iniciado_em` com a hora do servidor. Pendente tem `iniciado_em` nulo; o épico 4 o mantém ao passar para feito. A migração não altera linhas existentes. Em andamento sem início aparece sem a linha de horário, e o app não inventa hora. `decisao-tecnologia-e-dados.md` é atualizado na mesma mudança.
- Motivo: Um bloco tem no máximo um início válido, e o épico 4 copia o valor para `registro_bloco.iniciado_em`. A migração só acrescenta. Um CHECK em coluna nova é testado nas linhas antigas e poderia impedir a abertura do banco.
- Descartadas: tabela de inícios — histórico que ninguém pediu; criar já o `registro_bloco` — exigiria um registro sem resultado.
- Fontes: app/server/db/open.ts (`MIGRACOES`); app/server/db/schema.sql (`registro_bloco.iniciado_em`); decisao-tecnologia-e-dados.md (Convenções); https://www.sqlite.org/lang_altertable.html
- Para trocar: antes de haver dados, trocar a coluna; depois, nova versão do esquema que copie o valor.

## D8 — Tela depois de Começar
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que a tela mostra com o bloco em andamento e que ação resta?
- Decisão: Título "Bloco em andamento" e o mesmo painel (matéria, assunto, duração, atividade, filtro), sem "Começar" e com o botão secundário "Desfazer início" (D9).
  - Linha de horário: "Começou às 14:05. Fim previsto: 15:01." O fim é o início mais a duração. Se cair depois da meia-noite: "Começou às 23:40. Fim previsto: 00:20 do dia seguinte."
  - Passada a hora do fim, no mesmo dia, o texto não muda. Início em outro dia: ver D11.
  - Nota: "O registro do fim do bloco chega em uma próxima versão. Por enquanto, este bloco fica em andamento até você desfazer o início." O épico 4 troca a nota pelo registro.
  - Sem contagem, alarme ou lembrete.
- Motivo: O usuário ainda precisa do filtro e da atividade enquanto estuda, e a nota diz a verdade sobre o que falta.
- Descartadas: botão de concluir provisório — é do épico 4 e gravaria bloco feito sem resultado; contagem regressiva — é do épico 7.
- Fontes: epic-proximo-bloco.md (Boundaries); tickets/epic-registro-de-bloco/epic-registro-de-bloco.md (Description); tickets/epic-cronometro/epic-cronometro.md (Done when)
- Para trocar: só textos da tela.

## D9 — Desfazer o início
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O início tem volta? Com que texto, confirmação e efeito?
- Decisão: Botão "Desfazer início", sem confirmação. O bloco volta a pendente, `iniciado_em` volta a nulo e, na mesma transação, os pendentes são redistribuídos a partir de hoje (`atualizarCiclo` com `replanejar`).
  - Sem edição do cadastro nem virada do dia, todos os pendentes ficam iguais aos de antes do Começar, e o mesmo bloco volta à tela.
  - Se o dia virou ou o limite mudou, ele volta como o primeiro da sua faixa, com dia e duração recalculados.
  - Se o assunto dele saiu do edital ou a matéria trocou de faixa, os pendentes são refeitos como numa edição: não fica pendente sem assunto nem na faixa errada.
- Motivo: Sem isso o usuário fica preso até o épico 4. Só se perde a hora de início. Redistribuir evita que o bloco volte com duração acima de um limite que diminuiu.
- Descartadas: só trocar o estado — deixa dia e duração velhos depois de uma edição; pedir confirmação — ação comum e refeita com um clique.
- Fontes: app/server/ciclo.ts (`atualizarCiclo`, `planejar`, `refazerCiclo`); EXPERIENCE.md:76 (excluir sem confirmação, com Desfazer); https://www.nngroup.com/articles/confirmation-dialog/. Conferido em 2026-12-23 com banco temporário: começar, desfazer e replanejar deixou os pendentes iguais em 24 de 24 casos (três semanas-tipo, inclusive blocos adiantados), sem edição no meio.
- Para trocar: acrescentar um diálogo antes da ação; os dados não mudam.

## D10 — Um bloco em andamento por vez
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que ocorre ao tentar começar outro?
- Decisão: Só um. A conferência e a gravação ficam na mesma transação. O botão fica desabilitado durante o envio.
  - Repetir o Começar do bloco que já está em andamento (clique duplo, outra aba, nova tentativa) dá certo e mantém o primeiro `iniciado_em`.
  - Tentar começar outro não grava nada; a tela mostra o que está em andamento, com o aviso "Já havia um bloco em andamento. Nenhum outro foi começado."
  - Se o banco tiver mais de um em andamento por gravação direta, a tela mostra o de menor `ordem`.
- Motivo: A tela é de uma única coisa, e repetir o pedido não deve mudar a hora.
- Descartadas: trocar de bloco sozinho — perderia o início do outro; índice único no banco — faria falhar a abertura de um banco que já tivesse dois.
- Fontes: epic-proximo-bloco.md (Description); app/server/db/open.ts (`transacao`, `BEGIN IMMEDIATE`)
- Para trocar: retirar a conferência no servidor e decidir qual bloco a tela mostra.

## D11 — Bloco em andamento quando o dia vira ou o app fecha
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Continua em andamento, volta a pendente ou pergunta?
- Decisão: Continua em andamento e na tela até o usuário desfazer (ou registrar, no épico 4). Começado ontem: "Começou ontem, às 14:05." Antes de ontem: "Começou em 21 de dezembro, às 14:05." "Fim previsto: 00:20." só acompanha essas frases enquanto essa hora não tiver passado.
- Motivo: O app não sabe se o estudo aconteceu; voltar sozinho apagaria um início que o registro usa. Um bloco que cruza a meia-noite conta no dia em que começou.
- Descartadas: voltar a pendente à meia-noite — perde estudo real; perguntar ao abrir — decisão extra, e o botão já está na tela.
- Fontes: decisao-tecnologia-e-dados.md (dias estudados: bloco que cruza a meia-noite); epic-ciclo-de-estudos.md:72
- Para trocar: acrescentar a regra de vencimento em `atualizarCiclo`.

## D12 — Bloco mudou entre a tela e o clique
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que Começar faz? Confere só o id ou o que estava na tela?
- Decisão: Começar envia o que a tela mostrava: matéria, assunto, duração e leitura. O servidor põe o ciclo em dia, acha o próximo bloco e compara esses quatro valores, não o id nem o dia.
  - Iguais: começa o próximo bloco.
  - Diferentes, ou sem bloco: não grava nada, e a tela passa ao estado atual com o aviso "O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar."
  - Desfazer confere id e `iniciado_em`. Se nada está em andamento, a tela só mostra o estado atual. Se o bloco em andamento é outro, não grava, e o aviso é "O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito."
- Motivo: Garante que começa o que o usuário leu, mesmo com id reaproveitado, e não o incomoda quando a edição recriou um bloco igual ou o dia virou sem mudar nada.
- Descartadas: só o id — pode ser de outro bloco; id mais conteúdo — recusa um bloco igual que foi recriado.
- Fontes: tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia-plan.md:181; app/server/ciclo.ts (`refazerCiclo` apaga e recria pendentes); decisao-tecnologia-e-dados.md:141 (passar antes por `atualizarCiclo`)
- Para trocar: incluir o id ou o dia na comparação.

## D13 — Falha de rede
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Quais textos e ações ao abrir, começar e desfazer?
- Decisão: Os links do topo continuam em todos os casos.
  - Abrindo: "Abrindo seu próximo bloco…"
  - Falha ao abrir: "Não consegui abrir seu próximo bloco. Confira se o app ainda está rodando e tente de novo.", com o botão "Tentar de novo".
  - Falha ao começar: o bloco fica na tela, "Começar" volta a ficar habilitado e aparece "Não consegui começar o bloco. Confira se o app ainda está rodando e tente de novo."
  - Falha ao desfazer: "Não consegui desfazer o início. Confira se o app ainda está rodando e tente de novo.", com "Desfazer início" habilitado.
- Motivo: Segue o padrão de "Meu ciclo". Repetir é seguro por D10 e D12, então o próprio botão serve de nova tentativa.
- Descartadas: segundo botão "Tentar de novo" ao lado de Começar — duas ações iguais; repetir sozinho — esconde a falha.
- Fontes: app/web/src/MeuCiclo.tsx (estado de falha); EXPERIENCE.md (Estados por tela)
- Para trocar: só textos da tela.

## D14 — Faltam limites ou a prova passou
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: A tela inicial traz os campos ou leva a "Meu ciclo"? E com bloco em andamento?
- Decisão: Leva a "Meu ciclo", que já tem os campos. O título é "Próximo bloco", sem painel nem Começar.
  - Faltam limites: "Para montar seu ciclo, falta dizer quanto você quer estudar em cada dia." e o botão primário "Informar limites".
  - Prova passada: "A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou." e o botão primário "Informar nova data".
  - Faltando os dois, vale o de limites, como em "Meu ciclo".
  - Bloco em andamento vem antes desses pedidos: a tela mostra D8 sem aviso extra, e o pedido aparece depois de desfazer.
- Motivo: Um só lugar para cada campo e validação, e "Próximo bloco" continua com uma única ação.
- Descartadas: repetir os campos na tela inicial — duplica regras e estados; bloquear o bloco em andamento — esconderia algo já começado.
- Fontes: epic-ciclo-de-estudos.md (E02-REQ-04, E02-REQ-26); app/web/src/MeuCiclo.tsx; EXPERIENCE.md (Meu ciclo)
- Para trocar: usar os mesmos campos de `MeuCiclo` em `Inicio`.

## D15 — Nenhum bloco a mostrar e específicas que não couberam
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: O que a tela mostra em cada caso?
- Decisão: Sem painel nem Começar, com os textos de "Meu ciclo".
  - Nada cabe até a prova: "Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”."
  - Nenhum pendente: "Nenhum bloco pendente."
  - Específicas não couberam: a tela inicial mostra o próximo bloco normalmente; o aviso fica só em "Meu ciclo".
- Motivo: Mesma situação, mesmo texto. O aviso das específicas não muda o que fazer agora.
- Descartadas: aviso das específicas na tela inicial — quebra o "só o próximo bloco"; botão extra para o cadastro — o link já está no topo.
- Fontes: app/web/src/MeuCiclo.tsx (`Blocos`); epic-proximo-bloco.md (Done when)
- Para trocar: incluir na tela inicial a nota que já existe em `MeuCiclo.tsx`.

## D16 — Editar o cadastro com bloco em andamento
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Avisar ou impedir a exclusão da matéria? A tela mostra o nome novo?
- Decisão: Mantém como está, sem aviso nem impedimento: excluir a matéria apaga também o bloco em andamento, e a tela inicial mostra o próximo. Renomear matéria ou assunto muda o nome no bloco em andamento. Mudar peso, limite ou faixa não muda o bloco em andamento. A tela inicial busca os dados de novo sempre que o usuário volta a ela.
- Motivo: O usuário já decidiu a exclusão. O nome vem do edital, não de cópia no bloco.
- Descartadas: impedir — contraria a decisão; avisar — a edição já diz o que saiu e oferece Desfazer.
- Fontes: story-manter-o-ciclo-em-dia-plan.md:47 (decisão do usuário) e :186; epic-ciclo-de-estudos.md:72; app/server/ciclo.ts (`lerCiclo` junta o nome)
- Para trocar: acrescentar um aviso ao salvar o edital; exige rever a decisão do usuário se for para impedir.

## D17 — "Meu ciclo" com bloco em andamento
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Deixar o bloco fora da lista ou mostrá-lo marcado?
- Decisão: Fica fora. "Meu ciclo" continua só com os pendentes; o bloco em andamento aparece na tela inicial e volta à lista se o início for desfeito.
- Motivo: É o requisito aprovado, e a revisão da história 2.2 deixou o bloco em andamento para a tela deste épico.
- Descartadas: mostrar marcado — muda um requisito do épico 2 sem necessidade.
- Fontes: epic-ciclo-de-estudos.md:64; story-manter-o-ciclo-em-dia-plan.md:189
- Para trocar: incluir `em_andamento` na leitura de `lerCiclo` e uma marca na lista.

## D18 — O dia vira com a tela inicial aberta
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: A tela se atualiza sozinha?
- Decisão: Sim, pelo mecanismo de "Meu ciclo": confere a cada minuto, ao focar a janela e ao voltar à aba, e só busca de novo se a data mudou. Vale também com bloco em andamento, para a frase passar a "Começou ontem". Sem mensagem.
- Motivo: O bloco pode ganhar outra duração no novo dia, e a peça já existe.
- Descartadas: só atualizar ao recarregar — mostra plano velho; buscar a cada minuto — pedidos sem uso.
- Fontes: app/web/src/App.tsx:101-120; app/e2e/ciclo.spec.ts:290
- Para trocar: tirar a tela inicial da condição de `virarDia`.

## D19 — Barra "% do edital fechado"
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Mostrar a barra (INV-11) neste épico?
- Decisão: Não mostra nada nem reserva espaço. O épico 5 inclui a barra em todas as telas, inclusive esta. A história registra INV-11 como pendente do épico 5, não como cumprido.
- Motivo: Antes dos registros e da regra de tópico fechado (épico 4), o número não existe; 0% fixo não seria medida.
- Descartadas: 0% fixo — progresso inventado; espaço vazio — parece defeito.
- Fontes: tickets/epic-onboarding/epic-onboarding.md:39 e :76; tickets/epic-painel-de-entregas/epic-painel-de-entregas.md:41; deferred-work.md (tópico fechado depende do épico 4)
- Para trocar: antecipar parte do épico 5.

## D20 — Divisão do épico
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-proximo-bloco
- Pergunta: Uma história ou duas?
- Decisão: Uma só, "Começar o próximo bloco", de risco medium, sem dependência aberta (a história 2.2 está pronta). Inclui a tela e seus estados, Começar, Desfazer e o esquema 4.
- Motivo: Só a tela com Começar entrega o resultado do épico, e tudo se confere numa sentada. O risco medium vem da migração do banco e da mudança de estado do ciclo.
- Descartadas: duas histórias — a primeira deixaria uma tela sem ação e faria mexer duas vezes nos mesmos arquivos e testes.
- Fontes: epic-proximo-bloco.md (Outcome, Done when); app/server/db/open.ts
- Para trocar: separar em "ver o próximo bloco" (D1 a D5, D14, D15, D18) e "começar e desfazer" (as demais).

## D21 — Desfazer bloco cuja faixa não cabe mais em nenhum dia
- Data: 2026-12-23 · Marcação: segura · Ticket: 3.1
- Pergunta: O que ocorre ao desfazer o início se, pelo cadastro atual, nenhum dia da semana comporta um bloco da faixa dele? A pessoa vê um aviso?
- Decisão: Completa a D9. Os pendentes são refeitos como numa edição, na mesma transação: o bloco desfeito sai, nenhum pendente fica nessa faixa, e o ciclo segue com a outra.
  - "Não cabe" é pela semana-tipo, os limites e os pesos (`dividirDia` dá zero à faixa nos sete dias), não pela data da prova (D22) nem pelo tempo já usado hoje.
  - Sem aviso novo: a tela inicial mostra o próximo bloco atual, ou o texto de D15 se não houver. Se a faixa for a específica, "Meu ciclo" já mostra "As matérias específicas não couberam em nenhum dia…". Se for a base, não há aviso, como já ocorre na edição.
  - Se depois a faixa voltar a caber, a edição que permitiu isso refaz os pendentes e a inclui de novo.
- Motivo: O usuário decidiu que editar o cadastro refaz os pendentes na hora; este bloco só escapou por estar em andamento. Mantê-lo sem dia pode travar o ciclo só da base, que não termina com um bloco em aberto. Só se perde o início, que a pessoa pediu para apagar. Um aviso aqui repetiria o de "Meu ciclo" e não mudaria o que fazer agora (D15).
- Descartadas: deixar pendente sem dia — trava o ciclo; encaixar à força num dia — fura o piso de 15 min ou o limite do usuário; aviso próprio na tela inicial — texto novo para caso raro.
- Fontes: tickets/epic-ciclo-de-estudos/epic-ciclo-de-estudos.md:71 (E02-REQ-21) e a decisão do usuário nas Notes; tickets/epic-ciclo-de-estudos/tickets/story-ver-o-primeiro-ciclo-de-estudos-plan.md:42 (decisão do usuário: ciclo só da base e aviso em "Meu ciclo"); app/server/ciclo.ts:142 (`terminou`) e :190 (`refazerCiclo`); app/web/src/MeuCiclo.tsx:102; research-comecar-o-proximo-bloco/research-comecar-o-proximo-bloco.md. Conferido em 2026-12-23 com banco temporário (base 30, específica 40 que cai para 10, 20 min por dia, 60 dias): só replanejando, 0 ciclos novos e 54 dias sem bloco; refazendo, 8 ciclos novos e nenhum dia sem bloco.
- Para trocar: para avisar, devolver um código no Desfazer e mostrar uma frase na tela inicial; nenhum dado muda.

## D22 — Desfazer depois de mudar peso, matéria nova ou data da prova
- Data: 2026-12-23 · Marcação: segura · Ticket: 3.1
- Pergunta: O que ocorre ao desfazer o início se, com o bloco em andamento, mudou um peso, entrou uma matéria ou mudou a data da prova?
- Decisão: Confirma a proposta da pesquisa. Vale a mesma regra de dia ou limite mudado (D9): o bloco volta como primeiro da sua faixa, com dia e duração recalculados pelo cadastro atual.
  - Se a mudança fez a faixa não caber em nenhum dia, vale D21.
  - Se a nova data da prova vem antes do primeiro dia em que ele cabe, ele volta como primeiro da faixa, mas sem dia, e a tela inicial segue com o primeiro bloco que tem dia ou o texto de D15. Ao adiar a prova, ele ganha dia.
  - Se a prova já passou, a tela pede a nova data (D14) e o bloco é replanejado ao salvá-la.
- Motivo: Os outros pendentes já foram refeitos ou replanejados na edição, contando este bloco na rotação; ele só precisa de dia e duração novos. Faltar dia por causa da prova é uma regra que já existe e não trava nada: não há o que planejar depois dela.
- Descartadas: refazer sempre — trocaria os ids e poderia mudar a sequência sem necessidade; pôr o bloco na posição que a nova prioridade daria — tiraria da frente o que a pessoa já tinha começado.
- Fontes: D9; app/server/ciclo.ts:103 (`planejar`); app/server/cadastro.ts (`salvarProva` replaneja); app/shared/ciclo.ts:290 (sem dia depois da prova); decisao-tecnologia-e-dados.md:135. Conferido em 2026-12-23 com banco temporário: peso, matéria nova e data da prova, nas duas faixas, 6 de 6 voltaram primeiro na faixa e com dia; com a prova antes do único dia possível, voltou sem dia e ganhou dia ao adiar a prova.
- Para trocar: chamar `refazerCiclo` também nesses casos; nenhum formato de dado muda.
