# Exemplos de edital para os testes da leitura

Contrato dos testes da importação (decisões [D205](decisoes-autonomas.md) e D206). Consulta aos atos: 2026-12-25. São atos oficiais; os trechos foram copiados dos PDFs com `pdftotext`, com as quebras de linha do arquivo, e só cortados onde está dito. As árvores são a saída de um script descartável com as regras da D205 (rodado em 2026-12-25), conferidas item por item contra o texto. O "Fora" do trecho 3 e os casos 31 a 34 seguem a D216, e não o script. A última linha do "Fora" do trecho 2, o "Fora" do caso 25 e os casos 35 a 52 seguem a D222 e a D223; os casos 40 e 47 registram limites aceitos. Os casos 53 a 74 seguem as D229 a D232; os casos 58 e 63 registram limites aceitos. Os casos 75 a 96 seguem as D236 a D240; os 97 a 101, as D242 e D243; os casos 99 e 101 registram limites aceitos. Os casos 102 a 112 seguem as D245 a D249; o caso 107 registra um limite aceito. Os casos 113 a 127 seguem as D252 a D256; os casos 117 e 126 registram limites aceitos. "Assuntos e tópicos" dos títulos já contam os tópicos de mesmo nome.

Como ler: a árvore mostra matéria → assunto → tópico. "(Base)" = a revisão já vem com Base marcada (D208). "(=)" = nenhum assunto da matéria tem subitem, então cada um ganha um tópico de mesmo nome (D206). "Fora" = o que aparece em "Partes do texto que ficaram de fora" (D216): cada linha do texto da qual nada foi para a lista, inteira, como está no texto e na ordem dele. Número de página não aparece; cabeçalho ou rodapé de página retirado aparece uma vez, no lugar da primeira retirada (D222). Exemplo sem "Fora" escrito = nenhuma linha de fora. Em texto recusado, "Fora" é o que a função devolve; a tela não o mostra.

## 1. Cebraspe — Caesb, 2024 (nível superior)

Ato: Edital nº 1 – Caesb, atualizado até a retificação 8, itens 19.2.1 e seguintes. <https://cdn.cebraspe.org.br/concursos/CAESB_24/arquivos/Ed_1_CAESB_24_abertura_atualizado_ret_8.pdf>

Cobre: MAIÚSCULAS seguidas de dois-pontos, numeração corrida sem ponto, linha em branco de quebra de página, título de cargo com dois-pontos, matéria sem subitem. O que há entre "LEGISLAÇÃO DE SANEAMENTO" e "CONHECIMENTOS ESPECÍFICOS" foi cortado.

### Texto colado

```text
19.2.1 Nas provas, serão avaliados, além de habilidades, conhecimentos conforme descritos a seguir.
CONHECIMENTOS GERAIS
LÍNGUA PORTUGUESA: 1 Compreensão e interpretação de textos de gêneros variados. 2 Reconhecimento
de tipos e gêneros textuais. 3 Domínio da ortografia oficial. 4 Domínio dos mecanismos de coesão textual.

4.1 Emprego de elementos de referenciação, substituição e repetição, de conectores e de outros elementos
de sequenciação textual. 4.2 Emprego de tempos e modos verbais. 5 Domínio da estrutura morfossintática
do período. 5.1 Emprego das classes de palavras. 5.2 Relações de coordenação entre orações e entre termos
da oração. 5.3 Relações de subordinação entre orações e entre termos da oração. 5.4 Emprego dos sinais de
pontuação. 5.5 Concordância verbal e nominal. 5.6 Regência verbal e nominal. 5.7 Emprego do sinal indicativo
de crase. 5.8 Colocação dos pronomes átonos. 6 Reescrita de frases e parágrafos do texto. 6.1 Significação
das palavras. 6.2 Substituição de palavras ou de trechos de texto. 6.3 Reorganização da estrutura de orações
e de períodos do texto. 6.4 Reescrita de textos de diferentes gêneros e níveis de formalidade.
LEGISLAÇÃO DE SANEAMENTO: 1 Lei nº 11.445/2007 e suas alterações (Marco Regulatório do setor de
saneamento) e Lei nº 14.026/2020 (Atualização do Marco Legal do Saneamento). 2 Resolução nº 14/2011 e
suas alterações (Estabelece as condições da prestação e utilização dos serviços públicos de abastecimento de
água e de esgotamento sanitário no Distrito Federal).
CONHECIMENTOS ESPECÍFICOS
CARGO 1: ADVOGADO – ESPECIALIDADE: ADVOGADO
DIREITO CIVIL: 1 Lei de Introdução às Normas do Direito Brasileiro. 1.1 Vigência, aplicação, interpretação e
integração das leis. 1.2 Conflito das leis no tempo. 1.3 Eficácia da lei no espaço. 2 Pessoas naturais. 2.1
Existência. 2.2 Personalidade. 2.3 Capacidade. 2.4 Nome. 2.5 Estado. 2.6 Domicílio. 2.7 Direitos da
personalidade. 3 Pessoas jurídicas. 3.1 Disposições gerais. 3.2 Constituição. 3.3 Domicílio. 3.4 Associações e
fundações. 4 Bens públicos. 5 Negócio jurídico. 5.1 Disposições gerais. 5.2 Invalidade. 6 Prescrição. 6.1
Disposições gerais. 7 Decadência.
```

### Árvore esperada: 3 matérias, 15 assuntos e 33 tópicos

```text
Língua Portuguesa (Base)
  Compreensão e interpretação de textos de gêneros variados
  Reconhecimento de tipos e gêneros textuais
  Domínio da ortografia oficial
  Domínio dos mecanismos de coesão textual
    - Emprego de elementos de referenciação, substituição e repetição, de conectores e de outros elementos de sequenciação textual
    - Emprego de tempos e modos verbais
  Domínio da estrutura morfossintática do período
    - Emprego das classes de palavras
    - Relações de coordenação entre orações e entre termos da oração
    - Relações de subordinação entre orações e entre termos da oração
    - Emprego dos sinais de pontuação
    - Concordância verbal e nominal
    - Regência verbal e nominal
    - Emprego do sinal indicativo de crase
    - Colocação dos pronomes átonos
  Reescrita de frases e parágrafos do texto
    - Significação das palavras
    - Substituição de palavras ou de trechos de texto
    - Reorganização da estrutura de orações e de períodos do texto
    - Reescrita de textos de diferentes gêneros e níveis de formalidade
Legislação de Saneamento (=)
  Lei nº 11.445/2007 e suas alterações (Marco Regulatório do setor de saneamento) e Lei nº 14.026/2020 (Atualização do Marco Legal do Saneamento)
  Resolução nº 14/2011 e suas alterações (Estabelece as condições da prestação e utilização dos serviços públicos de abastecimento de água e de esgotamento sanitário no Distrito Federal)
Direito Civil
  Lei de Introdução às Normas do Direito Brasileiro
    - Vigência, aplicação, interpretação e integração das leis
    - Conflito das leis no tempo
    - Eficácia da lei no espaço
  Pessoas naturais
    - Existência
    - Personalidade
    - Capacidade
    - Nome
    - Estado
    - Domicílio
    - Direitos da personalidade
  Pessoas jurídicas
    - Disposições gerais
    - Constituição
    - Domicílio
    - Associações e fundações
  Bens públicos
  Negócio jurídico
    - Disposições gerais
    - Invalidade
  Prescrição
    - Disposições gerais
  Decadência
```

Fora:

```text
19.2.1 Nas provas, serão avaliados, além de habilidades, conhecimentos conforme descritos a seguir.
CONHECIMENTOS GERAIS
CONHECIMENTOS ESPECÍFICOS
CARGO 1: ADVOGADO – ESPECIALIDADE: ADVOGADO
```

