# Decisões autônomas — epic-caderno-de-erros

Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. A numeração continua a do épico 5: D44 a D48 estão em `tickets/epic-painel-de-entregas/decisoes-autonomas.md`; D1 a D43, em `tickets/epic-registro-de-bloco/decisoes-autonomas.md`. "D5 do épico 3" e semelhantes estão em `tickets/epic-proximo-bloco/decisoes-autonomas.md`.

Nomes usados em D49 a D58 (história 6.3):

- **T**: tempo de estudo do dia (`tempoEstudo`). **P** = piso(T ÷ 2).
- **V**: a parte das revisões no dia, definida na D49 e na D50.
- **Vencida**: item de "A fazer" que não está em andamento, na ordem do E06-REQ-22; no empate final, a ordem do edital.
- **Gasto**: minutos já usados no dia, por revisões ou por blocos do ciclo (D51).
- Nos exemplos, a base tem 40% dos pesos e as específicas, 60%.

As contas foram conferidas em 2026-12-24 com um script sobre `dividirDia` e `dividirBlocos`, com T de 0 a 960 e de 1 a 20 vencidas: as revisões nunca passam de T nem, com T de 60 ou mais, da metade; começar ou concluir a primeira não muda a duração das outras (111.500 passos, nenhuma diferença). O script não testou banco nem telas. Não houve pesquisa na internet: as respostas dependem das decisões do usuário e do código.

## D49 — Conta das revisões do dia
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: Quantas revisões cabem num dia, com quantos minutos cada, e o que a garantia de "pelo menos uma" dá quando a metade não chega a 30 min?
- Decisão: V depende só de T:
  - T menor que 15: V = 0, sem revisão.
  - T de 15 a 29: V = T, uma revisão com o dia todo.
  - T de 30 a 59: V = 30, uma revisão, mesmo passando da metade. De 30 a 44, ver a D50.
  - T de 60 em diante: V = P.
  - Cabem k = piso(V ÷ 30), no mínimo 1, limitadas ao número de vencidas. V se divide por igual entre elas, até 60 min cada, com diferença máxima de 1 min; os minutos a mais ficam nas primeiras. O que passar de 60 cada volta ao ciclo.
  - O ciclo recebe T menos as revisões, dividido por `dividirDia` e `dividirBlocos`, com o piso de 15 min de sempre.
  - A revisão usa as regras de hoje: `questoes(duração)` novas, de 10 a 20, e refazer por um terço da duração, arredondado.

  | T | Vencidas | Revisões (min) | Passam | Ciclo: base / específicas |
  | --- | --- | --- | --- | --- |
  | 14 | 1 | nenhuma | 1 | nada |
  | 20 | 1 / 2 / 5 | 20 | 0 / 1 / 4 | nada |
  | 40 | 1 / 2 / 5 | 40 (D50) | 0 / 1 / 4 | nada |
  | 45 | 1 | 30 | 0 | 0 / 15 |
  | 60 | 1 / 2 / 5 | 30 | 0 / 1 / 4 | 0 / 30 (a base daria 12, menos que o piso) |
  | 120 | 1 | 60 | 0 | 24 / 36 |
  | 120 | 2 / 5 | 30 + 30 | 0 / 3 | 24 / 36 |
  | 240 | 1 | 60 | 0 | 72 (36 + 36) / 108 (54 + 54) |
  | 240 | 2 | 60 + 60 | 0 | 48 / 72 (36 + 36) |
  | 240 | 5 | 30 + 30 + 30 + 30 | 1 | 48 / 72 (36 + 36) |
  | 250 | 5 | 32 + 31 + 31 + 31 | 1 | 50 / 75 (38 + 37) |

  Questões e tempo de refazer: 20 min → 10 e 7 min; 30 → 10 e 10; 40 → 13 e 13; 45 → 15 e 15; 60 → 20 e 20.
- Motivo: É a leitura direta do E06-REQ-21 e 23. "Num dia com menos de 30" fala do dia, não da metade: abaixo de 30 a revisão usa o dia todo; de 30 a 59 vale o mínimo de 30 min por revisão, aprovado pelo usuário, junto com "pelo menos uma".
- Descartadas: revisão de 15 a 29 min (P) em dia de 30 a 59 — contraria os 30 a 60 min; sempre 30 min, com mais revisões — contraria "dividir a parte entre as que cabem"; dar às revisões o que passa de 60 — contraria o máximo.
- Fontes: epic-caderno-de-erros.md (E06-REQ-21, 23 e 25; Notes); app/shared/ciclo.ts (`dividirDia`, `dividirBlocos`, `questoes`); app/shared/proximo.ts (`textoAtividade`)
- Para trocar: mudar a função que calcula V; nenhum dado gravado muda de formato.

## D50 — Dia de 31 a 44 minutos
- Data: 2026-12-24 · Marcação: revisar · Ticket: história 6.3
- Pergunta: Com a revisão garantida de 30 min, sobram de 1 a 14 min, menos que o piso de um bloco. Perdem-se ou vão para a revisão?
- Decisão: Vão para a revisão: com T de 30 a 44, V = T. T = 31 → 31 min; 40 → 40 min e 13 questões; 44 → 44 min e 15 questões; 45 → 30 min de revisão e 15 de ciclo.
  - Só vale para essa conta inicial. A sobra menor que 15 min causada pelo que já foi gasto no dia se perde, como hoje nas faixas.
- Motivo: Esse tempo não viraria bloco de matéria nova de jeito nenhum, e a revisão continua entre 30 e 60 min. É o que o E02-REQ-07 faz entre as faixas.
- Descartadas: perder a sobra — o dia de 44 min teria só 30 de estudo; criar bloco menor que 15 min — contraria o piso confirmado pelo usuário.
- Fontes: epic-ciclo-de-estudos.md (E02-REQ-07; Notes, piso de 15 min); epic-caderno-de-erros.md (E06-REQ-23); app/shared/ciclo.ts (`sobra`)
- Para trocar: usar V = 30 também de 30 a 44.

