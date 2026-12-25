---
id: 2
type: story
title: "Acrescentar ou trocar um edital já cadastrado"
parent: epic-importar-edital
covers: [E08-REQ-01, E08-REQ-06, E08-REQ-10, E08-REQ-23, E08-REQ-28, E08-REQ-29, E08-REQ-30, E08-REQ-31, E08-REQ-32, E08-REQ-33, E08-REQ-34, E08-REQ-35, E08-REQ-36]
okrs: []
invariants: [INV-11, INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1, "4.1"]
refined: true
hitl: false
risk: high
---

# Acrescentar ou trocar um edital já cadastrado

## Description

Quem já tem edital cola o resto dele ou o edital novo, escolhe acrescentar ou trocar e vê, antes de usar, o que entra e o que sai. O que continua no edital mantém peso, Base e registros de estudo.

## Requirements

Os textos dos E08-REQ-28 a 36 do [épico](../epic-importar-edital.md) valem como estão. "Edital em tela" é o que o passo 1 ou a aba mostra ao abrir a importação, com as mudanças ainda não salvas. "Casado" é o item do texto igual a um do edital em tela. Detalhes:

- **E08-REQ-01 — Sempre à vista:** O app deve mostrar "Colar o texto do edital" também com matérias no edital.
- **E08-REQ-01 — Sem linha vazia:** QUANDO o usuário abrir a importação, o app deve tirar antes o item novo vazio que ele acabou de deixar.
- **E08-REQ-06 — Depois de juntar:** O app deve criar tópicos de mesmo nome só se a matéria, já juntada com o edital, não tiver tópico nenhum.
- **E08-REQ-10 — Resumo:** O app deve trocar o resumo da história 1 pelo de entradas e saídas.
- **E08-REQ-23 — Com edital anterior:** QUANDO o usuário desfizer, o app deve devolver os itens de antes com os mesmos ids, pesos e Base.
- **E08-REQ-28 — Volta ao padrão:** QUANDO a importação for aberta, o app deve marcar "Acrescentar".
- **E08-REQ-28 — Voltar ao texto:** QUANDO o usuário voltar ao texto, o app deve manter a opção escolhida.
- **E08-REQ-29 — Onde entra:** O app deve pôr matéria, assunto e tópico novos no fim da lista em que entram.
- **E08-REQ-30 — O que sai:** O app deve tirar da lista tudo o que não casou, salvo os tópicos do E08-REQ-33.
- **E08-REQ-31 — Só no mesmo pai:** O app deve procurar o assunto só na matéria casada, e o tópico só no assunto casado.
- **E08-REQ-31 — Mudou de matéria:** SE um assunto aparecer em outra matéria, ENTÃO o app deve tratá-lo como item novo.
- **E08-REQ-31 — Repetido no edital:** SE o edital em tela tiver dois itens iguais, ENTÃO o app deve casar com o primeiro.
- **E08-REQ-31 — Já retirado:** O app não deve devolver, pelo nome, item que já saiu do edital.
- **E08-REQ-34 — Base da conta:** O app deve contar a diferença entre a lista em conferência e o edital em tela, com o que há dentro de cada item.
- **E08-REQ-34 — Conta viva:** QUANDO o usuário corrigir a lista, o app deve atualizar a conta e os avisos.
- **E08-REQ-34 — Por item:** O app deve contar item, e não nome: renomear não faz entrar nem sair, e item sem nome não conta.
- **E08-REQ-35 — Primeiro acesso:** No primeiro acesso, o app não deve mostrar os avisos de registros e de blocos.
- **E08-REQ-35 — Registros:** Na edição, o app deve mostrar o aviso de registros só se algum item que sai já foi salvo.
- **E08-REQ-35 — Blocos:** Na edição, o app deve mostrar o aviso de blocos só se alguma matéria que sai já foi salva.

## Telas e textos

A etapa do texto e a conferência são as da história 1, com estas mudanças:

| Lugar | Texto |
| --- | --- |
| Ajuda da etapa 1 | "Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Pode colar uma parte de cada vez. Nada é salvo ainda." |
| Escolha, só com matéria no edital | "O que fazer com o edital que já está no cadastro?" |
| Opção 1, marcada | "Acrescentar" — "Entra só o que falta. Nada do que já está no edital sai." |
| Opção 2 | "Trocar" — "O edital passa a ser o do texto. O que não estiver no texto sai." |
| Resumo, se nada sai | "Entram 3 matérias, 40 assuntos e 12 tópicos. O que já estava no edital continua." |
| Resumo, com saída | "Entram 3 matérias, 40 assuntos e 12 tópicos. Saem 2 matérias, 14 assuntos e 20 tópicos." Se nada entra, só a segunda frase |
| Resumo, se nada entra nem sai, mas muda a ordem, um nome, um peso ou a Base | "Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui." |
| Resumo, lista igual ao edital de antes | "Nada muda: a lista está igual ao edital de antes." |
| Aviso, se sai matéria | "Matérias que saem: Português e Estatística." Com três ou mais: "A, B e C" |
| Aviso, se sai matéria | "Se alguma só mudou de nome, volte ao texto e escreva o nome que está no cadastro: assim ela continua a mesma." |
| Aviso, se sai algo já salvo, só na edição | "Os registros de estudo do que sair ficam guardados e continuam nos dias estudados, mas deixam de contar no acerto das matérias e no edital fechado. Depois de salvar, o app não traz isso de volta." |
| Aviso, se sai matéria já salva, só na edição | "Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos." |