## 2. FGV — TJMS, 2024 (nível superior)

Ato: Edital do X Concurso Público do TJMS, retificado em 28/02/2024, Anexo I. <https://conhecimento.fgv.br/sites/default/files/concursos/tjms-edital-retificado-28.02.pdf>

Cobre: título sozinho na linha (o primeiro com um marcador do Word, que no PDF é o caractere U+F0B4 e aqui virou "•"), texto antes da primeira matéria, frases sem numeração, "Nome: a; b; c", cabeçalho e número de página logo depois do título. A matéria "LÍNGUA PORTUGUESA" foi cortada, e "DIREITO CONSTITUCIONAL" vai só até "Territórios; intervenção."

### Texto colado

```text
ANEXO I – CONTEÚDO PROGRAMÁTICO
O conteúdo programático contempla legislação, jurisprudência e doutrina pertinentes aos temas. As
alterações legislativas ocorridas após a publicação do Edital poderão ser exigidas nas provas.
Em todas as matérias deverão ser considerados os enunciados de súmulas, sejam eles vinculantes ou não,
recursos repetitivos e entendimento jurisprudencial dominante dos Tribunais Superiores.

NÍVEL SUPERIOR
CONHECIMENTOS BÁSICOS
• NOÇÕES DE LEGISLAÇÃO
Estatuto dos Servidores Públicos do Poder Judiciário do Estado de Mato Grosso do Sul (Lei nº 3.310, de
14.12.2006).
Regimento Interno e Manual de Atribuições da Secretaria do Tribunal de Justiça do Estado de Mato Grosso do
Sul (Portaria nº 2.100, de 04.08.2021).
Código de Ética dos Servidores do Poder Judiciário do Estado de Mato Grosso do Sul (Resolução nº 252, de
21.07.2021).
Plano de Cargos e Carreiras do Quadro de Pessoal do Poder Judiciário de MS (Lei nº 3.687/2009).
Código de Organização e Divisão Judiciárias (Lei nº 1.511/1994).
Gestão Antissuborno: Portaria nº 2.121, de 08.11.2021 – Dispõe sobre a Política de presentes, brindes,
hospitalidades e ou vantagem de qualquer espécie no âmbito do Poder Judiciário do Estado de Mato Grosso
do Sul; Portaria nº 2.329, de 06.05.2022, com alterações dada pela Portaria nº 2.401, de 13.07.2022 – Dispõe
sobre a implantação de um Sistema de Gestão Integrado de Qualidade e Antissuborno, a fim de atender aos
requisitos das normas ISO 9001:2015 e ISO 37001:2017, no âmbito do Tribunal de Justiça de Mato Grosso do
Sul; Portaria nº 2.209, de 06.12.2021 – Dispõe sobre a comunicação, recebimento e tratamento das
comunicações de irregularidades no âmbito do Poder Judiciário do Estado de Mato Grosso do Sul.
Todas as normas supramencionadas estão disponibilizadas no Portal do Poder Judiciário de Mato Grosso do
Sul, link https://www.tjms.jus.br/legislacao/

CONHECIMENTOS ESPECÍFICOS
ANALISTA JUDICIÁRIO – ÁREA FIM (BACHAREL EM DIREITO)
• DIREITO CONSTITUCIONAL

TRIBUNAL DE JUSTIÇA DO ESTADO DE MATO GROSSO DO SUL | CONCURSO PÚBLICO 2024

29

Constituição: conceito, objeto, elementos e classificações; supremacia da Constituição; aplicabilidade das
normas constitucionais. Interpretação do texto constitucional. Poder Constituinte: originário, derivado e
decorrente. Princípios fundamentais. Direitos e garantias fundamentais: direitos e deveres individuais e
coletivos; direitos sociais; nacionalidade; direitos políticos; partidos políticos. Organização do Estado:
organização político-administrativa: União; Estados federados; Municípios; Distrito Federal; Territórios;
intervenção.
```

### Árvore esperada: 2 matérias, 13 assuntos e 17 tópicos

```text
Noções de Legislação
  Estatuto dos Servidores Públicos do Poder Judiciário do Estado de Mato Grosso do Sul (Lei nº 3.310, de 14.12.2006)
  Regimento Interno e Manual de Atribuições da Secretaria do Tribunal de Justiça do Estado de Mato Grosso do Sul (Portaria nº 2.100, de 04.08.2021)
  Código de Ética dos Servidores do Poder Judiciário do Estado de Mato Grosso do Sul (Resolução nº 252, de 21.07.2021)
  Plano de Cargos e Carreiras do Quadro de Pessoal do Poder Judiciário de MS (Lei nº 3.687/2009)
  Código de Organização e Divisão Judiciárias (Lei nº 1.511/1994)
  Gestão Antissuborno
    - Portaria nº 2.121, de 08.11.2021 – Dispõe sobre a Política de presentes, brindes, hospitalidades e ou vantagem de qualquer espécie no âmbito do Poder Judiciário do Estado de Mato Grosso do Sul
    - Portaria nº 2.329, de 06.05.2022, com alterações dada pela Portaria nº 2.401, de 13.07.2022 – Dispõe sobre a implantação de um Sistema de Gestão Integrado de Qualidade e Antissuborno, a fim de atender aos requisitos das normas ISO 9001:2015 e ISO 37001:2017, no âmbito do Tribunal de Justiça de Mato Grosso do Sul
    - Portaria nº 2.209, de 06.12.2021 – Dispõe sobre a comunicação, recebimento e tratamento das comunicações de irregularidades no âmbito do Poder Judiciário do Estado de Mato Grosso do Sul
  Todas as normas supramencionadas estão disponibilizadas no Portal do Poder Judiciário de Mato Grosso do Sul, link https://www.tjms.jus.br/legislacao/
Direito Constitucional
  Constituição
    - Conceito, objeto, elementos e classificações
    - Supremacia da Constituição
    - Aplicabilidade das normas constitucionais
  Interpretação do texto constitucional
  Poder Constituinte: originário, derivado e decorrente
  Princípios fundamentais
  Direitos e garantias fundamentais
    - Direitos e deveres individuais e coletivos
    - Direitos sociais
    - Nacionalidade
    - Direitos políticos
    - Partidos políticos
  Organização do Estado
    - Organização político-administrativa: União
    - Estados federados
    - Municípios
    - Distrito Federal
    - Territórios
    - Intervenção
```

Fora:

```text
ANEXO I – CONTEÚDO PROGRAMÁTICO
O conteúdo programático contempla legislação, jurisprudência e doutrina pertinentes aos temas. As
alterações legislativas ocorridas após a publicação do Edital poderão ser exigidas nas provas.
Em todas as matérias deverão ser considerados os enunciados de súmulas, sejam eles vinculantes ou não,
recursos repetitivos e entendimento jurisprudencial dominante dos Tribunais Superiores.
NÍVEL SUPERIOR
CONHECIMENTOS BÁSICOS
CONHECIMENTOS ESPECÍFICOS
ANALISTA JUDICIÁRIO – ÁREA FIM (BACHAREL EM DIREITO)
TRIBUNAL DE JUSTIÇA DO ESTADO DE MATO GROSSO DO SUL | CONCURSO PÚBLICO 2024
```

## 3. FCC — TRT da 15ª Região, 2023 (técnico judiciário)

Ato: Edital nº 02/2023, Anexo III. <https://trt15.jus.br/sites/portal/files/roles/noticias/2023/09/Edital%2002-2023%20-%20T%C3%89CNICO%20JUDICI%C3%81RIO.pdf>

Cobre: MAIÚSCULAS com dois-pontos e frases sem numeração, "Observação:", título de seção com parte em minúsculas, ponto e vírgula dentro e fora de parênteses. O que há entre as matérias 2 e 3 foi cortado.

### Texto colado