## D51 — Revisões já feitas hoje e revisão curta
- Data: 2026-12-24 · Marcação: revisar · Ticket: história 6.3
- Pergunta: Quanto do dia gasta a revisão já feita? A garantia de "pelo menos uma" se renova depois de uma revisão curta? Quando a curta volta no mesmo dia?
- Decisão: V é a cota do dia, e a garantia já está dentro dela: não se renova.
  - **Concluída** (10 ou mais novas) ou em andamento: gasta a duração planejada, no `dia` do bloco (D21). **Curta**: gasta só os minutos gravados, no dia em que começou (D8). Concluída cujo bloco foi apagado com a matéria: os minutos gravados, no dia em que começou (D41).
  - O gasto sai de V e de T. Resta para revisões r = menor valor entre V − gasto em revisões e T − todo o gasto do dia.
  - r de 30 em diante: k = piso(r ÷ 30), como na D49. r de 15 a 29: uma revisão com r minutos. r menor que 15: nenhuma revisão hoje.
  - A curta continua vencida e, por ser a mais antiga, volta como a primeira ainda hoje, se r permitir. Sem tempo, segue "A fazer", e a tela inicial passa aos blocos de hoje do ciclo; ela fica para o próximo dia de estudo (D53).
  - O que não couber mais em revisões volta ao ciclo, até T.

  | T | Vencidas | Antes | Depois, com a mesma ainda vencida |
  | --- | --- | --- | --- |
  | 20 | 1 | curta de 5 | volta com 15 |
  | 20 | 1 | curta de 6 | não volta hoje; os 14 restantes se perdem |
  | 40 | 1 | curta de 10 | volta com 30 |
  | 60 | 1 | curta de 5 | volta com 25; ciclo 30 |
  | 60 | 1 | curta de 20 | não volta hoje; ciclo 40 (16 / 24) |
  | 60 | 1 | curta de 50 | não volta hoje; os 10 restantes se perdem |
  | 120 | 1 | curta de 20 | volta com 40; ciclo 60 |
  | 120 | 2 | curta de 20 | uma de 40, a mesma; a outra passa; ciclo 60 |
  | 240 | 5 | curta de 10 | 37 + 37 + 36; passam 2; ciclo 120 |

  Concluída, com T = 120 e 2 vencidas: a primeira gasta 30, mesmo que tenha durado 50; a outra continua com 30, e o ciclo, com 60.
- Motivo: A revisão curta fica igual ao bloco parcial da D8: volta com o que resta da sua parte. Renovar a garantia até concluir uma faria, num dia de 60 min, uma revisão curta ocupar o dia inteiro, contra "até metade", e um assunto com menos de 10 questões novas no QConcursos bloquearia a matéria nova todos os dias. O E06-REQ-20 só exige que ela continue vencida.
- Descartadas: garantia válida até concluir uma — o problema acima; não oferecer a curta de novo no mesmo dia — perde tempo que era das revisões e se afasta da D8; gastar o tempo real também na concluída — contraria a D21 e muda o dia a cada registro.
- Fontes: D8, D21 e D41; epic-caderno-de-erros.md (E06-REQ-20, 21; "Done when"); app/server/ciclo.ts (`usadosDe`); app/server/registro.ts (a revisão curta fica `feito` em `bloco_planejado`: sem distingui-la pelas novas, a duração planejada seria descontada por engano)
- Para trocar: enquanto nenhuma revisão for concluída no dia, usar r = no mínimo 30, limitado ao que sobra de T.
- Atenção: em app/server/caderno.test.ts os dias têm 60 min. Os testes que fazem duas revisões no mesmo dia, ou que esperam a curta de 30 min de volta no ato, passam a precisar de um dia maior. Com T = 240 e uma vencida, uma curta de 30 deixa r = 90, e ela volta com 60. As verificações ficam; só o cenário muda.

## D52 — Blocos do ciclo já feitos quando a revisão aparece
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: Se já houve blocos do ciclo hoje, as revisões ficam limitadas ao que sobra de T?
- Decisão: Sim, pela conta de r da D51. O gasto do ciclo segue `usadosDe`. Exemplos com T = 120 e 2 vencidas:
  - 60 min de ciclo feitos → 30 + 30, e nada mais do ciclo hoje;
  - 80 → uma de 40, e a outra passa;
  - 100 → uma de 20, e a outra passa;
  - 106 ou 120 → nenhuma; as duas passam para o próximo dia de estudo.
  - Os pendentes do ciclo que perderem o lugar vão para os dias seguintes, na mesma sequência.
- Motivo: O dia nunca passa do limite, por decisão do usuário. Dentro do que sobra, a dívida vem primeiro.
- Descartadas: dar a revisão garantida além de T — contraria o limite; reservar metade do que sobra — mais uma regra, e a revisão perderia tempo que ainda é dela.
- Fontes: epic-ciclo-de-estudos.md (Notes, "o ciclo nunca passa dele"); INV-8; INV-9; app/shared/ciclo.ts (`sobra`)
- Para trocar: limitar r também à metade do que sobra de T.

## D53 — O que a tela inicial oferece quando a parte de hoje acaba
- Data: 2026-12-24 · Marcação: revisar · Ticket: história 6.3
- Pergunta: Com revisões vencidas que não couberam hoje, o que vem depois dos blocos de hoje, ou num dia sem estudo? Com que duração, e de que dia sai o tempo?
- Decisão: Cada dia segue a ordem revisões e depois ciclo. A tela inicial oferece, nesta ordem:
  1. a primeira revisão que cabe hoje;
  2. o primeiro bloco de hoje do ciclo. Ele vem antes das revisões que passaram para outro dia;
  3. a primeira revisão **já vencida hoje** que cabe no próximo dia de estudo (T de 15 ou mais), com o aviso existente: "Nada pendente para hoje. Este bloco é de amanhã, …. Se quiser, adiante.";
  4. o primeiro bloco pendente do ciclo.
  - Se não couber mais revisão naquele dia, vêm os blocos do ciclo dele. Só depois deles vale o dia seguinte: procura-se do próximo dia de estudo até o dia do primeiro bloco pendente, inclusive.
  - **Duração:** a que o dia de destino daria, pela D49 e pela D51, contando todas as revisões com data até aquele dia. As que só vencem nele contam na divisão, mas não são adiantadas.
  - **Tempo:** o `dia` gravado é o de destino, como na D6 do épico 3. Concluída, gasta a duração planejada de lá e nada de hoje. Curta, gasta os minutos de hoje (D51), e o dia de destino fica inteiro. A data da próxima revisão conta do dia em que foi feita (E06-REQ-17).
  - **Exemplo:** hoje T = 60, amanhã T = 120, 5 vencidas e nenhuma vencendo amanhã. Hoje: revisão de 30 e ciclo de 30. Depois: revisão de 30 com `dia` de amanhã, mais uma de 30, e então o ciclo de amanhã. Com só 1 restante, ela teria 60.
  - **Exemplo:** hoje T = 0, amanhã T = 240, 1 vencida: revisão de 60, com o aviso de amanhã.
  - Destino depois da data da prova não é oferecido. Se só restarem revisões assim, vale o estado "Nenhum outro bloco cabe até a data da prova…".
