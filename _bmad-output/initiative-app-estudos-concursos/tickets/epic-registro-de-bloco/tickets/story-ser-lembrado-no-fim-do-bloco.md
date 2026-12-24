---
id: 4
type: story
title: "Ser lembrado no fim do bloco"
parent: epic-registro-de-bloco
covers: [E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34, E04-REQ-35]
okrs: []
invariants: []
context:
  - _bmad-output/initiative-app-estudos-concursos/glossary.md
  - _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
  - _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md
after: [3]
refined: true
hitl: false
risk: low
---

# Ser lembrado no fim do bloco

## Description

No fim previsto do bloco o app lembra de registrar, no título da aba, na tela inicial e, se o usuário permitir, em uma notificação do sistema. O lembrete leva ao registro da história 2.

## Requirements

Lembrete na página:

- **E04-REQ-31 — Título da aba:** QUANDO chegar o fim previsto, o app deve mudar o título da aba em qualquer tela, até o bloco sair de andamento.
- **E04-REQ-31 — Tela inicial:** QUANDO chegar o fim previsto, o painel do bloco deve trocar a nota "Quando terminar, registre o resultado. Leva uns 10 segundos." pelo texto do lembrete, com o formulário aberto ou fechado.
- **E04-REQ-31 — Horário passado:** SE o fim previsto já passou no mesmo dia do início, ENTÃO o app deve escrever a linha de horário no passado.
- **E04-REQ-31 — Página aberta depois:** SE a página for aberta ou recarregada depois do fim, ENTÃO o app deve mostrar título e texto, sem notificação.
- **E04-REQ-31 — Sem lembrete:** SE o bloco não tiver hora de início ou não tiver assunto no banco, ENTÃO o app não deve mostrar lembrete nem "Avisar no fim do bloco".

Notificação:

- **E04-REQ-32 — Uma vez:** ONDE houver permissão, o app deve enviar no máximo uma notificação por início de bloco, de página aberta antes do fim.
- **E04-REQ-32 — Duas abas:** SE houver duas abas abertas, ENTÃO o usuário deve ver uma notificação só.
- **E04-REQ-32 — Aba escondida ou suspensão:** QUANDO a aba escondida ou o computador voltar depois do fim, o app deve notificar se ainda não notificou.
- **E04-REQ-32 — Clique:** QUANDO o usuário clicar na notificação, o app deve trazer a aba para a frente, na tela inicial.
- **E04-REQ-32 — Cadastro não salvo:** SE houver alteração não salva no cadastro, ENTÃO o clique deve só trazer a aba para a frente.
- **E04-REQ-32 — Conferir antes:** QUANDO for notificar, o app deve conferir se o mesmo bloco ainda está em andamento; se não estiver, não notifica.
- **E04-REQ-32 — Conferência falhou:** SE essa conferência falhar, ENTÃO o app deve notificar mesmo assim.
- **E04-REQ-33 — Oferta:** ENQUANTO o fim não chegou, o navegador ainda não perguntou e o formulário está fechado, o painel deve mostrar "Avisar no fim do bloco".
- **E04-REQ-33 — Pedido:** O app deve pedir permissão só quando o usuário acionar "Avisar no fim do bloco".
- **E04-REQ-33 — Sem decisão:** SE o usuário fechar o pedido sem decidir, ENTÃO o app deve manter o botão, sem mensagem.
- **E04-REQ-33 — Resposta tardia:** SE a resposta ao pedido vier depois do fim, ENTÃO o app não deve prometer o aviso nem notificar esse início.
- **E04-REQ-34 — Negada:** QUANDO o usuário negar a permissão, o app deve dizer onde o lembrete vai aparecer.
- **E04-REQ-34 — Sem oferta:** SE a permissão já foi dada ou negada, ou o navegador não tem notificações, ENTÃO o app não deve mostrar o botão.
- **E04-REQ-35 — Fim do lembrete:** QUANDO o bloco for registrado ou desfeito, o app deve cancelar o lembrete, fechar a notificação e devolver o título da aba.
- **E04-REQ-35 — Registro corrigido:** QUANDO um registro corrigido puser o bloco em andamento depois do fim, o app deve mostrar título e texto de novo, sem notificação, mesmo que nenhuma tenha saído.
- **E04-REQ-35 — Corrigido antes do fim:** QUANDO um registro corrigido puser o bloco em andamento antes do fim, o app deve lembrar e notificar no fim previsto.
- **E04-REQ-35 — Outra aba:** QUANDO outra aba registrar ou desfizer o bloco, o app deve retirar título, texto e notificação sem mudar o resto do painel.
- **E04-REQ-35 — Corrigido em outra aba:** QUANDO outra aba corrigir o registro, a aba que ainda mostra o bloco deve voltar a lembrar dele, sem notificação se o fim já passou.

