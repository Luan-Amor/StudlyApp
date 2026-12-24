---
id: 1
type: story
title: "Ver a barra do edital em todas as telas"
parent: epic-painel-de-entregas
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10]
okrs: []
invariants: [INV-2, INV-3, INV-4, INV-5, INV-11]
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: ["4.5"]
refined: true
hitl: false
risk: high
---

# Ver a barra do edital em todas as telas

## Description

O usuário vê em qualquer tela quanto do edital já fechou, e a barra muda quando ele registra um bloco. Entrega à história 2 a conta de tópicos fechados.

## Requirements

Fechar e reabrir:

- **E05-REQ-01 — Fecha com 70%:** O app deve considerar fechado o tópico cujo último bloco com 10 ou mais questões novas teve 70% ou mais de acerto limpo.
- **E05-REQ-01 — Sem arredondar:** O app deve comparar o acerto limpo exato com 70%, sem arredondar antes.
- **E05-REQ-01 — Qual é o último:** O app deve tomar como último o bloco de início mais recente e, no empate, o registrado por último.
- **E05-REQ-01 — Bloco pequeno:** SE um bloco tiver menos de 10 questões novas, ENTÃO o app deve ignorá-lo ao fechar ou reabrir tópico.
- **E05-REQ-02 — Assunto todo:** O app deve contar o registro de "O assunto todo" como bloco de cada tópico do assunto.
- **E05-REQ-03 — Assunto sem tópico:** O app deve tratar o assunto sem tópico no edital como um tópico, com todos os registros do assunto.
- **E05-REQ-04 — Reabre:** SE o último bloco válido de um tópico fechado ficar abaixo de 70%, ENTÃO o app deve reabrir o tópico.

Barra:

- **E05-REQ-05 — Peso:** O app deve dividir o peso de cada matéria igualmente entre os tópicos dela e somar a parte dos fechados.
- **E05-REQ-05 — Só o edital atual:** O app deve deixar fora da barra matéria, assunto e tópico retirados do edital.
- **E05-REQ-06 — Para baixo:** O app deve arredondar a barra para baixo, em porcentagem inteira.
- **E05-REQ-06 — Edital completo:** QUANDO todos os tópicos estiverem fechados, o app deve mostrar 100%.
- **E05-REQ-07 — Todas as telas:** O app deve mostrar a barra, com o número escrito, no topo de todas as telas, incluídas as de abertura e de falha.
- **E05-REQ-08 — Depois de registrar:** QUANDO um registro for salvo ou corrigido, o app deve atualizar a barra sem recarregar a página.
- **E05-REQ-08 — Depois de editar:** QUANDO o edital for salvo, o app deve atualizar a barra sem recarregar a página.
- **E05-REQ-08 — Edição não salva:** ENQUANTO houver alteração não salva no edital, o app deve manter a barra do edital salvo.
- **E05-REQ-09 — Cadastro incompleto:** ENQUANTO o cadastro não estiver concluído, o app deve mostrar a barra em 0%.
- **E05-REQ-10 — Falha:** SE a barra não puder ser calculada, ENTÃO o app deve avisar no lugar dela e manter o resto da tela em uso.
- **E05-REQ-10 — Recuperação:** QUANDO uma atualização seguinte der certo, o app deve trocar o aviso pela barra.

## Telas e textos

| Situação | Texto ou aparência |
| --- | --- |
| Barra | "Edital fechado: 25%", com uma faixa fina preenchida na mesma proporção |
| Abrindo | "Edital fechado: …", com a faixa vazia |
| Falha | "Não consegui calcular o edital fechado." |

A barra fica no topo, na largura da página, acima do título, e não é clicável. O preenchimento usa `{colors.ink}` e o fundo, `{colors.line}`: o azul continua só para ação, seleção e foco. O leitor de tela ouve o rótulo e a porcentagem.

## Invariants & Boundaries

- Binding invariants: `INV-2`, `INV-3`, `INV-4`, `INV-5`, `INV-11`
- Must not change: o ciclo, a prioridade e o resumo do registro; o foco e o que está digitado quando a barra se atualiza.
- Fora desta história: painel, totais e horas (história 2); reabrir pelo caderno de erros (épico 6); atualizar a barra de outra aba aberta na hora.