- Motivo: Cumpre o INV-8 em cada dia e o E06-REQ-24: a revisão que não coube já não está marcada para hoje. Quem quer estudar mais paga a dívida antes de matéria nova. Adiantar o que ainda não venceu quebraria o espaçamento.
- Descartadas: pular para o ciclo de amanhã — põe matéria nova antes da dívida; oferecer a que passou antes do ciclo de hoje — fura a metade do dia; mostrá-la como de hoje num dia sem estudo — cobra num dia de descanso.
- Fontes: INV-8; E06-REQ-14, 17 e 24; D5 e D6 do épico 3; app/server/proximo.ts (`lerEstado`); app/server/caderno.ts (`lerCaderno` aceita a data do dia de destino)
- Para trocar: tirar o passo 3, e a tela oferece o bloco do ciclo.

## D54 — Revisões nos dias futuros de "Meu ciclo"
- Data: 2026-12-24 · Marcação: revisar · Ticket: história 6.3
- Pergunta: Os dias futuros reservam tempo para as revisões que já se conhecem?
- Decisão: Não. Só hoje é dosado. Os dias seguintes aparecem como se não tivessem revisão, e cada um é refeito quando chega, na mesma sequência. A duração da revisão adiantada (D53) é calculada na hora e não muda os dias mostrados.
  - Exemplo: T = 120 todo dia e 5 vencidas. Hoje: 2 revisões de 30, base 24 e específicas 36. Amanhã aparece com base 48 e específicas 72 (36 + 36). Quando amanhã chegar com pelo menos uma vencida, passa a 24 e 36, e o resto anda.
  - Numa redistribuição, o tempo já gasto por revisão adiantada em dia futuro é descontado daquele dia, como acontece com os blocos do ciclo. Sem redistribuição, isso só aparece quando o dia chega.
  - Na virada do dia, ou quando as revisões de hoje mudarem, o ciclo é redistribuído mesmo sem pendente atrasado. Abrir de novo sem mudança não grava nada.
  - Efeito aceito: datas e durações dos dias futuros são uma previsão otimista. A frase da D55 avisa das revisões que passaram.
- Motivo: Quantas revisões haverá depende de resultados que ainda não existem. Reservar só as conhecidas mudaria amanhã a cada bloco registrado com erro e encolheria o dia sem explicação, porque o E06-REQ-26 só mostra as de hoje.
- Descartadas: reservar para todas as conhecidas, dia a dia — replaneja a cada erro e ainda erra a previsão; reservar só no próximo dia — meia regra, com a mesma falta de explicação.
- Fontes: E06-REQ-24 e 26; D21 (não replanejar o dia a cada registro); D6 do épico 3; app/server/ciclo.ts (`atrasado` só vê pendente que ficou para trás)
- Para trocar: passar a `montarCiclo` os minutos de revisão de cada dia futuro, e não só os de hoje, e mostrar essas revisões na tela.

## D55 — Textos de "Meu ciclo"
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: Como as revisões de hoje aparecem, e o que a tela mostra em dia sem estudo, sem blocos ou com revisão em andamento?
- Decisão: As que cabem hoje e não começaram são as primeiras linhas do painel de hoje, na mesma lista dos blocos.
  - **Linha:** rótulo "Revisão"; matéria em destaque; assunto; "30 min · 10 questões novas"; embaixo, "Refaça as erradas nos primeiros 10 min" (um terço da duração, arredondado).
  - **Total:** "Revisões 1 h · Base 24 min · Específicas 36 min". Soma só o que está na lista, e parte zerada não aparece.
  - **As que não cabem hoje:** "3 revisões passam para o próximo dia de estudo." ou "1 revisão passa para o próximo dia de estudo." Sem dia de estudo até a prova: "3 revisões não cabem até a data da prova." ou "1 revisão não cabe até a data da prova." A contagem é das vencidas, sem as da lista e sem a que está em andamento.
  - **Onde fica a frase:** no fim do painel de hoje. Sem painel de hoje, vira uma nota acima dos dias.
  - **Só revisões hoje, sem blocos:** o painel de hoje aparece só com elas.
  - **Dia sem estudo, ou parte de hoje já feita:** não há painel de hoje; aparecem a nota e os dias seguintes. Sem nenhum bloco, os textos atuais ("Nenhum bloco pendente." e o da prova) continuam, menos quando há revisão na lista.
  - **Em andamento:** a revisão não aparece, como o bloco do ciclo, mas o tempo dela já está descontado.
  - **Faltam limites ou prova passada:** tudo como hoje, sem revisões.
- Motivo: Segue o formato da tela. A frase dispensa o "Mais", que ficaria errado quando nenhuma revisão está na lista, e serve a todos os casos.
- Descartadas: painel separado só para as revisões — repete o título de hoje; "Mais 2 revisões ficam…" — falha em dia sem estudo; mostrar a em andamento — contraria a D17 do épico 3.
- Fontes: E06-REQ-26; app/web/src/MeuCiclo.tsx (`Blocos`, `totais`); D17 do épico 3 e D22; app/shared/cadastro.ts (`tempo`)
- Para trocar: só textos e posição na tela.

## D56 — Caderno, aba "A fazer"
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: Marcar as revisões que não cabem hoje?
- Decisão: Não. A aba, a contagem, a ordem e os textos ("Vence hoje", "Atrasada há 3 dias") ficam iguais. A data da revisão não muda quando ela passa para outro dia, e por isso o atraso continua a contar.
- Motivo: O caderno mostra a dívida; "Meu ciclo" mostra o plano do dia e já diz quantas passam. A data original mantém a ordem do E06-REQ-22 sem gravar nada.
- Descartadas: marca "não cabe hoje" — repete "Meu ciclo" e amplia o escopo; mudar a data ao passar — apaga o atraso e a prioridade.
- Fontes: E06-REQ-10, 12, 22 e 24; app/web/src/Caderno.tsx; app/shared/caderno.ts (`textoData`)
- Para trocar: enviar à tela quais cabem hoje e acrescentar a marca.

