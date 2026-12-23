---
title: 'Pesquisa: Registrar o fim do bloco'
type: codebase
ticket: '2'
container: '_bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco'
commit: '498125f8ec49e47564eedff405c6d9396404916f'
status: final
created: '2026-12-23'
---

# Pesquisa: Registrar o fim do bloco

Caminhos a partir de `app/`. "Medido" = rodado nesta pesquisa, em cópia fora do repositório, com banco em memória ou uma página mínima no Chrome. O resto foi lido no código ou na fonte citada. O protótipo cobriu gravação e ciclo; a tela completa e os e2e não foram montados.

## Recomendação

Sem dependência nova e sem mudar o esquema. O registro é mais uma ação da tela inicial, como Começar e Desfazer.

1. **`shared/registro.ts` (novo, puro):** `conferir(campos)`, leitura do tempo, tempo pronto, divisão dos minutos e textos do resumo. A tela manda o texto digitado, e o servidor usa a mesma `conferir`. Assim vazio, "abc" e decimal têm o mesmo motivo nos dois lados, como `limiteErro` já faz com texto ou número.
2. **`server/registro.ts` (novo):** `registrar(db, pedido, agora)` e `diasEstudados(db, de, ate)`.
3. **`server/ciclo.ts:89`, `usadosDe`:** somar os minutos das sessões parciais. É a única mudança na conta do ciclo.
4. **`shared/proximo.ts` e `server/proximo.ts`:** o estado `andamento` ganha `topicos` e a indicação de bloco sem assunto no banco; `Proximo` ganha `registro?`, com os dados do resumo.
5. **`server/index.ts`:** `POST /api/proximo/registrar` e `GET /api/dias-estudados`.
6. **`web/src`:** formulário em componente próprio, dentro do `Painel`; `Inicio.tsx` cuida de resumo, rascunho e busca silenciosa.

Ordem em `registrar`, numa só `transacao`:

| Passo | Ação |
| --- | --- |
| 1 | `conferir` antes da transação: 400 se o corpo não tem a forma, 422 com o motivo por campo |
| 2 | O bloco em andamento tem o `id` e o `iniciado_em` do pedido? Segue. Senão, procura a sessão (`iniciado_em` igual e `bloco_id` igual ou nulo): achou, devolve o resumo dela; não achou, avisa que mudou. Nos dois casos, `atualizarCiclo` antes de ler o estado, como `desfazer` |
| 3 | Tópico: o escolhido precisa estar no edital e no assunto do bloco, senão 422; sem escolha, grava o único que existir, ou nulo |
| 4 | Grava um ou dois registros com o `assunto_id` do banco |
| 5 | 10 ou mais novas: `estado = 'feito'` e `atualizarCiclo`. Menos: `leitura_min = 0`, se gravou leitura ou resumo, e `devolverBloco` |

Conta dos parciais para `usadosDe`, por sessão (medida):

```sql
SELECT dia, faixa, SUM(min) AS min FROM (
  SELECT substr(r.iniciado_em, 1, 10) AS dia, SUM(r.minutos) AS min,
         COALESCE(MAX(b.faixa), CASE MAX(m.faixa_base) WHEN 1 THEN 'base' ELSE 'especifica' END) AS faixa
    FROM registro_bloco r JOIN assunto a ON a.id = r.assunto_id JOIN materia m ON m.id = a.materia_id
    LEFT JOIN bloco_planejado b ON b.id = r.bloco_id
   WHERE r.iniciado_em >= ? GROUP BY r.iniciado_em HAVING MAX(r.novas) < 10)
 GROUP BY dia, faixa
```

**Medido:** com ela, os 146 testes atuais passam. Faixa de 56 min: parcial de 20 volta hoje com 36 min; de 50, vai para amanhã com 56. Só leitura volta com `leitura_min = 0`, e na segunda vez o bloco conclui. Em 60 cadastros sorteados, 3.600 registros seguidos (2.185 parciais, 432 ciclos novos): nenhum pendente sumiu, nenhum dia passou do limite, e o parcial voltou sempre primeiro na faixa. O sorteio não editou o cadastro no meio.

