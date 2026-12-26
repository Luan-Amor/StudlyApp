---
id: 4
type: bug
title: "Trocar o edital em partes e mudar a tela durante \"Salvar\" perdem vínculo e mudanças"
parent: epic-importar-edital
covers: [E08-REQ-23, E08-REQ-31, E08-REQ-32, E08-REQ-34, E08-REQ-35, E08-REQ-36, E08-REQ-38]
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [2]
refined: true
hitl: false
risk: high
severity: P1
---

# Trocar o edital em partes e mudar a tela durante "Salvar" perdem vínculo e mudanças

## Description

R1: na edição, quem troca o edital em duas partes antes de salvar perde de vista os registros do que volta na segunda parte, e a conferência diz que nada sai. R2: a resposta de "Salvar edital" apaga o que o usuário mudou depois do clique e diz "Alterações salvas.". Nos dois casos, nada pode se perder sem que a tela diga.

## Reproduction

R1, reproduzido pela retrospectiva em `ec70ef0`, com Língua Portuguesa e Direito Administrativo salvos e com registros:

1. "Trocar" com o texto só de Língua Portuguesa e "Usar este edital".
2. Sem salvar, "Acrescentar" com o texto de Direito Administrativo e "Usar este edital".
3. Informar o peso e "Salvar edital".

- Atual: a segunda conferência diz "O que já estava no edital continua."; a matéria salva é retirada com os registros, e nasce outra, igual e vazia.
- Esperado: volta a própria matéria, com id, peso, Base, registros e blocos.
- Excluir uma matéria e importar outra de mesmo nome antes de salvar tem hoje o mesmo efeito.

R2, reproduzido com a resposta segurada e, num edital de 85 matérias, sem segurar:

1. Acione "Salvar edital" e, antes da resposta, digite outro peso, exclua uma matéria ou desfaça a importação.

- Atual: a tela volta ao que foi enviado, com "Alterações salvas." e sem "(não salvo)".
- Esperado: a mudança fica na tela, como não salva.

## Cause Hypothesis

- R1: a importação só conhece o edital em tela (`Importar.tsx`, `antes`), e a diferença é contra ele (`juntar.ts`). O item salvo que saiu da tela não é candidato.
- R2: `salvarAba` (`App.tsx`) troca a seção da tela pela resposta, sem olhar o que mudou desde o envio.

## Acceptance Criteria

As regras completas estão nas D251 e D257 a D260. "Guardado" é o item salvo cujo id não está em lugar nenhum da tela.

O que volta (R1, D251):

- **BUG-01 (E08-REQ-31) — Volta antes de salvar:** Na edição, SE o texto trouxer item guardado, com os mesmos pais, ENTÃO o app deve devolver o próprio item.
- **BUG-02 (E08-REQ-32) — O que volta:** QUANDO um item voltar, o app deve manter id, nome, peso, Base, registros e blocos.
- **BUG-03 (E08-REQ-31) — Tela primeiro:** O app deve casar o texto primeiro com a tela e só depois com os guardados, pela ordem da D251.
- **BUG-04 (E08-REQ-31) — Volta em parte:** QUANDO uma matéria voltar, o app deve trazer só os assuntos e tópicos que o texto tem.
- **BUG-05 (E08-REQ-31) — Sem subitem:** SE o assunto que volta vier sem subitem no texto, ENTÃO o app deve trazer todos os tópicos salvos, com o aviso 9.
- **BUG-06 (E08-REQ-31) — Id único:** O app não deve pôr o mesmo id em dois itens do edital.
- **BUG-07 (E08-REQ-31) — Digitado à mão:** QUANDO o usuário digitar o nome de um item excluído, o app deve criar item novo.

O que a conferência diz (R1, D257 e D258):

