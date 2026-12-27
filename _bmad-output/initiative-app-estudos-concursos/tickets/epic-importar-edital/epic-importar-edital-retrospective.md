---
epic: epic-importar-edital
date: 2026-12-27
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospectiva: Importar o edital colando o texto

> **Segunda revisão, 2026-12-27, no código do commit `758f202`: aceito com itens em aberto.** As correções 8.4 e 8.5 resolveram R1 a R9. Nenhum achado que resta barra o aceite. Veja [Segunda revisão](#segunda-revisão). As outras seções são da primeira revisão, de 2026-12-26, e ficam como registro; onde discordam, vale a segunda.

O épico faz o que promete no caminho principal. Foi recusado por dois defeitos (R1 e R2), ambos em `app/web/src`: trocar o edital em duas partes tira registros de vista sem avisar na última conferência, e a resposta de "Salvar edital" apaga calada o que mudou na tela. Nenhum registro é apagado do banco.

## Segunda revisão

Olhou só a rodada de correção: 8.4 (`fd380a9..815269a`), 8.5 (`be77dbf..758f202`) e D251 a D267. Rodada numa cópia de `758f202`, no Chrome do sistema, com porta própria e bancos temporários. Quem coordena informou, no mesmo commit: 742 de 742 testes, typecheck sem erro e 316 de 316 e2e; não refiz essa suíte.

### Destino de cada achado (segunda revisão)

| # | Destino | Evidência |
| --- | --- | --- |
| R1 | **Resolvido** | "Trocar" uma parte e depois "Acrescentar" a outra, ou "Trocar" duas vezes: mesmos ids, pesos e registros; barra em 100%. A conferência diz "Voltam 1 matéria, 1 assunto e 1 tópico." |
| R2 | **Resolvido** | Peso, matéria nova, nome digitado, exclusão, descartar, troca de aba e "Desfazer" durante o pedido: tudo fica, com "(não salvo)". Também sem segurar a resposta, num edital de 85 matérias |
| R3 | **Resolvido** para a linha em minúsculas | "Conteúdo Programático", "Disciplinas:" e "Todos os cargos" vão para "Fora" |
| R4 | **Resolvido** para o exemplo; veja S1 | "1. Língua Portuguesa:" fica com os dois itens |
| R5 | **Resolvido** só para "Título" (D266) | "Capítulo", "nº" e "Anexo" continuam a abrir matéria falsa, por escolha escrita |
| R6 | **Resolvido** nas dez condições que tirei ou mudei, uma de cada vez | Em cada uma falha ao menos um teste, inclusive nas três da primeira revisão |
| R7 | **Resolvido** | "Reticências" e "Supressão" viram assuntos. Nenhuma palavra perdida em 120 mil textos sorteados |
| R8, R9 | **Resolvidos**; veja S2 | Os dois exemplos são lidos |
| R10 a R16 | Adiados | Estão em `deferred-work.md` |

### Variações de R1 e R2 pela tela

Todas com registros no banco. Em todas, menos nas duas marcadas, ids, pesos, registros e a barra terminaram iguais aos de antes.

- Excluir a matéria e importar o mesmo nome; excluir as duas e colar por partes; excluir um tópico e colar o assunto com e sem subitens.
- Excluir, desfazer, trocar, desfazer e importar: "Nada muda".
- Falha de rede entre as duas partes. Também com o salvamento gravado e a resposta perdida: a matéria já retirada no banco voltou com o id 2 e o registro.
- Matéria nova com a resposta perdida e "Tentar de novo": existe uma vez só.
- "Desfazer" durante o pedido e salvar logo: o id e o registro voltam.
- **Marcada:** excluir, digitar à mão o mesmo nome e importar. Nasce matéria nova, e os registros ficam na antiga. A conferência avisa: "já tinham saído … que saem ao salvar" e "(há outra com esse nome na lista)". Segue a D251.
- **Marcada:** renomear na tela e trocar pelo nome antigo. Nasce matéria nova, com a renomeada em "Matérias que saem". Segue a D251.

Em 30 mil sequências sorteadas na função, importar em duas partes deu o mesmo que importar de uma vez. Tudo que sairia estava em "O que sai", e nenhum resumo disse que tudo continua quando algo saía.

**Segundo clique em salvar perdido ao fechar a página:** reproduzido com a resposta segurada por 300 ms. Ficou gravado o peso do primeiro clique (31), e não o do segundo (32). Sem segurar, gravou 32. Pede dois cliques e fechar a página antes da primeira resposta: cerca de 0,1 s num edital pequeno, até 0,8 s no de 85 matérias. Nenhum registro se perde. Gravidade baixa.

### Achados que restam

Nenhum grave.

| # | Gravidade | Achado | Destino |
| --- | --- | --- | --- |
| S1 | Média | **Matérias numeradas em forma misturada viram uma só.** Se a primeira tem os itens nas linhas de baixo e a segunda tem o conteúdo na mesma linha, a segunda é engolida, sem nada em "Fora". Reproduzir: "1. Língua Portuguesa:", "1. Português: variação.", "2. Crase: uso.", "2. Informática: Redes.". Sai só Língua Portuguesa, com "Crase: uso. 2. Informática: Redes" num assunto. Com "1.1." e "1.2." nos itens, também. Já era assim em `b9ca0a0`. O caso 122 só testa uma matéria, e a D254 não escreve este limite. Com todas na mesma forma, a leitura é certa (`importar.ts`, `lerNumerada`, estilo `nomeEUm`) | adiar |
| S2 | Média | **A D255 devolveu um erro que a 8.3 tinha resolvido.** "1. Língua Portuguesa: Crase.", "2. Conhecimentos Gerais", "1. História: Brasil." e "2. Geografia: Mundo.": História vira assunto de Língua Portuguesa. A D255 diz que, no limite aceito, "nenhuma matéria se perde"; vale para o caso 126, e não para este | adiar, corrigindo a frase da decisão |
| S3 | Média | **Linha partida que recomeça por "Nome: …" desmonta a lista numerada.** "1. Língua Portuguesa: Crase.", "Regência: tipos.", "2. Direito Penal: Crime.": sai a matéria "Regência" com as outras dentro, e a primeira linha vai para "Fora". Anterior à correção | adiar |
| S4 | Baixa | Matéria que acaba em "título", sem ponto e em qualquer caixa, engole as numeradas sem ponto: "1 Língua Portuguesa: gêneros: poema, título", "2 Informática: Redes.", "3 Ética: Valores.". Regressão da 8.5, com o limite escrito na D266 | adiar |
| S5 | Baixa | Uma matéria solta em minúsculas acima de "1. Língua Portuguesa: …" vai para "Fora", à vista: "Pedagogia", "1. Língua Portuguesa: ensino.", "2. Matemática: ensino.". Antes, ela ficava como matéria. Limite escrito na D252 | só observação |
| S6 | Baixa | O segundo clique em salvar se perde ao fechar a página | adiar |

Os textos de S1 a S5 são meus. O plano da 8.5 diz que nenhum dos 12 editais reais tem matéria numerada em minúsculas, então não sei com que frequência ocorrem. Em todos, o erro aparece na conferência antes de gravar.

### Código e decisões

- O código faz o que dizem D251 a D267 no que li e rodei, com uma ressalva: a frase da D255 citada em S2.
- D265 a D267 e o item "01", que nenhuma lente independente tinha lido: li o código e rodei cerca de 60 textos contra `b9ca0a0` e `ec70ef0`. Só S4 e S5 são regressões deles ou da D252, e as duas já estavam escritas como limite. A condição da D267 tem dois testes que falham sem ela. Num sorteio de 20 mil editais numerados bem formados, nenhum que a versão anterior lia certo passou a ser lido errado; ele não traz linha acabada em "título".
- Nenhuma decisão contraria o usuário ou uma invariante. A barra da INV-11 ficou à vista e só mudou ao salvar. D251, D255, D257 e D259 estão marcadas para o usuário revisar.

### `Done when` no código final

Os cinco itens atendem. Refiz pela tela o edital da Receita Federal (15 matérias, 166 assuntos, 713 tópicos), sem pedido a outra origem, com 0 matérias no banco antes de usar e 53 blocos iguais aos do edital posto pela API. O quinto, que falhava em partes, passou em uma e em duas importações, com registros e dias iguais.

### Não verificado na segunda revisão

- Suíte completa, typecheck e a comparação com os 12 editais: números de outros agentes.
- Leitor de tela, Firefox e rede desligada no sistema inteiro.
- Em "Meu ciclo", a mudança durante o pedido (D260, D264): só li o código; os e2e dela passam, segundo quem coordena.
- A tela inicial com o próximo bloco antigo ao sair antes da resposta: adiado da 8.4, não reproduzi.
- Nenhuma lente além da minha leu D265 a D267.

## Epic summary

- **Épico:** [epic-importar-edital.md](epic-importar-edital.md) (épico 8, CAP-8, risco high, sem OKR), revisado no commit `ec70ef0`. Nenhum ticket inacabado; os três estão em `built`.

  | História | Faixa |
  | --- | --- |
  | 8.1 [Colar o texto e montar o edital](tickets/story-colar-o-texto-e-montar-o-edital.md) (medium) | `2c01a7c..03d8a37` |
  | 8.3 [Ler mais formas de edital](tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento.md) (medium) | `03d8a37..b4a4b08` |
  | 8.2 [Acrescentar ou trocar](tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md) (high) | `b4a4b08..ec70ef0` |

- **`tickets.py trace`:** `clean: true`; 37 requisitos cobertos, INV-11 e INV-12 ligadas, três planos ligados, nenhum OKR.
- **Evidência lida:** épico, história 8.2, plano da 8.2, D201 a D250, `importar.ts`, `juntar.ts`, `Importar.tsx`, `Edital.tsx`, `App.tsx`, `itens.ts` e `tocados.ts` inteiros; `api.ts` e `cadastro.ts` em parte. Três revisores independentes leram o diff.
- **Lido só em parte:** planos da 8.1 e da 8.3 (cabeçalho, adiados e registro da revisão) e os testes. **Não lido:** as duas pesquisas e os registros das sessões; por isso não há análise de processo a partir deles.

## Findings

### Corrigir agora

**R1. Trocar o edital em duas partes tira os registros de vista, e a última conferência diz que nada sai.** Gravidade alta.
- Fonte: [`Importar.tsx:53`](../../../../app/web/src/Importar.tsx) (`antes` é o edital em tela), `Importar.tsx:151` (a diferença é contra a tela) e [`juntar.ts:271`](../../../../app/shared/juntar.ts) (texto do resumo).
- Como reproduzir, na edição, com Língua Portuguesa e Direito Administrativo salvos e com registros:
  1. "Trocar" com o texto só de Língua Portuguesa e "Usar este edital".
  2. Sem salvar, "Acrescentar" com o texto de Direito Administrativo e "Usar este edital".
  3. Informar o peso e "Salvar edital".
- Resultado: a segunda conferência diz "Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.", sem aviso. No banco, a matéria 2 fica retirada com o registro, e nasce a matéria 3, igual e vazia. A barra foi de 100% para 44%. Peso, Base e blocos também se perdem. O mesmo ocorre se a segunda importação é "Trocar" com o texto inteiro.
- Com os dois textos colados de uma vez, nada muda e o id continua.
- A tela convida a esse uso: "Pode colar uma parte de cada vez." A D202 e a D220 mandam comparar com a tela, mas nenhuma trata deste caso. O non-goal "trazer de volta item que já saiu" não o cobre: o item ainda não saiu do edital salvo.
- Caminho provável: casar também com os itens salvos que uma importação não salva tirou. No mínimo, avisar pela diferença contra o salvo.

**R2. A resposta de "Salvar edital" apaga o que mudou na tela depois do clique e diz "Alterações salvas."** Gravidade média.
- Fonte: [`App.tsx:561`](../../../../app/web/src/App.tsx) (`trocarSecao` em `salvarAba`).
- Reproduzido segurando a resposta. Somem um peso digitado, uma matéria nova, uma exclusão, "Descartar alterações" e "Desfazer" da importação. A aba fica sem "(não salvo)".
- Também sem segurar a resposta: num edital de 85 matérias, "99" digitado logo depois de salvar voltou a 41. O pedido levou de 695 a 1.426 ms, com a máquina carregada. Com 2 matérias, 76 a 97 ms; com 15 matérias e 713 tópicos, 200 a 332 ms.
- O defeito é anterior (`App.tsx:524` em `a438148`). O épico o piorou: o edital importado deixa o pedido mais lento, e "Desfazer" a importação agora pode ser revertido calado. O pedido de abrir a importação já espera a resposta; o resto da tela, não.
- Caminho provável: se a seção mudou desde o envio, aplicar só os ids e manter "(não salvo)".

**R3. Uma linha solta em minúsculas acima de "1. Língua Portuguesa: …" vira a única matéria.** Gravidade média. É a causa do adiado "Todos os cargos", mais larga do que está escrito na D250.
- Fonte: [`importar.ts:686`](../../../../app/shared/importar.ts).
- Reproduzir: colar "Conteúdo Programático", "1. Língua Portuguesa: Crase." e "2. Informática: Redes. Dados.", uma por linha. Sai uma matéria, "Conteúdo Programático", com as outras duas como assuntos, e nada em "Fora". Igual com "Nível Superior", "Disciplinas" e "Todos os cargos". Em "Trocar", as duas matérias do cadastro saem (à vista).
- É a forma que a história 8.3 veio aceitar, com um título comum em cima.
- Testado numa cópia: não aceitar o título se `comecaMateriasNumeradas(c.proxima) && !autoriza(s)`. Corrige as quatro formas. Pede decisão, porque muda a letra da D205, parte 2(e).

**R4. Regressão da D246: o item 1 de uma matéria numerada pode tomar o lugar dela.** Gravidade média.
- Fonte: `importar.ts:574` (`recomeca`).
- Reproduzir: "1. Língua Portuguesa:", "1. Português: variação." e "2. Crase: uso.". Sai Português e Crase como matérias, e "1. Língua Portuguesa:" fica em "Fora". Antes (`4725d80`), saía Língua Portuguesa com os dois itens.
- Testado numa cópia: não recomeçar logo depois de um título de matéria pendente.

**R5. Regressão da D245: linha quebrada depois de "Título", "Capítulo" ou "nº" cria matéria falsa e engole a seguinte.** Gravidade média.
- Fonte: `importar.ts:676` e `lerNumerada`.
- Reproduzir: "1. Língua Portuguesa: Crase.", "2. Direito Constitucional: direitos fundamentais, organização do Estado, Título", "3 Municípios: competências.", "3. Informática: Redes." e "4. Ética: Valores.". Sai a matéria Municípios, com Informática dentro, e nada em "Fora". Antes, saía certo.
- Testado numa cópia: recusar o número depois do que `REFERENCIA` já conhece.

Com as três mudanças de R3 a R5 juntas na cópia, os 333 testes de `importar.test.ts` passam. Os recortes dos 12 atos não foram comparados.

**R6. Condições das D246 e D247 sem teste, ao contrário do que o plano diz.** Gravidade baixa; corrigir junto com R4 e R5.
- O [plano da 8.3](tickets/story-ler-mais-formas-de-edital-e-manter-a-linha-em-preenchimento-plan.md) (linha 322) afirma que cada condição tem teste que falha sem ela. Conferi três que não têm: tirar `c.segunda` de `tituloNumerado`, trocar `conta = n ?? conta` por `conta = n` e tirar `autoriza(nome)` de `recomeca`. Nos três casos, os 333 testes passam. A lente achou outras quatro, que não refiz.

### Pode esperar

| # | Achado | Fonte | Destino |
| --- | --- | --- | --- |
| R7 | Tópicos ou assuntos com nome só de símbolos somem sem ir para "Fora", contra a D216: "Sinais de pontuação", "...: reticências; supressão." perde a segunda linha inteira. Rodado. Já existia na 8.1 | `importar.ts:1163` e `:1173` | adiar; é a única perda calada achada na leitura |
| R8 | "1. Conhecimentos Específicos" no alto de "1. Língua Portuguesa: …" faz o texto ser recusado; antes da D247 era lido. Rodado | `importar.ts:628` | adiar, com decisão |
| R9 | Item "2. Conhecimentos básicos" entre itens próprios da matéria vira seção, e os itens seguintes vão para "Fora"; antes eram lidos. Rodado | `importar.ts:628` | adiar, com decisão |
| R10 | "Conhecimentos Específicos", "Para todos os cargos." e a lista numerada: texto recusado. A lente mediu que `b9ca0a0` o lia | `importar.ts:1105` | adiar, com decisão |
| R11 | Trocar "Língua Portuguesa" pelo nome antigo, como o aviso pede, pode fazer o texto numerado ser recusado: "1. Comunicação: Crase." e "2. Informática: Redes." não têm nome que autorize. Rodado na leitura | `juntar.ts:285`; D235 e D236 | adiar; mudar o aviso ou a leitura |
| R12 | Gerais e específicos numerados, colados em duas vezes, dão "Conhecimentos Específicos" com as matérias dentro; colados juntos, dão quatro matérias. Rodado | `importar.ts` (`lerEdital`) | adiar; efeito da D236 no uso por partes |
| R13 | Tópico digitado em assunto sem nome some ao salvar, com "Alterações salvas.". Reproduzido na tela. O descarte é anterior ao épico | `api.ts:164` | adiar |
| R14 | Apagar um nome letra por letra deixa a primeira letra ("D"). Reproduzido. Anterior ao épico; na importação, o nome errado deixa de casar | `Edital.tsx:40` | adiar |
| R15 | "Desfazer" a importação não devolve o texto colado. Só leitura | `App.tsx:387` | adiar |
| R16 | "Colar o texto do edital" não dá sinal enquanto espera um salvamento | `App.tsx:362` | adiar; já recusado na revisão da 8.2 |

**Itens adiados nos planos e em [deferred-work.md](../../deferred-work.md):**
- "Todos os cargos": corrigir agora, na forma mais larga do R3.
- O que se digita entre salvar e a resposta: corrigir agora (R2).
- Matéria repetida que fica vazia ao trocar: continua adiada. Reproduzido na função: a primeira "Direito" fica sem assunto, o que saiu aparece no aviso, e "Salvar edital" recusa até o usuário excluí-la. Só ocorre com matérias repetidas no cadastro.
- Os outros sete da D250 e o teste de tempo: continuam adiados. O conteúdo fica à vista.
- Os dois adiados da 8.2 estão só no plano, e não em `deferred-work.md`.

### Só observação

- **Excluir uma matéria e importar outra de mesmo nome antes de salvar** cria matéria nova, sem os registros, e o resumo diz que o que já estava continua. Reproduzido. É a escolha da história 8.2 ("Já retirado") e a exclusão foi do usuário, mas a consequência é a do R1. Com todas as matérias excluídas, nem a pergunta nem "O que sai" aparecem.
- `importar.ts` tem 1.228 linhas; `lerTitulo` e `separarMaterias` guardam mais de dez estados. As regressões R4, R5, R8 e R9 vieram de exceções somadas sem edital real que as pedisse.
- O comentário de `copia` (`api.ts:107`) diz "chaves novas", e ela mantém as chaves. A importação depende disso.
- Não há ciclo novo entre módulos: `juntar.ts` depende de `importar.ts` e `cadastro.ts`, e a tela depende dos três.

### Decisões conferidas

- O código segue as D201 a D250 no que li e rodei, com estas exceções: D216 (R7), D235 (R11), e a D247, que promete "o mesmo que com dois-pontos" (R8). A D246 não previu o título pendente (R4), e a D245 não previu a linha partida em "Título" ou "nº" (R5).
- **Nenhuma contraria decisão do usuário.** O non-goal da iniciativa exclui PDF e IA, não texto colado. A pergunta reservada ao usuário foi respondida pela D201 e está marcada para ele conferir.
- **INV-11:** a barra ficou visível na conferência, nos dois modos. **INV-12:** nada lê resultados do QConcursos.
- Nem a D202 nem a D220 dizem o que ocorre com duas importações seguidas. Falta decisão para o R1.

## Behavior verification

App de verdade, montado de uma cópia de `ec70ef0`, no Chrome do sistema, com porta própria e banco temporário. O Chrome foi impedido de resolver qualquer endereço fora de 127.0.0.1.

| `Done when` | O que vi | Resultado |
| --- | --- | --- |
| Texto real vira árvore corrigível | Conteúdo do edital da Receita Federal (43 mil caracteres): 15 matérias, 166 assuntos e 713 tópicos, 8 linhas em "Fora". Renomeei uma matéria e excluí outra | Atende |
| Nada gravado antes de confirmar | Até "Usar este edital": banco com 0 matérias e nenhum pedido além de `GET`. Na edição, nenhuma gravação até "Salvar edital" | Atende |
| Funciona sem rede | O navegador não alcançou endereço de fora, e a importação funcionou. Nenhum pedido a outra origem. O código da tela tem um só `fetch`, para o servidor local; o servidor não faz pedidos | Atende |
| Ciclo igual ao digitado | O mesmo edital, posto pela API em outro banco: 53 blocos idênticos | Atende |
| Acrescentar ou trocar, vendo antes, sem perder registros | Uma importação: resumo, avisos e nomes certos; registros e dias estudados idênticos depois de salvar; o que saiu com registro ficou guardado. Duas importações antes de salvar: a última conferência não mostra o que sai (R1) | **Não atende no uso em partes** |

- Leitura: num sorteio de 120 mil textos, nenhuma palavra sumiu, mas ele não tinha nomes só de símbolos (R7).
- Uma importação só: em 3 mil sorteios da lente adversarial, `juntar` e `diferenca` não falharam.
- Edital de 145 mil caracteres (Caesb): lista montada em cerca de 1 s. Em 375 px, com "O que sai" aberto, a página não rolou para o lado.
- Testes unitários da leitura, de juntar e os dois do servidor passaram na cópia.

**Não verificado:** suíte completa e e2e do épico (rodados por quem coordena), leitor de tela, Firefox, rede desligada no sistema inteiro (o sistema não permitiu isolar a rede) e a causa do teste de tempo sob carga.

## Previous-retro follow-through

Da [retrospectiva do épico 6](../epic-caderno-de-erros/epic-caderno-de-erros-retrospective.md), a última existente; o épico 7 ainda está em construção.

| Item | Responsável | Resultado |
| --- | --- | --- |
| Responder R2, R3, R4 e conferir a D66 | Usuário | Sem evidência encontrada; seguem em `deferred-work.md` |
| Tratar os adiados do épico 6 | Decisor e construtor | Sem evidência encontrada; este épico só resolveu dois itens, dos épicos 2 e 3 |
| Testar decisão sobre fila com o mesmo caso por vários dias | Decisor | Não se aplica: nenhuma decisão deste épico trata de fila |

## Action items

**Segunda revisão:** 1 a 4 feitos (R10 a R16 conferidos em `deferred-work.md`). Restam, propostos:

- Levar S1, S2, S3, S4 e S6 a `deferred-work.md` e corrigir a frase da D255. Responsável: orquestrador.
- Mostrar ao usuário D251, D255, D257 e D259, marcadas para ele revisar. Responsável: orquestrador.
- Manter os itens 5 e 6, de processo. A correção D265 a D267 repetiu o 5: entrou sem leitura independente antes de fechar o ticket.

**Primeira revisão:** todos propostos; nada foi aplicado.

1. **Decidir e corrigir R1**, com teste de duas importações antes de salvar, e o sorteio de `server/juntar.test.ts` encadeando importações. Responsáveis: decisor e construtor.
2. **Corrigir R2**, com teste de digitação e de "Desfazer" durante o salvamento. Responsável: construtor.
3. **Decidir R3 e corrigir R3, R4 e R5**, com casos no contrato, os testes do R6 e nova comparação com os 12 atos. Responsáveis: decisor e construtor.
4. **Levar R7 a R16 e os dois adiados da 8.2 a `deferred-work.md`.** Responsável: orquestrador.
5. **Processo:** código escrito para corrigir achados de revisão precisa de leitura independente antes de fechar a história. R4, R5, R8 e R9 entraram assim. Responsável: orquestrador.
6. **Processo:** regra nova de leitura só com edital real que a peça. Responsável: decisor.

## Decision records

Nenhum escrito. Proponho um, à espera de aprovação: "casar itens por nome igual dentro do mesmo pai, e contar por chave" (D202 e D226, commit `4d53cc9`). É difícil de reverter depois que ids foram gravados e surpreende quem não conhece o motivo.

## Acceptance verdict

**Segunda revisão: accepted-with-open-items**, por critérios declarados. Os cinco itens de `Done when` estão atendidos, e os dois defeitos que barravam (R1 e R2) não se repetem em nenhuma variação testada. Ficam abertos S1 a S6 e os adiados, todos erros de leitura que o usuário vê e corrige antes de gravar, menos o S6, de janela muito curta. Veredito da máquina; o aceite é do usuário.

**Primeira revisão: rejected**, por critérios declarados. Quatro dos cinco itens de `Done when` estão atendidos. O quinto falha no uso em partes que a própria tela sugere: o usuário salva depois de ler que nada sai, e o app não devolve a ligação com os registros (R1). O R2 soma perda calada do que se digita ou desfaz. Com R1 e R2 corrigidos e testados, o épico pode ser aceito com itens em aberto. R3 a R5 são recomendados na mesma passada, mas não barram.

## Open questions

As duas da primeira revisão foram respondidas por agente, na D251: o item volta com id, peso e Base, também depois de excluído à mão. Falta o usuário confirmar.

- Ao acrescentar a segunda parte, o item que a primeira troca tirou deve voltar com id, peso e Base, ou basta avisar?
- Quem exclui uma matéria e a importa de novo antes de salvar espera recuperar os registros?

## Assumptions

- `epic-importar-edital` foi resolvido pela pasta de mesmo nome. Nenhum ticket pendente.
- Veredito dado pela máquina, sem decisão humana.
- As correções testadas em cópia (R3 a R5) são indício de caminho, não solução revisada.
- Ação, decisão e registro propostos sem consulta ao usuário.