### Abordagens comparadas

| Abordagem | Avaliação |
| --- | --- |
| **Descontar os parciais lendo `registro_bloco`** | Recomendada. Vale também para replanejamento, edição e "Desfazer início" posteriores |
| Gravar o desconto no bloco | Exige coluna nova, e a edição apaga o bloco |
| Rota separada só do registro, e depois `GET /api/proximo` | Dois pedidos; entre eles o resumo e o próximo bloco podem divergir |
| `action` do React 19 no formulário | Descartar: limpa campos não controlados até quando há recusa. `onSubmit` com campos controlados basta |

## Código existente

- **Conferir e gravar juntos:** `desfazer` (`server/proximo.ts:92`) é o modelo. `emAndamento` (17) traz o assunto retirado como nulo; o registro precisa de `b.assunto_id`. Os tópicos já vêm em ordem em `lerCadastro(db).edital`.
- **Volta do parcial:** `devolverBloco` (`server/ciclo.ts:218`) larga o assunto retirado e refaz os pendentes. Ele preserva `leitura_min > 0`, então zerar vem antes.
- **Ciclo seguinte:** `gerarCiclo` (150) grava `registro_ate = MAX(id)`. Basta gravar o registro antes de `atualizarCiclo`.
- **Ciclo parado:** `atualizarCiclo` (166) sai sem fazer nada. Medido: o parcial fica pendente e é replanejado, com o desconto, ao informar os limites ou a data nova.
- **Reaproveitar:** `limiteMinutos` (`shared/cadastro.ts:239`) para tempo com unidade; `dataValida` (314), `diasAte` (338), `agoraLocal` (309) e `plural` (428); a conta em minutos, sem segundos, de `textoHorario` (`shared/proximo.ts`).
- **Tela:** `pedir` (`web/src/Inicio.tsx:43`) já ignora resposta velha; `agir` (93) já trata clique duplo e foco; `useRelogio` já chama a cada minuto. `Limites.tsx` é o padrão de campo com motivo; `.form`, `.err`, `.panel` e `.note` já existem em `styles.css`. Falta estilo para `select`.
- **422 hoje:** `pedirProximo` (`web/src/api.ts:253`) transforma recusa em falha de rede. O registro precisa separar as duas e receber o campo de cada motivo.

### Testes

Cobrem a área: `server/proximo.test.ts` (Começar e Desfazer), `server/ciclo.test.ts:281-458` (atraso, tempo usado e ciclo seguinte), `server/excluir.test.ts:154-248` (assunto retirado), `e2e/proximo.spec.ts`. Reaproveitar `em`, `iniciar` e `conferirVolta` de `server/proximo.test.ts`, e `noBanco` e `consultar` de `e2e/app.ts`.

Mudam por decisão, sem afrouxar:

- `e2e/proximo.spec.ts`, teste "E03-REQ-10/17: a busca da virada do dia falha": hoje espera a mensagem de falha; pelo REQ-15, a tela fica e se recupera sozinha.
- No mesmo arquivo, teste "E03-REQ-11/15/16": espera a nota antiga e nenhum `.btn.pri` em andamento; agora há a nota nova e um botão primário.

A linha de base da área é 146 testes em `npm test`.

## O que a internet diz

Versões instaladas: React 19.3.1, Playwright 1.66.1, Node 24.12.0.

- **Enter salva:** Enter num campo aciona o primeiro botão de envio do formulário, e nada acontece se ele estiver desabilitado. "Voltar" precisa de `type="button"`. https://html.spec.whatwg.org/multipage/form-control-infrastructure.html (Implicit submission)
- **Campo numérico:** a MDN recomenda não usar `type="number"` quando os botões de subir e descer não importam, porque o valor muda sem querer e não há retorno sobre texto inválido. Usar `type="text"` com `inputMode="numeric"`. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/number
- **Formulário no React 19:** com `action`, os campos não controlados são limpos quando a função termina sem erro, inclusive ao devolver uma recusa; com `onSubmit` e `preventDefault`, não. https://react.dev/reference/react-dom/components/form
- **Anúncio do resumo:** a região `role="status"` deve existir vazia antes de receber o texto. Deixá-la sempre na tela e só trocar o conteúdo. https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Guides/Live_regions
- **Rascunho:** `sessionStorage` sobrevive à recarga, é de uma aba só e pode lançar `SecurityError` já no acesso: envolver leitura e gravação em `try`. https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage

