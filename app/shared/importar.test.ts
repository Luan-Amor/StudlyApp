// Contrato da leitura (E08-REQ-02, 03 e 05 a 09): lê exemplos-de-edital.md como está, sem copiar os textos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chaveNome, lerEdital, LIMITE_CARACTERES, type EditalLido, type MateriaLida } from './importar.ts';

const DOC = readFileSync(
  new URL('../../_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md', import.meta.url),
  'utf8',
);
const [parteTrechos, parteCasos] = DOC.split('\n## Casos pequenos\n');

const contar = (l: EditalLido) => {
  const assuntos = l.materias.flatMap((m) => m.assuntos);
  return [l.materias.length, assuntos.length, assuntos.reduce((n, a) => n + a.topicos.length, 0)];
};
/** "(=)" diz que cada assunto tem um tópico só, de mesmo nome. */
const conferirMesmoNome = (m: MateriaLida) => {
  if (m.mesmoNome) for (const a of m.assuntos) assert.deepEqual(a.topicos, [a.nome]);
};

// Os 5 trechos --------------------------------------------------------------

const TRECHOS = parteTrechos.split(/^## (?=\d+\. )/m).slice(1);

const arvore = (l: EditalLido): string =>
  l.materias
    .map((m) => {
      conferirMesmoNome(m);
      const itens = m.assuntos.map((a) => [`  ${a.nome}`, ...(m.mesmoNome ? [] : a.topicos.map((t) => `    - ${t}`))].join('\n'));
      return [`${m.nome}${m.faixaBase ? ' (Base)' : ''}${m.mesmoNome ? ' (=)' : ''}`, ...itens].join('\n');
    })
    .join('\n');

test('E08-REQ-03: o documento tem 5 trechos e 127 casos', () => {
  assert.equal(TRECHOS.length, 5);
  assert.equal(CASOS.length, 127);
  assert.deepEqual(
    CASOS.map((c) => c.n),
    Array.from({ length: 127 }, (_, i) => i + 1),
  );
});

for (const trecho of TRECHOS) {
  const titulo = trecho.split('\n', 1)[0];
  test(`E08-REQ-02/03/06/07/08/12: trecho ${titulo}`, () => {
    const blocos = [...trecho.matchAll(/```text\n([\s\S]*?)\n```/g)].map((b) => b[1]);
    assert.equal(blocos.length, 3);
    const [texto, esperada, fora] = blocos;
    const r = lerEdital(texto);
    assert.equal(arvore(r), esperada);
    assert.equal(r.fora.join('\n'), fora);
    const c = /Árvore esperada: (\d+) matérias, (\d+) assuntos e (\d+) tópicos/.exec(trecho)!;
    assert.deepEqual(contar(r), c.slice(1).map(Number));
    // Colado do Windows, com as quebras em CRLF, dá o mesmo.
    assert.deepEqual(lerEdital(texto.replaceAll('\n', '\r\n')), r);
  });
}

// Os 127 casos -----------------------------------------------------------------

const CASOS = [...parteCasos.matchAll(/^\| (\d+) \| `(.*)` \| (.*) \|$/gm)].map(([, n, entrada, saida]) => ({ n: Number(n), entrada, saida }));

/** A saída no formato da tabela, com "Fora" só se houver. */
function comoNaTabela(l: EditalLido): string {
  const partes = l.materias.map((m) => {
    conferirMesmoNome(m);
    const itens = m.assuntos.map((a) => a.nome + (m.mesmoNome || !a.topicos.length ? '' : ` [${a.topicos.join(' · ')}]`));
    return `**${m.nome}**${m.faixaBase ? ' (Base)' : ''}: ${itens.join(' / ')}${m.mesmoNome ? ' *(=)*' : ''}`;
  });
  if (!partes.length) partes.push('nenhuma matéria: recusa');
  if (l.fora.length) partes.push(`Fora: ${l.fora.join(' / ')}`);
  return partes.join('<br>');
}

for (const c of CASOS) {
  test(`E08-REQ-02/03/06 a 09/12: caso ${c.n}`, () => {
    assert.equal(comoNaTabela(lerEdital(c.entrada.replaceAll('⏎', '\n'))), c.saida);
  });
}

// O que os exemplos não cobrem ---------------------------------------------------

/** [o que confere, entrada com ⏎, saída no formato da tabela]. */
function conferir(casos: [string, string, string][]) {
  for (const [nome, entrada, saida] of casos) {
    test(nome, () => assert.equal(comoNaTabela(lerEdital(entrada.replaceAll('⏎', '\n'))), saida));
  }
}
const REDES = '**Informática**: Redes *(=)*';

conferir([
  // 1. Limpeza
  ['D205-1: espaços repetidos, hífen invisível, espaço de largura zero e quebra de página', '  INFORMÁTICA:\u00a0 Re\u00add\u200bes   locais.\f  Planilhas. ', '**Informática**: Redes locais / Planilhas *(=)*'],
  ['D205-1: letra com acento separado dá o mesmo nome', 'INFORMA\u0301TICA: Redes.', REDES],
  ['D205-1: formas de número de página e linha sem letra nem número', 'INFORMÁTICA⏎- 12 -⏎12/40⏎Página 3 de 10⏎pág. 7⏎____⏎* * *⏎Redes.', REDES],
  ['D205-1: cabeçalho que se repete sempre ao lado de número de página sai', 'DIREITO CIVIL⏎Bens.⏎Tribunal X⏎1⏎Posse.⏎⏎2⏎⏎Tribunal X⏎Prazos.', '**Direito Civil**: Bens / Posse / Prazos *(=)*<br>Fora: Tribunal X'],
  ['D205-1: linha repetida que uma vez está longe do número é conteúdo', 'DIREITO CIVIL⏎Bens.⏎Prazos.⏎1⏎Posse.⏎Prazos.⏎Danos.', '**Direito Civil**: Bens / Prazos / Posse / Danos *(=)*'],
  ['D205-1: linha com "edital" ao lado do número, terminada em ponto, é conteúdo', 'DIREITO CIVIL⏎Bens.⏎Regras do edital.⏎7⏎Posse.', '**Direito Civil**: Bens / Regras do edital / Posse *(=)*'],
  ['D205-1: título partido em três linhas', 'NOÇÕES DE DIREITO,⏎ECONOMIA E⏎FINANÇAS: Juros.', '**Noções de Direito, Economia e Finanças**: Juros *(=)*'],
  ['D205-1: título partido em que só a segunda linha mostra', 'DIREITO CIVIL⏎E EMPRESARIAL⏎Bens.', '**Direito Civil e Empresarial**: Bens *(=)*'],
  ['D205-1: título partido no hífen', 'RACIOCÍNIO LÓGICO-⏎MATEMÁTICO: Conjuntos.', '**Raciocínio Lógico-Matemático** (Base): Conjuntos *(=)*'],
  ['D205-1: a linha seguinte em minúsculas não completa o título', 'LEGISLAÇÃO –⏎SUS e suas normas. Leis.', '**Legislação**: SUS e suas normas / Leis *(=)*'],
  ['D205-1: título com o parêntese partido em minúsculas', 'MATEMÁTICA (apenas para os cargos de⏎analista e técnico): 1 Juros. 2 Razão.', '**Matemática**: Juros / Razão *(=)*'],
  ['D205-1: parêntese do título que cita cargo com número no começo da linha', 'MATEMÁTICA (CARGOS 1: ANALISTA,⏎2: MÉDICO,⏎3: DENTISTA E⏎4: ENFERMEIRO E⏎7: CONTADOR): 1 Juros.', '**Matemática**: Juros *(=)*<br>Fora: 2: MÉDICO, / 3: DENTISTA E / 4: ENFERMEIRO E'],

  // 1. Limpeza que não apaga conteúdo em silêncio (D222)
  ['D222: conta depois de linha terminada em dois-pontos, com "2.", "3)" e níveis', 'Informática:⏎1⏎Redes⏎1.1⏎LAN⏎2.⏎Planilhas⏎3)⏎Bancos', '**Informática**: Redes [LAN] / Planilhas / Bancos'],
  ['D222: a conta começa por número sem forma de número de página', 'DIREITO⏎Parte geral⏎1.⏎Atos⏎2⏎Penas', '**Direito**: Parte geral / Atos / Penas *(=)*'],
  ['D222: "1" sem linha em maiúsculas nem dois-pontos acima não começa a conta', 'DIREITO⏎Atos.⏎1⏎Penas.⏎2⏎Danos.', '**Direito**: Atos / Penas / Danos *(=)*'],
  ['D222: a conta vai até 10 linhas abaixo do número anterior', `DIREITO⏎1⏎${'Atos⏎'.repeat(9)}2⏎Penas`, `**Direito**: ${Array(9).fill('Atos').join(' ')} / Penas *(=)*`],
  ['D222: …e não 11', `DIREITO⏎1⏎Atos.⏎${'Bens.⏎'.repeat(9)}2⏎Penas.`, '**Direito**: Atos / Bens / Penas *(=)*'],
  ['D222: a conta não pula número', 'DIREITO⏎1⏎Atos.⏎3⏎Penas.', '**Direito**: Atos / Penas *(=)*'],
  ['D222: item entre aspas e entre parênteses continua a conta', 'DIREITO⏎1⏎“Habeas corpus”⏎2⏎(Novo) Júri⏎3⏎Fim', '**Direito**: “Habeas corpus” / (Novo) Júri / Fim *(=)*'],
  ['D222: o número acima de um título é de página, e a matéria nova recomeça a conta', 'DIREITO⏎1⏎Atos⏎2⏎Penas⏎3⏎INFORMÁTICA⏎1⏎Redes⏎2⏎Dados', '**Direito**: Atos / Penas *(=)*<br>**Informática**: Redes / Dados *(=)*'],
  ['D222: "- 2 -", "2/40" e "Página 2" nunca são item', 'DIREITO⏎1⏎Atos.⏎- 2 -⏎Penas.⏎2/40⏎Danos.⏎Página 2⏎Bens.', '**Direito**: Atos / Penas / Danos / Bens *(=)*'],
  ['D222: linha com "edital" que começa em minúscula é conteúdo, mesmo com número', 'DIREITO⏎Bens.⏎regras do edital 5⏎7⏎Posse.', '**Direito**: Bens. regras do edital 5 / Posse *(=)*'],
  ['D222: linha com "edital" terminada em preposição, traço ou dois-pontos é conteúdo', 'DIREITO⏎Bens.⏎Edital 1 de⏎7⏎Abril.⏎Edital 2:⏎8⏎Prazos.', '**Direito**: Bens / Edital 1 de Abril / Edital 2: Prazos *(=)*'],
  ['D222: linha com "edital" em maiúsculas ou com número é cabeçalho, uma vez cada texto', 'DIREITO⏎Bens.⏎EDITAL DE ABERTURA⏎7⏎Posse.⏎Edital 5⏎8⏎Danos.⏎EDITAL DE ABERTURA⏎9⏎Penas.', '**Direito**: Bens / Posse / Danos / Penas *(=)*<br>Fora: EDITAL DE ABERTURA / Edital 5'],
  ['D222: o cabeçalho aparece no lugar dele, entre as outras partes de fora', 'ANEXO I⏎EDITAL Nº 1⏎1⏎Leia.⏎INFORMÁTICA: Redes.', `${REDES}<br>Fora: ANEXO I / EDITAL Nº 1 / Leia.`],

  ['D222: número que não continua a conta é ignorado, e ela segue; um novo "1." recomeça', 'INFORMÁTICA⏎1⏎Redes⏎7.⏎Dados⏎2⏎Planilhas⏎REDAÇÃO⏎1.⏎Atos.⏎2⏎Penas.⏎1.⏎Danos.⏎2⏎Júri.', '**Informática**: Redes 7. Dados / Planilhas *(=)*<br>**Redação**: Atos / Penas / Danos / Júri *(=)*'],
  ['D222: linha com "edital" terminada em traço é conteúdo', 'DIREITO⏎Bens.⏎Edital 3 –⏎9⏎Multas.', '**Direito**: Bens / Edital 3 – Multas *(=)*'],
  ['D222: número de item repetido ao lado do de página não é cabeçalho', 'DIREITO⏎1⏎Atos⏎7⏎2⏎Penas⏎INFORMÁTICA⏎1⏎Redes⏎8⏎2⏎Dados', '**Direito**: Atos / Penas *(=)*<br>**Informática**: Redes / Dados *(=)*'],
  ['D222: cabeçalho de edital não começa a conta', 'DIREITO CIVIL⏎Bens.⏎EDITAL Nº 5⏎1⏎Posse.⏎EDITAL Nº 5⏎2⏎Danos.', '**Direito Civil**: Bens / Posse / Danos *(=)*<br>Fora: EDITAL Nº 5'],
  ['D222: número de página que segue a conta da matéria anterior não vira assunto', 'DIREITO⏎1⏎Atos.⏎2⏎Penas.⏎INFORMÁTICA: Redes.⏎3⏎Planilhas.', '**Direito**: Atos / Penas *(=)*<br>**Informática**: Redes / Planilhas *(=)*'],
  ['D222: número de página acima de título em minúsculas com a conta na linha de baixo', 'Informática:⏎1⏎Redes⏎2⏎Dados⏎3⏎Redação:⏎1⏎Coesão⏎2⏎Estilo', '**Informática**: Redes / Dados *(=)*<br>**Redação**: Coesão / Estilo *(=)*'],
  ['D222: item terminado em dois-pontos continua a conta', 'INFORMÁTICA⏎1⏎Redes⏎2⏎Crimes:⏎a) furto⏎b) roubo⏎3⏎Penas', '**Informática**: Redes / Crimes [Furto · Roubo] / Penas'],
  ['D222: número sozinho na linha é item mesmo depois de "lei"', 'DIREITO⏎1⏎Conceito de lei⏎2⏎Decreto⏎3⏎Fim', '**Direito**: Conceito de lei / Decreto / Fim *(=)*'],
  ['D222: "Nome: …" depois do número sozinho na linha é item', 'Informática:⏎1⏎Redes⏎2⏎Planilhas: fórmulas⏎3⏎Dados', '**Informática**: Redes / Planilhas: fórmulas / Dados *(=)*'],
  ['D222: conta em linhas separadas depois de "CONHECIMENTOS GERAIS"', 'CONHECIMENTOS GERAIS⏎1⏎Políticas públicas⏎1.1⏎Conceitos⏎2⏎Ética', '**Conhecimentos Gerais**: Políticas públicas [Conceitos] / Ética'],
  ['D222: conta em linhas separadas depois de título em minúsculas', 'Língua Portuguesa⏎1.⏎Crase⏎2.⏎Pontuação', '**Língua Portuguesa** (Base): Crase / Pontuação *(=)*'],
  ['D222: …e depois de título comprido com dois-pontos', 'GESTÃO PÚBLICA: RISCOS, INOVAÇÃO, PARTICIPAÇÃO SOCIAL, LOGÍSTICA E OUTROS⏎1⏎Processo⏎2⏎Controle', '**Gestão Pública**: RISCOS, INOVAÇÃO, PARTICIPAÇÃO SOCIAL, LOGÍSTICA E OUTROS / Processo / Controle *(=)*'],

  // 2. Matéria
  ['D205-2: maiúsculas seguidas de 1, com os itens também em maiúsculas', 'LÍNGUA PORTUGUESA 1 CRASE. 2 PONTUAÇÃO.⏎INFORMÁTICA 1 REDES. 2 DADOS.', '**Língua Portuguesa** (Base): CRASE / PONTUAÇÃO *(=)*<br>**Informática**: REDES / DADOS *(=)*'],
  ['D205-2: em maiúsculas, o 1 seguido de traço é do título', 'PARTE 1 – ESTRUTURA TEXTUAL⏎Coesão.', '**Parte 1 – Estrutura Textual**: Coesão *(=)*'],
  ['D205-2/3: "CONHECIMENTOS ESPECÍFICOS 1 …" sem dois-pontos', 'REDAÇÃO: Coesão.⏎CONHECIMENTOS ESPECÍFICOS 1 Redes. 2 Dados.⏎3 Bancos.', '**Redação**: Coesão *(=)*<br>**Conhecimentos Específicos**: Redes / Dados / Bancos *(=)*'],
  ['D205-2: resto comprido do título em minúsculas acaba na linha se a conta começa na outra', 'DIREITO PENAL: Parte geral e parte especial do Código Penal brasileiro⏎1 Crime. 2 Pena.', '**Direito Penal**: Parte geral e parte especial do Código Penal brasileiro / Crime / Pena *(=)*'],
  ['D205-2: linha que fecha um parêntese aberto duas linhas acima não é matéria', 'DIREITO⏎Regras (ver a lei⏎sobre prazos⏎CÓDIGO CIVIL)⏎Danos.', '**Direito**: Regras (ver a lei sobre prazos CÓDIGO CIVIL) / Danos *(=)*'],
  ['D205-5: "a)" antes de maiúsculas é marcador', 'DIREITO⏎Atos⏎a) ATOS NULOS⏎b) ATOS ANULÁVEIS⏎Penas', '**Direito**: Atos [ATOS NULOS · ATOS ANULÁVEIS] / Penas'],
  ['D205-5: romano com dois-pontos é marcador, se a primeira matéria não veio com romano', 'Direito: Atos.⏎I - Crime: conceito.⏎II - Pena: tipos.', '**Direito**: Atos [Crime: conceito · Pena: tipos]'],
  ['D205-2: número de 3 algarismos e menos de 5 letras não são matéria', 'INFORMÁTICA⏎NBR ISO/IEC 27005⏎SUS⏎Redes', '**Informática**: NBR ISO/IEC 27005 / SUS / Redes *(=)*'],
  ['D205-2: número no começo é ignorado, e maiúsculas seguidas de 1, 1. e 1)', '1. INFORMÁTICA 1 Redes.⏎REDAÇÃO 1. Coesão.⏎MATEMÁTICA 1) Juros.', `${REDES}<br>**Redação**: Coesão *(=)*<br>**Matemática**: Juros *(=)*`],
  ['D205-2: o "1" de dentro do parêntese não começa o conteúdo', 'INFORMÁTICA (PARTE 1 GERAL) 1 Redes.', '**Informática (PARTE 1 GERAL)**: Redes *(=)*'],
  ['D205-2: título em maiúsculas terminado em ponto', 'DIREITO CIVIL.⏎Bens.⏎INFORMÁTICA.⏎Redes.', `**Direito Civil**: Bens *(=)*<br>${REDES}`],
  ['D205-2: linha que continua a anterior nunca é matéria', 'DIREITO CIVIL⏎Bens, conforme a⏎CONSTITUIÇÃO FEDERAL⏎Posse,⏎USUCAPIÃO: prazos. Regras (ver⏎CÓDIGO CIVIL). Danos.', '**Direito Civil**: Bens, conforme a CONSTITUIÇÃO FEDERAL / Posse, USUCAPIÃO: prazos / Regras (ver CÓDIGO CIVIL) / Danos *(=)*'],
  ['D205-2: "Nome:" em minúsculas depois de título, de linha curta e de frase', 'Informática: Redes.⏎Redação: Coesão⏎Matemática: Juros.', `${REDES}<br>**Redação**: Coesão *(=)*<br>**Matemática**: Juros *(=)*`],
  ['D205-2: "Nome:" com número, vírgula ou ponto no nome não é matéria', 'Informática: Redes.⏎Lei 8.112: prazos.⏎Email, agenda: uso.⏎Art. quinto: regras.', '**Informática**: Redes / Lei 8.112: prazos / Email, agenda: uso / Art. quinto: regras *(=)*'],
  ['D205-2: "Nome:" com mais de 80 caracteres não é matéria', `Informática: Redes.⏎${'Uso de sistemas '.repeat(6).trim()}: tipos.`, `**Informática**: Redes / ${'Uso de sistemas '.repeat(6).trim()}: tipos *(=)*`],
  ['D205-2: se a primeira veio com "Nome: 1", as outras também precisam do 1', 'Informática: 1. Redes.⏎Planilhas: fórmulas. 2. Dados.⏎Redação: 1. Coesão.', '**Informática**: Redes. Planilhas: fórmulas / Dados *(=)*<br>**Redação**: Coesão *(=)*'],
  ['D205-2: …salvo logo depois de um título de seção', 'Informática: 1. Redes.⏎CONHECIMENTOS BÁSICOS⏎Redação: Coesão.', `${REDES}<br>**Redação**: Coesão *(=)*<br>Fora: CONHECIMENTOS BÁSICOS`],
  ['D205-2: linha sozinha em minúsculas seguida de 1', 'Direito Civil⏎1) Bens⏎2) Posse⏎Informática⏎1) Redes', `**Direito Civil**: Bens / Posse *(=)*<br>${REDES}`],
  ['D205-2: com a primeira em maiúsculas, nada em minúsculas é matéria', 'DIREITO CIVIL: Bens.⏎Informática⏎1 Redes.', '**Direito Civil**: Bens / Informática / Redes *(=)*'],
  ['D205-2: também se a primeira é "CONHECIMENTOS GERAIS" com o conteúdo direto', 'CONHECIMENTOS GERAIS⏎1 Bens.⏎Posse: prazos; danos.', '**Conhecimentos Gerais**: Bens. Posse: prazos; danos *(=)*'],
  ['D205-2: endereço de internet não faz "Nome:"', 'Informática: Redes.⏎Manual em https://exemplo.org/a.⏎Dados.', '**Informática**: Redes / Manual em https://exemplo.org/a / Dados *(=)*'],
  ['D205-2: tudo em maiúsculas com dois-pontos, sem ponto no fim', 'INFORMÁTICA: REDES⏎REDAÇÃO: COESÃO', '**Informática**: REDES *(=)*<br>**Redação**: COESÃO *(=)*'],
  ['D205-2: …e com os itens nas linhas seguintes', 'DIREITO PENAL: PARTE GERAL⏎1 Crime. 2 Pena.', '**Direito Penal**: PARTE GERAL / Crime / Pena *(=)*'],
  ['D205-2: …também se o resto passa de 50 caracteres', 'GESTÃO PÚBLICA: RISCOS, INOVAÇÃO, PARTICIPAÇÃO SOCIAL, LOGÍSTICA⏎E PATRIMÔNIO⏎1 Processo. 1.1 Etapas. 2 Controle.', '**Gestão Pública**: RISCOS, INOVAÇÃO, PARTICIPAÇÃO SOCIAL, LOGÍSTICA E PATRIMÔNIO / Processo [Etapas] / Controle'],
  ['D205-2: romano antes do título de seção', 'I – CONHECIMENTOS GERAIS⏎Língua Portuguesa: Crase; Vírgula.⏎Direito: Atos; Penas.', '**Língua Portuguesa** (Base): Crase / Vírgula *(=)*<br>**Direito**: Atos / Penas *(=)*<br>Fora: I – CONHECIMENTOS GERAIS'],
  ['D205-2: …e em minúsculas', 'I - Conhecimentos gerais⏎Língua Portuguesa: Crase.', '**Língua Portuguesa** (Base): Crase *(=)*<br>Fora: I - Conhecimentos gerais'],
  ['D205-2: romano antes da matéria em maiúsculas sai do nome', 'I – LÍNGUA PORTUGUESA⏎Crase.⏎II. INFORMÁTICA: Redes.⏎IV) REDAÇÃO E⏎ESTILO⏎Coesão.⏎IX - DIREITO CIVIL 1 Bens.', `**Língua Portuguesa** (Base): Crase *(=)*<br>${REDES}<br>**Redação e Estilo**: Coesão *(=)*<br>**Direito Civil**: Bens *(=)*`],
  ['D205-2: romano antes da matéria em minúsculas', 'I - Língua Portuguesa: Crase.⏎II - Informática: Redes.', `**Língua Portuguesa** (Base): Crase *(=)*<br>${REDES}`],
  ['D205-2/5: romano em linha de conteúdo é marcador', 'DIREITO⏎Atos⏎I - Crase⏎II - Cargos públicos⏎III - Conhecimentos básicos de planilhas⏎Penas', '**Direito**: Atos [Crase · Cargos públicos · Conhecimentos básicos de planilhas] / Penas'],
  ['D205-2: um título com romano não completa o de cima', 'CONHECIMENTOS GERAIS –⏎I – INFORMÁTICA⏎Redes.', `${REDES}<br>Fora: CONHECIMENTOS GERAIS –`],
  ['D205-5: item com marcador não vira matéria', 'Informática: Redes.⏎• Planilhas: fórmulas; gráficos.⏎Dados.', '**Informática**: Redes [Planilhas: fórmulas; gráficos] / Dados'],

  // 3. Seções
  ['D205-3: títulos que não são matéria', 'ANEXO II⏎MÓDULO I⏎BLOCO 2⏎NÍVEL MÉDIO⏎ENSINO SUPERIOR⏎PARA TODOS OS CARGOS⏎OBJETOS DE AVALIAÇÃO⏎PROVA OBJETIVA⏎DISCIPLINAS⏎PROGRAMA⏎EMPREGO: MÉDICO⏎INFORMÁTICA⏎Redes', `${REDES}<br>Fora: ANEXO II / MÓDULO I / BLOCO 2 / NÍVEL MÉDIO / ENSINO SUPERIOR / PARA TODOS OS CARGOS / OBJETOS DE AVALIAÇÃO / PROVA OBJETIVA / DISCIPLINAS / PROGRAMA / EMPREGO: MÉDICO`],
  ['D205-3: Conhecimentos, Anexo, Módulo, Bloco e Cargo também em minúsculas', 'Anexo II⏎Módulo I – Básico⏎Conhecimentos básicos⏎Bloco 1⏎Cargo 1: Médico⏎INFORMÁTICA⏎Redes', `${REDES}<br>Fora: Anexo II / Módulo I – Básico / Conhecimentos básicos / Bloco 1 / Cargo 1: Médico`],
  ['D205-3: só a lista é seção', 'CONHECIMENTOS DO DISTRITO FEDERAL: 1 História.⏎PROGRAMAS DE SAÚDE: 1 Vacinas.⏎AUDITORIA: 1 Papéis.', '**Conhecimentos do Distrito Federal**: História *(=)*<br>**Programas de Saúde**: Vacinas *(=)*<br>**Auditoria**: Papéis *(=)*'],
  ['D205-3: "Conhecimentos específicos" vira matéria com o conteúdo na mesma linha', 'CONHECIMENTOS ESPECÍFICOS: Redes. Dados.', '**Conhecimentos Específicos**: Redes / Dados *(=)*'],
  ['D205-3: …ou depois de já haver outra matéria', 'REDAÇÃO: Coesão.⏎CONHECIMENTOS ESPECÍFICOS⏎Redes. Dados.', '**Redação**: Coesão *(=)*<br>**Conhecimentos Específicos**: Redes / Dados *(=)*'],
  ['D205-3: …mas não com texto solto e nenhuma matéria antes', 'CONHECIMENTOS GERAIS⏎Texto solto.⏎INFORMÁTICA: Redes.', `${REDES}<br>Fora: CONHECIMENTOS GERAIS / Texto solto.`],
  ['D205-3: título de cargo vira matéria só depois de haver outra', 'MÉDICO⏎CARGO 1: MÉDICO⏎1 Anatomia.⏎REDAÇÃO: Coesão.⏎CARGO 2: ENFERMEIRO⏎1 Curativos.', '**Redação**: Coesão *(=)*<br>**Cargo 2: Enfermeiro**: Curativos *(=)*<br>Fora: MÉDICO / CARGO 1: MÉDICO / 1 Anatomia.'],
  ['D205-3: item numerado que começa por "Conhecimentos básicos" é item', 'INFORMÁTICA⏎1. Redes⏎2. Conhecimentos básicos de planilhas⏎3. Dados', '**Informática**: Redes / Conhecimentos básicos de planilhas / Dados *(=)*'],

  // 4. Numeração
  ['D205-4: formas de número', 'DIREITO: 1 - Atos. 1.1 - Forma. 1.2. Prazo. 1.3) Fim. 2) Penas. 3. “Habeas corpus”. 4 (Novo) Júri.', '**Direito**: Atos [Forma · Prazo · Fim] / Penas / “Habeas corpus” / (Novo) Júri'],
  ['D205-4: antes de minúscula o número fica no nome', 'DIREITO: 1 Prazos de 1 ano e de 2 anos. 2 penas. 2 Danos.', '**Direito**: Prazos de 1 ano e de 2 anos. 2 penas / Danos *(=)*'],
  ['D205-4: pular um número só depois de pontuação', 'DIREITO: 1 Atos 3 Penas. 2 Danos; 4 Júri: 6 Fim.', '**Direito**: Atos 3 Penas / Danos / Júri / Fim *(=)*'],
  ['D205-4: pular dois números não é aceito', 'DIREITO: 1 Atos. 1.1 Forma. 1.4 Prazo. 4 Penas. 2 Danos.', '**Direito**: Atos [Forma. 1.4 Prazo. 4 Penas] / Danos'],
  ['D205-4: um novo 1 depois de pontuação recomeça a conta', 'DIREITO: 1 Atos. 2 Penas. 1 Danos. 2 Júri.', '**Direito**: Atos / Penas / Danos / Júri *(=)*'],
  ['D205-4: …e sem pontuação, não', 'DIREITO: 1 Atos. 2 Grupo 1 Penal. 3 Danos.', '**Direito**: Atos / Grupo 1 Penal / Danos *(=)*'],
  [
    'D205-4: depois de palavra de lei, artigo ou intervalo o número não é item',
    'DIREITO: 1 Lei 2 Alfa. 2 Decreto 3 Beta. 3 Art. 4 Gama. 4 Súmula 5 Delta. 5 Itens A a 6 Zeta. 6 Anexo 7 Eta. 7 Seção 8 Teta. 8 Fim.',
    '**Direito**: Lei 2 Alfa / Decreto 3 Beta / Art. 4 Gama / Súmula 5 Delta / Itens A a 6 Zeta / Anexo 7 Eta / Seção 8 Teta / Fim *(=)*',
  ],
  ['D205-4: número de lei antes do ponto não esconde o item seguinte', 'DIREITO: 1 Atos. 2 Constituição, art. 225. 3 Penas. 4 ISO 17.025. 5 Danos.', '**Direito**: Atos / Constituição, art. 225 / Penas / ISO 17.025 / Danos *(=)*'],
  ['D205-4: número por extenso entre parênteses não é item', 'DIREITO: 1 Atos. 2 Recurso em 3 (três) dias. 3 Penas.', '**Direito**: Atos / Recurso em 3 (três) dias / Penas *(=)*'],
  ['D205-4: mais de 99 assuntos', `DIREITO: ${Array.from({ length: 101 }, (_, i) => `${i + 1} Item${'x'.repeat(i)}.`).join(' ')}`, `**Direito**: ${Array.from({ length: 101 }, (_, i) => `Item${'x'.repeat(i)}`).join(' / ')} *(=)*`],
  ['D205-4: número sozinho na linha, como em PDF de duas colunas', 'DIREITO⏎1.⏎Atos⏎1.1.⏎Forma⏎2.⏎Penas', '**Direito**: Atos [Forma] / Penas'],
  ['D205-4: o texto do item vai inteiro, com pontuação no meio', 'DIREITO: 1 Crime: conceito; tipos. Tentativa. 2 Penas.', '**Direito**: Crime: conceito; tipos. Tentativa / Penas *(=)*'],

  // 5. Sem numeração
  ['D205-5: o ponto de abreviação e o de dentro de parênteses não encerram', 'DIREITO: Lei n. 8.112, art. 5 e inc. II. Atos (forma. Prazo; fim). Penas.', '**Direito**: Lei n. 8.112, art. 5 e inc. II / Atos (forma. Prazo; fim) / Penas *(=)*'],
  ['D205-5: ponto e vírgula sem "Nome:" separa assuntos', 'DIREITO: atos; penas; danos.', '**Direito**: Atos / Penas / Danos *(=)*'],
  ['D205-5: linha com mais de 50 caracteres e sem pontuação continua na seguinte', 'DIREITO⏎Responsabilidade civil do Estado por atos dos agentes⏎Públicos⏎Danos', '**Direito**: Responsabilidade civil do Estado por atos dos agentes Públicos / Danos *(=)*'],
  ['D205-5: marcadores -, –, *, a) e I -', 'DIREITO⏎Atos⏎- Forma⏎– Prazo⏎* Fim⏎a) Vício⏎I - Nulidade⏎Penas', '**Direito**: Atos [Forma · Prazo · Fim · Vício · Nulidade] / Penas'],
  ['D205-5: item com marcador terminado em ponto não engole o assunto seguinte', 'DIREITO⏎Atos.⏎• Forma.⏎• Prazo, conforme a Lei n.⏎9.784.⏎Penas.⏎• Multa.', '**Direito**: Atos [Forma · Prazo, conforme a Lei n. 9.784] / Penas [Multa]'],
  ['D205-5: no meio do parágrafo, só • separa', 'DIREITO: Atos • Forma • Prazo a) curto - b) longo', '**Direito**: Atos [Forma · Prazo a) curto - b) longo]'],
  ['D205-4/5: marcador dentro de item numerado é tópico dele', 'DIREITO⏎1 Atos⏎a) forma⏎b) prazo⏎2 Penas', '**Direito**: Atos [Forma · Prazo] / Penas'],
  ['D205-6: hífen seguido de maiúscula fica', 'DIREITO: Pré-⏎Sal. Franco-⏎atirador.', '**Direito**: Pré- Sal / Francoatirador *(=)*'],

  // 7. Fora (D216)
  ['D216: observação acaba na linha vazia, e o que vem depois é da matéria', 'INFORMÁTICA: Redes.⏎Obs.: vale a versão⏎nova.⏎⏎Planilhas.', '**Informática**: Redes / Planilhas *(=)*<br>Fora: Obs.: vale a versão / nova.'],
  ['D216: Nota e Atenção, entre o título e o conteúdo; a quebra de página não encerra', 'INFORMÁTICA⏎Nota: leia⏎⏎12⏎⏎tudo.⏎ATENÇÃO: já.⏎⏎Redes.', `${REDES}<br>Fora: Nota: leia / tudo. / ATENÇÃO: já.`],
  ['D216: parêntese com texto depois dele é conteúdo', 'DIREITO⏎(Parte geral) Atos.⏎Penas.', '**Direito**: (Parte geral) Atos / Penas *(=)*'],
  ['D216: parêntese que não fecha é conteúdo', 'DIREITO⏎(Parte geral⏎Atos.⏎a) Penas.', '**Direito**: (Parte geral Atos [Penas]'],
  ['D216: dois parênteses seguidos e um de seção', 'NÍVEL MÉDIO⏎(todos)⏎INFORMÁTICA⏎(Analista)⏎(Médico).⏎Redes.', `${REDES}<br>Fora: NÍVEL MÉDIO / (todos) / (Analista) / (Médico).`],
  ['D216: parêntese no meio do conteúdo é conteúdo', 'DIREITO⏎Atos.⏎(Parte geral)⏎Penas.', '**Direito**: Atos / (Parte geral) / Penas *(=)*'],
  ['D216: linha do título que só tem o parêntese retirado aparece', 'INFORMÁTICA (CARGOS DE⏎NÍVEL SUPERIOR)⏎Redes.', `${REDES}<br>Fora: NÍVEL SUPERIOR)`],
  ['D216: matéria repetida que não deu nada fica de fora; a que se juntou, não', 'INFORMÁTICA: Redes.⏎INFORMÁTICA: .⏎INFORMÁTICA: redes.', `${REDES}<br>Fora: INFORMÁTICA: .`],
  ['D216: linhas iguais aparecem cada uma no seu lugar, com a limpeza da linha', 'ANEXO  I⏎Leia.⏎ANEXO  I⏎INFORMÁTICA: Redes.', `${REDES}<br>Fora: ANEXO I / Leia. / ANEXO I`],

  // D202 e D206: iguais e tópico de mesmo nome
  ['D202: assunto e tópico repetidos se juntam, com a grafia do primeiro', 'DIREITO: 1 Atos. 1.1 Forma. 1.2 FORMA. 2 Penas. 3 ÁTOS! 3.1 Prazo.', '**Direito**: Atos [Forma · Prazo] / Penas'],
  ['D202: "Lei 8.112/90" e "Lei nº 8.112/1990" são diferentes', 'DIREITO: Lei 8.112/90; Lei nº 8.112/1990.', '**Direito**: Lei 8.112/90 / Lei nº 8.112/1990 *(=)*'],
  ['D206: a conta é da matéria inteira, depois de juntar as repetidas', 'DIREITO: Atos.⏎INFORMÁTICA: Redes.⏎DIREITO: Penas: multa; prisão.', `**Direito**: Atos / Penas [Multa · Prisão]<br>${REDES}`],

  // D208: Base
  ['D208: Base só com o nome em palavras inteiras', 'PORTUGUÊS PARA TODOS: Crase.⏎PORTUGUESES ILUSTRES: Camões.⏎MATEMÁTICA: Juros.⏎LÍNGUA INGLESA: Verbos.⏎RACIOCINIO LOGICO: Conjuntos.', '**Português para Todos** (Base): Crase *(=)*<br>**Portugueses Ilustres**: Camões *(=)*<br>**Matemática**: Juros *(=)*<br>**Língua Inglesa**: Verbos *(=)*<br>**Raciocinio Logico** (Base): Conjuntos *(=)*'],

  // D214: nomes
  ['D214: siglas, romanos, ligações e LEI e USO', 'DIREITO CIVIL VIII E USO DO SUS NA LEI DE TI: Bens.', '**Direito Civil VIII e Uso do SUS na Lei de TI**: Bens *(=)*'],
  ['D223: a lista de palavras curtas, e a palavra com acento, til ou cedilha', 'ATO, BEM, COR, LEI, LUZ, MAR, RIO, SER, SOL, SOM, SUL, USO, VIA, SÃO, GÁS, REI, OAB E TI: Bens.', '**Ato, Bem, Cor, Lei, Luz, Mar, Rio, Ser, Sol, Som, Sul, Uso, Via, São, Gás, REI, OAB e TI**: Bens *(=)*'],
  ['D223: letra de ordem antes de pontuação e no fim; no meio, é artigo ou "e"', 'DIREITO DO GRUPO A, CLASSE E; NÍVEL O: Bens.⏎REDAÇÃO DO CARGO A ANALISTA: Coesão.⏎REDAÇÃO E ARTE A: Cores.', '**Direito do Grupo A, Classe E; Nível O**: Bens *(=)*<br>**Redação do Cargo a Analista**: Coesão *(=)*<br>**Redação e Arte a**: Cores *(=)*'],
  ['D223: letra de ordem no fim da linha não junta o título de baixo; "e" e "a" comuns, sim', 'PARTE E⏎DIREITO PENAL: Crime.⏎REDAÇÃO E⏎ESTILO: Coesão.', '**Direito Penal**: Crime *(=)*<br>**Redação e Estilo**: Coesão *(=)*<br>Fora: PARTE E'],
  ['D223: letra de ordem depois das outras palavras da lista, no fim da linha', 'ANEXO A⏎DIREITO PENAL: Crime.⏎MÓDULO A⏎DIREITO CIVIL: Bens.⏎BLOCO A⏎INFORMÁTICA: Redes.⏎EMPREGO A⏎REDAÇÃO: Coesão.', '**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>**Informática**: Redes *(=)*<br>**Redação**: Coesão *(=)*<br>Fora: ANEXO A / MÓDULO A / BLOCO A / EMPREGO A'],
  ['D223: letra de ordem no fim de um item', 'DIREITO⏎Atribuições do cargo A⏎Penas', '**Direito**: Atribuições do cargo A / Penas *(=)*'],
  ['D214: ligação no começo do nome', 'DAS PENAS: Multa.', '**Das Penas**: Multa *(=)*'],
  ['D214: só sai o parêntese de cargo, nível ou especialidade', 'DIREITO (NÍVEL SUPERIOR) PENAL (PARTE Geral): Bens.⏎REDAÇÃO (NÍVEIS I E II): Coesão.', '**Direito Penal (PARTE Geral)**: Bens *(=)*<br>**Redação**: Coesão *(=)*'],
  ['D214: matéria em minúsculas e assunto em maiúsculas mantêm a grafia', 'Direito das coisas: BPM; sgbd.', '**Direito das coisas**: BPM / Sgbd *(=)*'],
]);

test('E08-REQ-08: a pontuação do fim sai nos três níveis', () => {
  assert.deepEqual(lerEdital('DIREITO.: 1 Atos.; 1.1 Forma:, 2 Penas;.').materias, [
    { nome: 'Direito', faixaBase: false, mesmoNome: false, assuntos: [{ nome: 'Atos', topicos: ['Forma'] }, { nome: 'Penas', topicos: [] }] },
  ]);
});

test('D202: comparação de nomes', () => {
  assert.equal(chaveNome('LÍNGUA  PORTUGUESA'), chaveNome('Língua portuguesa.'));
  assert.notEqual(chaveNome('Português'), chaveNome('Língua Portuguesa'));
  assert.equal(chaveNome(' – Atos: (forma)'), 'atos forma');
  assert.equal(chaveNome('…'), '');
});

test('E08-REQ-09: "+" e "#" colados à direita de uma letra, sem letra depois, fazem parte do nome (D229)', () => {
  const pares: [string, string, boolean][] = [
    ['C', 'C++', false],
    ['C', 'C#', false],
    ['C++', 'C#', false],
    ['F', 'F#', false],
    ['C++11', 'C11', false],
    ['Notepad', 'Notepad++', false],
    ['C++ e C#', 'C e C', false],
    ['C++11', 'C++ 11', true],
    ['C++.', 'c++', true],
    ['C++/C#', 'C++, C#', true],
    ['C ++', 'C', true],
    ['Word+Excel', 'Word Excel', true],
    ['TI + redes', 'TI redes', true],
    ['+C', 'C', true],
    ['1+2', '1 2', true],
  ];
  for (const [a, b, iguais] of pares) assert.equal(chaveNome(a) === chaveNome(b), iguais, `${a} e ${b}`);
  assert.equal(chaveNome('Linguagem C++.'), 'linguagem c++');
});

// Cabeçalho de várias linhas (D230) -------------------------------------------------

/** Três páginas (ou `paginas`), com as linhas do cabeçalho acima ou abaixo do número. */
const comCabecalho = (cabecalho: string[], onde: 'acima' | 'abaixo', paginas = 3): string =>
  [
    'DIREITO CIVIL',
    'Bens.',
    ...Array.from({ length: paginas }, (_, i) => (onde === 'acima' ? [...cabecalho, `${11 + i}`] : [`${11 + i}`, ...cabecalho]).concat(['Posse.', 'Danos.', 'Júri.'][i])).flat(),
  ].join('⏎');
const QUATRO = ['Prefeitura de X', 'Secretaria Y', 'Banca Z', 'Concurso W'];
const ITENS = 'Posse / Danos / Júri *(=)*';

conferir([
  ...([2, 3, 4] as const).flatMap((n) =>
    (['acima', 'abaixo'] as const).map((onde): [string, string, string] => [
      `E08-REQ-02/12: cabeçalho de ${n} linhas ${onde} do número sai inteiro, cada linha uma vez em "Fora" (D230)`,
      comCabecalho(QUATRO.slice(0, n), onde),
      `**Direito Civil**: Bens / ${ITENS}<br>Fora: ${QUATRO.slice(0, n).join(' / ')}`,
    ]),
  ),
  ['D230: a quinta linha acima do número fica', comCabecalho(['Universidade V', ...QUATRO], 'acima'), `**Direito Civil**: Bens / Universidade V / ${ITENS}<br>Fora: ${QUATRO.join(' / ')}`],
  ['D230: a quinta linha abaixo do número fica', comCabecalho([...QUATRO, 'Universidade V'], 'abaixo'), `**Direito Civil**: Bens / Universidade V / ${ITENS}<br>Fora: ${QUATRO.join(' / ')}`],
  ['D230: a linha terminada em pontuação fica', comCabecalho(['Conselho Tutelar.', 'Secretaria Y', 'Banca Z'], 'acima'), `**Direito Civil**: Bens / Conselho Tutelar / ${ITENS}<br>Fora: Secretaria Y / Banca Z`],
  ['D230: …com vírgula também', comCabecalho(['Conselho Tutelar,', 'Secretaria Y', 'Banca Z'], 'acima'), '**Direito Civil**: Bens / Conselho Tutelar, Posse / Conselho Tutelar, Danos / Conselho Tutelar, Júri *(=)*<br>Fora: Secretaria Y / Banca Z'],
  ['D230: …com ponto e vírgula', comCabecalho(['Conselho Tutelar;', 'Secretaria Y', 'Banca Z'], 'acima'), `**Direito Civil**: Bens / Conselho Tutelar / ${ITENS}<br>Fora: Secretaria Y / Banca Z`],
  ['D230: …e com dois-pontos', comCabecalho(['Conselho Tutelar:', 'Secretaria Y', 'Banca Z'], 'acima'), '**Direito Civil**: Bens / Conselho Tutelar: Posse / Conselho Tutelar: Danos / Conselho Tutelar: Júri *(=)*<br>Fora: Secretaria Y / Banca Z'],
  ['D230: a linha que começa por número de item fica', comCabecalho(['II – EDITAL DE LICITAÇÃO', 'Secretaria Y', 'Banca Z'], 'acima'), '**Direito Civil**: Bens *(=)*<br>**Edital de Licitação**: Posse / Danos / Júri *(=)*<br>Fora: Secretaria Y / Banca Z'],
  ['D242: "Concurso de crimes" é item, e não cabeçalho', comCabecalho(['Concurso de crimes', 'Secretaria Y', 'Banca Z'], 'acima'), `**Direito Civil**: Bens / Concurso de crimes / ${ITENS}<br>Fora: Secretaria Y / Banca Z`],
  ['D242: …mas "CONCURSO DETRAN" é cabeçalho', comCabecalho(['CONCURSO DETRAN', 'Secretaria Y', 'Banca Z'], 'acima'), `**Direito Civil**: Bens / ${ITENS}<br>Fora: CONCURSO DETRAN / Secretaria Y / Banca Z`],
  ['D242: a linha com cara de cabeçalho sai, mesmo sem começar por nome de órgão', comCabecalho(['TRE-SP – CONCURSO PÚBLICO', 'Secretaria Y', 'Banca Z'], 'acima'), `**Direito Civil**: Bens / ${ITENS}<br>Fora: TRE-SP – CONCURSO PÚBLICO / Secretaria Y / Banca Z`],
  ['D230: a linha que também está em outro lugar fica', `${comCabecalho(['Secretaria Y', 'Banca Z', 'Concurso W'], 'acima')}⏎Secretaria Y`, `**Direito Civil**: Bens / Secretaria Y / ${ITENS}<br>Fora: Banca Z / Concurso W`],
  ['D230: junto de duas linhas de dentro diferentes, a de fora fica', 'DIREITO CIVIL⏎Bens.' + ['Banca Z', 'Banca Z', 'Banca Z', 'Banca K', 'Banca K', 'Banca K'].map((b, i) => `⏎Governo${b === 'Banca Z' ? '' : ' K'}⏎Secretaria Y⏎${b}⏎${11 + i}⏎Rodapé R⏎Banca S⏎Prazo ${'abcdef'[i]} fim.`).join(''), '**Direito Civil**: Bens / Governo / Secretaria Y / Prazo a fim / Prazo b fim / Prazo c fim / Governo K / Prazo d fim / Prazo e fim / Prazo f fim *(=)*<br>Fora: Banca Z / Rodapé R / Banca S / Banca K'],
  ['D230: …mesmo que as contagens batam', 'DIREITO CIVIL⏎Bens.⏎Edital Nº 5⏎Posse.' + [5, 5, 5, 6].map((n, i) => `⏎Governo⏎Edital Nº ${n}⏎${11 + i}⏎Rodapé R⏎Banca S⏎Prazo ${'abcd'[i]} fim.`).join(''), '**Direito Civil**: Bens / Edital Nº 5 / Posse / Governo / Prazo a fim / Prazo b fim / Prazo c fim / Prazo d fim *(=)*<br>Fora: Edital Nº 5 / Rodapé R / Banca S / Edital Nº 6'],
]);

// Título de módulo e segunda leitura (D231 e D232) ------------------------------------

const LP = '**Língua Portuguesa** (Base): Crase *(=)*';

conferir([
  // Primeira leitura: com a conta em 1, o módulo é matéria.
  ['D231: ordem com letra, romano e número, com traço ou dois-pontos', 'MÓDULO B: LÍNGUA PORTUGUESA⏎1 Crase.⏎BLOCO XII - TI⏎1 Redes.⏎Bloco 10 — DIREITO CIVIL: 1 Bens.', `${LP}<br>**TI**: Redes *(=)*<br>**Direito Civil**: Bens *(=)*`],
  ['D231: o parêntese do nome não conta, e o de cargo ou nível sai', 'MÓDULO I – LÍNGUA PORTUGUESA (NÍVEL SUPERIOR)⏎1 Crase.⏎MÓDULO II – INFORMÁTICA (CARGOS 1 E 2.1): 1 Redes.', `${LP}<br>${REDES}`],
  ['D231: nome que não serve é título de seção', 'MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – GESTÃO DE CARGOS⏎1 Atos.⏎MÓDULO III – LEI 8⏎1 Penas.⏎MÓDULO IV – ATOS; FATOS⏎1 Prazos.⏎MÓDULO V – PROGRAMA DE SAÚDE⏎1 Vacinas.', `${LP}<br>Fora: MÓDULO II – GESTÃO DE CARGOS / 1 Atos. / MÓDULO III – LEI 8 / 1 Penas. / MÓDULO IV – ATOS; FATOS / 1 Prazos. / MÓDULO V – PROGRAMA DE SAÚDE / 1 Vacinas.`],
  ['D231: …também com nível, emprego, especialidade ou ponto no nome', 'MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – VAGAS DE NÍVEL MÉDIO⏎1 Atos.⏎MÓDULO III – QUADRO DE EMPREGOS⏎1 Penas.⏎MÓDULO IV – ÁREA E ESPECIALIDADE⏎1 Prazos.⏎MÓDULO V – ATOS. FATOS⏎1 Danos.', `${LP}<br>Fora: MÓDULO II – VAGAS DE NÍVEL MÉDIO / 1 Atos. / MÓDULO III – QUADRO DE EMPREGOS / 1 Penas. / MÓDULO IV – ÁREA E ESPECIALIDADE / 1 Prazos. / MÓDULO V – ATOS. FATOS / 1 Danos.`],
  ['D231: nome com mais de 80 caracteres é título de seção', `MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – ${'USO DE REDES '.repeat(7).trim()}⏎1 Atos.`, `${LP}<br>Fora: MÓDULO II – ${'USO DE REDES '.repeat(7).trim()} / 1 Atos.`],
  ['D231: em minúsculas, só se a primeira matéria não veio em maiúsculas', 'MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎Módulo II – Informática⏎1 Redes.⏎MÓDULO III – REDAÇÃO⏎1 Coesão.', `${LP}<br>**Redação**: Coesão *(=)*<br>Fora: Módulo II – Informática / 1 Redes.`],
  ['D239: o módulo com a conta em 1 não vale como título próprio: há segunda leitura', 'MÓDULO I – LÍNGUA PORTUGUESA⏎1 Crase.⏎MÓDULO II – INFORMÁTICA⏎Redes.', `${LP}<br>${REDES}`],
  ['D231: item da conta com dois-pontos, na linha do título', 'MÓDULO I – LÍNGUA PORTUGUESA 1 Crase: uso. 2 Vírgula.', '**Língua Portuguesa** (Base): Crase: uso / Vírgula *(=)*'],
  ['D231: o resto do título acaba na linha, e a conta começa na de baixo', 'MÓDULO I – LÍNGUA PORTUGUESA: Parte geral⏎1 Crase.', '**Língua Portuguesa** (Base): Parte geral / Crase *(=)*'],
  ['D231/D216: a linha que só tem a ordem do módulo aparece em "Fora"', 'MÓDULO I –⏎LÍNGUA PORTUGUESA⏎1 Crase.', `${LP}<br>Fora: MÓDULO I –`],
  ['D231: item com marcador não é módulo só porque a linha de baixo começa em 1', 'Módulo I – Informática⏎1. Redes⏎• Módulo II – Cabos⏎1. Cobre', '**Informática**: Redes [Módulo II – Cabos 1. Cobre]'],
  ['D231: …mas é, se as matérias vêm com ele', '• Módulo I – Língua Portuguesa⏎1. Crase⏎• Módulo II – Informática⏎1. Redes', `${LP}<br>${REDES}`],

  ['D231: na primeira leitura, módulo em minúsculas sem a conta em 1, depois de linha curta, é item da matéria aberta', 'Informática: Redes⏎Planilhas⏎Módulo 2: Cabos⏎Fibra⏎Dados', '**Informática**: Redes / Planilhas / Módulo 2: Cabos / Fibra / Dados *(=)*'],
  ['D239: módulo que só passa pela regra de "Nome:" também não vale como título próprio', 'Módulo I – Língua Portuguesa⏎1. Crase⏎Módulo II – Informática: Redes', `${LP}<br>${REDES}`],

  // Segunda leitura: módulo com qualquer conteúdo.
  ['D231: segunda leitura com "CONHECIMENTOS GERAIS: 1 …" na mesma linha', 'CONHECIMENTOS GERAIS: 1 Ética.⏎MÓDULO I – LÍNGUA PORTUGUESA⏎Crase.', `**Conhecimentos Gerais**: Ética *(=)*<br>${LP}`],
  ['D231: …e com cargo e o conteúdo na mesma linha', 'CONHECIMENTOS GERAIS⏎1 Ética.⏎ANALISTA: 1 Atos.⏎MÓDULO I – LÍNGUA PORTUGUESA: Crase.', `**Conhecimentos Gerais**: Ética *(=)*<br>**Analista**: Atos *(=)*<br>${LP}`],
  ['D231: título próprio sem conteúdo não impede a segunda leitura', 'INFORMÁTICA: .⏎MÓDULO I – LÍNGUA PORTUGUESA⏎Crase.', `${LP}<br>Fora: INFORMÁTICA: .`],
  ['D231: em maiúsculas depois dos dois-pontos, só é conteúdo se termina frase', 'MÓDULO I – LÍNGUA PORTUGUESA: CRASE.⏎BLOCO 1 – SEGURIDADE: SAÚDE E TRABALHO⏎Leis.', '**Língua Portuguesa** (Base): CRASE *(=)*<br>**Seguridade: Saúde e Trabalho**: Leis *(=)*'],
  ['D231: em minúsculas, também depois de linha curta, com um item por linha', 'Módulo I – Língua Portuguesa⏎Crase⏎Módulo II – Informática⏎Redes', `${LP}<br>${REDES}`],
  ['D231: …e com o conteúdo comprido na mesma linha', `Módulo I – Língua Portuguesa: Crase; ${'crase; '.repeat(15)}crase.⏎Módulo II – Informática: Redes.`, `${LP}<br>${REDES}`],
  ['D231/D232: depois de a primeira vir em maiúsculas, "1. Nome: …" é item', 'MÓDULO I – LÍNGUA PORTUGUESA⏎Interpretação.⏎1. Crase: uso.', '**Língua Portuguesa** (Base): Interpretação / Crase: uso *(=)*'],
  ['D231/D232: …e também depois de módulo em minúsculas, que não tem número a continuar', 'Módulo I – Língua Portuguesa⏎Interpretação.⏎1. Crase: uso.⏎2. Vírgula: uso.', '**Língua Portuguesa** (Base): Interpretação / Crase: uso / Vírgula: uso *(=)*'],
  ['D231/D232: o 1 logo abaixo do título de módulo é conteúdo dele', 'CONHECIMENTOS GERAIS⏎1. Ética: valores.⏎Módulo I – Português⏎1. Crase: uso.', '**Ética**: Valores *(=)*<br>**Português** (Base): Crase: uso *(=)*<br>Fora: CONHECIMENTOS GERAIS'],
  ['D231: matéria de Base que veio de título de cargo não autoriza a segunda leitura', 'CONHECIMENTOS GERAIS⏎1. Políticas: ciclos.⏎2. Ética: princípios.⏎CARGO 1: PROFESSOR DE LÍNGUA PORTUGUESA⏎1 Atos.', '**Conhecimentos Gerais**: Políticas: ciclos / Ética: princípios *(=)*<br>**Cargo 1: Professor de Língua Portuguesa** (Base): Atos *(=)*'],
  ['D231: …nem a que veio de módulo e ficou sem conteúdo', 'CONHECIMENTOS GERAIS⏎1. Políticas: ciclos.⏎CARGO 1: PROFESSOR DE PORTUGUÊS⏎1 Atos.⏎MÓDULO I – LÍNGUA PORTUGUESA: .', '**Conhecimentos Gerais**: Políticas: ciclos *(=)*<br>**Cargo 1: Professor de Português** (Base): Atos *(=)*<br>Fora: MÓDULO I – LÍNGUA PORTUGUESA: .'],
  ['D231: depois de linha aberta, o 1 da linha de baixo não começa a conta', 'MÓDULO I – LÍNGUA PORTUGUESA: Crase e⏎1 Vírgula.⏎MÓDULO II – INFORMÁTICA⏎Redes.', `**Língua Portuguesa** (Base): Crase e 1 Vírgula *(=)*<br>${REDES}`],

  // Segunda leitura: matéria numerada.
  ['D232: formas de número', '1 - Língua Portuguesa: Crase.⏎2) Informática: Redes.⏎3 Direito Civil: Bens.', `${LP}<br>${REDES}<br>**Direito Civil**: Bens *(=)*`],
  ['D232: número que não continua o da matéria anterior, ou de dois níveis, é item', '1. Língua Portuguesa: Crase.⏎1.1 Ponto: uso.⏎3. Verbo: tempos.⏎1. Nome: tipos.⏎2. Informática: Redes.', `**Língua Portuguesa** (Base): Crase / Ponto: uso / Verbo: tempos / Nome: tipos *(=)*<br>${REDES}`],
  ['D232: título numerado sem conteúdo conta na sequência', '1. Redação:⏎2. Língua Portuguesa: Crase.⏎3. Informática: Redes.', `${LP}<br>${REDES}<br>Fora: 1. Redação:`],
  ['D232: se a primeira traz a conta, as outras também: 1, ou o próprio número, na linha ou na de baixo', '1. Língua Portuguesa: 1.1 Crase.⏎2. Informática:⏎2.1 Redes.⏎3. Direito Civil: 1 Bens.⏎4. Posse: prazos.', `${LP}<br>${REDES}<br>**Direito Civil**: Bens. 4. Posse: prazos *(=)*`],
  ['D232: "2.10" não é "2.1"', '1. Língua Portuguesa: 1.1 Crase.⏎2. Informática: 2.10 Redes.', '**Língua Portuguesa** (Base): Crase / Informática: 2.10 Redes *(=)*'],
  ['D232: …também logo depois de um título de seção', 'CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: 1. Crase. 2. Pontuação.⏎2. Raciocínio Lógico: 1. Conjuntos.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Direito Penal: crimes; penas.⏎2. Direito Civil: bens; posse.', '**Língua Portuguesa** (Base): Crase / Pontuação *(=)*<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>**Conhecimentos Específicos**: Direito Penal: crimes; penas / Direito Civil: bens; posse *(=)*<br>Fora: CONHECIMENTOS GERAIS'],
  ['D232: o número do título de seção numerado conta, como o do título sem conteúdo', '1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos:⏎3. Informática: Redes.⏎4. Direito Civil: Bens.', `${LP}<br>${REDES}<br>**Direito Civil**: Bens *(=)*<br>Fora: 2. Conhecimentos Específicos:`],
  ['D232: …e não impede que o 1 recomece nem que a conta de antes siga', '1. Conhecimentos Gerais:⏎Leia tudo.⏎1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎3. Redação: Coesão.⏎2. Conhecimentos Específicos:⏎4. Direito Civil: Bens.', `${LP}<br>${REDES}<br>**Redação**: Coesão *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: 1. Conhecimentos Gerais: / Leia tudo. / 2. Conhecimentos Específicos:`],
  ['D232: nomes que só em maiúsculas são de seção', '1. Língua Portuguesa: Crase.⏎2. Programa de Integridade: Leis.⏎3. Conhecimentos Específicos: Atos.⏎4. Conhecimentos Básicos de Informática: Redes.⏎5. Cargo de Analista: Penas.', `${LP}<br>**Programa de Integridade**: Leis *(=)*<br>**Conhecimentos Específicos**: Atos *(=)*<br>**Conhecimentos Básicos de Informática**: Redes / Cargo de Analista: Penas *(=)*`],
  ['D232: "1. Conhecimentos Gerais:" sozinho é título de seção', '1. Conhecimentos Gerais:⏎1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos:⏎1. Informática: Redes.', `${LP}<br>${REDES}<br>Fora: 1. Conhecimentos Gerais: / 2. Conhecimentos Específicos:`],
  ['D232: nome com número ou mais de 80 caracteres é item', `1. Língua Portuguesa: Crase.⏎2. Lei 8: prazos.⏎2. ${'Uso de redes '.repeat(7).trim()}: tipos.⏎2. Informática: Redes.`, `**Língua Portuguesa** (Base): Crase / Lei 8: prazos / ${'Uso de redes '.repeat(7).trim()}: tipos *(=)*<br>${REDES}`],
  ['D232: com matéria de título próprio, mesmo no fim, não há segunda leitura', '1. Língua Portuguesa: Crase.⏎2. Informática: Redes.⏎MÓDULO I – TI⏎Dados.⏎DIREITO CIVIL: Bens.', '**Direito Civil**: Bens *(=)*<br>Fora: 1. Língua Portuguesa: Crase. / 2. Informática: Redes. / MÓDULO I – TI / Dados.'],
  ['D237: o trecho de itens acaba no título de seção numerado seguinte', 'CONHECIMENTOS GERAIS⏎1. Língua Portuguesa: Crase.⏎CONHECIMENTOS ESPECÍFICOS⏎1. Atos: tipos.⏎2. Lei 8.⏎2. Conhecimentos Gerais:⏎1. Informática: Redes.', `${LP}<br>**Conhecimentos Específicos**: Atos: tipos / Lei 8 *(=)*<br>${REDES}<br>Fora: CONHECIMENTOS GERAIS / 2. Conhecimentos Gerais:`],
  ['D238: número depois de linha terminada em preposição não anda a conta', '1. Língua Portuguesa: Crase e⏎2. Vírgula.⏎3. Verbo: tempos.⏎2. Informática: Redes.', `**Língua Portuguesa** (Base): Crase e 2 / Vírgula / Verbo: tempos *(=)*<br>${REDES}`],
]);

// O que os casos das D236 a D249 no contrato não cobrem.
conferir([
  ['D246: a numeração própria da matéria de cima não para a conta depois do título de seção', 'NÍVEL MÉDIO⏎1. Língua Portuguesa: Crase.⏎2. Informática: 1 Redes.⏎NÍVEL SUPERIOR⏎1. Atualidades.⏎2. Raciocínio Lógico: Conjuntos.', `${LP}<br>${REDES}<br>**Raciocínio Lógico** (Base): Conjuntos *(=)*<br>Fora: NÍVEL MÉDIO / NÍVEL SUPERIOR / 1. Atualidades.`],
  ['D247: com ponto no fim ou com mais palavras, continua item', '1. Língua Portuguesa: Crase.⏎2. Conhecimentos Específicos.⏎3. Conhecimentos específicos de redes⏎4. Informática: Redes.', `**Língua Portuguesa** (Base): Crase / Conhecimentos Específicos / Conhecimentos específicos de redes *(=)*<br>${REDES}`],
  ['D247: …e também depois de matéria em maiúsculas', 'MÓDULO I – LÍNGUA PORTUGUESA⏎1. Crase⏎2. Conhecimentos específicos⏎3. Vírgula', '**Língua Portuguesa** (Base): Crase / Conhecimentos específicos / Vírgula *(=)*'],
  ['D238: a numeração própria que começa na linha do título também para a conta', '1. Língua Portuguesa: Crase.⏎2. Informática: 1 Redes.⏎2 Dados.⏎3 Planilhas.⏎4 Bancos: tipos.⏎3. Direito Civil: Bens.', `${LP}<br>**Informática**: Redes / Dados / Planilhas / Bancos: tipos *(=)*<br>**Direito Civil**: Bens *(=)*`],
  ['D236: "Raciocínio Lógico-Matemático" sozinho autoriza', '1. Raciocínio Lógico-Matemático: Conjuntos.⏎2. Informática: Redes.', `**Raciocínio Lógico-Matemático** (Base): Conjuntos *(=)*<br>${REDES}`],
  ['D236: …e "Noções Básicas de Português"', '1. Noções Básicas de Português: Crase.⏎2. Informática: Redes.', `**Noções Básicas de Português** (Base): Crase *(=)*<br>${REDES}`],
]);

// Correção 8.5: um teste por condição das D246, D247, D252, D253, D256 e D265 a D267. As D254 e D255 estão nos casos 122 a 126.
conferir([
  ['D246: o número sozinho na linha anda a conta com o texto da linha de baixo', '1. Língua Portuguesa: Crase.⏎2.⏎Atualidades.⏎3. Informática: Redes.', '**Língua Portuguesa** (Base): Crase / Atualidades *(=)*<br>**Informática**: Redes *(=)*'],
  ['D246: número seguido de minúscula não anda a conta', '1. Língua Portuguesa: Crase, em no mínimo⏎2 textos.⏎3. Verbo: tempos.⏎2. Informática: Redes.', '**Língua Portuguesa** (Base): Crase, em no mínimo / 2 textos / Verbo: tempos *(=)*<br>**Informática**: Redes *(=)*'],
  ['D246: o título de seção sem número não apaga a conta', '1. Língua Portuguesa: Crase.⏎2. Atualidades.⏎CONHECIMENTOS ESPECÍFICOS⏎3. Direito Penal: Crime.', '**Língua Portuguesa** (Base): Crase / Atualidades *(=)*<br>**Direito Penal**: Crime *(=)*<br>Fora: CONHECIMENTOS ESPECÍFICOS'],
  ['D246: só o 1 recomeça a conta em nome que autoriza', '1. Informática: Redes.⏎5. Português: variação.⏎2. Língua Portuguesa: Crase.', '**Informática**: Redes / Português: variação *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*'],
  ['D246: depois de uma matéria que autoriza, o 1 é item', '1. Língua Portuguesa: Crase.⏎1. Português: variação.⏎2. Informática: Redes.', '**Língua Portuguesa** (Base): Crase / Português: variação *(=)*<br>**Informática**: Redes *(=)*'],
  ['D246: o 1 só recomeça com nome que autoriza', '1. Informática: itens abaixo.⏎1. Redes: LAN.⏎2. Língua Portuguesa: Crase.', '**Informática**: Itens abaixo / Redes: LAN *(=)*<br>**Língua Portuguesa** (Base): Crase *(=)*'],
  ['D247: só na segunda leitura', 'Informática: Redes.⏎2. Conhecimentos Específicos⏎3. Dados: tipos.', '**Informática**: Redes / Conhecimentos Específicos / Dados: tipos *(=)*'],
  ['D247: …e com o número de um nível', '1. Língua Portuguesa: Crase.⏎1.1 Conhecimentos Específicos⏎1.2 Vírgula.⏎2. Informática: Redes.', '**Língua Portuguesa** (Base): Crase / Conhecimentos Específicos / Vírgula *(=)*<br>**Informática**: Redes *(=)*'],
  ['D252: o título com conteúdo na linha continua matéria', 'Informática: Redes⏎1. Língua Portuguesa: Crase.⏎2. Direito Penal: Crime.', '**Informática**: Redes / Língua Portuguesa: Crase / Direito Penal: Crime *(=)*'],
  ['D253: logo abaixo de título de seção, o número é de matéria', 'ANEXO⏎1 Língua Portuguesa: Crase.⏎2 Informática: Redes.', '**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: ANEXO'],
  ['D253: …e anda a conta', 'ANEXO⏎1 Atualidades.⏎2 Língua Portuguesa: Crase.⏎3 Informática: Redes.', '**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: ANEXO / 1 Atualidades.'],
  ['D265: "cargo A" no fim da linha não pede o número de baixo', '1 Língua Portuguesa: redação oficial, atribuições do cargo A⏎2 Informática: Redes.', '**Língua Portuguesa** (Base): Redação oficial, atribuições do cargo A *(=)*<br>**Informática**: Redes *(=)*'],
  ['D266: "número" no fim do conteúdo não pede o número de baixo', '1 Língua Portuguesa: flexão de gênero e número⏎2 Informática: Redes.', '**Língua Portuguesa** (Base): Flexão de gênero e número *(=)*<br>**Informática**: Redes *(=)*'],
  ['D253: número com ponto depois de "título" é de matéria', '1. Raciocínio Lógico: Conjuntos, posse a justo título⏎2. Informática: Redes.', '**Raciocínio Lógico** (Base): Conjuntos, posse a justo título *(=)*<br>**Informática**: Redes *(=)*'],
  ['D267: "1. Conhecimentos Específicos" abaixo do título de cargo, depois de matéria, é título', '1. Língua Portuguesa: Crase.⏎Cargo 1: Analista⏎1. Conhecimentos Específicos⏎1. Direito Penal: Crime.⏎2. Direito Civil: Bens.', '**Língua Portuguesa** (Base): Crase *(=)*<br>**Direito Penal**: Crime *(=)*<br>**Direito Civil**: Bens *(=)*<br>Fora: Cargo 1: Analista / 1. Conhecimentos Específicos'],
  ['D238/D261: o item "01" também é numeração própria da matéria', '01. Língua Portuguesa: Crase.⏎02. Informática:⏎01. Redes.⏎02. Dados: tipos.⏎03. Direito Penal: Crime.', '**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes / Dados: tipos *(=)*<br>**Direito Penal**: Crime *(=)*'],
  ['D246: a conta anda também depois de matéria sem número', 'Módulo I – Língua Portuguesa⏎Crase.⏎2. Conhecimentos Básicos:⏎3. Atualidades.⏎4. Informática: Redes.', '**Língua Portuguesa** (Base): Crase *(=)*<br>**Informática**: Redes *(=)*<br>Fora: 2. Conhecimentos Básicos: / 3. Atualidades.'],
  ['D256: subitens numerados de um item só com símbolos viram assuntos', 'PORTUGUÊS⏎1 Crase.⏎2 “...”.⏎2.1 Reticências.⏎2.2 Supressão.', '**Português** (Base): Crase / Reticências / Supressão *(=)*'],
  ['D256: …e a matéria que só tem esse item não vai para "Fora"', 'PORTUGUÊS⏎...: reticências; supressão.', '**Português** (Base): Reticências / Supressão *(=)*'],
]);

test('E08-REQ-05: texto vazio ou só com espaços não tem matéria nem parte de fora', () => {
  for (const t of ['', '  \n\t\r\n ', '---\n…']) assert.deepEqual(lerEdital(t), { materias: [], fora: [] });
});

test('E08-REQ-12: em textos sorteados, "Fora" segue a ordem do texto e nada some sem aparecer', () => {
  const PEDACOS = [
    ...TRECHOS.flatMap((t) => /```text\n([\s\S]*?)\n```/.exec(t)![1].split('\n')),
    ...CASOS.flatMap((c) => c.entrada.split('⏎')),
    '(Para os cargos de', 'Analista)', '(todos)', 'DIREITO E', 'Obs.: leia', '- Item', '• Outro item', '12', '', '', 'LEI (A', 'Nota: x',
  ];
  let semente = 8;
  const sortear = (n: number) => {
    semente = (semente * 48271) % 2147483647;
    return semente % n;
  };
  for (let vez = 0; vez < 1500; vez++) {
    const linhas = Array.from({ length: 2 + sortear(14) }, () => PEDACOS[sortear(PEDACOS.length)]);
    const texto = linhas.join('\n');
    const r = lerEdital(texto);
    const nomes = new Set(
      r.materias.flatMap((m) => [m.nome, ...m.assuntos.flatMap((a) => [a.nome, ...a.topicos])]).flatMap((n) => chaveNome(n).split(' ')),
    );
    // Cabeçalho de página: linha repetida e sempre vizinha de um número de página, sem contar as vazias.
    const cheias = linhas.filter((l) => /[\p{L}\p{N}]/u.test(l));
    const numero = (l?: string) => !!l && /^(?:\d{1,4}|Página \d+ de \d+)$/.test(l);
    const cabecalho = (l: string) =>
      cheias.filter((x) => x === l).length > 1 && cheias.every((x, i) => x !== l || numero(cheias[i - 1]) || numero(cheias[i + 1]));
    // Palavra cortada no hífen: "Compreen-" / "são" entram coladas no nome.
    const seguidas = cheias.filter((l) => !numero(l) && !cabecalho(l));
    const coladas = seguidas.slice(1).flatMap((l, i) => {
      const comeco = /\p{L}+-$/u.exec(seguidas[i])?.[0].slice(0, -1);
      return comeco ? [{ de: [seguidas[i], l], palavra: chaveNome(comeco + (/^\p{Ll}+/u.exec(l)?.[0] ?? '')) }] : [];
    });
    let j = 0;
    for (const l of linhas) {
      const limpa = l.replace(/\s+/g, ' ').trim();
      if (limpa && limpa === r.fora[j]) {
        j++;
        continue;
      }
      // Fora da lista de fora: número sozinho, cabeçalho que já apareceu ali, ou alguma palavra dela está num nome.
      // Palavras inteiras, de 4 letras ou mais; as curtas só contam na linha que não tem outras.
      const todas = chaveNome(l).split(' ');
      const longas = todas.filter((p) => /^\p{L}{4,}$/u.test(p));
      const palavras = [...(longas.length ? longas : todas), ...coladas.filter((c) => c.de.includes(l)).map((c) => c.palavra)];
      const sumiu = !/^\d*$/.test(l) && !/Página|^\d+(?:\.\d+)*[.)]?$/.test(l) && !r.fora.slice(0, j).includes(limpa) && !palavras.some((p) => nomes.has(p));
      assert.ok(!sumiu, `"${l}" sumiu de:\n${texto}`);
    }
    assert.equal(j, r.fora.length, `fora da ordem em:\n${texto}`);
    for (const m of r.materias) {
      assert.ok(m.nome.trim() && m.assuntos.length, texto);
      for (const a of m.assuntos) for (const n of [a.nome, ...a.topicos]) assert.ok(chaveNome(n), texto);
    }
  }
});

