---
id: 2
type: story
title: "Registrar o fim do bloco"
parent: epic-registro-de-bloco
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-22, E04-REQ-23]
okrs: [OKR-1]
invariants: [INV-1, INV-2, INV-5, INV-9, INV-10, INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1]
refined: true
hitl: false
risk: high
---

# Registrar o fim do bloco

## Description

O usuário registra o bloco em cerca de 10 segundos, vê o acerto limpo e se o bloco e o dia contaram, e segue para o próximo. Entrega às histórias 3 e 4 o registro gravado e o resumo na tela.

## Requirements

Abrir e preencher:

- **E04-REQ-01 — Registrar bloco:** ENQUANTO houver bloco em andamento e o formulário estiver fechado, o app deve mostrar "Registrar bloco", primário, e "Desfazer início", secundário.
- **E04-REQ-01 — Formulário aberto:** QUANDO o usuário acionar "Registrar bloco", o app deve abrir o formulário no mesmo painel, com foco em "Questões feitas".
- **E04-REQ-01 — Uma ação por vez:** ENQUANTO o formulário estiver aberto, o app deve oferecer só "Salvar registro", primário, e "Voltar", sem "Desfazer início".
- **E04-REQ-02 — Campos:** O app deve pedir os campos na ordem e com os rótulos, ajudas e valores iniciais da tabela Campos.
- **E04-REQ-02 — Zero feitas:** SE "Questões feitas" for 0, ENTÃO o app deve aceitar certas e chute vazios como 0.
- **E04-REQ-02 — Enter:** QUANDO o usuário teclar Enter em um campo de texto, o app deve salvar o registro.
- **E04-REQ-03 — Assunto do bloco:** O app deve gravar a matéria e o assunto do bloco, sem campo para trocá-los.
- **E04-REQ-03 — Assunto retirado:** SE o assunto foi retirado do edital com o bloco em andamento, ENTÃO o app deve aceitar o registro nesse assunto.
- **E04-REQ-03 — Sem assunto no banco:** SE o bloco não tiver assunto no banco, ENTÃO o app deve mostrar o texto próprio em vez do formulário.
- **E04-REQ-04 — Vários tópicos:** SE o assunto tiver dois ou mais tópicos, ENTÃO o app deve mostrar o campo "Tópico" com "O assunto todo" já escolhido.
- **E04-REQ-04 — Um ou nenhum:** SE o assunto tiver um tópico ou nenhum, ENTÃO o app não deve mostrar o campo.
- **E04-REQ-04 — O que se grava:** O app deve gravar o tópico escolhido ou o único existente; em "O assunto todo" ou sem tópico, nenhum.
- **E04-REQ-04 — Tópico saiu:** SE o tópico escolhido saiu do edital antes de salvar, ENTÃO o app não deve gravar nada e deve dizer o motivo.
- **E04-REQ-05 — Tempo pronto:** O app deve preencher o tempo com o menor valor entre a duração prevista e os minutos decorridos, no mínimo 1.
- **E04-REQ-05 — Acompanha o relógio:** ENQUANTO o usuário não alterar o tempo nem enviar o registro, o app deve mantê-lo atualizado.
- **E04-REQ-05 — Tempo enviado:** QUANDO o registro for enviado ao servidor, o app deve fixar o tempo mostrado, também no rascunho, mesmo que o envio falhe.
- **E04-REQ-05 — Formatos:** O app deve aceitar tempo de 1 a 240 min nos formatos 42, 42 min, 1h, 1h10, 1:10 e 1,5h.
- **E04-REQ-06 — Como começou:** SE o bloco tiver leitura inicial, ENTÃO o app deve perguntar "Como você começou?", com "Leitura (passivo)" já escolhida.
- **E04-REQ-06 — Dois registros:** QUANDO salvar leitura ou resumo com questões, o app deve gravar um registro de cada, com o mesmo início.
- **E04-REQ-06 — Minutos de cada parte:** O app deve dividir o tempo total na proporção planejada entre leitura e questões e mostrar abaixo do tempo a conta das partes que serão gravadas.
- **E04-REQ-06 — Uma parte só:** SE só houve leitura, resumo ou questões, ENTÃO o app deve gravar um único registro com o tempo todo.
- **E04-REQ-08 — Dez segundos:** O app deve permitir registrar 14 feitas, 10 certas e 2 no chute com no máximo 3 campos preenchidos e 12 teclas.