- **BUG-08 (E08-REQ-34) — Quatro grupos:** Na edição, a conferência deve contar à parte o que entra, o que volta, o que sai e o que já tinha saído.
- **BUG-09 (E08-REQ-34) — Sem engano:** SE algo do edital salvo for sair, ENTÃO a conferência não deve dizer que tudo continua ou que nada muda.
- **BUG-10 (E08-REQ-35) — Já tinha saído:** SE um item salvo já tiver saído da tela, ENTÃO o app deve incluí-lo em "O que sai" e nos avisos 1 a 7.
- **BUG-11 (E08-REQ-35) — Tudo excluído:** SE todas as matérias salvas tiverem sido excluídas, ENTÃO a conferência deve mostrar o que sai, sem perguntar.
- **BUG-12 — Primeiro acesso:** No primeiro acesso, o app deve continuar a contar só o que entra e o que sai, como hoje.

Mudança durante o salvamento (R2, D259 e D260):

- **BUG-13 (E08-REQ-38) — Fica na tela:** SE o usuário mudar algo antes da resposta, ENTÃO o app deve manter a mudança e mostrá-la como não salva.
- **BUG-14 (E08-REQ-23, E08-REQ-38) — Ids da resposta:** QUANDO o salvamento responder, o app deve pôr os ids recebidos nos itens da tela e da barra "Desfazer".
- **BUG-15 (E08-REQ-38) — Um por vez:** ENQUANTO um salvamento estiver sem resposta, o app não deve enviar outro; o segundo clique espera.
- **BUG-16 (E08-REQ-38) — Só a seção:** QUANDO o salvamento responder, o app deve mudar só a seção enviada.
- **BUG-17 (E08-REQ-38) — Entrar na edição:** SE houver salvamento sem resposta, ENTÃO "Editar cadastro" deve esperá-la antes de abrir.
- **BUG-18 (E08-REQ-38) — Sem puxar de volta:** SE o usuário sair antes da resposta, ENTÃO o app não deve trocar a tela em que ele está.
- **BUG-19 (E08-REQ-38) — Onde vale:** O app deve aplicar essas regras ao edital, à data da prova, à semana-tipo e ao que "Meu ciclo" pede.
- **BUG-20 (E08-REQ-38) — Tentar de novo:** QUANDO um salvamento falhar, "Tentar de novo" deve salvar a aba que falhou, mesmo com outra aberta.
- **BUG-21 — Importação espera:** O app deve continuar a esperar o salvamento antes de abrir a importação.

## Telas e textos

O resumo, na edição, junta as frases abaixo nesta ordem. Grupo com zero não aparece, parte com zero também não, e o verbo concorda:

| Grupo | Condição | Texto |
| --- | --- | --- |
| Entra | Na lista; não estava na tela nem no salvo | "Entram 1 matéria, 1 assunto e 1 tópico." |
| Volta | Na lista e no salvo; não estava na tela | "Voltam 1 matéria, 1 assunto e 1 tópico." / "Volta 1 tópico." |
| Sai | Estava na tela; não está na lista | "Saem 1 matéria, 1 assunto e 1 tópico." / "Sai 1 tópico." |
| Já tinha saído | No salvo; não estava na tela nem está na lista | "Antes desta importação, já tinham saído 1 matéria, 1 assunto e 1 tópico, que saem ao salvar." / "Antes desta importação, já tinha saído 1 tópico, que sai ao salvar." |

- "O que já estava no edital continua." só fecha o resumo se nada sai nem já tinha saído, e algo entra ou volta.
- Só com o último grupo, o resumo começa por "Esta importação não muda nada." (lista igual à tela) ou "Esta importação só muda a ordem ou o que você corrigiu aqui."
- "Nada muda: …" e "Nada entra nem sai do edital. …" só com os quatro grupos em zero.
- "O que sai (n)" soma "Sai" e "Já tinha saído", sem repetir item. O que já tinha saído aparece dentro do pai dele, com o nome salvo.
- Com tudo excluído: "Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso.", seguido da frase "Antes desta importação, …", se houver.
- Resposta com mudança depois do clique: "Alterações salvas. O que você mudou depois ainda não foi salvo." Sem mudança: "Alterações salvas.", como hoje.

## Invariants & Boundaries

- Must not change: o banco, a API, `lembrete.ts` e `e2e/app.ts`; a leitura do texto; o primeiro acesso; as recusas e os avisos de falha; a exclusão do épico 4.
- Fora deste ticket: procurar item que já saiu do edital salvo; sinônimos; a aba antiga (R4 do épico 4); matéria repetida que fica vazia ao trocar.
- Este ticket mexe no vínculo entre itens e registros: nenhum registro pode mudar ao importar e salvar, exceto `bloco_id` de bloco que saiu com a matéria.

