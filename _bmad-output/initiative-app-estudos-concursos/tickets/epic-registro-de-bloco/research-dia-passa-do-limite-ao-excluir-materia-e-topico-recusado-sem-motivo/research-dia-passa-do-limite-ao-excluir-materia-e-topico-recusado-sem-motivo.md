---
title: 'Pesquisa: Dia passa do limite ao excluir matéria e tópico recusado sem motivo'
type: codebase
ticket: '5'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco'
commit: 'a4b812ae3edc3ffb70e071bb0a0e31305f20f990'
status: final
created: '2026-12-23'
---

# Pesquisa: Dia passa do limite ao excluir matéria e tópico recusado sem motivo

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa em cópias fora do repositório, com banco temporário. O resto foi lido no código.

## Recomendação

Duas mudanças de uma linha, sem dependência, rota nem esquema novos.

1. **R1, `server/ciclo.ts:109`:** `HAVING MAX(r.novas) < ? OR r.bloco_id IS NULL`. Os parâmetros não mudam de ordem. Atualizar o comentário das linhas 89-94.
2. **R2, `web/src/Registro.tsx:154`:** `mantemTopico.current ||= topicoSaiu || doServidor.topico !== undefined;`. A condição da linha 261 fica como está. Atualizar o comentário da linha 152.

Por que isso basta em R2: a referência já mantém o campo na tela quando é a tela que percebe a saída do tópico. Com a recusa do servidor também ligando a referência, o campo aparece no mesmo desenho do motivo. `mudar` (174) limpa `doServidor`, mas não a referência. Ela só se perde quando `Registro` sai da tela (salvar, "Voltar", recarregar), que é o que a D43 pede.

Medido com as duas mudanças: `npx tsc --noEmit` sem erros; os e2e provisórios de R2 passam, e falham sem a mudança. No `npm test`, só o teste da D42 falha (197 passam), porque a expectativa dele ainda não foi trocada na cópia.

Alternativas para R2:

| Opção | Avaliação |
| --- | --- |
| Estender a referência (recomendada) | Uma linha, no padrão que já existe ali |
| Trocar a referência por `useState`, ligado em `salvar` | Segue a documentação do React, mas `topicoSaiu` também pode vir das props e pediria efeito ou ajuste durante o desenho. Mais código, mesmo resultado |
| `topicos.length > 1 \|\| doServidor.topico` só na condição da linha 261 | Não cumpre BUG-08 (já registrado nas Notes) |

## Código existente

### Onde mexer

- `server/ciclo.ts:95-118`, `usadosDe`: única função que calcula o tempo usado. Só `planejar` a chama (`:141`), então a mudança vale ao excluir, registrar, corrigir, desfazer e virar o dia.
- `server/excluir.test.ts:279`: expectativa a trocar conforme a D42.
- `web/src/Registro.tsx:152-154`.
- `decisao-tecnologia-e-dados.md:190` (na pasta da iniciativa): exceção da D41 na linha "Concluído (D21)".

### Por que a exclusão chega certa em `usadosDe`

- `server/cadastro.ts:213-214` apaga os blocos da matéria; `bloco_id` fica nulo pela chave (`server/db/schema.sql:125`, `ON DELETE SET NULL`). Só depois `refazerCiclo` replaneja (`cadastro.ts:326-327`), na mesma transação.
- Matéria e assunto com registro nunca são apagados, só marcados com `retirado_em` (`cadastro.ts:218-220`). Por isso os `JOIN` das linhas 106-107 continuam a achar a faixa.
- `shared/ciclo.ts:239-245`, `sobra`: limita cada faixa ao que está livre no dia; sobra negativa ou menor que o piso vira zero.

### Efeitos colaterais de `usadosDe`

