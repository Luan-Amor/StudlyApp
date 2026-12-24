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
