---
title: 'Pesquisa: Corrigir o registro recém-salvo'
type: codebase
ticket: '3'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco'
commit: 'da7cf3a2c0f074bd229a46af44eab69fdb3f8bf3'
status: final
created: '2026-12-23'
---

# Pesquisa: Corrigir o registro recém-salvo

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa com um protótipo de `corrigir` numa cópia fora do repositório, banco em memória e cadastros sorteados. O protótipo cobre só o servidor; a tela foi lida no código, não rodada.

## Recomendação

Uma ação nova, `POST /api/proximo/corrigir`, ao lado de Começar, Desfazer e Registrar. Sem dependência nova.

**1. De onde vêm os dados do botão (ponto aberto na D30).** São dois grupos:

- **O plano de antes (duração, leitura, dia) vem da aba.** No parcial, o servidor sobrescreve os três (`server/registro.ts:170-171`, `server/ciclo.ts:147-154`), e nada no banco os guarda. Mas a aba sempre os teve: só recebe resumo quem enviou o registro, e quem enviou mostrava o bloco em andamento. Enquanto ele está em andamento, o plano não muda: `planejar` só altera pendentes. Basta:
  - pôr `dia` no estado `andamento` (`server/proximo.ts:21-38` lê duração e leitura, mas não o dia);
  - guardar `plano: { duracao, leitura, dia }` em `Enviado` (`web/src/Registro.tsx:32-36`), junto do pedido, antes do envio.
  - Isso cobre resposta normal, pedido repetido, conferência da D30, recarga e registro feito por outra aba com o mesmo início.
- **Os valores do formulário vêm do servidor.** No repetido com "Vale o primeiro registro", o que a aba enviou não é o que foi gravado. `Sessao` já tem tudo (`server/registro.ts:37-47`), mas `Resumo` não leva tempo, começo nem tópico (`shared/registro.ts:186-199`). Acrescentar a `Resumo` um campo opcional, por exemplo `corrigir?: { id, iniciadoEm, tempo, comeco, topico }`. Ausente = sem botão.

`corrigir` só vem preenchido se o pedido tinha `iniciadoEm` e a sessão ainda tem `bloco_id`. Parcial que não voltou ao ciclo perde o vínculo, porque `refazerCiclo` apaga os pendentes (`server/ciclo.ts:221`) e a chave é `ON DELETE SET NULL` (`server/db/schema.sql:122`).

**2. No servidor, numa só `transacao`:**

| Passo | Ação |
| --- | --- |
| 1 | Corpo `{ id, iniciadoEm, plano }`. Conferir a forma: inteiros, `duracao` > 0, `leitura` de 0 a `duracao`, `dia` válido ou nulo. Senão, 400 |
| 2 | Bloco já em andamento com esse id e início: devolver o estado, sem aviso |
| 3 | Outro em andamento, bloco inexistente, sessão não achada por `bloco_id` **igual** e início, ou sessão sem o maior `registro_bloco.id`: aviso novo em `AvisoProximo`, nada gravado |
| 4 | Apagar os registros da sessão; bloco em andamento com o mesmo início. Se estava pendente, repor o plano |
| 5 | Se há `ciclo.registro_ate` maior ou igual ao menor id da sessão: retirar esse ciclo e devolver os pendentes ao anterior (item 3 abaixo) |
| 6 | Senão, `atualizarCiclo`, com `replanejar` só no parcial |

**3. Voltar o ciclo: guardar onde ele começou, em vez de refazer.** Só refazer os pendentes, como a D17 descreve, não deixa os blocos iguais quando sobrou bloco da base (medido abaixo). A saída menor que ficou exata foi uma coluna `ciclo.bloco_ate`, irmã de `registro_ate`: o maior `bloco_planejado.id` quando o ciclo foi gerado. Corrigir apaga os pendentes de id maior, devolve os outros ao ciclo anterior e chama `planejar` sem gerar. É o esquema 6: uma linha em `MIGRACOES` e uma em `gerarCiclo` (`server/ciclo.ts:166`). `refazerCiclo` zera a coluna ao apagar os pendentes; com 0 (também em ciclo migrado), refaz-se como na D17, com `gerar` só fora do ciclo só de base.

