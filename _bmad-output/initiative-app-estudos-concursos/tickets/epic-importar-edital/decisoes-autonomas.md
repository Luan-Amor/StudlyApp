# Decisões autônomas — epic-importar-edital

Decisões do agente, por delegação do usuário. A numeração começa em D201 porque o épico 7 cria decisões ao mesmo tempo. Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. O contrato dos testes da leitura é [exemplos-de-edital.md](exemplos-de-edital.md).

Para o usuário rever: D201 (acrescentar ou trocar), D202 (itens de mesmo nome), D206 (assunto sem subitem), D208 (Base já marcada), D214 com D223 (nome da matéria em maiúsculas), D230 a D232 com D236 a D240 (cabeçalho de várias linhas, título de módulo e matéria numerada) D234 (nomes do que sai), D251 com D257 (o que saiu e volta antes de salvar, e as frases da conta), D255 ("Conhecimentos Específicos" numerado) e D259 (o que muda durante o salvamento).

Nenhuma decisão muda o esquema do banco nem a API: a leitura roda no navegador, e a gravação usa `salvarEdital` como está.

## D201 — Importar com um edital já cadastrado
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 2
- Pergunta: Importar outro texto substitui o edital cadastrado ou acrescenta a ele? O que o app avisa sobre o que vai sair?
- Decisão: O usuário escolhe na etapa do texto, com **Acrescentar** já marcado. A escolha só aparece se o edital tem alguma matéria. (Com nome: D225.)
  - Pergunta do grupo: "O que fazer com o edital que já está no cadastro?"
    - "Acrescentar": "Entra só o que falta. Nada do que já está no edital sai."
    - "Trocar": "O edital passa a ser o do texto. O que não estiver no texto sai."
  - A escolha volta a "Acrescentar" cada vez que a importação é aberta. "Voltar ao texto" a mantém.
  - A revisão mostra o edital inteiro **como vai ficar**, e não só o texto lido. O resumo do topo conta a diferença entre essa lista e o edital de antes, e se atualiza a cada correção. Partes com zero não são escritas:
    - Acrescentar: "Entram 3 matérias, 40 assuntos e 12 tópicos. O que já estava no edital continua."
    - Trocar: "Entram 3 matérias, 40 assuntos e 12 tópicos. Saem 2 matérias, 14 assuntos e 20 tópicos."
    - Sem diferença: "Nada muda: tudo o que está no texto já está no edital." (Texto trocado, e novo texto para quando só mudam ordem, nomes, peso ou Base: D220.)
    - A conta soma o que está dentro da matéria que entra ou sai. Com uma parte só, o verbo concorda: "Entra 1 matéria.", "Sai 1 tópico."
    - Se o usuário excluir algo na revisão de "Acrescentar", a segunda frase passa a ser a de "Saem".
  - Se algo sai, um aviso (`note`) abaixo do resumo traz, nesta ordem e só o que se aplica (quando cada frase aparece: D221; textos novos: D227, D228 e D235; nomes de tudo o que sai: D234):
    - "Matérias que saem: Português e Estatística."
    - "Se alguma só mudou de nome, volte ao texto e escreva o nome que está no cadastro: assim ela continua a mesma."
    - Só na edição: "Os registros de estudo do que sair ficam guardados e continuam nos dias estudados, mas deixam de contar no acerto das matérias e no edital fechado. Depois de salvar, o app não traz isso de volta."
    - Só na edição, se sai matéria: "Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos."
  - O app não diz quantos registros o item tem, porque a tela não recebe esse número.
- Motivo: Os dois usos existem. Colar por partes (básicos, depois específicos) pede acrescentar; "trocar quando sair o novo" pede trocar. O padrão é o que nunca tira nada: quem erra a escolha vê itens a mais e corrige, em vez de perder os blocos feitos de uma matéria.
- Descartadas: sempre acrescentar — trocar o edital exigiria excluir item por item; sempre substituir — a segunda parte colada apagaria a primeira; escolher na revisão — mudaria a lista já corrigida; perguntar num diálogo ao confirmar — a revisão não mostraria o resultado.
- Fontes: brainstorm-app-estudos-concursos/ideas.md:91-92; epic-importar-edital.md (Notes); decisao-tecnologia-e-dados.md, "Excluir do edital"; D18 e D25 do épico 4; app/server/cadastro.ts (`tirarAusentes`).
- Para trocar: mudar a opção marcada. Para tirar a escolha, remover o grupo e fixar um dos modos.

## D202 — Itens de mesmo nome
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 2 (repetição dentro do texto: história 1)
- Pergunta: Quando um item do texto é o mesmo que já está no edital? O que ele mantém? E os nomes repetidos no texto?
- Decisão:
  - **Comparação:** iguais depois de tirar acentos, passar a minúsculas, trocar tudo o que não é letra ou número por espaço e juntar espaços. "LÍNGUA PORTUGUESA" = "Língua portuguesa."; "Português" ≠ "Língua Portuguesa"; "Lei 8.112/90" ≠ "Lei nº 8.112/1990". Sem semelhança nem sinônimo. ("+" e "#" colados a uma letra contam: D229.)
  - **Onde procura:** matéria com matéria; assunto só dentro da matéria casada; tópico só dentro do assunto casado. Só no edital que está na tela: item retirado nunca volta por nome (D18, D25). (Na edição, procura também no que está salvo e saiu da tela sem salvar: D251.) Com nomes repetidos no edital, casa com o primeiro. (E os outros iguais também ficam: D226.)
  - **Quem casa** mantém id, registros, peso, Base e **o nome como já está no cadastro**.
  - **Acrescentar:** a matéria casada recebe no fim só os assuntos que faltam, e o assunto casado, só os tópicos que faltam. Matéria nova entra no fim. A ordem do que já existia não muda.
  - **Trocar:** a ordem é a do texto. Sai o que não casou. (Item sem nome fica: D225.) Exceção: se o texto traz o assunto casado sem subitem, os tópicos que ele já tinha ficam.
  - **Assunto que mudou de matéria:** é item novo na outra matéria. O antigo fica (acrescentar) ou sai e entra na conta (trocar).
  - **Repetidos no texto** (nos dois casos, edital vazio ou não): matéria repetida vira uma só, na primeira posição, com os assuntos das duas; assunto repetido na mesma matéria junta os tópicos; tópico repetido no mesmo assunto entra uma vez. Vale a grafia da primeira.
- Motivo: Casar por nome igual dentro do mesmo pai é previsível, e a revisão mostra o resultado antes de gravar. Mover assunto entre matérias pelo nome poderia juntar históricos de coisas diferentes: "Disposições gerais" existe em várias matérias. Vários editais repetem a mesma matéria para cada cargo (TJRR, 2024).
- Descartadas: semelhança aproximada — junta itens diferentes sem o usuário notar; usar a grafia do texto — troca nomes que o usuário já arrumou; seguir o assunto pela matéria nova — acima; não casar nada — "Trocar" perderia todos os registros, e "Acrescentar" duplicaria tudo.
- Fontes: D18, D25; app/server/cadastro.ts (`salvarEdital`: item com `id` é atualizado); exemplos-de-edital.md.
- Para trocar: a comparação fica numa função só em `app/shared/`. Aceitar "Português" como "Língua Portuguesa" seria uma lista curta de sinônimos ali.

## D206 — Assunto sem subitem
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 1
- Pergunta: A importação cria sozinha o tópico de mesmo nome?
- Decisão: Só quando a matéria ficaria **sem nenhum tópico**. Nesse caso, cada assunto dela que veio do texto ganha um tópico com o mesmo nome. Se qualquer assunto da matéria tem subitem, os outros ficam sem tópico, como o edital os traz.
  - A conta é feita depois de juntar com o que já existe: matéria do cadastro que já tem tópico não ganha tópicos de mesmo nome. (Com matérias repetidas, conta o conjunto: D226.)
  - A revisão avisa, se aconteceu (aviso fixo: D217): "Onde o edital não subdivide a matéria, cada assunto entrou também como tópico."
  - É o mesmo resultado da ação "O edital não subdivide: usar o assunto como tópico", que continua para os outros casos.
- Motivo: Nos editais FCC e Vunesp conferidos, matérias inteiras não têm subitem, e "Salvar edital" recusaria cada uma ("falta pelo menos um tópico"). Na barra não muda nada: assunto sem tópico já conta como um. No registro também não: o campo "Tópico" só aparece com dois ou mais.
- Descartadas: sempre — duplica dezenas de linhas nos editais numerados sem ganho; nunca — o usuário teria de clicar assunto por assunto; só no primeiro assunto — passa na conferência, mas fica incoerente; aceitar matéria sem tópico — contraria a regra de cadastro completo.
- Efeito aceito: se o usuário depois detalhar um desses assuntos, os registros feitos nele ficam no tópico de mesmo nome e não passam aos novos (D44).
- Fontes: app/shared/cadastro.ts (`faltas`); app/shared/entregas.ts; decisao-tecnologia-e-dados.md, "Tópico fechado"; D1 e D44; exemplos-de-edital.md, 3 e 4.
- Para trocar: uma condição na função que monta a árvore. O que já foi gravado se corrige excluindo o tópico.

## D208 — Faixa base
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 1
- Pergunta: A importação marca Base sozinha em Português e Raciocínio Lógico?
- Decisão: Sim, só em matéria **nova**, e à vista na revisão. Marca se o nome, comparado como na D202, contém "língua portuguesa", "português" ou "raciocínio lógico" como palavras inteiras. "Matemática e Raciocínio Lógico" marca; "Matemática" e "Língua Inglesa", não. Matéria que já está no edital mantém a Base que tem.
  - Se marcou alguma (aviso fixo, e lista com três ou mais: D217): "Já marquei Base em Língua Portuguesa e Raciocínio Lógico. Mude se quiser."
- Motivo: O glossário define a base com essas duas matérias. Sem marcar, o ciclo sairia sem doses diárias se o usuário esquecesse. A caixa fica na mesma linha do peso, então é fácil desmarcar.
- Descartadas: deixar desmarcado — mais um passo fácil de esquecer; perguntar — decisão a mais.
- Fontes: glossary.md, "Faixa base / específicas"; iniciativa, CAP-2; app/web/src/Edital.tsx (texto sobre Base).
- Para trocar: tirar a marcação automática e a frase; nada gravado depende dela.

## D214 — Matéria em maiúsculas
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 1
- Pergunta: "LÍNGUA PORTUGUESA" fica assim ou vira "Língua Portuguesa"?
- Decisão: Nome de **matéria** todo em maiúsculas vira "Língua Portuguesa":
  - a primeira letra de cada palavra fica maiúscula, e o resto, minúsculo; artigos, preposições, "e" e "ou" ficam minúsculos, salvo no começo;
  - ficam como estão: palavras de até 3 letras que não sejam essas ("TI", "SUS"), menos "LEI" e "USO" (lista maior, palavra com acento e "CARGO A": D223); números romanos; e o que está entre parênteses;
  - sai do nome o parêntese que fala de cargo, nível ou especialidade: "LÍNGUA PORTUGUESA (NÍVEL SUPERIOR)" vira "Língua Portuguesa".
  - Assunto e tópico mantêm a grafia do edital, com a primeira letra maiúscula. Nos três níveis saem o ponto, a vírgula, o ponto e vírgula e os dois-pontos do fim.
- Motivo: O nome da matéria aparece grande na tela inicial, no ciclo e no caderno. Corrigir uma sigla é menos trabalho que redigitar doze nomes.
- Descartadas: manter as maiúsculas — cansa a leitura em todas as telas; converter também os assuntos — estraga siglas ("BPM", "SGBD") em muito mais lugares.
- Limite aceito: sigla com mais de 3 letras vira "Caesb". O usuário corrige na revisão.
- Fontes: exemplos-de-edital.md; app/web/src/Edital.tsx (exemplos de nome); protótipo do primeiro acesso.
- Para trocar: uma função em `app/shared/`. A comparação da D202 ignora maiúsculas, então nada mais muda.

## D203 — Onde se entra na importação
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Onde fica a entrada, com que nome e com que textos?
- Decisão: Na tela do edital, no passo 1 do primeiro acesso e na aba Edital de "Seu cadastro", logo abaixo do parágrafo de abertura:
  - Botão comum (não é a ação principal da tela): **"Colar o texto do edital"**.
  - Texto ao lado: "O app lê o conteúdo programático e monta as matérias, os assuntos e os tópicos para você conferir."
  - Edital vazio: nada muda no resto da tela. "Adicionar matéria" continua, para quem quer digitar.
  - Etapa 1, título (`h1`): "Cole o texto do edital". Ajuda: "Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Pode colar uma parte de cada vez. Nada é salvo ainda."
  - Rótulo do campo: "Conteúdo programático". Abaixo dele: "Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos."
  - Botões: "Montar a lista" (principal) e "Cancelar".
  - Na história 1, a ajuda sai sem "Pode colar uma parte de cada vez.", que só vale com a história 2.
- Motivo: A importação produz o mesmo edital que se digita ali. O nome diz o que fazer e segue o título do épico.
- Descartadas: passo novo no primeiro acesso — vira decisão obrigatória; botão na tela inicial — longe do edital; "Importar" — não diz o quê nem de onde, e sugere arquivo.
- Fontes: app/web/src/Edital.tsx; epic-onboarding/ux-epic-onboarding/EXPERIENCE.md (Voice and Tone) e DESIGN.md (`button-primary`: um por tela).
- Para trocar: só textos.

## D204 — Colar, conferir, usar
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Quantas telas, onde se corrige a árvore e o que o botão final faz em cada modo?
- Decisão: Tela própria em duas etapas, texto e conferência. Ela ocupa o lugar do passo ou das abas: enquanto está aberta, os passos, as abas e o rodapé deles não aparecem. (Nem "Seu cadastro" e "Voltar à tela inicial": D219.) A barra "% do edital fechado" continua (INV-11).
  - **Conferência:** título "Confira o edital". A lista usa os mesmos campos da tela do edital (renomear, excluir com "Desfazer", adicionar, peso, Base), sobre uma cópia só em memória. Nenhum pedido ao servidor sai dessa tela. (Vale para os pedidos da importação; os que o app já fazia sozinho continuam: D215.)
  - Resumo com o edital vazio: "Encontrei 12 matérias, 140 assuntos e 90 tópicos. Confira e corrija o que for preciso." Com edital cadastrado, vale o da D201.
  - Botões: **"Usar este edital"** (principal), "Voltar ao texto" e "Cancelar".
  - **Primeiro acesso:** ao lado do botão, "Ao usar, o edital fica salvo." O botão põe a lista no passo 1 e grava na hora, pela fila que já existe.
  - **Edição:** ao lado do botão, "Para gravar, use depois “Salvar edital”." O botão põe a lista na aba Edital como "(não salvo)". Só "Salvar edital" grava, com as recusas de hoje, e o ciclo é refeito nesse momento.
  - Nos dois casos aparece a barra da D210, e o foco segue a D212.
- Motivo: No primeiro acesso a tela do edital grava sozinha, então conferir nela gravaria antes da confirmação. Na edição, a regra da casa é salvar a aba inteira num só lugar; manter "Salvar edital" preserva "Descartar alterações" e as recusas. Os mesmos campos evitam aprender outra tela.
- Descartadas: prévia só de leitura e correção depois — no primeiro acesso gravaria uma lista ainda não corrigida; gravar direto na edição — dois botões gravariam a mesma aba, e um deles sem as recusas; pôr direto na aba, sem conferência — só serviria à edição e faria dois fluxos.
- Fontes: epic-importar-edital.md (Done when); EXPERIENCE.md (Foundation, Seu cadastro); app/web/src/ctx.ts (`Ctx`) e App.tsx (`gravar`, `salvarAba`).
- Para trocar: gravar direto na edição é chamar `salvarAba` no botão final.

