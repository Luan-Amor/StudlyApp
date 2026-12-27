---
title: 'Pesquisa: Colar o texto e montar o edital'
type: codebase
ticket: '1'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital'
commit: '34d8c75bdd8af80207412e1f8962b6c9c5edd90e'
status: final
created: '2026-12-25'
---

# Pesquisa: Colar o texto e montar o edital

Caminhos a partir de `app/`. **Medido** = rodado em 2026-12-25 fora do repositório, em cópia do app e bancos temporários, Node 24.12 e Chrome 152. A máquina estava ocupada: valem as proporções, não os milissegundos. O resto foi lido no código ou é sugestão, e está dito quando é.

## Recomendação

Sem dependência nova, sem Web Worker, sem mudar servidor, banco nem `api.ts`.

1. **Leitura em `shared/importar.ts` (novo):** função pura `lerEdital(texto)` → `{ materias, fora }`, com a comparação de nomes (D202) exportada, porque a história 2 a usa. Portar o protótipo para TypeScript, separado em limpeza, títulos, itens e montagem, **corrigindo os quatro pontos de custo abaixo**. Em `shared/`, a tela e o teste do ciclo igual (E08-REQ-24) usam a mesma função.
2. **Contrato em `shared/importar.test.ts` (novo):** ler `exemplos-de-edital.md` direto, sem copiar os textos.
3. **Tela em `web/src/Importar.tsx` (novo):** as duas etapas, com cópia própria do edital e um `Ctx` local em que `gravar` não faz nada. Reusa `Edital`.
4. **Em `App.tsx`:** um estado `importando` à parte. **Não criar uma `Vista` nova** (armadilha 1).
5. **Clique perdido:** adiar a marca de "campo tocado" até o botão do mouse subir. Protótipo medido, funciona nos dois modos.

## Por que o protótipo é lento

Há duas causas. A nota da história (contas sobre o texto inteiro a cada número) descreve a segunda. A primeira é a que explica os 2,8 s.

| Causa | Onde no protótipo | Evidência |
| --- | --- | --- |
| **Procura de repetidos.** Para cada assunto, `assuntos.find(...)` normaliza de novo o nome de todos os anteriores **e** o do próprio assunto. O mesmo com tópicos. Custo quadrático por matéria | `ler`, montagem final | Perfil do TRT-3: `chave` e suas duas expressões somam cerca de 4,7 s de 5,1 s. Testar o texto antes dos números, no TRT-2: 7 ms |
| **Texto anterior inteiro a cada número.** `antes = txt.slice(0, ini)` passa por `trim` e duas expressões sem âncora no começo | `marcadores` | Quase nada nos editais reais. Com 300 mil caracteres numa só matéria toda numerada: 25 s; só com a primeira causa corrigida, ainda 49 s (rodada mais carregada) |

Tempo por texto (`pdftotext` do edital inteiro), com saída idêntica à do protótipo nos 24 arquivos comparados:

| Texto | Caracteres | Protótipo | Corrigido |
| --- | --- | --- | --- |
| TRT-2 (matéria com 556 assuntos) | 233.612 | 2.823 ms | 128 ms |
| TRT-3 (matéria com 738 assuntos) | 122.278 | 3.439 ms | 85 ms |
| CPNU, bloco 7 | 338.754 | 787 ms | 195 ms |
| Caesb | 335.437 | 503 ms | 211 ms |

Correções:

1. `Map` por chave normalizada, para assuntos da matéria e tópicos do assunto; a chave é calculada uma vez por item. Fazer igual para as matérias.
2. Testar só uma janela antes do número (40 caracteres) e antes do ponto (12, para "art.", "inc."). "Começo do bloco" vira comparação de posição.
3. Trocar `as.push(...frases)` por laço: com 300 mil ";" o protótipo corrigido só até aqui lançou `RangeError: Maximum call stack size exceeded`.
4. Junção de título partido (`a.l += …` e reler o título todo): quadrática se cada linha termina em "E". Guardar o estado (parênteses abertos, maiúsculas) em vez de reler. **Não limitar a 300 caracteres:** o edital da PCDF tem título maior que isso e a árvore mudou. Com 2.000, a saída foi igual, mas o pior caso ainda levou de 1,7 a 5,6 s, conforme a carga da máquina.

Com 1 a 3, 15 dos 16 textos ruins de 300 mil caracteres (o 16º é o do item 4) levaram até 0,3 s numa rodada e até 1,3 s em outra, com a máquina carregada. Editais reais ficam abaixo disso, então não precisa de Web Worker. Sugestão de guarda no teste: 300 mil caracteres numa matéria com milhares de assuntos, com limite folgado (por exemplo, 5 s), para não falhar em máquina ocupada.

**O que aproveitar:** as regras. Cumprem os 5 trechos (árvore, contagens e "Fora") e os 30 casos, inclusive o "Fora" dos casos, que o conferidor antigo ignorava. Mas as árvores saíram desse mesmo script (foram conferidas depois), então passar no contrato não é prova independente. **O que não aproveitar:** o formato (linhas longas, nomes curtos) e a função `mostrar`.

