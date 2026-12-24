# Decisões autônomas — epic-registro-de-bloco

Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. "D8 do épico 3" é a decisão D8 de `tickets/epic-proximo-bloco/decisoes-autonomas.md`.

Termos usados abaixo:

- **Sessão:** os registros gravados de uma vez, com o mesmo `iniciado_em`. São um ou dois (D2).
- **Concluído:** a sessão tem um registro com 10 ou mais questões novas.
- **Parcial:** a sessão não tem.

## D1 — Tópico no registro
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-registro-de-bloco
- Pergunta: O registro pede o tópico? O que se grava em `topico_id` e o que o épico 5 lê para fechar o tópico?
- Decisão: O campo "Tópico" só aparece quando o assunto tem dois ou mais tópicos no edital. É uma lista com "O assunto todo", já escolhido, e depois os tópicos na ordem do edital. Ajuda: "Mude só se as questões foram de um tópico."
  - Assunto sem tópico: sem campo, grava nulo.
  - Um tópico: sem campo, grava o id dele.
  - Vários, "O assunto todo": grava nulo.
  - Vários, um escolhido: grava o id.
  - Assunto retirado do edital com o bloco em andamento: sem campo, grava nulo.
  - Contrato para o épico 5: as questões de um tópico são as dos registros com `topico_id` igual ao dele, mais as dos registros do assunto dele com `topico_id` nulo, sempre com `novas` ≥ 10. Fecha com (certas − chutes − consultadas) ÷ novas ≥ 70%. Exemplo: assunto com 3 tópicos, "O assunto todo", 14 novas e 10 limpas (71%): os 3 contam essas questões. Se fosse só do tópico A, contaria só o A.
  - Se o tópico escolhido saiu do edital antes de salvar, nada é gravado: "Esse tópico saiu do edital. Escolha outro ou “O assunto todo”."
- Motivo: O bloco e o filtro são por assunto, então "o assunto todo" costuma ser a verdade e não custa tecla. O nulo guarda a diferença: o épico 5 pode adotar regra mais dura sem mudar dados.
- Descartadas: obrigatório — decisão a mais em todo bloco; nunca pedir — impede registrar o tópico certo; sugerir um tópico — gravaria um dado que ninguém confirmou.
- Fontes: brainstorm-app-estudos-concursos/ideas.md (tópico fechado, decisão do usuário); decisao-tecnologia-e-dados.md (Tópico fechado, ponto em aberto); D3 do épico 3 (bloco e filtro por assunto); deferred-work.md
- Para trocar: tornar a escolha obrigatória ou não contar os nulos na barra. Efeito conhecido do contrato, a rever no épico 5: um tópico criado depois herda os registros "do assunto todo".

## D2 — Leitura inicial (INV-10)
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Como registrar o primeiro terço de leitura ou resumo, separado das questões?
- Decisão: Dois registros na mesma transação, com o mesmo `bloco_id`, assunto, tópico e `iniciado_em`: primeiro o de `leitura` (passivo) ou `resumo` (ativo), com zero questões; depois o de `questoes`.
  - O campo só aparece em bloco com leitura inicial. Legenda "Como você começou?", com "Leitura (passivo)", já escolhida, "Resumo de memória (ativo)" e "Direto nas questões".
  - O usuário informa só o tempo total. Minutos do início = arredondar(total × leitura prevista ÷ duração prevista); o resto é das questões. Bloco de 42 min com 14 de leitura: total 42 → 14 e 28; total 60 → 20 e 40; total 30 → 10 e 20.
  - Abaixo do tempo, a tela mostra a conta: "Leitura: 14 min. Questões: 28 min."
  - "Direto nas questões", ou parte inicial de 0 min: um registro só, de questões.
  - Leitura ou resumo com zero questões feitas: um registro só, de leitura ou resumo, com o tempo todo.
  - Bloco sem leitura inicial: um registro de `questoes`, mesmo com zero questões.
  - Concluído = sessão com registro de `novas` ≥ 10. O registro de leitura tem 0 novas, então nada conta em dobro.
- Motivo: Usa o modelo aprovado sem coluna nova e separa ativo de passivo. O padrão é o passivo para não inflar o tempo ativo.
- Descartadas: um registro só como ativo — quebra INV-10; coluna de minutos passivos — segunda forma de dizer o que `tempo_tipo` já diz; pedir os dois tempos — um campo a mais.
- Fontes: app/server/db/schema.sql (`registro_bloco`); decisao-tecnologia-e-dados.md (tempo_tipo); epic-ciclo-de-estudos.md (primeiro terço, decisão do usuário); deferred-work.md (F4)
- Para trocar: mudar a opção já escolhida, ou pedir os minutos de cada parte; o formato gravado serve aos dois.

## D3 — Campos do registro
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Quais campos, em que ordem, com que rótulo, valor inicial e teclado? Há campo de consulta?
- Decisão: Nesta ordem:

  | Rótulo | Ajuda | Valor inicial |
  | --- | --- | --- |
  | Questões feitas | "Só as novas." | vazio, obrigatório |
  | Certas | "Todas as que você acertou, inclusive no chute ou com consulta." | vazio, obrigatório |
  | Certas no chute | "Acertos sem certeza, marcados antes do gabarito. Contam como erro." | vazio, obrigatório |
  | Certas com consulta | "Acertos olhando o material. Não entram no acerto limpo. Se foi chute e consulta, conte só em um." | 0, opcional |
  | Tempo de estudo | "Em minutos, como 42, ou 1h10." | D5 |
  | Como você começou? | D2, só com leitura inicial | Leitura |
  | Tópico | D1, só com dois ou mais | O assunto todo |

  - Com 0 em "Questões feitas", certas e chute vazios valem 0. "Com consulta" vazio vale 0.
  - Ao abrir o formulário, o foco vai para "Questões feitas". Tab avança; Enter em campo de texto salva. Se houver recusa, o foco vai ao primeiro campo recusado.
- Motivo: Sem a consulta não há como cumprir INV-2, e com 0 pronto ela não custa tecla. "Feitas" vazio evita que o número previsto vire bloco concluído sem conferência. "Chute" vazio obriga a pensar nele, que é o autoengano que o usuário apontou.
- Descartadas: esconder a consulta — acerto consultado viraria limpo; feitas com o número previsto — facilita registro falso; chute com 0 pronto — esquecimento infla o acerto.
- Fontes: INV-1, INV-2; glossary.md (Acerto limpo, Chute); app/server/db/schema.sql (`novas_consultadas`); ideas.md (sombra do chute)
- Para trocar: só valores iniciais e textos da tela.

## D4 — Assunto do registro
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Dá para trocar o assunto? E se ele saiu do edital?
- Decisão: Não dá para trocar matéria nem assunto. O registro usa os do bloco, já escritos no painel. Quem estudou outra coisa usa "Desfazer início".
  - Assunto retirado com o bloco em andamento: com a D18 o vínculo continua no banco, e o registro é aceito e guardado nele. A tela segue mostrando "Assunto retirado do edital" (D4 do épico 3).
  - Bloco sem assunto no banco, só possível em exclusão anterior ao esquema 5: não abre o formulário. Texto: "O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco."
- Motivo: Trocar o assunto mudaria a rotação do ciclo e daria uma decisão ao usuário.
- Descartadas: lista de assuntos — mais lento e mexe no ciclo; escolher outro assunto no caso antigo — tela nova para caso raro.
- Fontes: initiative-app-estudos-concursos.md (Outcome: seguir sem decidir); app/server/db/schema.sql (`assunto_id NOT NULL`, `ON DELETE SET NULL`)
- Para trocar: acrescentar a lista no formulário e definir o efeito no ciclo.

## D5 — Tempo de estudo
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Qual o valor pronto, os formatos, os limites e o `ajustado`?
- Decisão: Valor pronto = o menor entre a duração prevista e os minutos inteiros desde o início, com mínimo de 1. Bloco de 42 min começado às 14:05: às 14:35 mostra 30; às 15:30 mostra 42; no dia seguinte mostra 42. Sem hora de início, mostra a duração prevista. Enquanto o usuário não mexe no campo, o valor acompanha o relógio.
  - Aceita `42`, `42 min`, `1h`, `1h10`, `1:10` e `1,5h`. Número inteiro sem unidade é em minutos, ao contrário do campo de limite. Decimal sem unidade é recusado.
  - De 1 a 240 minutos.
  - `ajustado` = 1 em todo registro deste épico, porque nenhum tempo vem do cronômetro. O épico 7 grava 0 quando o tempo contado for aceito sem mudança.
- Motivo: O menor dos dois não infla horas de bloco esquecido nem cobra o tempo de quem parou antes.
- Descartadas: sempre o previsto — infla quem parou cedo; sempre o decorrido — um bloco esquecido daria 20 horas; `ajustado` só se mudar — contraria o contrato, que diz "sem o cronômetro".
- Fontes: decisao-tecnologia-e-dados.md (`ajustado`); app/shared/cadastro.ts:239 (`limiteMinutos`); ideas.md (cronômetro que infla as horas); D11 do épico 3
- Para trocar: a conta do valor pronto e o teto, em um só lugar de `app/shared`.

## D6 — Bloco em andamento sem hora de início
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que gravar em `registro_bloco.iniciado_em`?
- Decisão: A hora do servidor no momento de salvar. `bloco_planejado.iniciado_em` continua nulo. O formulário avisa: "Este bloco está sem hora de início. O registro vai contar para hoje." O resumo desse registro não oferece "Corrigir registro" (D17).
- Motivo: O banco exige a hora, e a do registro é a única que o app sabe. O caso só nasce de gravação direta no banco.
- Descartadas: recusar — perde o estudo; perguntar a hora — campo novo para caso raro; subtrair os minutos — inventaria um início.
- Fontes: decisao-tecnologia-e-dados.md (`bloco_planejado.iniciado_em`: o app não inventa uma hora); app/server/db/schema.sql
- Para trocar: pedir a data e a hora no formulário.

