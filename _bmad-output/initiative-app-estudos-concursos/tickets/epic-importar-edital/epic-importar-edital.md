---
type: epic
title: "Importar o edital colando o texto"
parent: "initiative-app-estudos-concursos"
covers: [CAP-8]
okrs: []
invariants: [INV-11, INV-12]
sources:
  - _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md
companions:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: []
refined: true
risk: high
---

# Importar o edital colando o texto

## Description

O usuário cola o conteúdo programático do edital, o app monta a árvore (matéria → assunto → tópico) e o usuário a revisa antes de salvar. Tudo no computador, sem rede e sem IA. Pai: [iniciativa](../../initiative-app-estudos-concursos.md), CAP-8.

## Outcome

O usuário cadastra um edital inteiro sem digitar item por item.

## OKRs

Nenhum: este épico não move a meta da iniciativa.

## Invariants

- **INV-11 — Barra sempre visível:** O app deve mostrar a barra "% do edital fechado" em todas as telas.
- **INV-12 — Sem raspagem:** O app deve obter resultados do QConcursos só por registro manual ou exportação oficial da plataforma.

## Requirements

Colar e ler o texto:

- **E08-REQ-01 — Entrada:** Na tela do edital, o app deve oferecer "Colar o texto do edital", no primeiro acesso e na edição.
- **E08-REQ-02 — Montar a lista:** QUANDO o usuário acionar "Montar a lista", o app deve transformar o texto em matérias, assuntos e tópicos.
- **E08-REQ-03 — Leitura certa:** O app deve montar, para cada texto de `exemplos-de-edital.md`, a árvore escrita ali.
- **E08-REQ-04 — Sem rede:** O app deve ler o texto no próprio computador, sem pedido de rede e sem IA.
- **E08-REQ-05 — Texto recusado:** SE o texto estiver vazio, passar de 300.000 caracteres ou não tiver matéria, ENTÃO o app deve dizer o motivo e manter o texto.
- **E08-REQ-06 — Matéria sem subitem:** SE uma matéria ficar sem nenhum tópico, ENTÃO o app deve criar, em cada assunto lido, um tópico de mesmo nome.
- **E08-REQ-07 — Faixa base:** O app deve marcar Base nas matérias novas de Língua Portuguesa e de Raciocínio Lógico.
- **E08-REQ-08 — Nome da matéria:** O app deve trocar o nome de matéria todo em maiúsculas por iniciais maiúsculas.
- **E08-REQ-09 — Repetidos no texto:** QUANDO o texto repetir uma matéria, um assunto ou um tópico, o app deve juntar os iguais em um só.

Conferir antes de usar:

- **E08-REQ-10 — Conferência:** O app deve mostrar a lista montada com os mesmos campos editáveis da tela do edital e um resumo das quantidades.
- **E08-REQ-11 — Nada gravado:** ENQUANTO a importação estiver aberta, o app não deve gravar nada dela.
- **E08-REQ-12 — Partes de fora:** O app deve mostrar na conferência as partes do texto que não usou.
- **E08-REQ-13 — Pesos vazios:** O app deve deixar vazio o peso de cada matéria nova e dizer quantos faltam.
- **E08-REQ-14 — Próximo peso:** QUANDO o usuário teclar Enter em um peso, o app deve ir ao próximo peso vazio ou inválido abaixo.
- **E08-REQ-15 — Cancelar:** QUANDO o usuário cancelar a importação, o app deve voltar ao edital como estava.
- **E08-REQ-16 — Correções em risco:** SE cancelar ou voltar ao texto descartar correções, ENTÃO o app deve pedir confirmação antes.
- **E08-REQ-17 — Lembrete:** SE houver texto ou lista na importação, ENTÃO o clique na notificação do lembrete não deve tirar o usuário dela.

Usar o edital importado:

- **E08-REQ-18 — Usar no primeiro acesso:** QUANDO o usuário acionar "Usar este edital" no primeiro acesso, o app deve pôr a lista no passo 1 e gravá-la.
- **E08-REQ-19 — Usar na edição:** QUANDO o usuário acionar "Usar este edital" na edição, o app deve pôr a lista na aba como "(não salvo)", sem gravar.
- **E08-REQ-20 — Lista vazia:** SE a lista estiver vazia ao usar, ENTÃO o app deve avisar e não mudar o cadastro.
- **E08-REQ-21 — Falha ao gravar:** SE a gravação falhar, ENTÃO o app deve manter a lista na tela, avisar e permitir tentar de novo.
- **E08-REQ-22 — Cadastro já concluído:** SE o cadastro tiver sido concluído em outra aba, ENTÃO o app deve recusar a gravação e mostrar o aviso que já existe.
- **E08-REQ-23 — Desfazer:** QUANDO a lista for usada, o app deve oferecer "Desfazer", que devolve o edital inteiro de antes.
- **E08-REQ-24 — Ciclo igual:** O app deve gerar do edital importado os mesmos blocos que geraria do mesmo edital digitado.