## D57 — Dia curto com dívida todo dia
- Data: 2026-12-24 · Marcação: revisar · Ticket: história 6.3 e "Done when" do épico
- Pergunta: Com T de 15 a 44 e uma revisão vencida, não sobra matéria nova naquele dia. Aceitar?
- Decisão: Aceitar, sem aviso nem regra extra. O "Done when" vale assim: a partir de 60 min, as revisões ocupam no máximo metade; de 45 a 59, a garantida passa da metade, e o ciclo fica com 15 a 29; de 15 a 44, a matéria nova só anda nos dias sem revisão vencida.
  - Teste: T = 40 todo dia e 2 vencidas → hoje uma revisão de 40, amanhã a outra, e no terceiro dia o ciclo recebe 40, na mesma sequência, se nada mais venceu.
- Motivo: É a consequência do que o usuário aprovou: pelo menos uma por dia, de 30 min ou mais, usando o dia todo abaixo de 30. A fila tende a acabar: sem blocos novos, nenhum assunto entra no caderno, e cada um sai com três revisões boas. Ela só não anda enquanto as revisões ficarem abaixo de 70% ou com menos de 10 novas.
- Descartadas: alternar dias de revisão e de ciclo — contraria o INV-8 e o "pelo menos uma"; revisão de 15 min para sobrar ciclo — contraria os 30 a 60 min; aviso na tela — fora do escopo.
- Fontes: INV-8; E06-REQ-21 e 23; epic-caderno-de-erros.md (Notes e "Done when")
- Para trocar: decisão do usuário sobre o mínimo de 30 min ou sobre a garantia em dias menores que 45 min.

## D58 — O que a revisão pode mudar nos pendentes do ciclo
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: A história 6.2 diz que a revisão não muda os pendentes. Com a dosagem, o que continua igual?
- Decisão: A comparação é com o ciclo já em dia, antes da ação, no mesmo dia e sem edição do cadastro.
  - **Sempre igual:** a sequência de cada faixa, com matérias e assuntos. Nenhum bloco some.
  - **Começar e desfazer:** tudo igual, inclusive dias, durações e leitura. Vale também para a revisão adiantada.
  - **Registrar com 10 ou mais novas:** tudo igual, porque ela gasta o que estava planejado, qualquer que seja o tempo real.
  - **Registrar com menos de 10 novas:** pode mudar a duração, a leitura e o dia dos pendentes, porque o resto de hoje muda. Com T = 60 e a curta de 20 min, o ciclo de hoje passa de 30 (0 / 30) para 40 (16 / 24).
  - **Corrigir:** a revisão volta a em andamento com o plano de antes, e os pendentes voltam à duração, à leitura e ao dia de antes. Única diferença aceita, a da D32: blocos da base a mais, depois de todos os outros da base.
  - **Revisão começada ontem e registrada hoje:** não gasta o tempo de hoje. Se foi curta, volta à fila, e hoje é dosado de novo.
- Motivo: A história 6.2 fixava dias e durações porque a dosagem ficava para a 6.3. O INV-9 protege a sequência, e ela não muda.
- Descartadas: manter as durações também na curta — o dia passaria do limite ou sobraria tempo; gastar a duração planejada na curta — contraria a D8.
- Fontes: story-fazer-a-revisao-vencida.md (Invariants & Boundaries, "história 3"); INV-9; E06-REQ-25; D8, D21, D31 e D32; app/server/caderno.test.ts ("começar, desfazer, registrar e corrigir a revisão não mudam o ciclo")
- Para trocar: nada a trocar sem rever a D51.

As decisões D59 a D65 respondem às dúvidas da pesquisa da história 6.3. "Protótipo" é uma cópia descartável do app, fora do repositório, feita pelo decisor em 2026-12-24 sobre o commit 8978d8b. Nela rodaram os testes de servidor e uma simulação de 30 cadastros por 45 dias, com erros, revisões curtas, blocos desfeitos e registros no dia seguinte. As telas não foram testadas.

## D59 — Revisão adiantada e os dias futuros do ciclo
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3 · **Corrige a D54**
- Pergunta: Com uma revisão adiantada já gasta em amanhã, começar e desfazer um bloco do ciclo redistribui os pendentes e desconta amanhã. Descontar já, como diz a D54, ou só quando o dia chegar?
- Decisão: Só quando o dia chegar. Ao distribuir o ciclo, o app desconta revisões apenas de hoje. A redistribuição não olha revisão concluída ou em andamento com `dia` futuro.
  - Sai da D54 a frase "Numa redistribuição, o tempo já gasto por revisão adiantada em dia futuro é descontado daquele dia…". O resto dela continua.
  - O gasto futuro continua a valer em dois lugares: na conta das próximas revisões adiantadas para aquele dia (D53) e no próprio dia, quando ele vira hoje.
  - Os blocos do ciclo adiantados seguem como antes: descontam do dia planejado.
  - Teste: T de 60 hoje e 120 amanhã, 5 vencidas. Feitos, com 10 de 10, a revisão de 30 e o ciclo de hoje e as duas revisões de 30 de amanhã, começar e desfazer o primeiro bloco do ciclo de amanhã deixa todos os pendentes iguais. Quando amanhã chega, não cabe mais revisão, o ciclo tem 60 min, e as outras duas vencidas passam. Conferido no protótipo.
  - Efeito aceito: "Meu ciclo" mostra amanhã com o tempo inteiro, mesmo com revisão já adiantada. É a previsão otimista da D54. Quem adiantar também o ciclo pode estudar mais que o T de amanhã, por escolha própria; nada mais é marcado para aquele dia.