## D7 — Quando e como registrar
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: A partir de quando dá para registrar? O formulário já vem aberto? E "Desfazer início"?
- Decisão: A qualquer momento com o bloco em andamento, antes ou depois do fim previsto.
  - Formulário fechado: o painel tem "Registrar bloco", primário, e "Desfazer início", secundário. A nota passa a ser "Quando terminar, registre o resultado. Leva uns 10 segundos."
  - Formulário aberto, no mesmo painel, abaixo do filtro: "Salvar registro", primário, e "Voltar", secundário. "Desfazer início" some enquanto ele estiver aberto. "Voltar" fecha e guarda o que foi digitado.
- Motivo: Durante o estudo a tela mostra só o que fazer. Há um botão primário por vez, e não se desfaz o início por engano ao salvar.
- Descartadas: formulário sempre aberto — campos vazios na tela durante o estudo inteiro; só depois do fim — impede quem termina antes.
- Fontes: DESIGN.md (`button-primary`: um por tela); D8 do épico 3 (o épico 4 troca a nota)
- Para trocar: abrir o formulário por padrão; nenhum dado muda.

## D8 — Bloco com menos de 10 questões novas
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-registro-de-bloco
- Pergunta: Pode ser registrado? O bloco planejado fica feito ou volta a pendente? O que muda no tempo do dia e na prioridade?
- Decisão: Pode, inclusive com 0. O registro fica gravado, mas o bloco **volta a pendente** e o ciclo continua dele.
  - Na mesma transação: grava os registros, volta o bloco pelo mesmo caminho do "Desfazer início" (`iniciado_em` nulo) e replaneja os pendentes. Ele volta como o primeiro da sua faixa.
  - Se a sessão teve leitura ou resumo, `leitura_min` volta 0: não se repete a leitura.
  - Os minutos do parcial saem do tempo da faixa no dia em que ele começou. Exemplo: faixa com 56 min hoje, parcial de 20 min → o bloco volta com 36 min e 12 questões. Parcial de 50 min → sobram 6, menos que o piso de 15, e ele vai para o próximo dia com estudo.
  - Parciais não se somam: 6 questões e depois 8 são dois blocos não concluídos.
  - Os registros parciais entram no acerto limpo da prioridade, como hoje. INV-5 só os tira da contagem de concluídos e do limiar de 70%.
  - Assunto retirado do edital: o bloco não volta; vale a D9 do épico 3.
- Motivo: INV-9 manda continuar do bloco não feito, e o glossário diz que abaixo de 10 não conta. Num assunto novo, ler hoje e fazer as questões depois passa a funcionar. Descontar o tempo respeita o limite do dia, decidido pelo usuário, e impede que o mesmo bloco volte sem fim no mesmo dia.
- Descartadas: marcar como feito — o ciclo terminaria sem os assuntos estudados; não gravar — perde tempo e erros reais; oferecer "pular" — dá uma decisão ao usuário.
- Fontes: INV-5, INV-9; glossary.md (Bloco concluído); epic-ciclo-de-estudos.md (o ciclo nunca passa do limite); app/server/ciclo.ts (`devolverBloco`, `usadosDe`, `materiasDe`). A distribuição foi conferida em 2026-12-23 com `montarCiclo`: usado 20 → 36 min e 12 questões hoje; usado 50 → 56 min no dia seguinte.
- Para trocar: marcar `feito` também no parcial e não devolver o bloco; o formato gravado não muda. Limite conhecido: assunto com menos de 10 questões novas no QConcursos nunca conclui e segura a sua faixa; a saída é juntá-lo a outro assunto no edital.

## D9 — Validação e recusas
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que é recusado, quando e com que texto?
- Decisão: A regra fica em `app/shared` e vale na tela e no servidor (422 com a lista de motivos, nada gravado). Cada motivo aparece abaixo do campo ao sair dele e em "Salvar registro". A comparação entre campos só aparece quando os dois têm número válido. O digitado fica.

  | Caso | Texto |
  | --- | --- |
  | Feitas vazio | "Informe quantas questões você fez. Se não fez nenhuma, escreva 0." |
  | Certas vazio, com feitas > 0 | "Informe quantas você acertou. Se não acertou nenhuma, escreva 0." |
  | Chute vazio, com feitas > 0 | "Informe quantos acertos foram no chute. Se nenhum, escreva 0." |
  | Negativo | "O número não pode ser negativo." |
  | Texto ou decimal | "Use um número inteiro, como 14." |
  | Feitas acima de 200 | "O máximo é 200 questões por bloco. Confira o número." |
  | Certas > feitas | "As certas (15) não podem passar das feitas (14)." |
  | Chute > certas | "Os acertos no chute (12) não podem passar das certas (10)." |
  | Chute + consulta > certas | "Chute e consulta somam 12, mais que as 10 certas. Se foi chute e consulta, conte só em um." (no campo de consulta) |
  | Tempo vazio ou não entendido | "Informe o tempo em minutos, como 42, ou 1h10." |
  | Tempo abaixo de 1 min | "O tempo precisa ser de pelo menos 1 minuto." |
  | Tempo acima de 240 | "O máximo é 4 horas por bloco. Confira o tempo." |

- Motivo: Segue o padrão do cadastro: o motivo escrito, ao lado do campo, e a mesma regra nos dois lados. O banco já recusa as somas erradas, mas com erro genérico.
- Descartadas: só o servidor — recusa tarde; confirmar valores altos com diálogo — passo a mais.
- Fontes: EXPERIENCE.md (Recusas, Voice and Tone); app/server/db/schema.sql (CHECKs); app/server/cadastro.ts:2
- Para trocar: textos e tetos em `app/shared`.

## D10 — Depois de salvar
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que a tela mostra depois de salvar, e até quando?
- Decisão: A tela volta a "Próximo bloco", com um resumo curto acima dele. "Começar" é o único primário. O foco vai ao título, e o resumo é anunciado (`role="status"`).
  - Título: "Bloco registrado". Linha: "Raciocínio Lógico, Porcentagem".
  - Concluído (14 feitas, 10 certas, 2 no chute): "Acerto limpo: 57% (8 de 14). Fora da conta: 2 no chute. Conta como bloco concluído. Hoje conta como dia estudado."
  - "Fora da conta" só aparece com valor maior que zero: "2 no chute e 1 com consulta", "1 com consulta".
  - Parcial (7 feitas, 4 limpas): "Acerto limpo: 57% (4 de 7). Com menos de 10 questões novas, não conta como bloco concluído. Ele volta para o ciclo."
  - Zero questões: "Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado, e o bloco volta para o ciclo."
  - Parcial ou zero, última frase: "Hoje já conta como dia estudado." ou "Hoje ainda não conta como dia estudado."
  - Começado em outro dia: no lugar de "Hoje", "Ontem, 22 de dezembro," ou "O dia 21 de dezembro". A frase é refeita se o dia virar. Se não conta: "não conta como dia estudado."
  - Assunto retirado, no parcial: "O assunto saiu do edital, então o bloco não volta para o ciclo." no lugar de "volta para o ciclo".
  - A porcentagem é arredondada para baixo: 16 de 23 (69,6%) mostra 69%, nunca 70%.
  - Sem verde nem ícone de certo; o texto diz tudo.
  - Some ao começar outro bloco, corrigir o registro, sair da tela inicial ou recarregar. Não some por tempo.
  - Se não houver próximo bloco, o resumo fica acima do texto que a tela já mostra nesse caso.
- Motivo: Dá o resultado sem clique a mais, e o próximo passo continua à vista.
- Descartadas: tela de resultado — um clique a mais por bloco; só o próximo bloco — não diz se contou.
- Fontes: DESIGN.md (Do's and Don'ts); INV-2, INV-5; EXPERIENCE.md (a barra de desfazer não some por tempo)
- Para trocar: só textos e posição na tela.

## D11 — Contagem de dias estudados
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Como contar e onde conferir?
- Decisão: Dias estudados de `de` a `ate`, com os dois extremos incluídos = número de datas distintas de `registro_bloco.iniciado_em` em registros com `novas` ≥ 10.
  - Dois blocos concluídos no mesmo dia: 1 dia. Bloco começado às 23:40 e terminado às 00:20: conta no dia das 23:40. Parcial: não conta. Registro de assunto retirado do edital: conta.
  - Exemplo: dia 20 com 14 e 12 novas; 21 com 7; 22 às 23:40 com 10; 23 sem registro. De 20 a 23 = 2 dias (20 e 22). De 21 a 22 = 1 dia.
  - Uma função no servidor e a rota `GET /api/dias-estudados?de=2026-12-10&ate=2026-12-23`, que devolve `{ "total": 2, "dias": ["2026-12-20", "2026-12-22"] }`. Data inválida ou `de` maior que `ate`: 400.
  - Na tela, só a frase do resumo (D10). Sem total nem tela de constância.
- Motivo: A lista de datas permite conferir a contagem à mão sem criar a tela que é non-goal.
- Descartadas: total no resumo — é o começo da tela de constância; só a função — o usuário não teria como conferir.
- Fontes: decisao-tecnologia-e-dados.md (dias estudados); epic-registro-de-bloco.md (Done when, Boundaries)
- Para trocar: mostrar a resposta da rota em alguma tela.