// Desempenho (E08-REQ-05): limite folgado, para não falhar em máquina ocupada --------------

const encher = (comeco: string, f: (i: number) => string): string => {
  const partes = [comeco];
  for (let n = comeco.length, i = 0; n < LIMITE_CARACTERES; i++) {
    partes.push(f(i));
    n += partes.at(-1)!.length;
  }
  return partes.join('').slice(0, LIMITE_CARACTERES);
};
/** Um nome diferente para cada número, só com letras. */
const letras = (i: number): string => [i, i / 26, i / 676].map((n) => String.fromCharCode(97 + (Math.floor(n) % 26))).join('');
const nomes = (l: EditalLido) => l.materias.map((m) => m.nome);
/** [o que o texto tem, o texto, a conferência de que ele tomou o caminho que o nome diz]. */
const GRANDES: [string, string, ((l: EditalLido) => void)?][] = [
  ['muitos assuntos numa matéria', encher('DIREITO:', (i) => ` Assunto ${i.toString(36)} do edital.`)],
  ['um assunto por linha', encher('DIREITO', (i) => `\nAssunto ${i.toString(36)}`)],
  ['uma matéria toda numerada', encher('DIREITO:', (i) => ` ${1 + (Math.floor(i / 50) % 99)}${i % 50 ? `.${i % 50}` : ''} Item ${i.toString(36)}.`)],
  ['só ponto e vírgula', encher('DIREITO: Bens', () => ';')],
  ['muitos tópicos num assunto', encher('DIREITO: Bens: ', (i) => `t${i.toString(36)}; `)],
  ['título partido em cada linha terminada em E', encher('', () => 'DIREITO E\n')],
  ['título partido com parêntese aberto em cada linha', encher('', () => 'DIREITO (A\n')],
  ['título partido em três mil linhas longas', encher('', () => `${'DIREITO PENAL '.repeat(7)}E\n`)],
  ['parênteses que não fecham', encher('DIREITO: ', () => '(')],
  ['número com muitos níveis', encher('DIREITO: ', () => '1.')],
  ['marcadores sem numeração', encher('DIREITO', (i) => `\n• Item ${i.toString(36)}`)],
  ['marcadores dentro de item numerado', encher('DIREITO\n1 Atos', (i) => `\n• Item ${i.toString(36)}`)],
  ['só números de página', encher('DIREITO', () => '\n1')],
  ['só números de item', encher('DIREITO', (i) => `\n${1 + (i % 999)}.`)],
  ['números em linhas separadas, com item entre eles', encher('DIREITO', (i) => `\n${1 + (i % 999)}\nItem`)],
  ['números com muitos níveis, um por linha', encher('DIREITO', (i) => `\n${'1.'.repeat(1 + (i % 40))}1`)],
  ['cabeçalhos diferentes entre números de página', encher('DIREITO', (i) => `\n7\nEDITAL ${i}`)],
  [
    'cabeçalho de quatro linhas em cada página',
    encher('DIREITO', (i) => `\nPREFEITURA DE X\nESTADO DE Y\nSECRETARIA DE Z\nEDITAL Nº 1\n${1000 + (i % 9000)}\nBens ${i} e danos.`),
    (l) => {
      assert.deepEqual(l.fora.slice(0, 4), ['PREFEITURA DE X', 'ESTADO DE Y', 'SECRETARIA DE Z', 'EDITAL Nº 1']);
      // O texto acaba no meio de uma página, com sobra de no máximo uma linha.
      assert.ok(l.fora.length <= 5 && l.materias[0].assuntos.length > 3000);
    },
  ],
  [
    'muitos cabeçalhos de quatro linhas',
    encher('DIREITO', (i) => ['PREFEITURA ', 'ESTADO DE ', 'SECRETARIA ', 'EDITAL '].map((c) => `\n${c}${i % 1000}`).join('') + `\n${1000 + (i % 9000)}\nBens ${i}.`),
    (l) => assert.ok(l.fora.length >= 3990 && l.fora.length <= 4005 && ['PREFEITURA 7', 'ESTADO DE 7', 'SECRETARIA 7', 'EDITAL 7'].every((x) => l.fora.includes(x)), `${l.fora.length}`),
  ],
  [
    'segunda leitura aceita, de matérias numeradas',
    encher('', (i) => `${i % 99 ? '' : 'CONHECIMENTOS BÁSICOS\n'}${(i % 99) + 1}. ${i % 99 ? `Direito ${letras(i)}` : 'Português'}: Crase ${i}. Dolo.\n`),
    (l) => assert.ok(l.materias.length > 5000 && nomes(l)[0] === 'Português', `${l.materias.length}`),
  ],
  [
    'segunda leitura aceita, de módulos',
    encher('', (i) => `BLOCO I – PORTUGUÊS E ${letras(i).toUpperCase()}\nCrase.\n`),
    (l) => assert.ok(l.materias.length > 5000 && l.materias[0].faixaBase, `${l.materias.length}`),
  ],
  [
    'segunda leitura aceita, em duas passadas, com itens nos específicos',
    encher('1. Português: Crase.\nCONHECIMENTOS ESPECÍFICOS\n', (i) => `ANALISTA DE ${letras(i).toUpperCase()}E\n1. Atos: tipos.\n2. Lei 8.\n`),
    (l) => {
      assert.equal(nomes(l)[0], 'Português');
      assert.ok(l.materias.length > 5000, `${l.materias.length}`);
      assert.deepEqual(l.materias[4000].assuntos.map((a) => a.nome), ['Atos: tipos', 'Lei 8']);
    },
  ],
  [
    'segunda leitura recusada, por não ter matéria que a autorize',
    encher('CONHECIMENTOS GERAIS\n', (i) => `${(i % 99) + 1}. Direito Civil: Crase ${i}.\n`),
    (l) => assert.deepEqual(nomes(l), ['Conhecimentos Gerais']),
  ],
  [
    'segunda leitura recusada, com a matéria que a autorizaria sem conteúdo',
    encher('MÓDULO I – PORTUGUÊS: .\nCONHECIMENTOS GERAIS\n1 Ética.\n', (i) => `Item ${i} do texto. `),
    (l) => assert.deepEqual([nomes(l), l.fora], [['Conhecimentos Gerais'], ['MÓDULO I – PORTUGUÊS: .']]),
  ],
  ['só o símbolo do nome', encher('DIREITO: a', () => '+')],
  ['uma palavra só', encher('DIREITO: ', () => 'a')],
];
for (const [nome, texto, conferirCaminho] of GRANDES) {
  test(`E08-REQ-05: 300.000 caracteres sem custo quadrático: ${nome}`, () => {
    assert.equal(texto.length, LIMITE_CARACTERES);
    const inicio = performance.now();
    const lido = lerEdital(texto);
    const ms = performance.now() - inicio;
    assert.ok(ms < 8000, `${Math.round(ms)} ms`);
    conferirCaminho?.(lido);
  });
}

