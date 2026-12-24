# Decisões autônomas — epic-painel-de-entregas

Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. A numeração continua a do épico 4: D1 a D43 estão em `tickets/epic-registro-de-bloco/decisoes-autonomas.md`. R1 e R2 são achados da [retrospectiva deste épico](epic-painel-de-entregas-retrospective.md).

## D44 — Tópico criado depois de um registro de "O assunto todo"
- Data: 2026-12-24 · Marcação: revisar · Ticket: epic-painel-de-entregas (R2; história 5.1)
- Pergunta: Um tópico criado depois de um registro de "O assunto todo" herda esse registro e pode nascer fechado, subindo a barra sem questão nova. Aceitar a herança ou fazer o tópico novo nascer aberto?
- Decisão: Aceitar a herança. O código não muda; entra um teste. O registro com `topico_id` nulo vale para todos os tópicos que o assunto tem no edital hoje, criados antes ou depois dele.
  - Exemplo do teste: A (peso 30) tem o assunto x, sem tópico, e o assunto y, com um tópico aberto; B tem peso 10 e nada fechado. "x" recebe 10 novas e 8 limpas: 37%. Criar quatro tópicos em x: **60%** (4 de 5 em A).
  - A partir daí, 10 novas e 5 limpas em um dos tópicos novos reabrem só ele: **45%**. Se as mesmas 10 e 5 forem de "O assunto todo", os quatro reabrem: **0%**.
  - Vale também para o registro ruim: o tópico novo de um assunto cujo último bloco válido ficou abaixo de 70% nasce aberto.
  - Só o nulo é herdado. Registro gravado com o id de um tópico, inclusive o do único tópico do assunto (D1), não passa para os novos.
- Motivo: É a leitura direta de E05-REQ-02, aprovada pelo usuário: conta "como bloco de cada tópico do assunto", sem ressalva de data. Quem detalha um assunto já fechado está dividindo o que estudou. Nascer aberto daria o erro oposto: no exemplo, a barra cairia de 37% a 0% só por detalhar o edital. A subida para 60% vem de E05-REQ-05, que dá peso igual a cada tópico, e se corrige no primeiro bloco ruim.
- Efeito no caderno de erros: nenhum. O caderno é por assunto e não lê `topico_id`; nada do épico 6 muda.
- Descartadas:
  - Nascer aberto, guardando quando o tópico entrou — exige coluna nova, que a 5.1 proíbe, e os tópicos que já existem não têm essa data.
  - Nascer aberto sem mudar o banco — não há como: `topico` não guarda data de criação, e o id dele não se compara com o id nem com a hora dos registros.
  - Ignorar o nulo em tópico sem registro próprio — não muda o banco, mas contraria E05-REQ-02: "O assunto todo" deixaria de fechar os tópicos.
  - Avisar ao salvar o edital — texto a mais para um caso em que não há nada a fazer.
- Fontes: E05-REQ-02 e E05-REQ-05 (epic-painel-de-entregas.md); D1 do épico 4; story-ver-a-barra-do-edital-em-todas-as-telas-plan.md ("Never: mudança no banco"); app/shared/entregas.ts (`topicosFechados`); app/shared/caderno.ts e app/server/caderno.ts; app/server/db/schema.sql (`topico`). Os números 37, 60, 45 e 0 saíram das funções reais, em 2026-12-24.
- Para trocar: coluna com a data de criação em `topico`, com migração, e contar o nulo só se o registro for posterior a ela. Os tópicos antigos continuariam a herdar.