```text
ANEXO III
CONTEÚDO PROGRAMÁTICO
Observação: Considerar-se-á a legislação vigente, incluindo legislações complementares, súmulas, jurisprudências
e/ou orientações jurisprudenciais (OJ), até a data da publicação do Edital.
CONHECIMENTOS GERAIS – PARA TODOS OS CARGOS
LÍNGUA PORTUGUESA: Ortografia e acentuação. Emprego do sinal indicativo de crase. Compreensão e interpretação de
textos de gêneros variados. Relação do texto com seu contexto histórico. Denotação e conotação. Discurso direto,
discurso indireto e discurso indireto livre. Intertextualidade. Figuras de linguagem. Morfossintaxe. Elementos estruturais
e processos de formação de palavras. Sinonímia e antonímia. Pontuação. Pronomes. Concordância nominal e
concordância verbal. Flexão nominal e flexão verbal. Vozes do verbo. Correlação de tempos e modos verbais. Regência
nominal e regência verbal. Coordenação e subordinação. Conectivos. Redação (confronto e reconhecimento de frases
corretas e incorretas; organização e reorganização de orações e períodos; equivalência e transformação de estruturas).
RACIOCÍNIO LÓGICO-MATEMÁTICO: Estrutura lógica de relações arbitrárias entre pessoas, lugares, objetos ou eventos
fictícios; deduzir novas informações das relações fornecidas e avaliar as condições usadas para estabelecer a estrutura
daquelas relações. Compreensão e elaboração da lógica das situações por meio de: raciocínio verbal, raciocínio
matemático, raciocínio sequencial, orientação espacial e temporal, formação de conceitos, discriminação de elementos.
Compreensão do processo lógico que, a partir de um conjunto de hipóteses, conduz, de forma válida, a conclusões
determinadas. Noções básicas de proporcionalidade e porcentagem: problemas envolvendo regra de três simples,
cálculos de porcentagem, acréscimos e descontos.
CONHECIMENTOS GERAIS – APENAS para o cargo Técnico Judiciário – Área Apoio Especializado – Especialidade
ENFERMAGEM DO TRABALHO - P
NOÇÕES DE INFORMÁTICA: Noções de sistema operacional (Windows 10 ou superior). Email, Edição de textos,
planilhas, agenda e apresentações (google workspace), compartilhamento de arquivos (google workspace). Redes
de computadores: Conceitos básicos, ferramentas, aplicativos e procedimentos de Internet e Intranet; Programas
de navegação (Microsoft Internet Explorer, Mozilla Firefox e Google Chrome); Sítios de busca e pesquisa na
Internet; Grupos de discussão; Redes sociais. Conceitos de organização e de gerenciamento de informações,
arquivos, pastas e programas. Segurança da informação: Procedimentos de segurança; Noções de vírus, worms e
outras pragas virtuais; Aplicativos para segurança (antivírus, firewall, antispyware etc.).
```

### Árvore esperada: 3 matérias, 31 assuntos e 34 tópicos

```text
Língua Portuguesa (Base) (=)
  Ortografia e acentuação
  Emprego do sinal indicativo de crase
  Compreensão e interpretação de textos de gêneros variados
  Relação do texto com seu contexto histórico
  Denotação e conotação
  Discurso direto, discurso indireto e discurso indireto livre
  Intertextualidade
  Figuras de linguagem
  Morfossintaxe
  Elementos estruturais e processos de formação de palavras
  Sinonímia e antonímia
  Pontuação
  Pronomes
  Concordância nominal e concordância verbal
  Flexão nominal e flexão verbal
  Vozes do verbo
  Correlação de tempos e modos verbais
  Regência nominal e regência verbal
  Coordenação e subordinação
  Conectivos
  Redação (confronto e reconhecimento de frases corretas e incorretas; organização e reorganização de orações e períodos; equivalência e transformação de estruturas)
Raciocínio Lógico-Matemático (Base) (=)
  Estrutura lógica de relações arbitrárias entre pessoas, lugares, objetos ou eventos fictícios
  Deduzir novas informações das relações fornecidas e avaliar as condições usadas para estabelecer a estrutura daquelas relações
  Compreensão e elaboração da lógica das situações por meio de: raciocínio verbal, raciocínio matemático, raciocínio sequencial, orientação espacial e temporal, formação de conceitos, discriminação de elementos
  Compreensão do processo lógico que, a partir de um conjunto de hipóteses, conduz, de forma válida, a conclusões determinadas
  Noções básicas de proporcionalidade e porcentagem: problemas envolvendo regra de três simples, cálculos de porcentagem, acréscimos e descontos
Noções de Informática
  Noções de sistema operacional (Windows 10 ou superior)
  Email, Edição de textos, planilhas, agenda e apresentações (google workspace), compartilhamento de arquivos (google workspace)
  Redes de computadores
    - Conceitos básicos, ferramentas, aplicativos e procedimentos de Internet e Intranet
    - Programas de navegação (Microsoft Internet Explorer, Mozilla Firefox e Google Chrome)
    - Sítios de busca e pesquisa na Internet
    - Grupos de discussão
    - Redes sociais
  Conceitos de organização e de gerenciamento de informações, arquivos, pastas e programas
  Segurança da informação
    - Procedimentos de segurança
    - Noções de vírus, worms e outras pragas virtuais
    - Aplicativos para segurança (antivírus, firewall, antispyware etc.)
```

Fora:

```text
ANEXO III
CONTEÚDO PROGRAMÁTICO
Observação: Considerar-se-á a legislação vigente, incluindo legislações complementares, súmulas, jurisprudências
e/ou orientações jurisprudenciais (OJ), até a data da publicação do Edital.
CONHECIMENTOS GERAIS – PARA TODOS OS CARGOS
CONHECIMENTOS GERAIS – APENAS para o cargo Técnico Judiciário – Área Apoio Especializado – Especialidade
ENFERMAGEM DO TRABALHO - P
```

## 4. Vunesp — Prefeitura de Paulínia, 2025 (nível médio)

Ato: Edital de Abertura nº 02/2025, Anexo II (cópia do ato oficial hospedada pelo QConcursos). <https://arquivos.qconcursos.com/regulamento/arquivo/97141/prefeitura-de-paulinia-sp-2025-edital-n-2-edital.pdf>

Cobre: matéria em minúsculas com dois-pontos no começo da linha, numeração "1)" com ponto e vírgula, número de página, "1º ou do 2º graus".

### Texto colado

```text
ENSINO MÉDIO COMPLETO
• Para os cargos de Agente Administrativo, Técnico em Contabilidade, Técnico em Recursos Humanos:

33

CONHECIMENTOS GERAIS
Língua Portuguesa: 1) Leitura e interpretação de diversos tipos de textos (literários e não literários); 2) Sinônimos
e antônimos; 3) Sentido próprio e figurado das palavras; 4) Pontuação; 5) Classes de palavras: substantivo, adjetivo,
numeral, artigo, pronome, verbo, advérbio, preposição e conjunção – emprego e sentido que imprimem às relações
que estabelecem; 6) Concordância verbal e nominal; 7) Regência verbal e nominal; 8) Colocação pronominal; 9)
Crase.
Matemática e Raciocínio Lógico: 1) Situações-problema envolvendo: adição, subtração, multiplicação, divisão,
potenciação e radiciação com números racionais nas suas representações fracionária ou decimal; 2) Mínimo
múltiplo comum; 3) Máximo divisor comum; 4) Porcentagem; 5) Razão e proporção; 6) Regra de três simples ou
composta; 7) Equações do 1º ou do 2º graus; 8) Sistema de equações do 1º grau; 9) Grandezas e medidas –
quantidade, tempo, comprimento, superfície, capacidade e massa; 10) Relação entre grandezas – tabela ou gráfico;
11) Tratamento da informação – média aritmética simples; 12) Noções de Geometria – forma, ângulos, área,
perímetro, volume, teoremas de Pitágoras e de Tales; 13) Raciocínio Lógico: estruturas lógicas, lógicas de
argumentação, diagramas lógicos, sequências.
```

