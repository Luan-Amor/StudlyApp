---
title: 'Pesquisa: Começar o próximo bloco'
type: codebase
ticket: '1'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco'
commit: 'af1c555b28fa77a97f550668bba5cd11dc698632'
status: final
created: '2026-12-23'
---

# Pesquisa: Começar o próximo bloco

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa, com banco temporário ou página de teste; o resto foi lido no código ou na fonte citada.

## Recomendação

Sem dependência nova. Quatro peças:

1. **Banco:** esquema 4, só `ALTER TABLE bloco_planejado ADD COLUMN iniciado_em TEXT`.
2. **Servidor:** arquivo novo `server/proximo.ts` e rotas `GET /api/proximo`, `POST /api/proximo/comecar`, `POST /api/proximo/desfazer`. As três devolvem o mesmo estado; os POST podem trazer um aviso. Tudo dentro de `transacao`, com um só `new Date()` por pedido.
3. **Textos:** função pura em `shared/` para horário, aviso do dia, atividade e filtro, recebendo "agora" como parâmetro. Cobre no `node --test` os casos 14:05, 23:40, 00:10 e 00:30.
4. **Tela:** `Inicio.tsx` busca ao montar (o que já atende "voltar à tela") e usa o mecanismo de virada do dia.

Prioridade do estado: em andamento > faltam limites > prova passada > bloco > nada cabe > nenhum pendente.

**Desfazer** não pode ser só `atualizarCiclo(..., true)`. Na mesma transação:

```ts
// estado = 'pendente', iniciado_em = NULL; depois:
const refazer =
  bloco.assunto_id === null ||                              // assunto saiu do edital
  (bloco.faixa === 'base') !== materia.faixaBase ||         // a matéria trocou de faixa
  tempos.every((t) => !dividirDia(t, materias)[bloco.faixa]); // a faixa não cabe em dia algum
if (refazer) refazerCiclo(db, { lido: null, terminou: false }, c, hoje);
else atualizarCiclo(db, c, hoje, true);
```

`lido: null` força o ramo de `server/ciclo.ts:202`, que apaga os pendentes, gera de novo e termina em `atualizarCiclo`. É a mesma regra da edição, sem código de montagem novo. As duas primeiras condições vêm da história; a terceira evita um ciclo travado e depende do decisor (ver "Não encontrado").

### Abordagens comparadas

| Ponto | Escolha | Alternativa e por que não |
| --- | --- | --- |
| Leitura | Rota `/api/proximo`, que usa `lerCiclo` por dentro | Campo novo em `GET /api/ciclo`: quebra `VAZIO` (`server/ciclo.test.ts:34`) e a contagem de buscas de `e2e/ciclo.spec.ts:290`, e envia o ciclo inteiro |
| Bloco mudou ou outro em andamento | Resposta 200 com o estado e um código de aviso | 409: `pedir` (`web/src/api.ts:239-243`) trata tudo que não é 2xx nem 422 como falha de rede |
| Desfazer | Replanejar, ou refazer nos três casos acima | Sempre refazer: recria ids e pode mudar a sequência sem edição, contra E03-REQ-16 |

## Código existente

### "Desfazer início" depois de uma edição (ponto do refinador)

Como funciona hoje:

- A edição chama `refazerCiclo` (`server/ciclo.ts:190`), que apaga só os pendentes e gera outros. O bloco em andamento entra em `feitos` (`:111`): conta na rotação (`shared/ciclo.ts:193`), no uso do assunto (`:212`) e no tempo do dia (`usadosDe`, `server/ciclo.ts:87`).
- Os novos recebem `ordem` acima da maior não pendente (`:128`). Por isso o bloco desfeito sai primeiro no `ORDER BY ordem, id` (`:108`).
- `planejar` com `gerar = false` mantém matéria, assunto e **faixa** do pendente e só recalcula dia, ordem, duração e leitura (`shared/ciclo.ts:275`). Ele não corrige assunto nulo nem faixa trocada.

Medido em 600 combinações por variante: 4 editais × 5 semanas × 10 situações (sem edição e 9 edições), no mesmo dia e com virada do dia antes ou depois da edição.

