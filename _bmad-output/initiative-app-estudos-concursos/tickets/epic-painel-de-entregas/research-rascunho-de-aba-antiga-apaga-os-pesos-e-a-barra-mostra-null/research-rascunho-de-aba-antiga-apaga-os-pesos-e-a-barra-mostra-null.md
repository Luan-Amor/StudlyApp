---
title: 'Pesquisa: Rascunho de aba antiga apaga os pesos e a barra mostra null%'
type: codebase
ticket: '3'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas'
commit: '4c8db6a12029ec2d36afbf6bf215ad18938364ed'
status: final
created: '2026-12-24'
---

# Pesquisa: Rascunho de aba antiga apaga os pesos e a barra mostra null%

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa em uma cópia fora do repositório, com banco temporário. O resto foi lido no código.

## Recomendação

Sem dependência, rota, campo de resposta nem esquema novos.

1. **Texto único em `shared/cadastro.ts`** (perto de `NAO_SALVOU_UM`, 150): uma constante, por exemplo `JA_CONCLUIDO`. O servidor a devolve em `erros`; a tela a usa para reconhecer a recusa e como título do aviso.
2. **Servidor, `server/cadastro.ts`:** nas três funções, se `modo === 'rascunho'` e `lerCadastro(db).concluido`, devolver 422 com a constante. A posição importa (BUG-04 e BUG-05):
   - `salvarEdital`: depois do `forEach` (243-258), antes de `if (modo === 'aba')` (259). O laço ainda lança `Malformado` para id repetido, que hoje é 400. Os erros de conteúdo juntados em `erros` são ignorados.
   - `salvarProva`: depois de `const data` (339), antes de `dataErro` (342).
   - `salvarSemana`: depois de `lerLimites` (365-366), antes de `faixaErro` (368). `lerLimites` lança 400 se não houver sete posições.
3. **Conta, `shared/entregas.ts:49`:** `porcentoFechado` devolve `number | null`. A primeira linha devolve nulo se `!edital.length` ou se alguma matéria tem `peso === null`, antes dos atalhos de 0 e 100 (52-53). `EditalFechado.porcento` (23) também vira `number | null`. O ternário de `server/entregas.ts:32` já mantém 0 sem conclusão (BUG-20).
4. **Barra, `web/src/Barra.tsx:19`:** `(await api.editalFechado()).porcento ?? 'falha'`. Isso liga `falhou`, e a barra volta com os pesos salvos (BUG-19).
5. **Tela, `web/src/App.tsx`:** um sinal próprio "já concluído", separado de `falhaSalvar`, em estado e em referência. Detalhes abaixo.

### Como a tela distingue a recusa

Hoje a fila perde o motivo: `throw new Error(r.erros.join(' '))` (155, 171, 177), e `Fila.rodar` tem um `catch` sem argumento (`web/src/api.ts:391`). O ponto certo é a função de envio de `App.tsx`, onde `r.erros` ainda é uma lista: se `r.erros.includes(JA_CONCLUIDO)`, ligar o sinal; depois lançar como hoje. `Fila` não muda.

| Opção | Avaliação |
| --- | --- |
| Constante compartilhada, comparada em `erros` (recomendada) | Cumpre BUG-01 e BUG-03 como escritos; segue `shared/`, já usado pelos dois lados |
| Campo a mais (`motivo`) na resposta, ou outro status | Muda `Resultado`, `responder`, `Bruta` e `Resposta`; outro status contraria BUG-01 |
| Derivar o aviso de `fila.falhas` | Não serve: `falhas` se esvazia sozinha (ver Armadilhas) |

### Pontos de `App.tsx`

- `avisos` (611): "já concluído" vem primeiro; "Não consegui salvar." só sem ele. Quadro com `className="gaps" role="alert" tabIndex={-1}` e um `id` para o foco.
- `concluirCadastro` (394): conferir a **referência** em dois lugares: na primeira linha, antes de `adicionarFaixa` e de `faltas` (BUG-11, com ou sem faltas), e logo depois de `await q.ocioso()` (405), antes de `q.falhas.size`. O estado do React estaria velho nesse segundo ponto. Nos dois, `focar('<id>')` e sair.
- `aoMudar` da fila (181): só chamar `setFalhaSalvar` com `modo.current === 'onboarding'`. O mesmo vale para ligar o sinal novo.
- `limparAvisos` (222): também desliga o sinal, no estado e na referência.
- Saída: `limparAvisos()`, `setTocados(new Set())`, `setForm(() => formVazio())` e `void abrir()`. `abrir` (196) já troca dados, `salvo` e `ultimo`, e já leva à tela de falha com "Tentar de novo" (BUG-12 a BUG-14). Sozinho, ele não limpa avisos nem formulário.

