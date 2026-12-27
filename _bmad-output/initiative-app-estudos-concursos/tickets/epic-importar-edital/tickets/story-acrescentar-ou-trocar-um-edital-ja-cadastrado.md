---
id: 2
type: story
title: "Acrescentar ou trocar um edital já cadastrado"
parent: epic-importar-edital
covers: [E08-REQ-01, E08-REQ-06, E08-REQ-10, E08-REQ-16, E08-REQ-17, E08-REQ-23, E08-REQ-28, E08-REQ-29, E08-REQ-30, E08-REQ-31, E08-REQ-32, E08-REQ-33, E08-REQ-34, E08-REQ-35, E08-REQ-36]
okrs: []
invariants: [INV-11, INV-12]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [1, 3, "4.1"]
refined: true
hitl: false
risk: high
---

# Acrescentar ou trocar um edital já cadastrado

## Description

Quem já tem edital cola o resto dele ou o edital novo, escolhe acrescentar ou trocar e vê, antes de usar, o que entra e o que sai. O que continua no edital mantém peso, Base e registros de estudo.

## Requirements

Os textos dos E08-REQ-28 a 36 do [épico](../epic-importar-edital.md) valem como estão. "Edital em tela" é o que o passo 1 ou a aba mostra ao abrir a importação, com as mudanças ainda não salvas. "Casado" é o item do texto igual a um do edital em tela, dentro do mesmo pai. "Iguais" são os itens de mesmo nome dentro do mesmo pai. Detalhes:

- **E08-REQ-01 — Sempre à vista:** O app deve mostrar "Colar o texto do edital" também com matérias no edital.
- **E08-REQ-01 — Sem linha vazia:** QUANDO o usuário abrir a importação, o app deve tirar antes o item novo vazio que ele acabou de deixar.
- **E08-REQ-06 — Depois de juntar:** O app deve criar tópicos de mesmo nome só se nenhuma das matérias iguais, já juntadas com o edital, tiver tópico.
- **E08-REQ-06 — Antes de juntar:** O app deve descartar os tópicos de mesmo nome que a leitura criou e só recriá-los depois de juntar.
- **E08-REQ-10 — Resumo:** O app deve trocar o resumo da história 1 pelo de entradas e saídas.
- **E08-REQ-16 — Item refeito:** SE o usuário excluir um item na conferência e digitar outro de mesmo nome, ENTÃO o app deve tratar isso como correção.
- **E08-REQ-17 — Edital sem mudança:** SE houver texto ou lista na importação, ENTÃO o clique na notificação não deve tirar o usuário dela, mesmo com o edital já salvo.
- **E08-REQ-23 — Com edital anterior:** QUANDO o usuário desfizer, o app deve devolver os itens de antes com os mesmos ids, pesos e Base.
- **E08-REQ-23 — Gravação em andamento, primeiro acesso:** SE a gravação do edital responder com a importação aberta, ENTÃO o app deve manter nos itens os ids gravados.
- **E08-REQ-23 — Salvamento em andamento, edição:** SE "Salvar edital" ainda não tiver respondido, ENTÃO o app deve esperar a resposta antes de abrir a importação.
- **E08-REQ-28 — Só com nome:** SE nenhuma matéria em tela tiver nome, ENTÃO o app não deve fazer a pergunta, e o texto entra como em "Acrescentar".
- **E08-REQ-28 — Volta ao padrão:** QUANDO a importação for aberta, o app deve marcar "Acrescentar".
- **E08-REQ-28 — Voltar ao texto:** QUANDO o usuário voltar ao texto, o app deve manter a opção escolhida.
- **E08-REQ-29 — Onde entra:** O app deve pôr matéria, assunto e tópico novos no fim da lista em que entram; se houver pais iguais, no primeiro deles.
- **E08-REQ-29 — Sem nome fica:** O app não deve tirar, casar nem contar item sem nome; ao trocar, deve pô-lo no fim da lista do pai.
- **E08-REQ-30 — O que sai:** O app deve tirar da lista todo item com nome que não está no texto, salvo os tópicos do E08-REQ-33.
- **E08-REQ-30 — Ordem dos iguais:** QUANDO o usuário trocar, o app deve pôr o item repetido logo depois do primeiro igual.
- **E08-REQ-30 — Repetida vazia:** SE uma matéria repetida ficar sem assunto ao trocar, ENTÃO o app deve tirá-la e contá-la; a primeira das iguais fica.
- **E08-REQ-31 — Só no mesmo pai:** O app deve procurar o assunto só nas matérias iguais, e o tópico só nos assuntos iguais dentro delas.
- **E08-REQ-31 — Mudou de matéria:** SE um assunto aparecer em outra matéria, ENTÃO o app deve tratá-lo como item novo.
- **E08-REQ-31 — Repetido no edital:** O app deve manter todo item cujo nome, com os nomes dos pais, esteja no texto, mesmo repetido.
- **E08-REQ-31 — Item novo:** O app deve criar item só se nenhum dos pais iguais já o tiver.
- **E08-REQ-31 — Nome só de símbolos:** O app não deve casar com nada o nome sem letra nem número.
- **E08-REQ-31 — Já retirado:** O app não deve devolver, pelo nome, item que já saiu do edital.
- **E08-REQ-33 — Aviso:** SE o app mantiver tópicos que o texto não traz, ENTÃO a conferência deve dizer isso.
- **E08-REQ-34 — Base da conta:** O app deve contar a diferença entre a lista em conferência e o edital em tela, com o que há dentro de cada item.
- **E08-REQ-34 — Conta viva:** QUANDO o usuário corrigir a lista, o app deve atualizar a conta e os avisos.
- **E08-REQ-34 — Por item:** O app deve contar item, e não nome: renomear não faz entrar nem sair, e item sem nome não conta.
- **E08-REQ-34 — Ganhou nome:** QUANDO um item sem nome ganhar nome na conferência, o app deve contá-lo como entrada, com o que tem nome dentro.
- **E08-REQ-34 — Igual:** O app deve dizer "Nada muda" só se itens, ordem, nomes, pesos e Base forem os de antes, inclusive nos itens sem nome.
- **E08-REQ-35 — Primeiro acesso:** No primeiro acesso, o app não deve mostrar os avisos de registros e de blocos.
- **E08-REQ-35 — Assunto salvo:** SE sair assunto já salvo, ENTÃO o app deve dizer que os registros dele deixam o acerto e o edital fechado.
- **E08-REQ-35 — Só o tópico:** SE sair tópico já salvo de assunto que fica, ENTÃO o app deve dizer que os registros continuam no acerto.
- **E08-REQ-35 — Nomes:** SE algo sair, ENTÃO o app deve listar o nome de cada matéria, assunto e tópico que sai, nos dois modos.
- **E08-REQ-35 — Lista fechada:** QUANDO a lista for montada, o app deve mostrar os nomes do que sai fechados.
- **E08-REQ-35 — Nomes vivos:** QUANDO o usuário corrigir a lista, o app deve atualizar os nomes do que sai, sem fechá-los.
- **E08-REQ-35 — Blocos:** Na edição, o app deve mostrar o aviso de blocos só se alguma matéria que sai já foi salva.