test('E08-REQ-02: na segunda leitura e no cabeçalho de quatro linhas, metade do texto leva cerca de metade do tempo', () => {
  const MEDIDOS = [
    'cabeçalho de quatro linhas em cada página',
    'segunda leitura aceita, de matérias numeradas',
    'segunda leitura aceita, de módulos',
    'segunda leitura aceita, em duas passadas, com itens nos específicos',
    'segunda leitura recusada, por não ter matéria que a autorize',
  ];
  const textos = GRANDES.filter(([nome]) => MEDIDOS.includes(nome));
  assert.equal(textos.length, MEDIDOS.length);
  const tempo = (texto: string): number => {
    const antes = process.cpuUsage();
    lerEdital(texto);
    return process.cpuUsage(antes).user / 1000;
  };
  for (const [nome, texto] of textos) {
    const meio = texto.slice(0, LIMITE_CARACTERES / 2);
    // O menor de cinco tempos de processador, alternados: o que a máquina faz ao lado conta pouco.
    let metade = Infinity;
    let inteiro = Infinity;
    for (let n = 0; n < 5; n++) {
      metade = Math.min(metade, tempo(meio));
      inteiro = Math.min(inteiro, tempo(texto));
    }
    // Custo quadrático daria 4 vezes.
    assert.ok(inteiro < metade * 3 + 20, `${nome}: ${Math.round(metade)} ms e ${Math.round(inteiro)} ms`);
  }
});