## D205 — Como o texto é lido
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Quais regras transformam o texto colado em matéria → assunto → tópico?
- Decisão: As regras abaixo, em ordem, numa função pura em `app/shared/`, sem rede. As cinco árvores e os casos de `exemplos-de-edital.md` são o critério de aceite: se este texto e os exemplos divergirem, valem os exemplos.

  **1. Limpeza, por linha**
  - Unicode NFC; quebra de página vira quebra de linha; saem hífen invisível e espaço de largura zero; espaços repetidos viram um; caractere de uso privado (marcador do Word) vira "•".
  - Sai a linha sem letra nem número e a de número de página: "12", "- 12 -", "12/40", "Página 3 de 10". (Número de item sozinho na linha fica: D222.)
  - Sai o cabeçalho ou rodapé: linha vizinha de um número de página (sem contar as vazias) que (a) se repete e está sempre ao lado de um, ou (b) contém "concurso público" ou "edital" e não termina em ponto, ponto e vírgula, dois-pontos ou vírgula. (A parte (b) ficou mais estreita, e o que sai aparece uma vez em "Fora": D222. Cabeçalho de várias linhas: D230.)
  - Título em maiúsculas partido em duas linhas é juntado se a primeira termina em preposição, "e", vírgula, traço ou parêntese aberto, ou se a segunda começa por "E", "OU", "DE", "DA", "DO", "DAS", "DOS", "EM", "COM" ou "PARA". ("CARGO A" não termina em preposição: D223.)

  **2. Matéria**
  - "Maiúsculas" = todas as palavras em maiúsculas, menos artigos, preposições, "e" e "ou"; pelo menos 5 letras; sem número de 3 algarismos ou mais ("NBR ISO/IEC 27005" não é matéria). O que está entre parênteses não conta. Um número no começo da linha é ignorado ("1. LÍNGUA PORTUGUESA").
  - É matéria a linha que: (a) está toda em maiúsculas, sozinha; (b) começa com maiúsculas e dois-pontos, com o conteúdo na mesma linha; ou (c) começa com maiúsculas e segue com "1", "1." ou "1)".
  - Também é matéria, mas só se a primeira matéria do texto **não** veio em maiúsculas: (d) "Nome:" no começo da linha, depois de título, de linha curta ou de frase terminada, com inicial maiúscula, até 80 caracteres e sem número, ponto ou vírgula no nome; se a primeira veio com "Nome: 1", as outras também precisam do "1", salvo logo depois de um título de seção (com número na frente, "1. Língua Portuguesa: …": D232); (e) linha sozinha de até 60 caracteres, sem pontuação no fim, seguida de uma linha que começa em 1.
  - Linha que continua a anterior nunca é matéria: a anterior terminou em preposição, vírgula, traço ou parêntese aberto.
  - **Título seguido de outro título some; vale o último antes do conteúdo.** "NOÇÕES DE DIREITO" / "DIREITO PENAL" → Direito Penal.
  - O parêntese numa linha própria logo depois do título ("(Para os cargos de…)") é ignorado. (Não vira conteúdo, mas aparece nas partes de fora: D216.)

  **3. Títulos que não são matéria**
  - Os que começam por uma das palavras abaixo, em maiúsculas; Conhecimento(s), Anexo, Módulo, Bloco e Cargo valem também em minúsculas. São: Conhecimento(s) básicos, gerais, específicos, comuns ou complementares; Conteúdo(s) programático(s); Programa; Anexo; Módulo; Bloco; Cargo; Emprego; Nível; Ensino fundamental, médio, superior ou técnico; Para o, os, todos…; Objetos de avaliação; Prova objetiva, discursiva ou de…; Disciplinas; Analista, Técnico, Assistente, Auxiliar, Agente ou Auditor. (Módulo e Bloco com o nome da matéria depois do traço: D231.)
  - "Conhecimentos do Distrito Federal: 1 …" é matéria: só a lista acima é seção.
  - Exceção: "Conhecimentos gerais" ou "específicos" vira matéria se o conteúdo vem direto nele: na mesma linha, depois de dois-pontos; na linha seguinte, começando por número (Concurso Nacional Unificado); ou depois de já haver outra matéria. O último caso vale também para título de cargo.

  **4. Assunto e tópico, com numeração**
  - Aceita "1", "1.", "1)", "1 -", "1.1", "1.1.", com o texto no mesmo parágrafo ou em linhas separadas. O número só vale antes de letra maiúscula, aspas ou parêntese, e **se continua a sequência**: o próximo do mesmo nível, o primeiro de um nível abaixo ou o próximo de um nível acima. Pular um número é aceito só depois de ponto, ponto e vírgula, dois-pontos ou fecha-parêntese. Um novo "1" depois dessa pontuação recomeça a conta.
  - Espaço dentro do número ("1. 1.3") é aceito se o número inteiro continua a sequência.
  - Nunca vale depois de nº, n., art., lei, decreto, complementar, resolução, portaria, súmula, emenda, capítulo, título, seção, anexo, item, inciso, §, "e", "ou", "de", "do", "da", "a", "até". Por isso "Lei nº 8.112/1990", "art. 5º", "Lei 9.784 de 1999" e "Títulos 4 e 5" ficam no nome.
  - Primeiro nível = assunto. Segundo nível e todos abaixo = tópicos do mesmo assunto, em sequência. O primeiro nível é o do primeiro número da matéria: se ela começa em "1.1", 1.1 é assunto.
  - O texto do item vai inteiro para o nome, com dois-pontos, ponto e vírgula e pontos no meio.

  **5. Assunto e tópico, sem numeração**
  - Cada frase terminada em ponto é um assunto. O ponto não encerra a frase em "art.", "n.", "inc." e abreviações parecidas, nem dentro de parênteses.
  - "Nome: a; b; c." → assunto "Nome", com os tópicos a, b e c. Só vale com pelo menos um ponto e vírgula; "Poder Constituinte: originário, derivado e decorrente" é um assunto só.
  - Ponto e vírgula sem "Nome:" antes separa assuntos.
  - Linha de até 50 caracteres, sem pontuação no fim, seguida de linha que não começa em minúscula, é um item sozinho (lista com um item por linha).
  - Marcador no começo da linha (-, –, •, *, a), I -): tópico do assunto que veio antes; sem assunto antes, assunto. No meio do parágrafo, só "•" separa; "a)" e "b)" ficam no nome.

  **6. Linhas quebradas**
  - Fora os casos acima, a quebra vira espaço. Palavra cortada com hífen e continuada em minúscula é colada sem o hífen ("Compreen-/são").

  **7. O que fica de fora**
  - (Lista completa, ordem e forma de cada linha: D216.) Texto antes da primeira matéria; "Observação:", "Obs.:", "Nota:" ou "Atenção:" no começo da linha, até a próxima matéria ou linha vazia; títulos de seção; títulos sem conteúdo. Aparece em "Partes do texto que ficaram de fora" (D209).
  - Sem nenhuma matéria com conteúdo, o texto é recusado (D209).

  **Na dúvida, não adivinhar:** o texto continua no item anterior, e o usuário corrige na lista ou no próprio texto.
- Motivo: Um script descartável com estas regras leu trechos de onze editais (Cebraspe 2, FGV 2, FCC 2, Vunesp 2, Cesgranrio 1, TRT da 3ª Região 1, Receita Federal 1). Nos cinco de `exemplos-de-edital.md` a árvore foi conferida inteira; nos outros, só a lista de matérias e as contagens, com as falhas anotadas em "Limites conhecidos". A sequência dos números resolve leis, datas e artigos sem uma lista grande de exceções.
- Limites conhecidos, aceitos: subtítulo em maiúsculas dentro da matéria vira matéria (TJRR, "LEGISLAÇÃO ESTADUAL"); em edital sem maiúsculas e sem números, "Delegação:" no começo da linha pode virar matéria (TRT-2, 2018); palavra composta partida no hífen perde o hífen; itens sem numeração dentro de um item numerado ficam no nome dele; numa seção sem matéria ("ANALISTA JUDICIÁRIO – PSICOLOGIA"), o título do cargo vira a matéria.
- Descartadas: adivinhar por vocabulário de matérias — vira catálogo e falha em nomes novos; ler qualquer número como item — quebra em leis e datas; tópicos de terceiro nível no nome do segundo — nomes longos demais.
- Fontes: exemplos-de-edital.md (URLs); também https://conhecimento.fgv.br/sites/default/files/concursos/tjrr-edital-retificado-prorrogacao-incricao-02-para-09.08_.pdf, https://portal.trt3.jus.br/internet/transparencia/pessoal-1/concursos/servidor-1/download/editais-concurso-2022/ANEXO_II___Conteudos_Programaticos.pdf, https://www.trt2.jus.br/images/Institucional/concursos/servidores/2018/edital_2018.pdf, https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco7_versaoretificada17abr2024.pdf, https://cdn.direcaoconcursos.com.br/uploads/2024/09/pcdf-adm-conteudo-programatico.pdf e https://jcconcursos.com.br/media/uploads/anexos/concurso-unesp-edital-112-2026.pdf. Consulta em 2026-12-25.
- Para trocar: ajustar a regra e a árvore esperada no arquivo de exemplos, juntas. Nada gravado depende delas.

## D207 — Pesos
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: O peso vem do texto? Como preencher vários em seguida? Dá para confirmar com pesos faltando?
- Decisão: O peso entra **vazio** nas matérias novas; o app não o procura no texto. A que casou mantém o dela.
  - Dá para usar o edital com pesos faltando, nos dois modos. Na conferência, perto do botão: "Falta o peso de 9 matérias. Dá para informar agora ou depois de usar este edital." Com uma: "Falta o peso de 1 matéria. …" (Só contam matérias com nome: D218.)
  - Depois de "Usar este edital", o foco vai para o peso da primeira matéria sem peso válido.
  - **Enter no peso** leva ao peso da próxima matéria abaixo que ainda não tem peso válido; se não há, a "Adicionar assunto", como hoje. Vale na tela do edital e na conferência. Quem digita matéria por matéria não nota diferença.
  - As recusas não mudam: "Concluir cadastro" e "Salvar edital" listam cada peso que falta e levam ao campo.
- Motivo: O número de questões fica em outra tabela do edital, longe do conteúdo programático, e às vezes só por bloco de matérias; ler errado distorceria o ciclo em silêncio. Doze pesos com Enter são segundos.
- Descartadas: ler do texto — acima; peso 1 para todas — o ciclo pareceria pronto com prioridade falsa; exigir os pesos na conferência — no primeiro acesso perderia tudo se a página fechasse no meio.
- Fontes: ideas.md:167 (peso informado no cadastro); app/web/src/Edital.tsx (Enter no peso); app/shared/cadastro.ts (`faltas`); EXPERIENCE.md (tabela do Enter, que a história 1 acrescenta como exceção).
- Para trocar: o destino do Enter é uma linha em `Edital.tsx`.

## D209 — Falhas e bordas
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: O que acontece em cada falha e saída da importação?
- Decisão:

  | Caso | O que o app faz |
  | --- | --- |
  | Campo vazio | "Cole o texto antes de continuar." O foco fica no campo. (Só espaços e quebras de linha também é vazio: D218.) |
  | Nenhuma matéria | "Não encontrei nenhuma matéria neste texto. Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos, como “LÍNGUA PORTUGUESA” ou “Língua Portuguesa:”. Ajuste o texto ou cole outro trecho." O texto fica. |
  | Mais de 300.000 caracteres | "O texto tem 412.350 caracteres, e o limite é 300.000. Cole só o conteúdo programático do seu cargo." O campo não corta o texto sozinho. |
  | Partes não usadas | Na conferência, abaixo da lista, fechado: "Partes do texto que ficaram de fora (7)". Aberto, mostra cada linha, na ordem do texto. Só aparece se houver. Número de página e cabeçalho não entram. (Regra completa: D216; o cabeçalho entra uma vez: D222.) |
  | Lista vazia ao usar | "A lista está vazia. Adicione uma matéria ou volte ao texto." Nada muda no cadastro. (Matéria sem nome não conta: D218.) |
  | Falha ao gravar, primeiro acesso | A lista já está no passo 1. Aparece "Não consegui salvar.", com "Tentar de novo", como hoje. |
  | Falha em "Salvar edital" | Igual a hoje: a aba continua "(não salvo)". |
  | Cadastro concluído em outra aba | Ao usar, aparece no passo 1 o aviso que já existe ("O cadastro foi concluído enquanto esta tela estava aberta."), com "Ir para a tela inicial" (D45). |
  | Cancelar | Sem correção feita, volta ao edital na hora. O texto fica no campo enquanto a página estiver aberta. |
  | Cancelar com correção feita | Diálogo "Cancelar a importação?": "As correções que você fez nesta lista serão descartadas. O edital do cadastro continua como estava." Botões "Continuar conferindo" (principal, com o foco) e "Cancelar importação". |
  | Voltar ao texto com correção feita | Diálogo "Voltar ao texto?": "As correções que você fez nesta lista serão descartadas. O texto continua no campo." Botões "Continuar conferindo" (principal, com o foco) e "Voltar ao texto". Sem correção, volta direto. |
  | Recarregar ou fechar a página | Perde o texto e a conferência, sem aviso. O cadastro continua como estava. |
  | Trocar de passo ou aba | Não dá com a importação aberta (D204). |
  | "Descartar alterações" depois de usar, na edição | A aba volta ao último edital salvo, como hoje. Sair da edição pergunta "Sair sem salvar?", como hoje. |
  | Clique na notificação do lembrete | Com texto no campo ou lista aberta, a importação conta como alteração não salva: a tela não sai do lugar. |

  - "Correção" é qualquer diferença entre a lista e a que foi montada, inclusive peso e Base.
  - Depois de "Usar este edital", o campo de texto é esvaziado.
  - Os avisos do primeiro acesso não aparecem dentro da importação. Se uma gravação de antes falhar enquanto ela está aberta, o aviso espera a volta ao passo 1; não se perde.
- Motivo: O texto original continua no edital do usuário, e nada foi gravado, então recarregar custa um novo colar. As correções são trabalho; por isso só elas pedem confirmação. Os anexos inteiros conferidos têm de 43 mil a 122 mil caracteres, e a lista do maior texto lido ocupa 0,4 MB, longe dos 2 MB do servidor.
- Descartadas: guardar o rascunho no navegador ou no banco — mais um estado para limpar e conflito com outra aba; aviso do navegador ao fechar — o app não usa em nenhuma tela; esconder o que não foi lido — o usuário acharia que a lista está completa.
- Fontes: app/server/index.ts:78 (`MAX_CORPO`); app/web/src/App.tsx (`avisos`, `useLembrete`, `sairEdicao`); D45; medição do script em 2026-12-25 (404.608 bytes para 335.437 caracteres).
- Para trocar: o limite é uma constante; os textos ficam na tela da importação.

## D210 — Desfazer
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; a 2 usa igual ao trocar
- Pergunta: Depois de usar o edital importado, dá para voltar? E a barra "Desfazer" na conferência?
- Decisão: Nos dois modos, depois de "Usar este edital" aparece a barra que já existe: "Edital importado: 12 matérias, 140 assuntos e 90 tópicos." com "Desfazer". Os números são os do edital como ficou.
  - "Desfazer" devolve o edital **inteiro** de antes da importação, com os mesmos ids; no primeiro acesso, grava de novo.
  - (Foco depois de "Desfazer" e barra de uma exclusão anterior à importação: D219.) A barra some na **primeira mudança no edital** depois da importação, ao excluir outro item, ao trocar de passo ou aba e ao salvar.
  - Depois de salvar na edição não há volta pela tela (D25); o aviso da D201 diz isso antes. (Barra e salvamento em andamento: D259.)
  - Na conferência, excluir mostra a mesma barra de hoje, só para a lista em memória. Ela some ao sair da conferência.
- Motivo: No primeiro acesso a troca grava na hora, e refazer um edital digitado custaria horas. A barra some na primeira mudança porque devolver o edital inteiro apagaria os pesos digitados depois.
- Descartadas: sem volta no primeiro acesso — perda grande por um clique; barra até a próxima exclusão — apagaria o que veio depois; confirmação antes de gravar — a conferência já é a confirmação.
- Fontes: app/web/src/App.tsx (`Desfazer`, `acionarDesfazer`); app/server/cadastro.ts (`salvarEdital` aceita id que não existe mais); EXPERIENCE.md (Excluir e desfazer).
- Para trocar: tirar o novo tipo de `Desfazer`.

## D211 — Itens adiados que tocam esta tela
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Quais itens de `deferred-work.md` entram?
- Decisão:
  - **Entra — clique perdido em "Salvar edital"** (épico 2): com um peso inválido recém-digitado, um único clique em "Salvar edital" mostra a lista de faltas; em "Usar este edital" e em "Continuar para data da prova", faz a ação do botão. Teste com clique de mouse, sem Tab antes. (Vale também depois de deixar um item novo sem nome: D224.)
  - **Entra — palavra longa em "Meu ciclo"** (F11 do épico 3): em 375 px, um assunto com endereço de internet de 80 caracteres não faz a página rolar para o lado, em "Meu ciclo" nem na tela do edital.
  - **Fica — aba antiga desfaz o que outra salvou** (R4 do épico 4): vale para qualquer edição e pede decidir se a edição relê o cadastro. A importação parte da mesma cópia e não cria caminho novo; nenhum registro é apagado.
  - **Fica — avisos do primeiro acesso longe do campo** (R9 do épico 5): vale para os três passos. Logo depois de importar, o foco está perto do topo, junto do aviso.
- Motivo: Os dois que entram passam a ocorrer no uso normal: a importação faz digitar vários pesos seguidos, e editais reais trazem endereços longos no conteúdo (Caesb, TJMS). São correções pequenas de tela.
- Descartadas: levar os quatro — os dois que ficam mudam comportamento fora do edital; não levar nenhum — a importação exporia os dois primeiros.
- Fontes: deferred-work.md; app/web/src/styles.css (`.err:empty`, que some e empurra o botão); app/web/src/MeuCiclo.tsx; exemplos-de-edital.md.
- Para trocar: os adiados continuam em `deferred-work.md`.

## D212 — Teclado, leitor de tela e janela estreita
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Para onde vai o foco, o que é anunciado e como fica em 375 px?
- Decisão:
  - **Foco:** ao abrir, no campo de texto; depois de "Montar a lista", no título "Confira o edital"; em recusa, no campo de texto; em "Voltar ao texto", no campo; em "Cancelar", no botão "Colar o texto do edital"; ao fechar um diálogo, no botão que o abriu.
  - **Depois de "Usar este edital":** no peso da primeira matéria sem peso válido. Se todas têm: em "Continuar para data da prova" (primeiro acesso) ou em "Salvar edital" (edição).
  - Se a lista está vazia ao usar, o foco vai para "Adicionar matéria". (Também depois de "Desfazer" a importação: D219.)
  - **Anúncio:** o resumo da conferência fica em região `status`; as recusas, em `alert`, ligadas ao campo por `aria-describedby`, com `aria-invalid`. Mudar o resumo por uma correção o anuncia de novo.
  - **Campo grande:** Enter quebra linha, Tab sai do campo, sem atalho próprio.
  - **375 px:** uma coluna; campo com a largura da tela e pelo menos 12 linhas; botões quebram para a linha de baixo; a página não rola para o lado.
- Motivo: Segue o mínimo de acessibilidade do cadastro e o jeito como o foco já anda na tela.
- Descartadas: Ctrl+Enter para montar a lista — atalho que ninguém pediu; foco na primeira matéria da lista — pula o resumo.
- Fontes: EXPERIENCE.md (Accessibility Floor, Responsive); app/web/src/App.tsx (`focar`); app/web/src/styles.css:726.
- Para trocar: cada destino é uma chamada de `focar`.

## D213 — Divisão em histórias
- Data: 2026-12-25 · Marcação: segura · Ticket: épico
- Pergunta: Como dividir, e o que o botão faz na história 1 com o edital já preenchido?
- Decisão: Duas histórias, na ordem:
  1. **Importar com o edital vazio** (risco médio): leitura, conferência, uso, "Desfazer", pesos, ciclo igual ao digitado, no primeiro acesso e na edição; e os dois itens da D211. O botão **só aparece com o edital sem nenhuma matéria**. Se o usuário exclui todas, ele volta a aparecer.
  2. **Importar com edital cadastrado** (risco alto): escolha da D201 e casamento da D202. O botão passa a aparecer sempre.
  - "Ciclo igual ao digitado": o mesmo edital, digitado ou importado, com os mesmos pesos, Base, data e semana, gera os mesmos blocos (faixa, matéria, assunto, dia, duração e leitura).
  - Na aba Edital, "vazio" só ocorre com todas as matérias excluídas e ainda não salvas. As antigas saem ao salvar, como hoje.
- Motivo: A primeira entrega o uso principal sem tocar em dados existentes. A segunda pode tirar do edital itens com registros se casar errado, por isso o risco alto e os testes com registros e blocos feitos.
- Descartadas: três histórias, com a leitura separada — ela não entrega nada na tela; mostrar o botão desabilitado na história 1 — controle que não funciona.
- Fontes: epic-importar-edital.md (Done when); app/server/ciclo.ts (`refazerCiclo`).
- Para trocar: juntar as duas em uma só; o conteúdo não muda.

