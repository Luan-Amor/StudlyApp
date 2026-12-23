---
title: 'Pesquisa: Duração quebra em duas linhas no próximo bloco'
type: codebase
ticket: '2'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-proximo-bloco'
commit: 'f461fa8262ce376c0c4c34f37f04d6bdde15f5a7'
status: final
created: '2026-12-23'
---

# Pesquisa: Duração quebra em duas linhas no próximo bloco

Caminhos a partir de `app/`. "Medido" = rodado em uma cópia fora do repositório, com banco temporário e o Chrome do sistema.

## Recomendação

1. **CSS** (`web/src/styles.css`, junto de `.proximo`, linha 584): duas declarações, sem mexer em `Inicio.tsx`.

   ```css
   .proximo {
     padding: 18px;
     max-width: 720px;
     overflow-wrap: anywhere;
   }
   .proximo .topo .num {
     flex: none;
   }
   ```

2. **E2e:** um teste por caso (A a D) em `e2e/proximo.spec.ts`, com um auxiliar que mede linhas e sobras.
3. **Servidor:** quatro testes em `server/proximo.test.ts`, com `conferirVolta` recebendo a linha de antes de desfazer.

Medido com tudo isso junto: `npm test` 124 de 124 e `npm run test:e2e` 43 de 43. Sem o CSS, os quatro casos de tela falham. Com cada regra do servidor alterada, falha só o teste dela.

## Código existente

### CSS: alternativas medidas nos casos A a D, em 1280 e 375 px

| Regra | Resultado |
| --- | --- |
| Só `.num { flex: none; white-space: nowrap }` | Duração certa; C e D ainda passam da borda, e C piora |
| `overflow-wrap: anywhere` + `.num { flex: none }` | **Tudo certo** |
| Igual, mais `white-space: nowrap` | Mesmo resultado; redundante |
| `overflow-wrap: anywhere` + `.num { white-space: nowrap }`, sem `flex` | Mesmo resultado; também serve |
| `overflow-wrap: break-word` + `.num { flex: none }` | C ainda passa da borda |
| Igual, mais `h2 { min-width: 0 }` | Tudo certo, com uma regra a mais |

### Outros usos de `.topo` e `.num`

O seletor `.proximo .topo .num` só alcança a duração (`Inicio.tsx:231`). Ficam de fora:

- `.topo` do cabeçalho e dos links (`Inicio.tsx:203`, `:207`) e `.dia .topo` de "Meu ciclo" (`MeuCiclo.tsx:114`), que tem `flex-wrap` próprio (`styles.css:529`).
- `.num` em `dd` e na hora de início (`Inicio.tsx:181`, `:236`, `:238`), que são textos longos e precisam continuar quebrando. Por isso, **não** ponha `nowrap` nem `flex: none` em `.num` ou `.topo` globais.

`overflow-wrap` é herdado: vale para título, assunto, atividade, filtro, hora e botões do painel. Só age em palavra que não cabe na linha. "Meu ciclo" não muda e está fora do ticket.

### E2e

- Encaixe: fim de `e2e/proximo.spec.ts`, usando `painel`, `botao` e `titulo` (linhas 7 a 9). Nenhum teste atual muda a largura da janela.
- Preparo: `app.semear({ concluir: true })` e depois `app.put('edital', …)` com a matéria do caso (`e2e/app.ts:32`, `:40`). O ciclo é refeito e o bloco sai com o nome novo. Não precisa mudar `semear`.
- Medida, em um só `evaluate`:

  ```ts
  /** Linhas da duração e quanto o conteúdo passa da largura visível do painel e da página. */
  const medir = (p: Page) =>
    painel(p).evaluate((el) => {
      const texto = document.createRange();
      texto.selectNodeContents(el.querySelector('.topo .num')!);
      const pagina = document.documentElement;
      return {
        linhas: texto.getClientRects().length,
        painel: el.scrollWidth - el.clientWidth,
        pagina: pagina.scrollWidth - pagina.clientWidth,
      };
    });
  ```

- Para cada largura: `page.setViewportSize`, conferir o título com `toHaveText` e o assunto com `getByText(…, { exact: true })` (BUG-03), e então `expect.soft(await medir(page), '375 px').toEqual({ linhas: 1, painel: 0, pagina: 0 })`. Repetir após "Começar" cobre o bloco em andamento.
- Estável: 20 de 20 em cinco repetições. Sem `waitForTimeout`, sem comparar altura em pixels e sem imagem de referência.