- Motivo: Com a letra da D54, o mesmo dia aparecia inteiro ou descontado conforme a pessoa tivesse ou não desfeito um bloco. A regra nova é uma só, cumpre "Começar e desfazer: tudo igual" (D58) e combina com "só hoje é dosado".
- Descartadas: manter a letra da D54 — desfazer muda os pendentes; redistribuir já ao começar a adiantada — quebra o "tudo igual" da D58.
- Fontes: D53, D54 e D58; app/server/ciclo.ts (`usadosDe`, `devolverBloco`); pesquisa da história, contradição 1. Protótipo, com a D60: descontando os dias futuros, 178 de 1.320 desfazer mudaram os pendentes; sem descontar, 0 de 1.289. Nos dois, nenhum dia passou de T.
- Para trocar: passar a `montarCiclo` também o gasto de revisão dos dias futuros.

## D60 — Blocos da base a mais ao corrigir um bloco normal
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3 · **Completa a D54 e a D58; não muda a D32 nem o E04-REQ-25**
- Pergunta: Bloco do ciclo começado ontem, registrado hoje com erro e corrigido: a revisão vence hoje, o ciclo encolhe e cria base no fim, e a correção não a tira. Estender a tolerância da D32 aos concluídos?
- Decisão: Não. O app evita criar o bloco a mais:
  - Quando o único motivo para redistribuir é a dose das revisões de hoje, ou o "Desfazer início", o app só muda dia, duração e leitura dos pendentes que já existem. Não cria bloco da base.
  - **Exceção:** se a base tem parte hoje, falta pendente da base para preenchê-la e ainda há específica pendente, o app redistribui criando a base, como sempre. Sem isso, hoje perderia tempo de estudo.
  - Pendente atrasado, ciclo novo, edição, data da prova e parcial continuam a criar base como antes.
  - Corrigir um bloco concluído devolve todos os blocos, com os mesmos ids. O teste app/server/registro.test.ts:940 fica **como está**, com a igualdade total. Se o contador `comSobra` ficar abaixo de 10, entram mais sementes; o 10 não baixa.
  - A tolerância da D32 vale onde já valia: no parcial e, pela D58, na revisão curta corrigida.
  - Efeito aceito: depois de o ciclo encolher, "Meu ciclo" pode mostrar os últimos dias com específicas e sem base. Ela aparece quando o dia chega ou numa redistribuição das outras.
- Motivo: O E04-REQ-25 pede igualdade no concluído, e afrouxar o teste não é opção. A causa era criar cedo uma base de que ninguém precisa hoje. Criá-la só quando falta resolve sem coluna nova.
- Descartadas: estender a D32 — muda o requisito do épico 4 e afrouxa o teste; apagar a base do fim ao corrigir — pode tirar bloco que já estava lá (D32); gravar o maior id antes de cada registro — migração do banco para um caso raro; nunca criar base ao dosar — perde a base dos últimos dias.
- Fontes: E04-REQ-25; D31 e D32; app/shared/ciclo.ts (`montarCiclo`, `geraBase`); app/server/ciclo.ts (`atualizarCiclo`, `devolverBloco`). Protótipo:
  - o teste `:940` passa sem mudança; com 60 sementes, 0 de 1.241 concluídos corrigidos ficam diferentes, contra 2 de 1.241 criando sempre;
  - na simulação, 0 de 1.484 contra 5 de 1.522; revisão corrigida com base a mais, 1 de 1.373;
  - nenhuma segunda abertura gravou, nenhum dia passou de T e os minutos de base por dia não caíram;
  - sem erros (25 cadastros por 60 dias), o banco fica idêntico ao do código atual.
- Para trocar: criar a base sempre e estender a tolerância da D32, com mudança no E04-REQ-25 e no teste.

## D61 — Revisão de ontem registrada hoje abaixo de 70%
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3 · **Corrige a D58**
- Pergunta: A D58 diz que registrar com 10 ou mais novas deixa tudo igual. Se a revisão começou ontem e ficou abaixo de 70%, ela vence hoje, e o dia é dosado de novo. Qual a regra?
- Decisão: "Tudo igual" vale enquanto o registro não põe o assunto entre as vencidas de hoje.
  - Começada hoje, com 10 ou mais novas: tudo igual, com qualquer resultado; abaixo de 70%, ela só vence amanhã.
  - Começada em dia anterior, com 10 ou mais e 70% ou mais: tudo igual.
  - Começada em dia anterior, com 10 ou mais e menos de 70%: a revisão volta a 1 dia, contado de quando começou, e já vence hoje. Entra na fila de hoje pela ordem do E06-REQ-22, e o dia é dosado. Mudam dia, duração e leitura; a sequência não.
  - O tempo de ontem não gasta hoje. Se era uma adiantada com `dia` de hoje, gasta a duração planejada de hoje, como diz a D53, e só volta hoje se couber.
  - A regra é a mesma para o bloco normal começado ontem e registrado hoje com erro.
  - Corrigir devolve os pendentes de antes.
  - Teste: T = 120, revisão começada ontem às 23 h e registrada hoje, sem outra vencida. Com 6 de 10, a tela oferece a mesma revisão com 60 min, e o ciclo de hoje passa de 120 para 60. Com 8 de 10, o ciclo continua com 120, idêntico.
- Motivo: E06-REQ-17 e 19 contam do dia da revisão, e o INV-8 põe a vencida na frente. Adiá-la para amanhã só para manter os pendentes iguais inventaria uma data.
- Descartadas: contar do dia do registro — contraria o E06-REQ-17 e o teste que já existe; deixar vencida sem dosar hoje — soma passa de T.
- Fontes: E06-REQ-14, 17, 19 e 21; INV-6 e INV-8; app/server/caderno.test.ts ("revisão começada antes da meia-noite…"). Os dois exemplos e a correção foram conferidos no protótipo.
- Para trocar: nada a trocar sem rever o E06-REQ-17.

## D62 — Prova hoje e dia sem estudo
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3
- Pergunta: Com T = 0 hoje e a prova hoje, a revisão vencida deixa de ser oferecida. Está certo? O que app/server/caderno.test.ts:411 deve exigir?
- Decisão: Está certo. O teste se divide em dois, e nenhuma verificação sai:
  - **Cabe a revisão e nenhum bloco do ciclo:** hoje com T = 40, prova hoje. A revisão é oferecida com 40 min; feita com 8 de 10, diz "Próxima revisão em 7 dias"; depois, `nadaAteProva`; com a prova passada, `provaPassada`. São as mesmas verificações de hoje, mais a duração.
  - **Não cabe nada:** hoje com T = 0, prova hoje. A tela inicial dá `nadaAteProva`, a revisão não é oferecida e continua em "A fazer", e "Meu ciclo" informa 1 revisão que não cabe até a data da prova.