## D12 — OKR-1: janela, base e faixas
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-registro-de-bloco
- Pergunta: Qual a janela, a linha de base e as faixas?
- Decisão: Janela = os últimos 14 dias, incluindo hoje. Linha de base = 0, porque não há registro antes do app.
  - Faixas sobre os dias da janela com estudo previsto, que são os de tempo de estudo de 15 min ou mais: aceitável 50%, boa 70%, excelente 85%, arredondadas para cima.
  - Estudo nos sete dias da semana (14 previstos): 7, 10 e 12 dias. Cinco dias por semana (10 previstos): 5, 7 e 9.
  - Estudar em dia de limite zero conta como dia estudado e não aumenta os previstos.
  - Fica escrita na tabela OKR-1 deste épico, como decisão do agente. O app não mostra nem calcula as faixas na v1; os 14 dias se conferem pela rota da D11.
- Motivo: Os 14 dias já estavam no brainstorm. A proporção não pune os dias de descanso que o usuário marcou, e nenhuma faixa exige perfeição.
- Descartadas: 7 dias — uma semana ruim decide tudo; número fixo de dias — injusto com quem descansa dois dias por semana.
- Fontes: ideas.md e brainstorm-app-estudos-concursos.md ("dias estudados nos últimos 14"); epic-ciclo-de-estudos.md (limite zero, piso de 15 min). As porcentagens são escolha do agente, sem fonte externa.
- Para trocar: editar a tabela do épico; nenhum código muda.

## D13 — Lembrete com o app aberto
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que acontece no fim previsto, com que permissão e em segundo plano?
- Decisão: No fim previsto (início + duração), em qualquer tela do app:
  - O título da aba passa de "Studly" a "Registrar bloco · Studly" até o bloco sair de andamento.
  - A tela inicial mostra no painel: "O fim previsto chegou. Registre o bloco quando terminar." (`role="status"`).
  - Com permissão, uma notificação do sistema: título "Fim previsto do bloco", texto "Raciocínio Lógico, Porcentagem. Registre o resultado." Clicar nela traz a aba para a frente, na tela inicial. Se houver cadastro não salvo, só traz a aba.
  - Sem som próprio.
  - Permissão: antes do fim previsto, se o navegador ainda não perguntou, o painel mostra o botão discreto "Avisar no fim do bloco". O pedido só sai desse clique. Aceito: "O aviso vai aparecer às 15:01." Negado: "O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba." Já aceita ou negada antes, ou navegador sem suporte: o botão não aparece, e o resto funciona.
  - O tempo usa um único `setTimeout` até o fim, mais a conferência pelo relógio que a tela já faz a cada minuto, ao focar e ao voltar à aba. Vale a hora do relógio, não a contagem.
- Motivo: Quem resolve questões está em outra aba, e só o título e a notificação chegam lá. O app funciona sem permissão.
- Descartadas: pedir permissão ao começar — interrompe a ação principal; som — pode ser bloqueado e incomoda; dependência ou service worker — desnecessários com o app aberto.
- Fontes: ideas.md (lembrete no fim de cada bloco); https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API (pedir só após clique); https://developer.mozilla.org/en-US/docs/Web/Security/Secure_Contexts (localhost e 127.0.0.1 são contexto seguro); https://developer.chrome.com/blog/timer-throttling-in-chrome-88 (timer isolado em aba escondida: cerca de 1 s; em cadeia, depois de 5 min: 1 por minuto); app/web/src/relogio.ts; app/web/index.html:6
- Para trocar: tirar o botão deixa só o título e a tela.

## D14 — Lembrete: casos de borda
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que ocorre com o app fechado, suspenso, recarregado, em duas abas ou com o bloco já resolvido? Repete? Há adiar?
- Decisão: A notificação sai uma vez por início de bloco, e só de uma página que estava aberta antes do fim.
  - App fechado na hora, ou página aberta ou recarregada depois do fim: sem notificação; título e painel já mostram o lembrete.
  - Computador suspenso com a página aberta: a notificação sai quando ele volta, mesmo atrasada.
  - Recarregar antes do fim: o lembrete é armado de novo.
  - Duas abas: as duas usam a mesma `tag`, e fica uma notificação só.
  - Antes de notificar, a página busca o estado. Se o bloco (id e `iniciado_em`) não está mais em andamento, não notifica e mostra o estado novo. Se a busca falhar, notifica.
  - Registrar ou desfazer cancela o lembrete, fecha a notificação e devolve o título "Studly".
  - Depois da hora, a linha de horário no mesmo dia passa a "Começou às 14:05. O fim previsto era 15:01." Início em outro dia: continua como na D11 do épico 3.
  - Sem "adiar" nem "ainda estou estudando": o bloco segue em andamento até o usuário agir.
  - Sem hora de início não há fim previsto, então não há lembrete.
- Motivo: Um lembrete que não se perde na tela basta; repetir vira ruído.
- Descartadas: repetir a cada 5 min — cobrança; adiar — decisão extra sem efeito nos dados; avisar com o app fechado — exige serviço do sistema.
- Fontes: MDN, Notifications API (`tag` troca a anterior); https://developer.chrome.com/blog/memory-and-energy-saver-mode (o Chrome pode descartar abas em segundo plano; ao voltar, a página recarrega e vale a regra acima); initiative-app-estudos-concursos.md (sem componente de celular)
- Para trocar: acrescentar a repetição no mesmo ponto que notifica.

## D15 — Falhas e concorrência ao salvar
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que ocorre com rede caída, clique duplo, pedido repetido ou outra aba?
- Decisão: O pedido leva o id do bloco e o `iniciado_em` que a tela mostrava. Conferência e gravação ficam na mesma transação.
  - Falha de rede ou do servidor: "Não consegui salvar o registro. O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo." O botão volta a ficar habilitado e recebe o foco.
  - Botão desabilitado durante o envio; o segundo clique de um clique duplo é ignorado.
  - Sessão já registrada, isto é, há registro com esse `iniciado_em` e com `bloco_id` igual ou nulo: não grava outra e devolve o resumo da gravada. Se os números enviados forem outros, com o aviso "Este bloco já estava registrado. Vale o primeiro registro."
  - Bloco desfeito, apagado, ou outro em andamento: não grava. Aviso: "O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo." O rascunho é descartado.
  - Bloco sem hora de início já registrado: cai no caso anterior, sem duplicar.
- Motivo: Repetir é seguro, então o próprio botão serve de nova tentativa, como em Começar e Desfazer.
- Descartadas: chave de pedido no banco — coluna nova para o que `iniciado_em` já identifica; repetir sozinho — esconde a falha.
- Fontes: app/server/proximo.ts (`desfazer`); D10, D12 e D13 do épico 3; EXPERIENCE.md (falha ao salvar)
- Para trocar: só textos; a conferência fica no servidor.

## D16 — Digitação em curso e F3
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que acontece com o formulário preenchido se o dia vira, a busca falha, o usuário sai da tela ou recarrega?
- Decisão: O rascunho (campos e se o formulário está aberto) fica em `sessionStorage`, ligado ao id e ao `iniciado_em` do bloco.
  - Virada do dia, foco da janela, ida a "Meu ciclo" ou ao cadastro e recarga: tudo volta como estava.
  - É apagado ao salvar ou desfazer, e ignorado se o bloco for outro. Fechar a aba o perde. Sem `sessionStorage`, o app funciona sem guardar.
  - F3: se a busca automática falha, a tela atual fica como está, sem mensagem, e tenta de novo no próximo minuto, ao focar ou ao voltar à aba. Vale para o bloco em andamento e para os outros estados. "Não consegui abrir…" fica só para a abertura da tela e o "Tentar de novo".
- Motivo: Nada se perde por causa do relógio. Agir com o servidor parado já mostra a falha da ação, e Começar confere o bloco no servidor.
- Descartadas: guardar só na memória — perde na recarga; `localStorage` — deixaria rascunho velho entre dias; manter o painel só no bloco em andamento — duas regras para a mesma falha.
- Fontes: deferred-work.md (F3); app/web/src/Inicio.tsx (`pedir`, `useRelogio`); https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage (sobrevive à recarga, uma por aba)
- Para trocar: mudar onde o rascunho é guardado.

## D17 — Corrigir um registro errado
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Há como desfazer ou editar? O que se restaura e até quando?
- Decisão: O resumo tem o botão secundário "Corrigir registro". Ele apaga a sessão, volta o bloco a em andamento com o mesmo `iniciado_em` e reabre o formulário com os valores anteriores.
  - Vale enquanto o resumo está na tela (D10). Depois disso, a v1 não corrige.
  - Bloco que tinha ficado feito: só o estado muda. Se um ciclo mais novo que o do bloco foi gerado, na mesma transação saem os pendentes e esse ciclo, e os pendentes do ciclo do bloco são refeitos como numa edição. `registro_ate` volta a ser o do ciclo anterior.
  - Parcial: o resumo guarda duração, leitura e dia de antes. O bloco volta com eles, e os outros pendentes são replanejados.
  - O servidor confere: a sessão é a última gravada, o bloco existe e nada está em andamento. Senão, não muda nada e avisa: "O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava."
  - Repetir o pedido dá certo: se o bloco já está em andamento com esse `iniciado_em`, devolve o estado.
  - Falha: "Não consegui abrir o registro para corrigir. Confira se o app ainda está rodando e tente de novo."
  - Se o parcial não voltou para o ciclo (assunto retirado), o botão não aparece.
- Motivo: O erro de digitação é percebido no resumo. Um só caminho serve para corrigir e, com "Desfazer início" em seguida, para apagar. Id reaproveitado não atrapalha: todo ciclo que viu o registro apagado também sai.
- Descartadas: editar os números no lugar — passar de 15 para 5 muda o estado do bloco do mesmo jeito; lista de registros — tela nova; nada — um dedo errado falsearia o OKR-1.
- Fontes: app/server/ciclo.ts (`refazerCiclo`, `gerarCiclo`); app/server/db/schema.sql (`registro_ate`). Conferido em 2026-12-23 com banco em memória: registrar a última específica, gerar o ciclo seguinte e corrigir deixou todos os blocos iguais aos de antes em 6 de 6 cadastros.
- Para trocar: tirar o botão, ou ampliar o prazo com uma lista de registros.

