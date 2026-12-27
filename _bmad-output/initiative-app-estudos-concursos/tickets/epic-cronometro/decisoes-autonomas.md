# Decisões autônomas — epic-cronometro

Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. A numeração continua a do épico 6 (D49 a D68). "D5 do épico 4" e semelhantes estão em `tickets/epic-registro-de-bloco/decisoes-autonomas.md`.

Nomes usados em D69 a D86:

- **Contado**: tempo desde o início, menos as pausas não devolvidas, entre 0 e a duração do bloco. Em segundos.
- **Sinal**: último uso de teclado, mouse ou touchpad no computador, em qualquer programa.
- **Pausa sua**, **pausa por inatividade**, **pausa do Pomodoro**: os três tipos de pausa. "Aberta" = sem hora de fim.
- **Estados**: contando, pausado por você, pausado por inatividade, na pausa do Pomodoro, terminado.

## Exemplos completos

Bloco de 56 min começado às 14:05:00. Último sinal às 14:20:00; volta a mexer às 14:27:00.

| | Simples | Pomodoro (focos de 25 e 31 min) |
| --- | --- | --- |
| Pausa por inatividade percebida | 14:25, com 15 min contados | igual |
| Pausa gravada | 14:20 a 14:27, 7 min | igual |
| Pausa do Pomodoro | — | 14:37 a 14:42, 5 min |
| Contado às 14:30 | 18 min; faltam 38 | 18 min; faltam 7 para a pausa |
| Termina | 15:08 | 15:13 |
| Conta | 63 = 56 + 7 | 68 = 56 + 7 + 5 |
| Tempo no registro | 56, `ajustado` 0 | 56, `ajustado` 0 |
| Com "Eu estava estudando" às 14:28 | termina às 15:01 | pausa de 14:30 a 14:35; termina às 15:06 |

Conferido em 2026-12-25 com um script que simula as regras, sem banco nem telas. Nos dois modos, com e sem devolução, o contado termina em 56.

## D69 — O que é inatividade e como se detecta
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: O que conta como inatividade, como o app percebe, e o que ocorre com quem estuda em outra aba ou janela?
- Decisão: Inatividade é ficar sem usar teclado, mouse ou touchpad no computador inteiro. Usar outra aba, outra janela ou outro programa conta como atividade.
  - O servidor local lê o tempo ocioso do GNOME: `gdbus call --session --dest org.gnome.Mutter.IdleMonitor --object-path /org/gnome/Mutter/IdleMonitor/Core --method org.gnome.Mutter.IdleMonitor.GetIdletime`, em milissegundos. Sem shell, com prazo de 2 s.
  - Lê a cada 30 s, só com um bloco com cronômetro em andamento e não terminado. Sem cronômetro, nunca chama. Sinal = agora − tempo ocioso, em segundos; só vale como novo se avançar mais de 1 s. **Alterado pela D96:** lê também nos limites de 5 e de 30 min.
  - Começar, Pausar, Continuar, "Eu estava estudando" e "Voltar ao foco" também valem como sinal.
  - O que cada caso faz:

    | Caso | Resultado |
    | --- | --- |
    | QConcursos em outra aba, outro programa | conta |
    | Ler sem tocar em nada, estudar no papel, ver vídeo sem tocar em nada | conta até 5 min; depois pausa (D70) e pode ser devolvido (D71) |
    | Tela bloqueada ou apagada | não é regra à parte: vale a falta de sinal |
    | Aba ou navegador fechado, com o app rodando | não muda nada: quem lê é o servidor |
    | Computador suspenso ou desligado, app fechado | sem sinal nesse período: vale a mesma regra de 5 min |

  - Plano B: três leituras seguidas com falha (outro sistema, `gdbus` ausente) = sem detecção. O app usa a hora de cada leitura como sinal, então suspensão e app fechado continuam a ser descontados. O painel mostra: "Este computador não informa quando você para. Pause o cronômetro ao parar." Uma leitura que dê certo tira o texto. Contar para sempre continua impossível, pelo fim (D76). **Alterado pela D101:** leitura que falha não termina pausa por inatividade, e a ausência de 5 min ou mais já pausa na primeira falha.
  - Nos testes, `start()` recebe o relógio e a leitura de ociosidade; os e2e sobem o servidor por um arquivo de `app/e2e` que os controla. Nenhuma variável de teste entra no app do usuário.
- Motivo: É a única forma que não pausa quem está no QConcursos, não pede outra permissão, vale em qualquer navegador e não depende de a aba estar aberta. O app é de um usuário, neste computador.
- Descartadas: eventos na página — pausaria todo bloco de questões; Idle Detection API — boa, mas experimental, só em Chrome e Edge, com permissão própria, e exige uma página viva para detectar; a documentação não garante o funcionamento em aba escondida, e não testei; perguntar "Ainda está estudando?" a cada X min — interrompe quem estuda, e a leitura do sistema já responde; usar as duas leituras — dois caminhos para testar sem ganho neste computador.
- Fontes: ideas.md:108 e 76; medido neste computador em 2026-12-25 (GNOME Shell 46, Wayland): o comando respondeu em 5 ms, 331477 e, 5 s depois, 336496; https://raw.githubusercontent.com/GNOME/mutter/main/data/dbus-interfaces/org.gnome.Mutter.IdleMonitor.xml; https://sources.debian.org/src/chromium/138.0.7204.183-1/ui/ozone/platform/wayland/host/wayland_screen.cc (o Chromium inclui o mesmo monitor do Mutter); https://wicg.github.io/idle-detection/ (mínimo de 60 s, clique para pedir, sinais do sistema inteiro, contexto seguro); https://developer.chrome.com/docs/capabilities/web-apis/idle-detection (Chrome 94, Edge 114; sem Firefox)
- Para trocar: a leitura fica em uma função só do servidor; outra fonte entra no lugar dela.