A troca da D17 depende do `epico-decisor` (pergunta 1).

**4. Na tela (`web/src/Inicio.tsx`):**

- O rascunho corrigido, com `aberto: true`, vai para `sessionStorage` e para o estado **antes** do envio. O registro é apagado na hora; se a resposta se perder e a página recarregar, só o rascunho tem os valores. Não gravar se outro bloco está em andamento: apagaria o que foi digitado nele.
- Resposta com o bloco do resumo em andamento, em qualquer pedido: tirar o resumo.
- Foco em "Questões feitas", como em `abrirRegistro` (linhas 184-192). Falha: foco no botão, como em `agir`.

## Código existente

- **Pronto para reusar:** `transacao`, `emAndamento`, `lerEstado`, `atualizarCiclo`, `planejar` (hoje interno a `ciclo.ts`), `ACOES` e `rotaProximo` (`server/index.ts:143-165`), `pedirProximo` (`web/src/api.ts:255`), `agir` e `pedir` (`Inicio.tsx:97-177`).
- **Bloco concluído** mantém plano e `iniciado_em` (`server/registro.ts:166`): corrigir muda só o estado.
- **`registro_ate`** (`server/ciclo.ts:167`) diz se um ciclo viu a sessão. É melhor que comparar com o `ciclo_id` do bloco: uma edição pode gerar o ciclo seguinte com um bloco da base ainda em andamento, e esse ciclo não veio do registro.
- **Formulário:** `Registro` já aceita rascunho preenchido, inclusive tempo fixo e tópico que saiu do edital (`Registro.tsx:135-146`).
- **Testes que cobrem a área:** `server/registro.test.ts` (auxiliares `com`, `iniciar`, `pedido`, `reg`, `banco` e `sorteio`; falha por `TRIGGER` na linha 461), `server/proximo.test.ts:274` (todas as colunas iguais), `e2e/registro.spec.ts` (`perderResposta`, `emCurso`, abas com `context`). Com `bloco_ate`, os 122 testes de registro, ciclo, próximo, cadastro e exclusão passaram no protótipo.
- **Migração:** cada versão tem um banco de exemplo em `server/db/schema-vN.fixture.sql`, usado em `server/ciclo.test.ts:535-605`. Falta o `v5` se o esquema for a 6.
- **Documento a mudar junto:** `decisao-tecnologia-e-dados.md` (versão do esquema, tabela `ciclo`, registro de fim de bloco).

### Medido: voltar o ciclo

200 cadastros, 40 registros cada, com parciais e virada de dia. Compara todos os blocos antes de salvar e depois de corrigir, nos casos em que o registro gerou outro ciclo:

| Forma | Casos | Blocos diferentes | Registro de outra sessão perdeu `bloco_id` |
| --- | --- | --- | --- |
| Refazer (D17) | 1087 | 75, dos quais 62 com sobra da base | 28 |
| `bloco_ate` | 1078 | 0, com ids iguais | 0 |

- A sobra da base existe quando parciais ou atrasos empurram blocos. Refazer dá só a dose de cada dia enquanto há específica, então a sobra some.
- Os outros 13 são de ciclo só da base: refazer gera dias que não existiam. Sem gerar nesse caso, eles somem; os 62 com sobra (de 98) continuam.
- Sem parcial nem virada de dia não há sobra. Isso pode explicar os "6 de 6" da D17, cujos cadastros não estão descritos.
- Registro no meio do ciclo: 4258 casos, nenhuma diferença.
- Parcial: em 1208 de 1208, o bloco voltou igual em duração, leitura, dia e início.
- Corrigir e desfazer o início: ciclo igual ao de antes de começar em 1853 de 1853 concluídos no meio e em 539 de 539 com ciclo novo. No parcial, 31 de 1208 diferem.

## O que a internet diz