## D18 — Excluir do edital o que tem registros
- Data: 2026-12-23 · Marcação: revisar · Ticket: epic-registro-de-bloco
- Pergunta: O que acontece ao excluir assunto, tópico ou matéria com registros?
- Decisão: O item sai do edital, e o app o guarda como retirado. Esquema 5: coluna `retirado_em TEXT`, nula por padrão, em `materia`, `assunto` e `topico`. Ao salvar o edital, para o que não veio, nesta ordem:
  1. Matéria: apaga todos os blocos dela, inclusive feitos e em andamento (decisão do usuário).
  2. Tópico: com registro, recebe `retirado_em`; sem registro, é apagado.
  3. Assunto: com registro, com tópico retirado ou com bloco feito ou em andamento, recebe `retirado_em`, e os pendentes dele ficam sem assunto até serem refeitos, como hoje; senão, é apagado.
  4. Matéria: se ainda tem assunto guardado, recebe `retirado_em`; senão, é apagada.
  - Item retirado não aparece em tela alguma nem entra em faltas, pesos ou ciclo: `lerCadastro` só lê `retirado_em` nulo. Para a tela inicial e o "Desfazer início", bloco de assunto retirado é tratado como bloco sem assunto.
  - Registros nunca são apagados por edição do edital. Dias estudados e blocos concluídos não mudam. O acerto limpo da matéria usa só os assuntos que estão no edital, como hoje. A barra do épico 5 conta só tópicos no edital.
  - Blocos feitos de assunto retirado mantêm o vínculo. Os da matéria excluída saem, e os registros deles ficam com `bloco_id` nulo.
  - Desfazer ou salvar de novo com o id antigo limpa `retirado_em` e devolve o histórico. Criar um item com o mesmo nome é item novo, sem o histórico.
  - Renomear ou mudar de lugar mantém o id e os registros.
  - A barra de exclusão não ganha texto novo.
  - Épico 6: `caderno_erro` de assunto retirado continua no banco, mas não gera revisão nem conta como saída do caderno; volta a valer se o assunto voltar.
- Motivo: Mantém o que o usuário aprovou: a migração só acrescenta, `assunto_id` é obrigatório e `RESTRICT` segue como proteção. A decisão dele sobre a matéria fala dos blocos, e a mesma história proíbe mexer nos registros. Nenhum dia estudado some por causa de uma edição.
- Descartadas: recusar — prende o usuário ao edital antigo; apagar os registros — perde o OKR-1; registro sem assunto — exige recriar a tabela, contra "só acrescenta", e perde o vínculo no Desfazer.
- Fontes: story-manter-o-ciclo-em-dia-plan.md (Always e Never); decisao-tecnologia-e-dados.md (Onde ficam os dados; `registro_bloco`); app/server/cadastro.ts (`salvarEdital`); app/web/src/App.tsx (Desfazer); deferred-work.md
- Para trocar: se o usuário quiser que excluir a matéria apague também os registros, apagar os que apontam para itens com `retirado_em`; os dados para isso continuam lá.

## D19 — Estudo fora do plano
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Dá para registrar sem bloco começado?
- Decisão: Não na v1; entra como non-goal do épico. Quem esqueceu de clicar pode acionar "Começar", "Registrar bloco" e escrever o tempo real: conta no dia do clique. Outro assunto fica sem registro. `bloco_id` nulo só ocorre quando o bloco é apagado depois.
- Motivo: Registro avulso exige escolher matéria e assunto, a decisão que o app existe para tirar, e não tem lugar no ciclo.
- Descartadas: formulário avulso — tela e regras novas; informar a hora do começo — campo a mais para todos.
- Fontes: epic-registro-de-bloco.md (Description: fim do bloco previsto); initiative-app-estudos-concursos.md (Outcome)
- Para trocar: nova história com escolha de assunto e data; o banco já aceita `bloco_id` nulo.

## D20 — Janela da leitura válida
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Até quando questões ou resumo tornam a leitura um estudo válido?
- Decisão: A leitura vale se houver, do mesmo assunto, registro de id maior com `resumo`, ou com `questoes` e `novas` ≥ 1, começado até 7 dias depois da data da leitura, com o 7º dia incluído. Leitura no dia 1: questões no dia 8 validam; no dia 9, não.
  - No bloco com leitura e questões, a leitura já nasce válida, porque é gravada antes.
  - É calculada, não gravada. Este épico não a mostra nem a usa. Quem mostrar horas lidas (épico 5) ou aulas do curso (v1.1) deve usar esta regra.
- Motivo: Um bloco só de leitura volta para o ciclo (D8), e 7 dias cobrem descanso e atraso curto.
- Descartadas: mesmo dia — invalida quem lê à noite e faz questões no dia seguinte; sem prazo — leitura antiga valeria meses depois.
- Fontes: glossary.md (Tempo ativo / passivo); decisao-tecnologia-e-dados.md (a janela exata é do épico 4). O número 7 é escolha do agente.
- Para trocar: mudar o número; nenhum dado muda.

## D21 — Efeito no ciclo
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: O que muda no bloco e no tempo do dia ao registrar?
- Decisão: Concluído: o bloco passa a `feito` e mantém `dia`, duração, leitura, ordem e `iniciado_em`. O tempo do dia continua a usar a duração planejada dele, mesmo que o real seja outro. O parcial segue a D8 e desconta os minutos reais.
  - Ordem na transação: grava os registros, muda o estado, põe o ciclo em dia. Assim o ciclo seguinte já vê o registro novo.
  - Adiantado: o `dia` continua o planejado, e aquele dia fica liberado.
  - Bloco de ontem registrado hoje: conta em ontem e não gasta o tempo de hoje; pendentes atrasados vão para hoje, como sempre.
  - Com limites faltando ou prova passada: registra normalmente. A tela mostra o resumo e, abaixo, o pedido de limites ou de data. O ciclo só anda depois disso.
- Motivo: Mantém a regra aprovada de não mudar blocos feitos e a D6 do épico 3. Usar o tempo real encheria o dia de quem terminou cedo ou tiraria blocos de quem demorou.
- Descartadas: tempo real no bloco concluído — replaneja o dia a cada registro; bloquear sem limites ou data — perde o estudo.
- Fontes: epic-ciclo-de-estudos.md (E02-REQ-22 a 25); app/server/ciclo.ts (`usadosDe`, `atualizarCiclo`); D6 e D14 do épico 3
- Para trocar: usar `registro_bloco.minutos` em `usadosDe` para todos.

## D22 — "Meu ciclo" e blocos feitos
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: A tela mostra os feitos?
- Decisão: Não. Continua só com os pendentes. O bloco concluído some da lista; o parcial volta a ela.
- Motivo: É o requisito aprovado do épico 2, e o que foi entregue é assunto do painel do épico 5.
- Descartadas: mostrar feitos marcados — muda o requisito e antecipa o painel.
- Fontes: epic-ciclo-de-estudos.md (E02-REQ-17); D17 do épico 3; epic-painel-de-entregas.md
- Para trocar: incluir `feito` em `lerCiclo`.

## D23 — Medida dos 10 segundos
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Como verificar?
- Decisão: Com o foco em "Registrar bloco", só pelo teclado, registrar 14 feitas, 10 certas e 2 no chute exige no máximo 3 campos preenchidos e 12 teclas. A sequência é Enter, 1, 4, Tab, 1, 0, Tab, 2, Enter: 9 teclas.
  - Um e2e faz exatamente essa sequência em três blocos: assunto com um tópico; assunto com vários tópicos; bloco com leitura inicial. Nos três, o resumo aparece com 57% e nenhuma outra tecla.
  - O resumo aparece em até 1 segundo depois do Enter final.
  - Os 10 s em si se conferem à mão, uma vez, com relógio.
- Motivo: Contar teclas é estável no teste, e campos novos o fazem falhar.
- Descartadas: medir segundos no e2e — mede o robô; só conferência manual — não protege depois.
- Fontes: CAP-5; D1, D2, D3 e D5 (valores prontos)
- Para trocar: mudar os números do teste.

## D24 — Divisão em histórias
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco
- Pergunta: Quais histórias, em que ordem e com que risco? A exclusão entra na primeira?
- Decisão: Quatro, em sequência. A exclusão vem **antes** do registro, separada.
  1. "Excluir do edital sem perder registros": D18. Depende de 3.2. Risco medium. Traz o esquema 5, a única mudança de esquema do épico. Os testes gravam registros direto no banco, como o épico 2 fez com blocos feitos.
  2. "Registrar o fim do bloco": D1 a D11, D15, D16, D20 a D23. Depende da 1. Risco high: grava os dados do OKR-1 e muda o estado e o tempo do ciclo.
  3. "Corrigir o registro recém-salvo": D17. Depende da 2. Risco medium: volta um ciclo já gerado.
  4. "Ser lembrado no fim do bloco": D13 e D14. Depende da 2. Risco low: só tela, sem banco.
  - D12 e D19 são texto do épico: a tabela OKR-1 e um non-goal.
- Motivo: Assim o registro nunca existe com a edição do edital quebrada, e a história maior não carrega a migração. Corrigir se confere sozinho e tem a parte mais delicada do ciclo.
- Descartadas: exclusão depois do registro — deixa um estado em que editar falha; exclusão dentro do registro — junta migração, edital e ciclo numa história só; corrigir junto do registro — aumenta a de maior risco.
- Fontes: app/server/cadastro.ts (`excluirAusentes`); app/server/db/open.ts (`MIGRACOES`); story-manter-o-ciclo-em-dia-plan.md (testes que gravam direto no banco)
- Para trocar: juntar a 3 à 2; a ordem 1 → 2 deve ficar.