Medido no Chrome: abrir o formulário com Enter não o envia por engano, e a sequência de 9 teclas da D23 envia `14/10/2/0`.

## Armadilhas

1. **Clique perdido em "Salvar registro".** Clicar logo após um valor inválido tira o foco do campo, o motivo aparece e empurra o botão antes de o clique terminar. Medido: o clique se perde. Com `onMouseDown={(e) => e.preventDefault()}` no botão, funciona. É o defeito já anotado em `deferred-work.md` para o edital.
2. **Sessão, não registro.** O registro de leitura tem 0 novas; contar por linha trataria todo bloco concluído com leitura como parcial. Agrupar por `iniciado_em`.
3. **`bloco_id` nulo.** Editar o edital apaga os pendentes, e o parcial perde o bloco. Sem o `COALESCE` da faixa, o desconto some (medido: com ele, hoje continua com 36 min).
4. **Id reaproveitado.** Um bloco novo pode receber o id do apagado (medido). Nunca procurar a sessão só pelo id.
5. **Tópico que saiu.** Um `select` cujo valor não está nas opções mostra a primeira (medido): a tela diria "O assunto todo" com outro id no estado. Enquanto a escolha guardada não existir mais, manter o campo e a opção à vista, com o motivo, mesmo que restem menos de dois tópicos.
6. **Porcentagem.** `Math.floor((100 * limpas) / feitas)`. Dividir antes dá 28% para 29 de 100.
7. **Tempo sem unidade.** `limiteMinutos` lê "42" como horas. Tratar antes o inteiro puro (minutos) e o decimal puro (recusa).
8. **Resumo e avisos.** `pedir` apaga o aviso em toda resposta. A busca automática não pode apagar o resumo.
9. **Sair da tela durante o envio.** `Inicio` ignora a resposta depois de desmontar; o rascunho precisa ser apagado mesmo assim.
10. **Faixa trocada durante o bloco.** `devolverBloco` refaz os pendentes: o assunto volta à sequência, mas não como primeiro (medido). É a regra do épico 3.
11. **Virada do dia no e2e.** O relógio simulado muda só o navegador; o servidor grava a hora real. Para "Hoje" virar "Ontem", instalar o relógio em hoje às 23:58 e avançar.
12. **Documento de decisão.** Mudam juntos: tópico (ponto em aberto), janela da leitura, sessão de um ou dois registros e efeito do registro no ciclo, em `decisao-tecnologia-e-dados.md`.

## Não encontrado

Perguntas para o `epico-decisor`:

1. **Pedido repetido de bloco sem hora de início.** O REQ-11 manda mostrar o resumo da sessão gravada. A D15 manda cair em "O registro não foi salvo", o que seria falso, pois foi salvo (medido: hoje cairia nesse aviso). Só ocorre se a resposta se perder. Aceitar a mensagem, ou usar outra?
2. **Conta dos minutos com 0 feitas e leitura.** Grava-se um registro só, com o tempo todo, mas a conta diria "Leitura: 14 min. Questões: 28 min." Esconder a conta, ou mostrar "Leitura: 42 min."?
3. **Assunto retirado no resumo.** A linha do resumo leva o nome do assunto, mas a D18 diz que item retirado não aparece em tela alguma. Mostrar só a matéria, o nome, ou "Assunto retirado do edital"?
4. **Repetir depois de falha.** Se a gravação deu certo e a resposta se perdeu, o tempo pronto segue o relógio, e a nova tentativa manda outro número. O usuário veria "Vale o primeiro registro" sem ter mudado nada. Congelar o tempo no primeiro envio, ou comparar só as questões? A comparação inclui tópico e "Como você começou?"?

Nenhuma impede começar pelo servidor. Não achei documentação do React para `select` com valor ausente das opções; o item 5 vale pelo que foi medido.