## Verification

Partida: o edital de partida da história 2, salvo e com ciclo, com registros em "Concordância" e "Atos". Texto LP: `LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.` Texto DA: `DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.` "Segurada" é a resposta de salvar retida pelo teste.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| BUG-01, 02, 08, 09 | Trocar por LP, usar, acrescentar DA, usar | "Voltam 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua."; sem avisos e sem "O que sai"; peso 25; aba sem "(não salvo)"; ao salvar, edital, ids, registros e número de blocos iguais aos de antes | Teste automático e e2e |
| BUG-09, 10 | Trocar por LP, usar, acrescentar `INFORMÁTICA: 1 Redes.` | "Entram 1 matéria, 1 assunto e 1 tópico. Antes desta importação, já tinham saído 1 matéria, 1 assunto e 1 tópico, que saem ao salvar."; avisos 1, 2, 3, 4, 6 e 7; "O que sai (3)" | Teste automático e e2e |
| BUG-09 | Trocar por LP, usar, trocar por LP | "Esta importação não muda nada. Antes desta importação, já tinham saído …" | Teste automático e e2e |
| BUG-08 | Trocar por LP, usar, trocar por DA | "Voltam 1 matéria, 1 assunto e 1 tópico. Saem 1 matéria, 1 assunto e 2 tópicos."; DA com o id de antes | Teste automático |
| BUG-01 | Excluir DA e, com a barra "Desfazer" à espera, acrescentar DA, usar e salvar | Mesmos ids de matéria, assunto e tópico; peso 25 | Teste e2e |
| BUG-11 | Excluir as duas e colar DA | Sem pergunta; "Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso. Antes desta importação, já tinham saído 1 matéria, 1 assunto e 2 tópicos, que saem ao salvar."; "O que sai (4)"; DA com o id de antes | Teste e2e |
| BUG-04, 08 | Excluir DA; acrescentar `DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos. 1.2 Espécies. 2 Poderes.` | "Entram 1 assunto e 1 tópico. Voltam 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua." | Teste automático |
| BUG-05 | Excluir DA; acrescentar `DIREITO ADMINISTRATIVO: 1 Atos. 2 Poderes.` | "Entra 1 assunto. Voltam …"; "Atributos" volta, com o aviso 9 | Teste automático |
| BUG-01 | Excluir "Regência"; acrescentar `LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência.` | "Volta 1 tópico. O que já estava no edital continua."; id de antes | Teste automático |
| BUG-09, 10 | Excluir "Regência"; acrescentar `LÍNGUA PORTUGUESA: 1 Sintaxe.` | "Esta importação não muda nada. Antes desta importação, já tinha saído 1 tópico, que sai ao salvar."; avisos 3, 5 e 7 | Teste automático |
| BUG-03, 06 | Renomear DA para "Direito Público"; acrescentar DA | Entra matéria nova; a renomeada mantém o id; nenhum id repetido | Teste automático |
| BUG-07 | Excluir DA, digitar "Direito Administrativo" à mão, acrescentar DA | A digitada fica sem o id antigo; "Matérias que saem: Direito Administrativo (há outra com esse nome na lista)." | Teste automático |
| BUG-01, 06, 09, 10 | Sorteio em `server/juntar.test.ts`: editais com repetidos e registros, até 3 importações nos dois modos, exclusões no meio e salvar no fim | Nenhum id nem chave repetidos; nenhum item novo no lugar de um guardado igual; tudo o que o salvamento tira estava em "O que sai"; nenhum "continua" nem "Nada" se algo salvo sai; colar de novo o mesmo texto não muda nada; registros iguais no banco | Teste automático |
| BUG-13, 14 | Segurada, com uma matéria nova enviada: mudar o peso de LP para 33 e soltar | Peso 33, com o foco no campo; a frase nova; "(não salvo)"; banco com 20; ao salvar de novo, 33 e a matéria nova com o mesmo id | Teste e2e |
| BUG-13, 14 | Segurada: excluir DA; soltar; "Desfazer"; salvar | DA fora da tela, com a barra à vista; depois, os mesmos ids | Teste e2e |
| BUG-13, 14 | Trocar por LP, usar, salvar com a resposta segurada, "Desfazer", soltar; salvar | Tela com LP e DA e "(não salvo)"; banco só com LP; depois, ids e registros de antes | Teste e2e |
| BUG-13 | Segurada: "Descartar alterações"; soltar | O edital de antes na tela, "(não salvo)" | Teste e2e |
| BUG-15 | Matéria nova; três cliques em salvar com a primeira resposta segurada | Um pedido por vez, dois ao todo; a matéria existe uma vez no banco | Teste e2e |
| BUG-16 | Segurada: ir a "Data da prova", mudar a data; soltar | A data fica, com "(não salvo)"; a aba Edital, limpa; sem "Alterações salvas." | Teste e2e |
| BUG-17, 18 | Segurada: sair e acionar "Editar cadastro"; soltar | Só abre depois da resposta, com o que foi salvo | Teste e2e |
| BUG-18, 19 | Segurada em "Meu ciclo": mudar o campo e soltar; em outra vez, sair antes da resposta | Fica nos campos, com a frase nova; não volta a "Meu ciclo" | Teste e2e |
| BUG-13, 20 | Resposta que falha: com mudança depois do clique; com outra aba aberta | Tudo na tela; "Tentar de novo" salva a aba que falhou | Teste e2e |