Tela do edital:

- **E08-REQ-25 — Clique que vale:** QUANDO o usuário clicar em um botão após um peso inválido ou um item novo sem nome, o app deve agir no primeiro clique.
- **E08-REQ-26 — Janela estreita:** Em 375 px, o app não deve rolar a página para o lado na importação, no edital e em "Meu ciclo".
- **E08-REQ-27 — Foco e anúncio:** QUANDO a etapa da importação mudar ou recusar algo, o app deve mover o foco e anunciar o resultado.
- **E08-REQ-37 — Linha em preenchimento:** ENQUANTO o foco estiver na linha de um item novo sem nome, o app deve mantê-la.

Importar com um edital já cadastrado:

- **E08-REQ-28 — Escolha:** ONDE já houver matéria com nome no edital, o app deve perguntar se acrescenta ou troca, com "Acrescentar" marcado.
- **E08-REQ-29 — Acrescentar:** QUANDO o usuário acrescentar, o app deve incluir só o que falta e manter tudo o que já estava no edital.
- **E08-REQ-30 — Trocar:** QUANDO o usuário trocar, o app deve deixar o edital com o conteúdo e a ordem do texto.
- **E08-REQ-31 — Mesmo nome:** O app deve tratar como o mesmo item os nomes iguais dentro do mesmo pai, sem contar maiúsculas, acentos, pontuação e espaços (exceção: D229).
- **E08-REQ-32 — O que fica:** QUANDO um item for o mesmo, o app deve manter o nome, os registros, o peso e a Base que ele já tem.
- **E08-REQ-33 — Tópicos que ficam:** SE o texto trocado trouxer sem subitem um assunto que já tem tópicos, ENTÃO o app deve manter esses tópicos.
- **E08-REQ-34 — O que muda:** A conferência deve mostrar o edital como vai ficar e contar o que entra, volta, sai e já tinha saído.
- **E08-REQ-35 — Aviso de saída:** SE algo em tela ou no edital salvo for sair, ENTÃO a conferência deve listar os nomes e dizer o efeito em registros e blocos.
- **E08-REQ-36 — Registros guardados:** O app deve manter no banco todos os registros de estudo dos itens que saírem na importação.
- **E08-REQ-38 — Mudança durante o salvamento:** SE o usuário mudar algo antes da resposta de um salvamento, ENTÃO o app deve manter a mudança como não salva.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Colar, conferir e usar o edital com a lista de matérias vazia, no primeiro acesso e na edição | E08-REQ-01 a E08-REQ-27 | INV-11, INV-12 | — |
| **3** | Ler mais formas de edital e manter a linha em preenchimento; construída antes da 2 | E08-REQ-02, 03, 09, 12, 37 | — | — |
| **2** | Acrescentar ou trocar com um edital já cadastrado, sem perder registros | E08-REQ-01, 06, 10, 16, 17, 23, 28 a 36 | INV-11, INV-12 | — |
| **4** | Correção: trocar em partes e mudar durante "Salvar" sem perder nada | E08-REQ-23, 31, 32, 34, 35, 36, 38 | — | — |
| **5** | Correção: leitura de matérias numeradas e de subitens sem assunto | E08-REQ-02, 03, 12 | — | — |

## Done when

- Um texto colado de um edital real vira uma árvore que o usuário corrige antes de salvar.
- Nada é gravado antes de o usuário confirmar.
- A importação funciona com a rede desligada.
- O edital importado gera o ciclo igual a um digitado.
- Com um edital já cadastrado, o usuário acrescenta ou troca, vê antes o que entra e o que sai, e nenhum registro de estudo se perde.

## Boundaries

- Non-goal: ler PDF, usar IA ou buscar o edital na internet.
- Non-goal: catálogo de editais prontos.
- Non-goal: ler pesos do texto, adivinhar matérias por semelhança ou guardar uma importação pela metade.
- Non-goal: trazer de volta, pelo nome, item que já saiu do edital salvo.
- Touch point: tela do edital, onde a árvore é revisada; owner: epic-onboarding.
- Touch point: exclusão do edital e ciclo refeito ao salvar — usados como estão; owners: epic-registro-de-bloco e epic-ciclo-de-estudos.
- Touch point: "Meu ciclo" — passa a quebrar palavras longas; owner: epic-ciclo-de-estudos.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/initiative-app-estudos-concursos.md, section Capabilities (CAP-8)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Edital
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Component Patterns, State Patterns, Voice and Tone
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md

## Notes