## D215 — "Nenhum pedido" durante a importação
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: A barra (INV-11) busca `/api/edital-fechado` sozinha, então "nenhum pedido até “Usar este edital”" é impossível ao pé da letra. Como ler essa verificação, a D204 e o E08-REQ-04, e o que o teste observa?
- Decisão: "Nenhum pedido" quer dizer **nenhum pedido causado pela importação**. Abrir, colar, montar, corrigir, voltar ao texto e cancelar não enviam nada. A barra e o lembrete continuam como são.
  - **O que o app pode enviar com a importação aberta, só por mecanismos que já existem:**
    - `GET /api/edital-fechado`, da barra: a cada minuto, ao focar a janela, ao voltar à aba e depois de uma gravação;
    - `GET /api/proximo`, do lembrete, só com bloco em andamento: no fim previsto ou conferindo um "Salvar edital" anterior; com o épico 7, também a cada 10 s com cronômetro;
    - no primeiro acesso, a gravação pedida **antes** de abrir a importação, que termina pela fila e leva só o cadastro que já estava na tela.
  - Nenhum deles leva o texto colado nem a lista em conferência.
  - **O teste não depende dos dois últimos:** usa banco sem bloco em andamento e abre a importação sem gravação na fila. Por isso só aceita o pedido da barra.
  - **Preparo:** `page.clock.install()` antes de abrir a página. Primeiro acesso: banco novo, sem digitar nada antes. Edição: cadastro concluído, sem bloco começado, todas as matérias excluídas e não salvas.
  - **Observa:** todo `request` e todo `websocket` da página, desde logo antes do clique em "Colar o texto do edital" até logo antes do clique em "Usar este edital", nos dois modos. No meio: colar o trecho da Caesb, montar, renomear, mudar um peso, excluir e desfazer. Em cada etapa, adiantar o relógio um minuto e esperar o `GET /api/edital-fechado` que isso provoca.
  - **Aceita, em qualquer quantidade:** só `GET` para a origem do app, caminho exato `/api/edital-fechado`, sem parâmetros e sem corpo.
  - **Reprova:** qualquer outro método, caminho ou origem, e qualquer WebSocket. Reprova também se o pedido da barra não vier depois do minuto: ou a barra parou, ou o teste não está observando.
  - **Depois de "Usar este edital", primeiro acesso:** sai `PUT /api/cadastro/edital`, com a lista corrigida. O corpo só tem `modo` e `edital`, e não contém "Nas provas, serão avaliados", trecho que fica de fora da lista.
  - **Depois de "Usar este edital", edição:** a mesma regra de aceitar e reprovar vale até logo antes do clique em "Salvar edital", com mais um minuto adiantado depois de aparecer "(não salvo)". Só esse clique envia o `PUT`, com o mesmo cuidado no corpo.
  - Nos dois modos, até o fim do teste, nenhum pedido vai para outra origem.
  - **Linha de verificação do E08-REQ-04:**
    - Entrada: "Nos dois modos, sem bloco em andamento nem gravação na fila: abrir, montar e corrigir o trecho da Caesb, adiantando o relógio um minuto em cada etapa, com os pedidos observados"
    - Resultado: "Até “Usar este edital” (na edição, até “Salvar edital”), só `GET /api/edital-fechado`, da barra. Depois, `PUT /api/cadastro/edital` com a lista, sem o texto colado. Nenhum pedido para fora do computador"
    - Método: "Teste e2e"
  - **E08-REQ-04 não muda:** "ler o texto" é montar a lista, e isso não faz pedido nenhum.
- Motivo: A garantia que importa é que o texto não sai da página e nada é gravado antes da hora. A busca da barra não toca em nenhuma das duas. Uma lista exata do que é aceito, com o relógio adiantado pelo teste, dá sempre o mesmo resultado e pega um pedido novo que alguém crie.
- Descartadas: parar a barra e o lembrete — a barra ficaria velha, o aviso de fim do bloco poderia falhar, e seria mudar código só para o teste; aceitar qualquer `GET` local — deixaria passar uma busca nova da importação ou o texto no endereço; contar pedidos ou esperar um tempo real — depende do relógio.
- Fontes: app/web/src/Barra.tsx:28-41; relogio.ts:12-24; lembrete.ts (`conferirFim`, `conferirEdital`); api.ts (`pedir`, `MUDAM_A_BARRA`, `Fila`); App.tsx (`gravar`, `salvarAba`); app/e2e/proximo.spec.ts:116-124 (relógio) e registro.spec.ts:103-108 (pedidos para fora); epic-cronometro, E07-REQ-12; exemplos-de-edital.md, trecho 1.
- Para trocar: a lista do que é aceito é uma condição no teste; parar as buscas exigiria mudar `Barra.tsx` e `lembrete.ts`.

## D216 — Partes do texto que ficaram de fora
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1
- Pergunta: Em que ordem e com que forma aparecem as linhas de fora? E o título partido em duas linhas, o parêntese sozinho na linha, o parêntese tirado do nome, o item repetido e o caso de exemplo sem "Fora"?
- Decisão: Leitura A, a ordem do texto. **Regra única: cada linha do texto da qual nada foi para a lista aparece em "Fora", inteira, como está no texto, na ordem do texto.**
  - **Como está no texto:** só com a limpeza dentro da linha (espaços repetidos e das pontas, hífen invisível, espaço de largura zero, marcador do Word virado "•"). Marcador, número, dois-pontos, ponto e maiúsculas ficam: "2. INFORMÁTICA", "CONHECIMENTOS ESPECÍFICOS:", "INFORMÁTICA: .".
  - **Uma linha do texto, uma linha em "Fora":** título partido em duas aparece em duas. O número entre parênteses é o de linhas mostradas. Linhas iguais aparecem cada uma no seu lugar.
  - **São de fora, lista completa:** texto antes da primeira matéria; título de seção que não vira matéria, e o texto solto depois dele até o próximo título; título seguido de outro título; título e linhas de matéria que não deram nenhum assunto; observação, até a próxima linha vazia ou o próximo título, de matéria ou de seção; parêntese em linha própria depois do título.
  - **Parêntese em linha própria:** só o que ocupa linhas inteiras, do "(" ao ")" que o fecha. Se há texto depois do ")", ou se ele não fecha, é conteúdo.
  - **Linha usada em parte não aparece**, nem o pedaço que saiu: número do item, marcador, parêntese tirado do nome da matéria ("(NÍVEL SUPERIOR)") e item repetido que se juntou ao igual.
  - **Nunca aparecem:** linha vazia ou sem letra nem número, número de página e cabeçalho ou rodapé de página, repetido ou não (caso 25). (Trocado pela D222: o cabeçalho aparece uma vez; o número de página, não.)
  - **Texto recusado** (nenhuma matéria): a função devolve todas as linhas em "Fora", mas a tela não as mostra, porque o usuário continua na etapa do texto.
  - **Exemplo sem "Fora" escrito** quer dizer "Fora" vazio, e o teste confere isso.
  - Em `exemplos-de-edital.md`, "CONTEÚDO PROGRAMÁTICO" sobe para a 2ª linha do "Fora" do trecho 3, e entram os casos 31 a 34. Onde o protótipo diverge desta regra, vale a regra.
- Motivo: O usuário compara a lista com o edital aberto. Linha igual à do texto e na mesma ordem é o que ele acha com os olhos ou com a busca. A regra não tem exceção, e o teste a confere comparando linhas. A inversão do trecho 3 veio do modo como o protótipo segura o título até ler a linha seguinte.
- Descartadas: B, valer o exemplo — cria uma exceção que só explica um script; C, a tela reordenar — o contrato deixaria de dizer o que a tela mostra; linha transformada — mostra um texto que não está no edital; esconder o parêntese sozinho — ele diz para que cargo é a matéria, e some conteúdo sem aviso; mostrar pedaços de linha — enche a lista com números e repetições.
- Fontes: exemplos-de-edital.md, trechos 1 a 5 e casos 16, 19 a 25; story-colar-o-texto-e-montar-o-edital.md (tabela da etapa 2); E08-REQ-12; D205, partes 1, 2 e 7; D209; protótipo rodado em 2026-12-25 com os casos novos (árvores iguais às escritas; o "Fora" dele diverge).
- Para trocar: a função guarda o número de cada linha; mudar a forma é mudar o que ela devolve para a linha, junto com os exemplos.

## D217 — Avisos da conferência: Base e tópico de mesmo nome
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; vale igual na 2
- Pergunta: Os avisos "Já marquei Base em…" e "Onde o edital não subdivide…" mudam com as correções? Como fica a lista com três ou mais matérias?
- Decisão: São **fixos**. Contam o que o app fez ao montar a lista e não mudam quando o usuário desmarca, renomeia, exclui ou desfaz. Só mudam com outro "Montar a lista".
  - Todos os nomes aparecem, na ordem da lista montada: "A"; "A e B"; "A, B e C". Sem vírgula antes do "e" e sem cortar.
  - A mesma forma vale em "Matérias que saem: …", da história 2, mas esse aviso acompanha as correções (E08-REQ-34).
  - Só o resumo e "Falta o peso de…" acompanham as correções na história 1.
- Motivo: As duas frases estão no passado e continuam verdadeiras. Aviso que some ou muda enquanto se marca uma caixa desloca a tela e chama atenção sem precisar.
- Descartadas: acompanhar as correções — mais estados e testes, sem mudar o que o usuário faz; sumir na primeira correção — quem corrige um nome perderia o aviso sobre a Base.
- Fontes: D206; D208; story-colar-o-texto-e-montar-o-edital.md (tabela da etapa 2).
- Para trocar: calcular os avisos da lista em tela, e não da montada.

## D218 — Campo vazio e matéria sem nome
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; vale igual na 2
- Pergunta: Texto só com espaços é campo vazio? Matéria sem nome conta ao usar, no resumo e em "Falta o peso de…"?
- Decisão:
  - **Campo vazio** inclui só espaços e quebras de linha. A ordem das recusas é: vazio, tamanho, nenhuma matéria. O tamanho conta o texto inteiro do campo. "Texto na importação", do E08-REQ-17, usa a mesma conta: só espaços não seguram a tela.
  - **Item sem nome não conta**, nem o que há dentro dele: no resumo, em "Falta o peso de…", na barra "Edital importado: …" e, na história 2, no que entra e sai. (E não sai em "Trocar": D225.)
  - **Lista vazia** = nenhuma matéria com nome. "Usar este edital" mostra "A lista está vazia. …", com o foco em "Adicionar matéria".
  - "Falta o peso de…" conta as matérias com nome sem peso válido: vazio, zero ou texto. O foco depois de usar segue a mesma conta.
  - Se há outra matéria com nome, a sem nome vai para a tela do edital como está, e o app a trata como hoje. Nada some sem aviso ao usar. (O item novo vazio de que se acabou de sair não vai: D224.)
  - O botão "Colar o texto do edital" segue o que está na tela: matéria sem nome ainda à vista conta como matéria (E08-REQ-01). (Na história 2 o botão aparece sempre, e a pergunta só com matéria com nome: D225.)
- Motivo: O envio ao servidor já descarta item sem nome. Contar o que não será gravado daria um resumo falso e deixaria usar um edital que se grava vazio.
- Descartadas: contar a matéria sem nome — acima; recusar a lista até dar nome — recusa nova que a tela do edital não tem; apagar itens sem nome ao usar — perderia assuntos já digitados neles.
- Fontes: app/web/src/api.ts (`editalParaEnvio`); app/web/src/Edital.tsx (`sair`); app/shared/cadastro.ts (`faltas`, `pesoErro`); D207; D209.
- Para trocar: uma função que filtra os itens com nome, usada pelas contagens.

## D219 — O que some com a importação aberta, e a barra "Desfazer"
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; vale igual na 2
- Pergunta: Na edição, somem também "Seu cadastro" e "Voltar à tela inicial"? O que ocorre com a barra de uma exclusão feita antes de abrir? Para onde vai o foco depois de desfazer a importação?
- Decisão:
  - Com a importação aberta, só ficam a barra "% do edital fechado" e a tela da importação. Na edição, somem também o título "Seu cadastro" e o link "Voltar à tela inicial". O `h1` é o da etapa.
  - **Avisos da tela do edital** (lista de faltas, falha ao gravar, barra "Desfazer"): ficam escondidos, sem se perder, nos dois modos. Voltam ao cancelar, se ainda valem. Ao usar, a lista de faltas e a falha voltam e se atualizam como hoje.
  - **Barra de uma exclusão anterior:** some ao abrir e volta ao cancelar, funcionando. Ao usar, dá lugar à barra "Edital importado: …" e não volta mais, nem depois de desfazer.
  - A barra da conferência é separada e não mexe na de fora.
  - **Foco depois de "Desfazer" a importação:** "Adicionar matéria", como nos outros "Desfazer", nos dois modos.
- Motivo: O link sairia da importação sem as perguntas da D209, e dois títulos principais confundem. Cancelar devolve o edital como estava (E08-REQ-15), e isso inclui poder recuperar a matéria que acabou de sair. Depois de usar, a barra antiga poria essa matéria dentro do edital importado.
- Descartadas: manter o link e tratá-lo como cancelar — segundo botão para a mesma coisa; apagar a barra ao abrir — perderia o último "Desfazer" só por espiar a importação; foco no botão "Colar o texto do edital" depois de desfazer — destino diferente dos outros "Desfazer".
- Fontes: app/web/src/SeuCadastro.tsx:36-39; app/web/src/App.tsx (`acionarDesfazer`, `avisos`); D204; D209; D210; D212; pesquisa da história 1, armadilha 5.
- Para trocar: a barra é um estado que a tela deixa de desenhar; apagá-lo ao abrir é uma linha. O foco é uma chamada de `focar`.

## D220 — Resumo quando nada entra nem sai
- Data: 2026-12-25 · Marcação: segura · Ticket: história 2
- Pergunta: Que resumo vale quando só mudam a ordem, um nome, um peso ou a Base?
- Decisão: O resumo compara a lista em conferência com o edital de antes, igual nos dois modos: (Na edição, conta também o que está salvo e já tinha saído da tela: D257.)

  | Caso | Resumo |
  | --- | --- |
  | Entra algo e nada sai | "Entram 3 matérias, 40 assuntos e 12 tópicos. O que já estava no edital continua." |
  | Entra e sai | "Entram … . Saem … ." |
  | Só sai | "Saem 2 matérias, 14 assuntos e 20 tópicos." |
  | Nada entra nem sai, e a lista difere do edital de antes na ordem, em um nome, peso ou Base | "Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui." |
  | Lista igual ao edital de antes | "Nada muda: a lista está igual ao edital de antes." |

  - A última frase troca a da D201 ("tudo o que está no texto já está no edital"), que seria falsa se o usuário excluísse na conferência o que tinha entrado.
  - A conta é por item, não por nome: renomear não faz entrar nem sair. Excluir e digitar de novo conta um que sai e um que entra, porque o novo não tem os registros do antigo.
  - Igual quer dizer mesmos itens, ordem, nomes, pesos e Base.
  - "Usar este edital" funciona em todos os casos.
- Motivo: Cada frase é verdadeira sempre que aparece. Trocar só a ordem muda o ciclo, então "Nada muda" enganaria.
- Descartadas: detalhar cada mudança ("2 pesos e 1 nome") — mais contas sem ajudar a decidir; uma frase só para os dois casos — esconderia que "Trocar" mudou a ordem; manter a frase da D201 com mais uma condição — três textos para o mesmo zero.
- Fontes: D201; D202; app/web/src/api.ts (`chave`, `assinatura`); E08-REQ-34.
- Para trocar: só textos e uma comparação.

## D221 — Quando cada aviso de saída aparece
- Data: 2026-12-25 · Marcação: segura · Ticket: história 2
- (Condições e textos trocados pelas D227, D228 e D235; valem também para o que já tinha saído da tela sem salvar: D257.)
- Pergunta: "Se alguma só mudou de nome…" aparece quando só saem assuntos ou tópicos? Os avisos de registros e de blocos aparecem para item que nunca foi salvo?
- Decisão:

  | Aviso | Aparece se |
  | --- | --- |
  | "Matérias que saem: …" e "Se alguma só mudou de nome, …" | sai pelo menos uma matéria, salva ou não, nos dois modos. Nomes como no edital de antes |
  | "Os registros de estudo do que sair…" | edição, e pelo menos um item que sai (matéria, assunto ou tópico) já foi salvo |
  | "Os blocos das matérias que saem…" | edição, e pelo menos uma matéria que sai já foi salva |

  - "Já foi salvo" = o item tem id. Se só parte do que sai tem id, a frase aparece inteira, sem separar os itens.
  - O resumo conta tudo o que sai, com ou sem id.
- Motivo: "Alguma" só pode ser matéria. Item nunca salvo não tem registro nem bloco, e avisar da perda assustaria à toa. Uma frase só, no caso misto, continua verdadeira.
- Descartadas: mostrar sempre na edição — aviso falso; listar quais itens têm registros — a tela não recebe esse dado (D201); dizer também "se algum assunto mudou de nome" — em troca de edital muitos mudam de redação, e o aviso apareceria quase sempre.
- Fontes: D201; app/server/cadastro.ts (`tirarAusentes`); app/web/src/api.ts (`editalParaEnvio`, ids); E08-REQ-35.
- Para trocar: tirar a condição do id em cada aviso.

## D222 — Limpeza que não apaga conteúdo em silêncio
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; vale igual na 2
- Pergunta: O que fazer quando a limpeza tira, sem mostrar em "Fora", número de item sozinho na linha, linha de conteúdo com "edital" ou título de matéria repetido ao lado de número de página?
- Decisão: As duas coisas: proteger o que dá para reconhecer (B) e mostrar o cabeçalho que ainda sair (A). Número de página continua sem aparecer. "Linha" abaixo já não conta as vazias.
  - **Número de item sozinho na linha.** Uma linha só com algarismos é número de item, e não de página, se faz parte de uma **conta em linhas separadas**. Entram na conta as linhas que só têm número ("1", "2.", "3)", "1.1") e em que:
    - a linha de baixo começa em maiúscula (com ou sem aspas ou parêntese antes) e não é título: até os dois-pontos, não está toda em maiúsculas;
    - a linha de cima não termina em preposição, artigo, "e", "ou", vírgula ou traço.
  - **Começo da conta:** o "1" logo abaixo de uma linha toda em maiúsculas ou terminada em dois-pontos; ou um número que não tem forma de número de página ("1.", "1)", "1.1").
  - **Continuação:** o número seguinte da D205, parte 4, **sem pular nenhum**, até 10 linhas abaixo do anterior da conta. Número que não continua a conta é ignorado, e ela segue.
  - O começo só vale se houver continuação: "1" sem "2" nem "1.1" perto é número de página.
  - Só algarismos são protegidos. "- 12 -", "12/40", "Página 3" e "2 –" são sempre número de página.
  - **Página no meio da conta:** "12" entre o 2 e o 3 sai. Em "3" / "3" / "Bancos", sai o primeiro, porque a linha de baixo dele não começa em maiúscula. "2" depois de "Redes e" sai. Em item com o número junto do texto ("1 Redes."), número sozinho é sempre de página.
  - **Cabeçalho ou rodapé**, sempre vizinho de número de página:
    - (a) o texto se repete e está sempre ao lado de um, como hoje;
    - (b) contém "concurso público" ou "edital", **começa por letra maiúscula, está todo em maiúsculas ou tem algarismo**, e não termina em ponto, ponto e vírgula, dois-pontos, vírgula, traço, preposição, artigo, "e" ou "ou". É novo o que está em negrito e, nos finais, tudo depois de vírgula.
  - **O que aparece em "Fora"** (no lugar de "Nunca aparecem", da D216): todo cabeçalho ou rodapé retirado aparece **uma vez**, no lugar da primeira retirada, inteiro. As outras retiradas do mesmo texto não aparecem nem contam no número entre parênteses. Nunca aparecem só a linha vazia ou sem letra nem número, o número de página e as repetições do cabeçalho.
  - Mudam o "Fora" do trecho 2 (ganha, no fim, "TRIBUNAL DE JUSTIÇA DO ESTADO DE MATO GROSSO DO SUL | CONCURSO PÚBLICO 2024") e o do caso 25 (ganha "EDITAL Nº 1 – CONCURSO PÚBLICO"). Nenhuma árvore muda. Trechos 1, 3, 4 e 5 e casos 12 e 13 ficam iguais.