Verify: com registros em duas matérias, trocar o edital em duas partes e salvar deixa tudo como estava, e a barra "% do edital fechado" não muda.

## References

- retrospective — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/epic-importar-edital-retrospective.md, section Findings (R1 e R2)
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/decisoes-autonomas.md (D201, D202, D210, D220, D225 a D227, D234, D235, D251 e D257 a D260)
- story — _bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/tickets/story-acrescentar-ou-trocar-um-edital-ja-cadastrado.md, sections Telas e textos e Verification
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Edital

## Notes

- Decision: 2026-12-26 (agente, D251) — na edição, o que saiu da tela e volta no texto antes de salvar é o próprio item salvo, com id, peso, Base, registros e blocos. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D257) — a conferência separa o que entra, volta, sai e já tinha saído, contra a tela e contra o salvo. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D258) — com todas as matérias salvas excluídas, a importação não pergunta, mas mostra o que sai.
- Decision: 2026-12-26 (agente, D259) — o que muda depois do clique em salvar fica na tela, como não salvo, e recebe só os ids da resposta. O usuário deve conferir.
- Decision: 2026-12-26 (agente, D260) — um salvamento por vez; a resposta mexe só na seção enviada e não puxa o usuário de volta.
- Decision: 2026-12-26 (agente) — risco alto: um casamento errado tira registros de vista, e a troca da resposta mexe em todas as abas da edição.
- Onde este ticket e a história 2 divergem, vale este.
- Testes que mudam por decisão, e só estes (linhas do commit `38c6ebc`): em `app/e2e/juntar.spec.ts`, "matéria excluída com a barra "Desfazer" à espera não volta pelo nome" (247) passa a esperar os mesmos ids, "Voltam …" e o peso 25 já preenchido, sem digitá-lo; "com dois "Salvar edital" à espera" (582) passa a ver um pedido por vez. Em `app/e2e/importar.spec.ts` (142, 185 e 235), o resumo ganha, só na edição, a frase do que já tinha saído. Ajuste os nomes dos testes que ficarem falsos.
- Armadilha: "Editar cadastro" à espera lê o salvo antes de a tela redesenhar. A referência do salvo tem de mudar junto com a resposta.
- O comentário de `copia` (`app/web/src/api.ts`) diz "chaves novas", e ela mantém as chaves: corrija-o. O de `abrirImportacao` precisa do motivo novo (D260).
- Não exercitados no protótipo do decisor: mudança durante o pedido em "Meu ciclo", falha com outra aba aberta e "Tentar de novo" na aba que falhou. Dê atenção a eles.
- Ao concluir, marque `resolved` em `deferred-work.md` o item sobre o que se digita entre "Salvar edital" e a resposta.
