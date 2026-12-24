---
name: Cadastro do primeiro acesso e edição
status: final
sources:
  - ../epic-onboarding.md
  - ../tickets/story-fazer-o-cadastro-do-primeiro-acesso.md
  - ../../../glossary.md
  - DESIGN.md
updated: 2026-12-23
---

# Cadastro do primeiro acesso e edição: contrato de experiência

Protótipo clicável: [mockups/cadastro.html](mockups/cadastro.html). O seletor no rodapé abre cada estado. Se o protótipo e este texto divergirem, vale este texto.

## Foundation

App web local, um usuário, computador Linux. O teclado importa: um edital tem dezenas de tópicos para digitar. O visual segue [DESIGN.md](DESIGN.md).

O salvamento tem duas regras:

| Momento | Quando salva | Por quê |
| --- | --- | --- |
| Primeiro acesso | O app salva cada valor válido quando o usuário sai do campo. | Digitar o edital pode levar mais de um dia. |
| Edição posterior | O app salva a aba inteira quando o usuário aciona "Salvar". | O ciclo de estudos não pode ler um cadastro pela metade. |

## Information Architecture

| Tela | Chega por | Para quê | Requisitos |
| --- | --- | --- | --- |
| Passo 1: Edital | App aberto sem cadastro concluído | Matérias, pesos, faixa base, assuntos e tópicos | E01-REQ-02 a 06 |
| Passo 2: Data da prova | "Continuar" ou bolinha 2 | Data da prova | E01-REQ-07, 08 |
| Passo 3: Semana-tipo | "Continuar" ou bolinha 3 | Faixas de trabalho, curso e sono; limite de estudo por dia; concluir | E01-REQ-09 a 12, E02-REQ-01 e 02 |
| Tela inicial (provisória) | Conclusão, ou app aberto com cadastro concluído | Espaço do épico 3, com "Meu ciclo" e "Editar cadastro" | E01-REQ-12, 14, E02-REQ-17 |
| Meu ciclo | "Meu ciclo" na tela inicial | Blocos pendentes por dia; pede os limites se faltarem e a nova data se a prova passou | E02-REQ-04, 17 a 26 |
| Seu cadastro | "Editar cadastro" | As mesmas três partes, em abas | E01-REQ-14 |
| Diálogo "Sair sem salvar?" | Sair de "Seu cadastro" com alteração pendente | Evitar perda | E01-REQ-14 |

As abas da edição usam os mesmos componentes e as mesmas recusas dos passos.

## Component Patterns

### Passos do cadastro

- O app abre sempre no passo 1 enquanto o cadastro não for concluído, com tudo o que já foi salvo.
- O usuário pode ir a qualquer passo, mesmo com falta no atual. Só a conclusão bloqueia.
- A bolinha do passo fica preenchida quando o passo não tem falta.

### Lista de matérias

- Cada linha traz nome, peso, participação em %, caixa "Base" e excluir.
- A participação é o peso dividido pela soma dos pesos válidos, arredondada para inteiro. Sem peso válido, fica vazia.
- O peso aceita vírgula ou ponto decimal.
- Focar o nome ou o peso seleciona a matéria. Os assuntos dela aparecem ao lado.
- Matéria sem tópico e fora de seleção mostra "Ainda sem tópico."

### Árvore de assuntos e tópicos

- O usuário renomeia direto no nome. Se apagar o nome inteiro, o app devolve o nome anterior.
- O app descarta um item novo que ficou sem nome.
- Um assunto sem tópicos oferece "O edital não subdivide: usar o assunto como tópico". A ação cria um tópico de mesmo nome.
- Um assunto sem tópicos não bloqueia a conclusão se a matéria tiver outro tópico.

| Tecla Enter em | Resultado |
| --- | --- |
| Nome da matéria | Foco no peso |
| Peso | Foco em "Adicionar assunto" |
| Assunto novo, com nome | Cria o primeiro tópico dele |
| Assunto que já tem tópicos | Cria um assunto logo abaixo |
| Tópico com nome | Cria um tópico logo abaixo |
| Tópico vazio | Sobe um nível: descarta o vazio e cria um assunto |
| Assunto vazio | Sobe um nível: descarta o vazio e foca "Adicionar matéria" |

### Excluir e desfazer