## Verification

Edital dos exemplos: matéria A, peso 30, com 3 tópicos; matéria B, peso 10, com 2 tópicos. Cada tópico de A vale 25%; cada um de B, 12,5%.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-01 | Tópico de A: 10 novas, 7 limpas | Fecha; barra em 25% | Teste automático |
| E05-REQ-01 | Tópico de A: 13 novas, 9 limpas (69,2%) | Não fecha; 0% | Teste automático |
| E05-REQ-01, INV-2 | 10 novas, 8 certas, 1 no chute e 1 com consulta (6 limpas) | Não fecha | Teste automático |
| E05-REQ-01, INV-5 | 9 novas, 9 limpas | Não fecha | Teste negativo |
| E05-REQ-04, INV-5 | Tópico fechado; depois 9 novas, 0 limpas; depois 10 novas, 6 limpas | Continua fechado; depois reabre e a barra cai | Teste automático |
| E05-REQ-01 | Bloco de 10 novas, 0 limpas; depois outro de 10 novas, 7 limpas | Fecha, embora a soma dê 35% | Teste automático |
| E05-REQ-02 | Os 3 tópicos de A no mesmo assunto; "O assunto todo", 14 novas, 10 limpas | Os 3 fecham; 75% | Teste automático |
| E05-REQ-02, 04 | Em seguida, um deles com 10 novas, 5 limpas | Só esse reabre; 50% | Teste automático |
| E05-REQ-03 | Assunto sem tópico ao lado de um assunto com 1 tópico | A matéria conta 2 tópicos; o assunto fecha pelos próprios registros | Teste automático |
| E05-REQ-05 | Fechar 1 tópico de A e 1 de B | 37% (37,5% para baixo) | Teste automático |
| E05-REQ-05 | Excluir do edital a matéria B, com 1 tópico de A e 1 de B fechados | 33%: só A conta | Teste automático |
| E05-REQ-06 | Pesos 20 e 10, 3 tópicos em cada; 1 fechado na de peso 20 (22,2%); todos fechados | 22%; 100% | Teste automático |
| E05-REQ-07 | Passos 1 a 3, tela inicial, "Meu ciclo", "Seu cadastro", tela de falha | A barra aparece em todas, em 1280 e 375 px, sem rolagem lateral | Teste e2e |
| E05-REQ-08 | Registrar bloco que fecha o tópico; "Corrigir registro" | 25%; volta a 0% ao corrigir, sem recarregar | Teste e2e |
| E05-REQ-08 | Digitar um tópico novo em A sem salvar; salvar | Barra igual; depois 18% (30 ÷ 40 ÷ 4 = 18,75%) | Teste e2e |
| E05-REQ-09 | Primeiro acesso, com o edital pela metade | 0% | Teste e2e |
| E05-REQ-10 | Só a busca da barra falha; depois volta | Aviso no lugar da barra, com registrar e editar funcionando; a barra volta | Teste e2e |

Verify: Com duas matérias de pesos 30 (3 tópicos) e 10 (2 tópicos), registrar 10 novas e 7 certas em um tópico da primeira leva a barra de 0% a 25% em todas as telas.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-painel-de-entregas/epic-painel-de-entregas.md, sections Requirements e Notes
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, section Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Risco high: esta conta é a métrica-mãe do app. Conferência extra: comparar a barra com uma conta à mão em um banco com pelo menos 10 registros.
- Decision: 2026-12-24 — a barra fica no topo, não é clicável e tem preenchimento escuro, em vez de verde ou azul (usuário aprovou).
- Decision: 2026-12-24 — se todos os tópicos de um assunto saírem do edital, ele passa a contar como um tópico, com todos os registros que já tinha (usuário aprovou).
- Correção: 2026-12-24 — os exemplos diziam 5% por tópico de B e 30% no total; a regra aprovada (peso dividido por igual) dá 12,5% e 37%. A regra não mudou.
- Sem dependência npm nova e sem mudança no banco.