## Telas e textos

A etapa do texto e a conferência são as da história 1, com estas mudanças. A escolha fica entre o campo e "Montar a lista":

| Lugar | Texto |
| --- | --- |
| Ajuda da etapa 1 | "Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Pode colar uma parte de cada vez. Nada é salvo ainda." |
| Escolha, só com matéria com nome no edital | "O que fazer com o edital que já está no cadastro?" |
| Opção 1, marcada | "Acrescentar" — "Entra só o que falta. Nada do que já está no edital sai." |
| Opção 2 | "Trocar" — "O edital passa a ser o do texto. O que não estiver no texto sai." |
| Resumo, se nada sai | "Entram 3 matérias, 40 assuntos e 12 tópicos. O que já estava no edital continua." |
| Resumo, com saída | "Entram 3 matérias, 40 assuntos e 12 tópicos. Saem 2 matérias, 14 assuntos e 20 tópicos." Se nada entra, só a segunda frase |
| Resumo, se nada entra nem sai, mas muda a ordem, um nome, um peso ou a Base | "Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui." |
| Resumo, lista igual ao edital de antes | "Nada muda: a lista está igual ao edital de antes." |

Parte com zero não é escrita, e o verbo concorda: "Entra 1 matéria.", "Sai 1 tópico." O resumo depende só do que entra e sai, igual nos dois modos. Sem matéria com nome em tela, valem os textos da história 1, menos a ajuda. A barra depois de usar conta o edital como ficou.

Avisos da conferência, nesta ordem, abaixo do resumo, no estilo de aviso que não bloqueia. "Salvo" é o item que tem id:

| # | Texto | Aparece se |
| --- | --- | --- |
| 1 | "Matérias que saem: Português e Estatística." Com três ou mais: "A, B e C". Se há outra igual na lista: "Direito (há outra com esse nome na lista)" | Sai matéria com nome, nos dois modos e no primeiro acesso |
| 2 | "Se alguma só mudou de nome, volte ao texto e ponha o nome acima no lugar do novo, em maiúsculas se os outros títulos vierem assim. Assim ela continua a mesma." | Sai matéria sem outra de mesmo nome na lista |
| 3 | "Os registros de estudo do que sai ficam guardados e continuam nos dias estudados." | Edição; sai assunto ou tópico salvo |
| 4 | "Os dos assuntos que saem deixam de contar no acerto das matérias e no edital fechado." | Edição; sai assunto salvo, sozinho ou com a matéria |
| 5 | "Os dos tópicos que saem de assuntos que ficam continuam no acerto das matérias, mas esses tópicos deixam de contar no edital fechado." | Edição; sai tópico salvo, e o assunto dele fica |
| 6 | "Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos e o que estiver em andamento." | Edição; sai matéria salva |
| 7 | "Depois de salvar, o app não traz de volta o que saiu." | Edição; sai item salvo |
| 8 | "O que sai (4)", lista fechada | Sai algo com nome, nos dois modos e no primeiro acesso, salvo ou não |
| 9 | "Onde o texto não traz os tópicos de um assunto, ficaram os que ele já tinha." | "Trocar", se ficou assim tópico de nome diferente do assunto. Fixo desde a montagem, junto dos avisos fixos da história 1 |

Os textos 3 a 5 formam um parágrafo só. Os avisos 1 a 8 acompanham as correções. "Já marquei Base em …" só cita matéria nova, e "Onde o edital não subdivide …" só aparece se o app criou tópicos depois de juntar.

"O que sai" segue o desenho de "Partes do texto que ficaram de fora" (D234):

- O número soma as matérias, os assuntos e os tópicos que saem, e é a soma do resumo.
- Aberta, mostra matéria → assunto → tópico, na ordem e com os nomes do edital em tela ao abrir. O pai que fica aparece com " (fica)", em texto apagado, e não conta.
- No topo, se sai assunto ou tópico cujo pai fica: "Se algum só mudou de nome, volte ao texto e ponha o nome antigo no lugar do novo, dentro da mesma matéria e do mesmo assunto. Assim ele continua o mesmo."
- As linhas só são desenhadas com a lista aberta. Em 375 px, o recuo é pequeno, e nome longo quebra a linha.

## Invariants & Boundaries

- Binding invariants: `INV-11` (barra sempre visível), `INV-12` (sem raspagem)
- Must not change: a leitura do texto, das histórias 1 e 3; o caminho com edital vazio, da história 1; as regras de exclusão do épico 4; o esquema do banco e a API.
- O app não diz quantos registros cada item tem: a tela não recebe esse número.
- Fora desta história: sinônimos e semelhança de nomes; seguir assunto que mudou de matéria; reler o cadastro mudado em outra aba (R4 do épico 4, adiado).

## Verification

