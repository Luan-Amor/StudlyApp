---
title: 'Pesquisa: Dosar as revisões no dia de estudo'
type: codebase
ticket: '3'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-caderno-de-erros'
commit: '665acaadaa30c62ee2fe7dc31491cab112c7861f'
status: final
created: '2026-12-24'
---

# Pesquisa: Dosar as revisões no dia de estudo

Os caminhos partem de `app/`. O que está marcado "medido" veio de um protótipo descartável, feito fora do repositório sobre este commit: 264 testes, 128 e2e (`caderno`, `ciclo`, `proximo`, `registro`, `lembrete`, `entregas`) e uma simulação de 60 dias por cadastro sorteado, com revisões boas, ruins e curtas. `cadastro` e `barra` e2e não foram rodados.

## Recomendação

Tirar as revisões do tempo do dia **antes** de dividir as faixas, e replanejar quando os pendentes de hoje não forem os que o tempo de hoje comporta. Sem tabela, coluna, migração nem dependência nova.

1. **Conta pura, em `shared/ciclo.ts`.** Reproduz todos os exemplos numéricos do ticket e das tabelas das D49, D51 e D52 (medido):

   ```ts
   function dosarRevisoes(t, vencidas, gastoRev = 0, gastoCiclo = 0): number[] {
     const v = t < 45 ? t : t < 60 ? 30 : Math.floor(t / 2);
     const r = Math.min(v - gastoRev, t - gastoRev - gastoCiclo);
     if (t < PISO_MIN || r < PISO_MIN || !vencidas) return [];
     const k = Math.min(vencidas, Math.max(1, Math.floor(r / 30)));
     const total = Math.min(r, k * BLOCO_MAX);
     return Array.from({ length: k }, (_, i) => Math.floor(total / k) + (i < total % k ? 1 : 0));
   }
   ```

2. **Encaixe no ciclo: uma linha de `montarCiclo`** (`shared/ciclo.ts:291`). Com `t = max(0, T − revisões do dia)`, a parte do ciclo é `sobra(t, dividirDia(t, materias), usado)`. "Revisões do dia" = gasto em revisão + o que ainda cabe hoje. Nos dias futuros, só o gasto (D54; ver a contradição 1). `usado` continua só com o ciclo. `temposDe` e `especificasNaoCabem` seguem com o T inteiro.
3. **`usadosDe` devolve uma terceira parte, `revisao`** (detalhes em "Código existente").
4. **Detectar mudança sem gravar nada.** Em `atualizarCiclo` (`server/ciclo.ts:189`), somar uma condição a `atrasado`: para cada faixa, comparar os primeiros pendentes com `dividirBlocos(parte de hoje)`. Há mudança se um dos que cabem não é de hoje ou tem outra duração, ou se o seguinte ainda é de hoje. **Faltar pendente não é mudança**: tratar a falta como mudança criaria base nova ao abrir.
5. **Uma só leitura das revisões** para o ciclo, a tela inicial e "Meu ciclo": `[...aFazer, ...proximas]` de `lerCaderno` já sai na ordem do E06-REQ-22; tirar a que está em andamento e filtrar por `data <= dia`. A mesma lista serve ao dia de destino da D53, sem reler o banco.
6. **`lerEstado`**: a 1ª de hoje; o bloco do ciclo, se for de hoje; a adiantada, de amanhã até o dia do 1º pendente (ou até a prova, se não houver); o bloco do ciclo. Só adiantar se `data <= hoje`.
7. **`Ciclo`** ganha as revisões de hoje, quantas passam e se há dia de estudo (T ≥ 15) até a prova. Bastam os próximos 7 dias, limitados pela prova.

Resultado medido:

- Sem erros nos registros (25 cadastros × 60 dias), o banco fica **idêntico** ao do código atual: os dias sem revisão não mudam.
- Com erros (2.779 passos conferidos), nunca passou de T nem da metade; nenhuma segunda abertura gravou; a ordem das específicas não mudou; começar e desfazer uma revisão nunca mudou os pendentes.

Alternativas descartadas: gravar no banco a dose usada (exige migração para algo que se calcula); replanejar em toda abertura (grava sempre e pode criar base); subtrair as revisões dentro de `usados` (erra a proporção: T de 120 com 60 de revisão deve dar 24 / 36, e não tirar 60 de uma faixa).

## Código existente