- Motivo: O E06-REQ-21 só garante uma revisão "se o dia comportar um bloco", e zero é o descanso escolhido pelo usuário. O primeiro caso guarda o que o teste protegia: falta de bloco do ciclo não esconde a dívida que cabe.
- Descartadas: oferecer mesmo com T = 0 — passa do limite do dia; só trocar o T do teste — deixaria sem teste o comportamento novo.
- Fontes: E06-REQ-14, 21 e 24; E02-REQ-01; D49, D53 e D55. Os dois cenários passaram no protótipo, menos a frase de "Meu ciclo", que não foi prototipada.
- Para trocar: oferecer a primeira vencida, com 30 min, quando não houver dia de estudo até a prova.

## D63 — Teste "a dívida abre a sessão; depois dela, o ciclo"
- Data: 2026-12-24 · Marcação: segura · Ticket: história 6.3 · **Corrige a "Atenção" da D51**
- Pergunta: app/server/caderno.test.ts:273 compara o bloco oferecido no fim com o de antes da dívida. Com T = 120 ele falha, porque o ciclo agora é menor. Qual comparação mantém a força?
- Decisão: Com T = 120, a referência passa a ser o primeiro bloco do ciclo (`lerCiclo`), lido **depois** de a dívida existir e de o ciclo ser posto em dia, e **antes** da primeira revisão.
  - No fim, `deepEqual` do estado inteiro com essa referência: id, matéria, assunto, duração, questões, leitura e dia.
  - A mais: esse bloco tem o mesmo id, matéria e assunto do bloco de antes da dívida, e as durações são escritas no teste: 30 e 30 nas revisões e 20 no bloco. São 120 − 60 de revisões − 40 do registro de `b2`, que gasta o dia (D41).
  - A recusa `proximoMudou` ao começar o bloco antigo continua no teste.
  - O melhor T comum para os testes da história 2 é 120, e não os 240 que a D51 sugere: com 150 ou mais, outro teste do arquivo quebra.
- Motivo: É a base de comparação da D58: o ciclo já em dia, antes da ação. A igualdade continua total, e o teste passa a conferir também a dose.
- Descartadas: comparar só id e assunto — verifica menos; tirar o registro de `b2` — perde o "só vence amanhã"; ler a referência depois das revisões — não provaria que elas não mudam o ciclo.
- Fontes: D41, D51 e D58; app/server/caderno.test.ts:255-274. No protótipo, a igualdade total passou, e o bloco tem o mesmo id, matéria e assunto nas duas leituras, com 60 min antes e 20 depois da dívida.
- Para trocar: só o teste muda.

## D64 — Faixa que fica com zero nos dias com dívida
- Data: 2026-12-24 · Marcação: **revisar** · Ticket: história 6.3 · **Completa a D49 e a D57**
- Pergunta: Com T = 60 e uma vencida, sobram 30 min, e a faixa com menos da metade do peso fica com zero. Se a dívida for diária, essa faixa quase para, inclusive a das específicas. Aceitar ou tratar?
- Decisão: Aceitar, para as duas faixas, sem regra nem aviso novo. O tempo que sobra passa por `dividirDia`, com o piso de 15 min de sempre.
  - Nenhum bloco é descartado: os da faixa com zero esperam, na mesma sequência, o primeiro dia em que couberem.
  - Enquanto as específicas não andam, o ciclo não termina, e a base continua a receber blocos.
  - Teste: T = 60, uma vencida, base 60% e específicas 40% → revisão de 30, base 30, específicas 0; no primeiro dia sem vencida, base 36 e específicas 24, com a mesma primeira específica.
  - T a partir do qual as duas faixas recebem tempo todo dia, com uma vencida, pelo peso da faixa menor: 50% → 60 min; 45% → 65; 40% → 73; 30% → 97; 25% → 115; 20% → 133. Sem dívida, com 40%, bastam 37.
- **O usuário deve conferir:** com 60 min por dia, a dívida pode ser quase diária, e o efeito é grande. Simulação de 90 dias, com erro em todo bloco novo e cerca de 85% de revisões boas:

  | T | Pesos (base / específicas) | Minutos de base / específicas | Dias com revisão |
  | --- | --- | --- | --- |
  | 60 | 60 / 40 | 2.766 / 264 (91% / 9%) | 79 |
  | 60 | 40 / 60 | 168 / 2.742 (6% / 94%) | 83 |
  | 90 | 60 / 40 | 2.592 / 1.728 (60% / 40%) | 84 |

  Por isso, a frase da D57 "a fila tende a acabar" não vale para T de 60 ou mais: ali entram blocos novos todo dia, e cada um pode criar revisão.
- Motivo: Dividir 30 min em 18 e 12 contraria o piso confirmado pelo usuário, e o E02-REQ-07 manda passar a parte pequena para a outra faixa. A regra do dia é, portanto, a "proporção de sempre". Qualquer compensação entre dias seria uma regra nova, que cabe ao usuário.
- Descartadas: alternar as faixas nos dias com dívida — contraria o E02-REQ-07, que dá o tempo à outra faixa, e depende do que foi feito antes; blocos menores que 15 min — contraria o piso; encurtar a revisão — contraria os 30 min mínimos; aviso na tela — fora do escopo (D57).
- Fontes: E02-REQ-06 e 07 e Notes do épico 2 (piso confirmado pelo usuário); E06-REQ-23 e 25; D49 e D57; app/shared/ciclo.ts (`dividirDia`). Limiares calculados com `dividirDia`, com T de 45 a 960.
- Para trocar: (a) sem código, um limite diário maior, pela lista acima; (b) nos dias em que a dívida zera uma faixa, dar o tempo que sobra à que está mais atrás da sua proporção. A opção (b) pede a aprovação do usuário para uma exceção ao E02-REQ-07.