- O app exclui o item e tudo abaixo dele, sem pedir confirmação.
- Uma barra diz o que saiu, com a contagem, e oferece "Desfazer".
- A barra fica até a próxima exclusão, a troca de passo ou aba, ou o salvamento da aba. Ela não some por tempo.

### Data da prova

- Campo de data do navegador. Hoje é aceito; ontem é recusado.
- Com data válida, o app escreve a data por extenso e quantos dias faltam.

### Faixa de horário

- O formulário pede tipo, um ou mais dias, início e fim. "Segunda a sexta" e "Todos os dias" marcam os dias de uma vez.
- O app grava uma faixa por dia marcado.
- Fim menor que início significa que a faixa termina no dia seguinte. O formulário avisa: "Termina às 07:00 do dia seguinte." A faixa pertence ao dia em que começa.
- A semana mostra a faixa que cruza a meia-noite em dois pedaços, um em cada dia. Domingo continua na segunda.
- Clicar em uma faixa abre o formulário com ela, só naquele dia, com "Alterar faixa" e "Excluir faixa".
- Marcar outros dias durante a alteração cria a mesma faixa neles.
- Cada dia mostra o total de horas livres.
- Se o formulário tiver início e fim preenchidos, "Concluir cadastro" e "Salvar" tentam gravar essa faixa primeiro. Se ela for recusada, a tela não avança.

### Limite de estudo por dia

- Um campo de texto por dia, de segunda a domingo, abaixo da semana.
- Número sem unidade é em horas: `4`, `1,5`, `1h30`, `1:30`. Minutos levam a unidade: `40 min`. `0` é dia sem estudo.
- O app escreve ao lado o que entendeu: "1 h 30 min", "sem estudo".

### Meu ciclo

- Um painel por dia, com o total de cada faixa. Os blocos da base vêm antes dos específicos.
- Cada bloco mostra faixa, matéria, assunto, duração e questões. Assunto novo mostra os minutos de leitura ou resumo.
- As revisões do caderno que cabem hoje vêm antes dos blocos, no painel de hoje e no total. Uma frase diz quantas passam para o próximo dia de estudo ou não cabem até a prova: no fim do painel de hoje ou, sem ele, acima dos dias. A revisão em andamento sai da lista, e a tela inicial oferece a que não coube depois dos blocos de hoje, com o aviso de que o bloco é de outro dia.
- Cadastro concluído antes de os limites existirem: a tela mostra os campos de limite e "Salvar limites"; ao salvar, mostra o ciclo.
- Data da prova vencida: a tela mostra o campo de data e "Salvar data" em vez dos blocos; ao salvar, a sequência continua de hoje.
- Com atraso, os mesmos blocos aparecem a partir de hoje, sem mensagem de cobrança. Depois de editar o cadastro, os pendentes já aparecem refeitos. Se o dia virar com a tela aberta, ela se atualiza sozinha.
- Estados: "Abrindo seu ciclo…"; falha com "Tentar de novo"; aviso quando as específicas não couberam em nenhum dia; aviso quando nenhum bloco cabe até a prova.

### Seu cadastro

- Três abas: Edital, Data da prova, Semana-tipo. Uma aba alterada mostra "(não salvo)".
- Trocar de aba mantém as alterações pendentes.
- "Salvar" valida e grava só a aba aberta. "Descartar alterações" volta a aba ao último valor salvo.

## State Patterns

### Recusas

| Caso | Quando aparece | O que o app faz | Requisito |
| --- | --- | --- | --- |
| Peso inválido (vazio, zero, negativo, texto) | Ao sair do campo | Mantém o digitado, marca o campo, escreve o motivo. O último valor válido continua salvo. | E01-REQ-05 |
| Data passada | Ao informar a data | Mantém o digitado, marca o campo, escreve o motivo. A última data válida continua salva. | E01-REQ-08 |
| Horários sobrepostos | Ao adicionar ou alterar | Não grava nada, nem os outros dias marcados. Descreve cada par em conflito e destaca as duas faixas na semana. | E01-REQ-10 |
| Faixa incompleta, ou início igual ao fim | Ao adicionar ou alterar | Não grava. Escreve o que corrigir. | E01-REQ-09 |
| Limite inválido (vazio, negativo, texto, mais de 24 h) | Ao sair do campo | Mantém o digitado, marca o campo, escreve o motivo. O último limite válido continua salvo. | E02-REQ-01 |
| Cadastro incompleto | Em "Concluir cadastro" | Mostra no topo a lista de faltas dos três passos. Cada falta leva ao campo que a resolve. | E01-REQ-11 |
| Erro na edição | Em "Salvar" | Mesma lista, só com a aba aberta. Nada da aba é gravado. | E01-REQ-14 |