Salvar:

- **E04-REQ-07 — Motivo no campo:** SE um campo for inválido, ENTÃO o app deve mostrar o motivo abaixo dele, ao sair do campo e ao salvar.
- **E04-REQ-07 — Nada gravado:** SE houver recusa, ENTÃO o app não deve gravar nada, na tela ou no servidor, e deve manter o digitado.
- **E04-REQ-07 — Foco na recusa:** QUANDO "Salvar registro" for recusado, o app deve levar o foco ao primeiro campo recusado.
- **E04-REQ-09 — Gravar:** QUANDO o usuário salvar, o app deve gravar tudo do registro e a mudança no ciclo, ou nada.
- **E04-REQ-09 — Tempo informado:** O app deve marcar todo registro deste épico como tempo informado sem cronômetro.
- **E04-REQ-10 — Sem hora de início:** SE o bloco não tiver hora de início, ENTÃO o app deve gravar a hora de salvar e avisar no formulário.
- **E04-REQ-11 — Pedido repetido:** SE a sessão já estiver registrada, com ou sem hora de início, ENTÃO o app não deve gravar outra e deve mostrar o resumo da gravada.
- **E04-REQ-11 — Dados diferentes:** SE o pedido repetido trouxer números, tempo, começo ou tópico diferentes, ENTÃO o app deve avisar que vale o primeiro registro.
- **E04-REQ-12 — Bloco mudou:** SE o bloco foi desfeito, apagado ou trocado por outro, ENTÃO o app não deve gravar e deve avisar.
- **E04-REQ-13 — Falha ao salvar:** SE o pedido falhar, ENTÃO o app deve manter o digitado, mostrar a mensagem e reabilitar o botão.
- **E04-REQ-13 — Envio sem resposta:** O app deve guardar o último pedido enviado até saber se ele foi gravado, mesmo que o rascunho seja descartado.
- **E04-REQ-13 — Conferir sozinho:** SE o bloco do pedido guardado não estiver mais em andamento, ENTÃO o app deve conferir o pedido sem gravar e mostrar o resumo ou o aviso.
- **E04-REQ-13 — Conferência falhou:** SE a conferência falhar, ENTÃO o app deve mostrar o estado atual, sem mensagem, e conferir de novo no minuto seguinte.
- **E04-REQ-13 — Desfeito depois da falha:** SE o usuário desfizer o início e o pedido guardado não tiver sido gravado, ENTÃO o app deve descartá-lo sem aviso.
- **E04-REQ-14 — Rascunho:** O app deve manter o digitado e o formulário aberto ao virar o dia, trocar de tela, voltar à janela ou recarregar.
- **E04-REQ-14 — Fim do rascunho:** QUANDO o registro for salvo, o início desfeito ou o bloco for outro, o app deve descartar o rascunho.
- **E04-REQ-15 — Busca automática:** SE a busca automática da tela inicial falhar, ENTÃO o app deve manter a tela sem mensagem e tentar no minuto seguinte.

Resultado e ciclo:

- **E04-REQ-16 — Acerto limpo:** O app deve calcular o acerto limpo como (certas − chute − consulta) ÷ feitas, arredondado para baixo na tela.
- **E04-REQ-17 — Concluído:** QUANDO a sessão tiver 10 ou mais questões novas, o app deve marcar o bloco como feito e manter o plano e o início dele.
- **E04-REQ-18 — Parcial:** SE a sessão tiver menos de 10 questões novas, ENTÃO o app deve devolver o bloco a pendente, primeiro da sua faixa.
- **E04-REQ-18 — Leitura já feita:** SE a sessão parcial teve leitura ou resumo, ENTÃO o bloco deve voltar sem leitura inicial.
- **E04-REQ-18 — Parcial de assunto retirado:** SE o assunto foi retirado do edital, ENTÃO o bloco parcial não deve voltar ao ciclo.
- **E04-REQ-19 — Tempo do parcial:** O app deve descontar os minutos do parcial do tempo da faixa no dia em que ele começou.
- **E04-REQ-20 — Resumo:** QUANDO o registro for salvo, o app deve mostrar o resumo acima do estado atual da tela inicial, com foco no título da tela. Na conferência automática, o foco não muda.
- **E04-REQ-20 — Até quando:** O app deve manter o resumo até o usuário começar outro bloco, sair da tela inicial ou recarregar.
- **E04-REQ-21 (OKR-1) — Dias estudados:** O app deve contar as datas distintas de início de registros com 10 ou mais novas, com os extremos da janela incluídos.
- **E04-REQ-21 (OKR-1) — Conferência:** O app deve listar em `/api/dias-estudados` o total e as datas da janela pedida.
- **E04-REQ-21 — Janela inválida:** SE uma data for inválida ou o início vier depois do fim, ENTÃO a rota deve recusar o pedido.
- **E04-REQ-22 — Ciclo seguinte:** QUANDO o registro concluir a última específica do ciclo, o app deve gerar o seguinte já com esse registro na prioridade.
- **E04-REQ-23 — Ciclo parado:** SE faltarem limites ou a prova tiver passado, ENTÃO o app deve gravar o registro e mostrar o resumo acima do pedido.