## D25 — Recuperar item excluído depois de salvar
- Data: 2026-12-23 · Marcação: revisar · Ticket: story-excluir-do-edital-sem-perder-registros
- Pergunta: Depois de excluir um item com registros e salvar o edital, o usuário deve poder recuperá-lo? O que o critério "Excluir Sintaxe, salvar, desfazer e salvar" verifica?
- Decisão: Na edição, a tela não oferece recuperação depois de salvar. O "Desfazer" vale até o salvamento, como hoje, e nenhuma tela muda.
  - Antes de salvar: excluir Sintaxe, "Desfazer" e "Salvar edital" deixa Sintaxe com o mesmo id e os mesmos registros.
  - Depois de salvar: a barra some. Sintaxe fica guardada no banco, com os registros. Criar outro "Sintaxe" dá um item novo, sem histórico.
  - No servidor: salvar o edital com o id de um item retirado limpa `retirado_em` nele e no que vier abaixo dele, e os registros voltam a valer. Isso atende uma tela que ainda tem o item: outra aba aberta antes da exclusão, ou a mesma aba quando a gravação deu certo mas a resposta se perdeu (a barra continua).
  - Teste automático (API): gravar o edital sem Sintaxe e depois com o id antigo; mesmo id, `retirado_em` nulo, 2 registros iguais e o acerto limpo dela volta a contar.
  - E2e, uma aba: excluir, "Desfazer", "Salvar edital"; mesmo id e 2 registros. Depois excluir e salvar; "Alterações salvas." e nenhum botão "Desfazer".
  - E2e, duas abas: a aba B abre a edição antes de a aba A excluir e salvar. Na B: excluir Sintaxe, "Desfazer", "Salvar edital". Sintaxe volta com o mesmo id e os 2 registros.
- Motivo: A regra escrita da tela é que a barra some ao salvar, e a D18 diz que item retirado não aparece em tela alguma. O registro continua no banco e nos dias estudados, então uma tela de recuperação pode vir depois sem perda para itens com registros.
- Descartadas: manter a barra depois de salvar — muda a EXPERIENCE.md, some mesmo assim ao trocar de aba e exige religar o item, porque as chaves da tela mudam ao salvar; lista de itens retirados — tela nova, fora do escopo; religar pelo nome — contraria a D18 e pode juntar históricos de itens diferentes.
- Fontes: app/web/src/App.tsx:217-223 e 447-486 (`limparAvisos`, `salvarAba`); app/server/cadastro.ts (`salvarEdital`, `existe`); EXPERIENCE.md:78; D18; pesquisa da história 4.1 (Não encontrado). O caminho de duas abas foi medido no protótipo da pesquisa; o da resposta perdida foi só lido no código.
- Para trocar: nova história com uma lista de itens retirados e "Devolver ao edital", que salva o edital com o id antigo; o banco não muda.

## D26 — Pedido repetido de bloco sem hora de início
- Data: 2026-12-23 · Marcação: segura · Ticket: story-registrar-o-fim-do-bloco
- Pergunta: Se o registro foi gravado, a resposta se perdeu e o usuário salva de novo, vale mostrar o resumo gravado (E04-REQ-11) ou "O registro não foi salvo" (D15)?
- Decisão: Vale o resumo gravado. Troca só a última linha da D15 ("Bloco sem hora de início já registrado: cai no caso anterior").
  - Primeiro, como sempre: se o bloco do pedido está em andamento, com o mesmo id e sem hora, é registro novo.
  - Senão, com `iniciadoEm` nulo no pedido, o servidor procura o registro de maior id com `bloco_id` igual ao do pedido; a sessão é a dele. Achou: não grava outra e devolve o resumo dela, com o aviso da D29 se for o caso. Não achou: "O bloco em andamento mudou…", sem gravar.
  - Com hora no pedido, a busca continua a da D15.
  - Exemplo: bloco sem hora, 12 feitas, salvo; o mesmo pedido de novo → uma sessão só, resumo do registro e nenhum aviso. O mesmo com 5 feitas, em que o bloco voltou a pendente.
- Motivo: Dizer que não salvou o que foi salvo é falso e contraria o REQ-11. O vínculo pelo bloco basta: quando um bloco é apagado, o `bloco_id` dos registros dele fica nulo, então um id reaproveitado não acha registro antigo.
- Descartadas: manter o aviso da D15 — falso; texto neutro — não cumpre o REQ-11 e deixa a dúvida; gravar a hora no bloco — contraria a D6.
- Fontes: E04-REQ-11; D6; D15; app/server/db/schema.sql:122 (`ON DELETE SET NULL`); app/server/db/open.ts:48 (`foreign_keys = ON`). O id reaproveitado sem vínculo foi conferido em 2026-12-23, com banco em memória.
- Para trocar: só a busca no servidor. Limites aceitos, todos só em bloco sem hora, que nasce de gravação direta no banco: se o bloco já tinha um parcial antigo e outra aba desfez o início, aparece o resumo desse parcial; se o bloco foi apagado depois de registrado, aparece "O bloco em andamento mudou…".

## D27 — Conta dos minutos com zero questões
- Data: 2026-12-23 · Marcação: segura · Ticket: story-registrar-o-fim-do-bloco
- Pergunta: Com leitura ou resumo e 0 questões feitas, o que a conta abaixo do tempo mostra?
- Decisão: A conta mostra só as partes que serão gravadas.
  - "Questões feitas" igual a 0: "Leitura: 42 min." ou "Resumo: 42 min.", com o tempo todo.
  - "Questões feitas" vazio, inválido ou maior que 0: as duas partes, "Leitura: 14 min. Questões: 28 min."
  - Sem conta: "Direto nas questões"; tempo inválido; ou parte inicial de 0 min, que só ocorre com total de 1 min e questões.
  - A tela e o servidor usam a mesma função de divisão.
- Motivo: A conta existe para mostrar o que será gravado, e a D2 já manda gravar um registro com o tempo todo.
- Descartadas: esconder a conta — o usuário não saberia que o tempo todo vira leitura; manter as duas partes — mostra o que não será gravado.
- Fontes: D2; E04-REQ-06; INV-10; app/shared/ciclo.ts:276-279 (leitura = um terço da duração)
- Para trocar: só o texto da tela.

## D28 — Assunto retirado na linha do resumo
- Data: 2026-12-23 · Marcação: segura · Ticket: story-registrar-o-fim-do-bloco
- Pergunta: Se o assunto saiu do edital, o que a linha "Raciocínio Lógico, Porcentagem" mostra?
- Decisão: "Raciocínio Lógico, assunto retirado do edital", concluído ou parcial. O nome do assunto não aparece.
  - Vale também no pedido repetido, conforme o edital no momento da resposta.
  - Se a matéria também saiu, só possível em pedido repetido: "Matéria retirada do edital". No parcial, segue "O assunto saiu do edital, então o bloco não volta para o ciclo."
- Motivo: A D18 não deixa item retirado aparecer, e o painel do bloco em andamento já mostra esse texto no lugar do nome. O usuário reconhece o bloco que acabou de ver.
- Descartadas: o nome — contraria a D18; só a matéria — no bloco concluído nada diria por que o assunto sumiu.
- Fontes: D18; D4; D4 do épico 3; app/web/src/Inicio.tsx:233; app/server/proximo.ts (`emAndamento`)
- Para trocar: só o texto da tela.

## D29 — Nova tentativa depois de resposta perdida
- Data: 2026-12-23 · Marcação: segura · Ticket: story-registrar-o-fim-do-bloco
- Pergunta: Como evitar "Vale o primeiro registro" para quem não mudou nada? O que entra na comparação?
- Decisão: O tempo para de seguir o relógio no primeiro envio, e a comparação usa tudo o que o usuário informa.
  - **Congelar:** ao enviar o pedido ao servidor, o tempo mostrado vira valor digitado e vai assim para o rascunho, antes de a resposta chegar. Fica fixo depois de falha, recusa do servidor, "Voltar" ou recarga; o usuário ainda pode mudá-lo. Recusa feita só na tela não envia nada e não congela.
  - **Comparar, no servidor, com a sessão gravada:** feitas, certas, chute, consulta, tempo total (soma dos minutos da sessão), "Como você começou?" e tópico. Qualquer diferença mostra o aviso; tudo igual, só o resumo. Vazio que vale 0 é igual a 0, e "1h" é igual a "60".
  - "Como você começou?" se lê da sessão: tem `leitura`, tem `resumo` ou só `questoes`. Campo ausente equivale a "Direto nas questões". Não se compara em sessão só de `questoes` com 1 min no total, porque a parte inicial foi arredondada para 0.
  - Tópico: compara-se o id. Pedido sem tópico também é igual a um tópico gravado que seja o único do assunto no edital.
  - A sessão é procurada antes de conferir se o tópico ainda está no edital: o pedido repetido não é recusado por isso.
  - Exemplo: bloco de 42 min começado às 14:05; envio às 14:35 com 30 min, gravado, resposta perdida. Nova tentativa às 14:40: manda 30, um registro só, sem aviso. Se o usuário trocar 30 por 35 ou "O assunto todo" por um tópico: aviso.
- Motivo: Quem salvou já terminou, então o tempo do primeiro envio é o mais certo também quando nada foi gravado. Com ele fixo, toda diferença é mudança do usuário, e ele precisa saber que ela não valeu.
- Descartadas: comparar só as questões — esconderia do usuário uma mudança de tempo, tópico ou começo que não valeu, e, se nada foi gravado, o tempo ainda cresceria a cada tentativa; comparar na tela com o último envio — outra aba não tem esse envio.
- Fontes: E04-REQ-05, 11, 13 e 14; D1; D2; D5; D15; D16; app/shared/ciclo.ts:276-279
- Para trocar: tirar campos da comparação ou o congelamento; nenhum dado gravado muda.