| Caso | Efeito |
| --- | --- |
| Concluído com bloco no banco, também com assunto retirado | Nenhum. `bloco_id` não é nulo, e vale a duração planejada. Só a exclusão da matéria apaga bloco feito: os outros `DELETE` são de pendentes (`ciclo.ts:219`, `:225`, `:243`) |
| Parcial cujo bloco foi refeito por qualquer edição | Nenhum. `bloco_id` já fica nulo hoje, e a sessão já entra por ter menos de 10 novas. As duas condições no mesmo `HAVING` não contam a sessão duas vezes |
| Parcial e depois conclusão no mesmo bloco, e a matéria excluída | São duas sessões, com inícios diferentes; as duas contam pelos minutos gravados. Medido: 20 + 30 min descontados |
| Leitura e questões | Os dois registros têm o mesmo início e o mesmo `bloco_id` nulo: um grupo, soma única. Medido: 14 + 28 = 42 |
| Corrigir registro | A sessão sem bloco não se corrige: `corrigir` procura por `bloco_id` (`registro.ts:234`), e o resumo não oferece o botão (`:146`). Corrigir outra sessão depois da exclusão devolve os mesmos blocos de hoje, com conclusão e com parcial (medido) |
| Registros sem `bloco_id` de outros dias | Os de ontem ficam fora por `r.iniciado_em >= ?`. Medido: hoje inteiro livre |
| Dias estudados | Nenhum. `diasEstudados` (`registro.ts:266-277`) lê só `registro_bloco`, sem o bloco |
| Prioridade e acerto limpo | Nenhum. `materiasDe` não usa `usadosDe` |
| Matéria devolvida com o id antigo | O tempo gravado continua descontado, sem contar em dobro. Medido no Edital B: hoje com 37 e 41 min, mais os 42 estudados |
| Bancos já existentes | Nada é replanejado ao atualizar o app. Um dia que já passou do limite só se acerta no próximo replanejamento |

### Valores medidos, sem e com a correção

Pendentes de hoje, em minutos (base + específica), depois da exclusão:

| Caso | Sem | Com |
| --- | --- | --- |
| Edital A, LP e Direito concluídos, Direito excluído | 60 + 23 | 41 + 0 |
| Edital C, gravado em 20 / 30 / 50 / 90 | 60 em todos | 40 / 30 / 0 / 0 |
| Edital B, 42 min de Direito (14 + 28), Direito excluído | 57 + 32 | 57 + 21 |
| Edital B, concluído em 20 min com 42 planejados, só o assunto excluído | 37 + 41 | 37 + 41 |
| Edital B, parcial de 20, só o assunto excluído | 37 + 63 | 37 + 63 |
| Edital B, parcial de 20, matéria excluída | 57 + 43 | 57 + 43 |

BUG-05 e BUG-06 já passam sem a correção: são testes de proteção. Sorteio com 400 cadastros e 573 exclusões: pendentes acima do que restava do dia em 179 casos sem a correção e em nenhum com ela. Registros e dias estudados iguais em todos.

### Testes: forma e o que reaproveitar

**Servidor.** O melhor lugar é `server/registro.test.ts`. Ele já tem `com` (aceita edital e limites, `:46`), `iniciar`, `forcar`, `pedido`, `reg`, `editar`, `semAssunto`, `corr` e um sorteio com semente (`:523`). Falta só um `semMateria`. O `registrar` de `server/excluir.test.ts:77-83` insere direto, com 30 min fixos, e não serve para tempos variados. Gravar pela função real também cobre a divisão entre leitura e questões.

- Um ajudante que some `duracao_min` dos pendentes por faixa e dia cobre toda a tabela.
- `forcar` escolhe o bloco por filtro SQL e aceita o início; serve para Direito, para o bloco de amanhã e para a sessão de ontem.
- Os editais B e C geram só blocos de hoje, então o caso "planejado para amanhã" precisa de outro cadastro. Medido com LP 20 (base), Direito 50 com dois assuntos, Informática 10 e limite de 60: o bloco da base de amanhã, com 15 min planejados e 20 gravados, e LP excluída, deixa 40 hoje e 60 amanhã. Sem a correção, 60 e 60.
- No sorteio, calcular o descontado a partir das tabelas, sem copiar a consulta: planejado dos blocos não pendentes de hoje, mais os minutos das sessões de hoje sem bloco ou com menos de 10 novas.

**Tela.** `e2e/registro.spec.ts` já tem `registrarBloco` (`:693`), `sessoes` (`:24`), `campo`, `botao` e `resumo`. O teste mais próximo é o de `:228`, que simula a outra aba com `app.put('edital', ...)`.