Regras de sobreposição:

- Faixas que só se encostam (uma termina às 17:00, outra começa às 17:00) não conflitam.
- A madrugada conta: sono de domingo, 23:00–07:00, conflita com trabalho de segunda às 06:00.
- Duas faixas do mesmo tipo também conflitam.

O cadastro está completo com:

1. pelo menos uma matéria;
2. peso válido em toda matéria;
3. pelo menos um tópico em toda matéria;
4. data de hoje ou futura;
5. sono em cada um dos sete dias;
6. limite de estudo informado nos sete dias, com pelo menos um dia de 15 min ou mais de estudo.

Um dia tem sono quando qualquer parte de uma faixa de sono cai nele. Exemplo: o sono de sexta, 23:00–07:00, cobre sexta e sábado. Assim, quem dorme sábado só depois da meia-noite não fica bloqueado.

Trabalho e curso são opcionais. Antes da conclusão, a semana mostra os dias sem sono como aviso. Em "Concluir cadastro" e em "Salvar semana-tipo", a falta bloqueia. Clicar nessa falta abre o formulário com Sono e os dias que faltam já marcados.

Nenhuma matéria marcada como base não bloqueia: o épico não exige.

### Estados por tela

| Estado | Edital | Data da prova | Semana-tipo | Tela inicial | Seu cadastro |
| --- | --- | --- | --- | --- | --- |
| Vazio | "Adicionar matéria" e orientação no painel ao lado | Campo vazio, sem erro | Grade vazia e sugestão de começar pelo sono | Não ocorre | Não ocorre |
| Abrindo | "Abrindo seu cadastro…" | Igual | Igual | Igual | Igual |
| Falha ao abrir | Mensagem e "Tentar de novo". Nunca mostra o passo 1 vazio. | Igual | Igual | Igual | Igual |
| Falha ao salvar | Mantém o digitado, mostra aviso e "Tentar de novo" | Igual | Igual | Não ocorre | Igual |
| Sem internet | Funciona igual: o app é local | Igual | Igual | Igual | Igual |
| Sem permissão | Não se aplica: não há conta | Igual | Igual | Igual | Igual |
| Data que venceu depois de salva | Não se aplica | Não se aplica | Não se aplica | Abre normalmente; o onboarding não volta | A aba Data da prova mostra a recusa |

### Transições dentro da tela

- **Adicionar faixa:** K0 formulário preenchido → K1 recusa, com as duas faixas destacadas → K2 horário corrigido, faixa gravada, formulário limpo com o mesmo tipo.
- **Concluir:** K0 passo 3 → K1 lista de faltas, com foco nela → K2 tela inicial.

## Voice and Tone