## Código existente

- **Tela do edital:** `web/src/Edital.tsx:71`. Já recebe `ctx`, `sel` e `excluir`, então serve à conferência. O `h1` só sai no modo `onboarding` (`:136`), mas o parágrafo de abertura sai sempre (`:137`): os dois precisam sair na conferência.
- **Excluir e desfazer:** `App.tsx:291` e `:330` misturam a regra com `dadosRef`, `gravar` e foco. Tirar dali duas funções puras (guardar o excluído com a mensagem; devolver) evita copiar 60 linhas.
- **Primeiro acesso:** `editar` + `gravar('edital')` (`App.tsx:121`, `:199`). Falha, "Tentar de novo" e cadastro concluído em outra aba já funcionam pela fila (`:163`, `:592`, `:658`). O rascunho envia `peso`, não `pesoTexto` (`api.ts:157`): a conferência tem de manter os dois.
- **Edição:** `editar` já deixa a aba "(não salvo)" (`assinatura`, `api.ts:121`).
- **Peso e Enter:** `Edital.tsx:182` e `:195`; próximo peso com `pesoErro` (`shared/cadastro.ts:212`).
- **Diálogo:** `SeuCadastro.tsx:24` e `:69` (`showModal`, `onCancel`, `autoFocus`). **Foco:** `focar` (`App.tsx:134`); o título precisa de `tabIndex={-1}`.
- **Textos com singular e plural:** `plural` (`shared/cadastro.ts:436`).
- **CSS:** `font: inherit` vale para `button, input, select` (`styles.css:35`), não para `textarea`; a borda de inválido também não (`:207`).
- **Testes da área:** `e2e/cadastro.spec.ts` (Enter `:34`, peso `:105`, falha `:470`, outra aba `:711` em diante), `e2e/lembrete.spec.ts:405`, `e2e/ciclo.spec.ts`, `server/cadastro.test.ts` (auxiliar `app()`), `server/ciclo.test.ts`. Hoje: 312 testes de unidade passam, com typecheck limpo. Não rodei os e2e.

### Como testar contra os exemplos

- Ler com `new URL('../../_bmad-output/…/exemplos-de-edital.md', import.meta.url)`. Cada seção `## 1.` a `## 5.` tem três blocos `text`: entrada, árvore e "Fora". Nos casos, trocar `⏎` por quebra de linha.
- **Afirmar que achou 5 trechos e 30 casos:** sem isso, uma mudança de formato no documento deixaria o teste verde sem testar nada.
- Comparar o texto inteiro da saída, com "(Base)", "(=)", contagem do título e "Fora"; caso sem "Fora" escrito = lista vazia.
- Primeiro teste do projeto que lê fora de `app/`. A alternativa, copiar para uma fixture, cria duas verdades.
- Ciclo igual: em `server/`, `lerEdital` + pesos → `salvarEdital`, contra o mesmo edital escrito à mão em outro banco.

### Cruzamento com o épico 7

Comparado `a438148` com `epico/7-cronometro` em `14c02ec`; a 7.3 estava planejada e não construída.

| Arquivo | Épico 7 | O que fazer aqui |
| --- | --- | --- |
| `App.tsx`, `Edital.tsx`, `SeuCadastro.tsx`, `MeuCiclo.tsx`, `ctx.ts`, `shared/cadastro.ts` | Não toca, nem no plano da 7.3 | Livre |
| `web/src/styles.css` | 31 linhas depois de `.proximo dd` | Regras novas antes de `/* Seu cadastro, tela inicial */`, nunca no fim nem perto de `.proximo` |
| `deferred-work.md` | Duas linhas `resolved:` | Só acrescentar `resolved:` nos dois itens da D211 |
| `web/src/lembrete.ts` | Muda muito | Não tocar: a condição do E08-REQ-17 cabe no retorno passado em `App.tsx:576` |
| `web/src/api.ts`, `server/cadastro.ts` | Mudam pouco | Não precisa tocar |
| `e2e/app.ts`, `e2e/servidor.ts`, `e2e/lembrete.spec.ts` | Mudam | Testes novos em `e2e/importar.spec.ts`; auxiliares próprios nele |
| `decisao-tecnologia-e-dados.md` | Muda | Só tocar se necessário, em "Edital" |

Medido com `git merge-file` e mudanças simuladas nesses lugares: zero conflito em `styles.css` e em `deferred-work.md`. Depois do merge, rodar tudo: o épico 7 muda o banco para o esquema 8 e a exclusão de matéria.

## O que a internet diz