## Telas e textos

Nomes e horas são exemplos.

| Situação | Texto |
| --- | --- |
| Título da aba, normal | "Studly" |
| Título da aba, depois do fim | "Registrar bloco · Studly" |
| Painel, depois do fim, no lugar da nota, com o formulário aberto ou fechado | "O fim previsto chegou. Registre o bloco quando terminar." |
| Linha de horário, depois do fim, no mesmo dia | "Começou às 14:05. O fim previsto era 15:01." |
| Linha de horário, início em outro dia | Sem mudança: segue a história 3.1 |
| Notificação | Título "Fim previsto do bloco"; texto "Raciocínio Lógico, Porcentagem. Registre o resultado." |
| Bloco com assunto retirado | Texto "Raciocínio Lógico. Registre o resultado." |
| Botão discreto, antes do fim, com o formulário fechado | "Avisar no fim do bloco" |
| Permissão dada, antes do fim, com o formulário fechado, no lugar do botão | "O aviso vai aparecer às 15:01." |
| Permissão negada, antes do fim, com o formulário fechado, no lugar do botão | "O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba." |
| Pedido fechado sem decidir | Sem mensagem; o botão continua |

Sem som próprio, sem "adiar" e sem repetição. "Registrar bloco" continua o único botão primário.

## Invariants & Boundaries

- Binding invariants: nenhum próprio.
- Must not change: o bloco continua em andamento depois do fim, até o usuário agir; o formulário e o rascunho da história 2.
- Fora desta história: contagem de tempo e pausa (épico 7); aviso com o app fechado ou no celular.

## Verification

Os testes usam relógio e notificação simulados no navegador.

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-31 | Bloco de 56 min começado às 14:05; relógio vai a 15:01, na tela inicial e em "Meu ciclo" | Título novo nas duas; na inicial, texto e horário no passado | Teste e2e |
| E04-REQ-31 | Recarregar às 15:10; recarregar às 14:30 e esperar o fim | Título e texto sem notificação; no segundo caso, com notificação | Teste e2e |
| E04-REQ-31 | Bloco sem hora de início; bloco sem assunto no banco | Título "Studly", sem lembrete, sem botão de aviso, sem erro; no segundo, o painel continua mandando desfazer o início | Teste negativo |
| E04-REQ-31 | Início às 23:40, fim às 00:20 do dia seguinte | Lembrete às 00:20; linha de horário como na história 3.1 | Teste automático |
| E04-REQ-31 | O fim chega com o formulário aberto e campos preenchidos; "Voltar" | Texto do lembrete nos dois estados, sem a nota; digitado e foco iguais quando o fim chega | Teste e2e |
| E04-REQ-32 | Permissão dada; o fim chega e passam mais 10 minutos | Uma notificação, com os textos certos | Teste e2e |
| E04-REQ-32 | Duas abas abertas | As duas usam a mesma identificação, e uma troca a outra | Teste e2e |
| E04-REQ-32 | Relógio salta de 14:30 para 16:00 | Uma notificação ao voltar | Teste e2e |
| E04-REQ-32 | Clique, em "Meu ciclo"; clique com cadastro não salvo | Vai à tela inicial; fica no cadastro, com o digitado | Teste e2e |
| E04-REQ-32 | Outra aba registra antes do fim; servidor parado no fim | Sem notificação e estado novo; com notificação | Teste e2e |
| E04-REQ-33/34 | Permissão ainda não pedida: abrir, começar, acionar o botão e aceitar; repetir e negar | Nenhum pedido antes do clique; texto certo em cada caso; o botão some | Teste e2e |
| E04-REQ-33 | Pedido fechado sem decidir | O botão continua, sem mensagem; acionar de novo pede de novo | Teste e2e |
| E04-REQ-33 | Permissão aceita só depois do fim | Sem "O aviso vai aparecer às 15:01." e sem notificação | Teste e2e |
| E04-REQ-33 | Abrir o formulário antes do fim; "Voltar" | O botão, ou a resposta ao pedido, some e volta | Teste e2e |
| E04-REQ-34 | Navegador sem notificações; permissão negada antes | Sem botão; título e texto funcionam | Teste e2e |
| E04-REQ-35 | Registrar depois do fim; desfazer depois do fim; desfazer antes do fim | Título "Studly", notificação fechada; no último caso, nada aparece na hora | Teste e2e |
| E04-REQ-35 | Registrar depois do fim e corrigir | Título e texto voltam; nenhuma notificação nova | Teste e2e |
| E04-REQ-35 | Fim às 15:01: registrar às 14:50 e corrigir às 15:05; registrar às 14:50 e corrigir às 14:55 | Título e texto, sem notificação; no segundo caso, uma notificação às 15:01 | Teste e2e |
| E04-REQ-35 | Outra aba registra, ou desfaz, depois do fim | Na antiga: título "Studly", notificação dela fechada, nota no lugar do lembrete, bloco e botões iguais, nenhuma busca | Teste e2e |
| E04-REQ-35 | Outra aba registra depois do fim e corrige | Na antiga, título e texto voltam, sem notificação nova | Teste e2e |