"Sessão" são os registros gravados de uma vez, um ou dois, com o mesmo início. Sessões parciais não se somam: 6 questões e depois 8 são dois blocos não concluídos. Elas entram no acerto limpo da prioridade.

## Telas e textos

Aspas internas e pontuação valem como escritas. Nomes, horas e números são exemplos.

Campos, nesta ordem:

| Rótulo | Ajuda | Valor inicial |
| --- | --- | --- |
| "Questões feitas" | "Só as novas." | vazio, obrigatório |
| "Certas" | "Todas as que você acertou, inclusive no chute ou com consulta." | vazio, obrigatório |
| "Certas no chute" | "Acertos sem certeza, marcados antes do gabarito. Contam como erro." | vazio, obrigatório |
| "Certas com consulta" | "Acertos olhando o material. Não entram no acerto limpo. Se foi chute e consulta, conte só em um." | 0; vazio vale 0 |
| "Tempo de estudo" | "Em minutos, como 42, ou 1h10." | tempo pronto |
| "Como você começou?" (só com leitura inicial) | Opções: "Leitura (passivo)", "Resumo de memória (ativo)", "Direto nas questões" | "Leitura (passivo)" |
| "Tópico" (só com dois ou mais) | "Mude só se as questões foram de um tópico." Opções: "O assunto todo" e os tópicos na ordem do edital | "O assunto todo" |

Recusas:

| Caso | Texto |
| --- | --- |
| Feitas vazio | "Informe quantas questões você fez. Se não fez nenhuma, escreva 0." |
| Certas vazio, com feitas maior que 0 | "Informe quantas você acertou. Se não acertou nenhuma, escreva 0." |
| Chute vazio, com feitas maior que 0 | "Informe quantos acertos foram no chute. Se nenhum, escreva 0." |
| Negativo | "O número não pode ser negativo." |
| Texto ou decimal | "Use um número inteiro, como 14." |
| Feitas acima de 200 | "O máximo é 200 questões por bloco. Confira o número." |
| Certas acima de feitas | "As certas (15) não podem passar das feitas (14)." |
| Chute acima de certas | "Os acertos no chute (12) não podem passar das certas (10)." |
| Chute e consulta acima de certas (no campo de consulta) | "Chute e consulta somam 12, mais que as 10 certas. Se foi chute e consulta, conte só em um." |
| Tempo vazio ou não entendido, inclusive decimal sem unidade | "Informe o tempo em minutos, como 42, ou 1h10." |
| Tempo abaixo de 1 min | "O tempo precisa ser de pelo menos 1 minuto." |
| Tempo acima de 240 min | "O máximo é 4 horas por bloco. Confira o tempo." |
| Tópico saiu do edital | "Esse tópico saiu do edital. Escolha outro ou “O assunto todo”." |

A comparação entre dois campos só aparece quando os dois têm número válido.

Painel, avisos e falhas:

| Situação | Texto |
| --- | --- |
| Nota do bloco em andamento, no lugar da atual | "Quando terminar, registre o resultado. Leva uns 10 segundos." |
| Conta dos minutos, com leitura | "Leitura: 14 min. Questões: 28 min."; com resumo, "Resumo: 14 min. Questões: 28 min."; com 0 feitas, "Leitura: 42 min." ou "Resumo: 42 min."; em "Direto nas questões", com tempo inválido ou parte inicial de 0 min, sem conta |
| Bloco sem hora de início | "Este bloco está sem hora de início. O registro vai contar para hoje." |
| Bloco sem assunto no banco | "O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco." |
| Falha ao salvar | "Não consegui salvar o registro. O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo." |
| Já registrado com outros dados | "Este bloco já estava registrado. Vale o primeiro registro." |
| Bloco em andamento mudou | "O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo." |

