---
title: 'Pesquisa: Excluir do edital sem perder registros'
type: codebase
ticket: '1'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco'
commit: '653bf21beb01d232fae8d46b388cc66dd7a9f951'
status: final
created: '2026-12-23'
---

# Pesquisa: Excluir do edital sem perder registros

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa, com banco temporário e um protótipo descartado fora do repositório; o resto foi lido no código ou na fonte citada.

## Recomendação

Coluna `retirado_em TEXT` nas três tabelas do edital (D18), sem dependência nova e sem mudar tela. São quatro arquivos de produção:

1. **`server/db/open.ts` e `schema.sql`:** esquema 5. Três `ALTER TABLE ... ADD COLUMN retirado_em TEXT` em `MIGRACOES[5]` e a mesma coluna, **por último**, em cada `CREATE TABLE`.
2. **`server/cadastro.ts`:**
   - `lerCadastro`: `WHERE retirado_em IS NULL` nas três leituras (linhas 54, 60 e 65). Isso já tira o retirado de faltas, pesos, prioridade e montagem, porque tudo parte de `c.edital`.
   - Os três `UPDATE` por id (252, 262, 272) ganham `retirado_em = NULL`: é todo o "Desfazer".
   - `excluirAusentes` (291–299) dá lugar à sequência abaixo.
3. **`server/ciclo.ts`, `devolverBloco` (218):** ao voltar a pendente, o bloco larga o assunto retirado. A condição `assuntoId === null`, que já existe (224), faz o resto:

   ```sql
   UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL,
     assunto_id = (SELECT id FROM assunto WHERE id = assunto_id AND retirado_em IS NULL)
   WHERE id = ?
   ```
4. **`server/proximo.ts:20`:** `LEFT JOIN assunto a ON a.id = b.assunto_id AND a.retirado_em IS NULL`. A tela já trata nome nulo como "Assunto retirado do edital". Repetir em `ciclo.ts:242` é só defesa.

Sequência em `salvarEdital`, depois de gravar o que veio e antes de `refazerCiclo`, para os ids ausentes:

| Passo | Ação |
| --- | --- |
| 1 | Matéria ausente: `DELETE FROM bloco_planejado WHERE materia_id = ?` (todos os estados) |
| 2 | Assunto ausente: `assunto_id = NULL` só nos blocos `pendente` dele |
| 3 | Tópico: há `registro_bloco.topico_id`? retira; senão, apaga |
| 4 | Assunto: há registro, tópico restante ou bloco restante? retira; senão, apaga |
| 5 | Matéria: há assunto restante? retira; senão, apaga |

"Restante" basta como teste, porque os passos anteriores já apagaram o que podia sair, e o que foi mantido em outro lugar já mudou de pai. Para retirar: `retirado_em = COALESCE(retirado_em, ?)`, com `agoraLocal()`, que mantém a primeira data. `salvarEdital` só recebe `hoje`; um parâmetro final `agora = new Date()`, como em `concluir` (375), permite testar a hora.

**Medido no protótipo:** dos 124 testes atuais, 121 passam; os 3 que falham são os de migração, pelo motivo em "Testes a ajustar". Os 43 e2e passam. Também passaram os casos novos: assunto com registro, desfazer, bloco feito, bloco em andamento com "Desfazer início", matéria com blocos nos três estados, ciclo já terminado, limites faltando e banco v4.

### Abordagens comparadas

| Abordagem | Avaliação |
| --- | --- |
| **`retirado_em` na própria linha** | Recomendada. Mantém id, chaves e `RESTRICT`; desfazer é um `UPDATE`. Custo: filtrar nas leituras, que são poucas |
| Tentar `DELETE` e retirar se der erro de chave | Não serve: bloco feito é `SET NULL`, não dá erro, e o vínculo se perderia |
| Tabela de arquivo, ou nome copiado no registro | Exige recriar a chave de `registro_bloco`; a migração deixaria de só acrescentar |
| Views `*_ativo` | Mais objetos no esquema para trocar três `WHERE` |

## Código existente

- **Falha de hoje, medida:** excluir assunto, matéria ou tópico com registro dá `FOREIGN KEY constraint failed` (1811) e desfaz a transação. Vem do `RESTRICT` de `registro_bloco` (`server/db/schema.sql`), que deve ficar.
- **Gravação:** `server/cadastro.ts:194-304`. As recusas saem antes da transação (227), então peso 0 junto com exclusão não grava nada.
- **Ids:** `marcas` (41) usa `MAX(id)`, e `existe` (231) olha a tabela inteira. Os dois devem continuar **sem** filtro.
- **Ciclo:** `antesDeSalvar` e `refazerCiclo` (`server/ciclo.ts:182-209`) já refazem os pendentes quando muda a lista de assuntos. `materiasDe` (50) soma registros de todos, mas só consulta os assuntos de `c.edital`: o acerto limpo da matéria exclui o retirado sem mudança.
- **Exclusão de matéria:** `ON DELETE CASCADE` apaga os blocos só se a linha da matéria sair. Matéria retirada fica, por isso o passo 1 é explícito. O `SET NULL` de `registro_bloco.bloco_id` cuida do registro.
- **Tela:** `web/src/App.tsx:262-327` guarda o item com os ids, e `mapaIds` (`web/src/api.ts:174`) casa a resposta **por posição**: um retirado na resposta trocaria ids de lugar.