## D65 — Cadastro concluído com peso faltando
- Data: 2026-12-24 · Marcação: **revisar** · Ticket: história 6.3
- Pergunta: Sem o peso de uma matéria, o app não mexe no ciclo, mas a revisão continua oferecida. O ciclo de hoje não encolhe, e a soma pode passar de T. Qual o comportamento?
- Decisão: A revisão é oferecida com a dose normal, calculada só com T e o que já foi gasto. O ciclo fica como está, sem gravar nada, até o edital ficar completo. Ao salvar o peso, ele é refeito com a dose de hoje.
  - Nesse estado, e só nele, revisões mais ciclo podem passar de T. O ciclo sozinho não aumenta, e as revisões seguem o limite da D49.
  - Vale para qualquer falta que já deixa o ciclo parado, menos os limites e a prova passada, que continuam sem revisões (D55).
  - "Meu ciclo" mostra as revisões e os blocos parados, com os mesmos textos, sem aviso novo.
  - Teste: T = 120, uma vencida, um peso nulo no banco. A tela oferece a revisão de 60; os blocos do ciclo não mudam e somam 120 hoje. Salvo o peso, o ciclo de hoje soma 60. "Nunca passa de T" vale para o cadastro completo.
- Motivo: Sem todos os pesos não há como dividir o resto do dia. Desde a D45 do épico 5, o app não deixa chegar a esse estado; só um banco já atingido pelo defeito antigo pode estar assim, e preencher o peso o corrige. Esconder a dívida contrariaria o INV-8.
- Descartadas: não oferecer revisões até haver peso — contraria o INV-8; esconder os blocos do ciclo que não cabem — respeita T, mas cria uma regra de leitura só para um estado que o app já não produz; dividir pelos pesos que existem — inventa uma proporção.
- Fontes: app/server/ciclo.ts (`pronto`, `atualizarCiclo`); D45 e D46 em tickets/epic-painel-de-entregas/decisoes-autonomas.md; INV-8; pesquisa da história, "Não encontrado". O exemplo foi conferido no protótipo.
- Para trocar: enquanto faltar peso, mostrar e oferecer os blocos de hoje, em ordem, só até T menos as revisões.

As decisões D66 a D68 respondem aos achados da [retrospectiva](epic-caderno-de-erros-retrospective.md). "Protótipo" é uma cópia descartável de `app/server` e `app/shared`, fora do repositório, feita em 2026-12-24 sobre o commit fb535ff. As telas não foram testadas.

## D66 — Revisão sempre curta trava as outras vencidas (R1)
- Data: 2026-12-24 · Marcação: **revisar** · Ticket: correção de R1 · **Muda o E06-REQ-22 por decisão do agente, não do usuário. Corrige a D51 e a D56**
- **Correção da premissa:** a primeira versão desta decisão (commit 92e3d86) era `parada`, porque tratava os E06-REQ-20 e 22 como aprovados pelo usuário. Não há registro disso: eles entraram como proposta no commit 87a88e5, e as notas do épico com aprovação do usuário citam outros pontos.
- Pergunta: Uma revisão que sempre tem menos de 10 novas mantém a data e volta sempre como primeira. Que regra destrava a fila?
- Decisão: A revisão curta vai para o fim da fila das vencidas. O E06-REQ-22 passa a: "O app deve pôr primeiro a revisão que espera há mais tempo, contando do vencimento ou, se depois dele houve revisão curta, da última curta; no empate, a da matéria de maior peso."
  - **Chave da ordem:** o maior valor entre a data da revisão e o dia em que começou a última curta. No empate de dia, quem não teve curta vem antes; entre curtas, a mais antiga; depois, peso e ordem do edital.
  - **Onde vale:** a mesma ordem em "A fazer", na tela inicial, em "Meu ciclo", nas que passam de dia e nas adiantadas.
  - **O que não muda:** data, degrau, texto "Atrasada há 3 dias", minutos gastos (D51) e formato do banco. A curta continua vencida, em "A fazer" (E06-REQ-20). Sozinha na fila, ela continua a ser a primeira.
  - **Corrigir a curta:** o registro sai, e com ele a ida para o fim. A revisão volta a em andamento; com 10 ou mais novas, vale o resultado; curta de novo, vai para o fim; desfeito o início, volta ao lugar de antes.
  - **Muda na D51:** "por ser a mais antiga, volta como a primeira ainda hoje" passa a "volta ainda hoje depois das outras vencidas, se couber". Nos exemplos com uma vencida, nada muda. Com T = 120, 2 vencidas e curta de 20, a de 40 passa a ser da outra.
  - **Muda na D56:** só a ordem de "A fazer". A lista pode ter uma atrasada há mais dias abaixo de outra.
  - **Efeito aceito:** o assunto com menos de 10 questões novas continua a voltar, na vez dele, e não sai do caderno. Quando é o único vencido, ainda gasta a parte das revisões.
- **Limites conferidos:**

  | Limite registrado | A regra nova |
  | --- | --- |
  | Decisão do usuário (`ideas.md`): "revisões que não cabem passam para o dia seguinte com prioridade" | Cumpre. A regra atual não cumpre: a que não coube perde a vez para a curta |
  | INV-3 e INV-5 | A curta não avança, não conta como concluída e não recebe os 70% |
  | INV-8 | As vencidas continuam antes da matéria nova |
  | Metade do dia, com pelo menos uma (usuário) | A dose não muda |
  | decisao-tecnologia-e-dados.md:207, "com menos de 10, nada muda" | Cumpre: a frase trata da situação do assunto, e data e degrau não mudam |
  | decisao-tecnologia-e-dados.md:209, "A revisão vencida há mais tempo é o próximo bloco" | A frase muda. O agente a escreveu no commit 937d78d, em 24/12, para descrever a história 6.2; o usuário aprovou o documento em 23/12, antes dela |

- **Exemplo:** `a1`, `b1` e `a2`, vencidas nessa ordem; `a1` sempre com 8 novas em 20 min, as outras com 10 de 10. Assuntos oferecidos em cada dia, conferidos no protótipo:

  | T | Antes (7 dias) | Com a regra nova (dias 1 / 2 / 3 / 4) |
  | --- | --- | --- |
  | 20 | só `a1` | `a1` / `b1` / `a2` / `a1` |
  | 60 | só `a1` | `a1` / `b1` / `a2` / `a1` |
  | 120 | só `a1` | `a1`, `b1` / `a2`, `a1` / `a1` / `a1` |