Resumo, com o título "Bloco registrado" e a linha "Raciocínio Lógico, Porcentagem":

| Situação | Texto |
| --- | --- |
| 14 feitas, 10 certas, 2 no chute | "Acerto limpo: 57% (8 de 14). Fora da conta: 2 no chute. Conta como bloco concluído. Hoje conta como dia estudado." |
| Fora da conta (só acima de 0) | "2 no chute e 1 com consulta" ou "1 com consulta" |
| Parcial, 7 feitas e 4 limpas | "Acerto limpo: 57% (4 de 7). Com menos de 10 questões novas, não conta como bloco concluído. Ele volta para o ciclo." |
| Zero questões | "Sem questões novas, não há acerto limpo nem bloco concluído. O tempo ficou registrado, e o bloco volta para o ciclo." |
| Última frase do parcial ou zero | "Hoje já conta como dia estudado." se outro bloco de hoje foi concluído; senão, "Hoje ainda não conta como dia estudado." |
| Começou ontem | "Ontem, 22 de dezembro, conta como dia estudado." ou "Ontem, 22 de dezembro, não conta como dia estudado." |
| Começou antes de ontem | "O dia 21 de dezembro conta como dia estudado." ou "O dia 21 de dezembro não conta como dia estudado." |
| Parcial de assunto retirado, no lugar de "volta para o ciclo" | "O assunto saiu do edital, então o bloco não volta para o ciclo." |
| Assunto retirado, na linha do resumo | "Raciocínio Lógico, assunto retirado do edital" |
| Matéria também retirada, em pedido repetido | "Matéria retirada do edital" |

A frase do dia é refeita se o dia virar com o resumo na tela. O resumo não usa verde nem ícone de certo, e "Começar" continua o único botão primário.

## Invariants & Boundaries