Parte com zero não é escrita, e o verbo concorda: "Entra 1 matéria.", "Sai 1 tópico." O resumo depende só do que entra e sai, igual nos dois modos. Com o edital vazio, valem os textos da história 1, menos a ajuda. Os avisos ficam juntos, abaixo do resumo, no estilo de aviso que não bloqueia. A barra depois de usar conta o edital como ficou.

## Invariants & Boundaries

- Binding invariants: `INV-11` (barra sempre visível), `INV-12` (sem raspagem)
- Must not change: a leitura do texto e o caminho com edital vazio, da história 1; as regras de exclusão do épico 4; o esquema do banco e a API.
- O app não diz quantos registros cada item tem: a tela não recebe esse número.
- Fora desta história: sinônimos e semelhança de nomes; seguir assunto que mudou de matéria; reler o cadastro mudado em outra aba (R4 do épico 4, adiado).

## Verification

Edital de partida, salvo e com ciclo: "Língua Portuguesa" (peso 20, Base) com "Sintaxe" [Concordância · Regência], e "Direito Administrativo" (peso 25) com "Atos" [Atributos]. Há registros em "Concordância" e em "Atos".

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-28 | Abrir; marcar "Trocar", montar e voltar ao texto; cancelar e abrir de novo; edital vazio | "Acrescentar"; "Trocar"; "Acrescentar"; sem a pergunta | Teste e2e |
| E08-REQ-29, 31, 32 | Acrescentar `LINGUA PORTUGUESA: 1 SINTAXE. 1.1 Regencia. 1.2 Crase. 2 Ortografia.` e `INFORMÁTICA: 1 Redes.` | Sintaxe [Concordância · Regência · Crase], Ortografia sem tópico, Informática [Redes: Redes] no fim; nomes, ids, peso e Base iguais; "Entram 1 matéria, 2 assuntos e 2 tópicos. O que já estava no edital continua." | Teste automático e e2e |
| E08-REQ-30, 32, 36 | Trocar pelo mesmo texto, informar o peso e salvar | Língua Portuguesa mantém id, peso, Base e o registro em "Sintaxe"; "Concordância" e Direito Administrativo ficam guardados como retirados; todos os registros seguem no banco, sem mudança | Teste automático |
| E08-REQ-33, 06 | Trocar por `LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase.` | Sintaxe [Concordância · Regência]; Crase sem tópico | Teste automático |
| E08-REQ-31 | Trocar por `DIREITO CIVIL: 1 Atos.`; edital com dois assuntos "Atos" na mesma matéria; item retirado de mesmo nome | "Atos" é novo, sem registros; casa com o primeiro; não volta | Teste automático |
| E08-REQ-31 | Texto "Português" com "Língua Portuguesa" no edital | Não casa: entra uma matéria e, em "Trocar", sai a outra | Teste automático |
| E08-REQ-34 | Colar o próprio edital, nos dois modos; excluir uma matéria antiga na conferência de "Acrescentar" | "Nada muda: …"; a frase de "Saem" e os avisos aparecem | Teste automático e e2e |
| E08-REQ-34 | Trocar pelo próprio edital com as matérias em outra ordem; colar o próprio edital e mudar só um peso, ou só um nome; acrescentar uma matéria nova e excluí-la na conferência | "Nada entra nem sai do edital. …" nos três primeiros; "Nada muda: …" no último | Teste automático |
| E08-REQ-35 | Trocar tirando uma matéria: na edição e no primeiro acesso; trocar tirando só um tópico | Os quatro avisos; só os dois primeiros; na edição, só o dos registros | Teste e2e |
| E08-REQ-35 | Edição: trocar tirando só uma matéria digitada e não salva; tirando uma salva e uma não salva | Só os dois primeiros avisos; os quatro | Teste e2e |
| E08-REQ-35, 36 | Trocar tirando Direito Administrativo, com bloco feito, e salvar | Os blocos dela saem; a contagem de dias estudados é a de antes | Teste automático |
| E08-REQ-23 | Trocar, usar e desfazer, nos dois modos; na edição, trocar, usar e "Descartar alterações" | Edital de antes, com os mesmos ids e registros; no primeiro acesso, também no banco | Teste e2e |
| E08-REQ-23 | Primeiro acesso: digitar uma matéria e abrir a importação antes de a gravação dela responder; acrescentar e usar | Uma matéria só de cada, sem repetição, depois de recarregar | Teste e2e |
| E08-REQ-01 | Colar os conhecimentos básicos, usar, colar os específicos, usar e salvar uma vez | O edital tem as duas partes | Teste e2e |
| E08-REQ-01, 34 | Com matérias no edital: adicionar uma, deixar sem nome e, sem Tab, clicar uma vez em "Colar o texto do edital"; colar o próprio edital | A importação abre no primeiro clique; "Nada muda: …"; ao cancelar, sem a linha vazia | Teste e2e com mouse |
| INV-11 | Conferência de "Trocar" aberta | Barra "% do edital fechado" à vista, sem mudar até salvar | Teste e2e |

