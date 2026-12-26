---
title: 'Pesquisa: Acrescentar ou trocar um edital já cadastrado'
type: codebase
ticket: '2'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital'
commit: '90f97d82efb3e426366516a4c054efa6b22a6a2f'
status: final
created: '2026-12-26'
---

# Pesquisa: Acrescentar ou trocar um edital já cadastrado

Caminhos a partir de `app/`. **Medido** = rodado em 2026-12-26 numa cópia do app fora do repositório, com bancos temporários e um protótipo descartável do casamento e da tela. O resto foi lido no código.

## Recomendação

Sem dependência nova e sem mudar servidor, banco, API nem `api.ts`. O servidor já faz o que a história pede: a segurança depende de a tela mandar os **ids certos**.

1. **`shared/juntar.ts` (novo), puro:** `juntar(antes, lidas, jeito, novaChave)` → `{ edital, base, mesmoNome }` e `diferenca(antes, depois)` → o que entra e sai por nível, nomes das matérias que saem, se algo que sai tem id, se alguma matéria que sai tem id, e se é igual. Os textos do resumo também saem dali. Reusa `chaveNome` (`shared/importar.ts:28`), sem outra comparação. Não pode ficar em `web/src/`: `npm test` só roda `server/` e `shared/` (`package.json`). Declarar ali tipos com a forma de `MateriaT`; receber `novaChave` como parâmetro.
2. **Casar por nome, contar por `chave`.** O item casado leva a mesma `chave`, o `id`, o nome, `pesoTexto`, `peso` e Base. A conta e "igual" comparam chaves, nunca nomes nem ids.
3. **`Importar.tsx`:** recebe o edital em tela, tira uma cópia ao abrir (é o "antes" da conta), guarda a escolha em estado próprio e troca o bloco que cria itens (depois de `lerEdital`, `:66`) por `juntar`.
4. **`App.tsx`:** três mudanças pequenas (armadilhas 2 a 4) e tirar `!edital.length` do botão (`Edital.tsx:143`).
5. **Testes:** regras em `shared/juntar.test.ts`; registros, blocos e sorteio em `server/juntar.test.ts`, com `salvarEdital` de verdade; na tela, só escolha, avisos, foco, "Desfazer" e corridas.

## Código existente

**O que o servidor faz com cada id** (`salvarEdital`, `server/cadastro.ts:238`), numa transação só:

| Item no pedido | Resultado |
| --- | --- |
| Com id que existe, retirado ou não | `UPDATE` de nome, peso, Base, ordem e pai; limpa `retirado_em`. Registros intactos |
| Com id que não existe mais | Inserido com o mesmo id (caso do "Desfazer") |
| Sem id | Item novo, com id acima de todos os já usados desde que o servidor subiu (`marcas`, `:42`). Nunca procura por nome |
| No banco e ausente do pedido | `tirarAusentes` (`:205`): com registro (ou item guardado abaixo, ou bloco feito ou em andamento, no assunto), recebe `retirado_em`; senão, é apagado |
| Id repetido no pedido | 400, nada gravado; na tela, "Não consegui salvar." em toda tentativa |

**O que garante que nenhum registro some**, em três camadas: a procura de vínculos é feita na hora de salvar, no banco, então vale para registro feito em outra aba enquanto a importação estava aberta; `registro_bloco` aponta para assunto e tópico com `RESTRICT` (`server/db/schema.sql`), e as chaves estão ligadas (`db/open.ts:51`); qualquer erro desfaz a transação inteira. Só `bloco_id` muda, para nulo, quando o bloco sai com a matéria. Já coberto em `server/excluir.test.ts` (:105 a :450).

**Então um casamento errado não apaga registro, mas o tira de vista.** O item sai do edital, o registro fica preso ao retirado, e a tela não o traz de volta depois de salvar (D25). O prejuízo prático está no caminho nome → id, e é ali que os testes precisam estar.

**Medido com o protótipo:** todas as linhas de verificação de casamento e contas da história deram o resultado escrito, inclusive "Entram 1 matéria, 2 assuntos e 2 tópicos". Mais 400 pares sorteados de edital e texto, com nomes repetidos e registros com e sem bloco: nenhum registro mudou além de `bloco_id` de bloco apagado; "Acrescentar" nunca tirou nada; nenhum id repetido; montar de novo o mesmo texto não muda nada. 40 matérias com 4.000 assuntos: cerca de 70 ms para juntar e 60 ms para a conta.

**Reaproveitar:** `Assuntos` de `importar.ts` já deduplica o texto, então cada item do edital casa no máximo uma vez. `semPeso`, `textoContagem`, `comNome` (não exportada) e `devolverItem` (`web/src/itens.ts`), que devolve com a mesma chave, então excluir e desfazer na conferência zera a conta. `abrirImportacao` (`App.tsx:326`) já conclui a retirada da linha vazia: medido, um clique de mouse abre a importação, dá "igual" e volta sem a linha. `usarImportado` (`:335`) e a barra com o edital inteiro já servem. O lembrete (`:578`) já segura a tela com texto; falta o teste pedido na nota da história.