## D45 — Rascunho do primeiro acesso depois do cadastro concluído
- Data: 2026-12-24 · Marcação: segura · Ticket: epic-painel-de-entregas (R1; história 5.1)
- Pergunta: Uma aba antiga do primeiro acesso ainda grava rascunho com o cadastro já concluído e apaga os pesos. O servidor deve recusar? O que o usuário vê, o que acontece com o que digitou e como sai dali?
- Decisão:
  - **Servidor:** com `concluido_em` preenchido, `modo: 'rascunho'` é recusado nas três seções (edital, prova e semana) com 422 e nada muda no banco. `erros` traz só "O cadastro foi concluído enquanto esta tela estava aberta." O corpo malformado continua 400. `modo: 'aba'` não muda. A recusa vem antes das outras conferências de conteúdo.
  - **Aviso:** no lugar onde fica "Não consegui salvar.", com o mesmo quadro (`gaps`, `role="alert"`), em qualquer passo:
    - Título: "O cadastro foi concluído enquanto esta tela estava aberta."
    - Texto: "O que você acabou de mudar aqui não foi salvo. Para mudar o cadastro, vá para a tela inicial e use “Editar cadastro”."
    - Botão, no estilo de link: "Ir para a tela inicial".
  - **O que foi digitado:** não é salvo, mas continua na tela, para o usuário copiar se quiser. O aviso não tira o foco do campo. Não há "Tentar de novo", porque a recusa se repetiria; se "Não consegui salvar." estiver à vista, este aviso o substitui.
  - **Enquanto o aviso está na tela:** ele fica ao trocar de passo e se outra mudança for recusada. "Concluir cadastro" não conclui nem sai da tela: leva o foco ao aviso.
  - **Saída:** "Ir para a tela inicial" lê o cadastro de novo, limpa os avisos e abre a tela inicial com o que está gravado; o digitado na aba antiga é descartado. "Editar cadastro" mostra então os dados e pesos gravados. Se a leitura falhar, vale a tela "Não consegui abrir seu cadastro", que já existe. Recarregar a página dá no mesmo.
  - **Aba antiga sem mudança:** nada aparece. "Concluir cadastro" segue como hoje e abre a tela inicial.
- Motivo: Recusar no servidor protege os dados em qualquer caminho. Prova e semana entram porque têm a mesma causa: o rascunho antigo apagaria a data ou os limites. O texto segue o padrão de D15 e D34 ("mudou enquanto esta tela estava aberta") e não fala em outra aba, porque a frase também precisa valer se a resposta de "Concluir cadastro" se perder nesta mesma tela.
- Descartadas: ir sozinho para a tela inicial — a tela some no meio da digitação e leva o texto junto; usar "Não consegui salvar." — manda conferir o app e tentar de novo, o que nunca daria certo; juntar as mudanças da aba antiga com o que está gravado — regra nova e arriscada para um caso raro; recusar só o edital — deixa a mesma perda na prova e na semana.
- Fontes: app/server/cadastro.ts (`salvarEdital`, `salvarProva`, `salvarSemana`, `concluir`); app/web/src/App.tsx (`fila`, `abrir`, `concluirCadastro`, `avisos`); app/web/src/Inicio.tsx:45-46; D15 e D34 do épico 4; EXPERIENCE.md (Falha ao salvar: mantém o digitado).
- Para trocar: só textos, ou ir direto à tela inicial depois da recusa. A recusa do servidor fica.

## D46 — Barra com o cadastro concluído e pesos faltando
- Data: 2026-12-24 · Marcação: segura · Ticket: epic-painel-de-entregas (R1; E05-REQ-10)
- Pergunta: O que a barra mostra se, mesmo com D45, a soma dos pesos for zero com o cadastro concluído?
- Decisão: O aviso que já existe, "Não consegui calcular o edital fechado.", no lugar do número e da faixa. O resto da tela funciona.
  - Vale com o cadastro concluído e o edital sem matéria ou com **qualquer** matéria sem peso, o que inclui a soma zero. Não depende de quantos tópicos estão fechados: não mostra 0% nem 100%.
  - `GET /api/edital-fechado` responde 200 com `{"porcento": null}`, e a barra trata o nulo como falha. A conta nunca devolve `NaN`, e a tela nunca escreve "null%" nem "NaN%".
  - Quando os pesos forem salvos em "Editar cadastro", a barra volta sem recarregar (E05-REQ-10, Recuperação).
  - Cadastro não concluído continua em 0% (E05-REQ-09), mesmo sem pesos.
- Motivo: E05-REQ-05 precisa do peso de cada matéria; sem ele, qualquer número seria inventado. Com D45 o caso não surge mais pelo app, mas um banco já atingido por R1 pode estar assim. Contar a matéria sem peso como zero esconderia o problema quando só uma perdeu o peso.
- Descartadas: mostrar 0% — diz que nada foi fechado, o que pode ser falso; dividir por igual entre as matérias — contraria a barra pelo peso, decidida pelo usuário; texto novo pedindo os pesos — a história 5.1 já tem o texto aprovado, e "Salvar edital" já aponta a matéria sem peso; responder 500 — o servidor não falhou.
- Fontes: E05-REQ-05, E05-REQ-09 e E05-REQ-10; story-ver-a-barra-do-edital-em-todas-as-telas.md (Telas e textos); app/shared/entregas.ts (`porcentoFechado`); app/server/entregas.ts (`editalFechado`); app/web/src/Barra.tsx.
- Para trocar: mudar o texto em `Barra.tsx`, ou limitar o aviso à soma zero.