- Sem `AUTOINCREMENT`, o SQLite usa o maior id da tabela mais 1, e ids apagados podem voltar: https://www.sqlite.org/autoinc.html. O registro salvo de novo pode receber o id do apagado; por isso todo ciclo que viu a sessão precisa sair, senão `registro_ate` contaria o registro novo.
- Chave sem ação definida recusa apagar a linha referida; `SET NULL` só solta o vínculo: https://www.sqlite.org/foreignkeys.html. `bloco_planejado.ciclo_id` não tem ação (`schema.sql:111`): mover ou apagar os blocos vem antes de apagar o ciclo.
- `role="status"` tem `aria-atomic` verdadeiro: qualquer mudança relê a região toda: https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role. O anúncio diz o texto de um botão, mas não que é botão: https://www.sarasoueidan.com/blog/accessible-notifications-with-aria-live-regions-part-2/. Hoje o painel do resumo inteiro está dentro da região (`Inicio.tsx:366-375`). Deixar o texto nela e pôr o botão no mesmo painel, fora dela; a região precisa continuar sempre na página.

O resto repete padrões do projeto e não foi pesquisado fora.

## Armadilhas

- Procurar a sessão com `bloco_id IS NULL`, como `buscarSessao` faz (`server/registro.ts:69`), não serve aqui: o id do bloco pode ser de outro.
- `pedir` descarta do estado o rascunho que não é do bloco em andamento e só limpa o resumo em Começar (`Inicio.tsx:124-130`): as duas regras precisam conhecer a correção.
- Duas abas podem ter o resumo da mesma sessão. Se uma corrige e salva de novo, a outra tem valores velhos, e a sessão, com mesmo início, ainda é a última. Devolver em `corrigir` os valores lidos antes de apagar, e preencher com eles.
- Com 1 min no total, a leitura não é gravada; o formulário volta em "Direto nas questões". O e2e começa com tempo 1: informe um tempo maior no caso com leitura.
- Tempo volta em minutos ("1h10" vira "70"), e campo vazio que valeu 0 volta "0": são os valores gravados.
- Assunto com um só tópico grava o id dele; o rascunho com esse id funciona e o campo continua oculto.
- Segundo clique de um clique duplo: o resumo some e a tela sobe. Usar a guarda `e.detail > 1`.
- `Enviado` guardado por versão anterior não tem `plano`: no parcial, sem botão.

## Não encontrado

**Verification:** todas as linhas são possíveis com o app real, menos uma, que depende da pergunta 1: "Registrar a última específica… blocos iguais aos de antes" falha com a D17 ao pé da letra se houver sobra da base. "Clique duplo; pedido repetido" e "exclui a matéria" funcionam; o segundo exige duas matérias no cadastro, porque o edital não fica vazio.

**Perguntas para o `epico-decisor`:**

1. **Voltar o ciclo.** A história manda "refazer os pendentes" (D17) e também exige "blocos iguais aos de antes" e registros de outras sessões intactos. Com sobra da base, os dois não cabem juntos. (a) Guardar `ciclo.bloco_ate`, esquema 6, e devolver os blocos exatos — recomendado; ou (b) manter a D17 e aceitar que a sobra some e que registros parciais dela percam o `bloco_id`, ajustando a Verification.
2. **Parcial que empurrou o bloco para outro dia.** O ciclo pode ganhar um bloco da base no fim da sequência, e corrigir não o tira (31 de 1208). A história só pede duração, leitura, dia e minutos, mas o E04-REQ-25 do épico diz "o ciclo ao estado de antes". Aceitar? Recomendado: sim; o bloco a mais segue o rodízio.

**Consequências do texto atual, sem pergunta:** depois de um parcial, qualquer edição que o ciclo leia (peso, limites, assuntos) recria os pendentes, e a correção é recusada com "O ciclo mudou…"; depois de um concluído, ela continua valendo. Com o resumo acima de outro bloco já em andamento (D30), o botão aparece e sempre recebe esse aviso.

Não medido: a tela, os e2e e a leitura por leitor de tela.