- **Testes:**
  - app/server/caderno.test.ts:448, "a revisão curta deixa a mesma na frente de outra vencida depois", fixa a regra antiga e muda com ela, citando esta decisão. Com `b1` vencida em 22/12, `a1` em 23/12 e `b1` curta em 23/12, "A fazer" passa a `a1`, `b1`, com as mesmas datas, e a tela oferece `a1`.
  - Entram o exemplo acima, por 7 dias com T de 20, 60 e 120, e os quatro caminhos de corrigir a curta.
  - No protótipo, com a ordem em `lerCaderno`, os caminhos de corrigir passaram, e dos testes de servidor e `shared` só falharam esse e o "sem rede", que precisa da pasta `web`, fora da cópia.
- **Textos a mudar no ticket:** E06-REQ-22, com nota `Decision: 2026-12-24 (agente, D66)`; a ordem do E06-REQ-10 na história 6.1; a linha do E06-REQ-20 na verificação da 6.2; a linha dos E06-REQ-22 e 24 na da 6.3; decisao-tecnologia-e-dados.md:209.
- Motivo: Destrava a fila com qualquer tempo de estudo, faz valer a prioridade que o usuário pediu para as que não cabem, não grava nada novo e se desfaz trocando a ordenação.
- Descartadas:
  - ir para o fim só no mesmo dia — com 20 ou 60 min, a tela continuou a oferecer só `a1` por 7 dias;
  - mudar a data da curta para o dia em que foi feita — perde o atraso (E06-REQ-12) e contraria "com menos de 10, nada muda";
  - renovar a garantia de uma revisão até concluir uma — passa da metade do dia, e a primeira continuaria a mesma;
  - aceitar menos de 10 novas quando o assunto não tem mais questões — contraria o INV-5; só o usuário pode abrir essa exceção;
  - deixar como está — as outras vencidas nunca são feitas.
- Fontes: brainstorm-app-estudos-concursos/ideas.md ("Bloco de revisão limitado ao tempo disponível do dia…"); epic-caderno-de-erros.md (E06-REQ-10, 12, 20, 21, 22 e 24; Notes); INV-3, INV-5 e INV-8; decisao-tecnologia-e-dados.md:207 e 209; app/server/caderno.ts (`lerCaderno`); app/shared/caderno.ts (`situacoes`); app/server/proximo.ts (`lerOferta`)
- Para trocar: voltar a ordenar só por data e peso em `lerCaderno`, e o texto do E06-REQ-22; nenhum dado gravado muda. Para o assunto sem 10 questões novas poder sair do caderno, o usuário precisa aprovar uma exceção ao INV-5.

## D67 — O que mais entra na correção (R3 a R8)
- Data: 2026-12-24 · Marcação: segura · Ticket: correção de R1
- Pergunta: Quais dos achados R3 a R8 são defeito real, pequeno e sem decisão do usuário pendente?
- Decisão: Só a segunda parte do R7, o texto de "Próximas" vazia (D68). Os outros ficam fora:

  | Achado | Por que fica fora | Destino |
  | --- | --- | --- |
  | R3 | O caso não está decidido, e a retrospectiva o deixa como pergunta ao usuário | Usuário |
  | R4 | É a letra do E06-REQ-03; mudar é escolha do usuário | Usuário |
  | R5 | É defeito, mas não é pequeno: para saber que o bloco reaberto era do histórico, o banco teria de guardar isso, com mudança de esquema. Só ocorre com aba aberta durante a atualização para o esquema 7 | `deferred-work.md` |
  | R6 | Decorre das 10 novas no mínimo e do primeiro terço, aprovados pelo usuário | Nenhum conserto |
  | R7, resumo do bloco normal | Nenhum requisito pede a frase; seria texto novo na tela | `deferred-work.md` |
  | R8, setas | As abas funcionam com Tab e Enter. "Seu cadastro" usa o mesmo padrão; as duas telas mudam juntas | `deferred-work.md` |
  | R8, foco | Vem de `consulta.ts`, comum a outras telas, e já está adiado desde o épico 5 | Já em `deferred-work.md` |
  | R8, "Meu ciclo" | Só com duas abas, e não foi reproduzido. A tela também tem campos de limite e de data, que uma busca automática não pode atrapalhar | `deferred-work.md` |
- Motivo: O ticket fica pequeno e não toca no que espera o usuário.
- Descartadas: incluir todos os de gravidade baixa — mistura telas comuns e esquema do banco numa correção de fila; não incluir nenhum — deixa um texto errado que se corrige em uma linha.
- Fontes: epic-caderno-de-erros-retrospective.md (R3 a R8); E06-REQ-02, 03 e 23; app/server/registro.ts (`corrigir`); app/server/db/schema.sql (`caderno`); app/web/src/SeuCadastro.tsx:38; app/web/src/consulta.ts; app/web/src/App.tsx:116-118; deferred-work.md
- Para trocar: abrir ticket próprio para o achado.

## D68 — O que pode ser feito já: teste do chute (R9) e texto de "Próximas"
- Data: 2026-12-24 · Marcação: segura · Ticket: correção de R1
- Pergunta: Que teste cobre o chute nos 70% da revisão, e o que "Próximas" vazia deve dizer?
- Decisão: As duas partes não dependem da D66.
  - **Teste (R9):** assunto no degrau 7, com revisão em 09/12 de 10 novas:
    - 8 certas, 2 no chute → degrau 1, em 10/12;
    - 8 certas, 2 com consulta → degrau 1, em 10/12;
    - 9 certas, 1 no chute e 1 com consulta (70% exatos) → degrau 30, em 08/01.
  - **Texto:** "Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo." Muda também na tabela de textos da história 6.1, e o e2e confere a frase inteira.
- Motivo: O teste protege INV-1 e INV-3 na decisão que faz o assunto avançar. O texto de hoje omite a entrada por consulta do E06-REQ-02.
- Descartadas: testar só o chute — deixa a revisão sem o caso da consulta; "ou menos de 70% de acerto limpo", sem as 10 novas — falso para bloco curto só com consulta.
- Fontes: INV-1 a INV-5; E06-REQ-01, 02, 17 e 19; app/shared/caderno.ts (`situacoes`); app/web/src/Caderno.tsx:12; app/e2e/caderno.spec.ts:59. No protótipo, o teste passa com o código atual e falha ao tirar `- r.chutes` ou `- r.consultadas` da conta.
- Para trocar: o texto é uma linha em `Caderno.tsx`.