## D70 — Minutos sem sinal
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Quantos minutos sem interação contam como inatividade? Dá para mudar?
- Decisão: 5 minutos, fixos, sem campo na tela. Com 4 min 59 s, nada acontece. A regra é a distância entre dois sinais, ou entre o último sinal e agora.
- Motivo: Neste computador a tela apaga com 5 min sem uso, então quem lê na tela já precisa mexer antes disso. Um erro custa pouco: o cronômetro volta sozinho (D72) e o tempo pode ser devolvido (D71).
- Descartadas: 2 ou 3 min — pausa no meio de uma questão resolvida no papel; 10 ou 15 min — em bloco de 15 min, quase nunca pausaria; campo para mudar — mais uma decisão para uma preferência que ainda não se conhece.
- Fontes: `gsettings get org.gnome.desktop.session idle-delay` = 300, lido em 2026-12-25; ideas.md:76; blocos de 15 a 60 min. Não achei documentação oficial com o padrão de outros cronômetros; uma tabela de terceiros cita de 5 a 10 min (https://rize.io/blog/idle-detection-tutorials-and-more).
- Para trocar: uma constante em `app/shared`; nada gravado muda.

## D71 — O que se desconta e "Eu estava estudando"
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Desconta desde o último sinal ou desde a detecção? Como a pessoa devolve o tempo?
- Decisão: Desconta tudo desde o último sinal, sem tolerância. Ausência de menos de 5 min conta inteira.
  - A pausa por inatividade nunca começa antes do início do bloco nem do fim da pausa anterior.
  - Depois dela, o painel mostra: "Você ficou 7 min sem usar o computador, das 14:20 às 14:27. Esse tempo não conta." e o botão discreto "Eu estava estudando".
  - O botão vale para a última pausa por inatividade ainda não devolvida, de qualquer tamanho, aberta ou fechada, até o bloco sair de andamento. Some quando começa outra pausa ou quando é usado. **Alterado pela D94:** some também quando o cronômetro termina.
  - Acionar marca a pausa como devolvida: o contado sobe, sem passar da duração, e o fim previsto recua. Pausa aberta também é fechada, e o cronômetro volta a contar. A pausa fica no banco e sai da soma das pausas.
  - Depois: "7 min devolvidos." na região de status.
  - Se o contado devolvido já passou do fim do foco, a pausa do Pomodoro começa na hora do clique. Se chegou à duração, o cronômetro termina. **Alterado pela D97:** a pausa só começa se ainda faltarem 10 min ou mais por contar.
  - Devolver não torna o registro ajustado: é a resposta à pergunta de presença, e a pausa devolvida fica gravada.
  - Falha: "Não consegui devolver o tempo. Confira se o app ainda está rodando e tente de novo."
- Motivo: É o corte "de volta ao último sinal" do brainstorm, sem inflar horas, e dá saída a quem lê ou escreve no papel.
- Descartadas: descontar só depois da detecção — infla 5 min por pausa; não devolver — obriga a corrigir à mão um erro do app; limite para devolver — quem estudou 40 min no papel perderia tudo, e a duração do bloco já é o teto.
- Fontes: ideas.md:74, 76 e 78; "desconta o tempo parado" (Done when)
- Para trocar: tirar o botão, ou gravar `ajustado` = 1 quando houver pausa devolvida.

## D72 — Como volta da pausa
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Volta sozinho ou com clique? Existe pausa manual? E a pausa esquecida?
- Decisão:
  - Pausa por inatividade de menos de 30 min: volta sozinha no primeiro sinal, com a pausa terminando nesse sinal.
  - De 30 min ou mais: só volta com "Continuar", e a pausa termina na hora do clique. Vale para a noite, a suspensão longa e o app fechado. "Continuar" também aparece nas menores, enquanto abertas.
  - Pausa sua: existe, com o botão "Pausar". Só volta com "Continuar". Não tem limite de tempo; durante ela a inatividade não é medida.
  - Pausa aberta não soma tempo, então esquecê-la até o dia seguinte não infla nada. O bloco segue em andamento até registrar ou desfazer, como hoje.
- Motivo: Quem voltou ao estudo não precisa decidir nada. Depois de meia hora, mexer no mouse não quer mais dizer que voltou a estudar.
- Descartadas: sempre com clique — quem volta ao QConcursos esquece e perde o tempo; sempre sozinho — ligar o computador no dia seguinte retomaria o bloco; encerrar o bloco sozinho — o registro é do usuário.
- Fontes: ideas.md:74, 77 e 107; D11 do épico 3
- Para trocar: a constante de 30 min; em 0, sempre pede clique.

## D73 — Permissão para avisar
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Que permissão se pede, quando e com que texto?
- Decisão: Nenhuma permissão nova: a detecção não precisa. A de notificação é a que já existe, pedida só no clique e com as regras da D13, D37 e D40 do épico 4. Com cronômetro mudam dois textos:
  - Botão: "Avisar quando pausar ou terminar", no lugar de "Avisar no fim do bloco".
  - Aceita: "O aviso vai aparecer quando o cronômetro pausar ou terminar."
  - Negada: igual a hoje, "O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba."
  - Já aceita ou negada antes, ou navegador sem suporte: o botão não aparece. O botão some quando o cronômetro termina.
- Motivo: Um pedido só, e o texto diz o que muda com o cronômetro.
- Descartadas: pedir ao começar — interrompe a ação principal; dois botões — é a mesma permissão.
- Fontes: D13, D37 e D40 do épico 4; app/web/src/Inicio.tsx (`oferta`)
- Para trocar: só textos.

## D74 — Como se liga o cronômetro
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Onde se escolhe, qual é o padrão, o app lembra, e dá para mudar no meio do bloco?
- Decisão: No painel do próximo bloco, abaixo do filtro e acima de "Começar", um grupo com a legenda "Cronômetro" e as opções "Sem cronômetro", "Com cronômetro" e "Pomodoro", no estilo de "Como você começou?".
  - Primeira vez: "Sem cronômetro". Depois, a última opção marcada neste navegador (`localStorage`, `studly.cronometro`), gravada ao marcar. Valor desconhecido ou sem `localStorage`: "Sem cronômetro".
  - Com "Pomodoro" marcado, uma linha diz como fica o bloco (D79).
  - "Começar" segue sendo o único botão primário e inicia o cronômetro na mesma gravação do início.
  - Com o bloco em andamento, não se liga, desliga nem troca de modo. Para mudar: "Desfazer início" e começar de novo. Quem não quiser mais o tempo contado muda o campo no registro.
  - Bloco sem assunto não mostra o grupo e começa sem cronômetro.
- Motivo: É opcional e, depois da primeira escolha, não pede decisão. Começar com ele desligado mantém o app como o usuário já o usa.
- Descartadas: ligado por padrão — o usuário pediu opcional; tela de preferências — tela nova para uma escolha; ligar no meio — contraria "inicia pelo Começar" e deixaria tempo sem medir; preferência no banco — não é dado de estudo.
- Fontes: "O cronômetro inicia pelo Começar" (Done when); ideas.md:132; app/web/src/Registro.tsx (`.chips`); CAP-3
- Para trocar: a opção da primeira vez é uma constante.

## D75 — O que a tela mostra
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Contagem, estados, textos, botões, título da aba, leitor de tela, outras telas e formulário aberto?
- Decisão: Contagem regressiva em minutos e segundos, `mm:ss`, no painel do bloco, no lugar entre a linha de horário e a nota. Arredonda o que falta para cima, em segundos.

  | Estado | Texto no painel | Botões do cronômetro | Título da aba |
  | --- | --- | --- | --- |
  | Contando | "Faltam 41:20 para terminar." | "Pausar" | "42 min · Studly" |
  | Foco, há pausa depois | "Foco 1 de 2. Faltam 12:30 para a pausa." | "Pausar" | "13 min · Studly" |
  | Último foco | "Foco 2 de 2. Faltam 30:59 para terminar." | "Pausar" | "31 min · Studly" |
  | Pausa do Pomodoro | "Pausa. O foco volta sozinho em 04:10." | "Voltar ao foco" | "Pausa · Studly" |
  | Pausado por você | "Cronômetro pausado por você às 14:20. Faltam 41:20." | "Continuar" | "Pausado · Studly" |
  | Pausado por inatividade | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00." | "Continuar" e "Eu estava estudando" | "Pausado · Studly" |
  | Terminado | "O cronômetro terminou com 56 min. Registre o bloco." | nenhum | "Registrar bloco · Studly" |

  - Minutos do título: arredondados para cima. Em Pomodoro, os do foco atual.
  - Pomodoro com um foco só usa os textos da linha "Contando".
  - "Pausar", "Continuar" e "Voltar ao foco" são secundários; "Registrar bloco" continua o único primário; "Eu estava estudando" é discreto.
  - A nota "Quando terminar, registre o resultado. Leva uns 10 segundos." continua antes do fim e sai no terminado (D38 do épico 4).
  - Leitor de tela: a contagem fica em `role="timer"`, que não é lida sozinha. Uma região `role="status"`, sempre no painel, anuncia uma vez cada mudança: "Cronômetro pausado.", "Cronômetro contando.", "Pausa de 5 min.", "Foco 2 de 2." e o texto de terminado. Nela não entra texto que mude a cada segundo. **Completado pela D100:** com dois ou mais focos, "Foco 1 de 2." no lugar de "Cronômetro contando.", e o texto de cada estado.
  - Outras telas do app: só o título da aba e as notificações. Nenhum painel novo.
  - Formulário aberto: o cronômetro segue como estava, contando ou pausado. A contagem e os botões do cronômetro continuam visíveis acima do formulário; "Desfazer início", a nota e o pedido de permissão somem, como hoje.
- Motivo: O que falta diz quando parar sem fazer conta. O título deixa o tempo à vista na aba do QConcursos.
- Descartadas: crescente — destaca horas, que são segundo plano; só minutos — pareceria parado; parar ao abrir o formulário — quem abre e volta perderia a contagem.
- Fontes: ideas.md:75, 77 e 107; D7, D38 e D40 do épico 4; https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/timer_role (`aria-live` implícito desligado); DESIGN.md (um primário por tela)
- Para trocar: só textos e formato na tela.

## D76 — Fim do bloco e lembrete do épico 4
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Com pausas, o fim anda para a frente? O que muda na linha de horário e no lembrete? E depois do fim?
- Decisão: O cronômetro termina quando o contado chega à duração do bloco. O fim previsto é recalculado: agora + o que falta + pausas do Pomodoro que ainda virão ou estão em curso. Sem pausa, é início + duração.
  - Conta em segundos: começou às 14:05:40, 56 min, termina às 15:01:40.
  - Linha de horário: contando ou na pausa do Pomodoro, "Começou às 14:05. Fim previsto: 15:08."; pausado, só "Começou às 14:05."; terminado, só "Começou às 14:05.". Em outro dia, "Começou ontem, às 23:50.", com o fim nas mesmas condições. "O fim previsto era" não aparece com cronômetro.
  - Terminado é definitivo: nada mais soma, a inatividade deixa de ser medida e não há como estender. O bloco segue em andamento até registrar ou desfazer. Quem estudou além muda o campo, e o registro fica ajustado.
  - Se o contado chega à duração antes de completar 5 min sem sinal, o cronômetro termina normalmente, sem descontar o final.
  - **Só com cronômetro, mudam no épico 4:** E04-REQ-31 e E04-REQ-32 usam o fim do cronômetro, não início + duração; o texto do painel é o da D75; a notificação é a da D77. Pausado, não há fim nem lembrete.
  - **Não mudam:** uma notificação de fim por início; só de página aberta antes do fim; conferência no servidor antes de notificar; retirada ao sair de andamento (E04-REQ-35); permissão só no clique (E04-REQ-33 e 34); D35, D36 e D39. Sem cronômetro, tudo igual ao épico 4 (salvo a D85).
- Motivo: Com fim fixo, um bloco com 7 min de inatividade daria 49 min contados, e as pausas do Pomodoro comeriam o estudo. O fim continua certo: o contado nunca passa da duração.
- Descartadas: fim fixo em início + duração — pune quem pausou e não comporta o Pomodoro; seguir contando depois do fim — é o cronômetro que nunca para.
- Fontes: "termina sozinho no fim previsto do bloco" (Done when); ideas.md:74 e 75; E04-REQ-31 a 35; app/shared/proximo.ts (`fimPrevisto`, `textoHorario`)
- Para trocar: a conta do fim fica em uma função de `app/shared`.

## D77 — Avisos ao parar ou pausar
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Por onde avisa, com que textos, quantas vezes e com som?
- Decisão: Painel e título sempre (D75). Com permissão, uma notificação por acontecimento, sem repetir:

  | Acontecimento | Título | Texto | Fica na tela |
  | --- | --- | --- | --- |
  | Pausou por inatividade | "Cronômetro pausado" | "Sem uso do computador desde 14:20. Esse tempo não conta." | sim (`requireInteraction`) |
  | Voltou sozinho | "Cronômetro de volta" | "7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco." | não |
  | Começou a pausa do Pomodoro | "Hora da pausa" | "5 min de pausa. O foco volta às 14:42." | não |
  | Acabou a pausa do Pomodoro | "Fim da pausa" | "Foco 2 de 2, de 31 min." | não |
  | Terminou | "Cronômetro terminado" | "Raciocínio Lógico, Porcentagem: 56 min contados. Registre o resultado." | não |

  - Pausar, continuar, devolver ou voltar ao foco com clique não gera notificação: a tela já responde.
  - Cada notificação tem `tag` do bloco, do início e do acontecimento, então duas abas mostram uma só. Uma nova fecha a anterior desta aba; sair de andamento fecha todas. Clicar traz a aba para a frente, na tela inicial, como hoje.
  - Só avisa a página que estava aberta e com permissão antes do acontecimento. Se ele já foi superado quando a página percebe (pausou e voltou), sai só o aviso do estado atual.
  - Prazo com a página aberta: a pausa por inatividade aparece até 30 s depois dos 5 min no servidor, mais até 10 s com a aba visível ou 60 s com ela escondida.
  - Sem som próprio, como na D13 do épico 4.
- Motivo: O aviso da volta é o que a pessoa de fato vê, e é nele que a devolução interessa.
- Descartadas: som próprio — o usuário pediu aviso, não som, e incomoda; repetir — vira cobrança; notificação enviada pelo servidor — outro canal, sem permissão nem clique.
- Fontes: "Ao parar ou pausar, o app avisa" (Done when); ideas.md:77; D13, D14 e D35 do épico 4; https://developer.mozilla.org/en-US/docs/Web/API/Notification/requireInteraction (nem todo navegador respeita; sem ele, a notificação só some antes); https://developer.chrome.com/blog/timer-throttling-in-chrome-88 (aba escondida por mais de 5 min: até 1 vez por minuto)
- Para trocar: textos e `requireInteraction` ficam em um lugar só; som entraria ali.

## D78 — Durações do Pomodoro
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Quais as durações de foco e de pausa, há pausa longa, e podem ser mudadas?
- Decisão: Foco de 25 min e pausa de 5 min. Sem pausa longa. Sem campo para mudar nesta versão. As durações usadas ficam gravadas em cada cronômetro, então mudar o padrão não altera os antigos.
- Motivo: São as durações clássicas. A pausa longa vem depois de quatro focos, e um bloco de até 60 min nunca chega lá. Em blocos de 15 a 60 min, quase toda outra combinação daria um foco só.
- Descartadas: 50 e 10 — em bloco de 56 min, um foco só, sem pausa; campos de foco e pausa — validação e decisão a mais antes de o usuário experimentar.
- Fontes: https://en.wikipedia.org/wiki/Pomodoro_Technique (25 min; pausa curta de 5 a 10; longa depois de quatro); ideas.md:75; app/shared/ciclo.ts (blocos)
- Para trocar: duas constantes; se o usuário quiser mudar na tela, os campos entram ao lado da opção "Pomodoro" e o banco já serve.

## D79 — Pomodoro dentro do bloco
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Como os focos cabem no bloco, o que se faz com a sobra, e como se troca de foco para pausa?
- Decisão: Os focos somam a duração do bloco; as pausas ficam por fora. A cada 25 min contados há uma pausa, se ainda faltarem 10 min ou mais. Sobra menor que 10 min se junta ao último foco. Nunca há pausa depois do último foco.
  - 15 a 34 min: um foco, sem pausa. 35: 25 + 10. 45: 25 + 20. 50: 25 + 25. 56: 25 + 31. 60: 25 + 25 + 10.
  - Linha sob a opção: "2 focos, de 25 e 31 min, com pausa de 5 min entre eles."; "3 focos, de 25, 25 e 10 min, com pausas de 5 min entre eles."; ou "Este bloco cabe em um foco só, sem pausa."
  - A troca é automática nos dois sentidos, na hora exata.
  - "Voltar ao foco" encurta a pausa, que termina no clique. Não há como estendê-la nem pausar durante ela.
  - Durante a pausa a inatividade não é medida. Se a pessoa não volta, os 5 min sem sinal contam do início do foco: pausa do Pomodoro de 14:30 a 14:35, sem sinal até 14:50, vira pausa por inatividade de 14:35 a 14:50.
  - Pausa sua ou por inatividade no meio do foco não o reinicia: ele continua de onde parou.
- Motivo: O tempo de estudo do bloco não muda com o modo. Sem clique para trocar, não se perde o foco por esquecer, e a inatividade cobre quem não voltou.
- Descartadas: pausas dentro da duração — 56 min virariam 51 de estudo; foco final de 6 min — pausa para quase nada; pedir clique para voltar — mais uma decisão; esperar o primeiro sinal para abrir o foco — quem lê ou escreve no papel não seria contado.
- Fontes: "alterna foco e pausa e registra as pausas separadas do tempo de estudo" (Done when); contas conferidas por script em 2026-12-25
- Para trocar: a sobra mínima de 10 min é uma constante; a troca com clique muda só o fim da pausa.

## D80 — O que se grava (esquema 8)
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: Quais pausas se gravam, onde, e o que ocorre com elas em registro, correção, desfazer e exclusão?
- Decisão: Os três tipos, cada pausa com início e fim. Duas tabelas novas em `schema.sql`, sem mudar as que existem; `SCHEMA_VERSION` = 8, sem linha em `MIGRACOES`:

  ```sql
  CREATE TABLE IF NOT EXISTS cronometro (
    id           INTEGER PRIMARY KEY,
    -- Nulo se o bloco foi apagado depois de registrado.
    bloco_id     INTEGER REFERENCES bloco_planejado(id) ON DELETE SET NULL,
    -- O mesmo de bloco_planejado e de registro_bloco: junto com o bloco, identifica a sessão.
    iniciado_em  TEXT    NOT NULL,
    modo         TEXT    NOT NULL CHECK (modo IN ('simples', 'pomodoro')),
    -- Minutos de foco e de pausa usados; nulos no modo simples.
    foco_min     INTEGER CHECK (foco_min > 0),
    pausa_min    INTEGER CHECK (pausa_min > 0),
    -- Último uso conhecido do computador.
    sinal_em     TEXT    NOT NULL,
    -- Quando o registro parou o cronômetro. Com o bloco de novo em andamento, espera "Continuar" (D89).
    parado_em    TEXT,
    CHECK ((modo = 'pomodoro') = (foco_min IS NOT NULL) AND (foco_min IS NULL) = (pausa_min IS NULL))
  );
  CREATE UNIQUE INDEX IF NOT EXISTS cronometro_sessao ON cronometro(bloco_id, iniciado_em);

  CREATE TABLE IF NOT EXISTS pausa (
    id             INTEGER PRIMARY KEY,
    cronometro_id  INTEGER NOT NULL REFERENCES cronometro(id) ON DELETE CASCADE,
    tipo           TEXT    NOT NULL CHECK (tipo IN ('manual', 'inatividade', 'pomodoro')),
    inicio_em      TEXT    NOT NULL,
    fim_em         TEXT,   -- Nulo = pausa aberta.
    -- 1 = "Eu estava estudando": o tempo voltou a contar.
    devolvida      INTEGER NOT NULL DEFAULT 0 CHECK (devolvida IN (0, 1)),
    CHECK (fim_em IS NULL OR fim_em >= inicio_em),
    CHECK (devolvida = 0 OR (tipo = 'inatividade' AND fim_em IS NOT NULL))
  );
  CREATE INDEX IF NOT EXISTS pausa_cronometro ON pausa(cronometro_id);
  CREATE UNIQUE INDEX IF NOT EXISTS pausa_aberta ON pausa(cronometro_id) WHERE fim_em IS NULL;
  ```

  - Horas locais 'AAAA-MM-DDTHH:MM:SS'. O contado não é gravado: sai do início, das pausas e da duração do bloco. A pausa do Pomodoro nasce já com o fim previsto; "Voltar ao foco" o antecipa.
  - Começar com cronômetro: a linha entra na transação que começa o bloco. Sem cronômetro, nenhuma linha.
  - Registrar, completo ou parcial: na mesma transação, põe em dia, grava `parado_em` = agora, e a pausa aberta ou a do Pomodoro em curso termina ali. A sessão de dois registros tem um só cronômetro. O início seguinte de um bloco parcial cria outra linha.
  - Desfazer início: apaga o cronômetro e as pausas.
  - Corrigir registro: `parado_em` volta a nulo; ver a D83. **Alterado pela D89:** `parado_em` fica até "Continuar".
  - Matéria excluída: bloco registrado apagado deixa o cronômetro com `bloco_id` nulo, ainda ligado aos registros pelo início. Bloco em andamento apagado leva junto o cronômetro, na mesma transação e antes do `DELETE` do bloco, porque não houve registro.
  - Pausas nunca entram em `registro_bloco`, nas horas do painel nem no tempo usado do dia.
- Motivo: Início e fim permitem recalcular tudo depois de reiniciar, e nenhum dado existente muda.
- Descartadas: só o total — não dá para recalcular nem devolver uma pausa; colunas em `registro_bloco` — dois registros por sessão contariam em dobro; `atividade` 'pausa' em `registro_bloco` — entraria nas horas e contraria o INV-10; só as do Pomodoro — as outras definem o contado.
- Fontes: app/server/db/schema.sql; app/server/db/open.ts; app/server/cadastro.ts (`tirarAusentes`, `semBlocos`); D2 e D18 do épico 4
- Para trocar: tabela e coluna só se acrescentam. `CHECK` de SQLite não muda depois, por isso os três tipos nascem juntos (D86).

## D81 — Onde as pausas aparecem
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: As pausas aparecem em algum lugar?
- Decisão: No painel durante o bloco (D71 e D75) e no resumo do registro, como última frase. "Minhas entregas" não muda.
  - Textos: "Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas."; com um tipo só, "Pausas: 7 min por inatividade.".
  - Ordem fixa: Pomodoro, inatividade, suas. Cada tipo soma os segundos e arredonda para o minuto mais próximo; tipo com 0 min sai; sem nenhum, a frase não aparece. As devolvidas não entram.
- Motivo: Mostra que o tempo parado ficou de fora, no momento em que se confere o registro. Horas são segundo plano.
- Descartadas: coluna no painel de entregas — épico pronto e mais um número; lista com horários — detalhe que não ajuda.
- Fontes: ideas.md:133 e 134; CAP-7; app/shared/registro.ts (`textoResumo`)
- Para trocar: os dados estão no banco; é só outra tela lê-los.

## D82 — Onde vive o estado
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Qual é a fonte da verdade e o que ocorre ao recarregar, fechar, reiniciar, suspender ou mudar o relógio?
- Decisão: O banco, pelo servidor. O navegador só mostra: calcula a contagem com a hora dele e o que o servidor mandou, e nunca soma segundos.
  - Pôr em dia: o servidor aplica as regras, na ordem em que os fatos aconteceram, a cada leitura de 30 s, ao abrir o app e antes de responder a pedido do cronômetro, Registrar ou Desfazer. Chegar atrasado dá o mesmo resultado que chegar na hora. A hora gravada é a do fato, não a da leitura.
  - A página busca o estado a cada 10 s, no próximo acontecimento previsto, ao focar e ao voltar à aba. Só com cronômetro. Falha: a tela fica como está e tenta na volta seguinte, sem mensagem.

    | Caso | Resultado |
    | --- | --- |
    | Recarregar, fechar e reabrir a aba ou o navegador | mesmo estado; o cronômetro seguiu no servidor |
    | App fechado, computador reiniciado ou suspenso por menos de 5 min | o tempo conta |
    | O mesmo, por 5 min ou mais | pausa por inatividade do último sinal gravado ao primeiro sinal da volta; com 30 min ou mais, espera "Continuar" |
    | Duas abas | uma pausa, a outra mostra em até 10 s, ou 60 s se escondida; as duas podem agir |
    | Servidor parado ao pausar | nada muda na tela; mensagem da D84 |
    | Relógio adiantado de repente | vale como falta de sinal: vira pausa por inatividade |
    | Relógio atrasado de repente | o contado cai, nunca abaixo de 0; sinal no futuro passa a ser agora; pausa que terminaria antes do início termina no início |
    | Aba escondida com timer reduzido | o contado não muda; só o aviso atrasa até 60 s |

- Motivo: Um dado só, que sobrevive a tudo e não depende de aba aberta.
- Descartadas: estado no navegador — se perde, diverge entre abas e para com a aba; envio contínuo do servidor à página — peça nova para ganhar segundos.
- Fontes: app/server/proximo.ts (`iniciado_em` já vive no banco); app/web/src/relogio.ts ("Vale a hora do relógio, não a contagem"); https://developer.chrome.com/blog/timer-throttling-in-chrome-88
- Para trocar: os intervalos de 30 s e 10 s são constantes.

## D83 — Tempo no registro e `ajustado`
- Data: 2026-12-25 · Marcação: revisar · Ticket: epic-cronometro
- Pergunta: O que vem no campo, quem decide o `ajustado`, e o que ocorre com leitura inicial e correção?
- Decisão: "Tempo de estudo" vem com os minutos inteiros do contado, para baixo, no mínimo 1: 41 min 59 s → 41. Segue o cronômetro com o formulário aberto até o usuário mexer no campo ou salvar.
  - A ajuda do campo fica: "Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado." Depois de mexer, volta a de hoje: "Em minutos, como 42, ou 1h10."
  - A tela envia `tempoContado: true` se o usuário não mexeu no campo. O servidor decide: grava `ajustado` = 0 só se houver cronômetro nessa sessão, `tempoContado` for verdadeiro e o tempo não passar dos minutos contados por ele (mínimo 1). Senão, 1, sem recusar. Mexer e voltar ao mesmo número grava 1. **Alterado pela D102:** com `tempoContado` verdadeiro e tempo maior que o contado, grava o contado, com 0.
  - Nova tentativa depois de falha leva o tempo do primeiro envio (D29 do épico 4) e continua com 0. **Alterado pela D102:** só até devolver tempo, o contado ficar menor que o campo ou "Voltar".
  - Os dois registros da sessão recebem o mesmo `ajustado`.
  - Sem cronômetro, tudo como hoje, com `ajustado` = 1.
  - Leitura inicial: mantém a divisão proporcional e "Como você começou?". O cronômetro não separa as partes. 56 min com 19 de leitura → 19 e 37.
  - Corrigir registro: o cronômetro volta. Se tinha terminado, volta terminado. Se não, volta pausado por você desde `parado_em`, com "Continuar" disponível, e o tempo entre salvar e corrigir não conta (como se grava: D89). O campo traz o tempo gravado, e o `ajustado` anterior vai junto: era 0 e o campo não mudou, grava 0; mudou, grava 1; era 1, continua 1. "Continuar" faz o campo seguir o cronômetro de novo, só se era 0.
- Motivo: Arredondar para baixo não infla e é a regra dos "minutos inteiros" da D5 do épico 4. O servidor não acredita em um tempo maior do que contou.
- Descartadas: comparar só no servidor — o minuto pode virar entre a tela e o envio; medir a leitura à parte — pede mais um clique no meio do estudo; cronômetro sumir ao corrigir — perderia o tempo de quem registrou cedo por engano.
- Fontes: ideas.md:78; decisao-tecnologia-e-dados.md:183; D2, D5, D17, D29 e D33 do épico 4; app/web/src/Registro.tsx (`rascunhoGravado`); app/server/registro.ts (`registrar`, `corrigir`)
- Para trocar: arredondamento em uma função; `ajustado` em um ponto do servidor.

## D84 — Falhas e bordas
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: O que ocorre em falhas, clique duplo, atualização do app, revisão e virada do dia?
- Decisão:
  - Começar falha, ou o bloco mudou: mensagens de hoje; nada começa; a opção continua marcada. Repetir o pedido mantém a primeira hora e o primeiro modo.
  - Sem resposta do servidor: "Não consegui pausar o cronômetro. Confira se o app ainda está rodando e tente de novo."; "Não consegui continuar o cronômetro. …" para "Continuar" e "Voltar ao foco", com o mesmo final. O botão volta a ficar habilitado e recebe o foco.
  - Os pedidos levam o id e o início do bloco; devolver e voltar ao foco levam também o id da pausa. Pedido que já foi atendido, ou que chegou depois de o cronômetro mudar de estado, só devolve o estado atual, sem aviso.
  - Bloco em andamento mudou: "O bloco em andamento mudou enquanto esta tela estava aberta. O cronômetro não mudou."
  - Clique duplo: o segundo clique é ignorado, como nos outros botões. Botão desabilitado durante o envio.
  - Bloco em andamento antes da atualização: continua sem cronômetro, com o lembrete de hoje.
  - Bloco sem hora de início: sem cronômetro. Assunto que deixou de existir com o cronômetro ligado: o painel manda desfazer, como hoje, sem contagem, botões nem avisos do cronômetro.
  - Revisão do caderno: usa cronômetro e Pomodoro como os outros blocos.
  - Virada do dia: o cronômetro segue. O registro conta para o dia do início, como hoje.
- Motivo: Repete as regras que o app já tem para o próximo bloco.
- Descartadas: fila de ações no navegador — duas verdades; ligar o cronômetro em bloco já em andamento — ver D74.
- Fontes: app/server/proximo.ts (`comecar`, `desfazer`); app/web/src/Inicio.tsx (`agir`, `AVISOS`); D12 e D13 do épico 3; D15 do épico 4
- Para trocar: só textos.

## D85 — Itens adiados que entram
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: O lembrete entre abas (R3 do épico 4) e as sessões no mesmo segundo (R9 do épico 4) entram neste épico?
- Decisão: Os dois entram, na primeira história, com e sem cronômetro.
  - **R3:** ao começar um bloco e ao salvar o edital, a aba avisa as outras. Quem recebe lê o estado no servidor e atualiza só o lembrete e o título; o painel e o formulário ficam até o usuário agir, como na D35. Assim, uma aba que não viu o bloco começar também lembra, e nenhuma lembra de bloco apagado. Falha na leitura: nada muda.
  - **R9:** ao começar, se já há registro desse bloco com início igual ou posterior ao segundo atual, o início é o maior deles mais 1 segundo.
  - Os outros itens de `deferred-work.md` continuam adiados.
- Motivo: O cronômetro mexe nesse mesmo lembrete, e a sessão passa a identificar também as pausas. As duas mudanças são pequenas, e o R3 descumpre o E04-REQ-35.
- Descartadas: adiar os dois — avisos do cronômetro herdariam o erro, e a chave da D80 falharia no mesmo segundo; coluna de sessão no banco — mudança maior para um caso raro.
- Fontes: deferred-work.md (R3 e R9 do épico 4); D35 do épico 4; app/web/src/lembrete.ts (`receber`, `conferirEdital`); app/server/registro.ts (`lerSessao`)
- Para trocar: tirar o aviso novo entre abas; o ajuste de 1 segundo é independente.

## D86 — Divisão em histórias
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: A divisão em três histórias serve? O esquema nasce inteiro na primeira?
- Decisão: Sim, três em série, com o esquema 8 inteiro na primeira.
  1. **Contar o bloco com o cronômetro:** D73 a D77 no modo simples, D80, D81 (pausas suas), D82 a D85. Opções "Sem cronômetro" e "Com cronômetro". Inclui Pausar e Continuar, fim, avisos e tempo no registro. `sinal_em` nasce com a hora do início e ainda não decide nada: app fechado conta até o fim do bloco. **Alterado pela D93:** a partir da 7.2, nasce com o início − 1 s.
  2. **Pausar sozinho por inatividade:** D69 a D72, os avisos e textos dela e as linhas de 5 min da D82.
  3. **Modo Pomodoro:** D78 e D79, a terceira opção e os avisos dela.
  - Cada API recusa o que ainda não existe: 'pomodoro' só vale a partir da terceira.
- Motivo: Cada uma deixa o app inteiro e testável, e as três mexem no mesmo código. O banco muda uma vez só.
- Descartadas: inatividade junto com a primeira — história grande demais; Pomodoro antes — as pausas dele dependem da regra de quem não volta.
- Fontes: Done when do épico; D80; D24 do épico 4
- Para trocar: 2 e 3 podem trocar de ordem se a volta da pausa ficar sem a inatividade até a outra entrar.

## D87 — Outra aba tirou o bloco de andamento
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: A busca de 10 s, ou o aviso entre abas, mostra que o bloco foi registrado, desfeito ou trocado. O que o painel desta aba mostra?
- Decisão: Some só o cronômetro: contagem, estado, botões, "Eu estava estudando" e o pedido de permissão. O resto do painel fica até o usuário agir ou a tela buscar o estado, como na D35 do épico 4.
  - A linha de horário fica "Começou às 14:05.", sem fim. A nota "Quando terminar, registre o resultado. Leva uns 10 segundos." aparece com o formulário fechado. Nenhuma mensagem nova.
  - Formulário aberto: continua aberto, com o digitado e o foco. Se o foco estava em um botão do cronômetro, vai ao título. O tempo que seguia o cronômetro para no último valor mostrado.
  - Agir ali dá o resumo ou o aviso de hoje.
  - Título e notificações seguem o que está em andamento no servidor: "Studly" se não há nada, ou o bloco novo (D85).
  - A busca de 10 s continua: se a outra aba corrigir o registro, o cronômetro reaparece. Falha na busca não tira nada da tela.
- Motivo: Contar um bloco que acabou é falso, mas trocar o painel no meio da digitação perde o que foi escrito.
- Descartadas: atualizar o painel inteiro — fecha o formulário e contraria a D35; atualizar só com o formulário fechado — duas regras para o mesmo caso; avisar na tela — agir já explica.
- Fontes: D15 e D35 do épico 4; D82 e D85; app/web/src/lembrete.ts (`receber`)
- Para trocar: chamar a atualização da tela que a conferência do fim já usa (`mostrar`).

## D88 — Continuar depois de corrigir, com a pausa do Pomodoro cortada
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: O registro cortou uma pausa do Pomodoro. Ao "Continuar", vem o foco seguinte ou o resto da pausa?
- Decisão: O foco seguinte. A pausa cortada vale como feita e não nasce de novo: a pausa de número n só começa se houver menos de n pausas do Pomodoro gravadas nesse cronômetro. **Condição substituída pela D98:** falta a troca cujo contado é maior que o contado no começo da última pausa do Pomodoro. O resultado não muda.
  - Exemplo: 56 min, pausa de 14:30 a 14:35, salvo às 14:32, corrigido às 14:33, "Continuar" às 14:40. Fica pausa do Pomodoro de 14:30 a 14:32, pausa sua de 14:32 a 14:40 e "Foco 2 de 2. Faltam 31:00 para terminar." Termina às 15:11.
  - Antes de "Continuar": "Cronômetro pausado por você às 14:32. Faltam 31:00."
- Motivo: "Continuar" quer dizer voltar a estudar, e quem corrigiu já descansou.
- Descartadas: retomar o resto da pausa — o clique para estudar abriria um descanso.
- Fontes: D79, D80 e D83
- Para trocar: ao continuar, criar uma pausa do Pomodoro com os minutos que faltavam.

## D89 — Tempo entre salvar, corrigir e salvar de novo
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: O tempo de `parado_em` até salvar de novo entra em "Pausas: … suas"? Como se grava?
- Decisão: Só entra se o usuário acionar "Continuar". Salvo às 14:50, corrigido às 14:55 e salvo de novo às 14:56 sem continuar: nada a mais no resumo.
  - Altera a D80 e a D83 na gravação: "Corrigir registro" não cria pausa e mantém `parado_em`. Bloco em andamento com `parado_em` preenchido = pausado por você desde essa hora, ou terminado, se o contado chegou à duração. O contado é medido até `parado_em`, e a inatividade não é medida.
  - "Continuar" grava, na mesma transação, uma pausa `manual` já fechada, de `parado_em` até agora, e põe `parado_em` em nulo. Essa conta como sua.
  - Salvar de novo sem continuar mantém o `parado_em` antigo.
  - "Eu estava estudando" nesse estado devolve o tempo, mas continua pausado. Se o contado passar do fim do foco, a pausa do Pomodoro começa ao "Continuar". O campo de tempo acompanha se o `ajustado` era 0 e o usuário não mexeu nele.
- Motivo: Corrigir um número não é pausa de estudo. Manter `parado_em` resolve sem coluna nova e sem marcar a origem da pausa.
- Descartadas: mostrar "6 min suas" — pausa que não houve; criar a pausa e apagá-la ao salvar — não daria para distingui-la de uma pausa do usuário.
- Fontes: D80, D81 e D83; app/server/registro.ts (`corrigir`)
- Para trocar: gravar a pausa também ao salvar de novo.

## D90 — Cronômetro criado antes da detecção de inatividade
- Data: 2026-12-25 · Marcação: segura · Ticket: epic-cronometro
- Pergunta: Um cronômetro da história 1, em andamento quando o app passa à história 2, precisa de regra própria?
- Decisão: Não. O caso é aceito: `sinal_em` é o início, e a primeira leitura pode gravar uma pausa por inatividade desde lá. "Eu estava estudando" devolve tudo. Nenhum teste nem requisito para isso. **Substituída pela D93:** parte do tempo podia ficar sem devolução.
- Motivo: Só ocorre com um bloco aberto entre duas histórias do mesmo épico, e nada se perde.
- Descartadas: tratar na abertura — código permanente para um caso de um dia; coluna ou versão nova do esquema — idem.
- Fontes: D71 e D86
- Para trocar: na história 1, atualizar `sinal_em` a cada pedido do cronômetro.

## D91 — Hora de uma pausa de outro dia
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.1, 7.2 e 7.3
- Pergunta: "Cronômetro pausado por você às 14:20." visto no dia seguinte parece ser de hoje. Que texto usar, e vale para os textos de inatividade e do Pomodoro?
- Decisão: Pausa que começou hoje fica como está. De outro dia, o texto ganha o dia, como na linha de horário: "ontem" ou "em 23 de dezembro", sem ano. Exemplos vistos em 25 de dezembro:

  | Texto | Começou hoje | Começou ontem | Começou antes |
  | --- | --- | --- | --- |
  | Pausado por você (7.1; em Pomodoro, 7.3) | "Cronômetro pausado por você às 14:20. Faltam 41:20." | "Cronômetro pausado por você ontem, às 14:20. Faltam 41:20." | "Cronômetro pausado por você em 23 de dezembro, às 14:20. Faltam 41:20." |
  | Pausado por inatividade (7.2; em Pomodoro, 7.3) | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00." | "Cronômetro pausado: sem uso do computador desde ontem, às 14:20. Faltam 41:00." | "Cronômetro pausado: sem uso do computador desde 23 de dezembro, às 14:20. Faltam 41:00." |

  - Depois da volta (7.2), a primeira frase muda; "Esse tempo não conta." e o botão ficam:
    - Começou e terminou hoje: "Você ficou 7 min sem usar o computador, das 14:20 às 14:27."
    - Começou e terminou no mesmo dia, antes de hoje: "Você ficou 7 min sem usar o computador ontem, das 14:20 às 14:27." ou "… em 23 de dezembro, das 14:20 às 14:27."
    - Terminou em outro dia: "Você ficou 20 min sem usar o computador, de ontem, às 23:50, até hoje, às 00:10." Cada ponta usa "hoje", "ontem" ou a data: "de 23 de dezembro, às 23:50, até ontem, às 00:10."
  - Notificação da pausa (7.2): se a pausa começou no dia em que a notificação sai, "Sem uso do computador desde 14:20. Esse tempo não conta."; se começou antes, sempre com a data, nunca "ontem": "Sem uso do computador desde 24 de dezembro, às 23:58. Esse tempo não conta."
  - O dia vem do relógio da página, como na linha de horário. Se ela estiver visível quando o dia vira, o texto muda em até 10 s, na volta da busca. Relógio atrasado (pausa "no futuro") usa o texto de hoje.
  - Não mudam: a notificação "O foco volta às 14:42." (faltam no máximo 5 min), a da volta, os anúncios ao leitor de tela, o título da aba e o resumo, que não trazem hora de outro dia.
- Motivo: É o formato que o app já mostra em "Começou ontem, às 23:40.", logo acima na mesma tela. A notificação fica parada na tela, e "ontem" ficaria errado no dia seguinte.
- Descartadas: "em 23/12, às 14:20", como sugeriu a pesquisa — o app escreve "em 21 de dezembro"; só a hora — engana no caso que E07-REQ-06 e E07-REQ-29 preveem; mostrar sempre o dia — alonga o caso comum.
- Fontes: app/shared/proximo.ts:108 a 123 (`textoHorario`); app/shared/proximo.test.ts:62 a 66; app/shared/cadastro.ts:355 (`diaMes`); D71, D75 e D77; pesquisa da 7.1, P1
- Para trocar: só o texto, em uma função de `app/shared`; nada gravado muda.

## D92 — Fim previsto que cai amanhã em bloco de outro dia
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.1 e 7.3 (a 7.2 herda sem texto próprio)
- Pergunta: Um bloco começado ontem e continuado hoje às 23:50 termina amanhã às 00:20. Como "Fim previsto: 00:20." diz o dia?
- Decisão: Com cronômetro, se o bloco começou antes de hoje e o fim previsto cai depois de hoje, a hora ganha " de amanhã". Só nesse caso.

  | Começou | Fim previsto | Linha de horário |
  | --- | --- | --- |
  | hoje | hoje | "Começou às 14:05. Fim previsto: 15:08." |
  | hoje | amanhã | "Começou às 23:40. Fim previsto: 00:20 do dia seguinte." (como hoje) |
  | ontem | hoje | "Começou ontem, às 23:40. Fim previsto: 00:20." (como hoje) |
  | ontem | amanhã | "Começou ontem, às 14:05. Fim previsto: 00:20 de amanhã." |
  | antes | amanhã | "Começou em 23 de dezembro, às 14:05. Fim previsto: 00:20 de amanhã." |

  - Fim à meia-noite em ponto já é amanhã: "Fim previsto: 00:00 de amanhã."
  - Quando o dia vira, "de amanhã" sai em até 10 s com a página visível: "Começou em 24 de dezembro, às 14:05. Fim previsto: 00:20."
  - Vale igual em Pomodoro, no foco e na pausa do Pomodoro, com o fim que já soma as pausas (7.3), e depois de voltar da inatividade ou devolver tempo (7.2).
  - Pausado ou terminado continua sem fim (E07-REQ-09). Sem cronômetro, nada muda: esse caso não existe.
- Motivo: "do dia seguinte" já resolve quem começou hoje. Para quem começou antes, seria o dia seguinte ao início, que é hoje; "de amanhã" não deixa dúvida.
- Descartadas: "do dia seguinte" também aqui — ambíguo; trocar "do dia seguinte" por "de amanhã" em tudo — muda um texto do épico 3 já testado; deixar só a hora — 00:20 parece já ter passado.
- Fontes: app/shared/proximo.ts:108 a 123 (`textoHorario`); app/shared/proximo.test.ts:49 a 60; D76; E07-REQ-09; pesquisa da 7.1, P2
- Para trocar: só o texto, na mesma função.

## D93 — Bloco aberto na 7.1 e atualizado para a 7.2
- Data: 2026-12-25 · Marcação: revisar · Ticket: 7.2
- Pergunta: Um cronômetro começado na versão da história 1 perde tempo quando a 7.2 entra. O app pode reconhecê-lo por `sinal_em` igual ao início, gravando início − 1 s nos novos?
- Decisão: Sim. Substitui a D90 e, na 7.2, o valor inicial de `sinal_em` da D86.
  - Começar com cronômetro grava `sinal_em` = início − 1 s.
  - `sinal_em` igual a `iniciado_em` quer dizer "começado na 7.1, uso nunca lido". A primeira leitura aplicada só troca `sinal_em` pela hora dela: não cria pausa, e o tempo até ali conta, também o do app fechado para atualizar. Dali em diante, vale a regra comum.
  - A 7.2 nunca grava `sinal_em` igual ao início. Um sinal só é novo se avançar mais de 1 s; se outra correção, como a de relógio atrasado, desse o próprio início, grava início − 1 s.
  - O 1 s não entra em conta nenhuma: a inatividade é medida do maior entre `sinal_em`, o início e o fim da última pausa.
  - A comparação fica em uma função só, com nome e comentário que digam o significado. O esquema 8 e o `schema.sql` não mudam.
  - Texto para `decisao-tecnologia-e-dados.md`, na linha de `sinal_em`: "último uso conhecido do computador; nasce com o início − 1 s. Igual ao início = começado na versão 7.1, uso nunca lido (D93)".
  - E na lista abaixo da tabela: "**Cronômetro da versão 7.1 (D93):** ela gravava `sinal_em` igual ao início e não lia o uso. Por isso esse valor é reservado: a primeira leitura só o troca pela hora dela, sem criar pausa. A partir da 7.2, `sinal_em` nasce 1 s antes do início e nunca é gravado igual a ele. O 1 s não muda o tempo contado."
  - Testes, bloco de 56 min começado às 14:05 com `sinal_em` igual ao início: primeira leitura às 14:50 segue contando com 45, sem pausa; às 15:20 segue terminado com 56, sem pausa; primeira às 14:30 e sem uso de 14:35 a 14:42 dá uma pausa só, de 14:35 a 14:42. Um cronômetro novo sem uso desde o clique em "Começar" pausa desde o início.
- Motivo: A D90 dizia que nada se perdia, e a pesquisa mediu que se perde: até um bloco já terminado voltava a 0 min, e uma segunda ausência deixava a primeira sem devolução. O significado oculto é aceitável porque o valor reservado é o que a 7.1 já gravou, fica escrito onde se procura o campo e custa uma condição.
- Descartadas: manter a D90 — perde tempo de estudo; coluna de versão ou esquema 9 — outra mudança de banco para um caso de um dia; pôr em dia ao abrir o app — não distingue a 7.1 de um app fechado na 7.2, que deve pausar (E07-REQ-29).
- Fontes: pesquisa da 7.2, "Bloco aberto na atualização da 7.1" (medido); app/server/cronometro.ts (`iniciarCronometro`); decisao-tecnologia-e-dados.md:217; D69, D80, D86 e D90
- Para trocar: tirar a condição e voltar a gravar o início; os bancos continuam válidos. Depois que não houver bloco aberto da 7.1, a condição pode sair sem efeito.

## D94 — "Eu estava estudando" depois de terminado
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.2 (a 7.3 herda)
- Pergunta: A D75 não mostra botão no terminado; a D71 e o E07-REQ-28 mantêm "Eu estava estudando". Qual vale, e alguém perde tempo?
- Decisão: Vale a D75. Terminado, o painel não mostra o texto "Você ficou 7 min sem usar o computador…" nem "Eu estava estudando", com o formulário aberto ou fechado. Altera a D71 só nesse ponto.
  - Se o cronômetro termina com o foco no botão, o foco vai ao título, como já ocorre com "Pausar".
  - Enquanto não terminou, o botão fica, inclusive com `parado_em` preenchido depois de "Corrigir registro".
  - Pedido enviado antes do fim e atendido depois é aceito: marca a pausa como devolvida, sem mudar o contado, o campo nem o `ajustado`.
  - Se a devolução termina o cronômetro, a região de status mostra "50 min devolvidos." e "O cronômetro terminou com 56 min. Registre o bloco.".
- Motivo: Ninguém perde tempo. Terminado quer dizer que o contado já é a duração, que é o teto. Conferido com o código: bloco de 56 min com pausa de 7, às 15:08 e às 15:40, dá 56 com ou sem devolução. No bloco parcial é igual, porque o tempo do registro sai do mesmo contado e as pausas não entram no que volta ao ciclo. Quem estudou além da duração muda o campo (D76).
- Custo aceito: a pausa não devolvida antes do fim aparece no resumo, "Pausas: 7 min por inatividade.", mesmo se a pessoa estudava.
- Descartadas: manter o botão — oferece devolver um tempo que não muda nada; manter só o texto — diz que o tempo não conta quando o bloco já está completo.
- Fontes: app/shared/cronometro.ts (`contado`, `minutosContados`); app/server/registro.ts (`registrar`); app/web/src/Inicio.tsx (`refSome`); D71, D75, D76, D84 e D89; pesquisa da 7.2, P2
- Para trocar: mostrar o botão também no terminado; o servidor já aceita.

## D95 — Quando a notificação de pausa sai da tela
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.2
- Pergunta: A notificação de pausa fica na tela, e um clique que termina a pausa não gera outra. Quem a fecha?
- Decisão: A página fecha a notificação de inatividade quando o que ela diz deixa de valer.
  - "Cronômetro pausado" fecha quando essa pausa termina, por qualquer caminho: volta sozinho, "Continuar", "Eu estava estudando", "Pausar", registrar, desfazer ou bloco apagado. Sem permissão para a seguinte, fecha do mesmo jeito.
  - "Cronômetro de volta" fecha quando o tempo é devolvido, quando começa outra pausa ou quando o cronômetro termina.
  - Pausa de 30 min ou mais com o uso de volta continua aberta: a notificação fica até "Continuar" ou "Eu estava estudando".
  - Prazo: na hora, na aba do clique; nas outras, ao saber da mudança, em até 10 s, ou 60 s se escondida. Servidor sem resposta: nada fecha.
  - Fechar não gera outra notificação. "Continuar" ou "Eu estava estudando" em uma aba também não gera "Cronômetro de volta" nas outras: a aba do clique avisa as outras pelo canal que já existe.
  - Nenhum texto novo.
- Motivo: "Cronômetro pausado" parado na tela com o cronômetro contando é aviso falso. A documentação dá como uso válido de `close()` retirar a notificação que deixou de ser relevante.
- Descartadas: deixar até a pessoa fechar — aviso falso; fechar depois de um tempo — quem está longe não a veria, e a documentação desaconselha.
- Fontes: https://developer.mozilla.org/en-US/docs/Web/API/Notification/close; app/web/src/lembrete.ts (`fechar`, `acertar`, canal); D77; pesquisa da 7.2, P3 e "Falta 1"
- Para trocar: a condição de fechar fica em um lugar só, em `lembrete.ts`.

## D96 — Leituras nos limites de 5 e de 30 minutos
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.2 (a 7.3 herda)
- Pergunta: Só de 30 em 30 s, ausência de 4:30 a 4:59 pode virar pausa. O servidor pode ler também nos limites?
- Decisão: Sim. Além de a cada 30 s, o servidor lê em três momentos:
  - 4 min 59 s e 5 min depois do último sinal, do início ou do fim da última pausa, o que for mais tarde;
  - 29 min 59 s depois do começo de uma pausa por inatividade aberta.
  - A leitura seguinte é sempre a que vier primeiro, e os 30 s recomeçam a cada leitura. Nunca duas ao mesmo tempo.
  - Continua sem leitura sem cronômetro, com pausa sua, parado por "Corrigir registro" ou terminado.
  - Nas falhas, contam como as outras. **Completado pela D101:** a leitura que falha é repetida uma vez na hora. Erro aceito: até 1 s nos limites, mais o atraso da própria leitura.
  - O prazo do aviso escrito na história continua valendo como máximo.
- Motivo: O GNOME só informa o último uso. Quem volta às 14:24:45 e segue mexendo seria visto às 14:25:10 com "uso agora", e perderia 5 min que o E07-REQ-25 manda contar. Simulado em 2026-12-25, com ausências de 4:00 a 4:59 em 30 fases da leitura: só com os 30 s, 465 de 1800 viraram pausa falsa, todas de 4:30 ou mais; com os limites, 1, de 4:59. No limite de 30 min, o mesmo resultado: 465 esperariam "Continuar" sem precisar, contra 1. Nenhuma ausência de 5 min ou mais deixou de pausar.
- Descartadas: só a cada 30 s — descumpre o E07-REQ-25; ler a cada 1 ou 5 s — centenas de leituras por bloco, sem ganho; ler só aos 5 min em ponto — o uso visto ali já fecha 5 min.
- Fontes: pesquisa da 7.2, "Leitura do GNOME" (medido); D69, D70 e D72; E07-REQ-25 e 26
- Para trocar: os três momentos saem das constantes de 5 e de 30 min, na função que calcula a próxima leitura.

## D97 — Devolver tempo quando falta pouco, e a troca sem pausa
- Data: 2026-12-25 · Marcação: revisar · Ticket: 7.3
- Pergunta: "Eu estava estudando" passa do fim do foco e deixa menos de 10 min por contar. Começa uma pausa, como diz a D71, ou não, como diz o E07-REQ-32? E como o banco sabe que essa troca já passou?
- Decisão: Vale o E07-REQ-32. A pausa só começa no clique se, já com o tempo devolvido, faltarem 10 min ou mais para terminar. Senão, o foco segue. Altera a D71 só nesse ponto.
  - Exemplos, bloco de 56 min começado às 14:05, sem uso desde 14:20:

    | Devolve às | Contado | O que ocorre | Fim |
    | --- | --- | --- | --- |
    | 14:51 | 46, faltam 10 | pausa de 14:51 a 14:56 | 15:06 |
    | 14:56 | 51, faltam 5 | sem pausa: "Foco 2 de 2. Faltam 05:00 para terminar." | 15:01 |
    | 15:03 | 56 | terminado | — |

  - Nos dois casos sem pausa, a mesma transação que devolve grava em `pausa` uma linha `pomodoro` com `inicio_em` = `fim_em` = hora do clique e `devolvida` = 0. Quer dizer "a troca passou sem pausa". Com o relógio atrasado, a hora nunca é menor que o início do bloco nem que o fim da última pausa.
  - Só grava se a devolução passou de um fim de foco que ainda não tinha pausa `pomodoro`; nunca com um foco só. Uma linha basta, mesmo que passe de duas trocas (D98).
  - A linha não aparece em nada: nem painel, nem notificação, nem resumo (0 min já sai, D81), nem adia o fim.
  - Com `parado_em` preenchido (D89), devolver não grava nada de Pomodoro, e a conta não supõe troca nenhuma. Se terminou, fica terminado. Senão, "Continuar" grava, na hora do clique, a pausa ou a linha de 0 s, pela mesma regra dos 10 min.
  - Texto para `decisao-tecnologia-e-dados.md`: "**Troca sem pausa (D97):** pausa `pomodoro` com início igual ao fim quer dizer que um foco acabou sem descanso, porque o tempo devolvido deixou menos de 10 min por contar ou terminou o cronômetro. Também é o que fica se "Voltar ao foco" for acionado no segundo em que a pausa começou. Não soma tempo nem aparece na tela."
- Motivo: Descansar 5 min para estudar os 5 que restam é o que a D79 quis evitar. A linha é aceitável: cabe no esquema 8 (`fim_em >= inicio_em`), soma zero em toda conta, e pausa de 0 s já pode existir. Sem ela, a conta criaria uma pausa às 14:30, no passado, e um cronômetro terminado podia voltar a contar.
- Descartadas: pausa sempre, como na D71 — contraria o requisito; deduzir a troca das pausas devolvidas — quem voltou às 14:27 e devolveu às 14:36 passou do fim do foco fora da ausência, e a hora do clique não está gravada em outro lugar; coluna nova — muda o esquema 8, que a história manda não mudar.
- Fontes: E07-REQ-32; D71, D79, D80, D81 e D89; app/server/db/schema.sql:205 a 215; app/server/cronometro.ts (`fecharPausa`, `devolverPausa`); pesquisa da 7.3, Armadilha 2 e P1
- Para trocar: tirar a condição dos 10 min na devolução; as linhas de 0 s já gravadas continuam válidas.

## D98 — Devolver passando de duas trocas
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.3
- Pergunta: Bloco de 60 min, sem uso desde 14:20, devolvido às 14:55: o contado vai a 50 e passa das trocas de 25 e de 50. Uma pausa ou duas seguidas?
- Decisão: Uma só, na hora do clique. Ela vale por todas as trocas já passadas.
  - No exemplo: pausa de 14:55 a 15:00, depois "Foco 3 de 3. Faltam 10:00 para terminar.", e termina às 15:10 com 60. O resumo diz "Pausas: 5 min do Pomodoro.".
  - Devolvido às 14:56, faltam 9 min: sem pausa, com uma linha de 0 s (D97), "Foco 3 de 3. Faltam 09:00 para terminar." e fim às 15:05.
  - Devolvido às 14:40, passa só da primeira: pausa de 14:40 a 14:45, "Foco 2 de 3. Faltam 15:00 para a pausa.", pausa de 15:00 a 15:05 e fim às 15:15.
  - Regra: ainda falta a troca cujo contado é maior que o contado no começo da última pausa `pomodoro`; sem nenhuma, faltam todas. Substitui a condição da D88 ("menos de n pausas gravadas"), que aqui criaria a segunda pausa. O resultado da D88 não muda.
  - O número do foco sai do contado, não do número de pausas.
- Motivo: A pausa serve para descansar agora. Duas seguidas seriam 10 min parados, que a D78 não prevê.
- Custo aceito: só em bloco de 60 min, devolver com 46 a 49 min contados dá uma pausa, um foco de 1 a 4 min e outra pausa. É raro, e "Voltar ao foco" resolve.
- Descartadas: duas seguidas — pausa de 10 min; nenhuma — a D71 promete a pausa, e aqui ainda faltam 10 min.
- Fontes: D71, D78, D79 e D88; E07-REQ-31 e 32; pesquisa da 7.3, "Qual troca falta" e P2
- Para trocar: a regra fica em uma função de `app/shared`; nada gravado muda.

## D99 — Minutos do foco em "Fim da pausa"
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.3
- Pergunta: Depois de devolver às 14:36, a notificação diz o tamanho planejado do foco (31) ou o que falta dele (25)?
- Decisão: O que falta do foco na hora em que a pausa acaba, até a próxima pausa ou o fim. O formato não muda: "Foco 2 de 2, de 25 min.".
  - Sem devolução, dá o texto da história: "Foco 2 de 2, de 31 min.". Em 60 min devolvido às 14:40: "Foco 2 de 3, de 15 min.".
  - Minutos arredondados para cima, como no título da aba: 24 min 40 s → 25.
  - A conta usa a hora do fim da pausa, não a do aviso: aviso atrasado em 60 s traz o mesmo número.
  - A linha sob a opção, antes de "Começar", continua com o planejado.
- Motivo: O número diz por quanto tempo estudar agora. Com 31, a notificação e o painel ("Faltam 25:00 para terminar.") se contradiriam.
- Descartadas: planejado — errado depois de devolver; "Foco 2 de 2. Faltam 25 min." — muda um texto sem necessidade.
- Fontes: D75 (minutos para cima) e D77; pesquisa da 7.3, P3
- Para trocar: só o número, na função do texto.

## D100 — Região de status no Pomodoro
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.3
- Pergunta: Quando a devolução abre a pausa, a região traz as duas mensagens? E o que ela anuncia ao continuar depois de uma pausa?
- Decisão: Sim, as duas; e, com mais de um foco, anuncia o foco. Completa a D75.
  - Conteúdo da região, por estado:

    | Estado | Texto | Visível |
    | --- | --- | --- |
    | Foco, com dois ou mais focos | "Foco 1 de 2." | só leitor de tela |
    | Contando, com um foco só ou "Com cronômetro" | "Cronômetro contando." | só leitor de tela |
    | Pausa do Pomodoro | "Pausa de 5 min." | só leitor de tela |
    | Pausado por você ou por inatividade | "Cronômetro pausado." | só leitor de tela |
    | Terminado | "O cronômetro terminou com 56 min. Registre o bloco." | sim |

  - "Foco 1 de 2." vale sempre que o foco conta: ao começar, ao continuar, na volta sozinha e em "Voltar ao foco".
  - Depois de devolver, "15 min devolvidos." aparece visível, antes do texto do estado e na mesma atualização: "15 min devolvidos." e "Pausa de 5 min.". Na devolução sem pausa (D97): "36 min devolvidos." e "Foco 2 de 2.". Se terminou, como na D94.
  - "15 min devolvidos." sai na mudança seguinte de estado ou no próximo clique do cronômetro, como hoje. Só aparece na aba do clique.
  - "Pausa de 5 min." usa a duração gravada, não o que falta, e não muda durante a pausa.
- Motivo: Sem a primeira mensagem, quem devolveu não saberia se deu certo, porque a pausa abre no mesmo instante. "Foco 1 de 2." diz que voltou a contar e onde se está, igual ao painel.
- Descartadas: só "Pausa de 5 min." — esconde o resultado do clique; "Cronômetro contando. Foco 1 de 2." — repete.
- Fontes: D71, D75 e D94; app/web/src/Inicio.tsx (`devolveu`, `role="status"`); https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role (a região é lida inteira a cada mudança; consultada na pesquisa da 7.3)
- Para trocar: só textos, em um lugar da tela.

## D101 — Leitura do uso que falha com uma ausência por avaliar
- Data: 2026-12-25 · Marcação: revisar · Ticket: 7.2 (a 7.3 herda; R1 da retrospectiva)
- Pergunta: O app é reaberto às 16:00, depois de uso até 14:20, e a leitura do uso falha. O que ele mostra, avisa e grava até saber? E se a detecção nunca voltar, cair no meio de uma pausa, ou falhar só a leitura de 4 min 59 s?
- Decisão: Leitura que falha quer dizer "nenhum uso novo conhecido". Ela pode começar uma pausa por inatividade, mas nunca terminar uma. Altera a D69 e completa a D96.
  1. **Repetir:** a leitura que falha é repetida uma vez, na hora. As duas tentativas são uma leitura só, e só conta como falha se as duas falharem. Depois de três falhas seguidas, cada leitura volta a ter uma tentativa, até uma dar certo.
  2. **Pausar já na primeira falha:** se, na hora da leitura que falhou, já há 5 min ou mais desde o último uso conhecido, o início ou o fim da última pausa (o que for mais tarde), o app pausa por inatividade desde ali, pelas regras de sempre. Com menos de 5 min, as duas primeiras falhas não mudam nada. **Alterado pela D105 (decisão do usuário, 2026-12-27):** se a detecção para com o app aberto e lendo, e havia menos de 5 min sem uso na última leitura certa, segue contando. **Precisado pela D108 (agente):** a condição exata para pausar na falha, também com o app fechado ou o computador suspenso.
  3. **Não terminar:** pausa por inatividade aberta só termina com uma leitura que mostre uso, ou por ação do usuário, como hoje. A terceira falha não a termina.
  4. **Três falhas:** aparece o texto de falta de detecção e, sem pausa aberta, a hora de cada leitura vale como uso, a da primeira falha inclusive, como na D69. O cronômetro conta até o fim. **Confirmado pela D105 (decisão do usuário):** este item contradizia o 2 quando os 5 min se completavam durante as falhas; nesse caso vale este.
  - Nenhum texto, estado ou botão novo. Enquanto a leitura não responde, no máximo 4 s (duas tentativas de 2 s), a resposta do servidor espera, como hoje com 2 s: a tela que está abrindo mostra "Abrindo seu próximo bloco…", e o botão acionado fica desabilitado.
  - Bloco de 56 min começado às 14:05, em uso até 14:20:

    | Caso | O que ocorre |
    | --- | --- |
    | Reaberto às 16:00, leitura falha | "Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00.", "Continuar", "Eu estava estudando" e título "Pausado · Studly". Com permissão e a página já aberta, sai "Cronômetro pausado", e não "Cronômetro terminado" |
    | Registrar nesse instante | 15 min, `ajustado` 0, pausa de 14:20 a 16:00 |
    | A detecção volta às 16:00:30 | nada muda: pausa de 30 min ou mais espera "Continuar". Continuado às 16:01, termina às 16:42 com 56, e o fim avisa |
    | A detecção nunca volta | às 16:01 aparece também "Este computador não informa quando você para. Pause o cronômetro ao parar."; "Continuar" às 16:01 conta até 16:42 |
    | Reaberto às 14:40, uma leitura falha, a de 14:40:30 mostra uso | pausa de 14:20 a 14:40:30, e volta sozinho |
    | Reaberto às 14:40 sem detecção nenhuma | segue pausado até "Continuar". Antes, voltava sozinho na terceira falha |
    | Sem uso desde 14:10, pausado, e a detecção cai às 14:19 | segue pausado desde 14:10. Se ela volta e mostra uso às 14:27, a pausa termina às 14:27; se não, espera "Continuar" |
    | Sem uso de 14:20 a 14:24:45, e falha só a tentativa das 14:24:59 | a repetição dá certo: nenhuma pausa |

  - Testes que mudam: em `app/server/uso.test.ts`, "sem detecção do começo ao fim… app fechado por 20 min" passa a esperar a pausa aberta até "Continuar", e depois o fim com 56. Os outros casos de falha não mudam.
- Motivo: Na dúvida, pausar aparece na tela e se devolve com um clique; contar grava em silêncio tempo que não houve. É o mesmo estado que uma leitura certa daria, então registro, avisos e fim ficam certos sem regra própria. **Corrigido pela D109 e pela D110 (agente):** só depois da primeira leitura certa, que ajusta ou retira a pausa aberta pela falha. E07-REQ-30 continua valendo: nada trava, "Continuar" está sempre ali.
- Custos aceitos:
  - Sem detecção nenhuma, app fechado ou computador suspenso por 5 min ou mais pede um clique para voltar.
  - Se as duas tentativas das 14:24:59 falharem, quem voltou às 14:24:45 vê uma pausa de 5 min e pode devolvê-la. O mesmo no limite de 30 min: o app pede "Continuar". **Mantido pela D106 (agente)**, quando a detecção volta antes da terceira falha; se não volta, conta (D105).
  - Entre a primeira falha e a volta da detecção, a hora da volta é a do uso que a leitura mostrar: até uns 30 s a mais de pausa.
  - Se a detecção cai com menos de 5 min sem uso, esse trecho conta, como na D69. **Confirmado pela D105 (decisão do usuário).**
- Descartadas: esperar a detecção com um estado "conferindo" e o registro bloqueado — texto e estado novos, e trava quem não tem detecção; só repetir a leitura — com o `gdbus` quebrado, o tempo falso continua sendo gravado; fazer as três tentativas na hora — uma falha de 1 s viraria "sem detecção" e contaria como uso; terminar a pausa na terceira falha, como na D69 — conta tempo sem ninguém e contraria o E07-REQ-26.
- Fontes: app/server/uso.ts:77 a 99; app/server/index.ts:176 a 201; app/shared/cronometro.ts (`aplicarLeitura`); E07-REQ-25, 26, 29 e 30; D69 a D72 e D96; retrospectiva, R1. Protótipo em cópia descartável, 2026-12-25: todos os casos da tabela, com os testes existentes do servidor passando, menos o citado
- Para trocar: a regra fica em `fazerLeitura`; nada no formato gravado muda.

## D102 — Até quando vale o tempo do primeiro envio que falhou
- Data: 2026-12-25 · Marcação: revisar · Ticket: 7.1 e 7.2 (R2 da retrospectiva)
- Pergunta: Depois de um "Salvar registro" que falha, o campo fica no tempo desse envio. Até quando, e com que `ajustado`?
- Decisão: Com cronômetro e sem o usuário mexer no campo, o tempo do primeiro envio vale enquanto o formulário seguir aberto. O campo volta a seguir o cronômetro, de vez, no primeiro destes:
  - uma pausa é devolvida depois do envio;
  - o contado fica menor que o campo;
  - o usuário aciona "Voltar".
  - Recarregar, pausar, continuar ou só esperar não soltam o campo: falha às 14:41 com 36, salvo às 14:45, grava 36, como hoje. A ajuda continua "Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado."
  - Um novo envio fixa de novo, com a mesma regra. Campo digitado continua digitado, com `ajustado` 1. O campo fixo por "Corrigir registro" segue as regras dele (D83 e D89), também com "Voltar".
  - **No servidor:** com `tempoContado` verdadeiro, grava o menor entre o tempo enviado e o contado por ele (mínimo 1), com `ajustado` 0. Antes, gravava o maior, com 1. Cobre quem salva antes de a tela saber da pausa, em até 10 s. Sem `tempoContado`, nada muda.
  - **Pedido repetido:** se a sessão gravada tem `ajustado` 0 e o pedido traz `tempoContado`, o tempo não entra na comparação da D29: sai o resumo, sem "Vale o primeiro registro". Os outros campos continuam a ser comparados.
  - Bloco de 56 min começado às 14:05:

    | Caso | Campo | Gravado | `ajustado` |
    | --- | --- | --- | --- |
    | Sem uso de 14:20 a 14:40; falha às 14:50 com 25; "Eu estava estudando"; salvar | 45 | 45 | 0 |
    | Servidor fora de 14:20 a 14:50, sem uso; falha às 14:50 com 45; salvar depois de a tela se atualizar | 15 | 15 | 0 |
    | O mesmo, salvando assim que o servidor volta, antes de a tela se atualizar | 45 | 15 | 0 |
    | Falha às 14:25 com 20; "Voltar"; estudar até 15:01; salvar | 56 | 56 | 0 |
    | Gravado às 14:25 com 20, mas a resposta se perde; "Voltar"; salvar de novo | — | 20, um registro só, sem aviso | 0 |

  - Teste que muda: em `app/server/cronometro.test.ts`, "registro pedido direto maior que o contado" passa de 37 com `ajustado` 1 para 36 com 0.
- Motivo: O tempo fixo serve para quem já terminou e repete o envio. Devolver, descobrir uma pausa ou voltar ao estudo mostram que ele deixou de ser o certo. Quem impede o registro duplicado é o servidor, que acha a sessão pelo bloco e pelo início; o tempo fixo só evitava um aviso falso, e agora a comparação cuida disso.
- Custos aceitos:
  - Quem deixa o formulário aberto depois da falha e segue estudando sem "Voltar" salva o tempo do primeiro envio, que está à vista no campo.
  - No terceiro caso, a tela mostrava 45 e grava 15: o resumo diz "Pausas: 30 min por inatividade.", e "Corrigir registro" continua disponível.
- Descartadas: nunca fixar — quem salvou às 14:41 e só conseguiu às 14:45 levaria 4 min a mais; prazo em minutos — mais um número para escolher; mostrar o menor entre o envio e o contado, sem soltar — o campo pararia de novo no valor antigo; recusar no servidor o tempo maior — mais uma mensagem para o usuário resolver.
- Fontes: app/web/src/Registro.tsx:190 a 230; app/web/src/Inicio.tsx (`aoVoltar`); app/server/registro.ts:129 a 148 e 223 a 228; E07-REQ-07, 15, 16 e 28; D83; D29 e D30 do épico 4; retrospectiva, R2. Protótipo em cópia descartável, 2026-12-25: os cinco casos, pela tela
- Para trocar: cada condição de soltar é independente; o servidor muda em uma linha. Nada no formato gravado muda.

## D103 — Clique que falha e "Cronômetro de volta"
- Data: 2026-12-25 · Marcação: segura · Ticket: 7.2 (R3 da retrospectiva)
- Pergunta: "Continuar" falha às 14:26 e o uso volta às 14:27, mas "Cronômetro de volta" não sai. Precisa de decisão?
- Decisão: Não: é correção. E07-REQ-10 e D95 já dizem o certo, porque só cala o aviso o clique que terminou a pausa. O critério para corrigir:
  - Se o pedido falhou, a pausa que terminar depois da falha avisa a volta uma vez, em todas as abas com permissão: pausa de 14:20 a 14:27 avisa.
  - Se o servidor atendeu e só a resposta se perdeu, a pausa terminou antes da falha, no clique, e nenhuma aba avisa.
  - Durante o envio e quando ele dá certo, nada muda. Vale para "Continuar" e "Eu estava estudando".
- Motivo: Comparar o fim da pausa com a hora da falha separa os dois casos sem pergunta nova ao servidor.
- Descartadas: esquecer o clique em toda falha — com a resposta perdida, avisaria uma volta que foi clique; deixar como está — descumpre o E07-REQ-10.
- Fontes: app/web/src/Inicio.tsx:405 a 408; app/web/src/lembrete.ts:178, 199 e 331; E07-REQ-10; D77 e D95; retrospectiva, R3. Lido no código, sem protótipo
- Para trocar: a condição fica em `foiClique`.

## D104 — "Eu estava estudando" depois da pausa automática do Pomodoro
- Data: 2026-12-25 · Marcação: revisar · Ticket: 7.3 (R6 da retrospectiva)
- Pergunta: Em Pomodoro, a pausa automática tira "Eu estava estudando", sem o usuário ter feito nada. Muda agora?
- Decisão: Não. Segue a D71: o botão some quando começa outra pausa, de qualquer tipo. Sem uso de 14:18 a 14:40, dá para devolver até 14:51:59; às 14:52:00, quando começa a pausa do Pomodoro, já não. Nenhum código, texto ou requisito muda.
- Motivo: A pessoa teve 12 min de foco com o botão à vista, e o tempo pode ser corrigido no registro. Devolver uma pausa que não é a última muda a conta das trocas já passadas (D97 e D98), o que é outra história.
- Custo aceito: quem só percebe durante a pausa corrige o tempo à mão, e o registro fica com `ajustado` 1.
- Descartadas: manter o botão durante a pausa do Pomodoro — exige decidir o que ocorre com a pausa em curso; manter até o fim do bloco — o mesmo, com mais casos.
- Fontes: D71, D84, D97 e D98; E07-REQ-28; app/shared/cronometro.ts:321 (`pausaADevolver`); app/server/cronometro.ts:125 (`devolverPausa`); retrospectiva, R6
- Para trocar: nova história, com a regra de quais pausas se podem devolver e o efeito nas trocas. O banco já serve.

## D105 — A detecção cai pouco antes dos 5 minutos sem uso (decisão do usuário)
- Data: 2026-12-27 · Quem decidiu: o usuário · Ticket: 7.5 (R9 da segunda retrospectiva)
- Pergunta feita ao usuário: "Se a leitura do uso para de funcionar pouco antes dos 5 min sem uso, o app deve pausar ou continuar contando?"
- Decisão do usuário: "continue contando".
- Custo apresentado a ele: conta uma ausência, se a pessoa não tiver voltado.
- O que altera: a D101 se contradizia. O item 2 mandava pausar assim que os 5 min se completassem durante as falhas; o item 4 e o custo "esse trecho conta" mandavam contar. Vale contar. O resto da D101 fica: app fechado ou computador suspenso por 5 min ou mais, com a leitura falhando na volta, pausa desde o último uso, e leitura que falha não termina pausa.
- Alcance: a resposta trata da detecção que para. O que ela não diz está nas decisões de agente seguintes.
- Fontes: resposta do usuário em 2026-12-27, passada pelo orquestrador; retrospectiva, R9

## D106 — A detecção volta antes da terceira falha e mostra uso
- Data: 2026-12-27 · Marcação: revisar · Ticket: 7.5 (R9)
- Pergunta: Sem uso de 14:20 a 14:24:45, falham as leituras de 14:24:59 e 14:25:00, ou só uma delas, e a seguinte dá certo e mostra uso naquele instante. Pausa ou conta?
- Decisão: A leitura certa decide, pelas regras de sempre. Bloco de 56 min começado às 14:05:
  - Duas falhas, certa às 14:25:30 com uso: pausa já fechada de 14:20 a 14:25:30, e o cronômetro contando, com 15 min. "Eu estava estudando" devolve, e o contado volta a 20.
  - Só a de 14:24:59 falha, certa às 14:25:00 com uso: o mesmo, de 14:20 a 14:25:00.
  - Certa às 14:25:30 com último uso às 14:20: pausa aberta desde 14:20.
  - Até a leitura certa, as duas primeiras falhas não gravam nada, e a tela segue contando (D105).
- Motivo: A D105 não resolve este caso: ela trata da detecção que para, e aqui ela voltou. O app não sabe se a pessoa voltou às 14:24:45 ou às 14:25:20, e a pausa aparece na tela e se devolve com um clique. É o custo já escrito na D101 (decisão de agente).
- Custo aceito: quem voltou às 14:24:45 vê até 5 min 30 s descontados e precisa de um clique para tê-los de volta.
- Descartadas: não pausar, por analogia com a D105 — estende a resposta do usuário a outra situação, conta em silêncio a ausência de quem voltou depois dos 5 min e pede uma regra a mais na leitura certa.
- Fontes: D101 (custos aceitos), D105, D69 a D71; E07-REQ-25 e 28. Protótipo em cópia descartável, 2026-12-27: os três casos e a devolução
- Para trocar: na leitura certa com uso, não gravar a pausa se a ausência estava abaixo de 5 min na leitura anterior às falhas. Nada no formato gravado muda.

## D107 — A detecção volta depois da terceira falha e mostra ausência
- Data: 2026-12-27 · Marcação: revisar · Ticket: 7.5 (R9)
- Pergunta: Falhas às 14:24:59, 14:25:00 e 14:25:30; a leitura das 14:26 dá certo e mostra o último uso às 14:20. O trecho já contado fica?
- Decisão: Fica. A ausência passa a ser medida desde a última falha tratada como uso.
  - Segue contando às 14:26. Às 14:30:30 pausa desde 14:25:30, com 20 min contados, e não 15.
  - Se a detecção só volta às 15:00:30, nada é descontado para trás: o bloco termina às 15:01 com 56.
  - O painel deixa de mostrar o texto de falta de detecção na primeira leitura certa, como hoje.
- Motivo: É a consequência direta de "continue contando" e do custo apresentado ao usuário: "conta uma ausência, se a pessoa não tiver voltado". É também a regra da D69 (a hora da falha vale como uso), sem dado novo.
- Custo aceito: conta a mais todo o trecho sem detecção, sem outro limite além do fim do bloco. O usuário não foi perguntado sobre a volta da detecção; por isso "revisar".
- Descartadas: corrigir para trás até 14:20 — tiraria tempo que a tela já mostrou, exigiria guardar o uso verdadeiro à parte (coluna nova, fora do esquema 8, ou memória, que se perde ao reabrir) e daria resultados diferentes conforme o app foi reaberto ou não.
- Fontes: D105; D69 (plano B) e D101, item 4; E07-REQ-30. Protótipo em cópia descartável, 2026-12-27: volta às 14:26 e às 15:00:30
- Para trocar: guardar o último uso lido de verdade ao lado de `sinal_em` e medir dele na primeira leitura certa.

## D108 — Paradas de menos de 5 minutos com a leitura falhando na volta
- Data: 2026-12-27 · Marcação: revisar · Ticket: 7.5 (R9)
- Pergunta: App fechado ou computador suspenso por menos de 5 min, e as leituras falham na volta. Pausa ou conta?
- Decisão: O limite é o tempo parado, 5 min. A leitura que falha só abre pausa se passaram 5 min ou mais desde o que for mais tarde entre (a) o ponto de medida (último uso conhecido, início ou fim da última pausa) e (b) a leitura anterior, certa ou não, feita desde que o app abriu. A pausa, quando há, começa no ponto de medida.

    | Caso, com todas as leituras falhando na volta | O que ocorre |
    | --- | --- |
    | Uso até 14:20, app fechado de 14:20 a 14:24:30 | conta |
    | Uso até 14:20, app fechado de 14:20 a 14:25:00 ou mais | pausa desde 14:20 |
    | Uso até 14:17, lendo certo até 14:20, computador suspenso de 14:20 a 14:24 | conta |
    | O mesmo, suspenso de 14:20 a 14:25 ou mais | pausa desde 14:17 |
    | Uso até 14:17, lendo certo até 14:20, app **fechado** de 14:20 a 14:24 | pausa desde 14:17 |

  - A última linha é exceção: o banco não guarda quando o app fechou, só o último uso. Ao reabrir, a parada é medida desde ele.
- Motivo: E07-REQ-29 e a D70 dizem 5 min parado, e a D105 manda contar abaixo disso. Na última linha, reabrir às 14:24 com uso até 14:17 é igual, para o app, a ter ficado fechado os 7 min; contar ali faria falhar o caso principal da D101.
- Descartadas: pausar em qualquer parada maior que o ritmo das leituras — cria um segundo limite e pausa quem parou 1 min; gravar a hora de cada leitura para tirar a exceção — coluna nova, fora do esquema 8.
- Fontes: E07-REQ-29; D70, D101 e D105; app/server/uso.ts (`ultima` só em memória). Protótipo em cópia descartável, 2026-12-27: as cinco linhas
- Para trocar: a condição fica em `aplicarFalha`.

## D109 — A leitura certa corrige a pausa aberta por uma falha
- Data: 2026-12-27 · Marcação: revisar · Ticket: 7.5 (R8)
- Pergunta: A falha abriu a pausa às 14:20, e a leitura certa acha o último uso às 14:24:50. O que muda na pausa, e na notificação "Cronômetro pausado", que diz "desde 14:20"?
- Decisão: A pausa aberta por uma falha é provisória até a primeira leitura certa, que deixa as mesmas pausas, com os mesmos horários, que daria sem a falha.
  - App fechado às 14:20, uso até 14:24:50, sem uso até 14:40, reaberto às 14:35 com falha e depois certa: uma pausa só, a mesma (mesmo `id`), de 14:24:50 a 14:40. Às 14:41 faltam 35:10. "Eu estava estudando" a devolve inteira.
  - Se a pausa só muda de começo, não sai outra notificação. A que está aberta fica com "desde 14:20"; painel e registro mostram 14:24.
  - Se o uso achado é de 5 min ou mais depois do começo, são duas pausas de verdade, como sem a falha: uso às 14:26 dá 14:20 a 14:26 e outra desde 14:26. A segunda tem aviso próprio, que substitui o primeiro.
- Motivo: Cumpre o E07-REQ-25 e o "uma notificação por acontecimento, sem repetir" da D77. A D95 fecha a notificação quando a pausa termina, e esta não terminou: "Cronômetro pausado" continua verdade.
- Custo aceito: a notificação pode mostrar um começo até 5 min mais cedo que o do painel, até a pausa acabar.
- Descartadas: trocar o texto em silêncio — possível, mas é mais um caminho em `lembrete.ts` por até 5 min num aviso que manda olhar a tela; avisar de novo — é o defeito relatado.
- Fontes: retrospectiva, R8; E07-REQ-25 e 28; D77 e D95; app/web/src/lembrete.ts (`acontecimento`: a tag usa o `id` da pausa). Pausas e tempos no protótipo em cópia descartável, 2026-12-27; a notificação foi só lida no código
- Para trocar: ao ver a mesma pausa com outro começo, reabrir a notificação com a mesma tag.

## D110 — A leitura certa mostra que não havia pausa
- Data: 2026-12-27 · Marcação: revisar · Ticket: 7.5 (R8)
- Pergunta: Reaberto às 14:26 com falha, pausa provisória desde 14:20; às 14:26:30 a leitura certa acha uso às 14:24:50. O que a tela e os avisos fazem?
- Decisão: A pausa sai do banco, e painel e título voltam a contar, com 21 min às 14:26:30, sem "Você ficou X min…" e sem "Eu estava estudando" para ela. "Cronômetro pausado" fecha, e não sai "Cronômetro de volta".
  - Tirar a pausa não repete aviso antigo: se antes dela houve uma pausa já avisada, de 14:08 a 14:15, "Cronômetro de volta" não sai outra vez. Vale também para "Fim da pausa" do Pomodoro.
  - Se a pessoa segue sem uso, às 14:29:50 abre uma pausa nova, desde 14:24:50, e ela avisa "Cronômetro pausado" normalmente.
  - Um acontecimento ainda não avisado que passe a valer (pausa do Pomodoro em curso, fim) avisa pelas regras dele.
- Motivo: Não houve volta, porque não houve pausa: o texto da D77 diria minutos descontados que não existem. O E07-REQ-10 é cumprido no painel e no título. Pela letra, "voltar sozinho" também pediria notificação; esta decisão lê o requisito como a volta de uma pausa que de fato houve.
- Cuidado: hoje a página falha nos dois primeiros pontos. O `id` de `pausa` não é AUTOINCREMENT, e o da pausa apagada é reusado: a pausa das 14:29:50 teria a mesma tag e ficaria calada. E `visto` guarda só o último acontecimento: a pausa anterior pareceria novidade. A correção cabe em `lembrete.ts`, sem texto novo: guardar todas as tags vistas do bloco e esquecer as da pausa que sumiu do estado.
- Descartadas: avisar "Cronômetro de volta" — texto falso ou novo, e o ticket não admite texto novo; manter a pausa com 0 s — mostraria "Você ficou 0 min".
- Fontes: E07-REQ-10 e 25; D77 e D95 ("Fechar não gera outra notificação"); app/server/db/schema.sql:205; app/web/src/lembrete.ts (`verPausa`, `acontecimento`, `acertar`). O reúso do `id` foi visto no protótipo em cópia descartável, 2026-12-27; o efeito na notificação foi só lido no código
- Para trocar: um texto próprio para a pausa desfeita, em `shared/cronometro.ts`.

## D111 — O usuário age antes da leitura certa
- Data: 2026-12-27 · Marcação: segura · Ticket: 7.5 (R8)
- Pergunta: Com a pausa provisória de 14:20, o usuário aciona Continuar ou "Eu estava estudando", ou registra, às 14:35, antes de uma leitura certa. A leitura posterior ainda corrige a pausa?
- Decisão: Não. O que ele fez fica: a pausa termina na hora do clique, e nenhuma leitura posterior a move ou apaga.
  - Continuar: pausa de 14:20 a 14:35, e volta a contar com 15 min.
  - "Eu estava estudando": a mesma pausa, devolvida; o contado vai a 30.
  - Registrar: grava 15 com `ajustado` 0 e pausa de 14:20 a 14:35. "Corrigir registro" continua disponível.
  - Como hoje, o clique espera a leitura que estiver na hora de fazer. Se ela dá certo, corrige a pausa primeiro, e o clique vale sobre a corrigida. O clique não força leitura fora de hora.
- Motivo: Mudar o tempo depois do clique, ou depois do registro, desfaria uma resposta do usuário. A leitura já só mexe em pausa aberta.
- Custo aceito: até 5 min de uso a menos se ele aciona Continuar ou registra nesse intervalo; "Eu estava estudando" ou a correção do registro devolvem.
- Descartadas: corrigir depois — muda um registro já salvo e exige marcar no banco quais pausas eram provisórias.
- Fontes: D101 (tabela: registrar com a leitura falhando grava 15, `ajustado` 0), D71, D72 e D83; app/server/index.ts:187 a 193. Protótipo em cópia descartável, 2026-12-27: Continuar, devolver e registrar
- Para trocar: exigiria guardar que a pausa foi provisória, fora do esquema 8.