- Motivo: Nenhuma regra separa sempre um cabeçalho de um título, então o que sai precisa estar à vista. Uma vez basta para o usuário achar, e um edital de 72 páginas gera uma linha, e não 72. Mostrar só o número não ajudaria: ele não é conteúdo. A proteção veio do que os editais reais trazem: as linhas perdidas ali eram frases com "Edital" no meio.
- Conferência: cópia descartável de `importar.ts` com a regra. Dos 138 testes da leitura, 135 passam; os 3 restantes são os que a decisão muda (trecho 2, caso 25 e o teste "D205-1: cabeçalho que se repete…", que ganha "Fora: Tribunal X"). Em 12 atos inteiros, em duas extrações cada, o que mudou por esta regra está fora do conteúdo programático, e as frases antes cortadas voltaram. A busca dos números é linear.
- Limites aceitos:
  - título repetido, sempre ao lado de números de página que não formam conta (11 e 12), ainda sai da árvore, mas aparece em "Fora" (caso 47); se era o único título, o texto pode ser recusado, e aí a tela não mostra "Fora";
  - número de página igual ao próximo item, com a linha de baixo em maiúscula, fica com o lugar do item, e o texto dos dois se junta, sem perda (caso 40);
  - em matéria com título em minúsculas e sem dois-pontos, "1" sozinho não começa a conta.
- Descartadas: só mostrar, sem proteger — a conta desfeita continuaria errada; mostrar toda retirada ou os números — dezenas de linhas de ruído; título em maiúsculas nunca ser cabeçalho — "PREFEITURA DE …" no alto de cada página viraria matéria e levaria o conteúdo seguinte; proteger a linha que vem depois de outra aberta — o cabeçalho cai no meio da frase com frequência (caso 44); manter — perda silenciosa.
- Fontes: app/shared/importar.ts (`limpar`, `numeracao`, `continuaSequencia`); D205, partes 1 e 4; D216; exemplos-de-edital.md, trecho 2 e casos 12, 13 e 25; os 12 atos da pesquisa da história 1, relidos em 2026-12-25.
- Para trocar: "Fora" é um conjunto de textos já mostrados; a distância de 10 linhas é uma constante. Nada gravado depende delas.

## D223 — Palavras curtas no nome da matéria
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 1; vale igual na 2
- Pergunta: Qual regra separa sigla de palavra comum de até 3 letras, em "GEOGRAFIA DE SÃO PAULO", "HISTÓRIA DO RIO" e "CARGO A"?
- Decisão: Em nome de matéria todo em maiúsculas, palavra de até 3 letras fica como está **só se não tem acento, til nem cedilha e não está nesta lista**: ATO, BEM, COR, LEI, LUZ, MAR, RIO, SER, SOL, SOM, SUL, USO, VIA. As outras viram "São", "Rio", "Sul", "Gás". Artigos, preposições, "e", "ou" e números romanos seguem a D214.
  - **Letra de ordem:** "A", "E" ou "O" fica maiúscula se vem logo depois de cargo, emprego, parte, anexo, módulo, bloco, grupo, nível ou classe **e** no fim do nome ou antes de vírgula, ponto e vírgula, dois-pontos ou traço com espaço: "Cargo A", "Parte A – Direito do Mar".
  - **No fim da linha, a letra de ordem não conta como preposição, artigo nem "e"**: "CARGO A" não se junta mais ao título de baixo (D205, parte 1).
  - Assunto e tópico continuam com a grafia do edital.
- Motivo: Sigla quase nunca leva acento, e a lista cobre as palavras curtas que aparecem em nomes de estados e de matérias. Errar para o lado da sigla mantém "SUS", "ECA" e "TI" certos. A letra de ordem não é só aparência: hoje "CARGO A" seguido de "DIREITO PENAL: Crime." perde a matéria inteira.
- Limite aceito: palavra curta comum fora da lista fica em maiúsculas ("REI", "PAZ"); sigla com mais de 3 letras vira "Caesb" (D214); "CARGO A ANALISTA", sem traço, dá "Cargo a Analista". O usuário corrige na conferência.
- Descartadas: sigla só sem vogal — "SUS", "TI", "ECA" e "OAB" virariam palavras; lista de siglas — cresce sem fim, e a falha estraga o nome certo; só a regra do acento — não resolve "Rio" e "Sul".
- Fontes: app/shared/importar.ts (`nomeMateria`, `terminaAberta`); D214; exemplos-de-edital.md, caso 30; cópia descartável rodada em 2026-12-25.
- Para trocar: a lista é uma constante. A comparação da D202 ignora maiúsculas, então nada mais muda.

## D224 — Clique depois de deixar um item novo sem nome
- Data: 2026-12-25 · Marcação: segura · Ticket: história 1; vale igual na 2
- Pergunta: Corrigir agora o clique que se perde quando o item novo sem nome some com o botão do mouse apertado? O que se vê em cada botão?
- Decisão: Corrigir agora, na conferência e na tela do edital, com o mecanismo de `useTocados` generalizado. Com o botão do mouse apertado, a retirada espera ele subir e o clique terminar; com Tab ou Enter, vale na hora, como hoje. (Tab para o peso da mesma linha não tira: D233.)
  - **Na hora de tirar, o app confere de novo**, na lista atual e pela chave do item. Só tira se ele ainda existe, continua sem nome e vazio (matéria: sem peso e sem assunto; assunto: sem tópico) e o campo do nome não está com o foco. (Vale o foco em qualquer controle da linha: D233.) Se tirou, faz a mesma conferência com o item de cima.
  - **Ordem:** ação que acrescenta item ("Adicionar matéria", "Adicionar assunto", "Adicionar tópico") roda antes da retirada. **Toda outra ação de botão que lê, troca ou deixa a lista conclui primeiro as retiradas que esperam**: "Usar este edital", "Voltar ao texto", "Cancelar", "Salvar edital", "Descartar alterações", "Desfazer", "×", "Colar o texto do edital", "Voltar à tela inicial" e a troca de passo ou aba.
  - Retirada que espera é descartada quando a lista é montada de novo ou a importação fecha.

  | Clique, com um item novo sem nome recém-deixado | O que se vê |
  | --- | --- |
  | "Usar este edital" | A lista vai sem o item, com a barra "Edital importado: …", que não some sozinha. Se era a única matéria: "A lista está vazia. …" |
  | "Voltar ao texto", "Cancelar" | O item não conta como correção: sem outra, sai direto, sem diálogo |
  | "Salvar edital", "Continuar para data da prova" | A ação ocorre no primeiro clique, sem o item |
  | "Adicionar matéria" | Uma linha nova só, com o foco; a vazia sai |
  | "Adicionar assunto", com a matéria sem nome | O assunto entra nela, com o foco, e a matéria fica. Se o assunto também ficar vazio, saem os dois |
  | "×" do próprio item | O item sai, sem barra "Desfazer", com foco em "Adicionar matéria" |
  | "×" de outro item | O outro sai, com a barra; "Desfazer" o devolve ao lugar certo |
  | Fora de qualquer botão | O item sai depois do clique |

  - **Teste e2e, com mouse, um clique e sem Tab**, janela de 800 px: na conferência, "Usar este edital", "Adicionar matéria", "×" do próprio item e "Cancelar"; na tela do edital, "Salvar edital", "Continuar para data da prova" e "Adicionar assunto" com a matéria sem nome. Mais um: item que ganha nome antes de o botão subir continua na lista. Com Tab, o item some na hora.
- Motivo: É o mesmo defeito que a D211 mandou corrigir, na mesma tela e com o mecanismo já pronto. Hoje o clique em "Adicionar assunto" pode até cair em outra matéria. Concluir as retiradas antes de usar evita levar uma linha vazia para o cadastro, abrir um diálogo sem motivo e apagar a barra "Desfazer" (D210).
- Descartadas: manter adiado — conferir a lista é justamente onde se cria e se abandona item; deixar o item vazio até a próxima ação — linhas vazias se acumulam; sempre retirar antes da ação — "Adicionar assunto" perderia a matéria em que se clicou; sempre depois — a linha vazia iria para o cadastro.
- Fontes: app/web/src/Edital.tsx (`sair`, `novoAssunto`); tocados.ts; Importar.tsx (`usar`, `corrigiu`); App.tsx (`editar`, `usarImportado`, `salvarAba`); itens.ts (`guardarItem`, `devolverItem`); D209, D210, D211 e D218. Lido no código; não testado no navegador.
- Para trocar: voltar a retirar na saída do campo é trocar uma chamada em `sair`.

## D225 — Item sem nome em tela, ao acrescentar ou trocar
- Data: 2026-12-26 · Marcação: segura · Ticket: história 2
- Pergunta: Matéria, assunto ou tópico sem nome, com algo dentro, conta para a pergunta e o resumo? Sai em "Trocar"? "Entra" se ganhar nome?
- Decisão: **Item sem nome não participa da importação: ela não o tira, não o casa e não o conta.**
  - **Pergunta e resumo novo** só aparecem com pelo menos uma matéria **com nome** em tela. Se só há matéria sem nome, vale o resumo da história 1 ("Encontrei …"), e o texto entra como em "Acrescentar": os dois modos dariam a mesma lista. (Na edição, com matérias salvas excluídas, somam-se a frase e os avisos do que sai: D258.)
  - **"Acrescentar":** o item sem nome fica onde está. **"Trocar":** fica no fim da lista do pai (matéria no fim do edital; assunto no fim da matéria), com tudo o que tem dentro.
  - Assunto sem nome dentro de matéria que sai vai com ela. Tópico sem nome é sempre vazio, e assunto ou matéria sem nome e sem nada sai ao abrir (D224).
  - **Ganhou nome na conferência:** entra na conta, com o que tem nome dentro dele. **Foi excluído sem nome:** não conta como saída; o resumo é o de "Nada entra nem sai…".
  - "Igual ao edital de antes" compara também os itens sem nome.
- Motivo: Item sem nome nunca foi salvo, então não tem id nem registro, mas pode ter assuntos que o usuário acabou de digitar. Se ficar, nenhum aviso é preciso e nada some calado. O botão "×" o tira.
- Descartadas: sair sem aviso — o resumo diria que nada muda enquanto a linha some; sair com aviso — mais um texto para um caso raro; perguntar também quando só há matéria sem nome — escolha sem efeito.
- Fontes: app/web/src/api.ts (`editalParaEnvio` não envia item sem nome); app/web/src/Edital.tsx (`Nome` não deixa apagar um nome salvo); D218, D224; pesquisa da história 2, lacuna 1; protótipo em `d225/juntar.mjs`.
- Para trocar: uma condição na função que junta.

## D226 — Nomes repetidos no edital em tela
- Data: 2026-12-26 · Marcação: segura · Ticket: história 2
- Pergunta: Com dois "Atos" na mesma matéria, ou duas matérias "Direito", o segundo sai em "Trocar"?
- Decisão: Não. **Um item do edital está no texto se os nomes dele e dos pais estão no texto.** Item que está no texto fica, repetido ou não, nos dois modos.
  - **Procura no conjunto dos iguais:** um assunto do texto é novo só se nenhuma das matérias iguais o tem; um tópico, só se nenhum dos assuntos iguais o tem, dentro delas. O novo entra na **primeira** das iguais.
  - **Dentro de cada repetido**, em "Trocar", sai o que não está no texto. Assunto que o texto traz sem subitem mantém os tópicos em todos os iguais (E08-REQ-33).
  - **Matéria repetida que ficou sem nenhum assunto sai**, e conta. A primeira das iguais fica sempre. Assunto repetido fica mesmo sem tópico, porque pode ter registros.
  - **Ordem em "Trocar":** o repetido vem logo depois do primeiro igual, na ordem em que estavam. Em "Acrescentar", nada muda de lugar.
  - **Tópico de mesmo nome (D206):** só se cria se nenhuma das matérias iguais tem tópico.
  - **Colar o próprio edital** nunca faz entrar nem sair nada. O resumo é "Nada muda: …", ou "Nada entra nem sai do edital. …" se o repetido mudou de lugar. A exceção é a D206: matéria sem nenhum tópico ganha os de mesmo nome.
  - Se sai uma matéria e outra de mesmo nome (comparado como na D202) está na lista em conferência, o aviso diz: "Matérias que saem: Direito (há outra com esse nome na lista)."
- Motivo: "O que não estiver no texto sai" é o que a tela promete, e "Atos" está no texto. Tirar o segundo guardaria registros fora de vista por uma repetição que o usuário nem pediu para mexer.
- Conferência: protótipo com 20.000 editais sorteados, com repetidos nos três níveis: colar o próprio edital não faz entrar nem sair nada, "Acrescentar" nunca tira, repetir a importação não faz entrar nem sair nada, nenhuma chave se repete, e em "Trocar" não sobra nada fora do texto. 40 matérias com 4.000 assuntos: cerca de 25 ms.
- Descartadas: letra da D202 — tira de vista item com registros, e o aviso parece falso; o repetido ficar inteiro, sem conferir o que há dentro — sobraria no edital o que não está no texto; juntar os repetidos num só — mudaria registros de item.
- Fontes: D202, D206; E08-REQ-30, 31 e 33; pesquisa da história 2, lacuna 2 (medida); `d225/juntar.mjs`.
- Para trocar: casar só com o primeiro do índice.

## D227 — Aviso dos registros, conforme o que sai
- Data: 2026-12-26 · Marcação: segura · Ticket: história 2
- Pergunta: "Deixam de contar no acerto das matérias" é falso quando só sai tópico. Que texto vale em cada caso?
- Decisão: O aviso é montado com frases, cada uma com a sua condição, **só na edição** e só por item já salvo (com id):

  | Frase | Aparece se |
  | --- | --- |
  | A. "Os registros de estudo do que sai ficam guardados e continuam nos dias estudados." | sai assunto ou tópico salvo |
  | B. "Os dos assuntos que saem deixam de contar no acerto das matérias e no edital fechado." | sai assunto salvo, sozinho ou com a matéria |
  | C. "Os dos tópicos que saem de assuntos que ficam continuam no acerto das matérias, mas esses tópicos deixam de contar no edital fechado." | sai tópico salvo, e o assunto dele fica |

  - Matéria ou assunto: A e B. Só tópico: A e C. Os dois: A, B e C. As frases vêm num parágrafo só, nessa ordem.
  - "Depois de salvar, o app não traz de volta o que saiu." vira frase própria, a última dos avisos: aparece se sai qualquer item salvo.
- Motivo: Cada frase é verdadeira sempre que aparece. No código: o acerto da matéria e a prioridade somam os registros por assunto do edital; a barra conta tópico por tópico; os dias estudados vêm dos registros, sem olhar o edital. A frase C fala do tópico, e não do registro, porque, se o assunto ficar sem nenhum tópico, os registros dele voltam a valer para o assunto inteiro na barra.
- Descartadas: uma frase que valha para tudo ("podem deixar de contar") — não diz o que acontece; manter — falsa para tópico; citar também o caderno de erros — mais uma frase, e a D201 já escolheu o que dizer.
- Fontes: app/server/entregas.ts:39-85 (`materiaDe` por assunto, `retirados`); app/server/ciclo.ts (`acerto` em `materiasDe`); app/shared/entregas.ts:33-47 (`topicosFechados`); app/server/registro.ts (`diasEstudados`); pesquisa, lacuna 3 (9 de 12 mantidos; barra de 22% para 0%).
- Para trocar: só textos.

## D228 — Aviso dos blocos cita o que está em andamento
- Data: 2026-12-26 · Marcação: segura · Ticket: história 2
- Pergunta: O bloco em andamento da matéria que sai também some. O aviso diz?
- Decisão: Sim, sempre na mesma frase: "Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos e o que estiver em andamento." Aparece na edição, se sai matéria já salva.
- Motivo: Salvar apaga todos os blocos da matéria, em qualquer estado. "O que estiver" é verdadeiro com ou sem bloco aberto, e não depende do cronômetro do épico 7.
- Descartadas: só quando houver um — a conferência não recebe esse dado; citar o tempo contado — só existe com o épico 7; não citar — perda sem aviso.
- Fontes: app/server/cadastro.ts:223 (`DELETE FROM bloco_planejado WHERE materia_id = ?`); em `epico/7-cronometro`, `apagarCronometroDaMateria`.
- Para trocar: só texto.

## D229 — "C", "C++" e "C#"
- Data: 2026-12-26 · Marcação: segura · Ticket: ajustes da leitura (novo); a história 2 usa a mesma função
- Pergunta: Contar "+" e "#" como parte do nome?
- Decisão: Sim, **só colados à direita de uma letra e sem letra depois**. Em `chaveNome`, uma sequência de "+" e "#" logo depois de uma letra fica, se o que vem depois dela não é letra. Todo o resto continua virando espaço.
  - São diferentes: "C", "C++", "C#"; "F" e "F#"; "C++11" e "C11"; "Notepad" e "Notepad++".
  - Continuam iguais: "Word+Excel" e "Word Excel"; "TI + redes" e "TI redes"; "C++." e "c++".
- Motivo: Hoje dois dos três assuntos somem sem aparecer em "Fora", e "C#" herdaria os registros de "C". São linguagens diferentes em qualquer edital de TI.
- Limite aceito: "C ++", com espaço, continua igual a "C", e por isso diferente de "C++".
- Descartadas: manter — perda calada; contar todo símbolo — "m²" e aspas separariam nomes iguais; só uma lista de nomes — cresce.
- Fontes: app/shared/importar.ts:28 (`chaveNome`); casos 53 e 54; medido na cópia `d225/importar.ts`.
- Para trocar: uma linha em `chaveNome`. A chave não é gravada.

## D230 — Cabeçalho de página com várias linhas
- Data: 2026-12-26 · Marcação: revisar · Ticket: ajustes da leitura (novo)
- Pergunta: O cabeçalho de duas ou mais linhas deve sair inteiro?
- Decisão: Sim, quando se repete em **três ou mais** páginas. Partindo da linha vizinha do número de página que a D222 já tira, a linha seguinte para fora também é cabeçalho se:
  - o mesmo texto está sempre do mesmo lado do número e junto da mesma linha de dentro;
  - ela e a linha de dentro aparecem no texto o mesmo número de vezes, três ou mais, e em nenhum outro lugar;
  - não termina em ponto, vírgula, ponto e vírgula ou dois-pontos, e não começa por número de item.
  - A regra se repete até o cabeçalho ter **quatro** linhas. Cada linha aparece uma vez em "Fora" (D222).
- Motivo: Um só cabeçalho desses põe quase todo o edital dentro de "Prefeitura de Paulínia", e cortar as linhas à mão é trabalho por página. A mesma contagem protege o título: matéria no alto de algumas páginas não aparece tantas vezes quanto o cabeçalho (caso 57).
- Evidência fraca: em 12 atos, só um tem cabeçalho de várias linhas, em 2 páginas e longe do número. Nos 12, em duas extrações, nenhuma linha do conteúdo programático mudou.
- Limites aceitos: com duas páginas, fica como hoje (caso 58); título de matéria presente em **todas** as páginas, sempre logo depois do cabeçalho, sai e aparece em "Fora". (Primeira cópia sem número de página ao lado: D241. Que linha pode sair: D242, que tira este último limite.)
- Descartadas: manter adiado — o erro é raro, mas estraga a lista inteira; aceitar com duas repetições — duas páginas que começam pela mesma matéria a perderiam; tirar toda linha repetida — apaga assunto repetido.
- Fontes: app/shared/importar.ts (`limpar`); D222; casos 45 a 47 (iguais) e 55 a 58; os 12 atos da história 1.
- Para trocar: os números 3 e 4 são constantes; para adiar, tirar a função.