- Binding invariants: `INV-1` (chute é erro), `INV-2` (acerto limpo), `INV-5` (bloco mínimo), `INV-9` (atraso desloca), `INV-10` (ativo vs. passivo), `INV-12` (sem raspagem)
- `INV-11` (barra sempre visível) fica pendente do épico 5; esta história não a dá como cumprida.
- Must not change: montagem e estabilidade do ciclo (épico 2); bloco concluído desconta do dia a duração planejada, não o tempo real; "Meu ciclo" lista só os pendentes; "Desfazer início" com o formulário fechado.
- O limiar de 70% não é aplicado aqui: fechar tópico é do épico 5, e o caderno, do épico 6.
- Fora desta história: corrigir o registro (história 3); lembrete (história 4); estudo fora do plano; tela de dias estudados.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01/02 | Começar e acionar "Registrar bloco" | Formulário no painel, foco em "Questões feitas", um só botão primário, sem "Desfazer início"; "Voltar" fecha e guarda o digitado | Teste e2e |
| E04-REQ-08 | Só teclado: Enter, 14, Tab, 10, Tab, 2, Enter; assunto com um tópico, com vários e bloco com leitura | Nos três, resumo com 57% em até 1 s, sem outra tecla | Teste e2e |
| E04-REQ-08 | Uma pessoa registra um bloco, com relógio | Cerca de 10 s | Conferência manual, depois da entrega; não bloqueia |
| E04-REQ-16/20 / INV-1, INV-2 | 14 feitas, 10 certas, 2 no chute, 1 com consulta | "Acerto limpo: 50% (7 de 14). Fora da conta: 2 no chute e 1 com consulta." | Teste automático |
| E04-REQ-16 | 23 feitas, 16 certas | 69%, não 70% | Teste automático |
| E04-REQ-17/18 / INV-5 | 10 feitas; 9 feitas | Bloco feito; bloco pendente | Teste automático |
| E04-REQ-17/22 | Concluir a última específica com acerto baixo | Ciclo seguinte gerado, com a matéria priorizada por esse registro | Teste automático |
| E04-REQ-17 | Concluir bloco adiantado; registrar hoje um bloco de ontem | Plano do bloco igual; o tempo de hoje não muda por causa dele | Teste automático |
| E04-REQ-18/19 / INV-9 | Faixa com 56 min hoje; parcial de 20 min | O bloco volta primeiro na faixa, hoje, com 36 min e 12 questões | Teste automático |
| E04-REQ-19 | Mesmo caso, parcial de 50 min | O bloco vai para o próximo dia com estudo | Teste automático |
| E04-REQ-18 | Bloco com leitura: só leitura, 0 questões; depois, 12 questões | Volta sem leitura inicial; na segunda vez, concluído | Teste automático |
| E04-REQ-18 | Sessões de 6 e de 8 questões no mesmo bloco | Nenhuma conclui; as duas ficam gravadas | Teste automático |
| E04-REQ-06 / INV-10 | Bloco de 42 min com 14 de leitura; totais 42, 60 e 30 | 14 e 28; 20 e 40; 10 e 20; leitura passiva e questões ativas, mesmo início | Teste automático |
| E04-REQ-06 | Resumo; "Direto nas questões"; leitura com 0 questões | Resumo ativo e questões; um registro de questões; um de leitura com o tempo todo | Teste automático |
| E04-REQ-06 | Bloco de 42 min com 14 de leitura, tempo 42; feitas vazio, 14 e 0; "Resumo" com 0; "Direto nas questões" | "Leitura: 14 min. Questões: 28 min." nos dois primeiros; "Leitura: 42 min."; "Resumo: 42 min."; sem conta | Teste automático |
| E04-REQ-04 | Assunto com 0, 1 e 3 tópicos; "O assunto todo"; tópico escolhido | Campo só com 3; grava nenhum, o único, nenhum e o escolhido | Teste automático e e2e |
| E04-REQ-04 | Tópico escolhido excluído em outra aba antes de salvar | Nada gravado; motivo no campo | Teste negativo |
| E04-REQ-03 | Assunto excluído com o bloco em andamento; 12 e 5 questões | Registro aceito; com 12, concluído; com 5, o bloco não volta e o texto diz o motivo | Teste automático |
| E04-REQ-20 | Registrar bloco de assunto retirado, com 12 e com 5 questões | Linha "Raciocínio Lógico, assunto retirado do edital"; o nome do assunto não aparece | Teste automático |
| E04-REQ-03 | Bloco em andamento sem assunto no banco | Texto próprio, sem formulário; "Desfazer início" funciona | Teste negativo |
| E04-REQ-05 | Bloco de 42 min começado às 14:05; abrir às 14:35, às 15:30 e no dia seguinte | 30, 42 e 42 | Teste automático |
| E04-REQ-05 | 42; 42 min; 1h; 1h10; 1:10; 1,5h; 1,5; 0; 241 | 42, 42, 60, 70, 70 e 90 min; os três últimos recusados com o texto certo | Teste automático |
| E04-REQ-07 | Cada linha da tabela Recusas, na tela e direto no servidor | Texto exato; nada gravado; foco no primeiro campo recusado | Teste automático e e2e |
| E04-REQ-10 | Bloco em andamento sem hora de início | Aviso; registro com a hora de salvar | Teste automático |
| E04-REQ-11 | Clique duplo; mesmo pedido de novo; pedido de novo com outros números | Um registro só; no último caso, o aviso | Teste automático |
| E04-REQ-11 | Bloco sem hora de início, com 12 e com 5 questões; repetir o mesmo pedido | Um registro só; resumo do gravado, sem aviso | Teste automático |
| E04-REQ-11 | Repetir mudando só o tempo, só "Como você começou?" ou só o tópico | Um registro só; aviso em cada caso | Teste automático |
| E04-REQ-11 | Repetir sem mudar nada: assunto com um tópico; bloco com leitura e 1 min no total; tópico excluído depois de gravar | Resumo, sem aviso nem recusa | Teste automático |
| E04-REQ-12 | Outra aba desfaz o início ou começa outro bloco; salvar na aba antiga | Nada gravado; aviso e estado atual | Teste negativo |
| E04-REQ-13 | Servidor parado ao salvar; depois volta | Mensagem; digitado na tela; a segunda tentativa grava uma vez | Teste e2e |
| E04-REQ-05/11 | Bloco de 42 min começado às 14:05; enviar às 14:35, gravar e perder a resposta; sem recarregar, tentar às 14:40 | Tempo continua 30; um registro só; resumo sem aviso | Teste e2e com relógio simulado |
| E04-REQ-05/14 | Mesmo bloco; o envio das 14:35 não chega ao servidor; recarregar; tentar às 14:40 | Formulário aberto, tempo 30; um registro só, com 30 min | Teste e2e com relógio simulado |
| E04-REQ-11/13 | Mesmo bloco, com 14 e com 5 feitas; gravar às 14:35 e perder a resposta; recarregar, ou ir a "Meu ciclo" e voltar, ou virar o dia | Resumo gravado, sem clique e sem aviso, acima do próximo bloco; um registro só; ao recarregar de novo, sem resumo | Teste e2e com relógio simulado |
| E04-REQ-13 | Mesmo caso, com a conferência falhando na primeira vez; começar o bloco novo e digitar no formulário | Estado atual sem mensagem; depois, resumo acima do bloco novo; digitado e foco iguais | Teste e2e com relógio simulado |
| E04-REQ-12/13 | O envio não chega; outra aba desfaz o início, ou registra com outros números; recarregar | "O registro não foi salvo."; ou resumo da outra aba com "Vale o primeiro registro." | Teste e2e |
| E04-REQ-13 | Resposta perdida; "Voltar" e "Desfazer início", com e sem registro gravado | Resumo; ou próximo bloco sem aviso | Teste e2e |
| E04-REQ-13 | Pedido com soConferir e o bloco em andamento | Nada gravado; estado atual, sem aviso | Teste negativo |
| E04-REQ-14 | Digitar e recarregar; ir a "Meu ciclo" e voltar; virar o dia | Formulário aberto e valores iguais | Teste e2e |
| E04-REQ-15 | O dia vira com o servidor parado, com bloco em andamento e sem; o servidor volta | A tela fica como estava e se atualiza sozinha | Teste e2e com relógio simulado |
| E04-REQ-20 | Salvar bloco de hoje, de ontem e de dois dias atrás; virar o dia com o resumo na tela | Frase certa em cada caso; o resumo some ao começar outro bloco | Teste automático e e2e |
| E04-REQ-21 (OKR-1) | Dia 20: 14 e 12 novas; 21: 7; 22 às 23:40, terminado no dia 23: 10 | De 20 a 23, total 2 (dias 20 e 22); de 21 a 22, total 1; igual à contagem à mão | Teste automático |
| E04-REQ-21 | Data inválida; início depois do fim | Pedido recusado (400) | Teste negativo |
| E04-REQ-23 | Prova vencida ou limites faltando com o bloco em andamento; registrar | Registro gravado; resumo acima do pedido de data ou de limites | Teste automático |
| E04-REQ-09 / INV-12 | Falha provocada no meio da gravação | Nem registro nem mudança no ciclo; nenhum pedido a endereço externo | Teste negativo |