| Situação entre Começar e Desfazer | Só `atualizarCiclo(true)` | Com a recomendação |
| --- | --- | --- |
| Nada mudou, mesmo dia | Todas as colunas dos pendentes iguais, inclusive id e ordem (20 de 20) | Igual |
| Só o dia virou | Volta primeiro na faixa, de hoje em diante | Igual |
| Limite, peso, matéria nova ou data da prova | Volta primeiro na faixa, dentro do limite, se a faixa ainda couber | Igual |
| Assunto excluído | **Pendente sem assunto, 60 de 60** | 0 de 60 |
| Matéria trocou de faixa | **Pendente na faixa errada, 60 de 60; ciclo travado em 9** | 0 de 60 |
| A faixa do bloco deixou de caber em qualquer dia | **Volta sem dia, 57 casos** | Sai, como na edição; nenhum ciclo travado |

O caso grave da última linha: base 30 e específica 40, 20 min por dia; o dia vai todo para a específica. Com ela em andamento, o peso dela cai para 10 e só a base cabe. Desfeita, ela fica pendente e sem dia. `terminou` (`server/ciclo.ts:142`) exige zero blocos em aberto no ciclo só da base, então **nenhum ciclo novo é gerado**: estudados os blocos da base, a tela diz "Nenhum outro bloco cabe até a data da prova" até a próxima edição. Medido em 60 dias: 0 ciclos novos sem a terceira condição, 8 com ela. Quando é a base que não cabe, o bloco sem dia não trava nada, mas também não volta à tela.

Comparado com fazer a mesma edição sem ter começado: a quantidade de específicas por matéria foi igual em todos os casos do mesmo dia. Pode mudar a ordem ou sobrar um bloco da base no fim, o que o ciclo já aceita. Nenhuma leitura inicial repetida.

Outros casos lidos ou medidos:

- **Prova vencida e assunto excluído:** `refazerCiclo` não olha a prova, então limpa mesmo assim; com a nova data, não sobrou pendente sem assunto (medido).
- **Prova vencida, caso simples:** `atualizarCiclo` sai cedo (`:164`) e o bloco volta com o dia velho. Está certo: a tela pede a data, e `salvarProva` replaneja (`server/cadastro.ts:324`).
- **Faltam limites:** `pronto` é falso e nada é replanejado; salvar os limites refaz tudo.
- **Matéria excluída:** o bloco some por `ON DELETE CASCADE`; Desfazer só devolve o estado atual.

### O que tocar e o que reaproveitar

- `server/db/open.ts:7,13`: versão 4 e `MIGRACOES[4]`. `server/db/schema.sql:88`: coluna **por último**, depois de `ciclo_id`, porque `ciclo.test.ts:113` compara a ordem das colunas de banco novo e migrado.
- Congelar o esquema atual em `schema-v3.fixture.sql` antes de mudar, como v1 e v2. Modelo de teste de migração: `ciclo.test.ts:487`.
- `server/index.ts:132` (`cicloEmDia`) é o modelo de rota: põe em dia e lê na mesma transação. `transacao` não aninha (`open.ts:69`).
- `server/cadastro.ts:32`: `agoraLocal` já escreve `AAAA-MM-DDTHH:MM:SS`, mas é privado. `cadastro.ts` importa `ciclo.ts`; usar de `ciclo.ts` criaria ciclo de importação. Levar para `shared/cadastro.ts`, ao lado de `hojeLocal` (`:304`).
- `server/ciclo.ts:210`: `lerCiclo` já dá `blocos[0]` como primeiro pendente com dia, com nomes e questões. Ele pode trazer blocos com limites faltando: aplicar a prioridade antes.
- `temposDe` e `comPeso` (`server/ciclo.ts:29-30`) são privados; `dividirDia` já é exportada. Pôr a conferência do Desfazer em `ciclo.ts` evita exportar os dois.
- `web/src/MeuCiclo.tsx:10`: `tituloDia` já produz "quinta-feira, 24 de dezembro" (medido em Node 24 e Chrome).
- `web/src/App.tsx:101-119`: `virarDia` só vale para a vista `ciclo`. `App.tsx:562` monta `Inicio`.
- `web/src/styles.css:574`: `.home` é da tela provisória. `.panel`, `.btn.pri`, `.link` e `.note` já existem.
- `decisao-tecnologia-e-dados.md`: `schema_version`, "hoje `3`" e a tabela de `bloco_planejado` mudam junto.

### Testes que cobrem a área

- Base verde neste commit: `npm test` 87 de 87; `npm run typecheck` sem erro. Os e2e não foram rodados.
- Trocam "Tela inicial" por "Próximo bloco": `e2e/cadastro.spec.ts:318,325,328,447,464` e `e2e/ciclo.spec.ts:83,102`. A linha `ciclo.spec.ts:84` procura `.home` e também muda.
- Auxiliares prontos: `concluido`, `marcar`, `tudo`, `maisDias` (`server/ciclo.test.ts:250-264`); `noBanco` (`e2e/ciclo.spec.ts:199`); falha de rede com `page.route` (`:186`).