**Distribuição**
- `shared/ciclo.ts:120` `dividirDia`, `:138` `dividirBlocos`, `:239` `sobra`, `:254` `montarCiclo`. O laço de dias é `:282-305`.
- `server/ciclo.ts:122` `planejar` é o único que grava pendentes, e **sempre** faz UPDATE de todos (`:148-157`). "Não gravar" depende de não chamá-lo.
- Com `gerar = false`, `montarCiclo` ainda cria base enquanto houver específica (`shared/ciclo.ts:283-287`). É daí que vêm os "blocos da base a mais" da D32 e da D58: hoje encolhe, as específicas andam um dia, e esse dia pede base.
- Quem chama `planejar`: `gerarCiclo`, `atualizarCiclo`, `refazerCiclo`, `voltarCiclo` e, por eles, `devolverBloco`. Pôr a dose dentro de `planejar` cobre todos.

**Gasto do dia (`usadosDe`, `server/ciclo.ts:96-119`)**. Hoje exclui revisões nas duas metades do UNION. Passa a ser:

| Revisão | O que gasta | Onde ajustar |
| --- | --- | --- |
| Em andamento, ou feita com 10+ novas | `duracao_min`, no `dia` | 1ª metade: tirar o filtro e separar a parte `revisao` |
| Curta (fica `feito`, `server/registro.ts:227`) | `minutos`, no dia de `iniciado_em` | 1ª metade: `NOT EXISTS` registro do bloco com `atividade = 'revisao' AND novas < 10`; a 2ª já a pega |
| Bloco apagado com a matéria | `minutos`, no dia de `iniciado_em` | 2ª metade: `bloco_id IS NULL`, já pronta |

O `NOT EXISTS` precisa do filtro `atividade = 'revisao'`: um bloco do ciclo concluído pode ter sessões parciais antigas.

**Tela inicial (`server/proximo.ts`)**
- `:46` `revisaoDevida` e `:57` usam `REVISAO_MIN` (`shared/proximo.ts:12`), que perde o uso.
- `:110` grava `hoje` como `dia` da revisão: trocar por `estado.dia`, ou a adiantada gasta o dia errado.
- `textoAtividade` e `textoFiltro` (`shared/proximo.ts:80`, `:90`) já dependem da duração. `textoOutroDia` já é usado para qualquer bloco (`web/src/Inicio.tsx:369`). A tela inicial não precisa mudar.

**O que cada ação faz com os pendentes (D58)**

| Ação | Caminho | Resultado medido |
| --- | --- | --- |
| Começar | INSERT com `ordem 0`, `ciclo_id` nulo (`proximo.ts:106`) | Igual: sai de "cabe hoje" e entra em "gasto" com a mesma duração |
| Desfazer | DELETE + `atualizarCiclo` (`proximo.ts:131`) | Igual, 213 de 213 |
| Registrar com 10+ | `feito` + `atualizarCiclo` (`registro.ts:228`) | Igual, menos no caso da contradição 3 |
| Registrar curta | O mesmo caminho | Muda quando o resto de hoje muda; a detecção replaneja |
| Corrigir | `voltarCiclo` com `replanejar = false`, pois o estado é `feito` (`registro.ts:270`) | A detecção devolve os pendentes; às vezes sobra base no fim (D32) |

**"Meu ciclo"**: `web/src/MeuCiclo.tsx:93` agrupa por dia com `Map.groupBy(ciclo.blocos)`; sem bloco hoje não há painel, então o painel só com revisões precisa ser criado. `totais` (`:19`) recebe as revisões. A grade `.blocos li` vira uma coluna até 900 px (`web/src/styles.css:737`), o que serve aos 375 px.

**Import**: `ciclo.ts` → `caderno.ts` → `cadastro.ts` → `ciclo.ts` forma um círculo. Funciona, porque nada é usado na carga dos módulos (medido).

## Testes existentes

Quebram 9 dos 264 (medido). Os ajustes de T e o do banco v2 foram testados no protótipo; os outros são sugestão:

| Teste | Por quê | Ajuste |
| --- | --- | --- |
| `server/caderno.test.ts:255` (dívida primeiro) | Duas revisões no dia, e `reg(b2, HOJE)` gasta 40 min de hoje (sem bloco, D41) | T = 120 resolve a `:263`; a `:273` ainda falha com 120: ver contradição 5 |
| `:332` (curta grava tempo ativo) | Curta de 30 consome a cota de 30 | T = 120 |
| `:391` (refazer o plano mantém o ciclo) | Idem | T = 120. Com 150 ou mais, quebra |
| `:424` (curta deixa a mesma na frente) | Idem | T = 120 |
| `:411` (revisão sem bloco até a prova) | Hoje tem T = 0 e a prova é hoje | Hoje com T = 40; ver contradição 4 |
| `server/ciclo.test.ts:495` (banco v2) | Os registros do cenário têm erro: a revisão encurta o bloco, e a leitura vai de 13 a 10 | Registros do cenário sem erro (10 de 10) |
| `server/ciclo.test.ts:79` e o teste de `GET /api/ciclo` | `deepEqual` do objeto inteiro | Acrescentar os campos novos |
| `server/registro.test.ts:940` (corrigir, 18 cadastros) | Contradição 2; além disso, o contador `comSobra` cai para 9, e o teste exige 10 | Depende da decisão; para o contador, mais sementes |

- `server/caderno.test.ts:276` passa com T = 60 e 120 e **quebra com 150 ou mais**: não trocar o limite do `com()` para 240, como sugere a D51. O melhor valor comum é 120.
- **e2e: nenhum dos 128 quebra**, com os 60 min de `e2e/app.ts:57`. Em `e2e/caderno.spec.ts:102` a revisão continua com 30 min. Em `:149`, a curta leva 1 min, restam 29, e ela volta. Os e2e novos precisam de `app.put('semana', …)` com 120.
- `server/proximo.test.ts:161` (cadastro não concluído) quebra se a leitura das revisões usar `prova` sem conferir `c.concluido`.
- `server/proximo.test.ts:445` conta com um UPDATE de `dia` ao desfazer: não trocar por UPDATE só do que mudou.

## O que a internet diz

Não pesquisado: a história só usa contas e padrões do próprio projeto, e nenhuma dúvida dependia de fonte externa.

## Armadilhas

- **Contradição 1, D54 e o desfazer do ciclo.** Com uma revisão adiantada gasta em amanhã, começar e desfazer um bloco do ciclo redistribui e desconta amanhã: os pendentes ficam diferentes de antes de começar (45 de 76 casos medidos). É o que a D54 manda, mas quebra a promessa de `devolverBloco` (`server/ciclo.ts:259`). Ignorar o gasto de revisão nos dias futuros até eles chegarem zera os casos, sem outro efeito na simulação, mas contraria a letra da D54.
- **Contradição 2, corrigir um bloco normal.** Bloco do ciclo começado ontem e registrado hoje com erro: a revisão vence hoje, o ciclo encolhe e cria base; corrigir devolve tudo, mas a base a mais fica. O E04-REQ-25 exige igualdade nos concluídos, e a D32 só tolera a sobra no parcial; a D58 só fala de corrigir revisão. Raro: 1 de 720 registros do teste.
- **Contradição 3, "com 10 ou mais, tudo igual" (D58).** Falha se a revisão começou ontem, foi registrada hoje e ficou abaixo de 70%: ela vence hoje, e hoje é dosado de novo. É o que o E06-REQ-19 pede; falta a exceção no texto.
- **Contradição 4, D53 e o teste `:411`.** Com T = 0 hoje e a prova hoje, a história 2 oferecia a revisão; agora ela não é oferecida.
- **Contradição 5, D51, "as verificações ficam".** A `:273` compara o ciclo com o de antes da dívida, que agora é maior. Comparar com o 1º bloco lido depois de criar a dívida manteria a igualdade total (não testado).
- Com T = 60 e dívida, sobram 30 min, e a faixa com menos de 50% do peso fica com zero. Se for a das específicas, elas não andam enquanto houver dívida diária. A D49 aceita isso para a base; o caso inverso não aparece nas decisões.
- O tempo da simulação sem erros foi de 11,6 s para 30,4 s, porque o protótipo refaz a leitura do caderno várias vezes por pedido. Ler uma vez e repassar reduz isso.

## Não encontrado

- Lacuna: cadastro concluído com peso faltando. `atualizarCiclo` não roda (`server/ciclo.ts:186`), mas a revisão continua oferecida; o ciclo de hoje não encolhe, e a soma pode passar de T até o peso ser preenchido.
- Não foram prototipados os textos e a tela de "Meu ciclo", nem a rolagem a 375 px.