## D30 — Registro gravado sem resposta e tela buscada de novo
- Data: 2026-12-23 · Marcação: segura · Ticket: story-registrar-o-fim-do-bloco
- Pergunta: O registro foi gravado, a resposta se perdeu e o usuário viu "Não consegui salvar o registro". Se a página busca o estado de novo (recarga, ida a "Meu ciclo", virada do dia), o que a tela mostra?
- Decisão: O app confere sozinho e mostra o resumo gravado. A conferência nunca grava um registro. Completa a D15, a D16 e a D29.
  - **Guardar:** antes de cada envio, o app guarda em `sessionStorage`, separado do rascunho, o último pedido enviado (id, `iniciadoEm` e valores). Ele sai quando o app sabe o resultado: resumo, aviso ou recusa com motivo. Falha de rede ou erro 500 o mantém. O rascunho segue a regra atual e sai se o bloco for outro.
  - **Conferir:** quando chega um estado em que o bloco do pedido guardado, com o mesmo id e a mesma hora, não está em andamento, o app manda o pedido guardado à mesma rota, com `soConferir: true`. A tela só troca depois dessa resposta, uma vez.
    - Gravado: resumo acima do estado atual. Aviso "Vale o primeiro registro" só se o último envio for diferente do gravado (D29).
    - Não gravado: "O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo."
    - O bloco voltou a estar em andamento nesse intervalo: o servidor não grava e devolve o estado, sem aviso; o pedido continua guardado.
  - **Bloco ainda em andamento:** nada foi gravado. O formulário volta aberto, com os valores e o tempo do envio, e o usuário salva de novo. Sem nova busca, também é ele quem tenta: o app não repete sozinho.
  - **A conferência falha por rede:** a tela mostra o estado recebido, sem mensagem, e confere de novo a cada minuto, ao focar a janela, ao voltar à aba e a cada estado recebido.
  - **Bloco novo já iniciado:** o resumo aparece acima do painel dele e fica até o usuário sair da tela, recarregar ou salvar outro registro. O formulário do bloco novo não fecha nem perde o digitado.
  - **Foco:** a conferência automática não move o foco; o resumo é anunciado por `role="status"`.
  - **Outra aba:** cada aba confere só o seu envio. Se a outra registrou, aparece o resumo dela, com aviso se os dados forem diferentes; se a outra desfez o início, "O registro não foi salvo". Aba nova, ou aba fechada e aberta, mostra só o estado atual.
  - **"Desfazer início" depois da falha:** também confere. Se estava gravado, mostra o resumo; se não estava, não mostra aviso, porque o usuário quis desfazer.
  - **Mudou os campos e não enviou:** vale o último envio; o resumo mostra o que foi gravado.
  - Teste: bloco de 42 min começado às 14:05, 14 feitas, envio às 14:35, gravado, resposta perdida. Recarregar às 14:40 → resumo sem clique e sem aviso, próximo bloco abaixo, uma sessão com 30 min. Recarregar de novo → sem resumo.
- Motivo: A última mensagem que o usuário viu dizia que não salvou, e ela era falsa. Sem correção, ele pode fazer ou registrar o mesmo bloco outra vez e inflar o OKR-1; no parcial, o próximo bloco costuma ser o mesmo assunto. A busca da sessão gravada já existe no servidor (D15, D26).
- Descartadas: A, só o estado atual — deixa a mensagem falsa valer; C, formulário à vista — contraria E04-REQ-01 e 14 e pede um clique sem efeito; repetir o pedido comum, sem `soConferir` — gravaria sem clique se outra aba reabrisse o bloco em "Corrigir registro" (D17).
- Fontes: E04-REQ-01, 11, 13, 14, 15 e 20; D15, D16, D17, D26, D29; app/server/proximo.ts:17-45 (só `em_andamento` traz o bloco à tela); app/web/src/Inicio.tsx:43-83 (`pedir`, `useRelogio`); "Open Questions" do plano da história 4.2 (caso conferido com banco em memória pelo construtor). Decisão tirada do código e das decisões, sem pesquisa externa.
- Para trocar: tirar o pedido guardado e o `soConferir`; a tela passa à leitura A. Nenhum dado gravado muda. Limite aceito: guarda-se só o último envio; se a conferência continuar falhando e outro bloco for enviado, o anterior não é mais conferido.

## D31 — Voltar o ciclo já gerado ao corrigir
- Data: 2026-12-23 · Marcação: revisar (formato de dado gravado) · Ticket: story-corrigir-o-registro-recem-salvo
- Pergunta: Corrigir refaz os pendentes (D17), o que perde blocos quando sobrou base, ou devolve os blocos exatos com uma coluna nova?
- Decisão: Devolve os blocos exatos. Esquema 6: `ciclo.bloco_ate INTEGER NOT NULL DEFAULT 0 CHECK (bloco_ate >= 0)`. Troca, na D17, o "refeitos como numa edição", e, na D24, a "única mudança de esquema do épico".
  - `bloco_ate` é o maior `bloco_planejado.id` no momento em que o ciclo é gerado, lido antes de criar os blocos dele. 0 = não se sabe.
  - **Corrigir, se algum ciclo viu a sessão** (`registro_ate` maior ou igual ao menor id dela), na mesma transação: apaga os pendentes de id maior que `bloco_ate`; devolve os outros ao ciclo anterior; retira o ciclo; redistribui os pendentes sem gerar; apaga o que essa redistribuição criou, isto é, os pendentes de id maior que o mesmo `bloco_ate`. Se mais de um ciclo viu a sessão, saem todos, e vale o menor `bloco_ate`.
  - **Resultado:** no mesmo dia e sem edição no meio, todos os blocos ficam iguais aos de antes de salvar, com os mesmos ids, e nenhum registro de outra sessão muda.
  - **Edição que refaz os pendentes** zera `bloco_ate` do ciclo atual. Com 0, corrigir refaz os pendentes como na D17, sem gerar se o ciclo for só da base. Os blocos seguem o cadastro novo, e não os de antes.
  - **Banco do esquema 5:** abre com `bloco_ate` 0 nos ciclos que já existem e todo o resto igual.
- Motivo: Refazer apaga blocos da base que estavam na sequência, contra o INV-9, e solta registros de outras sessões, contra o limite da história. A migração só acrescenta uma coluna, como o usuário aprovou. "Única mudança de esquema" era previsão do agente, não decisão do usuário.
- Descartadas: refazer e afrouxar a Verification — perde blocos em silêncio; levar o limite na aba ou deduzi-lo dos blocos — a resposta pode se perder, e a base gerada não se distingue da que sobrou; guardar cópia dos blocos — mais dado para o mesmo resultado.
- Fontes: INV-9; story-corrigir-o-registro-recem-salvo.md (Must not change; Verification); app/server/ciclo.ts (`planejar`, `gerarCiclo`, `refazerCiclo`); app/server/db/open.ts (`MIGRACOES`); research-corrigir-o-registro-recem-salvo.md. Conferido de novo pelo decisor em 2026-12-23, com o protótipo da pesquisa, banco em memória e outros sorteios (200 cadastros, 40 registros cada, com parciais e virada de dia):
  - refazer: 72 de 1158 casos com blocos diferentes e 35 com registro de outra sessão alterado;
  - `bloco_ate` como na pesquisa: 4 de 1155 com um bloco da base a mais, todos com registro no dia seguinte ao do início;
  - `bloco_ate` com a limpeza final: 0 e 0 em 1155, e 0 e 0 em 1018 de um segundo sorteio. Os 122 testes de registro, ciclo, próximo, cadastro e exclusão passam.
  - Os "6 de 6" da D17 não tinham esse caso.
- Para trocar: ignorar a coluna e refazer sempre os pendentes. A coluna pode ficar no banco sem uso. Depois de aberto no esquema 6, o arquivo é recusado por versão anterior do app.

## D32 — Base a mais depois de corrigir um parcial
- Data: 2026-12-23 · Marcação: segura · Ticket: story-corrigir-o-registro-recem-salvo
- Pergunta: O registro parcial pode acrescentar blocos da base no fim da sequência, e corrigir não os tira. Aceitar?
- Decisão: Sim. Ao corrigir um parcial:
  - o bloco volta a em andamento com duração, leitura, dia e início de antes;
  - nenhum outro bloco some, nem muda de duração, leitura, dia ou posição em relação aos demais;
  - a única diferença aceita são blocos pendentes da base a mais, depois de todos os outros da base. O número gravado em `ordem` pode mudar.
- Motivo: Quem cria esses blocos é o parcial, com ou sem correção (D8): as específicas passam a ocupar mais dias, e cada dia tem a sua dose de base. Eles não aumentam o tempo de dia algum nem seguram o fim do ciclo, que depende só das específicas; o que sobra abre a base do ciclo seguinte. No ciclo só da base, redistribuir não cria blocos.
- Descartadas: guardar o limite de blocos também no parcial — mais um dado gravado, ou um número vindo da aba que decide o que apagar, para um efeito que não atrapalha; apagar a base do fim — pode tirar bloco que já estava lá.
- Fontes: app/shared/ciclo.ts (`montarCiclo`, `geraBase`); app/server/ciclo.ts (`terminou`, `planejar`); D8. Medido como na D31: blocos a mais em 250 de 5232 parciais, quase sempre 1 ou 2, no máximo 13; em nenhum outro bloco sumiu, mudou ou trocou de posição.
- Para trocar: gravar o maior id de bloco antes do parcial e apagar os pendentes da base acima dele ao corrigir.