### Árvore esperada: 2 matérias, 22 assuntos e 22 tópicos

```text
Língua Portuguesa (Base) (=)
  Leitura e interpretação de diversos tipos de textos (literários e não literários)
  Sinônimos e antônimos
  Sentido próprio e figurado das palavras
  Pontuação
  Classes de palavras: substantivo, adjetivo, numeral, artigo, pronome, verbo, advérbio, preposição e conjunção – emprego e sentido que imprimem às relações que estabelecem
  Concordância verbal e nominal
  Regência verbal e nominal
  Colocação pronominal
  Crase
Matemática e Raciocínio Lógico (Base) (=)
  Situações-problema envolvendo: adição, subtração, multiplicação, divisão, potenciação e radiciação com números racionais nas suas representações fracionária ou decimal
  Mínimo múltiplo comum
  Máximo divisor comum
  Porcentagem
  Razão e proporção
  Regra de três simples ou composta
  Equações do 1º ou do 2º graus
  Sistema de equações do 1º grau
  Grandezas e medidas – quantidade, tempo, comprimento, superfície, capacidade e massa
  Relação entre grandezas – tabela ou gráfico
  Tratamento da informação – média aritmética simples
  Noções de Geometria – forma, ângulos, área, perímetro, volume, teoremas de Pitágoras e de Tales
  Raciocínio Lógico: estruturas lógicas, lógicas de argumentação, diagramas lógicos, sequências
```

Fora:

```text
ENSINO MÉDIO COMPLETO
• Para os cargos de Agente Administrativo, Técnico em Contabilidade, Técnico em Recursos Humanos:
CONHECIMENTOS GERAIS
```

## 5. Receita Federal, 2026 (auditor-fiscal, versão provisória)

Ato: Conteúdo programático publicado pelo órgão em novembro de 2026; a banca não consta do documento. <https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/novembro/comunicado-receita-federal-divulga-versoes-provisorias-dos-conteudos-programaticos-do-concurso-publico/auditor-fiscal-conteudo-programatico-retificado.pdf>

Cobre: matéria em minúsculas, numeração com ponto, três níveis, "Observação:" depois da matéria e um espaço a mais dentro do número, no próprio edital ("1. 1.3."), lido como 1.1.3. "Língua Portuguesa" vai só até o item 4.3, e "Raciocínio", até o 1.4.

### Texto colado

```text
CONTEÚDO PROGRAMÁTICO - AUDITOR-FISCAL

MÓDULO I – CONHECIMENTOS BÁSICOS
Língua Portuguesa: 1. Compreensão e interpretação de textos de gêneros
variados. 2. Tipos ou modos de organização textual. 2.1. Narração. 2.2. Descrição.
2.3. Argumentação. 3. Organização e estruturação do texto. 3.1. Coerência e
coesão textual. 3.1.1. Referenciação, substituição e repetição. 3.1.2. Emprego de
conectores e relações de sentido por eles estabelecidas. 3.1.3. Encadeamento e
progressão das ideias no texto. 4. Semântica. 4.1. Significado e emprego de
palavras e expressões no contexto. 4.2. Sinonímia, antonímia e polissemia. 4.3.
Sentido literal e figurado.
Observação: os conteúdos deste programa serão abordados sob a perspectiva
textual, considerando-se sua função na organização, na compreensão e na
construção dos sentidos dos textos, sem ênfase em nomenclaturas, classificações
ou exceções gramaticais descontextualizadas.

Língua Inglesa: 1. Compreensão e interpretação de textos em língua inglesa. 1.1.
Vocabulário e estruturas gramaticais relevantes à construção dos sentidos do
texto. 1.2. Identificação de ideias principais e secundárias. 1.3. Identificação de
informações explícitas e implícitas e realização de inferências. 1.4. Relações entre
informações e ideias apresentadas em um mesmo texto ou em textos distintos.
Observação: os conhecimentos de vocabulário e de estruturas gramaticais serão
avaliados de forma contextualizada, em função de sua contribuição para a
compreensão e a construção dos sentidos dos textos.
Raciocínio Lógico-Matemático e Estatística: 1. Raciocínio Lógico-Matemático.
1.1. Lógica. 1.1.1. Proposições. 1.1.2. Conectivos. 1. 1.3. Equivalências lógicas.

1.1.4. Quantificadores. 1.1.5. Predicados. 1.2. Conjuntos e suas operações. 1.2.1.
Diagramas. 1.3. Números inteiros, racionais e reais, suas operações, porcentagem
e juros. 1.4. Proporcionalidade direta e inversa.
```

### Árvore esperada: 3 matérias, 6 assuntos e 24 tópicos

```text
Língua Portuguesa (Base)
  Compreensão e interpretação de textos de gêneros variados
  Tipos ou modos de organização textual
    - Narração
    - Descrição
    - Argumentação
  Organização e estruturação do texto
    - Coerência e coesão textual
    - Referenciação, substituição e repetição
    - Emprego de conectores e relações de sentido por eles estabelecidas
    - Encadeamento e progressão das ideias no texto
  Semântica
    - Significado e emprego de palavras e expressões no contexto
    - Sinonímia, antonímia e polissemia
    - Sentido literal e figurado
Língua Inglesa
  Compreensão e interpretação de textos em língua inglesa
    - Vocabulário e estruturas gramaticais relevantes à construção dos sentidos do texto
    - Identificação de ideias principais e secundárias
    - Identificação de informações explícitas e implícitas e realização de inferências
    - Relações entre informações e ideias apresentadas em um mesmo texto ou em textos distintos
Raciocínio Lógico-Matemático e Estatística (Base)
  Raciocínio Lógico-Matemático
    - Lógica
    - Proposições
    - Conectivos
    - Equivalências lógicas
    - Quantificadores
    - Predicados
    - Conjuntos e suas operações
    - Diagramas
    - Números inteiros, racionais e reais, suas operações, porcentagem e juros
    - Proporcionalidade direta e inversa
```

Fora:

```text
CONTEÚDO PROGRAMÁTICO - AUDITOR-FISCAL
MÓDULO I – CONHECIMENTOS BÁSICOS
Observação: os conteúdos deste programa serão abordados sob a perspectiva
textual, considerando-se sua função na organização, na compreensão e na
construção dos sentidos dos textos, sem ênfase em nomenclaturas, classificações
ou exceções gramaticais descontextualizadas.
Observação: os conhecimentos de vocabulário e de estruturas gramaticais serão
avaliados de forma contextualizada, em função de sua contribuição para a
compreensão e a construção dos sentidos dos textos.
```

## Casos pequenos

`⏎` é quebra de linha. Na saída, "/" separa assuntos e "[ · ]" traz os tópicos.