**Escolha na tela:** o épico 7 já usa `fieldset` com rádios em `Inicio.tsx`. A regra `.importar label` (`styles.css:576`) põe todo rótulo em bloco e negrito: os rádios precisam de regra própria. Como o foco abre no campo de texto (D212), pôr a escolha entre o campo e "Montar a lista" faz o Tab passar por ela.

**Testes da 8.1 que a história obriga a mudar:** os que afirmam que o botão some com matéria no edital: `e2e/importar.spec.ts:93, 96, 105, 107 e 609`. É regra provisória da D213, trocada pelo E08-REQ-01 desta história; o plano deve autorizar só essas linhas. Medido com o protótipo: dos 92 testes de `importar.spec.ts` e `cadastro.spec.ts`, 89 passam, e os 3 que falham param nessas linhas. Os textos "Encontrei …" (edital vazio) continuam.

## Armadilhas

1. **Tópicos de mesmo nome já vêm de `lerEdital`** (`importar.ts:914`). Com `mesmoNome` verdadeiro, **todos** os tópicos daquela matéria são criados pelo app: descartá-los antes de juntar e só recriá-los no fim, se a matéria pronta não tiver nenhum. Sem isso, "Trocar" por `LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase.` tiraria Concordância e Regência. Em "Trocar", a conta é depois de tirar o que saiu: `1 Crase.` sozinho dá Crase [Crase].
2. **Gravação do primeiro acesso em voo.** Os ids chegam em `dadosRef` pela chave (`App.tsx:176`), não na cópia da importação. Medido, sem conserto: resposta antes de "Usar", a matéria passa do id 1 para o 2, e "Desfazer" fica com o 2, contra o E08-REQ-23. Não duplica, então o teste da história ("uma só de cada") **passaria com o defeito**: conferir também o id. Conserto medido: em `usarImportado`, copiar pela chave os ids de `dadosRef.current` para a lista (`aplicarIds`).
3. **"Salvar edital" em voo, na edição.** `salvarAba` troca o edital da tela pelo salvo quando a resposta chega (`:516`), com **chaves novas**. Medido: salvar, importar e usar antes da resposta faz a importação sumir, com "Alterações salvas." e sem barra; se a resposta chega antes de usar, o item recém-salvo troca de id. Na 8.1 isso não acontecia, porque edital vazio não se salva. Conserto mais simples: `abrirImportacao` espera o salvamento em andamento. Medido: os ids se mantêm, e a importação fica.
4. **"Correção" compara só texto** (`conteudo`, `itens.ts:100`). Medido: excluir "Atributos" e digitar igual dá "entra 1, sai 1", mas "Cancelar" sai sem perguntar. `corrigiu` (`Importar.tsx:130`) deve comparar também as chaves. Não mudar `conteudo` para a barra da importação: ela ignora ids de propósito.
5. **Nome sem letra nem número** dá chave vazia: não pode entrar no índice, senão casaria com qualquer outro.
6. **Avisos da montagem:** a lista de Base só tem matéria nova; o de mesmo nome só aparece se o app criou tópicos depois de juntar.
7. **Renomeado e não salvo:** vale o nome da tela. "Português" salvo e renomeado para "Língua Portuguesa" casa com o texto e mantém o id. O nome no aviso também é o da tela.
8. **Exclusão à espera de "Desfazer":** o item não está em tela, então o texto com o mesmo nome cria um novo, sem histórico (E08-REQ-31, "Já retirado"). Quem quiser os registros cancela e desfaz. Testar com a barra aberta.
9. **Bloco em andamento** (medido): se só o assunto sai, o bloco continua, com "Assunto retirado do edital", e o registro é aceito. Se a matéria sai, o bloco some ao salvar.
10. **Tópico de mesmo nome antigo:** Redes [Redes], trocado por um texto com `1.1 LAN`, perde o tópico "Redes", e os registros dele não passam para LAN. É a D44 e o efeito aceito na D206.
11. **Registros em outra aba:** protegidos ao salvar. O que continua possível é o R4 adiado: a aba antiga tira o que a outra acrescentou, mesmo em "Acrescentar", e devolve o que a outra tirou.

## Cruzamento com o épico 7