## D33 — De onde vêm os dados de "Corrigir registro"
- Data: 2026-12-23 · Marcação: segura · Ticket: story-corrigir-o-registro-recem-salvo
- Pergunta: Depois de resposta perdida, pedido repetido ou recarga (D30), de onde saem o plano de antes e os valores do formulário?
- Decisão: O plano vem da aba, e os valores vêm do servidor. Confirma a pesquisa.
  - **Plano:** o estado do bloco em andamento passa a trazer também o `dia`. Antes de cada envio, a aba guarda duração, leitura e dia junto do pedido enviado, em `sessionStorage`. Quando o resumo chega, o plano segue com ele na memória da tela; o pedido guardado sai como na D30.
  - **Uso do plano:** o servidor confere a forma (inteiros, duração maior que 0, leitura de 0 à duração, dia válido ou nulo) e só o usa se o bloco está pendente. No concluído, vale o que está no banco. Forma errada: 400, nada gravado.
  - **Valores:** o resumo traz um campo opcional com id, início, tempo total, "Como você começou?" e tópico; feitas, certas, chute e consulta já estão nele. São os gravados, não os que a aba enviou.
  - **Sem botão:** o campo não vem se o bloco não tinha hora de início ou se a sessão perdeu o vínculo com o bloco. No parcial, também não há botão se a aba não tem o plano, por exemplo em pedido guardado por versão anterior.
  - **Rascunho:** os valores vão para o rascunho, já aberto, antes do envio de "Corrigir registro". A resposta traz os valores lidos antes de apagar, e eles prevalecem: outra aba pode ter corrigido e salvo no meio. Correção recusada apaga esse rascunho.
- Motivo: O parcial sobrescreve o plano no banco, mas ele não muda enquanto o bloco está em andamento, e só recebe resumo a aba que o mostrava. Já os valores da aba podem não ser os gravados: "Vale o primeiro registro".
- Descartadas: plano na resposta do registro — some com a resposta perdida; plano em colunas do banco — dado permanente para algo que vale enquanto o resumo está na tela; valores da aba — errados no pedido repetido com diferença.
- Fontes: D15, D17, D29, D30; app/server/registro.ts (`resumoDe`, `Sessao`, `leitura_min = 0`); app/server/ciclo.ts (`planejar` só altera pendentes); app/shared/registro.ts (`Resumo`); app/web/src/Registro.tsx (`Enviado`); app/web/src/Inicio.tsx (`conferirEnviado`, `salvarRegistro`)
- Para trocar: gravar o plano no banco; o botão e a rota não mudam.

## D34 — Quando a correção é recusada
- Data: 2026-12-23 · Marcação: segura · Ticket: story-corrigir-o-registro-recem-salvo
- Pergunta: Recusar a correção de um parcial depois de qualquer edição que o ciclo leia, ou com outro bloco em andamento, é o desejado?
- Decisão: Sim, no servidor, com "O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava." e nada alterado. Na tela, o botão não aparece quando a recusa é certa.
  - **Parcial e edição:** mudar matérias, pesos, faixa base, assuntos ou o tempo de estudo de algum dia recria os pendentes, e o bloco do registro deixa de existir. Recusa. Renomear, mudar tópicos ou virar o dia não recria: a correção vale.
  - **Concluído e edição:** a correção vale, porque o bloco feito continua lá. Só é recusada se a matéria foi excluída, pois o bloco sai junto (D18).
  - **Outro bloco em andamento nesta tela** (resumo acima do bloco novo, D30): sem "Corrigir registro". Se o usuário acionar "Desfazer início" nesse bloco, o botão volta com o resumo.
  - **Outro bloco começado em outra aba:** a tela não sabe; o botão aparece, e o servidor recusa com o aviso.
- Motivo: Só há um bloco em andamento por vez, e recriar um bloco apagado seria inventar plano. A edição pede outra aba, porque sair da tela inicial já tira o resumo (D10): é raro. Botão que sempre responde com recusa só confunde.
- Descartadas: recriar o bloco com o plano da aba — duplica o que a edição já refez; trocar o bloco em andamento pelo corrigido — perde o início do outro; manter o botão visível nesse caso — o aviso diria que o ciclo mudou quando a tela já mostrava isso.
- Fontes: D10, D17, D18, D30; E04-REQ-26; app/server/ciclo.ts (`lidoPeloCiclo`, `refazerCiclo`); app/server/db/schema.sql (`registro_bloco.bloco_id`, `ON DELETE SET NULL`); app/web/src/Inicio.tsx (`pedir`). Conferido com o protótipo: mudar o peso recusou 1208 de 1208 parciais e nenhum dos 2392 concluídos.
- Para trocar: mostrar o botão sempre; o servidor já recusa.

## D35 — Lembrete quando outra aba registra, desfaz ou corrige
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: Outra aba registra ou desfaz o bloco depois do fim. A aba antiga tira o lembrete na hora?
- Decisão: Sim. A aba que recebe do servidor a confirmação avisa as outras, com o id e o `iniciado_em` do bloco. Completa a D14.
  - **Depois do fim:** a aba antiga devolve o título "Studly", fecha a notificação que ela abriu e tira o texto do lembrete. Volta a nota "Quando terminar, registre o resultado. Leva uns 10 segundos."
  - **O resto do painel não muda:** bloco, linha de horário, botões, formulário e rascunho ficam até o usuário agir ou a tela buscar o estado. Receber o aviso não faz busca. Agir ali dá o resumo ou o aviso de hoje (D15, D30).
  - **Antes do fim:** na hora do fim, a aba avisada não mostra título, texto nem notificação. Com permissão, ela ainda busca o estado no fim e mostra o novo, como manda a D14. Sem permissão, não busca.
  - **Outra aba corrige o registro:** também avisa. A aba que ainda mostra esse bloco volta a tratá-lo como em andamento: depois do fim, título e texto voltam, sem notificação (D39); antes do fim, o aviso no fim volta a valer.
  - O estado vindo do servidor prevalece sobre o aviso de outra aba. Aviso sobre outro id ou outro início é ignorado.
- Motivo: E04-REQ-35 pede retirar o lembrete quando o bloco sai de andamento. A notificação que ficou na tela pode ser a da aba antiga, e só ela consegue fechá-la.
- Descartadas: deixar até a aba agir — lembrete e notificação falsos; manter o texto e tirar só o título — a mesma aba diria duas coisas; buscar o estado ao receber — tira da tela o formulário aberto e muda os avisos da D15, que os testes atuais cobrem.
- Fontes: E04-REQ-35; D14, D15, D30; app/web/src/Inicio.tsx:157-164 (busca só se o dia virou ou falta conferir); app/e2e/registro.spec.ts:295 e app/e2e/proximo.spec.ts:192 (aba antiga); research-ser-lembrado-no-fim-do-bloco.md (medido: a notificação da segunda aba troca a da primeira, que não consegue mais fechá-la); https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel (mesma origem; quem envia não recebe; em todos os navegadores desde março de 2022)
- Para trocar: tirar o canal entre abas; cada aba passa a retirar o lembrete só quando agir ou buscar.

## D36 — Lembrete em bloco sem assunto
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: Bloco sem assunto no banco (`semAssunto`) não pode ser registrado, e o painel manda desfazer o início. Tem lembrete?
- Decisão: Não. Título "Studly", sem texto de lembrete, sem notificação e sem "Avisar no fim do bloco", como no bloco sem hora de início.
  - A mensagem atual, que manda desfazer o início, continua. A linha de horário segue a regra comum e vai para o passado depois do fim.
  - Não vale para assunto retirado do edital: esse bloco se registra e tem lembrete, com o texto "Raciocínio Lógico. Registre o resultado."
- Motivo: O lembrete diria "Registre o bloco", e a tela não deixa. A instrução certa já está no painel desde o começo.
- Descartadas: lembrete igual — manda fazer o que não dá; texto próprio, "desfaça o início" — mais textos para um caso que só vem de banco antigo ou gravação direta.
- Fontes: app/web/src/Inicio.tsx:327 e 341-347; app/server/proximo.ts:38; app/server/cadastro.ts:216-219 (o assunto do bloco em andamento é guardado, não apagado); D13, D14, D28
- Para trocar: tirar a condição `semAssunto` do lembrete e escolher o texto.

## D37 — Pedido de permissão fechado sem decidir
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: O usuário fecha o pedido do navegador sem aceitar nem negar. O que aparece?
- Decisão: O botão "Avisar no fim do bloco" continua, sem mensagem. Acionar de novo pede de novo.
  - Vale a permissão lida depois do pedido: `default` mantém o botão; `denied` mostra o texto de negada e tira o botão, mesmo que o navegador tenha bloqueado sozinho.
  - Se a resposta só vier depois do fim previsto, não há "O aviso vai aparecer às 15:01." nem notificação atrasada para esse início.
- Motivo: Quem fechou não negou, e o lembrete na tela funciona igual. A mensagem de bloqueio seria falsa.
- Descartadas: tratar como negada — diz que o navegador bloqueou, e não bloqueou; mensagem própria — texto a mais para nada que o usuário precise fazer; esconder o botão — tira a oferta por um clique fora.
- Fontes: E04-REQ-33 e 34; D13; https://developer.mozilla.org/en-US/docs/Web/API/Notification/requestPermission_static (`default` = decisão desconhecida; pedir em resposta a uma ação)
- Para trocar: mostrar uma mensagem quando a resposta for `default`.

## D38 — Lembrete e nota do painel
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: O texto do lembrete substitui "Quando terminar, registre o resultado. Leva uns 10 segundos." ou se soma a ela? E com o formulário aberto?
- Decisão: Substitui. Depois do fim, o painel mostra "O fim previsto chegou. Registre o bloco quando terminar.", com o formulário fechado ou aberto, logo abaixo da linha de horário.
  - Antes do fim, tudo como na D7: a nota com o formulário fechado e nenhuma com ele aberto.
  - A chegada do fim não abre nem fecha o formulário, não move o foco e não muda o digitado. Abrir ou fechar o formulário não anuncia o lembrete de novo.
  - Bloco sem hora de início mantém a nota sempre.