Edital de partida, salvo e com ciclo: "Língua Portuguesa" (peso 20, Base) com "Sintaxe" [Concordância · Regência], e "Direito Administrativo" (peso 25) com "Atos" [Atributos]. Há registros em "Concordância" e em "Atos".

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E08-REQ-28 | Abrir; marcar "Trocar", montar e voltar ao texto; cancelar e abrir de novo; edital vazio | "Acrescentar"; "Trocar"; "Acrescentar"; sem a pergunta | Teste e2e |
| E08-REQ-29, 31, 32 | Acrescentar `LINGUA PORTUGUESA: 1 SINTAXE. 1.1 Regencia. 1.2 Crase. 2 Ortografia.` e `INFORMÁTICA: 1 Redes.` | Sintaxe [Concordância · Regência · Crase], Ortografia sem tópico, Informática [Redes: Redes] no fim; nomes, ids, peso e Base iguais; "Entram 1 matéria, 2 assuntos e 2 tópicos. O que já estava no edital continua." | Teste automático e e2e |
| E08-REQ-30, 32, 36 | Trocar pelo mesmo texto, informar o peso e salvar | Língua Portuguesa mantém id, peso, Base e o registro em "Sintaxe"; "Concordância" e Direito Administrativo ficam guardados como retirados; todos os registros seguem no banco, sem mudança | Teste automático |
| E08-REQ-33, 06 | Trocar por `LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase.`; trocar por `LÍNGUA PORTUGUESA: 1 Crase.` | Sintaxe [Concordância · Regência], Crase sem tópico, e o aviso 9; Crase [Crase], sem o aviso 9 | Teste automático e e2e |
| E08-REQ-31 | Trocar por `DIREITO CIVIL: 1 Atos.`; item retirado de mesmo nome; excluir "Direito Administrativo" e, com a barra "Desfazer" à espera, importar uma de mesmo nome | "Atos" é novo, sem registros; não volta; é nova, sem histórico | Teste automático; a exclusão à espera, e2e |
| E08-REQ-31, 34 | Edital com matéria, assunto e tópico repetidos e registros nos segundos: colar o próprio edital, nos dois modos | Nada entra nem sai; ids e registros iguais; em "Trocar", o repetido vem logo depois do primeiro | Teste automático |
| E08-REQ-30, 35 | "Direito Civil" [Bens [Posse]] e outra "Direito Civil" [Multa [Juros]]: trocar por `DIREITO CIVIL: 1 Bens. 1.1 Posse.` | Sai a segunda, com "Matérias que saem: Direito Civil (há outra com esse nome na lista)." e sem o aviso 2 | Teste automático e e2e |
| E08-REQ-31 | Edital com "C" e "C#", registros em "C": acrescentar `INFORMÁTICA: 1 C#. 2 C++.` | "C#" mantém o id, "C++" é novo, "C" não muda | Teste automático |
| E08-REQ-28, 29, 34 | Matéria sem nome com um assunto dentro: única em tela; com outra matéria, em "Trocar"; ao ganhar nome na conferência | Sem pergunta, "Encontrei …", e ela fica; fica no fim, sem aviso; passa a contar em "Entram …" | Teste automático e e2e |
| E08-REQ-31 | Texto "Português" com "Língua Portuguesa" no edital | Não casa: entra uma matéria e, em "Trocar", sai a outra | Teste automático |
| E08-REQ-34 | Colar o próprio edital, nos dois modos; excluir uma matéria antiga na conferência de "Acrescentar" | "Nada muda: …"; a frase de "Saem" e os avisos aparecem | Teste automático e e2e |
| E08-REQ-34 | Trocar pelo próprio edital com as matérias em outra ordem; colar o próprio edital e mudar só um peso, ou só um nome; acrescentar uma matéria nova e excluí-la na conferência | "Nada entra nem sai do edital. …" nos três primeiros; "Nada muda: …" no último | Teste automático |
| E08-REQ-35 | Trocar tirando uma matéria salva: na edição e no primeiro acesso; na edição, tirando só um tópico | Avisos 1, 2, 3, 4, 6, 7 e a lista; 1, 2 e a lista; 3, 5, 7 e a lista, com a frase do topo | Teste e2e |
| E08-REQ-35 | Edição: trocar tirando só uma matéria digitada e não salva; tirando uma salva e uma não salva | 1, 2 e a lista; 1, 2, 3, 4, 6, 7 e a lista | Teste e2e |
| E08-REQ-34, 35 | Trocar por `LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência. 1.2 Crase.` e abrir a lista | "Entra 1 tópico. Saem 1 matéria, 1 assunto e 2 tópicos."; "O que sai (4)", fechada; aberta, Língua Portuguesa (fica) → Sintaxe (fica) → Concordância; Direito Administrativo → Atos → Atributos | Teste automático e e2e |
| E08-REQ-35 | Com a lista aberta: excluir um item antigo e desfazer; voltar ao texto e montar de novo | Os nomes mudam e voltam, e ela segue aberta; fechada | Teste e2e |
| E08-REQ-35 | Seguir o aviso 2 com a matéria renomeada e não salva: pôr no texto o nome em tela | A matéria mantém o id e os registros | Teste e2e |
| E08-REQ-35 | 375 px, lista aberta, com um nome de 80 caracteres sem espaço | A página não rola para o lado | Teste e2e |
| E08-REQ-35, 36 | Trocar tirando Direito Administrativo, com um bloco feito e outro em andamento, e salvar | O aviso 6 aparece; os blocos dela saem; todos os registros e a contagem de dias estudados são os de antes | Teste automático e e2e |
| E08-REQ-23 | Trocar, usar e desfazer, nos dois modos; na edição, trocar, usar e "Descartar alterações" | Edital de antes, com os mesmos ids e registros; no primeiro acesso, também no banco | Teste e2e |
| E08-REQ-23 | Primeiro acesso: digitar uma matéria, abrir a importação antes de a gravação responder, deixá-la responder antes de "Usar este edital"; acrescentar, usar, desfazer e recarregar | Uma matéria só de cada, **com o mesmo id da primeira gravação**, depois de usar e depois de desfazer | Teste e2e |
| E08-REQ-23 | Edição: "Salvar edital" com a resposta atrasada e, antes dela, "Colar o texto do edital"; montar, usar e salvar | A importação abre depois da resposta e não some; a lista usada fica na tela, com a barra; ids iguais aos salvos | Teste e2e |
| E08-REQ-23 | O mesmo, com a resposta trazendo falha | A importação abre; ao cancelar, o aviso da falha está na tela, e o edital, como estava | Teste e2e |
| E08-REQ-16 | Conferência em "Acrescentar": excluir "Atributos", digitar outro "Atributos" no mesmo lugar e cancelar | O resumo diz que entra 1 e sai 1; o app pergunta antes de descartar | Teste e2e |
| E08-REQ-17 | Edição, edital salvo e sem mudança: clique na notificação com texto no campo; com a lista aberta | O usuário fica na importação nos dois casos | Teste e2e |
| E08-REQ-01 | Colar os conhecimentos básicos, usar, colar os específicos, usar e salvar uma vez | O edital tem as duas partes | Teste e2e |
| E08-REQ-01, 34 | Com matérias no edital: adicionar uma, deixar sem nome e, sem Tab, clicar uma vez em "Colar o texto do edital"; colar o próprio edital | A importação abre no primeiro clique; "Nada muda: …"; ao cancelar, sem a linha vazia | Teste e2e com mouse |
| INV-11 | Conferência de "Trocar" aberta | Barra "% do edital fechado" à vista, sem mudar até salvar | Teste e2e |