## O que a internet diz

- **Coluna nova:** `ADD COLUMN` sem restrição não altera o conteúdo da tabela; com `CHECK`, as linhas antigas são testadas e o comando falha se alguma não passar (desde 3.37.0). Confirma D7. Este Node traz SQLite 3.50.4. https://www.sqlite.org/lang_altertable.html
- **Relógio no Playwright 1.66:** `setFixedTime` fixa `Date.now()` e deixa os timers correndo; `install` tem de vir antes de qualquer outra chamada do relógio; `fastForward` dispara uma vez os timers vencidos. https://playwright.dev/docs/clock — Medido: `install` às 23:59:30 e `fastForward(60000)` disparou o `setInterval` de 60 s já no dia seguinte.
- **Busca em efeito (React 19):** respostas podem chegar fora de ordem; a documentação usa uma marca `ignore` na limpeza do efeito. https://react.dev/reference/react/useEffect — O app roda em `StrictMode` (`web/src/main.tsx`), então em desenvolvimento a busca ao montar ocorre duas vezes.
- **Clique duplo:** em `click`, `UIEvent.detail` é a contagem de cliques. https://developer.mozilla.org/en-US/docs/Web/API/UIEvent/detail
- **Avisos lidos por leitor de tela:** a região deve existir antes de o texto mudar; `role="alert"` costuma ser lido mesmo quando inserido já com texto. https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- **Botão desabilitado e foco:** há relato no Firefox de que desabilitar o botão focado tira o foco dele. https://bugzilla.mozilla.org/show_bug.cgi?id=1927727 — No Chrome, medido: o foco continua no botão e segue lá ao reabilitar.

## Armadilhas

1. **Clique duplo desfaz o início.** O servidor local responde em poucos ms. Se "Desfazer início" surgir no lugar de "Começar", o segundo clique cai nele. Medido no Chrome com cliques a 120 ms: o novo botão recebeu `detail = 2`. Ignorar em Desfazer o clique com `detail > 1`. O teste precisa de dois cliques com intervalo; `dblclick()` pode ser rápido demais para mostrar o defeito.
2. **Foco depois da troca:** o botão focado sai da tela. Levar o foco ao `h1`, não a "Desfazer início": Enter mantido pressionado o acionaria.
3. **"Às 00:30, sem o fim":** `virarDia` só age quando a data muda. A tela precisa redesenhar a cada minuto, sem buscar.
4. **Hora do navegador e do servidor:** `page.clock` só muda o navegador. No e2e de "Começou ontem", gravar `iniciado_em` de ontem no banco e levar o relógio de ontem para hoje.
5. **Respostas fora de ordem:** uma busca por virada do dia iniciada antes de Começar pode chegar depois e repor o bloco pendente. Aceitar só a resposta do pedido mais novo.
6. **Meia-noite no servidor:** calcular `hoje` e `iniciado_em` do mesmo `Date`.
7. **Desfazer com início nulo:** comparar com `IS ?`; em SQL, `= NULL` nunca é verdadeiro. O id é reaproveitado (sem `AUTOINCREMENT`), por isso a conferência usa id e início.
8. **Repetir Começar:** comparar primeiro com o bloco em andamento (igual = sucesso, sem gravar) e só depois com o próximo. Sem isso, a repetição vira aviso de "outro".
9. **Começar não deve chamar `planejar`:** só muda estado e hora. `atualizarCiclo` roda antes, para pôr em dia.
10. **Índice em `iniciado_em` no `schema.sql`:** o arquivo roda antes das migrações (`open.ts:56-58`) e falharia em banco antigo. A história não precisa de índice.

## Não encontrado

- **Lacuna de produto, para o decisor:** o que fazer ao desfazer um bloco cuja faixa não cabe mais em dia algum. E03-REQ-16 manda voltar "como primeiro da sua faixa, com dia recalculado", mas não há dia possível. Recomendado: refazer os pendentes como numa edição; o bloco sai e o ciclo segue.
- **Lacuna menor:** E03-REQ-16 não cita mudança de peso, matéria nova ou data da prova. O replanejamento simples devolve o bloco como primeiro da faixa, coerente com D9; vale um teste.
- Não medido: Desfazer com blocos já feitos no mesmo ciclo, que só passam a existir no épico 4, e o comportamento em Firefox e Safari.
- Não achei documentação oficial sobre o valor de `detail` no clique por teclado; o MDN não trata disso.