- `app.semear` dá dois tópicos a Sintaxe (`e2e/app.ts:48`). Para R2, retire um pelo `put` antes de abrir a página; mudar só tópicos não refaz o ciclo (`lidoPeloCiclo`, `ciclo.ts:192`).
- Depois de "Corrigir registro", troque o tópico por outro sem id e salve.
- Conferir: texto exato em `#e-registro-topico`, `toBeFocused` no campo, `registros(app)` vazio; escolher "O assunto todo": motivo vazio, campo ainda focado; salvar: `sessoes` com uma linha, `topico_id` igual ao id novo, resumo com 57%.
- Conte os envios com `page.on('request')`: prova que o clique seguinte envia.
- `e2e/registro.spec.ts:123` já cobre um tópico sem recusa. O caso sem nenhum tópico não está coberto na tela.

## O que a internet diz

A história quase só repete padrões do projeto; pesquisei os dois pontos em que o comportamento da plataforma sustenta a correção.

- **React:** a documentação manda não ler nem escrever `ref.current` durante o desenho, salvo na inicialização; o lugar é em eventos ou efeitos (https://react.dev/reference/react/useRef). O projeto usa React 19.3.1 e já faz isso na linha 154. Aqui o valor só passa de falso a verdadeiro e sai do estado e das props, então repetir o desenho dá o mesmo resultado. A linha nova não piora o padrão; trocá-lo seria outra tarefa.
- **SQLite, agrupamento:** "For the purposes of grouping rows, NULL values are considered equal" (https://www.sqlite.org/lang_select.html). É o que junta leitura e questões de uma sessão sem bloco. `r.bloco_id` está no `GROUP BY`, então usá-lo no `HAVING` não depende de linha arbitrária.
- **SQLite, chave estrangeira:** `ON DELETE SET NULL` põe nulo na coluna de todas as linhas que apontavam para a apagada (https://www.sqlite.org/foreignkeys.html).

## Armadilhas

- **BUG-12 não é cumprido pelos testes atuais.** Medido: ignorar os parciais de assunto retirado, ou de matéria retirada, passa nos 198 testes de hoje, com a expectativa antiga da D42. A expectativa nova pega parte disso, mas com sessão concluída. Nos parciais, medido: o caso do assunto excluído pega a primeira alteração, e o da matéria excluída pega as duas.
- **Os casos de BUG-06 e BUG-02 não pegam toda alteração da faixa.** Direito é específica: se a faixa sem bloco virar sempre "específica", eles continuam a passar. Inclua um parcial de matéria da **base**, com outra base no edital. Medido com LP 25 e Raciocínio Lógico 25 (bases), Direito 28 e Informática 28, limite de 120, parcial de 20 min em LP e LP excluída: 17 + 83 com a regra certa, 37 + 63 com a alterada.
- **D42:** até trocar a expectativa, o teste de `excluir.test.ts:263` falha. É o esperado, não um defeito novo.
- **Teste do limite:** o que resta de hoje pode ser menor que o limite menos o descontado (piso de 15 min). No sorteio, use "não passa de", não igualdade.
- **Foco:** `recusar` foca o primeiro campo com `aria-invalid="true"` (`Registro.tsx:166-168`). "Tópico" é o último campo; ele recebe o foco porque a recusa do servidor só vem com os outros válidos.
- **"Voltar" e reabrir:** o campo some, com o tópico antigo ainda escolhido no rascunho, até a próxima recusa. É o aceito na D43; o e2e não deve exigir o campo antes dela.
- **Assunto movido de matéria:** sem bloco, a faixa vem da matéria atual do assunto. Se um pedido pela API mover o assunto e excluir a matéria antiga, o tempo sai da faixa da matéria nova; o total do dia continua certo. Não achei como mover um assunto na tela.

## Não encontrado

- Nenhuma lacuna de produto que impeça a construção: D41 a D43 cobrem o que aparece na tela.
- O sorteio desta pesquisa usou um só dia e limite igual em todos os dias; não cobriu virada do dia nem limites diferentes por dia.
- Não rodei a suíte e2e inteira com as mudanças, só os testes de tópico.
- Os casos de BUG-12 na tabela do ticket não incluem a faixa da base (ver Armadilhas). Incluir o caso é escolha de teste, não requisito novo.