| Situação | Escreva | Evite |
| --- | --- | --- |
| Peso vazio | "Informe o peso. Copie do edital o número de questões ou de pontos da matéria." | "Campo obrigatório" |
| Peso zero ou negativo | "O peso precisa ser maior que zero." | "Valor inválido" |
| Peso com texto | "O peso precisa ser um número, como 20 ou 1,5." | "Formato incorreto" |
| Data passada | "Essa data já passou (20/12/2026). Informe a data de hoje ou uma data futura." | "Data inválida" |
| Sobreposição | "Curso de segunda, 16:00–19:00 bate com Trabalho de segunda, 08:00–17:00." | "Conflito de horário" |
| Depois da sobreposição, um dia | "A faixa não foi salva. Mude o horário de uma das duas." | |
| Depois da sobreposição, vários dias | "Nenhum dos dias foi salvo. Mude o horário ou tire os dias em conflito." | |
| Início igual ao fim | "O início e o fim são iguais. Mude um dos dois." | |
| Cadastro incompleto | "Falta isto para concluir", com itens como "Raciocínio Lógico: falta o peso." | "Existem erros no formulário" |
| Exclusão | "“Direito Administrativo” excluída com 2 assuntos e 3 tópicos. Desfazer" | "Tem certeza?" |
| Dia sem sono | "Falta o sono em: sábado, domingo." | "Semana-tipo incompleta" |
| Nenhum sono | "Falta o sono dos sete dias." | |
| Limite vazio | "Informe o limite. Se não vai estudar nesse dia, escreva 0." | "Campo obrigatório" |
| Limite negativo | "O limite não pode ser negativo. Se não vai estudar nesse dia, escreva 0." | |
| Limite com texto | "O limite precisa ser um tempo, como 4, 1h30 ou 40 min." | "Formato incorreto" |
| Limite acima de 24 h | "O limite não pode passar de 24 horas. Para minutos, escreva “40 min”." | |
| Dia sem limite | "Falta o limite de estudo em: terça." | |
| Sete limites em zero | "Os sete dias estão sem estudo. Informe um limite maior que zero em pelo menos um dia para o app montar o ciclo." | |
| Nenhum dia com 15 min | "Nenhum dia chega a 15 min de estudo. Aumente o limite de algum dia ou libere tempo na semana-tipo." | |
| Específicas não couberam | "As matérias específicas não couberam em nenhum dia: o ciclo ficou só com a base. Aumente o limite de estudo de algum dia em “Editar cadastro”, na aba Semana-tipo." | |
| Prova passada, em "Meu ciclo" | "A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou." | |
| Nada cabe até a prova | "Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”." | |
| Falha ao salvar | "Não consegui salvar. O que você digitou continua nesta tela." | "Erro 500" |
| Edição salva | "Alterações salvas." | "Sucesso!" |

Use sempre os termos do glossário: matéria, assunto, tópico, faixa base. Na coluna estreita, "Base".

## Accessibility Floor

Sem meta formal de WCAG: não foi pedida. O mínimo:

- Tudo funciona pelo teclado, com foco visível em `{colors.primary}`.
- Todo erro tem texto ao lado do campo. As faixas têm nome escrito, não só cor.
- Ao recusar a conclusão ou o salvamento, o foco vai para a lista de faltas.

## Responsive & Platform

Alvo: janela a partir de 1024px. Até 900px, as colunas empilham e a grade da semana rola na horizontal.

## Key Flows

### Fluxo 1: primeiro cadastro (Duda, noite de segunda, edital aberto ao lado)

1. Duda abre o app e vê o passo Edital (E01-REQ-02).
2. Digita "Língua Portuguesa", Enter, peso 20, e marca Base (E01-REQ-03, 05, 06).
3. Digita assuntos e tópicos sem tirar a mão do teclado (E01-REQ-03, 04).
4. Para no meio e fecha o navegador. No dia seguinte, o edital está como ficou (E01-REQ-13).
5. Informa a data e lê quantos dias faltam (E01-REQ-07).
6. Marca sono, todos os dias, 23:00–07:00, e trabalho, segunda a sexta, 08:00–17:00 (E01-REQ-09).
7. **Clímax:** as faixas preenchem a semana e cada dia mostra quantas horas sobram. Duda vê, pela primeira vez, o tempo que tem para estudar.
8. Aciona "Concluir cadastro" e chega à tela inicial (E01-REQ-12).

Falha: falta o peso de uma matéria. O app lista a falta, Duda clica nela e cai no campo certo (E01-REQ-11).

### Fluxo 2: horários que se chocam

1. Duda adiciona curso na segunda, 16:00–19:00. O trabalho vai até 17:00.
2. **Clímax:** o app não salva, descreve o choque e destaca as duas faixas (E01-REQ-10).
3. Duda muda o início para 17:00, ainda no formulário, e adiciona.

### Fluxo 3: saiu o edital novo

1. Na tela inicial, Duda aciona "Editar cadastro" (E01-REQ-14).
2. Muda pesos e inclui uma matéria. A aba mostra "(não salvo)".
3. Aciona "Salvar edital". O app aponta a matéria nova, que está sem tópico.
4. Duda inclui o tópico e salva.
5. **Clímax:** o app responde "Alterações salvas." Duda troca de aba e corrige a data.

Falha: Duda tenta sair antes de salvar. O diálogo oferece "Continuar editando" ou "Sair sem salvar".