**Medido com esse desenho:** `tsc` sem erros; `npm test` com 250 passando (246 atuais, sem mudança, mais 4 provisórios). Todos os arquivos e2e atuais passam, rodados em três lotes. Sem a correção, os provisórios de R1 falham, e os de R2 e R5 passam, exceto o de BUG-16 a BUG-18, que falha como deve.

## Código existente

- **Gravação do primeiro acesso:** `gravar` (`App.tsx:185`) só age no onboarding. Edital e limites gravam ao sair do campo (`Edital.tsx:94`, `Limites.tsx:46`); a data, a cada valor válido, com o foco ainda nela (`Data.tsx:31`). Não há temporizador.
- **Fila** (`api.ts:338`): um pedido por vez; `ocioso()` só resolve com tudo respondido.
- **Aba sem mudança** (BUG-15): `ultimo` (153, 169, 175) evita o envio, e `concluir` já concluído responde 200 (`server/cadastro.ts:402-410`). Nada a mudar.
- **Atomicidade:** as três gravações são síncronas depois de ler o corpo (`server/index.ts:124-129`). Nenhum pedido entra entre a conferência e a transação.
- **Barra depois da recusa:** `/api/cadastro/edital` está em `MUDAM_A_BARRA` (`api.ts:232`), então a barra busca de novo e segue em 37%.
- **Repetição da barra em falha:** o pedido da própria barra não avisa os ouvintes (`api.ts:252`). O nulo não cria laço.
- **Tela com pesos nulos:** medido, a tela inicial, "Minhas entregas" e "Editar cadastro" funcionam; salvar 30 e 10 leva a 25%.
- **Ajudantes de teste:** `com`, `reg`, `editar`, `da`, `ler`, `limitar`, `concluidoEm`, `semTopicos` (`server/entregas.test.ts:39-65`, 194-199); `app`, `api` (`server/cadastro.test.ts:16-41`); `semear`, `noBanco`, `consultar`, `dia` (`e2e/app.ts`); `focar`, `registro` (`e2e/entregas.spec.ts:15`, 130).

### Onde pôr cada teste

| Critério | Arquivo | Como |
| --- | --- | --- |
| BUG-01 a BUG-04 | `server/cadastro.test.ts` | Um teste, as três rotas. "Nada muda": `GET` igual e `total_changes()` igual, como em `entregas.test.ts:322` |
| BUG-05 | `server/cadastro.test.ts`, junto de 258 | Cadastro concluído; incluir id repetido e `limites` com uma posição |
| BUG-06 | Já coberto | `salvarEdital`/`salvarSemana` com `aba` após concluir, em `entregas.test.ts` e nos e2e de edição |
| BUG-07 a BUG-15 | `e2e/cadastro.spec.ts` | Perto de "falha ao salvar" (470) e do teste em duas abas (579) |
| BUG-16 a BUG-18 | `server/entregas.test.ts` | 3 estados de fechamento x 3 mudanças no banco com `com`; um caso por `GET`, perto de 181 |
| BUG-16, BUG-19 | `e2e/barra.spec.ts` | Perto de 143 |
| BUG-20 | `server/entregas.test.ts:174` | Acrescentar o caso sem pesos |
| BUG-21, BUG-22 | `server/entregas.test.ts` | Perto de 106; medido: 37, 60, 45 ou 0; 37, 0, 0; 75 e 37 |
| BUG-23, REQ-13/14 (retirados) e REQ-20 (primeiro registro) | `server/entregas.test.ts` | Perto de 201 e 290; os números do ticket conferem |
| BUG-23, 29 em 100 e "40 min" | `server/entregas.test.ts` | Perto de 306 e 237 |
| BUG-23, REQ-19 (fuso) | `server/entregas.test.ts` | Por `GET`, com relógio e fuso fixos (ver Armadilhas) |
| BUG-23, REQ-13, 14, 16 e 20 na tela | `e2e/entregas.spec.ts` | Falha na troca: rota `**/api/entregas?semana=*` |
| BUG-23, REQ-02 (revisão) | `e2e/barra.spec.ts` | Só o e2e prova o "pré-escolhido". Medido: a1 com 10 e 6 há 2 dias; revisão 10 e 7; 75% |