Verify: com registros em duas matérias, trocar o edital por um texto que só traz uma delas. A conferência diz qual sai e o que ocorre com os registros; depois de salvar, a que ficou tem o mesmo peso e o mesmo acerto, e os dias estudados não mudam.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D201 a D204, D206, D209, D210, D212, D213, D217 a D222 e D224 a D235)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- contract — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
- research — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/research-acrescentar-ou-trocar-um-edital-ja-cadastrado/research-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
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
- Decision: 2026-12-26 (agente, D225) — item sem nome não participa da importação: ela não o tira, não o casa e não o conta.
- Decision: 2026-12-26 (agente, D226) — item cujo nome, com os dos pais, está no texto fica, mesmo repetido; só a matéria repetida que fica sem assunto sai.
- Decision: 2026-12-26 (agente, D227) — o aviso de registros é montado por frases, cada uma com a sua condição: tópico que sai não muda o acerto da matéria.
- Decision: 2026-12-26 (agente, D228) — o aviso dos blocos cita sempre o que estiver em andamento.
- Decision: 2026-12-26 (agente, D229) — "+" e "#" colados à direita de uma letra, sem letra depois, fazem parte do nome: "C", "C++" e "C#" são diferentes.
- Decision: 2026-12-26 (agente, D234) — a conferência lista, fechado, o nome de tudo o que sai, sem marcar o que tem registro e sem mudar a API. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D235) — o aviso de nome mudado fala do nome em tela, e a conferência diz quando ficaram tópicos que o texto não traz.
- Decision: 2026-12-25 (agente) — risco alto: um casamento errado pode tirar do edital itens com registros, e, depois de salvar, a tela não os traz de volta.
- Conferência além dos critérios: teste com editais e textos sorteados. Depois de acrescentar, nenhum id de antes falta; nos dois modos, nenhum registro muda, exceto `bloco_id` de bloco apagado com a matéria.
- Na história 1, os testes do E08-REQ-17 não provam sozinhos a condição do texto e da lista no lembrete (App.tsx, useLembrete): ali a edição já tem matérias excluídas e não salvas, que seguram a tela. Aqui a importação abre sobre um edital sem mudança, então teste o clique na notificação nesse estado, com texto no campo e com a lista aberta.
- As D226, D227, D228 e D235 trocam partes das D201, D202 e D221: valem os textos e as condições desta história.
- Reabertura depois da falha: a importação abre também quando "Salvar edital" falha, porque a D219 já esconde os avisos da aba e os devolve ao cancelar.
- Autorizado mudar em `app/e2e/importar.spec.ts` só as asserções provisórias da história 1 que dizem que a entrada some com matéria no edital (linhas 93, 96, 105, 107 e 609 no commit `90f97d8`; a história 3 pode deslocá-las): elas passam a esperar a entrada à vista. Ajuste também os nomes dos dois testes "a entrada só aparece com o edital vazio". Nenhuma outra asserção da história 1 muda.
- O casamento errado não apaga registro, mas o tira de vista: o prejuízo está no caminho do nome ao id. Medidas, armadilhas e onde pôr cada teste: pesquisa desta história.
- Mudanças posteriores (D251, D257 a D260) são da correção 4 e valem no lugar do que esta história diz sobre: item já retirado (agora, só do edital salvo), base da conta, "Nada muda" e "O que já estava no edital continua", tudo excluído, "O que sai", aviso 9 em "Acrescentar", matéria excluída e importada de novo, e dois cliques em "Salvar edital".