## D231 — "MÓDULO I – LÍNGUA PORTUGUESA"
- Data: 2026-12-26 · Marcação: revisar · Ticket: ajustes da leitura (novo)
- Pergunta: Título de módulo, bloco ou anexo traz o nome da matéria depois do traço?
- Decisão: **Módulo e Bloco, sim; Anexo, nunca.** Vale para "Módulo" ou "Bloco", mais número de até 2 algarismos, romano ou uma letra, mais traço ou dois-pontos, mais um nome, em maiúsculas ou não. O nome da matéria é só o que vem depois: "Língua Portuguesa".
  - **O nome não serve**, e o título continua de seção, se começa por uma palavra da lista da D205, parte 3 (conhecimentos, conteúdo programático, analista…), contém cargo, emprego, especialidade ou nível, tem algarismo, ponto ou ponto e vírgula, ou passa de 80 caracteres.
  - **Com nome que serve, é matéria se a conta começa em 1**, na mesma linha ou na de baixo. Senão, é título de seção.
  - Em minúsculas, só se a primeira matéria do texto não veio em maiúsculas.
  - **Segunda leitura:** se nenhuma matéria do texto tem título próprio (o texto seria recusado, ou só há "Conhecimentos gerais", "específicos" ou cargo virando matéria), o app lê de novo e aceita o módulo com **qualquer** conteúdo. Esse resultado só vale se uma das matérias é das que marcam Base (D208). Senão, fica a primeira leitura. (Que nome autoriza: D236. Módulo não é título próprio: D239. Módulo genérico: D240.)
  - Título seguido de outro título continua sumindo: "MÓDULO I – BÁSICO" / "LÍNGUA PORTUGUESA: …" dá Língua Portuguesa.
- Motivo: Hoje um texto só com esses títulos é recusado, embora siga o que a tela pede. Exigir o "1" evita transformar em matéria o nome do bloco do Concurso Nacional Unificado, seguido de texto corrido. Nos 12 atos, os títulos de anexo trazem cronograma, cargos, modelos ou "conteúdo programático", e nenhum traz matéria.
- Limite aceito: módulo sem numeração depois de uma matéria com título próprio vai para "Fora", à vista (caso 63). O usuário apaga "MÓDULO II –" no texto.
- Descartadas: manter — recusa um texto claro; aceitar sempre — vira matéria um bloco de cargos; incluir anexo — nenhum exemplo real, e "ANEXO II – REQUISITOS" com itens numerados viraria matéria.
- Fontes: app/shared/importar.ts (`lerTitulo`, `SECAO`); casos 59 a 66; https://www.gov.br/gestao/pt-br/concursonacional/editais/edital_bloco7_versaoretificada17abr2024.pdf. A busca na internet não achou edital com matéria em título de módulo, então a forma é suposta.
- Para trocar: "anexo" entra numa expressão; a exigência do "1" é uma condição.

## D232 — "1. Língua Portuguesa: Crase."
- Data: 2026-12-26 · Marcação: revisar · Ticket: ajustes da leitura (novo)
- Pergunta: Matéria numerada e em minúsculas é aceita? Como não confundir com um item?
- Decisão: Só na **segunda leitura** da D231, isto é, quando nenhuma matéria tem título próprio, e só se uma das matérias achadas é das que marcam Base (Língua Portuguesa, Português ou Raciocínio Lógico). Senão, fica a primeira leitura. (Que nome autoriza: D236. Itens dos específicos: D237. Vírgula e conta: D238.)
  - É matéria a linha com número de um nível ("1.", "1)", "1 -", "1") e "Nome:" nas condições da D205, parte 2(d), se o número **continua o da matéria anterior**: a primeira é 1. Depois de título de seção, o 1 pode recomeçar.
  - Se a primeira traz o conteúdo numerado, as outras também precisam: começando em 1 ou no próprio número ("2. Informática: 2.1 Redes.").
  - Depois de haver matéria com título próprio, linha numerada em minúsculas é sempre item, como hoje.
- Motivo: "1. Língua Portuguesa: Crase." e "1. Poder Constituinte: originário e derivado" têm a mesma forma, e só o nome as separa. Usar a lista que o app já tem para Base evita um catálogo. Como só mexe em texto que seria recusado ou viraria uma matéria "Conhecimentos gerais", nenhuma leitura com título próprio muda.
- Limite aceito: texto numerado em minúsculas sem nenhuma das duas matérias continua recusado (caso 71). O usuário tira o número ou usa maiúsculas, como a recusa mostra.
- Descartadas: aceitar sempre que o texto seria recusado — quem cola só os itens de uma matéria veria cada item virar matéria; exigir conteúdo numerado — itens reais também o têm ("1 Gestão de riscos: … 1.1 Processo"); manter — recusa a forma mais comum de lista.
- Fontes: app/shared/importar.ts (`lerTitulo`, `EH_BASE`); casos 67 a 74; D205, D208.
- Para trocar: a condição da Base é uma linha em `lerEdital`.

## D233 — Linha nova sem nome, com o foco em outro campo dela
- Data: 2026-12-26 · Marcação: segura · Ticket: ajustes da leitura (novo)
- Pergunta: A linha deve ficar enquanto o usuário preenche o peso ou marca Base antes do nome?
- Decisão: Sim. **O item novo sem nome fica enquanto o foco estiver em qualquer controle da linha dele**, na conferência e na tela do edital:
  - matéria: nome, peso, Base e "×"; assunto: nome, "×" e "Adicionar tópico"; tópico: nome e "×".
  - Ao sair o foco da linha, vale a D224 inteira: só sai se continua vazio, depois do clique com o mouse e na hora com Tab. Vale ao sair de qualquer controle, não só do nome.
  - Matéria com peso escrito, válido ou não, não é vazia e fica. **Base marcada sozinha não segura a linha**, como hoje.
  - "×" tira o item, sem "Desfazer". "Usar", "Salvar" e as outras ações da D224 concluem a retirada como hoje.
  - Enter no nome vazio da matéria leva ao peso, e a linha fica.
  - Trocar de janela não tira a linha: o foco volta para o mesmo campo.
- Motivo: Hoje a linha some debaixo do clique, e com Tab o foco se perde junto com ela. Quem copia o edital pode começar pelo peso.
- Descartadas: só peso e Base, sem o "×" — Tab a partir de Base tiraria a linha com o foco nela; não tirar nunca — a D224 já recusou; Base segurar a linha — deixaria uma matéria sem nome nem peso.
- Para quem constrói: no Tab, o destino vem em `relatedTarget`; no momento do `blur`, `document.activeElement` ainda não é ele.
- Fontes: app/web/src/Edital.tsx (`sair`, `mrow`); itens.ts (`tirarVazio`, `emUso`; `guardarItem`); tocados.ts; D224. Lido no código, não testado no navegador.
- Para trocar: `emUso` volta a olhar só o campo do nome.

## D234 — Mostrar os nomes do que sai
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 2
- Pergunta: O app mostra os nomes dos assuntos e tópicos que saem, ou só quantos são? Marca os que têm registro?
- Decisão: Mostra **todos os nomes** numa lista fechada, **"O que sai (4)"**, no desenho de "Partes do texto que ficaram de fora". Não marca quais têm registro, e a API não muda.
  - **Quando:** sempre que algo com nome sai, nos dois modos, no primeiro acesso e na edição, salvo ou não. Some quando nada sai.
  - **Onde:** logo depois dos avisos de saída e antes da lista em conferência.
  - **Número:** a soma das matérias, dos assuntos e dos tópicos que saem no resumo. O título é igual com 1 ou mais.
  - **Conteúdo:** lista dentro de lista, matéria → assunto → tópico, na ordem e com os nomes do edital de antes. Cada item que sai é uma linha, inclusive tudo o que há dentro dele. Se o pai fica, ele aparece com " (fica)" depois do nome, em texto apagado, e não conta. Item sem nome não aparece (D225).
  - **Como evitar:** aberta, a lista começa por "Se algum só mudou de nome, volte ao texto e ponha o nome antigo no lugar do novo, dentro da mesma matéria e do mesmo assunto. Assim ele continua o mesmo." A frase só aparece se sai assunto ou tópico cujo pai fica.
  - **Aberta ou fechada:** fechada a cada "Montar a lista". Acompanha as correções, sem fechar se o usuário a abriu. As linhas só são desenhadas com ela aberta.
  - **375 px:** recuo pequeno por nível; nome longo quebra a linha, e a página não rola para o lado.
  - Exemplo: Língua Portuguesa (fica) → Sintaxe (fica) → Concordância; Direito Administrativo → Atos → Atributos. São 4.
- Motivo: Edital novo muda a redação, e um assunto com registros sairia só como número. Dizer nomes é a única forma de o usuário notar antes de salvar, e guias de interface recomendam listar o que será afetado, não só contar.
- Descartadas:
  - marcar os que têm registro — pede um dado novo do servidor, fora do edital (dentro dele, mudaria a comparação que a gravação do primeiro acesso faz): uma leitura, um campo na resposta, o tipo e testes. Toca `index.ts`, `cadastro.ts` e `api.ts`, que o épico 7 também muda, e envelhece se outra aba registrar. Pode vir depois, sem desfazer nada daqui;
  - lista aberta — pode ter centenas de linhas e empurra a conferência;
  - abrir sozinha quando é curta — a tela mudaria de estado a cada correção;
  - manter só a contagem — é o caminho mais provável de perder registros de vista.
- Fontes: pesquisa da história 2 ("Limite já decidido"); D201, D216, D221; app/web/src/Importar.tsx (`Fora`); https://www.nngroup.com/articles/confirmation-dialog/; https://eui.elastic.co/pr_8515/new-docs/docs/patterns/confirmation-prompts.
- Para trocar: um componente na conferência; tirar não afeta mais nada.

## D235 — Outros avisos da conferência que ficariam falsos
- Data: 2026-12-26 · Marcação: segura · Ticket: história 2
- Pergunta: Que outros textos da história 2 não são verdadeiros em todos os casos?
- Decisão:
  - **Nome renomeado e não salvo.** O texto casa com o nome em tela, e não com o do cadastro. A frase da D221 passa a ser: "Se alguma só mudou de nome, volte ao texto e ponha o nome acima no lugar do novo, em maiúsculas se os outros títulos vierem assim. Assim ela continua a mesma." O cuidado com as maiúsculas evita que o título deixe de ser lido como matéria. Aparece se sai pelo menos uma matéria sem outra de mesmo nome na lista (D226).
  - **Tópicos que ficam em "Trocar".** "O que não estiver no texto sai" não vale para os tópicos do E08-REQ-33. A conferência avisa: "Onde o texto não traz os tópicos de um assunto, ficaram os que ele já tinha." Só em "Trocar", se ficou assim algum tópico de nome diferente do nome do assunto. (Também em "Acrescentar", se o assunto voltou com esses tópicos: D251.) É fixo desde a montagem, junto dos avisos da D217.
  - **Nome sem letra nem número** ("…") não casa com nada: em "Trocar" sai, conta e aparece em "O que sai". Ele não é tratado como repetido.
- Motivo: Quem segue a instrução precisa conseguir o que ela promete, e quem escolhe "Trocar" precisa saber por que restaram tópicos que o texto não traz.
- Descartadas: mudar a descrição de "Trocar" — ficaria longa, e a exceção é de alguns editais; avisar a cada assunto — dezenas de linhas.
- Fontes: pesquisa da história 2, armadilhas 1, 5 e 7; app/shared/importar.ts (`lerTitulo`: com a primeira em maiúsculas, nada em minúsculas é matéria); E08-REQ-33; D221.
- Para trocar: só textos e uma condição.

## D236 — Que nome autoriza a segunda leitura
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: "3. Ensino de Língua Portuguesa: gêneros", item dos específicos, autoriza a segunda leitura por conter "língua portuguesa". O portão deve ser mais estreito que a marca de Base?
- Decisão: Sim. A marca de Base (D208) não muda. A segunda leitura só vale se uma das matérias dela, de módulo ou numerada, **autoriza**. O nome, sem os parênteses e comparado como na D202, precisa ser inteiro assim, nesta ordem:
  - opcional: "noções de", "noções básicas de" ou "noções gerais de";
  - opcional: "matemática e" ou "matemática";
  - "língua portuguesa", "português" ou "raciocínio lógico";
  - opcional, uma ou mais: "matemático", "quantitativo", "analítico", "instrumental";
  - opcional: "e" com qualquer coisa depois ("Língua Portuguesa e Redação").
  - Vale igual para o nome tirado do título de módulo.
  - **Matéria numerada dentro de "Conhecimentos específicos" não autoriza**, se esse título (ou o de cargo abaixo dele) viraria matéria (D205, parte 3). É o trecho específico da D237.