- **Clique perdido:** se o botão do mouse desce num elemento e sobe em outro, o `click` vai para o ancestral comum, não para o botão. É o que ocorre quando o erro aparece ao sair do campo. https://developer.mozilla.org/en-US/docs/Web/API/Element/click_event e https://w3c.github.io/pointerevents/
- **Palavra longa:** `overflow-wrap: anywhere` conta as quebras no tamanho mínimo da grade; `break-word` não conta. Aqui precisa ser `anywhere`, já usado em `.proximo`. https://developer.mozilla.org/en-US/docs/Web/CSS/overflow-wrap
- **Tamanho do texto:** o `value` de um `textarea` já vem com as quebras como LF, e `maxlength` conta esse valor. Contar por `value.length`, sem `maxlength`, que impediria passar do limite. https://html.spec.whatwg.org/multipage/form-elements.html Medido: 305.963 caracteres com CRLF viraram 300.000 no campo.
- **`role="status"`:** o elemento precisa existir com o papel antes da mensagem. Montar a região vazia já na etapa 1 e preencher na 2. https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22
- **`\p{…}` em expressão regular:** exige a opção `u` ou `v`; sem ela não dá erro, só não casa. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Unicode_character_class_escape

## Medições na tela

- **Clique perdido, no app de hoje:** peso "0" e um clique, com 3 ou 12 matérias, em 1280 e 375 px: em "Salvar edital", a lista de faltas não abre; em "Continuar para data da prova", o passo não muda. Com `tocar` (`App.tsx:234`) adiado até depois do `pointerup` (ou `pointercancel`), os dois funcionam no primeiro clique, e o peso válido continua gravado ao sair do campo. Com Tab, a marca continua imediata.
  - Rejeitadas: reservar a linha do erro (uma linha vazia em cada matéria); impedir o foco no `mousedown` (o campo não perderia o foco, e é ao sair dele que o peso é gravado).
- **375 px com endereço de 80 caracteres:** "Meu ciclo" vai a 729 px; a barra "Desfazer", a 826; matéria com nome longo, a 894. Com `anywhere` em `.blocos`, `.tree h2` e `.undo span`, todos ficam em 375. Aplicar também na lista de partes de fora. Não pôr em `.wrap` inteiro: já houve um bug de duração quebrada em duas linhas.
- **Campo com 300 mil caracteres** controlado pelo React no `App`, 375 px: colar levou 0,7 s; cada tecla, 70 a 300 ms. Aceitável. Não rodar a leitura nem contagem a cada tecla.
- **Edital inteiro, todos os cargos** (pior uso): 36 matérias, uma com 738 assuntos: abre em cerca de 0,8 s; tecla no peso, 65 a 170 ms. Com 122 matérias e 352 mil caracteres: até 0,4 s por tecla, e 1,2 a 1,5 s para gravar. É o custo atual da tela; o edital de um cargo é muito menor. Não otimizar nesta história.

## Armadilhas

1. **`Vista` nova quebra o primeiro acesso.** `gravar`, o aviso de falha e o de cadastro concluído dependem de `modo.current === 'onboarding'` (`App.tsx:157`, `:194`, `:200`). Se a importação trocar a vista, uma gravação em curso que falhe não avisa mais, contra a D209.
2. **`editar` não significa mudança.** Sair de qualquer nome chama `editar` mesmo sem mudar nada (`Edital.tsx:84`). Para tirar a barra "na primeira mudança" (E08-REQ-23), comparar o conteúdo antes e depois, **sem os ids**: no primeiro acesso eles chegam do servidor logo depois de usar (`App.tsx:171`), e `assinatura` os inclui.
3. **`Desfazer` do edital inteiro não tem `item`.** `idsNoItem(n.item, …)` roda após cada gravação (`App.tsx:176`) e quebraria com o tipo novo.
4. **A barra "% do edital fechado" faz pedidos sozinha:** ao abrir, a cada minuto e ao focar a janela (`Barra.tsx:41`; medido no foco). O teste do E08-REQ-04 deve começar a observar depois de a página abrir e recusar toda gravação e todo pedido para fora, tolerando só `GET /api/edital-fechado`. Depois do merge, com cronômetro ligado, há também uma busca de `/api/proximo` a cada 10 s.
5. **Barra "Desfazer" de antes.** Na edição, chega-se à importação logo depois de excluir a última matéria. Esconder a barra durante a importação e trocá-la ao usar; senão, ela devolveria a matéria antiga dentro do edital importado.
6. **Item novo sem nome some ao sair do campo** (`Edital.tsx:91`) e também move os botões. É o mesmo defeito do clique perdido, mas E08-REQ-25 só fala de peso.
7. **Texto do campo no `App`, não em `Importar`:** ele precisa sobreviver a cancelar e a sair da edição.

## Não encontrado

- **Redação do E08-REQ-04:** "Nenhum pedido até 'Usar este edital'" não é possível ao pé da letra, pelo pedido da barra (INV-11). Leitura sugerida: nenhum pedido **da importação**. Confirmar com o `epico-decisor`.
- **Nome enorme:** quando o texto não segue as regras, um item pode ter milhares de caracteres (até 12.546 no CPNU) num campo de uma linha. A história não prevê; "na dúvida, não adivinhar" (D205) leva a isso. Sem ação proposta.
- Não testei Firefox, leitor de tela, nem texto copiado de um leitor de PDF real: os textos vieram do `pdftotext`, e a cópia pelo Chrome ou pelo Evince pode quebrar linhas de outro jeito.
- Não construí a tela da importação: foco, diálogos, conferência e "Desfazer" foram só lidos no código.