Verify: Com um bloco em andamento e a aba em segundo plano, o fim previsto muda o título da aba e, com permissão, mostra uma notificação; registrar o bloco retira o lembrete.

## References

- parent — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/epic-registro-de-bloco.md, sections Requirements e Notes
- decisions — _bmad-output/initiative-app-estudos-concursos/tickets/epic-registro-de-bloco/decisoes-autonomas.md (D7, D13, D14, D24, D35 a D40)
- companion — _bmad-output/initiative-app-estudos-concursos/glossary.md
- architecture — _bmad-output/initiative-app-estudos-concursos/decisao-tecnologia-e-dados.md, sections Modelo de dados e Termos do glossário no modelo
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/DESIGN.md
- design — _bmad-output/initiative-app-estudos-concursos/tickets/epic-onboarding/ux-epic-onboarding/EXPERIENCE.md, sections Estados por tela, Voice and Tone

## Notes

- Decision: 2026-12-23 (agente, D13) — o lembrete muda o título da aba e o painel e, com permissão, envia uma notificação do sistema; a permissão só é pedida em "Avisar no fim do bloco".
- Decision: 2026-12-23 (agente, D14) — a notificação sai uma vez por início, só de página aberta antes do fim; sem repetir nem adiar.
- Decision: 2026-12-23 (agente, D24) — quatro histórias, com a exclusão do edital antes do registro, para que ele nunca exista com a edição quebrada.
- Decision: 2026-12-23 (agente) — a história 4 espera também a 3: as duas mudam a mesma tela, e corrigir um registro põe de novo em andamento um bloco que o lembrete acompanha.
- Decision: 2026-12-23 (agente, D35) — registrar, desfazer ou corrigir em uma aba atualiza o lembrete das outras na hora, sem busca e sem mudar o resto do painel.
- Decision: 2026-12-23 (agente, D36) — bloco sem assunto no banco não tem lembrete, como o bloco sem hora de início.
- Decision: 2026-12-23 (agente, D37) — pedido de permissão fechado sem decidir mantém o botão, sem mensagem.
- Decision: 2026-12-23 (agente, D38) — depois do fim, o lembrete substitui a nota do painel e aparece também com o formulário aberto.
- Decision: 2026-12-23 (agente, D39) — bloco corrigido depois do fim mostra título e texto, sem notificação atrasada.
- Decision: 2026-12-23 (agente, D40) — "Avisar no fim do bloco" e a resposta ao pedido só aparecem com o formulário fechado.
- Sem dependência npm nova e sem mudança no banco ou nos dados (D13).
- A linha de horário depois do fim muda um texto da história 3.1 (D14); os testes que o procuram mudam por decisão.
- Fontes sobre notificações e aba em segundo plano: D13 e D14 em `decisoes-autonomas.md`.
- Risco low: só tela. Se falhar, o usuário ainda registra pela tela inicial.