- Motivo: "Ensino de…", "História da…" e "Didática da…" são assuntos de pedagogia e letras. Quando os específicos vêm sozinhos, a leitura antiga já os dava certos, mesmo com um item "Português: …". Um nome a menos no portão só devolve a leitura anterior.
- Casos (numeração sugerida para o contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 75 | `CONHECIMENTOS ESPECÍFICOS⏎1. Didática: planejamento.⏎2. Currículo: teorias.⏎3. Ensino de Língua Portuguesa: gêneros.⏎4. Alfabetização: métodos.` | **Conhecimentos Específicos**: Didática: planejamento / Currículo: teorias / Ensino de Língua Portuguesa: gêneros / Alfabetização: métodos *(=)* |
  | 76 | `CONHECIMENTOS ESPECÍFICOS⏎1. Literatura: escolas.⏎2. Português: variação.` | **Conhecimentos Específicos**: Literatura: escolas / Português: variação *(=)* |
  | 77 | `1. Didática: planejamento.⏎2. História da língua portuguesa: fases.` | nenhuma matéria: recusa<br>Fora: 1. Didática: planejamento. / 2. História da língua portuguesa: fases. |
  | 78 | `1. Noções de Língua Portuguesa e Redação: Crase.⏎2. Informática: Redes.` | **Noções de Língua Portuguesa e Redação** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
  | 79 | `1. Matemática e Raciocínio Lógico: Juros.⏎2. Informática: Redes.` | **Matemática e Raciocínio Lógico** (Base): Juros *(=)*<br>**Informática**: Redes *(=)* |
  | 80 | `MÓDULO I – DIDÁTICA⏎Planos.⏎MÓDULO II – ENSINO DE LÍNGUA PORTUGUESA⏎Gêneros.` | nenhuma matéria: recusa<br>Fora: MÓDULO I – DIDÁTICA / Planos. / MÓDULO II – ENSINO DE LÍNGUA PORTUGUESA / Gêneros. |

- Limite aceito: edital em que Português só aparece com outro nome ("Interpretação de textos e Português") continua como antes da história 3. Quem cola só os itens de uma matéria, com um item "Raciocínio lógico: …", vê cada item virar matéria; antes o texto era recusado.
- Descartadas: usar a marca de Base — é a piora relatada; lista de palavras proibidas ("ensino", "história") — cresce sempre; tirar "Ensino de…" também da Base — muda a D208 sem necessidade.
- Fontes: app/shared/importar.ts (`EH_BASE`, `montarMaterias`, `lerEdital`); D208, D231, D232; protótipo descartável com D236 a D240, sobre o `importar.ts` do commit b9ca0a0: os casos 1 a 74 e os 52 recortes dos 12 atos ficam iguais.
- Para trocar: uma expressão regular; nada gravado depende dela.

## D237 — Itens dos específicos depois de gerais numerados
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: Com os gerais em matérias numeradas, como saber se "1. Gestão de pessoas: conceitos." nos específicos é item ou matéria?
- Decisão: Há sinal em parte dos textos, e só ele muda a leitura. **Trecho específico** é o que vai do título "Conhecimentos específicos" (ou de um título de cargo abaixo dele), se ele viraria matéria pela D205, parte 3, até o próximo título de seção. Na segunda leitura, o trecho inteiro é de itens se, depois de uma matéria numerada dele, aparece uma destas linhas:
  - **o número seguinte da conta (D238) numa linha que não serve de matéria**: sem "Nome:", ou com número, ponto, vírgula ou ponto e vírgula no nome ("3. Lei nº 8.112/1990.");
  - **o subitem 1 do próprio número** ("1.1 Liderança: tipos." depois de "1. Gestão de pessoas: conceitos."), se o texto depois dos dois-pontos não começa por número.
  - Sendo de itens, nenhuma linha numerada do trecho é matéria, e o título vira a matéria, como antes da história 3. Cada cargo é decidido sozinho.
  - Sem nenhum dos sinais, cada "Nome:" numerado é matéria (caso 69).
- Motivo: Matéria numerada tem "Nome:" em todos os números; lei ou frase solta na mesma conta mostra que são itens. Na dúvida, o trecho volta à leitura que já existia.
- Casos (numeração sugerida para o contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 81 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Gestão de pessoas: conceitos.⏎1.1 Liderança: tipos.⏎2. Orçamento público: ciclo.⏎3. Lei nº 8.112/1990.⏎4 Ética.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Gestão de pessoas: conceitos [Liderança: tipos] / Orçamento público: ciclo / Lei nº 8.112/1990 / Ética<br>Fora: CONHECIMENTOS GERAIS |
  | 82 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Gestão de pessoas: conceitos.⏎1.1 Liderança: tipos.⏎2. Orçamento público: ciclo.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Gestão de pessoas: conceitos [Liderança: tipos] / Orçamento público: ciclo<br>Fora: CONHECIMENTOS GERAIS |
  | 83 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎CARGO 1: ANALISTA⏎1. Atos: tipos.⏎2. Lei nº 8.112/1990.⏎CARGO 2: TÉCNICO⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Cargo 1: Analista**: Atos: tipos / Lei nº 8.112/1990 *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS / CARGO 2: TÉCNICO |
  | 84 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: 1.1 Crime.⏎1.2 Penas.⏎2. Direito Civil: 2.1 Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime / Penas *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
  | 85 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: Crime.⏎2. Administração, Orçamento e Finanças: Ciclo.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Direito Penal: Crime / Administração, Orçamento e Finanças: Ciclo *(=)*<br>Fora: CONHECIMENTOS GERAIS |

- Limite aceito: se todos os itens dos específicos têm "Nome: …" e nenhum subitem, cada um vira matéria. A forma é a mesma do caso 69, e nada no texto as separa. Aparece na conferência. Se o trecho de itens vem **antes** de qualquer matéria numerada (específicos antes dos gerais) e o título dele está em maiúsculas, as linhas numeradas dos gerais também ficam como itens, porque a primeira matéria veio em maiúsculas (D205, parte 2(d)); é a leitura de antes da história 3.
- Descartadas: específicos sempre como itens — quebra o caso 69; aceitar tudo como limite — há sinal barato, e a leitura estava certa; decidir pela quantidade de itens — palpite.
- Fontes: app/shared/importar.ts (`separarMaterias`, `lerNumerada`, `viraMateria`); casos 69, 70 e 73; D205, parte 3; protótipo descartável com D236 a D240, sobre o `importar.ts` do commit b9ca0a0: os casos 1 a 74 e os 52 recortes dos 12 atos ficam iguais. No protótipo, os trechos marcados pedem mais uma passada, só quando existem, e o tempo segue linear.
- Para trocar: tirar os dois sinais devolve a leitura da D232.

## D238 — Matéria numerada com nome que não serve no meio da conta
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: "3. Administração, Orçamento e Finanças: Ciclo." ou "3. Atualidades." param a conta, e as matérias seguintes viram itens da anterior. O que fazer?
- Decisão: As duas coisas.
  - **Vírgula no nome:** aceita na matéria numerada, fora do trecho específico da D237. Número, ponto e ponto e vírgula continuam proibidos, e o limite de 80 caracteres também. "Nome:" sem número na frente continua sem vírgula (D205, parte 2(d)).
  - **A conta anda por cima:** a linha que começa pelo número seguinte, de um nível e com maiúscula depois, mas não serve de matéria, fica como item da matéria anterior, e a conta passa a valer dela. A próxima matéria pode continuar a conta **ou** o número da última matéria.
  - **A conta não anda** se a matéria tem numeração própria (uma linha ou frase dela traz o item "1", de um nível) ou se a linha continua outra que terminou em preposição, vírgula ou traço.
- Motivo: Uma matéria só fora da forma estragava todas as seguintes. Assim, o erro fica nela.
- Casos (numeração sugerida para o contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 86 | `1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎3. Administração, Orçamento e Finanças: Ciclo.⏎4. Direito Penal: Crime.⏎5. Ética: Valores.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Administração, Orçamento e Finanças**: Ciclo *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Ética**: Valores *(=)* |
  | 87 | `1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎3. Atualidades.⏎4. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Atualidades *(=)*<br>**Direito Penal**: Crime *(=)* |
  | 88 | `1. Língua Portuguesa: Crase.⏎2. Pontuação.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Pontuação *(=)*<br>**Informática**: Redes *(=)* |
  | 89 | `1. Língua Portuguesa: itens abaixo.⏎1. Crase.⏎2. Pontuação.⏎3. Regência: verbal.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Itens abaixo / Crase / Pontuação / Regência: verbal *(=)*<br>**Informática**: Redes *(=)* |

- Limite aceito: "Atualidades", sem dois-pontos, fica como item de Informática, à vista na conferência.
- Descartadas: só a vírgula — "4. Atualidades." continuaria estragando o resto; ler "4. Atualidades." como título — vai para "Fora" sem conteúdo e tiraria itens curtos da lista; limite aceito — a perda cresce com o edital.
- Fontes: app/shared/importar.ts (`nomeSimples`, `lerNumerada`); casos 67 a 72; protótipo descartável com D236 a D240, sobre o `importar.ts` do commit b9ca0a0: os casos 1 a 74 e os 52 recortes dos 12 atos ficam iguais.
- Teste que muda por esta decisão: "D232: nome com número, vírgula ou mais de 80 caracteres é item", em app/shared/importar.test.ts. A linha "2. Atos, fatos: uso." passa a ser matéria; tire a linha da entrada e o item da saída, e o resto do teste fica igual.
- Para trocar: duas condições na leitura numerada.

## D239 — Módulo não conta como título próprio
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: O módulo aceito na primeira leitura, com a conta em 1, impede a segunda leitura?
- Decisão: Não. Título próprio é só o de matéria que não veio de "Conhecimentos…", cargo, módulo, bloco nem número. Se só esses deram matéria, o app faz a segunda leitura, que só vale com a autorização da D236. Corrige a D231 nesse ponto e segue o requisito da história.
- Motivo: Hoje o primeiro módulo entra e os outros vão inteiros para "Fora" só porque a conta não recomeça em 1.
- Casos (numeração sugerida para o contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 90 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1.1 Crase.⏎MÓDULO II – INFORMÁTICA⏎2.1 Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
  | 91 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎2 Vírgula.⏎MÓDULO II – INFORMÁTICA⏎3 Redes.⏎4 Dados.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes / Dados *(=)* |
  | 92 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – INFORMÁTICA⏎Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
  | 93 | `MÓDULO I – INFORMÁTICA⏎1 Redes.⏎MÓDULO II – DIREITO PENAL⏎2 Crime.` | **Informática**: Redes *(=)*<br>Fora: MÓDULO II – DIREITO PENAL / 2 Crime. |

- Limite aceito: sem módulo que autorize, ou com matéria de título próprio (caso 63), o módulo que não começa em 1 fica em "Fora", à vista.
- Descartadas: manter — contraria o texto da história; aceitar qualquer número na primeira leitura — o bloco de cargos com itens numerados viraria matéria.
- Fontes: app/shared/importar.ts (`montarMaterias`, campo `propria`); história 3, "Segunda leitura"; casos 59 a 66; protótipo descartável com D236 a D240, sobre o `importar.ts` do commit b9ca0a0: os casos 1 a 74 e os 52 recortes dos 12 atos ficam iguais.
- Teste que muda por esta decisão: "D231: o módulo com a conta em 1 vale como título próprio: não há segunda leitura", em app/shared/importar.test.ts. Passa a dar Informática com Redes.
- Para trocar: uma condição.

## D240 — Módulo genérico sobre matérias numeradas
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: "MÓDULO I – FORMAÇÃO GERAL" seguido de "1. Língua Portuguesa: Crase." é matéria ou seção?
- Decisão: Na segunda leitura, o título de módulo ou bloco sem conteúdo na linha é **seção** se o nome dele não autoriza (D236) e a linha de baixo é "1. Nome: …", de um nível, com nome que autoriza. As numeradas abaixo são lidas como matérias. Em qualquer outro caso, o módulo continua sendo a matéria. (Também se a primeira matéria do texto veio em maiúsculas: D243.)
- Motivo: Língua Portuguesa como primeiro item de um módulo de outro nome é quase sempre a primeira matéria. Antes o texto era recusado, então nenhuma leitura certa se perde.
- Casos (numeração sugerida para o contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 94 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: MÓDULO I – FORMAÇÃO GERAL |
  | 95 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Informática: Redes.⏎2. Língua Portuguesa: Crase.` | **Formação Geral**: Informática: Redes / Língua Portuguesa: Crase *(=)* |
  | 96 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |

- Limite aceito: se a primeira numerada não autoriza (segundo caso), o módulo é a matéria, com as outras como itens, à vista na conferência.
- Descartadas: limite aceito em tudo — a correção é uma condição; lista de nomes genéricos ("formação geral") — cresce; olhar todas as linhas do módulo — mais custo para um caso suposto.
- Fontes: app/shared/importar.ts (`lerTitulo`, `lerModulo`); D231; protótipo descartável com D236 a D240, sobre o `importar.ts` do commit b9ca0a0: os casos 1 a 74 e os 52 recortes dos 12 atos ficam iguais.
- Para trocar: tirar a condição.

## D241 — Primeira cópia do cabeçalho sem número de página
- Data: 2026-12-26 · Marcação: segura · Ticket: história 3
- Pergunta: Com o cabeçalho no alto e o número no pé, a cópia que abre o texto colado não tem número ao lado, e nada sai. Tolerar uma cópia no começo ou no fim?
- Decisão: Não. **Limite aceito**, sem mudança no código e sem caso novo no contrato. A leitura fica igual à de antes da história 3.
- Motivo: Para tolerar, seria preciso mudar também a regra da linha única (D222), porque a linha vizinha do número já não passa nela. Aí "LÍNGUA PORTUGUESA" no começo do texto e no alto das páginas seguintes, hoje lida certo, sairia como cabeçalho. Exigir duas linhas não resolve: "CONHECIMENTOS GERAIS" / "LÍNGUA PORTUGUESA" repetidas têm a mesma forma.
- Como contornar: apagar no texto a primeira cópia do cabeçalho. O erro fica à vista na conferência, numa matéria com o nome do órgão.
- Descartadas: página imaginária antes da primeira e depois da última linha — o risco acima; tolerar só em linha com "edital" ou "concurso público" — cobre parte dos casos, com mais uma exceção.
- Fontes: app/shared/importar.ts (`limpar`, `crescerCabecalho`); D222, D230; caso 57; sonda "cabTopo".
- Para trocar: contar a cópia do começo em `limpar` e `crescerCabecalho`, com o risco acima.

## D242 — Que linha o cabeçalho de várias linhas pode levar
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: A D230 passou a tirar título de matéria e item que se repetem junto do cabeçalho em todas as páginas. Manter, restringir ou voltar atrás?
- Decisão: **Restringir.** A linha seguinte para fora só sai se, além das condições da D230, **diz de quem é o edital**:
  - começa, comparada como na D202, por uma destas palavras inteiras: prefeitura, governo, secretaria, tribunal, câmara, assembleia, universidade, instituto, fundação, conselho, companhia, defensoria, procuradoria, banca, processo seletivo, edital, concurso (menos "concurso de"); ou por estado, município ou ministério seguidos de "de", "da", "do", "das" ou "dos";
  - ou tem cara de cabeçalho pela D222, parte (b): "TRE-SP – CONCURSO PÚBLICO".
  - Na primeira linha que não passa, o cabeçalho para de crescer. A linha vizinha do número segue a D222, sem mudança. Os limites de 3 páginas e 4 linhas ficam.
- Motivo: "SECRETARIA DE GESTÃO" e "LÍNGUA PORTUGUESA" têm a mesma forma e a mesma contagem; só o nome as separa. Na dúvida a linha fica: uma matéria falsa aparece na conferência, e uma matéria perdida pode não ser notada, ainda mais ao trocar o edital (história 2).
- Casos (numeração para o contrato; o código do commit 3d96704 reprova os três):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 97 | `11⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Crase.⏎12⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Vírgula.⏎13⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Ponto.` | **Língua Portuguesa** (Base): Crase / Vírgula / Ponto *(=)*<br>Fora: PREFEITURA DE PAULÍNIA |
  | 98 | `PORTUGUÊS⏎Crase⏎Legislação do SUS⏎Ética⏎11⏎MATEMÁTICA⏎Juros⏎Legislação do SUS⏎Ética⏎12⏎DIREITO⏎Atos⏎Legislação do SUS⏎Ética⏎13` | **Português** (Base): Crase / Legislação do SUS *(=)*<br>**Matemática**: Juros / Legislação do SUS *(=)*<br>**Direito**: Atos / Legislação do SUS *(=)*<br>Fora: Ética |
  | 99 | `DIREITO CIVIL⏎Bens.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎11⏎Posse.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎12⏎Danos.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎13⏎Família.` | **Direito Civil**: Bens *(=)*<br>**Setor de Provas**: Posse / Danos / Família *(=)*<br>Fora: EDITAL Nº 1 |

- Conferência: em cópia descartável, com a regra, passam os 5 trechos, os casos 1 a 96 e os cinco novos (97 a 101). Os 52 recortes dos 12 atos ficam **iguais aos de antes da história 3**: o que a D230 mudava ali, em 7 deles, eram linhas de tabela.
- Limites aceitos:
  - cabeçalho com linha fora da lista fica com ela, à vista, como antes da história 3 (caso 99); o usuário apaga a linha no texto;
  - item que começa por uma das palavras ("Tribunal de Contas") ainda sai, se cumpre todas as condições da D230 em três páginas; aparece em "Fora";
  - matéria ou item vizinho do próprio número continua podendo sair, pela D222 (caso 47, e "Ética" no caso 98).
- Descartadas: manter — recusa um texto que era lido certo; voltar atrás na D230 — é o mais simples, mas o cabeçalho de órgão em duas linhas volta a engolir o edital (casos 55 e 56); proteger a linha que serve de matéria — "PREFEITURA DE PAULÍNIA" também serve, e nada sairia; proteger só as matérias da faixa base — não salva "Legislação do SUS" nem as outras matérias.
- Testes que mudam por esta decisão, só nas linhas de exemplo, em app/shared/importar.test.ts:
  - "D230: junto de duas linhas de dentro diferentes…" e "D230: …mesmo que as contagens batam": "Rodapé S" vira "Banca S", na entrada e na saída;
  - "cabeçalho de quatro linhas em cada página": "SETOR DE Z" vira "SECRETARIA DE Z", nos dois lugares;
  - "muitos cabeçalhos de quatro linhas": "P", "E" e "S" viram "PREFEITURA ", "ESTADO DE " e "SECRETARIA ", e a conferência acompanha.
- Fontes: app/shared/importar.ts (`crescerCabecalho`, `pareceCabecalho`); D222, D230; casos 47 e 55 a 58; plano da história 3 (SO2 e EC6).
- Para trocar: a lista é uma expressão regular, e a exigência é uma condição em `crescerCabecalho`. Nada gravado depende delas.

## D243 — Módulo genérico depois de matéria em maiúsculas
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: Se a primeira matéria do texto veio em maiúsculas, o módulo genérico da D240 vira seção ou continua matéria?
- Decisão: **Continua matéria**, com as linhas numeradas como assuntos dela. Confirma o código, que não muda. A D240 só vale enquanto a primeira matéria não veio em maiúsculas.
- Motivo: Depois de matéria em maiúsculas, a linha numerada em minúsculas é item (D205, parte 2(d), e D232). Se o módulo fosse seção, os itens não teriam matéria e iriam para "Fora".
- Casos (numeração para o contrato; o código do commit 3d96704 já passa nos dois):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 100 | `MÓDULO I – LÍNGUA PORTUGUESA⏎Crase.⏎MÓDULO II – FORMAÇÃO GERAL⏎1. Raciocínio Lógico: Conjuntos.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Formação Geral**: Raciocínio Lógico: Conjuntos / Informática: Redes *(=)* |
  | 101 | `MÓDULO I – INFORMÁTICA⏎Redes.⏎MÓDULO II – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Direito Penal: Crime.` | **Formação Geral**: Língua Portuguesa: Crase / Direito Penal: Crime *(=)*<br>Fora: MÓDULO I – INFORMÁTICA / Redes. |

- Limite aceito: no caso 101, Língua Portuguesa vira assunto de "Formação Geral". Sem matéria que autorize (D236), vale a primeira leitura, e o módulo I fica em "Fora", à vista. Antes da história 3, o texto era recusado.
- Descartadas: a letra da D240 — leva conteúdo para "Fora"; aceitar as numeradas como matérias só sob esse módulo — leria melhor os dois casos, mas é mais uma exceção para uma forma que nenhum dos 12 atos traz.
- Fontes: app/shared/importar.ts (`lerTitulo`, `lerNumerada`, `viraMateria`); D231, D232, D236, D240; casos 94 a 96.
- Para trocar: o módulo genérico passa a zerar o estilo do texto em `separarMaterias` (não testado).

## D244 — Casos 75 a 96 no contrato
- Data: 2026-12-26 · Marcação: segura · Ticket: história 3
- Pergunta: Os casos das D236 a D240 devem entrar em `exemplos-de-edital.md`?
- Decisão: **Sim.** Entram os casos 75 a 96, como estão nas D236 a D240, e os 97 a 101, das D242 e D243. O contrato passa a ter 5 trechos e **101 casos**.
  - Em app/shared/importar.test.ts, a contagem vai de 74 a 101, e saem as cópias unitárias "D236: caso 75" a "D240: caso 96": o teste do contrato já lê cada linha da tabela.
  - Na introdução de `exemplos-de-edital.md`: os casos 75 a 96 seguem as D236 a D240; os 97 a 101, as D242 e D243; os 99 e 101 registram limites aceitos.
  - Na história 3, onde se lê "74 casos", passa a valer 101.
- Motivo: Se a D205 e os exemplos divergem, valem os exemplos. Caso fora dali não faz parte do que a história 2 precisa manter, e o mesmo caso em dois lugares pode divergir.
- Descartadas: deixar nos testes unitários — o contrato fica incompleto; manter nos dois lugares — repetição sem ganho.
- Fontes: exemplos-de-edital.md; app/shared/importar.test.ts (`CASOS`); D205, D236 a D240; em cópia descartável, os 101 casos passam com a D242.
- Para trocar: tirar as linhas da tabela e ajustar a contagem.

## D245 — Matéria numerada depois de linha comprida sem ponto
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- (Exceção, número que é da palavra de cima: D253.)
- Pergunta: Matéria numerada precisa que a linha anterior termine frase ou seja curta (D232, pela D205, parte 2(d))?
- Decisão: **Não.** Na matéria numerada da segunda leitura, basta continuar o número. A linha que termina aberta (preposição, "e", vírgula, traço ou parêntese) continua impedindo. "Nome:" sem número segue a D205, sem mudança. Corrige a D232 nesse ponto.
- Motivo: Lista sem ponto no fim das linhas é comum, e o texto inteiro virava uma matéria só, com tudo colado num assunto. O número já faz o papel do ponto. Nos específicos, a mesma recusa era tomada por sinal de itens (D237).
- Casos (numeração sugerida para o contrato; D250):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 102 | `1. Língua Portuguesa: interpretação de textos, crase, pontuação, regência verbal e nominal⏎2. Informática: redes, planilhas, editores de texto e segurança da informação⏎3. Direito Penal: crimes contra a pessoa, contra o patrimônio e contra a fé pública` | **Língua Portuguesa** (Base): Interpretação de textos, crase, pontuação, regência verbal e nominal *(=)*<br>**Informática**: Redes, planilhas, editores de texto e segurança da informação *(=)*<br>**Direito Penal**: Crimes contra a pessoa, contra o patrimônio e contra a fé pública *(=)* |
  | 103 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: crimes contra a pessoa, contra o patrimônio e contra a fé pública⏎2. Direito Civil: bens, posse, contratos e responsabilidade civil` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crimes contra a pessoa, contra o patrimônio e contra a fé pública *(=)*<br>**Direito Civil**: Bens, posse, contratos e responsabilidade civil *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
  | 104 | `1. Língua Portuguesa: interpretação de textos, crase, pontuação, regência e o Acordo de⏎2 Portugal: países.⏎2. Informática: redes.` | **Língua Portuguesa** (Base): Interpretação de textos, crase, pontuação, regência e o Acordo de 2 Portugal: países *(=)*<br>**Informática**: Redes *(=)* |

- Limite aceito: numa matéria com itens próprios ("1. Língua Portuguesa: itens abaixo.⏎1. <item comprido sem ponto>⏎2. Ortografia: acentuação"), o item 2 vira matéria falsa, e a matéria 2 de verdade pode virar assunto dela. Já era assim com item curto; nada vai para "Fora".
- Descartadas: manter — cola matérias inteiras; aumentar o limite de 50 caracteres — só adia o erro; não aceitar o número enquanto a matéria tem numeração própria — perde "1. Língua Portuguesa: 1. Crase.⏎2. Informática: …".
- Fontes: app/shared/importar.ts (`lerTitulo`, `lerNumerada`); D205, D232, D237; cópia descartável com a D245 a D249: os 5 trechos, os casos 1 a 112 e os testes unitários da leitura passam, e os 52 recortes dos 12 atos ficam iguais aos de antes da história 3.
- Para trocar: uma condição em `lerTitulo`.

## D246 — A conta anda pelas linhas que ficam em "Fora"
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- (Logo abaixo de título, o 1 não recomeça: D254. Condições sem uso retiradas: D261.)
- Pergunta: A conta da D238 vale para linha numerada sem matéria aberta ("1. Atualidades." no começo) ou dentro de "Observação:"?
- Decisão: **Sim**, na segunda leitura. A linha fica em "Fora", e a conta passa a valer dela, com as condições da D238.
  - Sem matéria aberta, uma linha "1. …" que não serve de matéria **recomeça** a conta em 1, também depois de título de seção.
  - Sem matéria aberta não há "numeração própria": o item 1 em "Fora" não para a conta. A decisão sobre haver matéria aberta vem depois de resolver o título que esperava conteúdo.
  - Enquanto nenhuma matéria que autoriza (D236) abriu, "1. Nome: …" com nome que autoriza é matéria, mesmo com outra aberta. Sem isso, uma lista numerada na introdução faria recusar um texto lido hoje (caso 107).
- Motivo: Uma linha sem "Nome:" recusava o texto todo ou mandava para "Fora" as matérias seguintes.
- Casos (numeração sugerida para o contrato; D250):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 105 | `CONTEÚDO PROGRAMÁTICO⏎1. Atualidades.⏎2. Língua Portuguesa: Crase.⏎3. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: CONTEÚDO PROGRAMÁTICO / 1. Atualidades. |
  | 106 | `1. Língua Portuguesa: Crase.⏎Observação: conforme o novo acordo.⏎2. Atualidades.⏎3. Informática: Redes.⏎4. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: Observação: conforme o novo acordo. / 2. Atualidades. |
  | 107 | `1. Das inscrições.⏎2. Das provas: objetiva e discursiva.⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Das provas**: Objetiva e discursiva *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 1. Das inscrições. |
  | 112 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎1. Atualidades.⏎2. Raciocínio Lógico: Conjuntos.⏎3. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / 1. Atualidades. |

- Limite aceito: um item "Nome: …" numerado da introdução pode virar matéria falsa, à vista (caso 107).
- Descartadas: criar a matéria "Atualidades" sem conteúdo — contraria a D205, parte 3; manter — recusa texto comum; andar a conta antes de resolver o título pendente — "CONTEÚDO PROGRAMÁTICO" acima da lista continua recusado (caso 105).
- Fontes: app/shared/importar.ts (`separarMaterias`, `lerNumerada`); D236, D238; cópia descartável com a D245 a D249: os 5 trechos, os casos 1 a 112 e os testes unitários da leitura passam, e os 52 recortes dos 12 atos ficam iguais aos de antes da história 3.
- Para trocar: a conta volta a andar só com matéria aberta.

## D247 — "2. Conhecimentos Específicos" sozinho na linha
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- (Estreitada pela D255: só "Conhecimentos Específicos", e só com matéria aberta.)
- Pergunta: Numerado, em minúsculas e sem dois-pontos, é título de seção ou item?
- Decisão: **Título de seção**, na segunda leitura, se a primeira matéria do texto não veio em maiúsculas e a linha tem só o número de um nível e um dos nomes "Conhecimentos…" da D205, parte 3, sem pontuação no fim. Vale o mesmo que com dois-pontos. Com mais palavras ("3. Conhecimentos básicos de redes") ou com ponto no fim, continua item.
- Motivo: Hoje o título e a primeira matéria específica viram assuntos de Língua Portuguesa.
- Casos (numeração sugerida para o contrato; D250):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 108 | `1. Conhecimentos Gerais⏎1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: 1. Conhecimentos Gerais / 2. Conhecimentos Específicos |
  | 109 | `1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎Redes. Dados.⏎3. Informática: Word.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Redes / Dados *(=)*<br>**Informática**: Word *(=)* |

- Limite aceito: "2. Conhecimentos Específicos.", com ponto, continua assunto da matéria anterior, à vista.
- Descartadas: manter — a primeira matéria específica some dentro de outra; aceitar com ponto — é a forma de um item, e não há exemplo real.
- Fontes: app/shared/importar.ts (`lerTitulo`, `lerNumerada`); D205, D232; cópia descartável com a D245 a D249: os 5 trechos, os casos 1 a 112 e os testes unitários da leitura passam, e os 52 recortes dos 12 atos ficam iguais aos de antes da história 3.
- Para trocar: uma condição em `lerTitulo`.

## D248 — Módulo com a conta seguindo a das matérias anteriores
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: Em "MÓDULO II – DIREITO PENAL⏎3. Crime: tipos.", depois das matérias 1 e 2, o módulo é a matéria, pela letra da D240?
- Decisão: **Não. O código fica como está**, e a letra da D240 ganha esta exceção: se o número logo abaixo do módulo **continua o das matérias numeradas anteriores**, o módulo é seção, e as numeradas são matérias. O 1 logo abaixo continua sendo conteúdo do módulo, salvo o módulo genérico da D240.
- Motivo: Só há conta a continuar quando as matérias de cima já são numeradas. Nesse texto, o 3 é mais provavelmente a terceira matéria do que o primeiro item de uma nova. Pela letra, "FORMAÇÃO ESPECÍFICA" juntaria duas matérias certas numa só (caso 110).
- Casos (numeração sugerida para o contrato; D250):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 110 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎MÓDULO II – FORMAÇÃO ESPECÍFICA⏎3. Direito Penal: Crime.⏎4. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: MÓDULO I – FORMAÇÃO GERAL / MÓDULO II – FORMAÇÃO ESPECÍFICA |

- Limite aceito: em "MÓDULO II – DIREITO PENAL⏎3. Crime: tipos.⏎4. Penas: espécies.", Crime e Penas viram matérias falsas, à vista, e o nome do módulo aparece em "Fora".
- Descartadas: a letra da D240 — piora o caso 110; separar por nomes genéricos ("formação") — lista que cresce, já descartada na D240.
- Fontes: app/shared/importar.ts (`lerNumerada`); D240; casos 91 e 94 a 96; cópia descartável com a D245 a D249: os 5 trechos, os casos 1 a 112 e os testes unitários da leitura passam, e os 52 recortes dos 12 atos ficam iguais aos de antes da história 3.
- Para trocar: em `lerNumerada`, recusar qualquer número logo depois do título do módulo.

## D249 — O 1 recomeça depois de título de seção, mesmo com linha no meio
- Data: 2026-12-26 · Marcação: revisar · Ticket: história 3
- Pergunta: Depois de "NÍVEL SUPERIOR⏎Para todos os cargos.", o 1 pode recomeçar?
- Decisão: **Sim**, enquanto nenhuma matéria abriu depois do título de seção. É a leitura de "depois de título de seção", da D232. As linhas do meio ficam em "Fora".
- Motivo: Hoje as primeiras matérias do nível vão para "Fora", e só entra a que por acaso continua a conta antiga.
- Casos (numeração sugerida para o contrato; D250):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 111 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎Para todos os cargos.⏎1. Língua Portuguesa: Vírgula.⏎2. Raciocínio Lógico: Conjuntos.⏎3. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / Para todos os cargos. |

- Descartadas: exigir a linha logo abaixo do título — perde matérias; recomeçar em qualquer ponto — o item 1 de uma matéria viraria matéria.
- Fontes: app/shared/importar.ts (`separarMaterias`, `lerNumerada`); D232; cópia descartável com a D245 a D249: os 5 trechos, os casos 1 a 112 e os testes unitários da leitura passam, e os 52 recortes dos 12 atos ficam iguais aos de antes da história 3.
- Para trocar: uma condição em `lerNumerada`.

## D250 — Casos 102 a 112 e o que fica adiado
- Data: 2026-12-26 · Marcação: segura · Ticket: história 3
- ("Todos os cargos" sem ponto: resolvido pela D252.)
- Pergunta: Os casos das D245 a D249 entram no contrato? As outras formas achadas pela revisão são corrigidas agora?
- Decisão:
  - **Casos 102 a 112: devem entrar em `exemplos-de-edital.md`**, pelo motivo da D244, quando o coordenador autorizar passar do 101. Até lá, ficam em app/shared/importar.test.ts, com a mesma entrada e saída. Ao entrar, saem as cópias unitárias, e a contagem vai a 112. Os casos 104 e 110 já passam no código do commit 4725d80 e servem de proteção; os outros nove o reprovam.
  - **Adiado, sem mudar código**, para `deferred-work.md`. Em todas, o conteúdo fica numa matéria ou em "Fora":
    - item da numeração própria que coincide com o número seguinte das matérias;
    - matéria fora da forma no meio de matérias com numeração própria: a conta não anda, e as seguintes entram na anterior;
    - "1.1" no meio da linha, nos específicos, não serve de sinal da D237;
    - módulo genérico com parêntese embaixo é lido como matéria;
    - "BLOCO II – CONHECIMENTOS ESPECÍFICOS" não abre trecho específico;
    - "CONHECIMENTOS GERAIS⏎1. Atualidades.⏎2. Língua Portuguesa: …" fica como matéria "Conhecimentos Gerais";
    - "2. Conhecimentos Específicos.", com ponto (D247);
    - "Todos os cargos", sem ponto, logo acima de "1. …", vira matéria com título próprio, impede a segunda leitura e deixa em "Fora" as matérias numeradas de antes. É a de maior efeito.
- Motivo: Nenhuma apaga conteúdo em silêncio, e cada correção pediria mais uma exceção.
- Descartadas: corrigir agora — mais regras sem edital real que as peça; deixar os casos só nos testes unitários — o contrato fica incompleto.
- Fontes: exemplos-de-edital.md; D237, D238, D240, D244; formas adiadas conferidas na cópia descartável, com leitura igual à do commit 4725d80.
- Para trocar: cada forma adiada vira uma decisão própria, com edital real que a mostre.

## D251 — O que saiu da tela e volta antes de salvar
- Data: 2026-12-26 · Marcação: revisar · Ticket: correção A (R1)
- Pergunta: Na edição, uma importação ou exclusão tira um item, e outra o traz de volta antes de "Salvar edital". Ele é o mesmo?
- Decisão: **Sim.** Importar em duas partes dá os mesmos vínculos que importar tudo de uma vez. A importação recebe também o edital salvo.
  - **Guardado** é o item salvo cujo id não está em lugar nenhum da tela. Ele é procurado dentro dos mesmos pais; o pai é o mesmo pelo id, ainda que renomeado na tela.
  - **Ordem:** o texto casa primeiro com a tela, pelo nome em tela (D235). Só procura entre os guardados se a tela não tem igual, ou se todos os iguais dela já são salvos (repetidos: D226).
  - **O que volta** é o próprio item: id, nome, peso, Base, registros e, na matéria, os blocos. Entra no fim da lista do pai em "Acrescentar" e na ordem do texto em "Trocar".
  - **Volta só em parte:** dentro da matéria que volta, voltam só os assuntos e tópicos que o texto traz. Os outros continuam fora e contam como saída. Assunto que volta sem subitem no texto traz todos os tópicos salvos, com o aviso da D235, agora também em "Acrescentar".
  - **Assunto ou tópico** que saiu sozinho de um pai que ficou volta pela mesma regra. Se o assunto está na tela e o texto o traz sem subitem, o tópico excluído continua fora.
  - **Repetidos (D226):** voltam todos os guardados iguais que o texto cobre; de matéria repetida sem assunto coberto, só a primeira.
  - **Renomeado na tela:** o id dele está na tela, então ele não é guardado e nunca se duplica. O texto com o nome antigo cria item novo, como hoje.
  - **Tópico de mesmo nome (D206):** se já existe um guardado, volta ele.
  - **Matéria excluída à mão, com ou sem a barra "Desfazer" à espera:** vale o mesmo.
  - **Digitar à mão** o nome de um item excluído continua a criar item novo (D18), e o texto casa com esse digitado. O salvo aparece em "O que sai", com "(há outra com esse nome na lista)".
  - **Depois de "Desfazer" ou "Descartar alterações":** a tela volta, e a referência continua a ser o último salvo.
  - **Primeiro acesso:** sem mudança. Cada importação já grava, então o que saiu já saiu do edital salvo; ainda não há registros nem blocos, e "Desfazer" devolve o anterior. Peso e Base da matéria que volta depois são informados de novo.
  - O non-goal do épico passa a ser lido como "trazer de volta, pelo nome, item que já saiu do edital **salvo**".
- Motivo: Quem cola por partes não vê diferença entre as duas ordens, e perder registros e blocos por causa da ordem é o pior erro desta tela. Até salvar, nada saiu do banco.
- Teste que muda: em app/e2e/juntar.spec.ts, "não volta pelo nome: a importada é nova" passa a esperar o mesmo id, o peso 25 já preenchido e "Voltam …".
- Descartadas: guardar em tela uma lista do que saiu — outro estado para manter em dia; casar só com o salvo — um nome corrigido na tela viraria item novo; casar também ao digitar — muda a exclusão do épico 4, e a letra digitada pela metade casaria; procurar nos retirados do banco — pede API nova e contraria o non-goal.
- Fontes: app/shared/juntar.ts; app/server/cadastro.ts (`salvarEdital`); D18, D25, D202, D226. Protótipo em cópia descartável: 41 testes de juntar passam; sorteio de 1.200 editais, com até 3 importações e exclusões entre elas, sem id repetido e sem item novo no lugar de um guardado; o código atual reprova o mesmo sorteio.
- Para trocar: não passar o edital salvo à importação volta à regra anterior.

## D252 — Título em minúsculas logo acima das matérias numeradas
- Data: 2026-12-26 · Marcação: segura · Ticket: correção B (R3)
- Pergunta: "Conteúdo Programático", "Disciplinas:" ou "Todos os cargos" acima de "1. Língua Portuguesa: …" é matéria?
- Decisão: **Não: é o título das matérias numeradas e fica em "Fora"**, se está sozinho na linha, não é nome que autoriza (D236) e a linha de baixo é "1. Nome: …" com nome que autoriza. É a regra que a D240 já dá ao módulo genérico.
- Motivo: Hoje ele vira a única matéria, com todas as outras como assuntos.
- Casos (entram no contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 113 | `Conteúdo Programático⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes. Dados.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Dados *(=)*<br>Fora: Conteúdo Programático |
  | 114 | `Disciplinas:⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: Disciplinas: |
  | 115 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎Todos os cargos⏎1. Língua Portuguesa: Vírgula.⏎2. Raciocínio Lógico: Conjuntos.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / Todos os cargos |
  | 116 | `Língua Portuguesa⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |
  | 117 | `Conteúdo Programático⏎1. Informática: Redes.⏎2. Língua Portuguesa: Crase.` | **Conteúdo Programático**: Informática: Redes / Língua Portuguesa: Crase *(=)* |
  | 118 | `Informática: 1 Redes.⏎Comunicação⏎1. Língua Portuguesa: Crase.⏎2. Redação: Coesão.` | **Informática**: Redes *(=)*<br>**Comunicação**: Língua Portuguesa: Crase / Redação: Coesão *(=)* |
- Limites aceitos: com outra matéria em primeiro lugar (caso 117), continua como hoje. "TODOS OS CARGOS" em maiúsculas não muda. Só com matérias numeradas embaixo, "Comunicação" também vai para "Fora".
- Descartadas: lista de títulos conhecidos — cada edital usa o seu; tratar toda linha solta em minúsculas como título — perde matérias.
- Fontes: app/shared/importar.ts (`lerTitulo`, `comecaMateriasNumeradas`); D232, D236, D240; 12 atos, 52 recortes, sem mudança.
- Para trocar: uma condição em `lerTitulo`.

## D253 — Número que é da palavra que acabou a linha de cima
- Data: 2026-12-26 · Marcação: segura · Ticket: correção B (R5)
- (Estreitada pela D266: só "Título", sem a exceção de título de seção.)
- Pergunta: Em "…, Título⏎3 Municípios: competências.", o 3 é de matéria?
- Decisão: **Não**, se a linha de cima acaba em palavra que pede número ("Título", "nº", "Lei"; a lista `REFERENCIA`, que já existe) e o número vem **sem** ponto, parêntese ou traço. A linha também não anda a conta. Logo abaixo de título de seção, a regra não vale. Fora isso, a D245 fica.
- Motivo: Hoje nasce a matéria "Municípios", e a verdadeira número 3 se perde.
- Casos (entram no contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 119 | `1. Língua Portuguesa: Crase.⏎2. Direito Constitucional: direitos fundamentais, organização do Estado, Título⏎3 Municípios: competências.⏎3. Informática: Redes.⏎4. Ética: Valores.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Constitucional**: Direitos fundamentais, organização do Estado, Título 3 Municípios: competências *(=)*<br>**Informática**: Redes *(=)*<br>**Ética**: Valores *(=)* |
  | 120 | `CONHECIMENTOS GERAIS⏎1 Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1 Direito Constitucional: direitos fundamentais, organização do Estado, Título⏎2 Municípios: competências.⏎2 Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Constitucional**: Direitos fundamentais, organização do Estado, Título 2 Municípios: competências *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
  | 121 | `1. Língua Portuguesa: interpretação de textos, hierarquia das normas, constituição, decreto e lei⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Interpretação de textos, hierarquia das normas, constituição, decreto e lei *(=)*<br>**Informática**: Redes *(=)* |
- Descartadas: recusar qualquer número depois dessas palavras — estraga o caso 121, hoje certo; voltar atrás na D245 — perde matérias de editais reais.
- Fontes: app/shared/importar.ts (`REFERENCIA`, `lerNumerada`, `separarMaterias`); D238, D245.
- Para trocar: a função que decide se o número é da palavra de cima.

## D254 — O 1 logo abaixo de um título
- Data: 2026-12-26 · Marcação: segura · Ticket: correção B (R4)
- Pergunta: Em "1. Língua Portuguesa:⏎1. Português: variação.", o segundo 1 recomeça as matérias?
- Decisão: **Não.** Logo abaixo de um título, o 1 é conteúdo dele.
- Motivo: Hoje "Língua Portuguesa" vai para "Fora", e o conteúdo dela vira outra matéria.
- Casos (entram no contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 122 | `1. Língua Portuguesa:⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |
- Limite aceito: "1. Matemática:⏎1. Raciocínio Lógico: x.⏎2. Língua Portuguesa: Crase." é recusado, como antes da história 3.
- Descartadas: esperar o fim do texto para decidir — mais um estado na leitura.
- Fontes: app/shared/importar.ts (`lerNumerada`); D246.
- Para trocar: uma condição em `lerNumerada`.

## D255 — "2. Conhecimentos…" sozinho na linha: só os específicos
- Data: 2026-12-26 · Marcação: revisar · Ticket: correção B (R8, R9)
- ("Matéria aberta" quer dizer que alguma já abriu no texto: D267.)
- (Corrigido pela segunda revisão do épico, 2026-12-27: "nenhuma matéria se perde" vale para o caso 126, mas não sempre. Com "2. Conhecimentos Gerais" no meio, a matéria 1 de baixo pode virar assunto da de cima. Adiado em `deferred-work.md`, S2.)
- Pergunta: Que nomes "Conhecimentos…", numerados e sem dois-pontos, são título de seção?
- Decisão: Só **"Conhecimentos Específicos"**, e só depois de uma matéria aberta. "Básicos" e "Gerais" numerados e sem dois-pontos voltam a ser item. No alto do texto, a linha segue a regra comum e fica em "Fora". Estreita a D247.
- Motivo: A regra larga estragava textos comuns, e a forma protegida pela D247 é a dos específicos. Resolve R8 e R9 com uma exceção menor.
- Casos (entram no contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 123 | `1. Conhecimentos Específicos⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 1. Conhecimentos Específicos |
  | 124 | `1. Língua Portuguesa: itens abaixo.⏎1. Crase.⏎2. Conhecimentos básicos⏎3. Regência.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Itens abaixo / Crase / Conhecimentos básicos / Regência *(=)*<br>**Informática**: Redes *(=)* |
  | 125 | `1. Conhecimentos Básicos⏎1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: 1. Conhecimentos Básicos / 2. Conhecimentos Específicos |
  | 126 | `1. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Conhecimentos Gerais⏎1. Língua Portuguesa: Crase.` | **Direito Penal**: Crime / Conhecimentos Gerais *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*<br>Fora: 1. Conhecimentos Específicos |
- Limite aceito: específicos antes de gerais (caso 126): o título vira um item de Direito Penal, à vista, e nenhuma matéria se perde.
- Descartadas: tirar a D247 inteira — reprova o caso 108; somar condições para básicos e gerais — mais exceções sem edital real.
- Fontes: app/shared/importar.ts (`lerTitulo`); D205, D236, D247.
- Para trocar: o nome aceito em `lerTitulo`.

## D256 — Assunto sem nome com subitens
- Data: 2026-12-26 · Marcação: segura · Ticket: correção B (R7)
- Pergunta: Em "...: reticências; supressão.", o nome do assunto é só símbolo. O que ocorre com os subitens?
- Decisão: **Cada subitem com nome vira assunto.** Hoje eles somem, sem aparecer em "Fora", contra a D216.
- Casos (entram no contrato):

  | # | Entrada | Saída |
  | --- | --- | --- |
  | 127 | `PORTUGUÊS⏎Sinais de pontuação⏎...: reticências; supressão.` | **Português** (Base): Sinais de pontuação / Reticências / Supressão *(=)* |
- Descartadas: mandar para "Fora" — tira conteúdo lido certo; criar assunto sem nome — não é salvo.
- Fontes: app/shared/importar.ts (`Assuntos.juntar`); D216, D218.
- Para trocar: uma linha em `Assuntos.juntar`.

## D257 — O que entra, volta e sai, contra a tela e contra o salvo
- Data: 2026-12-26 · Marcação: revisar · Ticket: correção A (R1)
- Pergunta: Contra o que a conferência conta, se parte do edital salvo já saiu da tela?
- Decisão: Na edição, contra a **tela e o salvo juntos**. Cada item com nome cai em um grupo só:

  | Grupo | Condição | Texto |
  | --- | --- | --- |
  | Entra | na lista; não estava na tela nem no salvo | "Entram 1 matéria, 1 assunto e 1 tópico." |
  | Volta | na lista e no salvo; não estava na tela | "Voltam 1 matéria, 1 assunto e 1 tópico." / "Volta 1 tópico." |
  | Sai | estava na tela; não está na lista | "Saem 1 matéria, 1 assunto e 1 tópico." / "Sai 1 tópico." |
  | Já tinha saído | está no salvo; não estava na tela nem está na lista | "Antes desta importação, já tinham saído 1 matéria, 1 assunto e 1 tópico, que saem ao salvar." / "Antes desta importação, já tinha saído 1 tópico, que sai ao salvar." |

  - As frases vêm nessa ordem, e grupo com zero não aparece. "O que já estava no edital continua." só fecha o resumo se os dois últimos grupos estão em zero e algo entra ou volta.
  - Se só o último grupo tem itens, o começo é "Esta importação não muda nada." (lista igual à tela) ou "Esta importação só muda a ordem ou o que você corrigiu aqui."
  - "Nada muda: …" e "Nada entra nem sai do edital. …" só aparecem com os quatro grupos em zero.
  - **"O que sai (n)"** e os avisos 1 a 7 valem para "Sai" e "Já tinha saído" juntos; n é a soma dos dois, sem repetir item. O item que já tinha saído aparece dentro do pai dele, com o nome salvo. O aviso 2 vale: pôr o nome no texto traz a matéria de volta.
  - No primeiro acesso, nada muda: só há "Entra" e "Sai".
- Motivo: Na segunda parte, a tela dizia "O que já estava no edital continua." com uma matéria inteira para sair. Separar "já tinha saído" evita parecer que a segunda importação tira algo de novo.
- Descartadas: contar só contra o salvo — uma matéria digitada e não salva sairia sem aviso; somar tudo em "Saem" — assusta quem só acrescentou; avisar só ao salvar — tarde para voltar ao texto.
- Fontes: app/shared/juntar.ts (`diferenca`, `textoResumo`, `avisosDeSaida`); D220, D221, D227, D234. No sorteio da D251, todo item salvo que o salvamento tira estava em "O que sai", e nenhuma frase disse que tudo continua.
- Para trocar: só textos, na função do resumo.

## D258 — Todas as matérias excluídas e não salvas
- Data: 2026-12-26 · Marcação: segura · Ticket: correção A (R1)
- Pergunta: Na edição, com todas as matérias salvas excluídas da tela, a importação pergunta e avisa?
- Decisão: **Não pergunta, mas avisa.** Os dois modos dariam a mesma lista (D225). O resumo é "Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso.", seguido, se for o caso, da frase "Antes desta importação, já tinham saído …, que saem ao salvar.". "O que sai (n)" e os avisos aparecem. O item de mesmo nome volta com o vínculo (D251).
- Motivo: É o caminho de quem apaga tudo para colar o edital de novo, o que mais perde registros. O texto da história 1 fica.
- Teste que muda: em app/e2e/importar.spec.ts, o resumo exato de três testes (linhas 142, 185 e 235 no commit 38c6ebc) ganha, na edição, a frase do que já tinha saído. Nenhuma outra asserção desse arquivo muda.
- Descartadas: perguntar — escolha sem efeito; trocar "Encontrei" por "Entram" e "Voltam" — muda a história 1 sem ganho.
- Fontes: app/web/src/Importar.tsx (`temEdital`, `dif`); D225.
- Para trocar: a condição de `dif`.

## D259 — O que muda na tela durante "Salvar edital"
- Data: 2026-12-26 · Marcação: revisar · Ticket: correção A (R2)
- Pergunta: O que ocorre com o que o usuário muda entre o clique em salvar e a resposta?
- Decisão: **Fica na tela, como não salvo.** A resposta vale só para o que foi enviado no clique. Vale para "Edital", "Data da prova", "Semana-tipo" e o que "Meu ciclo" pede.
  - O **salvo** passa a ser a resposta, só na seção enviada, com as mesmas chaves dos itens enviados.
  - **Nada mudou depois do clique:** a tela recebe a resposta, como hoje, com "Alterações salvas.". Campo, foco e matéria escolhida ficam no lugar.
  - **Algo mudou:** a tela fica como está e só recebe os ids novos. O texto é "Alterações salvas. O que você mudou depois ainda não foi salvo.", e a aba mostra "(não salvo)".
  - Peso, nome, item novo e item excluído depois do clique ficam como o usuário deixou; o excluído fica no salvo e sai só no salvamento seguinte.
  - **"Descartar alterações"** depois do clique conta como mudança: a tela fica com o edital de antes, "(não salvo)". Descartar de novo leva ao que foi salvo.
  - **Barra "Desfazer"** que já existia no clique some, como hoje. A que nasceu depois fica, e o item guardado nela recebe os ids da resposta.
  - **"Desfazer"** acionado depois do clique, de exclusão ou de importação: a tela fica com o devolvido, "(não salvo)". Ao salvar, o que o servidor tirou volta com o mesmo id e os registros. Os blocos da matéria que chegou a sair não voltam; o ciclo refeito cria outros.
  - **Falha ou recusa:** a tela e as mudanças ficam, com o aviso de hoje.
- Motivo: Hoje a resposta apaga o que foi digitado e diz que salvou.
- Descartadas: travar a tela durante o pedido — tira o foco e interrompe quem digita; salvar de novo sozinho — a edição só grava com clique; juntar a resposta com a tela campo a campo — mais regras para o mesmo fim.
- Fontes: app/web/src/App.tsx (`salvarAba`); app/web/src/api.ts (`mapaIds`, `aplicarIds`); app/server/cadastro.ts; D25, D210. Protótipo com o servidor: 800 sequências sorteadas de 4 salvamentos, sem id trocado nem repetido. Os e2e existentes passam na cópia, menos os citados como "Teste que muda" nas D251, D258 e D260. Em "Meu ciclo", a mudança durante o pedido não foi exercitada.
- Para trocar: o texto é uma frase; a regra, uma condição no fim do salvamento.

## D260 — Segundo clique, troca de aba e saída durante o salvamento
- Data: 2026-12-26 · Marcação: segura · Ticket: correção A (R2)
- Pergunta: E se o usuário salva de novo, troca de aba, sai ou abre a importação antes da resposta?
- Decisão:
  - **Segundo clique em salvar:** espera a resposta e então salva a mesma aba como estiver na tela. Fica no máximo um à espera; sair da edição o cancela.
  - **Trocar de aba:** a resposta mexe só na seção enviada. A outra aba não mostra "Alterações salvas."; o nome da aba salva perde "(não salvo)". Falha ou recusa aparece onde o usuário estiver, e "Tentar de novo" salva a aba que falhou.
  - **Sair:** a resposta atualiza só o salvo e não traz o usuário de volta, nem em "Meu ciclo". "Editar cadastro" espera a resposta para abrir com o que foi salvo.
  - **"Meu ciclo":** sem mudança depois do clique, abre o ciclo, como hoje. Com mudança, fica nos campos, com a frase da D259.
  - **"Colar o texto do edital":** continua a esperar. A importação congela a tela e o salvo, e aberta antes compararia com um salvo velho.
- Motivo: Dois pedidos em paralelo mandam o item novo sem id duas vezes, e o segundo tira o primeiro do edital. Uma fila resolve sem API nova.
- Teste que muda: em app/e2e/juntar.spec.ts, "com dois "Salvar edital" à espera" passa a ver um pedido por vez.
- Descartadas: ignorar o segundo clique — o usuário acharia que salvou; desativar o botão — tira o foco do teclado; deixar abrir a edição antes da resposta — salvar de novo desfaria o que acabou de ser gravado.
- Fontes: app/web/src/App.tsx (`salvarAba`, `acompanhar`, `abrirImportacao`, `entrarEdicao`, `tentarDeNovo`); D219.
- Para trocar: a fila fica em volta de `salvarAba`.

## D261 — Condições da leitura que ficam, e o que continua adiado
- Data: 2026-12-26 · Marcação: segura · Ticket: correção B (R6, R10)
- Pergunta: Quais condições das D246 e D247 têm um texto que as exige? R8, R9 e R10 entram?
- Decisão:
  - **Saem, sem mudar a leitura:** em `lerTitulo`, "não veio marcada" e "sem dois-pontos"; em `separarMaterias`, a guarda da matéria aberta no recomeço da conta e na numeração própria, e as duas guardas de número vazio; em `seguido`, a de conta em zero.
  - **Fica só a condição com um texto que a protege.** Além dos casos do contrato, 15 testes unitários em app/shared/importar.test.ts, um por condição. Tirar cada condição reprova ao menos um caso ou teste.
  - **R8 e R9:** resolvidos pela D255 (casos 123 e 124).
  - **R10:** adiado. "Conhecimentos Específicos⏎Para todos os cargos.⏎1. Língua Portuguesa: …" vem do trecho específico da D236, e não das regras mudadas aqui.
  - **Adiado também:** "TODOS OS CARGOS" em maiúsculas acima das numeradas, e as formas da D250 que restam.
  - **Contrato:** de 112 a 127 casos. O código do commit 38c6ebc reprova 113, 114, 115, 119, 120, 122, 123, 124, 126 e 127; os outros cinco são de proteção.
- Motivo: Condição sem texto que a exija esconde erro e dificulta a próxima mudança.
- Descartadas: manter as condições "por segurança" — nenhuma entrada testada muda sem elas; corrigir R10 agora — mexe numa regra que protege casos do contrato.
- Fontes: cópia descartável com a D252 a D256: 5 trechos, 127 casos e 363 testes da leitura passam; 52 recortes dos 12 atos iguais; cada condição retirada, uma de cada vez.
- Para trocar: cada adiado vira decisão própria, com edital real que o mostre.

## D262 — Fila dos salvamentos da edição: um à espera por aba
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 4 (R2)
- Pergunta: A D260 põe no máximo um salvamento à espera. E se o usuário, com um à espera no Edital, salva também a Data da prova? E se descarta?
- Decisão: Continua um pedido por vez. À espera fica no máximo um **por aba**, e cada um salva a sua como estiver na tela quando chegar a vez.
  - **"Descartar alterações"** cancela o que está à espera naquela aba. O pedido que já saiu segue a D259.
  - **Barra "Desfazer":** "já existia no clique" é o clique que pediu aquele salvamento, mesmo que ele tenha esperado.
  - **Em "Meu ciclo"**, se o ciclo abre, o segundo salvamento à espera é cancelado: levaria o mesmo que o primeiro.
- Motivo: Ignorar calado o clique em outra aba é o que a D260 já recusou ("o usuário acharia que salvou"). Depois de descartar, gravar sozinho o edital de antes seria uma gravação que ninguém pediu.
- Descartadas: um só à espera ao todo — perde o clique da outra aba; o mais novo toma o lugar — perde o anterior.
- Fontes: D259, D260; app/web/src/api.ts (`Fila`, que já serializa as gravações do primeiro acesso e junta pedidos da mesma seção).
- Para trocar: a fila é uma só; a regra está na chave dela (a aba).

## D263 — Falha ou recusa com outra aba aberta
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 4 (R2)
- Pergunta: A D260 manda mostrar a falha e a recusa onde o usuário estiver. O que aparece na outra aba, e o que "Tentar de novo" faz se a aba que falhou agora tem um campo inválido?
- Decisão:
  - A lista "Corrija antes de salvar" é a da **aba que foi recusada**, e não a da aba aberta. Cada item leva ao campo, trocando de aba, e a lista continua à vista lá.
  - O **foco só vai à lista se a aba recusada é a aberta**, como hoje. Em outra aba, a lista é anunciada, sem tirar o usuário do campo.
  - "Tentar de novo" salva todas as abas da falha à vista. Se uma tem campo inválido, mostra a lista dela.
  - Salvar uma aba com sucesso só tira os avisos dela. Trocar de aba esconde os avisos, como hoje, e esquece o que "Tentar de novo" refaria; o nome da aba continua com "(não salvo)".
- Motivo: Sem isso, "Tentar de novo" podia não fazer nada, sem dizer, e a lista de uma aba apareceria misturada com a de outra.
- Descartadas: levar o usuário à aba que falhou — tira da tela em que ele está; mover o foco sempre — interrompe quem digita.
- Fontes: app/web/src/App.tsx (`mostrarFaltas`, `irFalta`, `tentarDeNovo`); app/web/src/Faltas.tsx (`role="alert"`); D260.
- Para trocar: a aba da lista é um campo do estado dela.

## D264 — "Meu ciclo" também espera o salvamento
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 4 (R2)
- Pergunta: Quem sai antes da resposta e abre "Meu ciclo" vê o ciclo de antes ou o de depois?
- Decisão: O de depois. A tela abre na hora, com "Abrindo seu ciclo…", e busca o ciclo quando a resposta chega. Sair antes cancela, como em "Editar cadastro".
- Motivo: "Meu ciclo" mostra e, se faltam os limites, reenvia a semana salva. Aberto antes, mostraria um ciclo que deixa de valer em seguida ou mandaria de volta a semana antiga.
- Descartadas: abrir antes e buscar de novo — a lista mudaria sob o olhar do usuário.
- Fontes: app/web/src/App.tsx (`abrirCiclo`, `abaDoCiclo`); D260.
- Para trocar: uma espera em `abrirCiclo`.

## D265 — "Cargo A" não pede número
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 8.5
- (A separação da lista em duas foi substituída pela D266; o resultado continua.)
- Pergunta: A lista `REFERENCIA`, que a D253 usa, também traz palavras de ligação ("e", "de", "a"). Elas valem ali?
- Decisão: **Não.** "2 Informática: …" abaixo de "…atribuições do cargo A" é matéria.
- Motivo: "a" casava com a letra do cargo, e a matéria se perdia; antes da D253 era lida certo.
- Fontes: teste "D265" em app/shared/importar.test.ts.
- Para trocar: a palavra aceita em `numeroDoTituloAcima`.

## D266 — Só "Título" pede o número da linha de baixo
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 8.5
- Pergunta: Na D253, a lista traz palavras que também fecham conteúdo comum ("flexão de gênero e número", "costume, lei"). Manter?
- Decisão: **Não.** A regra da D253 vale só para a palavra **"Título"**. Sai também a exceção "logo abaixo de título de seção", que só servia para "ANEXO". Na numeração dos itens (D205, parte 4), a lista `REFERENCIA` continua inteira.
- Motivo: Com a lista inteira, "1 Língua Portuguesa: …número⏎2 Informática: Redes.⏎3 Ética: Valores." virava uma matéria só, sem nada em "Fora"; antes da D253 eram três. Sem as outras palavras, a leitura volta a ser a de antes, e sai uma condição.
- Limites aceitos: "…, Capítulo⏎3 Municípios: competências." (também Seção, Anexo, "Lei nº") abre a matéria "Municípios", como antes da correção 8.5. Matéria que acabe em "título" sem ponto, seguida de numerada sem ponto, ainda engole as seguintes.
- Descartadas: manter a lista — perda calada em conteúdo comum; manter "Título", "nº", "art." e "§" — guarda a exceção de seção por um ganho sem caso real.
- Fontes: app/shared/importar.ts (`numeroDoTituloAcima`, `lerNumerada`, `separarMaterias`); casos 119 a 121; teste "D266".
- Para trocar: acrescentar a palavra à expressão. Com "nº" ou "Anexo", a exceção de título de seção precisa voltar.

## D267 — "Conhecimentos Específicos" numerado abaixo de título de cargo
- Data: 2026-12-26 · Marcação: segura · Ticket: correção 8.5
- Pergunta: A D255 pede matéria aberta. Em "1. Língua Portuguesa: …⏎Cargo 1: Analista⏎1. Conhecimentos Específicos", nenhuma está aberta. É título?
- Decisão: **Sim.** Basta já ter aberto alguma matéria no texto, que é a letra do BUG-04 ("depois de matéria"). No alto do texto, nada muda (caso 123).
- Motivo: Com matéria aberta exigida, "Cargo 1: Analista" virava matéria e engolia as específicas; antes da correção 8.5 eram lidas certo.
- Fontes: app/shared/importar.ts (`lerTitulo`, `temMateria`); casos 108, 123 e 125; teste "D267".
- Para trocar: a condição em `lerTitulo`.