| # | Entrada | Saída |
| --- | --- | --- |
| 1 | `LÍNGUA PORTUGUESA: 1 Crase. 2 Pontuação. 2.1 Vírgula.` | **Língua Portuguesa** (Base): Crase / Pontuação [Vírgula] |
| 2 | `1. LÍNGUA PORTUGUESA⏎1.1 Crase⏎1.2 Pontuação⏎1.2.1 Vírgula⏎2. INFORMÁTICA⏎2.1 Redes` | **Língua Portuguesa** (Base): Crase / Pontuação [Vírgula]<br>**Informática**: Redes *(=)* |
| 3 | `Língua Portuguesa⏎1. Crase⏎2. Pontuação⏎⏎Informática⏎1. Redes` | **Língua Portuguesa** (Base): Crase / Pontuação *(=)*<br>**Informática**: Redes *(=)* |
| 4 | `CONHECIMENTOS GERAIS⏎1 POLÍTICAS PÚBLICAS 1.1 Conceitos. 1.2 Ciclos: agenda e avaliação.1.3⏎Institucionalização. 2 ÉTICA e INTEGRIDADE. 2.1 Princípios.` | **Conhecimentos Gerais**: POLÍTICAS PÚBLICAS [Conceitos · Ciclos: agenda e avaliação · Institucionalização] / ÉTICA e INTEGRIDADE [Princípios] |
| 5 | `LEGISLAÇÃO: 1 Lei nº 8.112/1990. 2 Lei nº 14.344 de 2022. 3 Lei 9.784 de 1999 e art. 5º da Constituição. 4 Títulos 4 e 5 do Regimento.` | **Legislação**: Lei nº 8.112/1990 / Lei nº 14.344 de 2022 / Lei 9.784 de 1999 e art. 5º da Constituição / Títulos 4 e 5 do Regimento *(=)* |
| 6 | `MATEMÁTICA: 1 Divisão. 2 Equação de 1º e 2º grau. 3 Regra de 3 simples. 5 Juros. 6 Medidas.` | **Matemática**: Divisão / Equação de 1º e 2º grau / Regra de 3 simples / Juros / Medidas *(=)* |
| 7 | `DIREITO: 1 Atos. 1.1 Forma. 1.1.1 Prazos. 1.1.1.1 Contagem. 2 Penas.` | **Direito**: Atos [Forma · Prazos · Contagem] / Penas |
| 8 | `DIREITO PENAL: Crime: conceito; tipos; tentativa. Penas. Lei n. 8.072/1990; Lei n. 9.605/1998.` | **Direito Penal**: Crime [Conceito · Tipos · Tentativa] / Penas / Lei n. 8.072/1990 / Lei n. 9.605/1998 |
| 9 | `PORTUGUÊS⏎Crase⏎Pontuação⏎Regência verbal⏎INFORMÁTICA⏎Redes` | **Português** (Base): Crase / Pontuação / Regência verbal *(=)*<br>**Informática**: Redes *(=)* |
| 10 | `INFORMÁTICA⏎Redes⏎- Internet⏎- Intranet⏎Planilhas⏎a) fórmulas⏎b) gráficos` | **Informática**: Redes [Internet · Intranet] / Planilhas [Fórmulas · Gráficos] |
| 11 | `INFORMÁTICA:⏎• Redes⏎• Planilhas` | **Informática**: Redes / Planilhas *(=)* |
| 12 | `LÍNGUA PORTUGUESA: 1 Compreen-⏎são de textos. 2 Emprego⏎dos sinais.⏎⏎12⏎⏎3 Crase.` | **Língua Portuguesa** (Base): Compreensão de textos / Emprego dos sinais / Crase *(=)* |
| 13 | `DIREITO CIVIL⏎Pessoas naturais.⏎Página 3 de 10⏎Bens.` | **Direito Civil**: Pessoas naturais / Bens *(=)* |
| 14 | `MATEMÁTICA (APENAS PARA OS CARGOS 1: ANALISTA E⏎2: CONTADOR): 1 Juros. 2 Razão.` | **Matemática**: Juros / Razão *(=)* |
| 15 | `ADMINISTRAÇÃO FINANCEIRA E⏎ORÇAMENTÁRIA⏎Orçamento público.` | **Administração Financeira e Orçamentária**: Orçamento público *(=)* |
| 16 | `NOÇÕES DE DIREITO⏎DIREITO PENAL⏎Crime.` | **Direito Penal**: Crime *(=)*<br>Fora: NOÇÕES DE DIREITO |
| 17 | `LEGISLAÇÃO: Lei A.⏎INFORMÁTICA: Redes.⏎Legislação: Lei B.` | **Legislação**: Lei A *(=)*<br>**Informática**: Redes / Legislação: Lei B *(=)* |
| 18 | `LEGISLAÇÃO: Lei A.⏎INFORMÁTICA: Redes.⏎LEGISLAÇÃO: Estatuto. LEI A.` | **Legislação**: Lei A / Estatuto *(=)*<br>**Informática**: Redes *(=)* |
| 19 | `INFORMÁTICA: Redes.⏎Observação: vale a versão⏎mais nova.⏎REDAÇÃO: Coesão.` | **Informática**: Redes *(=)*<br>**Redação**: Coesão *(=)*<br>Fora: Observação: vale a versão / mais nova. |
| 20 | `Serão cobrados os temas abaixo.⏎INFORMÁTICA: Redes.` | **Informática**: Redes *(=)*<br>Fora: Serão cobrados os temas abaixo. |
| 21 | `1 Crase. 2 Pontuação.` | nenhuma matéria: recusa<br>Fora: 1 Crase. 2 Pontuação. |
| 22 | `O candidato deve chegar cedo.` | nenhuma matéria: recusa<br>Fora: O candidato deve chegar cedo. |
| 23 | `LÍNGUA PORTUGUESA⏎MATEMÁTICA` | nenhuma matéria: recusa<br>Fora: LÍNGUA PORTUGUESA / MATEMÁTICA |
| 24 | `CONHECIMENTOS ESPECÍFICOS⏎CARGO 1: ANALISTA⏎DIREITO PENAL: 1 Crime.⏎CONHECIMENTOS ESPECÍFICOS⏎Cargo 2: Técnico⏎DIREITO CIVIL: 1 Bens.` | **Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS ESPECÍFICOS / CARGO 1: ANALISTA / CONHECIMENTOS ESPECÍFICOS / Cargo 2: Técnico |
| 25 | `DIREITO PENAL⏎Crime.⏎EDITAL Nº 1 – CONCURSO PÚBLICO⏎7⏎Penas.` | **Direito Penal**: Crime / Penas *(=)*<br>Fora: EDITAL Nº 1 – CONCURSO PÚBLICO |
| 26 | `LÍNGUA PORTUGUESA: Crase. Compreensão de textos longos e de textos curtos, conforme a⏎Gramática: normas. Pontuação.` | **Língua Portuguesa** (Base): Crase / Compreensão de textos longos e de textos curtos, conforme a Gramática: normas / Pontuação *(=)* |
| 27 | `LEGISLAÇÃO: 1 Leis. 5 Decretos. 2 Portarias.` | **Legislação**: Leis. 5 Decretos / Portarias *(=)* |
| 28 | `DIREITO: 1 Atos. 1.1 Forma. 1. 2 Prazo. 2 Penas. 2.2 Multa. 2.3 Pena.` | **Direito**: Atos [Forma · Prazo] / Penas [Multa · Pena] |
| 29 | `DIREITO: 1 Atos. 1.1 Forma. 1.1.1 Prazos. 3 Penas.` | **Direito**: Atos [Forma · Prazos] / Penas |
| 30 | `NOÇÕES DE TI E LEI ORGÂNICA: Redes.` | **Noções de TI e Lei Orgânica**: Redes *(=)* |
| 31 | `CONHECIMENTOS BÁSICOS E⏎COMPLEMENTARES:⏎2. INFORMÁTICA⏎REDAÇÃO: Coesão.` | **Redação**: Coesão *(=)*<br>Fora: CONHECIMENTOS BÁSICOS E / COMPLEMENTARES: / 2. INFORMÁTICA |
| 32 | `INFORMÁTICA: .⏎REDAÇÃO: Coesão.` | **Redação**: Coesão *(=)*<br>Fora: INFORMÁTICA: . |
| 33 | `DIREITO PENAL⏎(Para os cargos de⏎Analista)⏎Crime.` | **Direito Penal**: Crime *(=)*<br>Fora: (Para os cargos de / Analista) |
| 34 | `NOÇÕES DE DIREITO⏎Observação: vale a lei⏎atual.⏎DIREITO PENAL (NÍVEL SUPERIOR)⏎Crime. Crime.` | **Direito Penal**: Crime *(=)*<br>Fora: NOÇÕES DE DIREITO / Observação: vale a lei / atual. |
| 35 | `INFORMÁTICA⏎1⏎Redes⏎1.1⏎LAN⏎2⏎Planilhas` | **Informática**: Redes [LAN] / Planilhas |
| 36 | `INFORMÁTICA⏎1⏎Redes⏎2⏎Planilhas⏎3⏎3⏎Bancos⏎12⏎4⏎Editores` | **Informática**: Redes / Planilhas / Bancos / Editores *(=)* |
| 37 | `INFORMÁTICA⏎1⏎Redes e⏎2⏎Internet⏎2⏎Planilhas` | **Informática**: Redes e Internet / Planilhas *(=)* |
| 38 | `INFORMÁTICA: 1 Redes.⏎2⏎Internet. 2 Planilhas.` | **Informática**: Redes. Internet / Planilhas *(=)* |
| 39 | `INFORMÁTICA⏎1⏎Redes. Planilhas.` | **Informática**: Redes / Planilhas *(=)* |
| 40 | `INFORMÁTICA⏎1⏎Redes.⏎2⏎Planilhas.⏎3⏎Fórmulas.⏎3⏎Bancos.` | **Informática**: Redes / Planilhas / Fórmulas. Bancos *(=)* |
| 41 | `DIREITO: Licitação: modalidades,⏎fases e edital⏎12⏎Contratos.` | **Direito**: Licitação: modalidades, fases e edital / Contratos *(=)* |
| 42 | `DIREITO: 1 Atos.⏎2 Edital de licitação⏎12⏎3 Contratos.` | **Direito**: Atos / Edital de licitação / Contratos *(=)* |
| 43 | `DIREITO ADMINISTRATIVO⏎Atos⏎Concurso público⏎12⏎Contratos` | **Direito Administrativo**: Atos / Concurso público / Contratos *(=)* |
| 44 | `DIREITO: Poder: originário, derivado e⏎CONCURSO PÚBLICO 2024⏎29⏎decorrente. Bens.⏎CONCURSO PÚBLICO 2024⏎30⏎Posse.` | **Direito**: Poder: originário, derivado e decorrente / Bens / Posse *(=)*<br>Fora: CONCURSO PÚBLICO 2024 |
| 45 | `CONHECIMENTOS DO CARGO A⏎DIREITO PENAL⏎1⏎Crime.⏎CARGO B⏎DIREITO PENAL⏎2⏎Penas.` | **Direito Penal**: Crime / Penas *(=)*<br>Fora: CONHECIMENTOS DO CARGO A / CARGO B |
| 46 | `DIREITO CIVIL⏎Bens.⏎PREFEITURA DE PAULÍNIA⏎11⏎Posse.⏎PREFEITURA DE PAULÍNIA⏎12⏎Danos.` | **Direito Civil**: Bens / Posse / Danos *(=)*<br>Fora: PREFEITURA DE PAULÍNIA |
| 47 | `INFORMÁTICA: Redes.⏎DIREITO PENAL⏎11⏎Crime.⏎CARGO B⏎DIREITO PENAL⏎12⏎Penas.` | **Informática**: Redes / Crime *(=)*<br>**Cargo B**: Penas *(=)*<br>Fora: DIREITO PENAL |
| 48 | `O candidato deve chegar cedo.⏎EDITAL Nº 1⏎7` | nenhuma matéria: recusa<br>Fora: O candidato deve chegar cedo. / EDITAL Nº 1 |
| 49 | `GEOGRAFIA DE SÃO PAULO: Clima.⏎HISTÓRIA DO RIO GRANDE DO SUL: Colônia.` | **Geografia de São Paulo**: Clima *(=)*<br>**História do Rio Grande do Sul**: Colônia *(=)* |
| 50 | `NOÇÕES DE SUS, ECA E RH: Leis.⏎HISTÓRIA II: Colônia.` | **Noções de SUS, ECA e RH**: Leis *(=)*<br>**História II**: Colônia *(=)* |
| 51 | `CARGO A⏎DIREITO PENAL: Crime.⏎CARGO B⏎DIREITO CIVIL: Bens.` | **Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CARGO A / CARGO B |
| 52 | `PARTE A – DIREITO DO MAR: Leis.⏎MATEMÁTICA E A LÓGICA: Conjuntos.` | **Parte A – Direito do Mar**: Leis *(=)*<br>**Matemática e a Lógica**: Conjuntos *(=)* |
| 53 | `INFORMÁTICA: 1 C. 2 C++. 3 C#.` | **Informática**: C / C++ / C# *(=)* |
| 54 | `INFORMÁTICA: Word+Excel. Word Excel. TI + redes. TI redes.` | **Informática**: Word+Excel / TI + redes *(=)* |
| 55 | `DIREITO CIVIL⏎Bens.⏎PREFEITURA DE PAULÍNIA⏎EDITAL Nº 1⏎11⏎Posse.⏎PREFEITURA DE PAULÍNIA⏎EDITAL Nº 1⏎12⏎Danos.⏎PREFEITURA DE PAULÍNIA⏎EDITAL Nº 1⏎13⏎Família.` | **Direito Civil**: Bens / Posse / Danos / Família *(=)*<br>Fora: PREFEITURA DE PAULÍNIA / EDITAL Nº 1 |
| 56 | `DIREITO CIVIL⏎Bens.⏎11⏎PREFEITURA DE PAULÍNIA⏎SECRETARIA DE GESTÃO⏎Posse.⏎12⏎PREFEITURA DE PAULÍNIA⏎SECRETARIA DE GESTÃO⏎Danos.⏎13⏎PREFEITURA DE PAULÍNIA⏎SECRETARIA DE GESTÃO⏎Família.` | **Direito Civil**: Bens / Posse / Danos / Família *(=)*<br>Fora: PREFEITURA DE PAULÍNIA / SECRETARIA DE GESTÃO |
| 57 | `11⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Crase.⏎12⏎PREFEITURA DE PAULÍNIA⏎Vírgula.⏎13⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Regência.⏎14⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Ponto.` | **Língua Portuguesa** (Base): Crase / Vírgula / Regência / Ponto *(=)*<br>Fora: PREFEITURA DE PAULÍNIA |
| 58 | `DIREITO CIVIL⏎Bens.⏎PREFEITURA DE PAULÍNIA⏎EDITAL Nº 1⏎11⏎Posse.⏎PREFEITURA DE PAULÍNIA⏎EDITAL Nº 1⏎12⏎Danos.` | **Direito Civil**: Bens *(=)*<br>**Prefeitura de Paulínia**: Posse / Danos *(=)*<br>Fora: EDITAL Nº 1 |
| 59 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎BLOCO 2: INFORMÁTICA⏎1 Redes. 1.1 LAN.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes [LAN] |
| 60 | `Módulo I – Língua Portuguesa⏎1. Crase⏎Módulo II – Informática⏎1. Redes` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
| 61 | `MÓDULO I – LÍNGUA PORTUGUESA: 1 Crase.⏎MÓDULO II – INFORMÁTICA 1 Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
| 62 | `MÓDULO I – LÍNGUA PORTUGUESA⏎Crase. Vírgula.⏎MÓDULO II – INFORMÁTICA⏎Redes.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes *(=)* |
| 63 | `REDAÇÃO: Coesão.⏎MÓDULO II – INFORMÁTICA⏎Redes.` | **Redação**: Coesão *(=)*<br>Fora: MÓDULO II – INFORMÁTICA / Redes. |
| 64 | `BLOCO 1 – CONHECIMENTOS BÁSICOS⏎1 Ética.⏎MÓDULO I – ANALISTA JUDICIÁRIO⏎1 Atos.⏎CARGO 1: ANALISTA⏎1 Penas.⏎ANEXO I – CONTEÚDO PROGRAMÁTICO⏎1 Leis.` | nenhuma matéria: recusa<br>Fora: BLOCO 1 – CONHECIMENTOS BÁSICOS / 1 Ética. / MÓDULO I – ANALISTA JUDICIÁRIO / 1 Atos. / CARGO 1: ANALISTA / 1 Penas. / ANEXO I – CONTEÚDO PROGRAMÁTICO / 1 Leis. |
| 65 | `ANEXO II – REQUISITOS⏎1 Diploma.⏎INFORMÁTICA: Redes.` | **Informática**: Redes *(=)*<br>Fora: ANEXO II – REQUISITOS / 1 Diploma. |
| 66 | `BLOCO 7 – GESTÃO PÚBLICA⏎O edital abre as vagas.⏎BLOCO 1 – SEGURIDADE: SAÚDE E TRABALHO⏎INFORMÁTICA: Redes.` | **Informática**: Redes *(=)*<br>Fora: BLOCO 7 – GESTÃO PÚBLICA / O edital abre as vagas. / BLOCO 1 – SEGURIDADE: SAÚDE E TRABALHO |
| 67 | `1. Língua Portuguesa: Crase.⏎2. Informática: Redes. Dados.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Dados *(=)* |
| 68 | `1. Língua Portuguesa: 1.1 Crase: uso.⏎1.2 Vírgula: uso.⏎2. Informática: 2.1 Redes.` | **Língua Portuguesa** (Base): Crase: uso / Vírgula: uso *(=)*<br>**Informática**: Redes *(=)* |
| 69 | `CONHECIMENTOS BÁSICOS⏎1. Raciocínio Lógico: Conjuntos.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: Crime.` | **Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: CONHECIMENTOS BÁSICOS / CONHECIMENTOS ESPECÍFICOS |
| 70 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: CONHECIMENTOS GERAIS |
| 71 | `1. Poder Constituinte: originário e derivado.⏎2. Direitos: tipos.` | nenhuma matéria: recusa<br>Fora: 1. Poder Constituinte: originário e derivado. / 2. Direitos: tipos. |
| 72 | `Direito Constitucional: Leis.⏎1. Poder Constituinte: originário e derivado.` | **Direito Constitucional**: Leis / Poder Constituinte: originário e derivado *(=)* |
| 73 | `CONHECIMENTOS GERAIS⏎1. Políticas públicas: ciclos.⏎2. Ética: princípios.` | **Conhecimentos Gerais**: Políticas públicas: ciclos / Ética: princípios *(=)* |
| 74 | `REDAÇÃO: Coesão.⏎1. Língua Portuguesa: Crase.` | **Redação**: Coesão / Língua Portuguesa: Crase *(=)* |
| 75 | `CONHECIMENTOS ESPECÍFICOS⏎1. Didática: planejamento.⏎2. Currículo: teorias.⏎3. Ensino de Língua Portuguesa: gêneros.⏎4. Alfabetização: métodos.` | **Conhecimentos Específicos**: Didática: planejamento / Currículo: teorias / Ensino de Língua Portuguesa: gêneros / Alfabetização: métodos *(=)* |
| 76 | `CONHECIMENTOS ESPECÍFICOS⏎1. Literatura: escolas.⏎2. Português: variação.` | **Conhecimentos Específicos**: Literatura: escolas / Português: variação *(=)* |
| 77 | `1. Didática: planejamento.⏎2. História da língua portuguesa: fases.` | nenhuma matéria: recusa<br>Fora: 1. Didática: planejamento. / 2. História da língua portuguesa: fases. |
| 78 | `1. Noções de Língua Portuguesa e Redação: Crase.⏎2. Informática: Redes.` | **Noções de Língua Portuguesa e Redação** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
| 79 | `1. Matemática e Raciocínio Lógico: Juros.⏎2. Informática: Redes.` | **Matemática e Raciocínio Lógico** (Base): Juros *(=)*<br>**Informática**: Redes *(=)* |
| 80 | `MÓDULO I – DIDÁTICA⏎Planos.⏎MÓDULO II – ENSINO DE LÍNGUA PORTUGUESA⏎Gêneros.` | nenhuma matéria: recusa<br>Fora: MÓDULO I – DIDÁTICA / Planos. / MÓDULO II – ENSINO DE LÍNGUA PORTUGUESA / Gêneros. |
| 81 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Gestão de pessoas: conceitos.⏎1.1 Liderança: tipos.⏎2. Orçamento público: ciclo.⏎3. Lei nº 8.112/1990.⏎4 Ética.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Gestão de pessoas: conceitos [Liderança: tipos] / Orçamento público: ciclo / Lei nº 8.112/1990 / Ética<br>Fora: CONHECIMENTOS GERAIS |
| 82 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Gestão de pessoas: conceitos.⏎1.1 Liderança: tipos.⏎2. Orçamento público: ciclo.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Gestão de pessoas: conceitos [Liderança: tipos] / Orçamento público: ciclo<br>Fora: CONHECIMENTOS GERAIS |
| 83 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎CARGO 1: ANALISTA⏎1. Atos: tipos.⏎2. Lei nº 8.112/1990.⏎CARGO 2: TÉCNICO⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Cargo 1: Analista**: Atos: tipos / Lei nº 8.112/1990 *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS / CARGO 2: TÉCNICO |
| 84 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: 1.1 Crime.⏎1.2 Penas.⏎2. Direito Civil: 2.1 Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime / Penas *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
| 85 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: Crime.⏎2. Administração, Orçamento e Finanças: Ciclo.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Direito Penal: Crime / Administração, Orçamento e Finanças: Ciclo *(=)*<br>Fora: CONHECIMENTOS GERAIS |
| 86 | `1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎3. Administração, Orçamento e Finanças: Ciclo.⏎4. Direito Penal: Crime.⏎5. Ética: Valores.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Administração, Orçamento e Finanças**: Ciclo *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Ética**: Valores *(=)* |
| 87 | `1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎3. Atualidades.⏎4. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Atualidades *(=)*<br>**Direito Penal**: Crime *(=)* |
| 88 | `1. Língua Portuguesa: Crase.⏎2. Pontuação.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase / Pontuação *(=)*<br>**Informática**: Redes *(=)* |
| 89 | `1. Língua Portuguesa: itens abaixo.⏎1. Crase.⏎2. Pontuação.⏎3. Regência: verbal.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Itens abaixo / Crase / Pontuação / Regência: verbal *(=)*<br>**Informática**: Redes *(=)* |
| 90 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1.1 Crase.⏎MÓDULO II – INFORMÁTICA⏎2.1 Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
| 91 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎2 Vírgula.⏎MÓDULO II – INFORMÁTICA⏎3 Redes.⏎4 Dados.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes / Dados *(=)* |
| 92 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – INFORMÁTICA⏎Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)* |
| 93 | `MÓDULO I – INFORMÁTICA⏎1 Redes.⏎MÓDULO II – DIREITO PENAL⏎2 Crime.` | **Informática**: Redes *(=)*<br>Fora: MÓDULO II – DIREITO PENAL / 2 Crime. |
| 94 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: MÓDULO I – FORMAÇÃO GERAL |
| 95 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Informática: Redes.⏎2. Língua Portuguesa: Crase.` | **Formação Geral**: Informática: Redes / Língua Portuguesa: Crase *(=)* |
| 96 | `MÓDULO I – LÍNGUA PORTUGUESA⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |
| 97 | `11⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Crase.⏎12⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Vírgula.⏎13⏎PREFEITURA DE PAULÍNIA⏎LÍNGUA PORTUGUESA⏎Ponto.` | **Língua Portuguesa** (Base): Crase / Vírgula / Ponto *(=)*<br>Fora: PREFEITURA DE PAULÍNIA |
| 98 | `PORTUGUÊS⏎Crase⏎Legislação do SUS⏎Ética⏎11⏎MATEMÁTICA⏎Juros⏎Legislação do SUS⏎Ética⏎12⏎DIREITO⏎Atos⏎Legislação do SUS⏎Ética⏎13` | **Português** (Base): Crase / Legislação do SUS *(=)*<br>**Matemática**: Juros / Legislação do SUS *(=)*<br>**Direito**: Atos / Legislação do SUS *(=)*<br>Fora: Ética |
| 99 | `DIREITO CIVIL⏎Bens.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎11⏎Posse.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎12⏎Danos.⏎SETOR DE PROVAS⏎EDITAL Nº 1⏎13⏎Família.` | **Direito Civil**: Bens *(=)*<br>**Setor de Provas**: Posse / Danos / Família *(=)*<br>Fora: EDITAL Nº 1 |
| 100 | `MÓDULO I – LÍNGUA PORTUGUESA⏎Crase.⏎MÓDULO II – FORMAÇÃO GERAL⏎1. Raciocínio Lógico: Conjuntos.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Formação Geral**: Raciocínio Lógico: Conjuntos / Informática: Redes *(=)* |
| 101 | `MÓDULO I – INFORMÁTICA⏎Redes.⏎MÓDULO II – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Direito Penal: Crime.` | **Formação Geral**: Língua Portuguesa: Crase / Direito Penal: Crime *(=)*<br>Fora: MÓDULO I – INFORMÁTICA / Redes. |
| 102 | `1. Língua Portuguesa: interpretação de textos, crase, pontuação, regência verbal e nominal⏎2. Informática: redes, planilhas, editores de texto e segurança da informação⏎3. Direito Penal: crimes contra a pessoa, contra o patrimônio e contra a fé pública` | **Língua Portuguesa** (Base): Interpretação de textos, crase, pontuação, regência verbal e nominal *(=)*<br>**Informática**: Redes, planilhas, editores de texto e segurança da informação *(=)*<br>**Direito Penal**: Crimes contra a pessoa, contra o patrimônio e contra a fé pública *(=)* |
| 103 | `CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: crimes contra a pessoa, contra o patrimônio e contra a fé pública⏎2. Direito Civil: bens, posse, contratos e responsabilidade civil` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crimes contra a pessoa, contra o patrimônio e contra a fé pública *(=)*<br>**Direito Civil**: Bens, posse, contratos e responsabilidade civil *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
| 104 | `1. Língua Portuguesa: interpretação de textos, crase, pontuação, regência e o Acordo de⏎2 Portugal: países.⏎2. Informática: redes.` | **Língua Portuguesa** (Base): Interpretação de textos, crase, pontuação, regência e o Acordo de 2 Portugal: países *(=)*<br>**Informática**: Redes *(=)* |
| 105 | `CONTEÚDO PROGRAMÁTICO⏎1. Atualidades.⏎2. Língua Portuguesa: Crase.⏎3. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: CONTEÚDO PROGRAMÁTICO / 1. Atualidades. |
| 106 | `1. Língua Portuguesa: Crase.⏎Observação: conforme o novo acordo.⏎2. Atualidades.⏎3. Informática: Redes.⏎4. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: Observação: conforme o novo acordo. / 2. Atualidades. |
| 107 | `1. Das inscrições.⏎2. Das provas: objetiva e discursiva.⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Das provas**: Objetiva e discursiva *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 1. Das inscrições. |
| 108 | `1. Conhecimentos Gerais⏎1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: 1. Conhecimentos Gerais / 2. Conhecimentos Específicos |
| 109 | `1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎Redes. Dados.⏎3. Informática: Word.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Conhecimentos Específicos**: Redes / Dados *(=)*<br>**Informática**: Word *(=)* |
| 110 | `MÓDULO I – FORMAÇÃO GERAL⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎MÓDULO II – FORMAÇÃO ESPECÍFICA⏎3. Direito Penal: Crime.⏎4. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: MÓDULO I – FORMAÇÃO GERAL / MÓDULO II – FORMAÇÃO ESPECÍFICA |
| 111 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎Para todos os cargos.⏎1. Língua Portuguesa: Vírgula.⏎2. Raciocínio Lógico: Conjuntos.⏎3. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / Para todos os cargos. |
| 112 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎1. Atualidades.⏎2. Raciocínio Lógico: Conjuntos.⏎3. Direito Penal: Crime.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / 1. Atualidades. |
| 113 | `Conteúdo Programático⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes. Dados.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Dados *(=)*<br>Fora: Conteúdo Programático |
| 114 | `Disciplinas:⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: Disciplinas: |
| 115 | `NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎NÍVEL SUPERIOR⏎Todos os cargos⏎1. Língua Portuguesa: Vírgula.⏎2. Raciocínio Lógico: Conjuntos.` | **Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Informática**: Redes *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / Todos os cargos |
| 116 | `Língua Portuguesa⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |
| 117 | `Conteúdo Programático⏎1. Informática: Redes.⏎2. Língua Portuguesa: Crase.` | **Conteúdo Programático**: Informática: Redes / Língua Portuguesa: Crase *(=)* |
| 118 | `Informática: 1 Redes.⏎Comunicação⏎1. Língua Portuguesa: Crase.⏎2. Redação: Coesão.` | **Informática**: Redes *(=)*<br>**Comunicação**: Língua Portuguesa: Crase / Redação: Coesão *(=)* |
| 119 | `1. Língua Portuguesa: Crase.⏎2. Direito Constitucional: direitos fundamentais, organização do Estado, Título⏎3 Municípios: competências.⏎3. Informática: Redes.⏎4. Ética: Valores.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Constitucional**: Direitos fundamentais, organização do Estado, Título 3 Municípios: competências *(=)*<br>**Informática**: Redes *(=)*<br>**Ética**: Valores *(=)* |
| 120 | `CONHECIMENTOS GERAIS⏎1 Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1 Direito Constitucional: direitos fundamentais, organização do Estado, Título⏎2 Municípios: competências.⏎2 Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Constitucional**: Direitos fundamentais, organização do Estado, Título 2 Municípios: competências *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: CONHECIMENTOS GERAIS / CONHECIMENTOS ESPECÍFICOS |
| 121 | `1. Língua Portuguesa: interpretação de textos, hierarquia das normas, constituição, decreto e lei⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Interpretação de textos, hierarquia das normas, constituição, decreto e lei *(=)*<br>**Informática**: Redes *(=)* |
| 122 | `1. Língua Portuguesa:⏎1. Português: variação.⏎2. Crase: uso.` | **Língua Portuguesa** (Base): Português: variação / Crase: uso *(=)* |
| 123 | `1. Conhecimentos Específicos⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 1. Conhecimentos Específicos |
| 124 | `1. Língua Portuguesa: itens abaixo.⏎1. Crase.⏎2. Conhecimentos básicos⏎3. Regência.⏎2. Informática: Redes.` | **Língua Portuguesa** (Base): Itens abaixo / Crase / Conhecimentos básicos / Regência *(=)*<br>**Informática**: Redes *(=)* |
| 125 | `1. Conhecimentos Básicos⏎1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.` | **Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: 1. Conhecimentos Básicos / 2. Conhecimentos Específicos |
| 126 | `1. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Conhecimentos Gerais⏎1. Língua Portuguesa: Crase.` | **Direito Penal**: Crime / Conhecimentos Gerais *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*<br>Fora: 1. Conhecimentos Específicos |
| 127 | `PORTUGUÊS⏎Sinais de pontuação⏎...: reticências; supressão.` | **Português** (Base): Sinais de pontuação / Reticências / Supressão *(=)* |