Verify: O usuário começa um bloco, registra 14 feitas, 10 certas e 2 no chute só pelo teclado, lê o resumo e vê o próximo bloco; a lista de dias estudados mostra hoje.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D1, D2, D3, D4, D5, D6, D7, D8, D9, D10, D11, D15, D16, D20, D21, D22, D23, D24, D26, D27, D28, D29, D30)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Recusas, Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-23 (agente, D1) — o campo Tópico só aparece com dois ou mais tópicos, com "O assunto todo" já escolhido (grava nulo); o épico 5 soma os registros do tópico e os do assunto todo, sempre com 10 ou mais novas.
- Decision: 2026-12-23 (agente, D2) — bloco com leitura inicial grava dois registros, leitura ou resumo e questões, com os minutos na proporção planejada; "Leitura (passivo)" já vem escolhida.
- Decision: 2026-12-23 (agente, D3) — campos, em ordem: feitas, certas, no chute, com consulta (0 pronto) e tempo; foco inicial em "Questões feitas" e Enter salva.
- Decision: 2026-12-23 (agente, D4) — matéria e assunto são os do bloco e não se trocam no registro.
- Decision: 2026-12-23 (agente, D5) — o tempo pronto é o menor entre o previsto e o decorrido; número puro é em minutos, de 1 a 240; `ajustado` é 1 em todo registro deste épico.
- Decision: 2026-12-23 (agente, D6) — bloco sem hora de início é registrado com a hora do momento de salvar, com aviso na tela.
- Decision: 2026-12-23 (agente, D7) — dá para registrar a qualquer momento com o bloco em andamento, pelo botão "Registrar bloco"; "Desfazer início" some com o formulário aberto.
- Decision: 2026-12-23 (agente, D8) — com menos de 10 novas, o registro fica gravado, o bloco volta a pendente e os minutos usados saem do tempo do dia.
- Decision: 2026-12-23 (agente, D9) — a mesma regra de validação vale na tela e no servidor, com o motivo ao lado do campo e teto de 200 questões.
- Decision: 2026-12-23 (agente, D10) — depois de salvar, um resumo curto aparece acima do próximo bloco e não some por tempo; a porcentagem é arredondada para baixo.
- Decision: 2026-12-23 (agente, D11) — dias estudados = datas distintas de início em registros com 10 ou mais novas, extremos incluídos; a lista de dias se confere em `GET /api/dias-estudados`.
- Decision: 2026-12-23 (agente, D15) — o servidor confere o bloco e a hora de início; repetir o pedido devolve o registro já gravado.
- Decision: 2026-12-23 (agente, D16) — o rascunho fica na sessão do navegador; se a busca automática falha, a tela fica como está e tenta de novo sozinha.
- Decision: 2026-12-23 (agente, D20) — a leitura vale como estudo se houver resumo ou questões do mesmo assunto em até 7 dias; é uma regra calculada, sem uso neste épico.
- Decision: 2026-12-23 (agente, D21) — bloco concluído mantém o plano e usa a duração planejada; o registro é gravado antes de pôr o ciclo em dia.
- Decision: 2026-12-23 (agente, D22) — "Meu ciclo" continua só com os pendentes.
- Decision: 2026-12-23 (agente, D23) — registrar 14 feitas, 10 certas e 2 no chute exige no máximo 3 campos e 12 teclas; os 10 s se conferem à mão, uma vez.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- Decision: 2026-12-23 (agente, D26) — repetir o registro de um bloco sem hora de início mostra o resumo gravado, achado pelo bloco; troca a última linha da D15.
- Decision: 2026-12-23 (agente, D27) — a conta dos minutos mostra só as partes que serão gravadas; com 0 questões, a leitura ou o resumo leva o tempo todo.
- Decision: 2026-12-23 (agente, D28) — no resumo, o assunto retirado aparece como "assunto retirado do edital", sem o nome.
- Decision: 2026-12-23 (agente, D29) — o tempo para de seguir o relógio no primeiro envio; o pedido repetido é comparado em números, tempo, começo e tópico.
- Decision: 2026-12-23 (agente, D30) — se o registro foi enviado e a resposta se perdeu, o app confere sozinho, sem gravar, quando o bloco não está mais em andamento, e mostra o resumo ou o aviso.
- Teste do tempo enviado (D29): o relógio simulado muda só o navegador; grave no banco um início em hora coerente com ele.
- O registro de decisão de tecnologia muda nesta história, sem mudar o esquema: resolve o ponto em aberto do tópico (D1), a janela da leitura (D20), a sessão de um ou dois registros (D2) e o efeito do registro no ciclo (D8, D21).
- Contrato para o épico 5 (D1): as questões de um tópico são as dos registros dele mais as dos registros do assunto sem tópico, sempre com 10 ou mais novas.
- Limite conhecido (D8): assunto com menos de 10 questões novas disponíveis nunca conclui e segura a sua faixa; a saída é juntá-lo a outro assunto no edital.
- A nota do bloco em andamento do épico 3 (D8 de lá) é trocada aqui; os testes que a procuram mudam por decisão.
- A tela não tem design próprio: segue os componentes de DESIGN.md e o tom de EXPERIENCE.md.
- Risco high: grava os dados do OKR-1 e muda o estado e o tempo dos blocos do ciclo. Verificação além dos critérios: em cadastros variados, registrar blocos em sequência e conferir que nenhum pendente some ou se repete e que nenhum dia passa do limite.
- Da história 1: o bloco em andamento de assunto retirado mantém o assunto_id no banco, mas a leitura da tela o traz nulo; o registro usa o do banco. Ao devolver um bloco parcial, use devolverBloco (app/server/ciclo.ts), que larga o assunto retirado: "Meu ciclo" conta com nenhum pendente ligado a ele.