Testes que já cobrem a área: `server/cadastro.test.ts:137` e `:272` (desfazer e reuso de id), `server/ciclo.test.ts:393` (excluir matéria, recusa e falha) e `:737` (trocar assunto), `server/proximo.test.ts:107` e `:326` (assunto do bloco excluído), `e2e/ciclo.spec.ts:238`, `e2e/cadastro.spec.ts:34`.

Reaproveitar nos testes novos: `registrar` e `marcar` (`server/ciclo.test.ts:261-272`), `iniciarEspecifica`, `editar` e `voltar` (`server/proximo.test.ts:69-77`), `noBanco` (`e2e/app.ts`).

### Testes a ajustar

Mudança de esperado, sem afrouxar:

- `retrato` (`server/ciclo.test.ts:72`) faz `SELECT *` antes e depois: com a coluna nova, os testes v1 (74), v2 (488) e v3 (527) falham. O esperado passa a ser a linha antiga mais `retirado_em: null`, como a linha 560 faz com `iniciado_em`.
- `server/ciclo.test.ts:558` tem a versão `4` fixa.
- "Mesmas colunas de um banco novo" (114) só confere `bloco_planejado`: incluir as três tabelas.
- Criar `server/db/schema-v4.fixture.sql` com o `schema.sql` de hoje, **antes** de editá-lo, com a primeira linha no padrão da v3.

## O que a internet diz

SQLite embutido no Node 24.12.0 desta máquina: 3.50.4 (medido).

- `ADD COLUMN` põe a coluna sempre no fim e não mexe no conteúdo da tabela quando não há restrição. Por isso a coluna vai por último no `CREATE TABLE`. https://www.sqlite.org/lang_altertable.html
- O valor padrão não pode ser `CURRENT_TIMESTAMP`; aqui o padrão é nulo. Mesma página.
- `RESTRICT` age na hora, linha a linha, mesmo com chave adiada: apagar primeiro e acertar depois, na mesma transação, não funciona. A decisão vem antes do `DELETE`. https://www.sqlite.org/foreignkeys.html
- `SET NULL` anula a coluna em todas as linhas filhas; índice na chave filha é recomendado, não obrigatório. `registro_bloco.bloco_id` não tem; para um usuário, não justifica criar. Mesma página.
- Num `LEFT JOIN`, a condição no `ON` mantém a linha da esquerda; no `WHERE`, ela some. Com `retirado_em` no `WHERE`, a condição pode esconder o bloco em andamento. https://www.sqlite.org/optoverview.html (lido só pelo resumo da busca)

## Armadilhas

1. **Pendentes antes de `refazerCiclo`.** Com o ciclo terminado, só saem pendentes com `assunto_id` nulo (`server/ciclo.ts:197-200`). Sem o passo 2, a sobra da base fica com o assunto retirado (medido: o teste falha sem ele). Sem os limites, `refazerCiclo` sai logo (193), e só o passo 2 solta o vínculo.
2. **Índice em `retirado_em` no `schema.sql`.** Esse arquivo roda antes das migrações (`open.ts:57-59`); num banco v4 a coluna ainda não existe e a abertura falharia. Não é preciso índice.
3. **`existe` filtrado.** O Desfazer viraria `INSERT` com id já usado.
4. **Retirado que perde o último vínculo.** Depois de "Desfazer início", um assunto sem registro continua guardado até o próximo salvamento do edital, que o apaga (medido). Segue a regra "Item sem registros".
5. **Edital de teste da história.** Com 60 min por dia, o ciclo nasce com um bloco de cada matéria (medido). "Blocos nos três estados" pede blocos inseridos à mão ou outro edital.
6. **Tópico movido.** `registro_bloco.assunto_id` fica no assunto antigo. Por isso o assunto novo pode precisar ser guardado só por causa do tópico (passo 4).
7. **Versão do banco.** Depois do esquema 5, a `main` recusa o arquivo (`open.ts:48`). Usar `STUDLY_DB` temporário em qualquer execução manual.
8. **História 2.** A leitura do bloco em andamento mostra assunto nulo para o retirado, mas o registro precisa do `assunto_id` do banco (D4). Não apagar o vínculo do bloco em andamento.
9. **Documento de decisão.** Mudam juntos: `schema_version` no cabeçalho, "hoje `4`", a tabela do edital, "Tópico com registros não pode ser apagado", "Exclusão" do ciclo e "se o assunto saiu do edital".

## Não encontrado

- **Lacuna de produto: desfazer depois de salvar na edição.** O caso "Excluir Sintaxe, salvar, desfazer e salvar" não existe numa aba só: salvar a aba apaga a barra "Desfazer" (`web/src/App.tsx:220,481`; `EXPERIENCE.md`, Excluir e desfazer), e a história diz que a barra não muda. Depois disso, criar "Sintaxe" de novo dá um item sem histórico. O histórico volta pela tela só em dois caminhos:
  - no primeiro acesso, onde cada mudança já é gravada e a barra continua;
  - numa segunda aba aberta antes da exclusão, com "Desfazer" e "Salvar edital" (medido no protótipo: o edital volta igual e o registro continua).

  Para o e2e, o segundo caminho cumpre o texto sem mudar a tela. Se o usuário deve poder recuperar depois de salvar, isso é decisão do `epico-decisor`.
- `caderno_erro` de assunto sem registro seria apagado em cascata. Nenhum código grava nessa tabela hoje; fica para o épico 6.
