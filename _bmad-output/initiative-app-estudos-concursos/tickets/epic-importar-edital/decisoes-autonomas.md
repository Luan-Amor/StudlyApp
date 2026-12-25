# Decisões autônomas — epic-importar-edital

Decisões do agente, por delegação do usuário. A numeração começa em D201 porque o épico 7 cria decisões ao mesmo tempo. Caminhos sem prefixo partem de `_bmad-output/initiative-app-estudos-concursos/`; `app/` parte da raiz do projeto. O contrato dos testes da leitura é [exemplos-de-edital.md](exemplos-de-edital.md).

Para o usuário rever: D201 (acrescentar ou trocar), D202 (itens de mesmo nome), D206 (assunto sem subitem), D208 (Base já marcada) e D214 com D223 (nome da matéria em maiúsculas).

Nenhuma decisão muda o esquema do banco nem a API: a leitura roda no navegador, e a gravação usa `salvarEdital` como está.

## D201 — Importar com um edital já cadastrado
- Data: 2026-12-25 · Marcação: revisar · Ticket: história 2
- Pergunta: Importar outro texto substitui o edital cadastrado ou acrescenta a ele? O que o app avisa sobre o que vai sair?
- Decisão: O usuário escolhe na etapa do texto, com **Acrescentar** já marcado. A escolha só aparece se o edital tem alguma matéria.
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
  - Se algo sai, um aviso (`note`) abaixo do resumo traz, nesta ordem e só o que se aplica (quando cada frase aparece: D221):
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
  - **Comparação:** iguais depois de tirar acentos, passar a minúsculas, trocar tudo o que não é letra ou número por espaço e juntar espaços. "LÍNGUA PORTUGUESA" = "Língua portuguesa."; "Português" ≠ "Língua Portuguesa"; "Lei 8.112/90" ≠ "Lei nº 8.112/1990". Sem semelhança nem sinônimo.
  - **Onde procura:** matéria com matéria; assunto só dentro da matéria casada; tópico só dentro do assunto casado. Só no edital que está na tela: item retirado nunca volta por nome (D18, D25). Com nomes repetidos no edital, casa com o primeiro.
  - **Quem casa** mantém id, registros, peso, Base e **o nome como já está no cadastro**.
  - **Acrescentar:** a matéria casada recebe no fim só os assuntos que faltam, e o assunto casado, só os tópicos que faltam. Matéria nova entra no fim. A ordem do que já existia não muda.
  - **Trocar:** a ordem é a do texto. Sai o que não casou. Exceção: se o texto traz o assunto casado sem subitem, os tópicos que ele já tinha ficam.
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
  - A conta é feita depois de juntar com o que já existe: matéria do cadastro que já tem tópico não ganha tópicos de mesmo nome.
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
  - Sai o cabeçalho ou rodapé: linha vizinha de um número de página (sem contar as vazias) que (a) se repete e está sempre ao lado de um, ou (b) contém "concurso público" ou "edital" e não termina em ponto, ponto e vírgula, dois-pontos ou vírgula. (A parte (b) ficou mais estreita, e o que sai aparece uma vez em "Fora": D222.)
  - Título em maiúsculas partido em duas linhas é juntado se a primeira termina em preposição, "e", vírgula, traço ou parêntese aberto, ou se a segunda começa por "E", "OU", "DE", "DA", "DO", "DAS", "DOS", "EM", "COM" ou "PARA". ("CARGO A" não termina em preposição: D223.)

  **2. Matéria**
  - "Maiúsculas" = todas as palavras em maiúsculas, menos artigos, preposições, "e" e "ou"; pelo menos 5 letras; sem número de 3 algarismos ou mais ("NBR ISO/IEC 27005" não é matéria). O que está entre parênteses não conta. Um número no começo da linha é ignorado ("1. LÍNGUA PORTUGUESA").
  - É matéria a linha que: (a) está toda em maiúsculas, sozinha; (b) começa com maiúsculas e dois-pontos, com o conteúdo na mesma linha; ou (c) começa com maiúsculas e segue com "1", "1." ou "1)".
  - Também é matéria, mas só se a primeira matéria do texto **não** veio em maiúsculas: (d) "Nome:" no começo da linha, depois de título, de linha curta ou de frase terminada, com inicial maiúscula, até 80 caracteres e sem número, ponto ou vírgula no nome; se a primeira veio com "Nome: 1", as outras também precisam do "1", salvo logo depois de um título de seção; (e) linha sozinha de até 60 caracteres, sem pontuação no fim, seguida de uma linha que começa em 1.
  - Linha que continua a anterior nunca é matéria: a anterior terminou em preposição, vírgula, traço ou parêntese aberto.
  - **Título seguido de outro título some; vale o último antes do conteúdo.** "NOÇÕES DE DIREITO" / "DIREITO PENAL" → Direito Penal.
  - O parêntese numa linha própria logo depois do título ("(Para os cargos de…)") é ignorado. (Não vira conteúdo, mas aparece nas partes de fora: D216.)

  **3. Títulos que não são matéria**
  - Os que começam por uma das palavras abaixo, em maiúsculas; Conhecimento(s), Anexo, Módulo, Bloco e Cargo valem também em minúsculas. São: Conhecimento(s) básicos, gerais, específicos, comuns ou complementares; Conteúdo(s) programático(s); Programa; Anexo; Módulo; Bloco; Cargo; Emprego; Nível; Ensino fundamental, médio, superior ou técnico; Para o, os, todos…; Objetos de avaliação; Prova objetiva, discursiva ou de…; Disciplinas; Analista, Técnico, Assistente, Auxiliar, Agente ou Auditor.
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
  - Depois de salvar na edição não há volta pela tela (D25); o aviso da D201 diz isso antes.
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
  - **Item sem nome não conta**, nem o que há dentro dele: no resumo, em "Falta o peso de…", na barra "Edital importado: …" e, na história 2, no que entra e sai.
  - **Lista vazia** = nenhuma matéria com nome. "Usar este edital" mostra "A lista está vazia. …", com o foco em "Adicionar matéria".
  - "Falta o peso de…" conta as matérias com nome sem peso válido: vazio, zero ou texto. O foco depois de usar segue a mesma conta.
  - Se há outra matéria com nome, a sem nome vai para a tela do edital como está, e o app a trata como hoje. Nada some sem aviso ao usar. (O item novo vazio de que se acabou de sair não vai: D224.)
  - O botão "Colar o texto do edital" segue o que está na tela: matéria sem nome ainda à vista conta como matéria (E08-REQ-01).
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
- Decisão: O resumo compara a lista em conferência com o edital de antes, igual nos dois modos:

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
- Decisão: Corrigir agora, na conferência e na tela do edital, com o mecanismo de `useTocados` generalizado. Com o botão do mouse apertado, a retirada espera ele subir e o clique terminar; com Tab ou Enter, vale na hora, como hoje.
  - **Na hora de tirar, o app confere de novo**, na lista atual e pela chave do item. Só tira se ele ainda existe, continua sem nome e vazio (matéria: sem peso e sem assunto; assunto: sem tópico) e o campo do nome não está com o foco. Se tirou, faz a mesma conferência com o item de cima.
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
