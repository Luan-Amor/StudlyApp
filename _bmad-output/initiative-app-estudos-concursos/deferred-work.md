- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/tickets/story-decidir-tecnologia-e-modelo-de-dados-do-app-plan.md`
  summary: Decidir no épico 4 se o registro de fim de bloco pede o tópico ou se o "tópico fechado" cai para o assunto; sem isso a barra "% do edital fechado" (épico 5) não tem como fechar tópicos.
  evidence: CAP-5 define o registro de ~10 s com assunto, tempo e questões, sem tópico; o modelo calcula tópico fechado por registro_bloco.topico_id, que é opcional (revisão da história 1.1, 2026-12-23).
  resolved: 2026-12-23, épico 4 (D1, história 4.2) — o campo "Tópico" aparece com dois ou mais tópicos; "O assunto todo" grava nulo e conta para todos os tópicos do assunto. A barra em si é do épico 5.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia-plan.md`
  summary: Decidir no épico 6 como o caderno de erros trata o assunto excluído do edital. A parte de blocos feitos e registros está resolvida.
  evidence: A D18 do épico 4 já propõe que o erro de assunto retirado fique no banco, sem gerar revisão nem contar como saída do caderno, e volte a valer se o assunto voltar; falta construir com o caderno.
  resolved: em parte, 2026-12-23, épico 4 (D18, história 4.1) — o assunto com registro ou bloco feito fica guardado como retirado (retirado_em); os registros não mudam, e o bloco feito mantém o assunto.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-ciclo-de-estudos/tickets/story-manter-o-ciclo-em-dia-plan.md`
  summary: Na edição do edital, o clique em "Salvar edital" logo depois de digitar um peso inválido pode se perder.
  evidence: O motivo aparece ao sair do campo e empurra o botão antes de o clique terminar; visto no e2e da história 2.2, que usa Tab antes de salvar, como o da 1.2.
  resolved: 2026-12-25, épico 8 (D211, história 8.1) — sair do campo com o mouse só mostra o motivo depois que o clique termina; com Tab, continua na hora.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/story-comecar-o-proximo-bloco-plan.md`
  summary: Decidir se a tela inicial mantém o bloco em andamento e tenta de novo sozinha quando falha a busca automática da virada do dia.
  evidence: Hoje o painel some, o título volta a "Próximo bloco" e só "Tentar de novo" recupera; nenhum dado se perde (app/web/src/Inicio.tsx:69; F3 da retrospectiva do épico 3, 2026-12-23).
  resolved: 2026-12-23, épico 4 (D16, história 4.2) — se a busca automática falha, a tela fica como está e tenta de novo sozinha.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/story-comecar-o-proximo-bloco-plan.md`
  summary: Decidir no épico 4 como registrar o primeiro terço do bloco com leitura inicial (leitura, passivo, ou resumo, ativo), separado das questões (INV-10).
  evidence: O bloco guarda uma só atividade, questoes, e registro_bloco aceita um só tempo_tipo por registro (decisao-tecnologia-e-dados.md, tabelas bloco_planejado e registro_bloco; F4 da retrospectiva do épico 3, 2026-12-23).
  resolved: 2026-12-23, épico 4 (D2, história 4.2) — o registro grava duas partes com o mesmo início: leitura (passivo) ou resumo (ativo), e questões.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco/tickets/bug-duracao-quebra-em-duas-linhas-no-proximo-bloco-plan.md`
  summary: Em "Meu ciclo", quebrar palavras muito longas de matéria e assunto para não passarem da borda.
  evidence: Uma palavra de 67 letras sem espaço passa da borda e, em 375 px, a página rola 324 px para o lado; o ticket 3.2 corrigiu só a tela inicial (app/web/src/MeuCiclo.tsx; F11 da retrospectiva do épico 3, 2026-12-23).
  resolved: 2026-12-25, épico 8 (D211, história 8.1) — a lista de "Meu ciclo" quebra a palavra longa; conferido em 375 px com um endereço de 80 caracteres.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-ser-lembrado-no-fim-do-bloco-plan.md`
  summary: Decidir o que o lembrete faz quando outra aba começa um bloco, ou exclui a matéria de um bloco que esta aba não viu começar.
  evidence: A aba B segue com o lembrete de um bloco que não existe mais, contra E04-REQ-35; e, se a aba que começou o bloco é fechada, a outra nunca lembra. A D35 não trata desses casos (app/web/src/lembrete.ts:170 e :182; R3 da retrospectiva do épico 4, 2026-12-23).
  resolved: 2026-12-25, épico 7 (D85, história 7.1) — começar um bloco e salvar o edital avisam as outras abas, que releem o estado e atualizam só o lembrete e o título.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-excluir-do-edital-sem-perder-registros-plan.md`
  summary: Decidir se a edição do edital relê o cadastro ao abrir, para uma aba antiga não desfazer em silêncio o que outra salvou.
  evidence: A aba antiga grava o edital inteiro com a cópia lida ao abrir a página: mudou só um peso, e a matéria criada em outra aba saiu do edital com o bloco feito dela; o registro ficou, sem o bloco (app/web/src/App.tsx:501; R4 da retrospectiva do épico 4, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-corrigir-o-registro-recem-salvo-plan.md`
  summary: Cobrir com testes regras do registro que estão certas, mas podem ser quebradas sem que npm test acuse.
  evidence: Faltam: estado devolvido quando registrar ou corrigir é recusado depois que o dia virou (app/server/registro.ts:180 e :239); corrigir registro cujo tópico saiu do edital; segundo bloco avisado na mesma página aberta; e, nos testes com sorteio, edições do edital além de excluir matéria, como peso e assunto (R5 da retrospectiva do épico 4, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-corrigir-o-registro-recem-salvo-plan.md`
  summary: Escrever um texto próprio para a correção recusada quando o registro não existe mais.
  evidence: Se outra aba corrigiu o registro e desfez o início, corrigir mostra "O registro ficou como estava", o que é falso; nada mais se perde (app/server/registro.ts:238; R6 da retrospectiva do épico 4, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-registrar-o-fim-do-bloco-plan.md`
  summary: Decidir se assunto novo registrado com "Direto nas questões" e 0 feitas mantém a leitura inicial quando o ciclo é refeito.
  evidence: O bloco volta com a leitura, mas mudar um peso o refaz sem ela (59 min com 20 de leitura vira 59 com 0), porque o registro vazio já conta como assunto visto (app/server/ciclo.ts, `vistos` em `materiasDe`; R7 da retrospectiva do épico 4, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-ser-lembrado-no-fim-do-bloco-plan.md`
  summary: Anunciar ao leitor de tela a resposta ao pedido de notificação.
  evidence: O texto é visível, mas fica fora de região anunciada, e o foco vai ao título (app/web/src/Inicio.tsx:414; R8 da retrospectiva do épico 4, 2026-12-23).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/tickets/story-ser-lembrado-no-fim-do-bloco-plan.md`
  summary: Separar duas sessões do mesmo bloco começadas no mesmo segundo.
  evidence: A sessão é achada por bloco e iniciado_em, com precisão de segundo: parcial de 5 e novo registro de 6 viram 11 no resumo, e corrigir apaga as duas. Improvável no uso real; já era assim antes da história 4.4 (app/server/registro.ts, `lerSessao`; app/e2e/registro.spec.ts:852; adiado do plano da 4.4 e R9 da retrospectiva do épico 4, 2026-12-23).
  resolved: 2026-12-25, épico 7 (D85, história 7.1) — recomeçar o bloco no segundo de uma sessão registrada grava 1 segundo depois do maior início dela.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/story-abrir-o-painel-de-entregas-plan.md`
  summary: Decidir se a falha ao trocar de semana mantém na tela as entregas já abertas.
  evidence: Se só esse pedido falha, blocos, tópicos e acerto somem junto com as horas; "Tentar de novo" recupera, na semana pedida, e E05-REQ-16 só fala do painel que não abre (app/web/src/consulta.ts:33 e app/web/src/Entregas.tsx, `aoTrocar`; R3 da retrospectiva do épico 5, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/story-abrir-o-painel-de-entregas-plan.md`
  summary: Manter o foco ao acionar "Tentar de novo" pelo teclado nas telas só de leitura.
  evidence: Depois do Enter, o botão some e o foco fica no `body` (app/web/src/consulta.ts:47; R4 da retrospectiva do épico 5, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/story-ver-a-barra-do-edital-em-todas-as-telas-plan.md`
  summary: Decidir como a barra e o painel tratam um registro com início no futuro.
  evidence: Só ocorre se o relógio do computador esteve adiantado: o registro decide o tópico até a data dele chegar e entra nos blocos, mas a semana dele não abre (app/server/entregas.ts:19, `registrosNovas`; R6 da retrospectiva do épico 5, relato da lente de casos de borda, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/bug-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null-plan.md`
  summary: Decidir como mostrar os avisos do primeiro acesso quando o campo em uso está longe do topo.
  evidence: Em 375 px, com 14 matérias, mudar a última na aba antiga mostra "O cadastro foi concluído enquanto esta tela estava aberta." mais de 500 px acima da parte visível; "Não consegui salvar." fica no mesmo lugar (app/web/src/App.tsx:658, `avisos`; D45; R9 da retrospectiva do épico 5, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/tickets/bug-rascunho-de-aba-antiga-apaga-os-pesos-e-a-barra-mostra-null-plan.md`
  summary: Cobrir com e2e a troca de passo durante o envio de "Concluir cadastro".
  evidence: Conferido à mão, está certo: sem mudança, abre a tela inicial; com mudança recusada, fica no passo aberto, com o aviso em foco. Os e2e da BUG-26 só cobrem o passo 3 (app/web/src/App.tsx, `concluirCadastro`; R10 da retrospectiva do épico 5, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Reconhecer "Todos os cargos", sem ponto, logo acima de "1. …", como linha solta, e não como matéria.
  evidence: Rodado: "NÍVEL MÉDIO" com duas matérias numeradas e, depois, "NÍVEL SUPERIOR", "Todos os cargos" e "1. …": a linha vira matéria com título próprio, a segunda leitura não acontece e as matérias do primeiro nível ficam em "Fora", à vista. É a regra da D205, anterior à história. É a de maior efeito das adiadas (D250; app/shared/importar.ts, lerTitulo; revisão de acompanhamento da história 8.3, 2026-12-26).
  resolved: 2026-12-26, épico 8 (D252, correção 8.5) — a linha em minúsculas logo acima de "1. Língua Portuguesa: …" vai para "Fora", e as numeradas são matérias (caso 115).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Decidir o que fazer com a linha de uma matéria que não traz conta própria no meio de matérias que trazem.
  evidence: Rodado: "1. Língua Portuguesa: 1. Crase. 2. Vírgula.", "2. Atualidades: fatos.", "3. Informática: 1. Redes.": a conta não anda, pela letra da D238, e as matérias seguintes entram na primeira (D250; app/shared/importar.ts, separarMaterias e lerNumerada; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Separar o item próprio de uma matéria do número seguinte das matérias quando os dois coincidem.
  evidence: Rodado: em "2. Informática:" com os itens 1 e 2 e "3. Banco de dados: conceitos.", o item vira matéria falsa, e "3. Direito Penal: …" vira assunto dela. É ambíguo até aparecer o segundo 3. Também é o limite escrito na D245 (app/shared/importar.ts, lerNumerada; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Tratar "BLOCO II – CONHECIMENTOS ESPECÍFICOS" como título que abre o trecho específico da D237.
  evidence: Os itens numerados dele viram matérias falsas, à vista (D250; app/shared/importar.ts, separarMaterias; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Aceitar "1.1" no meio da linha como sinal de que o trecho específico é de itens.
  evidence: "1. Gestão de pessoas: conceitos. 1.1 Liderança: tipos." na mesma linha dá matérias falsas, à vista (D250; app/shared/importar.ts, separarMaterias; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Pular a linha entre parênteses entre o módulo genérico e as matérias numeradas dele.
  evidence: "MÓDULO I – FORMAÇÃO GERAL", "(Para todos os cargos)", "1. Língua Portuguesa: …": o módulo vira a matéria, e Língua Portuguesa, assunto dela, como antes da história (D250; app/shared/importar.ts, lerTitulo; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Ler as matérias de "CONHECIMENTOS GERAIS" quando a primeira linha numerada não serve de matéria.
  evidence: "1. Atualidades." logo abaixo do título faz a seção virar matéria, e as outras viram assuntos dela, como antes da história (D250; app/shared/importar.ts, separarMaterias; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Aceitar "2. Conhecimentos Específicos.", com ponto no fim, como título de seção.
  evidence: Continua assunto da matéria anterior, e a primeira matéria específica também; limite escrito na D247 (app/shared/importar.ts, lerTitulo; revisão de acompanhamento da história 8.3, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado-plan.md`
  summary: Manter na tela o que se digita na edição entre "Salvar edital" e a resposta.
  evidence: A resposta troca a seção da tela sem olhar o que mudou durante o pedido. Entra na correção 4 do épico 8 (D259; app/web/src/App.tsx, `salvarAba`; revisão da história 8.2 e R2 da retrospectiva do épico 8, 2026-12-26).
  resolved: 2026-12-26, épico 8 (D259, D260 e D262 a D264, correção 8.4) — o que muda depois do clique fica na tela, como não salvo, e a resposta só põe os ids; os salvamentos da edição saem um por vez.
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado-plan.md`
  summary: Tornar o teste de tempo da segunda leitura estável com a máquina carregada.
  evidence: Com carga perto de 15, "metade do texto leva cerca de metade do tempo" mediu 676 ms e 2401 ms e falhou; sozinho, passa (app/shared/importar.test.ts; revisão da história 8.2, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado-plan.md`
  summary: Tratar a matéria repetida que fica vazia ao trocar o edital.
  evidence: Reproduzido na função: a primeira "Direito" fica sem assunto, o que saiu aparece no aviso, e "Salvar edital" recusa até o usuário excluí-la. Só ocorre com matérias repetidas no cadastro (D226; app/shared/juntar.ts; retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado-plan.md`
  summary: Fazer o aviso de nome mudado funcionar em texto numerado sem nome que autorize.
  evidence: Rodado: ao trocar "Língua Portuguesa" pelo nome antigo, como o aviso pede, "1. Comunicação: Crase." e "2. Informática: Redes." são recusados. Mudar o aviso ou a leitura (D235 e D236; app/shared/juntar.ts; R11 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado-plan.md`
  summary: Dar sinal na tela enquanto "Colar o texto do edital" espera um salvamento.
  evidence: O clique não mostra nada até a resposta chegar. Já recusado na revisão da história 8.2 (D260; app/web/src/App.tsx, `abrirImportacao`; R16 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Ler as matérias numeradas depois de "Conhecimentos Específicos" e "Para todos os cargos.".
  evidence: O texto é recusado; a lente mediu que o commit `b9ca0a0` o lia. Vem do trecho específico da D236, e precisa de decisão (D261; app/shared/importar.ts; R10 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Dar a mesma lista para gerais e específicos numerados colados em duas vezes ou de uma vez.
  evidence: Rodado: os específicos colados sozinhos viram a matéria "Conhecimentos Específicos", com as outras dentro; colados juntos, são quatro matérias (D236; app/shared/importar.ts, `lerEdital`; R12 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md`
  summary: Reconhecer "TODOS OS CARGOS", em maiúsculas, acima das matérias numeradas, como título.
  evidence: A linha ainda vira a única matéria, com as outras dentro. A D252 só trata a linha em minúsculas (D261; app/shared/importar.ts, `lerTitulo`; decisões da correção do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-colar-o-texto-e-montar-o-edital-plan.md`
  summary: Avisar quando um tópico digitado em assunto sem nome não é gravado.
  evidence: Reproduzido na tela: ao salvar, o tópico some, com "Alterações salvas.". O descarte é anterior ao épico 8 (app/web/src/api.ts, `editalParaEnvio`; R13 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-colar-o-texto-e-montar-o-edital-plan.md`
  summary: Devolver o nome salvo quando o usuário apaga um nome letra por letra.
  evidence: Reproduzido: fica a primeira letra ("D"), e na importação o nome errado deixa de casar. Anterior ao épico 8 (app/web/src/Edital.tsx, `Nome`; R14 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-colar-o-texto-e-montar-o-edital-plan.md`
  summary: Devolver o texto colado ao desfazer a importação.
  evidence: Só lido no código: "Desfazer" devolve o edital, mas o campo do texto fica vazio (app/web/src/App.tsx, `usarImportado`; R15 da retrospectiva do épico 8, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Separar matérias numeradas quando uma delas traz a conta própria em linhas "Nome: …".
  evidence: Rodado: "1. Língua Portuguesa:", "1. Português: variação.", "2. Crase: uso." e "2. Informática: Redes." dão uma matéria só, sem nada em "Fora". Já era assim em `b9ca0a0`; a D254 não escreve esse limite (S1; app/shared/importar.ts; segunda revisão do épico 8, 2026-12-27).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Reconhecer "2. Conhecimentos Gerais" como título de seção entre matérias numeradas, sem trazer de volta R8 e R9.
  evidence: Rodado: em "1. Língua Portuguesa: Crase.", "2. Conhecimentos Gerais", "1. História: Brasil." e "2. Geografia: Mundo.", História vira assunto de Língua Portuguesa. Voltou com a D255 (S2; app/shared/importar.ts, `lerTitulo`; segunda revisão do épico 8, 2026-12-27).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Não desmontar a lista numerada quando uma linha partida recomeça por "Nome: …".
  evidence: Reproduzir: "1. Língua Portuguesa: Crase.", "Regência: tipos." e "2. Direito Penal: Crime.". Anterior à correção 8.5 (S3; app/shared/importar.ts; segunda revisão do épico 8, 2026-12-27).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Não engolir as matérias seguintes quando a linha acaba em "título" e os números não têm ponto.
  evidence: Reproduzir: "1 Língua Portuguesa: gêneros: poema, título" e "2 Informática: Redes.". Veio com a correção 8.5; é o limite escrito na D266 (S4; app/shared/importar.ts; segunda revisão do épico 8, 2026-12-27).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-trocar-o-edital-em-partes-e-mudar-a-tela-durante-salvar-plan.md`
  summary: Não perder o segundo clique em salvar quando a página fecha antes da primeira resposta.
  evidence: Reproduzido com a resposta presa por 300 ms: a segunda mudança não é gravada; sem prender, gravou. Nenhum registro se perde (S6; D262; app/web/src/App.tsx; segunda revisão do épico 8, 2026-12-27).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-dosar-as-revisoes-no-dia-de-estudo-plan.md`
  summary: Pergunta ao usuário: com 60 min de estudo por dia ou menos, ele aceita que a faixa de menor peso, ou toda a matéria nova, quase pare enquanto houver revisão?
  evidence: Em 90 dias simulados, com T de 60 e base com 60% dos pesos, as específicas ficaram com 72 min e a base com 2.718; com T de 20, 62 dias não tiveram matéria nova. Alternativas: manter, aumentar o limite do dia ou compensar a faixa atrasada (D57 e D64; R2 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-fazer-a-revisao-vencida-plan.md`
  summary: Pergunta ao usuário: a revisão deve valer para o assunto todo, sem escolha de tópico?
  evidence: Trocar "O assunto todo" por um tópico deixa três revisões boas só dele levarem o assunto a Encerradas, com o tópico que teve erro ainda aberto na barra (app/shared/caderno.ts, `situacoes`; R3 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-ver-no-caderno-os-assuntos-com-erro-plan.md`
  summary: Pergunta ao usuário: ir mal num bloco normal deve mesmo adiar a revisão que já estava vencida?
  evidence: Vencida em 15/12, um bloco normal com 1 de 10 a passa para o dia seguinte, e ela perde o atraso. É a letra do E06-REQ-03, aprovada pelo usuário, mas o efeito sobre as vencidas não aparece em nenhuma decisão (R4 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-ver-no-caderno-os-assuntos-com-erro-plan.md`
  summary: Impedir que corrigir a última sessão do histórico crie uma dívida.
  evidence: Histórico com 5/10 e depois 10/10: corrigir o último e salvar os mesmos números põe o assunto em "A fazer", com data antiga. Só ocorre com aba aberta durante a atualização para o esquema 7; resolver pede guardar no banco que o bloco era do histórico (app/server/registro.ts, `corrigir`; D67; R5 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-ver-no-caderno-os-assuntos-com-erro-plan.md`
  summary: Decidir se o resumo de um bloco normal diz que o assunto entrou no caderno de erros.
  evidence: Hoje o resumo não diz, e nenhum requisito pede a frase; seria texto novo na tela (D67; R7 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-ver-no-caderno-os-assuntos-com-erro-plan.md`
  summary: Fazer as abas do caderno responderem às setas do teclado, junto com as de "Seu cadastro".
  evidence: Lido no código, não reproduzido: as abas funcionam com Tab e Enter, e as duas telas usam o mesmo padrão (app/web/src/Caderno.tsx; app/web/src/SeuCadastro.tsx:38; D67; R8 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-dosar-as-revisoes-no-dia-de-estudo-plan.md`
  summary: Atualizar "Meu ciclo" ao voltar à janela depois de uma revisão feita em outra aba.
  evidence: Lido no código, não reproduzido. A tela também tem campos de limite e de data, que uma busca automática não pode atrapalhar (app/web/src/App.tsx:116-118; D67; R8 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-dosar-as-revisoes-no-dia-de-estudo-plan.md`
  summary: Cobrir com testes regras do caderno e da dose que estão certas, mas podem ser quebradas sem aviso.
  evidence: Faltam: registro exato no limite do histórico; gasto da revisão concluída cuja matéria foi excluída; revisão fora do rodízio da base; volta do bloco para hoje ao corrigir com T de 40; refeitas quando a resposta de "Corrigir" se perde; dia só com revisão em `diasEstudados`; próximo dia com menos de 15 min; recusa de pedido que só difere em `revisao`; arredondamento do tempo de refazer; ordem de "Próximas"; migração de um esquema 6 real; virada do dia no caderno (relato da lente, por mutação ou leitura; R10 da retrospectiva do épico 6, 2026-12-24).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros/tickets/story-dosar-as-revisoes-no-dia-de-estudo-plan.md`
  summary: Investigar por que corrigir um registro parcial, depois de uma edição no meio do bloco, mudou um pendente que já existia.
  evidence: Visto em 3 de 5 casos nas simulações de uma lente; outra lente só viu base a mais, que a D32 aceita. A causa não foi investigada (seção Behavior verification da retrospectiva do épico 6, 2026-12-24).

## Deferred from: code review of story-manter-o-ciclo-em-dia-plan (2026-12-23)

- Excluir um assunto deixa sem assunto os blocos já feitos dele [app/server/db/schema.sql] — pré-existente (história 1.1); já anotado em deferred-work.md para os épicos 4 e 6. Resolvido em 2026-12-23 no épico 4 (D18, história 4.1): o bloco feito mantém o assunto, guardado como retirado
- História 2.2 e épico 2 não registram as quatro decisões do plano [story-manter-o-ciclo-em-dia.md] — a correção edita arquivo de ticket; cabe à Sofia (PO)
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-trocar-o-edital-em-partes-e-mudar-a-tela-durante-salvar-plan.md`
  summary: Atualizar o próximo bloco na tela inicial quando o usuário sai da edição antes da resposta do salvamento.
  evidence: A tela busca o bloco ao abrir, talvez antes de o servidor aplicar o salvamento, e a resposta não a faz buscar de novo; ela se acerta ao reabrir. Lido no código, não reproduzido; anterior à correção 8.4 (app/web/src/Inicio.tsx; app/web/src/App.tsx, `salvarSecao`; revisão da correção 8.4, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Aceitar uma linha entre parênteses entre o título em minúsculas e as matérias numeradas.
  evidence: Rodado: "Conteúdo Programático:", "(comum a todos)" e "1. Língua Portuguesa: …" dão só a matéria "Conteúdo Programático", com as outras como assuntos. Já era assim antes da correção 8.5 (D252; app/shared/importar.ts, `lerTitulo`; revisão da correção 8.5, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Manter como matéria a linha solta em minúsculas quando as numeradas embaixo não podem ser matérias.
  evidence: Rodado: "1. Língua Portuguesa: 1. Crase.", "Comunicação", "1. Português: variação." e "2. Redação: Coesão.": as três últimas linhas vão para "Fora", à vista. Antes da correção 8.5, "Comunicação" ficava, e a primeira linha ia para "Fora" (D232 e D252; app/shared/importar.ts, `lerTitulo` e `lerNumerada`; revisão da correção 8.5, 2026-12-26).
- source_plan: `_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/bug-linha-solta-item-1-e-numero-de-titulo-na-leitura-numerada-plan.md`
  summary: Ler "1. Conhecimentos Específicos" logo abaixo de "2. Informática:" como item dela.
  evidence: Rodado: vira título de seção, e "2. Informática:" vai para "Fora". Já era assim antes da correção 8.5 (D254 e D255; app/shared/importar.ts, `lerTitulo`; revisão da correção 8.5, 2026-12-26).
