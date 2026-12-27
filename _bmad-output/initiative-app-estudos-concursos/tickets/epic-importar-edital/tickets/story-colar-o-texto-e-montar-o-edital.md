---
id: 1
type: story
title: "Colar o texto e montar o edital"
parent: epic-importar-edital
covers: [E08-REQ-01, E08-REQ-02, E08-REQ-03, E08-REQ-04, E08-REQ-05, E08-REQ-06, E08-REQ-07, E08-REQ-08, E08-REQ-09, E08-REQ-10, E08-REQ-11, E08-REQ-12, E08-REQ-13, E08-REQ-14, E08-REQ-15, E08-REQ-16, E08-REQ-17, E08-REQ-18, E08-REQ-19, E08-REQ-20, E08-REQ-21, E08-REQ-22, E08-REQ-23, E08-REQ-24, E08-REQ-25, E08-REQ-26, E08-REQ-27]
okrs: []
invariants: [INV-11, INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["1.2", "2.2", "4.4"]
refined: true
hitl: false
risk: medium
---

# Colar o texto e montar o edital

## Description

Quem tem o edital aberto cola o conteúdo programático, confere a lista de matérias, assuntos e tópicos que o app montou, corrige o que for preciso e a usa. Vale com o edital ainda sem matéria, no primeiro acesso e na edição.

## Requirements

Os textos dos E08-REQ-01 a 27 do [épico](../epic-importar-edital.md) valem como estão. "Correção" é qualquer diferença entre a lista em tela e a que o app montou, inclusive peso e Base. Detalhes:

- **E08-REQ-01 — Só com o edital vazio:** ENQUANTO o edital em tela tiver alguma matéria, o app não deve mostrar "Colar o texto do edital".
- **E08-REQ-01 — Tela própria:** ENQUANTO a importação estiver aberta, o app deve mostrar só ela e a barra "% do edital fechado".
- **E08-REQ-01 — O que some:** O app deve esconder os passos, as abas, o rodapé deles e os avisos da tela do edital.
- **E08-REQ-01 — Na edição:** Na edição, o app deve esconder também "Seu cadastro" e "Voltar à tela inicial".
- **E08-REQ-02 — Regras:** O app deve seguir as sete partes da D205, com as mudanças da D222 e da D223.
- **E08-REQ-02 — Número sozinho:** O app deve manter como número de item o número sozinho na linha que faz parte de uma conta em linhas separadas (D222).
- **E08-REQ-02 — Número de página:** SE o número sozinho na linha não continuar a conta, ENTÃO o app deve tratá-lo como número de página.
- **E08-REQ-02 — Cabeçalho:** O app deve tirar como cabeçalho a linha com "edital" ou "concurso público" só nas condições da D222.
- **E08-REQ-02 — Título com letra:** SE o título terminar em letra de ordem, como "CARGO A", ENTÃO o app não deve juntá-lo ao título de baixo.
- **E08-REQ-03 — Contrato:** SE a D205 e `exemplos-de-edital.md` divergirem, ENTÃO vale `exemplos-de-edital.md`.
- **E08-REQ-05 — Sem corte:** O campo não deve cortar o texto que passa do limite.
- **E08-REQ-05 — Só espaços:** O app deve tratar como vazio o texto que só tem espaços e quebras de linha.
- **E08-REQ-06 — Matéria com subitem:** SE algum assunto da matéria tiver subitem, ENTÃO o app não deve criar tópico nos outros.
- **E08-REQ-07 — Como reconhece:** O app deve marcar Base se o nome tiver "língua portuguesa", "português" ou "raciocínio lógico", como palavras inteiras.
- **E08-REQ-08 — Siglas e assuntos:** O app deve seguir a D214 nas siglas, nos parênteses e na grafia de assuntos e tópicos.
- **E08-REQ-08 — Palavra curta:** O app deve manter em maiúsculas a palavra de até 3 letras só se ela não tiver acento nem estiver na lista da D223.
- **E08-REQ-08 — Letra de ordem:** O app deve manter maiúscula a letra que identifica cargo, parte, anexo e os outros da D223, como em "Cargo A".
- **E08-REQ-09 — Iguais:** O app deve comparar os nomes sem contar maiúsculas, acentos, pontuação e espaços, e manter a grafia do primeiro.
- **E08-REQ-10 — Resumo vivo:** QUANDO o usuário corrigir a lista, o app deve atualizar o resumo.
- **E08-REQ-10 — Excluir:** QUANDO o usuário excluir um item na conferência, o app deve oferecer "Desfazer", só para a lista em memória.
- **E08-REQ-10 — Avisos fixos:** O app deve manter os avisos de Base e de tópicos de mesmo nome como na montagem, mesmo depois de correções.
- **E08-REQ-10 — Sem nome:** O app não deve contar item sem nome, nem o que há dentro dele, no resumo, nos pesos que faltam e na barra.
- **E08-REQ-12 — Forma e ordem:** O app deve mostrar cada linha do texto da qual nada foi para a lista, inteira, como está no texto e na ordem dele.
- **E08-REQ-12 — Repetido:** O app deve tratar como usada a linha cujo item se juntou a um igual.
- **E08-REQ-12 — Cabeçalho uma vez:** QUANDO tirar um cabeçalho ou rodapé, o app deve mostrar esse texto uma única vez nas partes de fora, no lugar da primeira retirada.
- **E08-REQ-12 — O que não conta:** O app não deve mostrar número de página nas partes de fora.
- **E08-REQ-13 — Usar sem peso:** O app deve aceitar "Usar este edital" com pesos faltando.
- **E08-REQ-14 — Sem próximo:** SE não houver peso vazio ou inválido abaixo, ENTÃO Enter deve ir a "Adicionar assunto", como hoje.
- **E08-REQ-14 — Onde vale:** O app deve usar essa regra na conferência e na tela do edital.
- **E08-REQ-15 — Texto guardado:** QUANDO o usuário cancelar, o app deve manter o texto no campo enquanto a página estiver aberta.
- **E08-REQ-15 — Exclusão anterior:** QUANDO o usuário cancelar, o app deve mostrar de novo os avisos da tela do edital, inclusive o "Desfazer" de uma exclusão anterior.
- **E08-REQ-16 — Sem correção:** SE não houver correção, ENTÃO o app deve cancelar ou voltar ao texto sem perguntar.
- **E08-REQ-17 — Só espaços:** SE o campo só tiver espaços, ENTÃO o app deve tratar a importação como sem texto.
- **E08-REQ-18 — Campo limpo:** QUANDO a lista for usada, em qualquer modo, o app deve esvaziar o campo de texto.
- **E08-REQ-19 — Recusas de hoje:** O app deve manter em "Salvar edital" as recusas de peso e de tópico que já existem.
- **E08-REQ-20 — O que é vazia:** O app deve tratar como vazia a lista sem nenhuma matéria com nome.
- **E08-REQ-23 — Até quando:** O app deve tirar a barra na primeira mudança do edital, na troca de passo ou aba e ao salvar.
- **E08-REQ-23 — Primeiro acesso:** QUANDO o usuário desfizer no primeiro acesso, o app deve gravar o edital devolvido.
- **E08-REQ-23 — Uma barra só:** QUANDO a lista for usada, o app deve trocar pela barra da importação a de uma exclusão anterior.
- **E08-REQ-25 — Peso inválido:** O app deve aplicar a regra a "Salvar edital", "Usar este edital" e "Continuar para data da prova".
- **E08-REQ-25 — Item sem nome:** Depois de um item novo sem nome, o app deve aplicar a regra a todos os botões da tabela da D224.
- **E08-REQ-25 — Espera o clique:** ENQUANTO o botão do mouse estiver apertado, o app não deve tirar da lista o item novo sem nome.
- **E08-REQ-25 — Ganhou conteúdo:** SE o item ganhar nome ou conteúdo antes da retirada, ENTÃO o app deve mantê-lo.
- **E08-REQ-25 — Antes de sair:** QUANDO o usuário usar, salvar ou deixar a lista, o app deve tirar antes o item novo vazio que ele acabou de deixar.
- **E08-REQ-25 — Adicionar:** QUANDO o usuário adicionar matéria, assunto ou tópico, o app deve adicionar primeiro e só depois tirar o item vazio.
- **E08-REQ-25 — Não é correção:** O app não deve contar como correção o item novo vazio que o usuário acabou de deixar.

## Telas e textos

Etapa 1, texto:

| Lugar | Texto |
| --- | --- |
| Tela do edital, abaixo do parágrafo de abertura | Botão comum "Colar o texto do edital". Ao lado: "O app lê o conteúdo programático e monta as matérias, os assuntos e os tópicos para você conferir." |
| Título | "Cole o texto do edital" |
| Ajuda | "Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Nada é salvo ainda." |
| Campo | Rótulo "Conteúdo programático". Abaixo: "Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos." |
| Botões | "Montar a lista", principal, e "Cancelar" |
| Campo vazio | "Cole o texto antes de continuar." |
| Nenhuma matéria | "Não encontrei nenhuma matéria neste texto. Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos, como “LÍNGUA PORTUGUESA” ou “Língua Portuguesa:”. Ajuste o texto ou cole outro trecho." |
| Texto grande demais | "O texto tem 412.350 caracteres, e o limite é 300.000. Cole só o conteúdo programático do seu cargo." |

Etapa 2, conferência:

| Lugar | Texto |
| --- | --- |
| Título | "Confira o edital" |
| Resumo | "Encontrei 12 matérias, 140 assuntos e 90 tópicos. Confira e corrija o que for preciso." |
| Se marcou Base | "Já marquei Base em Língua Portuguesa e Raciocínio Lógico. Mude se quiser." Fixo desde a montagem. Com três ou mais: "Língua Portuguesa, Português e Raciocínio Lógico" |
| Se criou tópicos de mesmo nome | "Onde o edital não subdivide a matéria, cada assunto entrou também como tópico." Fixo desde a montagem |
| Abaixo da lista, fechado, só se houver | "Partes do texto que ficaram de fora (7)", com o número de linhas; aberto, cada linha como está no texto, na ordem dele |
| Pesos que faltam | "Falta o peso de 9 matérias. Dá para informar agora ou depois de usar este edital." Com uma: "Falta o peso de 1 matéria. Dá para informar agora ou depois de usar este edital." Com zero, nada |
| Botões | "Usar este edital", principal, "Voltar ao texto" e "Cancelar" |
| Ao lado do principal, primeiro acesso | "Ao usar, o edital fica salvo." |
| Ao lado do principal, edição | "Para gravar, use depois “Salvar edital”." |
| Lista vazia ao usar | "A lista está vazia. Adicione uma matéria ou volte ao texto." |
| Diálogo ao cancelar | "Cancelar a importação?" · "As correções que você fez nesta lista serão descartadas. O edital do cadastro continua como estava." · "Continuar conferindo", principal, e "Cancelar importação" |
| Diálogo ao voltar | "Voltar ao texto?" · "As correções que você fez nesta lista serão descartadas. O texto continua no campo." · "Continuar conferindo", principal, e "Voltar ao texto" |
| Barra depois de usar | "Edital importado: 12 matérias, 140 assuntos e 90 tópicos." e "Desfazer" |

Os números concordam: "1 matéria", "1 assunto", "1 tópico". Falha ao gravar e cadastro concluído em outra aba usam os avisos que já existem no passo 1.

| Momento | Foco |
| --- | --- |
| Abrir, recusa do texto, "Voltar ao texto" | Campo de texto |
| "Montar a lista" | Título "Confira o edital" |
| "Cancelar" | Botão "Colar o texto do edital" |
| Diálogo aberto; diálogo fechado sem descartar | "Continuar conferindo"; o botão que o abriu |
| "Usar este edital" | Peso da primeira matéria sem peso válido; se nenhuma falta, "Continuar para data da prova" ou "Salvar edital" |
| Lista vazia ao usar | "Adicionar matéria" |
| "Desfazer" a importação | "Adicionar matéria" |

O resumo fica em região `status`; a recusa, em `alert`, ligada ao campo e com ele marcado como inválido. No campo, Enter quebra linha e Tab sai. Em 375 px, uma coluna, campo com pelo menos 12 linhas e botões que passam para a linha de baixo.

## Invariants & Boundaries

- Binding invariants: `INV-11` (barra sempre visível), `INV-12` (sem raspagem)
- Must not change: digitar o edital à mão; as recusas de "Salvar edital" e "Concluir cadastro"; o esquema do banco e a API; as regras de exclusão e de ciclo.
- O texto colado nunca vai ao servidor nem ao banco: só vai a lista, ao gravar. Recarregar a página perde a importação e não muda o cadastro.
- Na edição, o edital só fica vazio com todas as matérias excluídas e ainda não salvas. As antigas saem ao salvar, como hoje.
- Fora desta história: importar com alguma matéria no edital (história 2); aba antiga e avisos longe do campo, que continuam adiados (D211).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-01 | Edital vazio; com uma matéria; depois de excluir a única | Botão à vista; sem botão; botão de volta, nos dois modos | Teste e2e |
| E08-REQ-02, 03, 06 a 09 | Os 5 trechos e os 52 casos de `exemplos-de-edital.md` | A árvore, a Base e as partes de fora escritas ali, iguais; sem "Fora" escrito, nenhuma | Teste automático |
| E08-REQ-04 | Nos dois modos, sem bloco em andamento nem gravação na fila: abrir, montar e corrigir o trecho da Caesb, adiantando o relógio um minuto em cada etapa, com os pedidos observados | Até "Usar este edital" (na edição, até "Salvar edital"), só `GET /api/edital-fechado`, da barra. Depois, `PUT /api/cadastro/edital` com a lista, sem o texto colado. Nenhum pedido para fora do computador | Teste e2e |
| E08-REQ-05 | Campo vazio e só com espaços; "O candidato deve chegar cedo."; 300.001 caracteres; 300.000 com matéria válida | As três recusas, com o texto inteiro no campo; o último monta a lista | Teste automático e e2e |
| E08-REQ-10, 12, 13 | Trecho da Caesb | "Encontrei 3 matérias, 15 assuntos e 33 tópicos. …", Base em Língua Portuguesa, 4 partes de fora e "Falta o peso de 3 matérias. …" | Teste e2e |
| E08-REQ-10 | Na conferência: renomear, excluir uma matéria, desfazer, adicionar um tópico | O resumo acompanha cada passo | Teste e2e |
| E08-REQ-10 | Trecho da Caesb: desmarcar Base e renomear "Língua Portuguesa" | O aviso "Já marquei Base em Língua Portuguesa. Mude se quiser." não muda | Teste e2e |
| E08-REQ-11, 15 | Montar, corrigir, cancelar e confirmar; recarregar no meio, nos dois modos | O cadastro lido pela API é igual ao de antes | Teste e2e |
| E08-REQ-14 | Três matérias, a segunda já com peso: Enter no primeiro peso; Enter no terceiro | Foco no terceiro; foco em "Adicionar assunto" | Teste e2e |
| E08-REQ-16 | Cancelar e voltar ao texto, sem correção e depois de mudar só um peso | Direto; diálogo, e "Continuar conferindo" mantém o peso | Teste e2e |
| E08-REQ-17 | Clique na notificação com texto no campo; com a lista aberta; com a importação fechada e nada mudado | Fica; fica; vai à tela inicial | Teste e2e |
| E08-REQ-18, 13 | Primeiro acesso: usar sem pesos; reabrir o app | O passo 1 mostra a lista gravada, com foco no primeiro peso ao usar | Teste e2e |
| E08-REQ-19 | Edição: excluir todas, importar e usar; "Salvar edital" sem peso; com pesos | "(não salvo)" e banco igual; lista de faltas; "Alterações salvas." e o ciclo refeito | Teste e2e |
| E08-REQ-20 | Excluir todas as matérias da lista e usar; deixar só uma, com peso e sem nome, e usar | O aviso, com foco em "Adicionar matéria"; cadastro igual | Teste e2e |
| E08-REQ-21 | Primeiro acesso com o servidor parado ao usar; servidor de volta e "Tentar de novo" | A lista fica no passo 1 com "Não consegui salvar."; depois, gravada | Teste e2e |
| E08-REQ-22 | Cadastro concluído em outra aba antes de usar | "O cadastro foi concluído enquanto esta tela estava aberta."; banco igual | Teste e2e |
| E08-REQ-23 | Usar e desfazer; usar, digitar um peso | Edital vazio de novo, também no banco no primeiro acesso; a barra some e o peso fica | Teste e2e |
| E08-REQ-15, 23 | Nos dois modos, excluir a única matéria e abrir a importação; cancelar e desfazer; repetir, usar e desfazer | Sem a barra na importação; a barra volta e devolve a matéria; só a barra da importação, e desfazer deixa o edital vazio, com foco em "Adicionar matéria" | Teste e2e |
| E08-REQ-24 | O mesmo edital digitado em um banco e importado em outro, com os mesmos pesos, Base, data e semana | Faixa, matéria, assunto, dia, duração e leitura de todos os blocos iguais | Teste automático |
| E08-REQ-25 | Digitar "0" no peso e, sem Tab, clicar uma vez em cada um dos três botões | Lista de faltas; lista usada; passo 2 | Teste e2e com mouse |
| E08-REQ-25 | Conferência, 800 px: adicionar uma matéria, deixar sem nome e, sem Tab, clicar uma vez em "Usar este edital", "Adicionar matéria", "×" do próprio item e "Cancelar" | Lista usada sem o item, com a barra da importação; uma linha nova só, com foco; item fora, sem "Desfazer", foco em "Adicionar matéria"; sai direto, sem diálogo | Teste e2e com mouse |
| E08-REQ-25 | Tela do edital, 800 px, matéria nova sem nome e sem Tab: um clique em "Salvar edital", em "Continuar para data da prova" e em "Adicionar assunto" | Salva, ou mostra a lista de faltas, sem o item; passo 2 sem o item; o assunto entra na matéria sem nome, com foco | Teste e2e com mouse |
| E08-REQ-25 | Item novo que ganha nome antes de o botão do mouse subir; sair do nome vazio com Tab | Continua na lista; some na hora | Teste e2e |
| E08-REQ-26 | 375 px, com assunto que traz um endereço de 80 caracteres sem espaço | Largura da página igual à da janela nas duas etapas, no edital e em "Meu ciclo" | Teste e2e |
| E08-REQ-27 | Percorrer a tabela de foco | Foco em cada destino; resumo em `status`; recusa em `alert`; na edição, sem "Seu cadastro" nem "Voltar à tela inicial" com a importação aberta | Teste e2e |
| INV-11 | Importação aberta, nas duas etapas | Barra "% do edital fechado" à vista | Teste e2e |

Verify: com a rede desligada, colar o trecho da Caesb, corrigir um nome e usar o edital. Antes de usar, recarregar mostra o cadastro como estava; depois de informar pesos, data e semana, o ciclo sai igual ao do mesmo edital digitado.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D202 a D219 e D222 a D224)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
- research — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/research-colar-o-texto-e-montar-o-edital/research-colar-o-texto-e-montar-o-edital.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Edital
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Component Patterns, State Patterns, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D202) — nomes iguais dentro do mesmo pai são o mesmo item, que mantém id, registros, peso, Base e nome; sem semelhança nem sinônimo. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D203) — a entrada é o botão "Colar o texto do edital", na tela do edital, no primeiro acesso e na edição.
- Decision: 2026-12-25 (agente, D204) — tela própria em duas etapas, texto e conferência, sobre uma cópia em memória; no primeiro acesso, usar grava; na edição, só "Salvar edital" grava.
- Decision: 2026-12-25 (agente, D205) — regras fixas de leitura; um número só é item se continua a sequência. Se a regra e `exemplos-de-edital.md` divergirem, valem os exemplos.
- Decision: 2026-12-25 (agente, D206) — o tópico de mesmo nome só é criado quando a matéria ficaria sem nenhum tópico. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D207) — o peso entra vazio e pode faltar ao usar o edital; Enter vai ao próximo peso vazio.
- Decision: 2026-12-25 (agente, D208) — Base já vem marcada em matéria nova de Língua Portuguesa ou Raciocínio Lógico. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D209) — textos de falha, limite de 300.000 caracteres, partes de fora à vista e confirmação só quando há correção a perder; recarregar perde a importação.
- Decision: 2026-12-25 (agente, D210) — "Desfazer" devolve o edital inteiro de antes e some na primeira mudança depois da importação.
- Decision: 2026-12-25 (agente, D211) — entram dois itens adiados: o clique perdido depois de peso inválido (épico 2) e a palavra longa em "Meu ciclo" (F11 do épico 3); a aba antiga (R4 do épico 4) e os avisos longe do campo (R9 do épico 5) continuam adiados.
- Decision: 2026-12-25 (agente, D212) — foco, anúncio e janela estreita da importação.
- Decision: 2026-12-25 (agente, D213) — duas histórias em série: primeiro com o edital vazio, depois com edital cadastrado.
- Decision: 2026-12-25 (agente, D214) — "LÍNGUA PORTUGUESA" vira "Língua Portuguesa"; assunto e tópico mantêm a grafia do edital. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D215) — "nenhum pedido" quer dizer nenhum pedido causado pela importação; a busca da barra continua, e o teste só aceita ela.
- Decision: 2026-12-25 (agente, D216) — cada linha do texto da qual nada foi para a lista aparece em "Fora", inteira, como está no texto e na ordem dele; exemplo sem "Fora" quer dizer nenhuma.
- Decision: 2026-12-25 (agente, D217) — os avisos de Base e de tópicos de mesmo nome são fixos desde a montagem.
- Decision: 2026-12-25 (agente, D218) — só espaços é campo vazio; item sem nome não conta, e lista sem matéria com nome é vazia.
- Decision: 2026-12-25 (agente, D219) — a importação esconde também o título e o link da edição; a barra de uma exclusão anterior volta ao cancelar e sai ao usar; desfazer a importação leva a "Adicionar matéria".
- Decision: 2026-12-25 (agente, D222) — número de item sozinho na linha fica quando faz conta; o cabeçalho com "edital" segue critério mais estreito, e todo cabeçalho retirado aparece uma vez em "Fora".
- Decision: 2026-12-25 (agente, D223) — palavra de até 3 letras só fica em maiúsculas se não tem acento nem está na lista curta; "CARGO A" mantém a letra e não se junta ao título de baixo. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D224) — o item novo sem nome só sai depois do clique; usar, salvar ou deixar a lista conclui antes a retirada.
- Decision: 2026-12-25 (agente) — risco médio: tela e leitura novas, sem mudar banco nem regra de gravação; o que entra errado o usuário vê na conferência.
- A D202 vale aqui só para nomes repetidos dentro do texto; o resto dela é da história 2.
- Enter no peso muda a tabela do EXPERIENCE.md; nesta tela, vale esta história.
- Desempenho: o protótipo da leitura levou de 2,8 a 3,4 s em editais reais porque, na procura de repetidos, normalizava de novo os nomes anteriores a cada assunto e a cada tópico. Calcule a chave de cada nome uma vez só e procure por ela.
- Desempenho, segunda causa: a cada número, o protótipo relia todo o texto anterior. Quase não pesa em edital real, mas trava perto de 300 mil caracteres numa só matéria numerada; olhe só um trecho curto antes do número. Medidas e correções na pesquisa da história, "Por que o protótipo é lento".
- O preparo, o que o teste aceita e o que reprova no E08-REQ-04 estão na D215.
- Ao concluir, marque como resolvidos em `deferred-work.md` os dois itens que entram pela D211.
- Os testes usam os textos de `exemplos-de-edital.md` como estão ali, com as quebras de linha.
- São 52 casos: a pesquisa fala em 30 e diz que o protótipo cumpre o "Fora", mas a D216 é posterior, e o protótipo diverge dela na ordem, na forma da linha, no título partido e no parêntese. Uma saída simples é cada linha carregar sua posição e seu texto original.
- Teste que muda por decisão, em `app/shared/importar.test.ts`: a contagem de casos vai de 34 a 52, e "D205-1: cabeçalho que se repete sempre ao lado de número de página sai" ganha `<br>Fora: Tribunal X`. O teste de textos sorteados usa as linhas dos casos e passa a receber "1.1" sozinha: ela conta como número de item, que não aparece em "Fora" (D216). Em troca, ele deixa de dispensar linha com "edital" ou "concurso público" e cabeçalho repetido, que agora têm de estar em um nome ou em "Fora". Nenhum outro teste da leitura muda.
- Desempenho da D222: com 300.000 caracteres só de números sozinhos na linha, a cópia de teste levou cerca de 3 s, contra 0,5 s antes. A busca dos números deve ser linear, e esse caso entra no teste de tempo.
- Mudanças posteriores (D229 a D233) são da história 3: casos 53 a 74, comparação de nomes, cabeçalho de várias linhas, títulos de módulo e numerados, e a linha nova que fica enquanto o foco está nela. Esta história termina nos 52 casos.