- Decision: 2026-12-24 — épico criado a partir da comparação com o iEstudos (usuário aprovou).
- Decision: 2026-12-25 (agente, D201) — com edital cadastrado, o usuário escolhe entre "Acrescentar", já marcado, e "Trocar"; a conferência mostra o que entra e o que sai. Responde à pergunta reservada ao usuário. O usuário deve conferir.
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
- Decision: 2026-12-25 (agente, D220) — o resumo compara a lista com o edital de antes; se só mudam ordem, nome, peso ou Base, diz que nada entra nem sai.
- Decision: 2026-12-25 (agente, D221) — a frase sobre mudança de nome só aparece se sai matéria; os avisos de registros e de blocos, só se o que sai já foi salvo.
- Decision: 2026-12-25 (agente, D222) — número de item sozinho na linha fica quando faz conta; o cabeçalho com "edital" segue critério mais estreito, e todo cabeçalho retirado aparece uma vez em "Fora".
- Decision: 2026-12-25 (agente, D223) — palavra de até 3 letras só fica em maiúsculas se não tem acento nem está na lista curta; "CARGO A" mantém a letra e não se junta ao título de baixo. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D224) — o item novo sem nome só sai depois do clique; usar, salvar ou deixar a lista conclui antes a retirada.
- Decision: 2026-12-26 (agente, D225) — item sem nome não participa da importação: ela não o tira, não o casa e não o conta.
- Decision: 2026-12-26 (agente, D226) — item cujo nome, com os dos pais, está no texto fica, mesmo repetido; só a matéria repetida que fica sem assunto sai.
- Decision: 2026-12-26 (agente, D227) — o aviso de registros é montado por frases, cada uma com a sua condição: tópico que sai não muda o acerto da matéria.
- Decision: 2026-12-26 (agente, D228) — o aviso dos blocos cita sempre o que estiver em andamento.
- Decision: 2026-12-26 (agente, D229) — "+" e "#" colados à direita de uma letra, sem letra depois, fazem parte do nome: "C", "C++" e "C#" são diferentes.
- Decision: 2026-12-26 (agente, D230) — cabeçalho de até quatro linhas sai inteiro se repetido em três ou mais páginas. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D231) — título de módulo ou bloco traz o nome da matéria se a conta começa em 1; anexo, nunca. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D232) — "1. Língua Portuguesa: Crase." só é matéria numa segunda leitura, quando nenhuma tem título próprio, e se houver matéria de Base. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D233) — a linha nova sem nome fica enquanto o foco estiver em qualquer controle dela.
- Decision: 2026-12-26 (agente, D234) — a conferência lista, fechado, o nome de tudo o que sai, sem marcar o que tem registro e sem mudar a API. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D235) — o aviso de nome mudado fala do nome em tela, e a conferência diz quando ficaram tópicos que o texto não traz.
- Decision: 2026-12-26 (agente) — a história 3 ajusta a leitura e a tela entregues pela 1, sem reabri-la; a ordem é 1, 3, 2, e a 2 espera também a 3.
- Decision: 2026-12-26 (agente, D251) — na edição, o que saiu da tela e volta no texto antes de salvar é o próprio item salvo, com id, peso, Base, registros e blocos. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D252) — linha em minúsculas sozinha, logo acima de matérias numeradas que começam por nome que autoriza, vai para "Fora".
- Decision: 2026-12-26 (agente, D253) — número sem ponto, abaixo de linha que acaba em "Título", não é matéria nem anda a conta. Só essa palavra vale (D266).
- Decision: 2026-12-26 (agente, D254) — logo abaixo de um título de matéria, o 1 é conteúdo dele.
- Decision: 2026-12-26 (agente, D255) — só "Conhecimentos Específicos", numerado e depois de matéria, é título de seção sem dois-pontos. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D256) — subitem de assunto sem nome vira assunto, em vez de sumir.
- Decision: 2026-12-26 (agente, D257) — a conferência separa o que entra, volta, sai e já tinha saído, contra a tela e contra o salvo. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D258) — com todas as matérias salvas excluídas, a importação não pergunta, mas mostra o que sai.
- Decision: 2026-12-26 (agente, D259) — o que muda depois do clique em salvar fica na tela, como não salvo, e recebe só os ids da resposta. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D260) — um salvamento por vez; a resposta mexe só na seção enviada e não puxa o usuário de volta.
- Decision: 2026-12-26 (agente, D261) — saem as condições da leitura sem texto que as exija; o resto das formas raras continua adiado.
- Decision: 2026-12-26 (agente, D265) — "cargo A" no fim da linha de cima não pede o número da de baixo.
- Decision: 2026-12-26 (agente, D266) — só "Título" pede o número da linha de baixo; sai a exceção para título de seção.
- Decision: 2026-12-26 (agente, D267) — "Conhecimentos Específicos" numerado também é título abaixo de título de cargo, se alguma matéria já abriu no texto.
- Decision: 2026-12-26 (agente) — rodada única de correção depois da retrospectiva: ordem 1, 3, 2, 4, 5. As histórias construídas não reabrem.
- Decision: 2026-12-25 (agente) — a história 1 espera a 1.2, que fez a tela do edital, a 2.2, que refaz o ciclo ao salvar, e a 4.4, do lembrete; a 2 espera a 1 e a 4.1, que guarda os registros do que sai. O épico inteiro não espera ninguém.
- Decision: 2026-12-25 (agente) — nada depende do épico 7, em construção ao mesmo tempo, e o esquema do banco e a API não mudam.