### Testes do servidor

Todos entram em `server/proximo.test.ts`, que já tem `concluido`, `iniciarEspecifica`, `iniciar`, `editar`, `peso` e `em`. Nenhum precisa de auxiliar novo; BUG-05 e BUG-06 dividem um edital de quatro matérias.

| Teste | Perto de | Montagem |
| --- | --- | --- |
| BUG-05 | linha 305 | `concluido(QUATRO)`; `iniciarEspecifica` pega X; `editar` põe só X com `faixaBase: true`; `voltar`; comparar faixas como nas linhas 315 a 321 |
| BUG-06 | linha 286 | `concluido(QUATRO, [60, 60, 60, 60, 60, 60, 0])` (índice 6 = sábado); `iniciarEspecifica`; `editar(db, peso('Y', 60))`; `voltar`; `conferirVolta` |
| BUG-07 | linha 326 | Base 40, Específica 30, 20 min; `iniciar` já pega a base; `peso('Base', 10)`; `voltar`; todos os pendentes na específica e com dia |
| BUG-08 | linha 213 | `blocoDe(ler(db, em(0, 23, 55)))`; `comecar(db, tela, em(1, 0, 5))` direto. O dia novo é quinta, índice 4 dos limites: 60 começa com `dia(1)`; 90 dá `proximoMudou` e nada em andamento |

**`conferirVolta` (linha 84):** troque o parâmetro `id` por `antes: Linha`, a linha lida com `linha(db, id)` depois de começar e antes de desfazer, e compare também:

```ts
assert.deepEqual([b.materia_id, b.assunto_id], [antes.materia_id, antes.assunto_id]);
```

São sete chamadas a ajustar (linhas 175, 191, 273, 281, 298, 348 e 350). Todas passam no código atual com a comparação nova. Sem ela, BUG-06 passa mesmo com `some` no lugar de `every`: medido.

**Alterações usadas para provar cada teste:** retirar a linha da faixa trocada (`server/ciclo.ts:225`); `every` por `some` (`:226`); aplicar a linha 226 só à específica; retirar `atualizarCiclo` de `comecar` (`server/proximo.ts:76`).

## O que a internet diz

- Item flexível tem largura mínima automática baseada no conteúdo, e `flex: none` equivale a `0 0 auto`: não encolhe nem quando falta espaço. <https://www.w3.org/TR/css-flexbox-1/#min-size-auto> e <https://www.w3.org/TR/css-flexbox-1/#flex-common>
- `anywhere` conta as quebras no cálculo da largura mínima do conteúdo; `break-word` não conta. É por isso que só `anywhere` deixa o `h2` encolher sem `min-width: 0`. A propriedade é herdada e está amplamente disponível nos navegadores. <https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap>
- `Range.getClientRects()` devolve os retângulos ocupados pelo trecho. <https://developer.mozilla.org/en-US/docs/Web/API/Range/getClientRects>
- Sem `AUTOINCREMENT`, o SQLite pode reusar o id de linhas apagadas; `bloco_planejado.id` é `INTEGER PRIMARY KEY` simples (`server/db/schema.sql:89`). <https://www.sqlite.org/autoinc.html>

## Armadilhas

- **Medir o `span` direto não acusa o defeito:** como item flexível, ele vira um bloco e `getClientRects()` dá sempre 1, mesmo com duas linhas (medido). Use o `Range`.
- O ticket usa blocos de 1 h e de 45 min. "1 h" também quebra, então 60 min bastam para o teste falhar sem a correção.
- `scrollWidth` da página sozinho não basta: em 1280 px, o caso C passa do painel sem rolar a página.
- Os e2e usam `dist/web`: rode por `npm run test:e2e`, que gera a tela antes. `npx playwright test` sozinho mede o CSS antigo.
- BUG-08: qualquer `ler` ou `iniciar` com a data nova antes de `comecar` põe o ciclo em dia e esconde a regra.

## Não encontrado

- Nenhuma lacuna de produto.
- Firefox e Safari não foram medidos: o projeto testa só no Chrome do sistema.