Verify: com registros em duas matérias, trocar o edital por um texto que só traz uma delas. A conferência diz qual sai e o que ocorre com os registros; depois de salvar, a que ficou tem o mesmo peso e o mesmo acerto, e os dias estudados não mudam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D201 a D204, D206, D209, D210, D213, D217 a D221, D222 e D224)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Edital
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Component Patterns, State Patterns, Voice and Tone

## Notes

- Decision: 2026-12-25 (agente, D201) — com edital cadastrado, o usuário escolhe entre "Acrescentar", já marcado, e "Trocar"; a conferência mostra o que entra e o que sai. Responde à pergunta reservada ao usuário. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D202) — nomes iguais dentro do mesmo pai são o mesmo item, que mantém id, registros, peso, Base e nome; sem semelhança nem sinônimo. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D203) — a entrada é o botão "Colar o texto do edital", na tela do edital, no primeiro acesso e na edição.
- Decision: 2026-12-25 (agente, D204) — tela própria em duas etapas, texto e conferência, sobre uma cópia em memória; no primeiro acesso, usar grava; na edição, só "Salvar edital" grava.
- Decision: 2026-12-25 (agente, D206) — o tópico de mesmo nome só é criado quando a matéria ficaria sem nenhum tópico. O usuário deve conferir.
- Decision: 2026-12-25 (agente, D209) — textos de falha, limite de 300.000 caracteres, partes de fora à vista e confirmação só quando há correção a perder; recarregar perde a importação.
- Decision: 2026-12-25 (agente, D210) — "Desfazer" devolve o edital inteiro de antes e some na primeira mudança depois da importação.
- Decision: 2026-12-25 (agente, D213) — duas histórias em série: primeiro com o edital vazio, depois com edital cadastrado.
- Decision: 2026-12-25 (agente, D217) — os avisos de Base e de tópicos de mesmo nome são fixos desde a montagem.
- Decision: 2026-12-25 (agente, D218) — só espaços é campo vazio; item sem nome não conta, e lista sem matéria com nome é vazia.
- Decision: 2026-12-25 (agente, D219) — a importação esconde também o título e o link da edição; a barra de uma exclusão anterior volta ao cancelar e sai ao usar; desfazer a importação leva a "Adicionar matéria".
- Decision: 2026-12-25 (agente, D220) — o resumo compara a lista com o edital de antes; se só mudam ordem, nome, peso ou Base, diz que nada entra nem sai.
- Decision: 2026-12-25 (agente, D221) — a frase sobre mudança de nome só aparece se sai matéria; os avisos de registros e de blocos, só se o que sai já foi salvo.
- Decision: 2026-12-25 (agente, D222) — número de item sozinho na linha fica quando faz conta; o cabeçalho com "edital" segue critério mais estreito, e todo cabeçalho retirado aparece uma vez em "Fora".
- Decision: 2026-12-25 (agente, D224) — o item novo sem nome só sai depois do clique; usar, salvar ou deixar a lista conclui antes a retirada.
- Decision: 2026-12-25 (agente) — risco alto: um casamento errado pode tirar do edital itens com registros, e, depois de salvar, a tela não os traz de volta.
- Conferência além dos critérios: teste com editais e textos sorteados. Depois de acrescentar, nenhum id de antes falta; nos dois modos, nenhum registro muda, exceto `bloco_id` de bloco apagado com a matéria.
- Na história 1, os testes do E08-REQ-17 não provam sozinhos a condição do texto e da lista no lembrete (App.tsx, useLembrete): ali a edição já tem matérias excluídas e não salvas, que seguram a tela. Aqui a importação abre sobre um edital sem mudança, então teste o clique na notificação nesse estado, com texto no campo e com a lista aberta.