- `git merge-tree` de `90f97d8` com `epico/7-cronometro` (`75ad568`): sem conflito. O épico 7 não toca `App.tsx`, `Edital.tsx`, `Importar.tsx`, `itens.ts` nem `ctx.ts`; o plano dele em aberto (7.4) também não.
- Em comum, em regiões diferentes: `styles.css` (ele mexe perto de `.proximo`; manter as regras novas em "Importar o edital") e `cadastro.ts`, `api.ts`, `lembrete.ts`, `e2e/app.ts`, que esta história não precisa editar. `decisao-tecnologia-e-dados.md` e `deferred-work.md` ele também muda: só acrescentar, longe das linhas dele.
- Medido na árvore já juntada, com o protótipo: typecheck sem erro, e os testes de juntar, excluir, cadastro e importar passam no esquema dele.
- Depois do merge, sair a matéria do bloco em andamento apaga também o cronômetro dele (`apagarCronometroDaMateria`). Escrever os testes sem comparar o banco inteiro nem o número do esquema.

## O que a internet diz

A história quase só repete padrões do projeto; pesquisei o que sustenta as escolhas.

- `RESTRICT` recusa na hora, mesmo com a chave adiada, e `CASCADE` apaga os filhos: https://www.sqlite.org/foreignkeys.html. Por isso registro nunca é levado pela exclusão da matéria.
- Sem `AUTOINCREMENT`, id de linha apagada pode ser reusado: https://www.sqlite.org/autoinc.html. O app evita isso com `marcas`, mas só enquanto o servidor está de pé: mais um motivo para não trocar ids à toa.
- NFD só faz decomposição canônica e mantém os caracteres de compatibilidade; NFKC e NFKD "podem remover distinções importantes" e não devem ser aplicadas às cegas: https://unicode.org/reports/tr15/. `chaveNome` usa NFD, então "m²" e "m2" ficam diferentes (medido). Manter.
- Grupo de rádios sempre em `fieldset`, com `legend`: https://www.w3.org/WAI/tutorials/forms/grouping/. O texto de cada opção pode ser ligado ao rádio por `aria-describedby`: https://developer.mozilla.org/docs/Web/Accessibility/ARIA/Reference/Roles/radio_role.

## Não encontrado

Lacunas de produto, para decidir antes da construção. As duas primeiras podem parar o build; nas outras a letra é clara, mas o resultado é ruim.

1. **Matéria sem nome em tela** (existe: matéria sem nome com um assunto dentro, D224). A pergunta e o resumo novo aparecem se ela for a única? Leituras: **A)** sim, conta como matéria, como no botão (D218); **B)** não, é edital vazio. E em "Trocar" ela sai? **A)** sai sem aviso e sem conta (E08-REQ-30 e 34; medido: o resumo diria que nada muda); **B)** fica no fim da lista, porque "nada some sem aviso" (D218); **C)** sai e o app avisa. Falta dizer também se ela "entra" ao ganhar nome na conferência.
2. **Nomes repetidos no edital, em "Trocar".** O segundo "Atos" sai, mesmo com registros, ao colar o próprio edital (medido), e a linha "Colar o próprio edital → Nada muda" deixa de valer. Se for matéria, o aviso diz "Matérias que saem: Direito" com Direito ainda na lista. **A)** vale a letra da D202, e a linha supõe nomes únicos; **B)** o repetido de um item casado fica.
3. **Aviso falso quando só sai tópico.** "Deixam de contar no acerto das matérias" não é verdade: o acerto soma por assunto (`server/ciclo.ts`, `server/entregas.ts`). Medido: tirar Concordância mantém 9 de 12 na matéria; só a barra cai, de 22% para 0%. A D221 e a verificação mandam mostrar a frase. **A)** manter; **B)** frase própria se só saem tópicos; **C)** frase única que valha nos dois casos.
4. **Bloco em andamento da matéria que sai.** O aviso fala dos blocos "inclusive os já feitos"; o em andamento some também e, com o épico 7, o tempo contado. **A)** manter; **B)** citar o em andamento na frase, sempre; **C)** só quando houver um.
5. **Nomes que só diferem por símbolo.** "C", "C++" e "C#" são iguais para `chaveNome` (medido): num texto com os três, só "C" entra, e nada aparece em "Fora" (já na 8.1). Aqui, "C#" no texto herda os registros de "C". **A)** manter a letra da D202; **B)** contar "+" e "#" como parte do nome.
6. **Leituras adiadas na 8.1 ficam mais caras em "Trocar".** Medido: "MÓDULO I – LÍNGUA PORTUGUESA" vai para "Fora", e Língua Portuguesa **sai** do edital (o aviso a mostra); cabeçalho de duas linhas cria "Prefeitura de Paulínia" e leva os assuntos seguintes, então os de mesmo nome da matéria certa saem **só como número** no resumo. **A)** continuam adiadas; **B)** resolver uma ou as duas junto desta história, embora ela diga que a leitura não muda.

Limite já decidido, sem pergunta: o app não diz quais assuntos e tópicos saem, só quantos (D201, D221). Editais novos mudam muito a redação, então esse é o caminho mais provável de perder registros de vista.

Não confirmado: a tela em Firefox, com leitor de tela ou em 375 px com a escolha nova; tempo de salvar um edital de milhares de itens; a tela depois do merge (na árvore juntada rodei typecheck e testes automáticos, não e2e).