- Motivo: As duas frases dizem a mesma coisa. "Corrigir registro" reabre o formulário, e E04-REQ-35 pede o lembrete de volta nesse caso.
- Descartadas: somar — duas instruções iguais; só com o formulário fechado — descumpre "o app deve mostrar o lembrete de novo" ao corrigir.
- Fontes: E04-REQ-31 e 35; D7, D13, D17; app/web/src/Inicio.tsx:325-345 e 403-412 (região `role="status"` já na página)
- Para trocar: mostrar a nota também depois do fim, ou o lembrete só com o formulário fechado.

## D39 — Registro corrigido depois do fim, sem notificação enviada
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: O bloco foi registrado antes do fim e corrigido depois dele. Nenhuma notificação saiu. Ela sai atrasada?
- Decisão: Não. Voltam só o título e o texto do painel.
  - Registrar às 14:50 e corrigir às 15:05 um bloco com fim às 15:01: sem notificação.
  - Registrar às 14:50 e corrigir às 14:55: a notificação sai às 15:01.
  - A notificação só é decidida quando a página percebe o fim, uma vez por início. Se ali o bloco não estava em andamento ou não havia permissão, ela não sai mais. Perceber tarde, por suspensão, continua a notificar (D14).
- Motivo: Quem corrige está com o app na frente e o formulário aberto; a notificação serve a quem está em outra janela.
- Descartadas: notificar ao corrigir — interrompe quem já está registrando.
- Fontes: E04-REQ-32 e 35; D14 ("só de uma página que estava aberta antes do fim", "Sem adiar"); D17
- Para trocar: decidir a notificação de novo quando o bloco volta a andamento.

## D40 — "Avisar no fim do bloco" com o formulário aberto
- Data: 2026-12-23 · Marcação: segura · Ticket: story-ser-lembrado-no-fim-do-bloco
- Pergunta: O botão aparece com o formulário aberto? O requisito diz "o painel deve mostrar", e a D7 deixa só as ações do registro.
- Decisão: Só com o formulário fechado, ao lado da nota e fora dos botões principais. "Voltar" o traz de volta, se o fim não chegou.
  - A resposta ao pedido ("O aviso vai aparecer às 15:01." ou "O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba.") segue a mesma regra e fica no lugar do botão. As duas somem no fim previsto, quando entra o lembrete.
  - Abrir o formulário não cancela o aviso já permitido.
- Motivo: Quem abriu o formulário está registrando, e o aviso já não ajuda. Um pedido do navegador no meio da digitação atrapalha os 10 segundos.
- Descartadas: mostrar sempre — mais uma parada do Tab e uma ação alheia ao registro, contra a D7.
- Fontes: D7, D13, D23; E04-REQ-08 e 33; app/web/src/Inicio.tsx:327-374; app/e2e/registro.spec.ts:72-78 (botões com o formulário fechado e aberto)
- Para trocar: mover o botão para fora da parte que some com o formulário.

## D41 — Tempo do dia de sessão concluída cujo bloco foi apagado
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco (correção de R1)
- Pergunta: Excluir a matéria apaga o bloco concluído (D18), e a duração planejada, usada pela D21, deixa de existir. Quanto descontar do dia por essa sessão, em que dia e em que faixa?
- Decisão: Os minutos gravados da sessão (leitura ou resumo mais questões), no dia em que ela começou e na faixa da matéria, como no parcial (D8). O banco não muda. É a **única exceção à D21**: com o bloco ainda no banco, inclusive de assunto retirado, o concluído continua a descontar a duração planejada.
  - O que resta de hoje é, no máximo, o limite menos os minutos descontados do dia. Sobra menor que 15 min não vira bloco.
  - Exemplo: limite de 60 min, bloco planejado de 30, matéria excluída. Tempo gravado de 30 → restam 30 hoje. De 20 → restam 40. De 50 ou de 90 → nada mais hoje; o próximo bloco vai para o dia seguinte.
  - Efeito aceito: se o tempo real difere do planejado, excluir a matéria muda o resto de hoje pela diferença. Quem estudou menos recebe a diferença; quem estudou mais recebe menos.
  - Bloco adiantado: o tempo sai do dia em que foi feito, e não mais do dia planejado, que fica livre. Hoje pode perder blocos pendentes por isso.
  - Sessão começada ontem não gasta o tempo de hoje, mesmo que o bloco fosse de hoje.
  - Bloco em andamento apagado com a matéria, sem registro: nada a descontar, como hoje.
  - Matéria devolvida ao edital com o id antigo (D25): os blocos não voltam, então a sessão continua a contar pelos minutos gravados.
- Motivo: "O ciclo nunca passa do limite" é decisão do usuário, e retirar os blocos também. Os minutos gravados são o único dado que resta e cumprem as duas. O motivo da D21 para não usar o tempo real era não replanejar o dia a cada registro; aqui a edição do edital já refaz os pendentes.
- Descartadas: guardar a duração planejada no registro — muda o esquema por um caso raro e não serve aos registros já gravados; manter o bloco feito — contraria a decisão do usuário; deixar como está, como fez a triagem da história 4.1 — passa do limite.
- Fontes: epic-ciclo-de-estudos.md:113; D8, D18, D21, D25; app/server/ciclo.ts:95-118 (`usadosDe`); app/shared/ciclo.ts:239-245 (`sobra`, que limita o dia ao que está livre); story-excluir-do-edital-sem-perder-registros-plan.md:125. Exemplos, adiantado e sessão de ontem conferidos numa cópia com `HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL`.
- Para trocar: gravar a duração planejada em `registro_bloco` (esquema novo) e usá-la em `usadosDe` quando `bloco_id` for nulo.

## D42 — Teste que compara com um cadastro sem a matéria
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco (correção de R1)
- Pergunta: O teste "matéria retirada não entra em pesos, faltas nem ciclo" exige hoje um ciclo igual ao de quem nunca teve a matéria, mas o cenário tem 30 min estudados hoje. A expectativa pode mudar?
- Decisão: Sim, só a de hoje, com o cenário mantido e valores exatos. O ciclo de hoje deve ser igual ao do cadastro sem a matéria, salvo o primeiro bloco, que passa a 30 min, 10 questões e 10 min de leitura (60 menos os 30 já estudados). Todos os outros blocos, com seus dias, e as comparações de edital, faltas e ciclo seguinte (`AMANHA`) ficam como estão.
  - Forma: `const [p, ...resto] = visto(so, HOJE)` e comparar `visto(db, HOJE)` com `[{ ...p, duracao: 30, questoes: 10, leitura: 10 }, ...resto]`, com um comentário que cite a D41.
  - Não trocar a comparação por outra mais fraca, como "menor que" ou só o tamanho da lista.
  - O limite do dia (R1) ganha teste próprio: concluir, excluir a matéria e conferir que os minutos gravados mais os pendentes de hoje não passam do limite. Incluir tempo real diferente do planejado e bloco adiantado.
  - A igualdade dos dias seguintes vale para este cenário, não como regra geral: se o que sobra hoje não comporta os mesmos blocos, a sequência continua a mesma e as datas andam.
- Motivo: A expectativa antiga exigia o próprio defeito: 30 min estudados mais 60 planejados, com limite de 60. A regra que o teste protege, matéria retirada fora de pesos, faltas e sequência, continua verificada por igualdade; o tempo já gasto é do dia, não da matéria.
- Descartadas: passar a sessão para ontem — o teste voltaria a passar sem mostrar o desconto, e o cenário com bloco em andamento e registro de hoje se perderia; apagar a comparação de hoje — afrouxa o teste.
- Fontes: app/server/excluir.test.ts:239-285; D18, D41; regras.md (Honestidade). Numa cópia com a correção e esta expectativa, o teste passou.
- Para trocar: mudar a data do segundo registro para ontem e cobrir hoje só no teste novo.

## D43 — Campo "Tópico" depois da recusa do servidor
- Data: 2026-12-23 · Marcação: segura · Ticket: epic-registro-de-bloco (correção de R2)
- Pergunta: Depois que o servidor recusa o tópico e o usuário escolhe outro valor, o campo fica na tela? A lista antiga da aba, com o tópico retirado e sem o novo, precisa ser relida?
- Decisão: O campo aparece com o motivo assim que o servidor recusa o tópico e **fica na tela** até o registro ser salvo ou o formulário fechar, como já acontece ao recarregar. A lista **não é relida**.
  - Ao escolher "O assunto todo", o motivo some, o campo e o foco ficam, e "Salvar registro" envia.
  - "Voltar" e reabrir: o campo pode sumir. Se o tópico retirado ainda estiver escolhido, o próximo envio é recusado e mostra o campo e o motivo de novo.
  - A lista segue com o nome do tópico retirado. Escolhê-lo outra vez leva à mesma recusa, com o motivo.
  - Com um só tópico no edital, "O assunto todo" grava o id do tópico novo (D1). Com vários, grava nulo. Para escolher um tópico novo pelo nome, basta recarregar: o rascunho fica.
- Motivo: Um campo que some debaixo do usuário tira o foco e esconde o que ele acabou de escolher. Com o motivo à vista, E04-REQ-07 é cumprido, e há sempre uma saída que grava certo. O caso pede duas abas, e com dois ou mais tópicos a lista antiga já é assim.
- Descartadas: esconder o campo ao mudar — perde o foco; reler o bloco depois da recusa — mais um pedido, com falha e concorrência próprias, para um caso raro e fora do escopo da correção.
- Fontes: E04-REQ-07; D1, D9; app/web/src/Registro.tsx:151-162, 174-177 e 261-276; app/server/registro.ts:191-193; app/web/src/Inicio.tsx:132-136 (a recusa não muda a tela). Decidido pela leitura do código; o comportamento na tela deve ser coberto por e2e na correção.
- Para trocar: buscar o próximo bloco depois da recusa por tópico; a tela já sabe mostrar "Tópico retirado do edital".