## O que a internet diz

Não pesquisado: a história repete padrões do projeto, e as dúvidas se resolveram no código e em testes na cópia.

## Armadilhas

- **O aviso não pode depender de `falhas`.** Se o usuário desfaz a mudança, o conteúdo volta a ser igual a `ultimo`, a função de envio retorna sem pedido e `falhas` se esvazia (`api.ts:390`). O aviso sumiria, contra BUG-10.
- **Recusa atrasada depois de sair.** Clicar em "Ir para a tela inicial" com um campo focado dispara o `blur` e mais um rascunho. Se a resposta chega já em "Editar cadastro", `aoMudar` mostraria "Não consegui salvar." ali. Medido: sem a condição de `modo.current`, o teste desse caso falha; com ela, passa. Vale um e2e próprio.
- **Não esperar `ocioso()` na saída:** com o servidor preso, a tela não sairia. A condição acima basta.
- **Fechar a página:** `descarregar` engole erros (`api.ts:379`). Ligar o sinal dentro da função de envio cobre também a volta pelo cache do navegador.
- **Não recarregar o cadastro na recusa:** `abrir` descartaria o digitado (BUG-08).
- **e2e e porta:** `noBanco` e `app.reiniciar` sobem o servidor em outra porta (`e2e/app.ts:29`). Com a aba antiga aberta, concluir por `fetch` e gravar direto com `DatabaseSync` (exemplo: `entregas.spec.ts:137`). Para "servidor fora do ar", usar `page.route` com `abort`.
- **e2e e localizador:** `input[value="A"]` deixa de casar depois do `fill`. Usar `nomeMateria(page).first()`.
- **BUG-11, envio em curso:** reter o `PUT` da semana com `page.route`, clicar em "Concluir cadastro" e só então soltar. Sem reter, seis tentativas também passaram, mas a ordem não fica garantida.
- **"Semana anterior" duas vezes não prova nada sozinho.** O botão calcula a semana pelo que está na tela (`Entregas.tsx:119`). Com a primeira resposta retida, os dois cliques pedem a **mesma** semana (medido), e o teste passa mesmo sem o descarte de `consulta.ts:27`. Para discriminar: voltar uma semana; reter o próximo "Semana anterior"; clicar em "Próxima semana"; soltar. Medido: passa hoje e falha sem o descarte.
- **Registro retido:** segurar **antes** de `r.continue()`. Se o servidor já gravou, o painel abre com o bloco contado e o teste não prova a atualização. Conferir "0 blocos concluídos" antes de soltar.
- **Fuso:** `process.env.TZ = 'America/Sao_Paulo'` e `mock.timers.enable({ apis: ['Date'], now })` funcionam com o servidor no mesmo processo (medido, com 2026-12-28T02:30Z). Simular só `Date`, para não parar os temporizadores do `fetch`, e restaurar os dois no `finally`.
- **Tipos nos testes:** `da(porcento: number)` (`entregas.test.ts:37`) precisa aceitar nulo, se for usado em BUG-16.
- **Tirar todas as matérias no banco:** `retirado_em` preenchido basta, porque `lerCadastro` filtra (55), e evita chaves estrangeiras.

## Não encontrado

- **O caso "duas vezes" da tabela (BUG-23, REQ-20)** não distingue a regra certa da quebrada. A sequência acima mantém a regra pedida e atende BUG-24. É lacuna de teste, não de produto.
- **BUG-15 com cadastro incompleto na aba antiga:** sem mudança nela, mas com faltas locais (como em R1, sem pesos), "Concluir cadastro" mostra "Falta isto para concluir", como hoje. A frase do critério é mais ampla; a tabela de Verification pede só o "cadastro completo", que funciona. Mantive o comportamento atual e não criei requisito.
- **Mudança feita enquanto o próprio "Concluir cadastro" desta aba está em voo:** o rascunho chega depois da conclusão e passa a ser recusado. A tela inicial abre sem aviso, e essa mudança não é salva. A janela é de milissegundos; o ticket não trata o caso. Lido no código, não reproduzido.
