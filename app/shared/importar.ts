// Leitura do conteúdo programático colado (história 8.1): texto → matérias, assuntos e tópicos.
// Função pura, sem rede. Regras na D205, com a D202 (iguais), a D206 (tópico de mesmo nome), a D208 (Base),
// a D214 e a D223 (nomes), a D216 e a D256 (partes de fora e assunto sem nome), a D222, a D230 e a D242 (o que a limpeza tira),
// a D229 ("C++" e "C#") e as D231, D232, D236 a D240, D243, D245 a D249, D252 a D255, D261 e D265 (título de módulo, matéria
// numerada e segunda leitura). O contrato é exemplos-de-edital.md: se divergir da D205, vale ele.
//
// O texto tem até 300 mil caracteres. Nada aqui relê o que veio antes: cada passo olha uma janela curta ou
// guarda o estado, e não usa expressão regular que varra a linha inteira a partir de cada posição.

export const LIMITE_CARACTERES = 300_000;

export interface AssuntoLido {
  nome: string;
  topicos: string[];
}
export interface MateriaLida {
  nome: string;
  faixaBase: boolean;
  /** Nenhum assunto tinha subitem: cada um ganhou um tópico de mesmo nome (D206). */
  mesmoNome: boolean;
  assuntos: AssuntoLido[];
}
export interface EditalLido {
  materias: MateriaLida[];
  /** Cada linha do texto da qual nada foi para a lista, na ordem do texto (D216). Cabeçalho de página, uma vez só (D222). */
  fora: string[];
}

/**
 * Forma comparável de um nome: sem contar maiúsculas, acentos, pontuação e espaços (D202). "+" e "#" colados à direita
 * de uma letra, sem letra depois, ficam: "C", "C++" e "C#" são diferentes, e "C++11" é igual a "C++ 11" (D229).
 */
export const chaveNome = (s: string): string => {
  const limpo = s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  // O símbolo que fica engole a pontuação que o segue e deixa um espaço. Sem símbolo, o caminho curto, que é quase sempre.
  const chave = /[+#]/.test(limpo)
    ? limpo.replace(/(?<=\p{L})([+#]+)(?![\p{L}+#])[^\p{L}\p{N}]*|[^\p{L}\p{N}]+/gu, (_, simbolo?: string) => `${simbolo ?? ''} `)
    : limpo.replace(/[^\p{L}\p{N}]+/gu, ' ');
  return chave.trim();
};

// Letras e palavras ---------------------------------------------------------

/** Artigos, preposições, "e" e "ou": não contam como maiúsculas nem encerram uma linha. */
const LIGACOES = new Set(
  (
    'a à ao aos às as o os um uma uns umas e ou de do da dos das em no na nos nas num numa por pelo pela pelos pelas ' +
    'para com sem sob sobre entre até contra desde após ante perante'
  ).split(' '),
);
const temAlgo = (s: string): boolean => /[\p{L}\p{N}]/u.test(s);

/** Tira das pontas os caracteres dados (sem expressão regular, que seria quadrática em pontuação repetida). */
function aparar(s: string, comeco: string, fim: string): string {
  let i = 0;
  let f = s.length;
  while (i < f && comeco.includes(s[i])) i++;
  while (f > i && fim.includes(s[f - 1])) f--;
  return s.slice(i, f);
}

/** Acompanha um título em maiúsculas pedaço por pedaço, sem reler o que já veio. */
class Caixa {
  /** Parênteses abertos. O que está dentro deles não conta. */
  aberto = 0;
  private letras = 0;
  private minuscula = false;
  private numeroGrande = false;

  ler(s: string): this {
    for (const [p] of s.matchAll(/[()]|\p{L}+|\d+/gu)) {
      if (p === '(') this.aberto++;
      else if (p === ')') this.aberto = Math.max(0, this.aberto - 1);
      else if (this.aberto || LIGACOES.has(p) || p === 'º' || p === 'ª') continue;
      else if (/\d/.test(p)) this.numeroGrande ||= p.length >= 3;
      else if (p !== p.toUpperCase()) this.minuscula = true;
      else this.letras += p.length;
    }
    return this;
  }
  /** Só maiúsculas, com qualquer número de letras. */
  get semMinuscula(): boolean {
    return !this.minuscula && this.letras > 0;
  }
  /** "Maiúsculas" da D205: pelo menos 5 letras e nenhum número de 3 algarismos. */
  get alta(): boolean {
    return !this.minuscula && !this.numeroGrande && this.letras >= 5;
  }
}
const caixaAlta = (s: string): boolean => new Caixa().ler(s).alta;
const semMinuscula = (s: string): boolean => new Caixa().ler(s).semMinuscula;

/** "Cargo A", "Parte E": a letra do fim identifica o cargo ou a parte, e não é artigo nem "e" (D223). */
const LETRA_DE_ORDEM = /(?:^|[^\p{L}])(?:cargo|emprego|parte|anexo|m[óo]dulo|bloco|grupo|n[íi]vel|classe) $/iu;
const ehLetraDeOrdem = (letra: string, antes: string): boolean => /^[AEO]$/.test(letra) && LETRA_DE_ORDEM.test(antes.slice(-12));

/** A linha termina em preposição, artigo, "e", "ou", vírgula ou traço: a próxima a continua. */
function terminaAberta(s: string): boolean {
  const fim = s.slice(-20);
  if (/[,\-–—]$/.test(fim)) return true;
  if (ehLetraDeOrdem(fim.slice(-1), fim.slice(0, -1))) return false;
  const palavra = /(?:^|[^\p{L}])(\p{L}+)$/u.exec(fim)?.[1];
  return !!palavra && LIGACOES.has(palavra.toLowerCase());
}
const ABREVIACAO =
  /(?:^|[\s(])(?:n|no|nº|arts?|incs?|al|par|caps?|t[íi]t|ex|cf|vs|fls?|p[áa]gs?|dec|res|dra?|prof|sra?|\p{L})\.$/iu;
const terminaFrase = (s: string): boolean => /[.;:!?]$/.test(s) && !ABREVIACAO.test(s.slice(-12));
const LINHA_CURTA = 50;

/** Posição do primeiro ":" fora de parênteses, sem contar o de endereço de internet; −1 se não há. */
function doisPontos(s: string, seguidoDeEspaco = false): number {
  let aberto = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') aberto++;
    else if (c === ')') aberto = Math.max(0, aberto - 1);
    else if (c === ':' && !aberto && !s.startsWith('//', i + 1) && (!seguidoDeEspaco || i + 1 === s.length || /\s/.test(s[i + 1]))) return i;
  }
  return -1;
}

// 1. Limpeza ----------------------------------------------------------------

interface Linha {
  /** Como está no texto, com a limpeza dentro da linha. É a forma mostrada em "Fora". */
  texto: string;
  /** Há linha vazia antes dela (a da quebra de página não conta). */
  vazia: boolean;
  /** Cabeçalho ou rodapé de página: não é lido, só aparece em "Fora" (D222). */
  cabecalho: boolean;
}

const NUMERO_DE_PAGINA = /^(?:[-–—]\s*)?(?:p[áa]g(?:ina)?\.?\s*)?\d{1,4}(?:\s*(?:\/|de)\s*\d{1,4})?(?:\s*[-–—])?$/iu;

/** Linha só com o número do item: "1", "2.", "3)", "1.1". */
const SO_NUMERO = /^\d{1,3}(?:\.\d{1,3})*[.)]?$/;
/** Até quantas linhas abaixo do número anterior a conta em linhas separadas continua. */
const LINHAS_DA_CONTA = 10;

/** Até os dois-pontos, a linha está toda em maiúsculas. */
function pareceTitulo(s: string): boolean {
  const dp = doisPontos(s);
  return caixaAlta(dp >= 0 ? s.slice(0, dp) : s);
}

/**
 * As linhas só com número que são de item, e não de página: as que fazem uma conta em linhas separadas, "1" / "Redes" /
 * "2" / "Planilhas" (D222). Um "1" sem continuação não faz conta. Cada linha é olhada uma vez só.
 */
function numerosDeItem(linhas: string[]): Uint8Array {
  const deItem = new Uint8Array(linhas.length);
  /** O último número da conta e a linha dele. */
  let conta = null as { numero: number[]; linha: number } | null;
  linhas.forEach((l, i) => {
    if (!SO_NUMERO.test(l)) return;
    const acima = linhas[i - 1] ?? '';
    const abaixo = linhas[i + 1] ?? '';
    // "3" / "Redação:" / "1": abaixo do 3 há um título, mesmo em minúsculas.
    const tituloAbaixo = pareceTitulo(abaixo) || (abaixo.endsWith(':') && /^1[.)]?$/.test(linhas[i + 2] ?? ''));
    if (!/^["“'‘«(]?\p{Lu}/u.test(abaixo) || tituloAbaixo || terminaAberta(acima)) return;

    const numero = l.replace(/[.)]$/, '').split('.').map(Number);
    if (conta && i - conta.linha > LINHAS_DA_CONTA) conta = null;
    if (conta && continuaSequencia(conta.numero, numero, false)) {
      deItem[conta.linha] = deItem[i] = 1;
      conta = { numero, linha: i };
      return;
    }
    // O que não continua a conta é ignorado, a não ser que comece outra. No meio de uma, só o 1 recomeça.
    const depoisDeTitulo = numero.length === 1 && numero[0] === 1 && ((caixaAlta(acima) && !pareceCabecalho(acima)) || acima.endsWith(':'));
    const semFormaDePagina = !NUMERO_DE_PAGINA.test(l) && (!conta || numero.every((n) => n === 1));
    if (depoisDeTitulo || semFormaDePagina) conta = { numero, linha: i };
  });
  return deItem;
}

/** A linha tem cara de cabeçalho de edital: "EDITAL Nº 1 – CONCURSO PÚBLICO", e não "Fases do edital" nem "Concurso público". */
const pareceCabecalho = (s: string): boolean =>
  /^\p{Lu}/u.test(s) &&
  !/[.;:]$/.test(s) &&
  !terminaAberta(s) &&
  /(?:^|[^\p{L}])(?:concurso p[úu]blico|edital)(?!\p{L})/iu.test(s) &&
  (/\d/.test(s) || caixaAlta(s));

/** Um cabeçalho de várias linhas tem no máximo estas, e se repete em pelo menos tantas páginas (D230). */
const LINHAS_DO_CABECALHO = 4;
const PAGINAS_DO_CABECALHO = 3;

/** A linha diz de quem é o edital: começa por nome de órgão, ou tem cara de cabeçalho (D242). */
const ORGAO =
  /^(?:prefeitura|governo|secretaria|tribunal|camara|assembleia|universidade|instituto|fundacao|conselho|companhia|defensoria|procuradoria|banca|concurso(?! de\b)|processo seletivo|edital|(?:estado|municipio|ministerio) d[aeo]s?)\b/;
const dizDeQuemE = (l: string): boolean => ORGAO.test(chaveNome(l.slice(0, 60))) || pareceCabecalho(l);

const COMECA_POR_NUMERO_DE_ITEM = /^\d{1,3}(?:\.\d{1,3})*(?:[.)]|$)/;

/**
 * Marca as outras linhas de um cabeçalho de várias (D230). Parte da linha já marcada, vizinha do número de página, e vai
 * para fora uma linha por vez: a de fora também é cabeçalho se está sempre do mesmo lado do número e junto da mesma
 * linha de dentro, se as duas aparecem no texto o mesmo número de vezes e se ela diz de quem é o edital (D242).
 */
function crescerCabecalho(linhas: string[], pagina: boolean[], total: (linha: string) => number, marcadas: boolean[]): void {
  for (const lado of [-1, 1]) {
    let dentro = linhas.flatMap((_, p) => (pagina[p] && marcadas[p + lado] ? [p + lado] : []));
    for (let n = 2; n <= LINHAS_DO_CABECALHO && dentro.length; n++) {
      /** Por texto da linha de fora: onde está e a linha de dentro; nula se não é sempre a mesma. */
      const grupos = new Map<string, { deDentro: string | null; onde: number[] }>();
      for (const d of dentro) {
        const i = d + lado;
        if (i < 0 || i >= linhas.length || pagina[i]) continue;
        const g = grupos.get(linhas[i]) ?? { deDentro: linhas[d], onde: [] };
        if (g.deDentro !== linhas[d]) g.deDentro = null;
        g.onde.push(i);
        grupos.set(linhas[i], g);
      }
      dentro = [];
      for (const [l, { deDentro, onde }] of grupos) {
        const vezes = onde.length;
        if (deDentro === null || vezes < PAGINAS_DO_CABECALHO || total(l) !== vezes || total(deDentro) !== vezes) continue;
        if (/[.,;:]$/.test(l) || comNumeroInicial(l) || COMECA_POR_NUMERO_DE_ITEM.test(l) || !dizDeQuemE(l)) continue;
        for (const i of onde) {
          marcadas[i] = true;
          dentro.push(i);
        }
      }
    }
  }
}

/**
 * As linhas que contam, sem as vazias e os números de página. O cabeçalho ou rodapé de página vem marcado, e só na
 * primeira vez de cada texto.
 */
function limpar(texto: string): Linha[] {
  const todas = texto
    .normalize('NFC')
    .replace(/\r\n?|[\f\v\u2028\u2029]/g, '\n')
    .replace(/\p{Co}/gu, '•')
    .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim());
  const cheias = todas.map((l, i) => ({ texto: l, i })).filter((x) => temAlgo(x.texto));
  const deItem = numerosDeItem(cheias.map((x) => x.texto));
  const pagina = cheias.map((x, i) => !deItem[i] && NUMERO_DE_PAGINA.test(x.texto));
  const juntoDePagina = (i: number) => !!pagina[i - 1] || !!pagina[i + 1];

  const vezes = new Map<string, { total: number; junto: number }>();
  cheias.forEach((x, i) => {
    if (pagina[i]) return;
    const v = vezes.get(x.texto) ?? { total: 0, junto: 0 };
    v.total++;
    if (juntoDePagina(i)) v.junto++;
    vezes.set(x.texto, v);
  });
  const ehCabecalho = (i: number): boolean => {
    // Número de item não é cabeçalho, mesmo se repetido ao lado do de página.
    if (!juntoDePagina(i) || SO_NUMERO.test(cheias[i].texto)) return false;
    const v = vezes.get(cheias[i].texto)!;
    return (v.total > 1 && v.junto === v.total) || pareceCabecalho(cheias[i].texto);
  };

  const cabecalhos = cheias.map((_, i) => !pagina[i] && ehCabecalho(i));
  crescerCabecalho(
    cheias.map((x) => x.texto),
    pagina,
    (l) => vezes.get(l)?.total ?? 0,
    cabecalhos,
  );

  const out: Linha[] = [];
  const mostrados = new Set<string>();
  let depoisDePagina = false;
  cheias.forEach((x, i) => {
    const cabecalho = cabecalhos[i];
    if (cabecalho && !mostrados.has(x.texto)) {
      mostrados.add(x.texto);
      out.push({ texto: x.texto, vazia: false, cabecalho });
    }
    if (pagina[i] || cabecalho) {
      depoisDePagina = true;
      return;
    }
    out.push({ texto: x.texto, vazia: x.i > 0 && !todas[x.i - 1] && !depoisDePagina, cabecalho });
    depoisDePagina = false;
  });
  return out;
}

// Parênteses que passam de uma linha ------------------------------------------

interface Parenteses {
  /** Por linha: onde fecha o parêntese que ela deixa aberto; −1 se nunca fecha ou se não deixa nenhum. */
  fechaEm: number[];
  /** Por linha que começa em "(": até que linha ele ocupa linhas inteiras; −1 se não ocupa. */
  sozinhoAte: number[];
}

/** "a)" ou "1)" no começo da linha é marcador, e não fecha parêntese nenhum. */
const MARCADOR_COM_PARENTESE = /^(?:\d{1,2}(?:\.\d{1,2})*|\p{L}|[ivxIVX]{1,5})\s?\)/u;

function lerParenteses(linhas: Linha[]): Parenteses {
  const fechaEm = linhas.map(() => -1);
  const sozinhoAte = linhas.map(() => -1);
  const abertos: { linha: number; primeiro: boolean }[] = [];
  linhas.forEach(({ texto }, i) => {
    let j = MARCADOR_COM_PARENTESE.exec(texto)?.[0].length ?? 0;
    for (; j < texto.length; j++) {
      if (texto[j] === '(') abertos.push({ linha: i, primeiro: j === 0 });
      else if (texto[j] === ')') {
        const a = abertos.pop();
        if (!a) continue;
        if (a.linha !== i) fechaEm[a.linha] = i;
        if (a.primeiro && !temAlgo(texto.slice(j + 1))) sozinhoAte[a.linha] = i;
      }
    }
  });
  for (const a of abertos) fechaEm[a.linha] = -1;
  return { fechaEm, sozinhoAte };
}

// 1. Título partido em duas ou mais linhas ----------------------------------------

/** Uma linha do texto ou um título em maiúsculas partido em várias. */
interface Trecho {
  texto: string;
  /** Primeira linha e quantas são. */
  linha: number;
  quantas: number;
  vazia: boolean;
}

const NUMERO_INICIAL = /^\d{1,2}(?:\.\d{1,2})*\s*[.)\-–]?\s+/;
/** "I – ", "IV. " ou "II) " antes do título. */
const ROMANO_INICIAL = /^(?=[IVXL])(?:XL|L?X{0,3})(?:IX|IV|V?I{0,3})\s*[.)\-–—]\s+/;
const semNumeroInicial = (s: string): string => s.replace(NUMERO_INICIAL, '').replace(ROMANO_INICIAL, '');
const comNumeroInicial = (s: string): boolean => NUMERO_INICIAL.test(s) || ROMANO_INICIAL.test(s);
const CONTINUA_TITULO = /^(?:E|OU|DE|DA|DO|DAS|DOS|EM|COM|PARA) /;
/** Até onde um título aberto em "(" busca, em minúsculas, a linha do ")". */
const LINHAS_DO_PARENTESE = 3;

/** O começo da linha, até os dois-pontos ou o primeiro número, está em maiúsculas. */
function cabecaAlta(s: string): boolean {
  const dp = doisPontos(s);
  const cabeca = dp >= 0 ? s.slice(0, dp) : s.slice(0, primeiroItem(s)?.fimDoNome ?? s.length);
  return new Caixa().ler(cabeca).semMinuscula;
}
const primeiraPalavraAlta = (s: string): boolean => {
  for (const [p] of s.matchAll(/\p{L}{2,}/gu)) if (!LIGACOES.has(p)) return p === p.toUpperCase();
  return false;
};

function juntarTitulos(linhas: Linha[], fechaEm: number[]): Trecho[] {
  const out: Trecho[] = [];
  /** Do título em construção: os pedaços, o estado das maiúsculas e se é título de seção. */
  let partes: string[] = [];
  let caixa = new Caixa();
  let secao = false;

  const continua = (l: Linha, i: number): boolean => {
    if (!partes.length) return false;
    const ultima = partes.at(-1)!;
    if (caixa.aberto) {
      const fecha = fechaEm[i - 1];
      if (fecha >= 0) return fecha - i < LINHAS_DO_PARENTESE || primeiraPalavraAlta(l.texto);
      return !l.vazia && primeiraPalavraAlta(l.texto) && !comNumeroInicial(l.texto);
    }
    if (!caixa.alta || terminaFrase(ultima) || comNumeroInicial(l.texto)) return false;
    // Na seção, basta começar em maiúsculas: "CONHECIMENTOS GERAIS –" / "APENAS para o cargo…".
    if (!cabecaAlta(l.texto) && !(secao && primeiraPalavraAlta(l.texto))) return false;
    return terminaAberta(ultima) || (!l.vazia && CONTINUA_TITULO.test(l.texto));
  };
  const fechar = () => {
    if (partes.length > 1) out.at(-1)!.texto = partes.join('');
    partes = [];
  };

  linhas.forEach((l, i) => {
    if (continua(l, i)) {
      const ultima = partes.at(-1)!;
      // "LÓGICO-" / "MATEMÁTICO": a quebra no hífen não vira espaço.
      partes.push(/\p{L}-$/u.test(ultima) && /^\p{L}/u.test(l.texto) ? l.texto : ` ${l.texto}`);
      caixa.ler(l.texto);
      out.at(-1)!.quantas++;
    } else {
      fechar();
      partes = [l.texto];
      caixa = new Caixa().ler(l.texto);
      const k = chaveNome(semNumeroInicial(l.texto).slice(0, 60));
      secao = CONHECIMENTOS.test(k) || SECAO.test(k);
      out.push({ texto: l.texto, linha: i, quantas: 1, vazia: l.vazia });
    }
    // Só um título (em maiúsculas ou de parêntese aberto depois de maiúsculas) pode continuar.
    if (!caixa.alta) fechar();
  });
  fechar();
  return out;
}

// 2 e 3. Títulos ----------------------------------------------------------------

/** De onde veio a matéria. Só "propria" é título próprio: sem nenhuma, há a segunda leitura (D231, D232 e D239). */
type Origem =
  | 'propria'
  /** "Conhecimentos gerais", "específicos" ou cargo com o conteúdo direto nele. */
  | 'secao'
  /** "MÓDULO I – LÍNGUA PORTUGUESA". */
  | 'modulo'
  /** "1. Língua Portuguesa: Crase.", só na segunda leitura. */
  | 'numero';

type Titulo =
  | { t: 'obs' }
  /**
   * `vira`: quando o título de seção vira matéria se o conteúdo vem direto nele. Os dois últimos são de módulo ou bloco,
   * e `generico` é o que pode ter matérias numeradas embaixo (D240).
   */
  | { t: 'secao'; nome: string; vira: 'nunca' | 'comOutra' | 'comNumeroOuOutra' | 'comUm' | 'comConteudo'; inicio?: number; generico?: boolean }
  /** `inicio`: onde o nome começa na linha, se o que vem antes é a ordem do módulo. */
  | { t: 'materia'; nome: string; resto: string; alta: boolean; origem: Origem; inicio?: number };

/** O título de seção é de módulo ou bloco e traz o nome da matéria. */
const ehDeModulo = (t: Titulo | undefined): boolean => t?.t === 'secao' && (t.vira === 'comUm' || t.vira === 'comConteudo');

/** Como veio a primeira matéria do texto, o que decide como as outras podem vir. */
type Estilo = 'alta' | 'nomeEUm' | 'livre';

// Comparados com a chave do título (sem acento nem pontuação).
const CONHECIMENTOS = /^conhecimentos? (?:basicos?|gerais|geral|especificos?|comuns|comum|complementar(?:es)?)\b/;
const CONHECIMENTOS_COM_CONTEUDO = /^conhecimentos? (?:gerais|geral|especificos?)\b/;
const SECAO =
  /^(?:(?:dos? )?conteudos? programaticos?|programa|anexo|modulo|bloco|cargos?|empregos?|nivel|ensino (?:fundamental|medio|superior|tecnico)|para (?:o|os|a|as|todos|todas)|(?:dos? )?objetos? de avaliacao|provas? (?:objetivas?|discursivas?|de)|disciplinas|analista|tecnico|assistente|auxiliar|agente|auditor)\b/;
const SECAO_MINUSCULA = /^(?:cargos?|anexo|modulo|bloco)\b/;
const SECAO_NUMERADA = /^(?:cargos?|anexo|modulo|bloco) (?:\d+|[ivx]+|[a-z])\b/;
const CARGO = /^(?:cargos?|empregos?|analista|tecnico|assistente|auxiliar|agente|auditor)\b/;
const OBSERVACAO = /^(?:observac(?:ao|oes)|obs|notas?|atencao)$/;

const COMECA_EM_UM = /^1(?:\.1)*\s*[.)\-–]?\s/;
const LINHA_COMECA_EM_UM = /^1(?:\.1)*\s*[.)\-–]?\s+["“'‘«(]?\p{Lu}/u;
const LINHA_COMECA_EM_NUMERO = /^\d{1,2}(?:\.\d{1,2})*\s*[.)\-–]?\s+["“'‘«(]?\p{Lu}/u;

/** "LÍNGUA PORTUGUESA 1 Crase": onde acaba o nome e começa o item 1, fora de parênteses. */
function primeiroItem(s: string): { fimDoNome: number; item: number } | null {
  let aberto = 0;
  const re = /[()]|(?<=\s)1\s?[.)\-–]?\s+["“'‘«(]?\p{Lu}/gu;
  for (let r = re.exec(s); r; r = re.exec(s)) {
    if (r[0] === '(') aberto++;
    else if (r[0] === ')') aberto = Math.max(0, aberto - 1);
    else if (!aberto) return { fimDoNome: r.index, item: r.index };
  }
  return null;
}

/** "MÓDULO I – ", "Bloco 2: ": o que vem antes do nome da matéria (D231). */
const ORDEM_DE_MODULO = /^(?:m[óo]dulo|bloco)\s+(?:\d{1,2}|[IVX]{1,5}|\p{L})\s*[-–—:]\s*(?=\p{L})/iu;

const semParenteses = (s: string): string => s.replace(/\([^()]*\)/g, '').trim();
/** O nome de "Nome: …" em minúsculas: curto, sem número, ponto nem vírgula. A vírgula vale na matéria numerada (D238). */
const nomeSimples = (nome: string, comVirgula = false): boolean => {
  const n = semParenteses(nome);
  return n.length <= 80 && !/[\d.;]/.test(n) && (comVirgula || !n.includes(','));
};

/** O nome inteiro é de Língua Portuguesa ou de Raciocínio Lógico: "Ensino de Língua Portuguesa" não é (D236). */
const AUTORIZA =
  /^(?:nocoes (?:basicas |gerais )?de )?(?:matematica (?:e )?)?(?:lingua portuguesa|portugues|raciocinio logico)(?: (?:matematico|quantitativo|analitico|instrumental))*(?: e .*)?$/;
const autoriza = (nome: string): boolean => AUTORIZA.test(chaveNome(semParenteses(nome)));

/** "1. Língua Portuguesa: …": a primeira matéria numerada, com nome que autoriza a segunda leitura. */
function comecaMateriasNumeradas(linha: string): boolean {
  const s = linha.replace(NUMERO_INICIAL, '');
  const dp = doisPontos(s);
  return numeroDeUmNivel(linha) === 1 && dp > 0 && autoriza(s.slice(0, dp));
}

interface Modulo {
  /** Onde o nome começa. */
  inicio: number;
  nome: string;
  /** O nome está em maiúsculas. */
  alto: boolean;
  /** O que vem depois do nome, na mesma linha. */
  conteudo: string;
  /** A conta começa em 1, na mesma linha ou na de baixo. */
  contaEmUm: boolean;
}

/** O nome da matéria num título de módulo ou bloco; nulo se não há nome, ou se ele é de seção ou de cargo (D231). */
function lerModulo(s: string, proxima: string): Modulo | null {
  const inicio = ORDEM_DE_MODULO.exec(s)?.[0].length;
  if (!inicio) return null;
  const titulo = s.slice(inicio);
  const alto = semMinuscula(titulo);
  const dp = doisPontos(titulo);
  const item = primeiroItem(titulo);
  let fim = titulo.length;
  let conteudo = '';
  // Em maiúsculas e com traço, o número é do título: "PARTE 1 – ESTRUTURA".
  if (item && (dp < 0 || item.fimDoNome < dp) && !(alto && /^1\s?[-–]/.test(titulo.slice(item.item)))) {
    fim = item.fimDoNome;
    conteudo = titulo.slice(item.item);
  } else if (dp >= 0) {
    const resto = titulo.slice(dp + 1).trim();
    // "SEGURIDADE: SAÚDE E TRABALHO" é tudo título, como em "CONHECIMENTOS GERAIS".
    if (!resto || !alto || COMECA_EM_UM.test(resto) || terminaFrase(resto)) {
      fim = dp;
      conteudo = resto;
    }
  }
  const nome = titulo.slice(0, fim).trim();
  const puro = semParenteses(nome);
  if (puro.length > 80 || /[\d.;]/.test(puro) || !/^\p{Lu}/u.test(puro) || !/\p{L}{2}/u.test(puro)) return null;
  const k = chaveNome(puro);
  if (CONHECIMENTOS.test(k) || SECAO.test(k) || /\b(?:cargos?|empregos?|especialidades?|nivel|niveis)\b/.test(k)) return null;
  const naDeBaixo = LINHA_COMECA_EM_UM.test(proxima) && !terminaAberta(conteudo);
  // "Parte geral" / "1 Crime.": o resto do título acaba na linha.
  if (conteudo && naDeBaixo && !terminaFrase(conteudo)) conteudo += '.';
  return { inicio, nome, alto: alto || (!!conteudo && semMinuscula(nome)), conteudo, contaEmUm: naDeBaixo || LINHA_COMECA_EM_UM.test(conteudo) };
}

/** O número de "2. Informática: …"; nulo se a linha não começa por número ou se ele tem mais de um nível. */
function numeroDeUmNivel(linha: string): number | null {
  const n = /^(\d{1,2})\s*[.)\-–]?\s/.exec(linha)?.[1];
  return n ? Number(n) : null;
}

/**
 * "…, Título" / "3 Municípios: …": o número, sem ponto, parêntese nem traço, é da palavra que acabou a linha de cima, e
 * não de matéria (D253). "Cargo A" e as palavras de ligação não pedem número (D265).
 */
const numeroDaPalavraAcima = (acima: string, linha: string): boolean => /^\d{1,2}\s+\p{L}/u.test(linha) && PEDE_NUMERO.test(acima.slice(-JANELA));

interface Contexto {
  /** A linha anterior, ou '' no começo do texto. */
  anterior: string;
  /** A anterior é um título ainda sem conteúdo. */
  depoisDeTitulo: boolean;
  /** …e é título de seção. */
  depoisDeSecao: boolean;
  /** …e é título de módulo ou bloco que traz o nome da matéria, e não de matérias numeradas embaixo dele. */
  depoisDeModulo: boolean;
  /** Nenhuma matéria aberta: começo do texto, ou nada depois do título de seção virou matéria. */
  semMateriaAberta: boolean;
  /** Alguma matéria que autoriza a segunda leitura já abriu. */
  temAutorizada: boolean;
  /** A linha seguinte, ou ''. */
  proxima: string;
  vazia: boolean;
  /** Nulo enquanto não houve matéria. */
  estilo: Estilo | null;
  /** A primeira matéria veio com marcador ("• Língua Portuguesa: …"). */
  comMarcador: boolean;
  /** …ou com número romano ("I - Língua Portuguesa: …"). */
  comRomano: boolean;
  temMateria: boolean;
  /** Segunda leitura: nenhuma matéria do texto tem título próprio (D231 e D232). */
  segunda: boolean;
  /** O número da última matéria; 0 antes da primeira e nulo depois de uma sem número. */
  numero: number | null;
  /** O último número da conta das matérias, que anda por cima da linha que não serve de matéria (D238). */
  conta: number | null;
  /** Dentro de "Conhecimentos específicos" ou de um cargo dele (D237). */
  especifico: boolean;
  /** …e as linhas numeradas dali são itens. */
  deItens: boolean;
}

/** O número continua o da última matéria ou a conta delas; o 1 só vale sem matéria aberta. */
const seguido = (n: number, c: Contexto): boolean =>
  n === 1 ? c.semMateriaAberta : n - 1 === c.numero || n - 1 === c.conta;

/** "2. Informática: Redes.", na segunda leitura: matéria, se o número continua o da anterior, ou seção (D232). */
function lerNumerada(linha: string, nome: string, resto: string, c: Contexto): Titulo | null {
  const n = numeroDeUmNivel(linha);
  const k = chaveNome(nome);
  if (n === null || SECAO_MINUSCULA.test(k) || (!c.depoisDeTitulo && numeroDaPalavraAcima(c.anterior, linha))) return null;
  if (CONHECIMENTOS.test(k) && k.replace(CONHECIMENTOS, '') === '') {
    const comConteudo = CONHECIMENTOS_COM_CONTEUDO.test(k);
    if (!resto || !comConteudo) return { t: 'secao', nome, vira: comConteudo ? 'comNumeroOuOutra' : 'nunca' };
  }
  // Antes da primeira que autoriza, "1. Língua Portuguesa: …" recomeça: a conta de cima era da introdução (D246).
  // Logo abaixo de um título, o 1 é conteúdo dele (D254).
  const recomeca = n === 1 && !c.temAutorizada && !c.depoisDeTitulo && autoriza(nome);
  // Logo depois de um título de módulo, o 1 é o começo do conteúdo dele; outro número segue a conta de antes (D248).
  if ((!seguido(n, c) && !recomeca) || (n === 1 && c.depoisDeModulo) || c.deItens) return null;
  const conteudo = resto || c.proxima;
  const comConta = COMECA_EM_UM.test(conteudo) || (conteudo.startsWith(`${n}.1`) && !/^\d/.test(conteudo.slice(`${n}.1`.length)));
  if (c.estilo === 'nomeEUm' && !comConta) return null;
  return { t: 'materia', nome, resto, alta: false, origem: 'numero' };
}

function lerTitulo(linha: string, c: Contexto): Titulo | null {
  const semMarcador = linha.replace(/^•\s*/, '');
  const marcada = semMarcador !== linha;
  const semNumero = semMarcador.replace(NUMERO_INICIAL, '');
  const numerada = semNumero !== semMarcador;
  // O romano sai do nome, mas não impede a matéria em minúsculas: "I - Língua Portuguesa: Crase."
  const s = semNumero.replace(ROMANO_INICIAL, '');
  const romana = s !== semNumero;
  const dp = doisPontos(s);
  const nome = dp >= 0 ? s.slice(0, dp).trim() : '';
  const resto = dp >= 0 ? s.slice(dp + 1).trim() : '';

  if (!numerada && !romana && dp > 0 && dp <= 20 && OBSERVACAO.test(chaveNome(nome))) return { t: 'obs' };
  // Linha que continua a anterior nunca é título.
  if (c.anterior && !c.depoisDeTitulo && (terminaAberta(c.anterior) || new Caixa().ler(c.anterior).aberto)) return null;

  // "a) ATOS NULOS" é item, e "CÓDIGO CIVIL)" fecha um parêntese aberto antes, talvez várias linhas acima.
  if (/^\p{Ll}\)\s/u.test(s) || (c.anterior && !c.depoisDeTitulo && /^[^()]*\p{L}{2}\)/u.test(s))) return null;

  const depoisDeFrase = !c.anterior || c.depoisDeTitulo || terminaFrase(c.anterior);
  const toda = caixaAlta(s);
  const nomeAlto = dp > 0 && caixaAlta(nome);
  const k = chaveNome(s.slice(0, 200));

  const alta = toda || nomeAlto;
  /** "LÍNGUA PORTUGUESA 1 Crase.": maiúsculas seguidas do item 1. */
  const item = primeiroItem(s);
  const comItem =
    item && caixaAlta(s.slice(0, item.fimDoNome))
      ? { t: 'materia' as const, nome: s.slice(0, item.fimDoNome).trim(), resto: s.slice(item.item), alta: true, origem: 'propria' as const }
      : null;

  if (CONHECIMENTOS.test(k)) {
    if (comItem && dp < 0 && CONHECIMENTOS_COM_CONTEUDO.test(k)) return { ...comItem, origem: 'secao' };
    const comeca = /^\p{Lu}+ \p{Lu}{4,}/u.test(s);
    const comConteudo = !!resto && !(toda && !COMECA_EM_UM.test(resto) && !terminaFrase(resto));
    if (comeca || nomeAlto) {
      if (!comConteudo) return { t: 'secao', nome: s, vira: CONHECIMENTOS_COM_CONTEUDO.test(k) ? 'comNumeroOuOutra' : 'nunca' };
      if (CONHECIMENTOS_COM_CONTEUDO.test(k)) return { t: 'materia', nome, resto, alta: true, origem: 'secao' };
      return { t: 'secao', nome, vira: 'nunca' };
    }
    // Em minúsculas, número no começo é de item ("3. Conhecimentos básicos de…"), e não de título. Com romano, só
    // é título se não diz mais nada: "I – Conhecimentos gerais".
    const soTitulo = k.replace(CONHECIMENTOS, '') === '' || (dp > 0 && chaveNome(nome).replace(CONHECIMENTOS, '') === '');
    // Na segunda leitura, "2. Conhecimentos Específicos", sozinho na linha e com matéria aberta, também é título (D247 e D255).
    const tituloNumerado =
      c.segunda && !c.semMateriaAberta && c.estilo !== 'alta' && numeroDeUmNivel(linha) !== null && /^conhecimentos? especificos?$/.test(k);
    if ((!numerada || tituloNumerado) && (!romana || soTitulo) && (dp >= 0 ? nome : s).length <= 60 && !/[.;,]$/.test(resto ? '' : s)) {
      const vira = CONHECIMENTOS_COM_CONTEUDO.test(k) ? 'comNumeroOuOutra' : 'nunca';
      if (!resto) return { t: 'secao', nome: s, vira };
      if (depoisDeFrase || c.vazia) return vira === 'nunca' ? { t: 'secao', nome, vira } : { t: 'materia', nome, resto, alta: false, origem: 'secao' };
    }
  }

  const nova = depoisDeFrase || c.anterior.length <= LINHA_CURTA;
  const modulo = lerModulo(s, c.proxima);
  // Na primeira leitura, o que tem conteúdo na linha e não tem a conta em 1 segue as regras comuns, abaixo.
  if (modulo && (c.estilo !== 'alta' || modulo.alto) && (c.segunda || modulo.contaEmUm || !modulo.conteudo)) {
    // Em minúsculas, precisa começar um parágrafo ou trazer a conta. Com marcador, é item, salvo se as matérias vêm com ele.
    const comeca =
      marcada && !c.comMarcador ? !c.estilo && depoisDeFrase : modulo.contaEmUm || depoisDeFrase || c.vazia || (c.segunda && nova);
    if ((modulo.alto && semMinuscula(s.slice(0, modulo.inicio))) || (!numerada && !romana && comeca)) {
      const inicio = linha.length - s.length + modulo.inicio;
      if (!modulo.conteudo) {
        const generico = c.segunda && !autoriza(modulo.nome) && comecaMateriasNumeradas(c.proxima);
        return { t: 'secao', nome: modulo.nome, vira: c.segunda ? 'comConteudo' : 'comUm', inicio, generico };
      }
      return { t: 'materia', nome: modulo.nome, resto: modulo.conteudo, alta: modulo.alto, origem: 'modulo', inicio };
    }
  }

  const secaoMinuscula =
    !alta && !numerada && !romana && SECAO_MINUSCULA.test(k) && (depoisDeFrase || c.vazia) && s.length <= 120 && (SECAO_NUMERADA.test(k) || !/[.;,]$/.test(s));
  if ((alta && SECAO.test(k)) || secaoMinuscula) {
    const cargo = CARGO.test(k);
    // "ANALISTA: 1 Atos." traz o conteúdo na linha; "CARGO 1: Analista", só o nome do cargo.
    const conteudo = !!resto && (COMECA_EM_UM.test(resto) || (!toda && !/^(?:cargos?|empregos?|anexo|modulo|bloco)\b/.test(k)));
    if (cargo && conteudo && c.temMateria) return { t: 'materia', nome, resto, alta, origem: 'secao' };
    return { t: 'secao', nome: s, vira: cargo && !conteudo ? 'comOutra' : 'nunca' };
  }

  if (nomeAlto) {
    // "DIREITO PENAL: PARTE GERAL" / "1 Crime.": o resto do título acaba na linha, mesmo comprida, e a conta começa na outra.
    const acaba = (toda || !COMECA_EM_UM.test(resto)) && !!resto && !terminaFrase(resto) && !terminaAberta(resto) && LINHA_COMECA_EM_UM.test(c.proxima);
    return { t: 'materia', nome, resto: acaba ? `${resto}.` : resto, alta: true, origem: 'propria' };
  }
  // Com traço, o número é do título: "PARTE 1 – ESTRUTURA TEXTUAL".
  if (comItem && dp < 0 && !/^1\s?[-–]/.test(comItem.resto)) return comItem;
  if (toda && dp < 0 && !/[,;]$/.test(s) && (!s.endsWith('.') || depoisDeFrase || c.vazia)) return { t: 'materia', nome: s, resto: '', alta: true, origem: 'propria' };
  if (comItem) return comItem;

  // Em minúsculas, só se a primeira matéria do texto não veio em maiúsculas.
  // Depois do número sozinho na linha vem o texto do item, e não um título.
  if (c.estilo === 'alta' || SO_NUMERO.test(c.anterior) || !/^\p{Lu}/u.test(s)) return null;
  if (numerada) return c.segunda && !marcada && !romana && dp > 0 && nomeSimples(nome, !c.especifico) ? lerNumerada(linha, nome, resto, c) : null;
  // Marcador é de item, a não ser que as matérias venham com ele.
  if (c.estilo && ((marcada && !c.comMarcador) || (romana && !c.comRomano))) return null;
  const comUm = COMECA_EM_UM.test(resto || c.proxima);
  const serve =
    dp > 0
      ? nova && nomeSimples(nome) && (c.estilo !== 'nomeEUm' || comUm || c.depoisDeSecao)
      : s.length <= 60 && !/[.,;:!?]$/.test(s) && LINHA_COMECA_EM_UM.test(c.proxima);
  if (!serve) return null;
  // "Conteúdo Programático" / "1. Língua Portuguesa: …": é o título das matérias numeradas, como o módulo genérico (D252).
  // Na primeira leitura ainda é matéria, mas não vale como título próprio: assim há a segunda.
  const generico = !resto && !autoriza(s) && comecaMateriasNumeradas(c.proxima);
  if (generico && c.segunda) return { t: 'secao', nome: s, vira: 'nunca' };
  return { t: 'materia', nome: dp > 0 ? nome : s, resto, alta: false, origem: generico ? 'secao' : modulo ? 'modulo' : 'propria' };
}

// Nomes (D214) ------------------------------------------------------------------

/** Palavras comuns de até 3 letras. As outras, sem acento nem cedilha, são tratadas como sigla: "SUS", "TI" (D223). */
const PALAVRAS_CURTAS = new Set('ATO BEM COR LEI LUZ MAR RIO SER SOL SOM SUL USO VIA'.split(' '));
const pareceSigla = (p: string): boolean => /^[A-Z]{1,3}$/.test(p) && !PALAVRAS_CURTAS.has(p);
/** Fim do nome, pontuação ou traço com espaço. */
const FIM_DE_PARTE = /^(?:$|\s*[,;:]|\s+[-–—]|[-–—]\s)/;

const ROMANO = /^(?=[IVXLCDM])M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;

/** O parêntese que fala de cargo, nível ou especialidade: onde começa e acaba cada um. */
function parentesesDeCargo(s: string): [number, number][] {
  const out: [number, number][] = [];
  let aberto = 0;
  let ini = 0;
  const conferir = (fim: number) => {
    if (/(?:^| )(?:cargos?|nivel|niveis|especialidades?)(?: |$)/.test(chaveNome(s.slice(ini, fim)))) out.push([ini, fim]);
  };
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(' && !aberto++) ini = i;
    else if (s[i] === ')' && aberto && !--aberto) conferir(i + 1);
  }
  if (aberto) conferir(s.length);
  return out;
}

function nomeMateria(bruto: string): string {
  let s = '';
  let de = 0;
  for (const [ini, fim] of parentesesDeCargo(bruto)) {
    s += bruto.slice(de, ini);
    de = fim;
  }
  s = aparar((s + bruto.slice(de)).replace(/\s+/g, ' '), ' .:;,–—-', ' .:;,–—-');
  if (!caixaAlta(s)) return s;
  let primeira = true;
  return s.replace(/\([^)]*\)|\p{L}+/gu, (p, onde: number) => {
    if (p[0] === '(') return p;
    const comeco = primeira;
    primeira = false;
    if (ehLetraDeOrdem(p, s.slice(Math.max(0, onde - 12), onde)) && FIM_DE_PARTE.test(s.slice(onde + 1, onde + 4))) return p;
    const b = p.toLowerCase();
    if (LIGACOES.has(b)) return comeco ? b[0].toUpperCase() + b.slice(1) : b;
    if (pareceSigla(p) || ROMANO.test(p)) return p;
    return p[0] + b.slice(1);
  });
}

/** Assunto e tópico mantêm a grafia do edital, com a primeira letra maiúscula e sem a pontuação das pontas. */
const nomeItem = (s: string): string =>
  aparar(s.replace(/\s+/g, ' '), ' -–—•.;:,', ' .;:,').replace(/^(["“'‘«(]?)(\p{Ll})/u, (_, a: string, l: string) => a + l.toUpperCase());

const EH_BASE = /\b(?:lingua portuguesa|portugues|raciocinio logico)\b/;

// 4. Itens com numeração -----------------------------------------------------------

interface Marca {
  /** "1.2" → [1, 2]. */
  numero: number[];
  /** Onde começa o número e onde começa o texto do item. */
  ini: number;
  texto: number;
}

/** Depois destas palavras, o número é de lei, artigo ou parte de um texto. */
const PEDE_NUMERO =
  /(?:^|[\s(])(?:n[º°.o]?|n[úu]mero|arts?\.?|artigo|lei|decreto|complementar|resolu[çc][ãa]o|portaria|s[úu]mula|emenda|cap[íi]tulo|t[íi]tulo|se[çc][ãa]o|anexo|item|inciso|§)\s*$/iu;
/** …e depois destas, de data ou intervalo. */
const PEDE_DATA = /(?:^|[\s(])(?:e|ou|de|do|da|a|at[ée])\s*$/iu;
const JANELA = 40;

/**
 * O número continua a contagem? O próximo do mesmo nível, o primeiro de um nível abaixo ou o próximo de um nível
 * acima; e, só depois de pontuação, pulando um.
 */
function continuaSequencia(ultimo: number[], n: number[], depoisDePontuacao: boolean): boolean {
  let igual = 0;
  while (igual < n.length && igual < ultimo.length && n[igual] === ultimo[igual]) igual++;
  if (igual < n.length) {
    const abaixo = n.slice(igual + 1);
    const pulados = n[igual] - (ultimo[igual] ?? 0) - 1 + abaixo.length;
    if (n[igual] > (ultimo[igual] ?? 0) && abaixo.every((x) => x === 1) && (pulados === 0 || (pulados === 1 && depoisDePontuacao))) return true;
  }
  // Um novo "1" recomeça a conta.
  return depoisDePontuacao && n.length === 1 && n[0] === 1;
}

function numeracao(txt: string): Marca[] {
  // Número de até 3 algarismos por nível, com o texto logo depois em maiúscula, aspas ou parêntese.
  const re = /(^|[\s.;:)])(\d{1,3}(?:\.\s?\d{1,3}){0,7})(\s?[.)]|\s?[-–—](?=\s))?(\s*)(?=["“'‘«(]|\p{Lu})/gu;
  const out: Marca[] = [];
  let ultimo: number[] | null = null;
  for (let r = re.exec(txt); r; r = re.exec(txt)) {
    const [tudo, antes, escrito, separador, espaco] = r;
    const ini = r.index + antes.length;
    const texto = r.index + tudo.length;
    const numero = escrito.split('.').map(Number);
    if (!separador && !espaco && numero.length === 1) continue;
    // "7 (sete)" é número por extenso, e não item.
    if (!separador && /^\(\p{Ll}+\)/u.test(txt.slice(texto, texto + JANELA))) continue;
    const janela = txt.slice(Math.max(0, ini - JANELA), ini);
    const comeco = ini === 0;
    const pontuacao = comeco || /[.;:)]\s*$/.test(janela);
    // Sozinho na linha, é o número que a limpeza guardou por ser de item (D222).
    const sozinho = /\n\s*$/.test(janela) && espaco.includes('\n');
    const vale =
      (sozinho || !(PEDE_NUMERO.test(janela) || PEDE_DATA.test(janela))) &&
      (ultimo
        ? continuaSequencia(ultimo, numero, pontuacao)
        : comeco || ((pontuacao || /\n\s*$/.test(janela)) && numero.every((x) => x === 1)));
    if (vale) {
      out.push({ numero, ini, texto });
      ultimo = numero;
    } else {
      // "art. 225. 2 Crase": o 225 é do artigo, e o 2 é item. Tenta de novo depois do espaço de dentro do número.
      const dentro = escrito.search(/\s/);
      if (dentro >= 0) re.lastIndex = ini + dentro;
    }
  }
  return out;
}

// 5 e 6. Itens sem numeração e linhas quebradas ----------------------------------------

interface ItemBruto {
  nome: string;
  topicos: string[];
}

/** Marcador no começo da linha: -, –, •, *, a), I -. */
const MARCADOR = /^(?:[•●▪■◦*·]\s*|[-–—]\s+|\p{L}\)\s+|[IVX]{1,5}\s*(?:[-–—]|[.)])\s+)/u;

/** Junta as linhas de um bloco. A quebra vira espaço, ou "\n" onde começa outro item. */
function juntarLinhas(linhas: string[]): string {
  const partes: string[] = [];
  let ant = '';
  /** Dentro de um item com marcador. */
  let noMarcador = false;
  for (const inteira of linhas) {
    // No meio do parágrafo, só "•" separa.
    for (const pedaco of inteira.split(/(?=[•●▪■◦])/)) {
      const l = pedaco.trim();
      if (!temAlgo(l)) continue;
      const marcada = MARCADOR.test(l);
      const minuscula = /^\p{Ll}/u.test(l);
      const itemSozinho = ant.length <= LINHA_CURTA && !terminaAberta(ant) && !/[.;:!?]$/.test(ant) && !new Caixa().ler(ant).aberto;
      if (!ant) partes.push(l);
      else if (/\p{L}-$/u.test(ant) && minuscula) {
        partes.push(partes.pop()!.slice(0, -1), l);
      } else if (marcada || (!minuscula && (itemSozinho || (noMarcador && terminaFrase(ant) && /[.;]$/.test(ant) && /^["“'‘«(]?\p{Lu}/u.test(l))))) {
        partes.push('\n', l);
        noMarcador = false;
      } else partes.push(' ', l);
      noMarcador ||= marcada;
      ant = l;
    }
  }
  return partes.join('');
}

/** Posições dentro de parênteses casados: ali nada separa itens. */
function dentroDeParenteses(s: string): Uint8Array {
  const muda = new Int32Array(s.length + 1);
  const abertos: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '(') abertos.push(i);
    else if (s[i] === ')' && abertos.length) {
      muda[abertos.pop()!]++;
      muda[i]--;
    }
  }
  const dentro = new Uint8Array(s.length);
  for (let i = 0, n = 0; i < s.length; i++) {
    n += muda[i];
    dentro[i] = n > 0 ? 1 : 0;
  }
  return dentro;
}

/** Cada frase é um assunto; "Nome: a; b; c." é um assunto com tópicos; ";" sem "Nome:" separa assuntos. */
function frases(txt: string): ItemBruto[] {
  const dentro = dentroDeParenteses(txt);
  const out: ItemBruto[] = [];
  const depoisDoPonto = /\s+["“'‘«(]?[\p{Lu}\d]/uy;
  const acabaFrase = (i: number): boolean => {
    if (txt[i] === '\n') return true;
    if (txt[i] !== '.') return false;
    depoisDoPonto.lastIndex = i + 1;
    return (i + 1 === txt.length || depoisDoPonto.test(txt)) && !ABREVIACAO.test(txt.slice(Math.max(0, i - 11), i + 1));
  };
  let ini = 0;
  let partes: string[] = [];
  for (let i = 0; i <= txt.length; i++) {
    const fim = i === txt.length || (!dentro[i] && acabaFrase(i));
    if (!fim && (txt[i] !== ';' || dentro[i])) continue;
    partes.push(txt.slice(ini, i));
    ini = i + 1;
    if (!fim) continue;
    const dp = partes.length > 1 ? doisPontos(partes[0], true) : -1;
    if (dp > 0) out.push({ nome: partes[0].slice(0, dp), topicos: [partes[0].slice(dp + 1), ...partes.slice(1)] });
    else for (const nome of partes) out.push({ nome, topicos: [] });
    partes = [];
  }
  return out.filter((x) => temAlgo(x.nome) || x.topicos.some(temAlgo));
}

function semNumeracao(txt: string): ItemBruto[] {
  const out: ItemBruto[] = [];
  /** O assunto que recebe os itens com marcador; nulo enquanto não houve assunto sem marcador. */
  let pai = null as ItemBruto | null;
  let soltas: string[] = [];
  const despejar = () => {
    if (!soltas.length) return;
    for (const x of frases(soltas.join('\n'))) out.push(x);
    soltas = [];
    pai = out.at(-1) ?? null;
  };
  for (const l of txt.split('\n')) {
    if (!MARCADOR.test(l)) {
      soltas.push(l);
      continue;
    }
    despejar();
    const item = l.replace(MARCADOR, '');
    if (pai) pai.topicos.push(item);
    else for (const x of frases(item)) out.push(x);
  }
  despejar();
  return out;
}

/** Os assuntos e tópicos de um bloco de conteúdo, como estão no texto. */
function lerItens(linhas: string[]): ItemBruto[] {
  const txt = juntarLinhas(linhas);
  const marcas = numeracao(txt);
  if (!marcas.length) return semNumeracao(txt);
  const out = marcas[0].ini ? semNumeracao(txt.slice(0, marcas[0].ini)) : [];
  // O primeiro nível é o do primeiro número; os de baixo são tópicos, em sequência.
  const nivel = marcas[0].numero.length;
  let assunto: ItemBruto | null = null;
  marcas.forEach((m, i) => {
    const [nome, ...outras] = txt.slice(m.texto, marcas[i + 1]?.ini ?? txt.length).split('\n');
    const partes = [nome];
    const comMarcador: string[] = [];
    for (const l of outras) {
      if (MARCADOR.test(l)) comMarcador.push(l.replace(MARCADOR, ''));
      else if (comMarcador.length) comMarcador.push(`${comMarcador.pop()} ${l}`);
      else partes.push(l);
    }
    const texto = partes.join(' ');
    if (assunto && m.numero.length > nivel) assunto.topicos.push(texto);
    else out.push((assunto = { nome: texto, topicos: [] }));
    for (const t of comMarcador) assunto.topicos.push(t);
  });
  return out;
}

// Montagem ------------------------------------------------------------------------

/** Um título de matéria e as linhas de conteúdo dele. A matéria repetida tem mais de um. */
interface Bloco {
  origem: Origem;
  /** Veio de título de módulo ou numerado, com nome que faz valer a segunda leitura (D236). */
  autoriza: boolean;
  /** Linhas do texto que vão para a lista se o bloco der algum assunto. */
  linhas: number[];
  conteudo: string[];
}
interface EmMontagem {
  nome: string;
  blocos: Bloco[];
}

/**
 * As linhas de um título que puseram algo no nome ou no conteúdo: não conta a que só tem parêntese retirado ou a ordem
 * do módulo, que vai até `inicio`.
 */
function linhasDoTitulo(t: Trecho, linhas: Linha[], inicio: number): number[] {
  if (t.quantas === 1) return [t.linha];
  const tirados: [number, number][] = [[0, inicio], ...parentesesDeCargo(t.texto)];
  const out: number[] = [];
  let ini = 0;
  for (let n = 0; n < t.quantas; n++) {
    const { texto } = linhas[t.linha + n];
    ini = t.texto.indexOf(texto, ini);
    const fim = ini + texto.length;
    let sobra = '';
    let de = ini;
    for (const [a, b] of tirados) {
      if (b <= de || a >= fim) continue;
      sobra += t.texto.slice(de, Math.max(de, a));
      de = Math.min(fim, b);
    }
    if (temAlgo(sobra + t.texto.slice(de, fim))) out.push(t.linha + n);
    ini = fim;
  }
  return out;
}

/** O título de seção vira matéria com este conteúdo logo abaixo? `outra`: já houve matéria. */
function viraMateria(vira: Extract<Titulo, { t: 'secao' }>['vira'], outra: boolean, conteudo: string): boolean {
  if (vira === 'comConteudo') return true;
  if (vira === 'comUm') return LINHA_COMECA_EM_UM.test(conteudo);
  if (vira === 'nunca') return false;
  return outra || (vira === 'comNumeroOuOutra' && LINHA_COMECA_EM_NUMERO.test(conteudo));
}

/** O que as duas leituras têm em comum. */
interface Preparado {
  linhas: Linha[];
  trechos: Trecho[];
  sozinhoAte: number[];
}
function preparar(linhas: Linha[]): Preparado {
  const { fechaEm, sozinhoAte } = lerParenteses(linhas);
  return { linhas, trechos: juntarTitulos(linhas, fechaEm), sozinhoAte };
}

/** A linha traz o item "1", no começo dela ou de uma frase: a matéria tem numeração própria. */
const TRAZ_ITEM_UM = /(?:^|[.;:)]\s)1\s?[.)\-–]?\s+["“'‘«(]?\p{Lu}/u;

interface Separadas {
  materias: EmMontagem[];
  /** Os títulos dos trechos específicos em que as linhas numeradas são itens, pela posição em `trechos` (D237). */
  comItens: Set<number>;
}

/**
 * Separa o texto em matérias, cada uma com as linhas dela. O que não entra em nenhuma fica de fora. O sinal de que um
 * trecho específico é de itens vem depois das linhas que ele muda: `itensEm` traz os achados numa passada anterior.
 */
function separarMaterias({ linhas, trechos, sozinhoAte }: Preparado, segunda: boolean, itensEm = new Set<number>()): Separadas {
  const comItens = new Set<number>();
  const porChave = new Map<string, EmMontagem>();
  let estilo: Estilo | null = null;
  let comMarcador = false;
  let comRomano = false;
  let numero: number | null = 0;
  let conta: number | null = 0;
  /** A matéria aberta tem numeração própria: um número nela não é da conta das matérias. */
  let contaPropria = false;
  let temAutorizada = false;
  let sobEspecificos = false;
  /** O título do trecho específico em que se está. */
  let especifico: number | null = null;
  /** Título que ainda espera conteúdo. */
  let pendente: { titulo: Exclude<Titulo, { t: 'obs' }>; trecho: Trecho } | null = null;
  let atual: Bloco | null = null;
  let naObservacao = false;
  let anterior = '';
  let depoisDeTitulo = false;
  let puladaAte = -1;

  const abrir = (nomeBruto: string, trecho: Trecho, origem: Origem, inicio = 0) => {
    numero = conta = numeroDeUmNivel(trecho.texto);
    contaPropria = false;
    const nome = nomeMateria(nomeBruto);
    const k = chaveNome(nome);
    let m = porChave.get(k);
    if (!m) porChave.set(k, (m = { nome, blocos: [] }));
    if (!estilo) {
      comMarcador = trecho.texto.startsWith('•');
      comRomano = ROMANO_INICIAL.test(trecho.texto.replace(/^•\s*/, '').replace(NUMERO_INICIAL, ''));
    }
    const achada = origem === 'modulo' || (origem === 'numero' && especifico === null);
    const autorizaLeitura = achada && autoriza(nome);
    temAutorizada ||= autorizaLeitura;
    m.blocos.push((atual = { origem, autoriza: autorizaLeitura, linhas: linhasDoTitulo(trecho, linhas, inicio), conteudo: [] }));
  };

  /** O texto do trecho. O número de item sozinho na linha vem com o texto dele, que está na de baixo. */
  const comItemDeBaixo = (i: number): string => {
    const s = trechos[i]?.texto ?? '';
    return SO_NUMERO.test(s) ? `${s} ${trechos[i + 1]?.texto ?? ''}` : s;
  };

  trechos.forEach((x, i) => {
    if (x.linha <= puladaAte) return;
    // Parêntese em linhas próprias logo depois do título: fica de fora.
    if (pendente && depoisDeTitulo && sozinhoAte[x.linha] >= 0) {
      puladaAte = sozinhoAte[x.linha];
      return;
    }
    const proxima = comItemDeBaixo(i + 1);
    const t = lerTitulo(x.texto, {
      anterior,
      depoisDeTitulo,
      depoisDeSecao: depoisDeTitulo && pendente?.titulo.t === 'secao',
      temAutorizada,
      semMateriaAberta: !atual && pendente?.titulo.t !== 'materia',
      depoisDeModulo: depoisDeTitulo && pendente?.titulo.t === 'secao' && ehDeModulo(pendente.titulo) && !pendente.titulo.generico,
      proxima,
      vazia: x.vazia,
      estilo: pendente?.titulo.t === 'materia' && pendente.titulo.alta ? 'alta' : estilo,
      comMarcador,
      comRomano,
      temMateria: porChave.size > 0,
      segunda,
      numero,
      conta,
      especifico: especifico !== null,
      deItens: especifico !== null && itensEm.has(especifico),
    });
    const acima = depoisDeTitulo ? '' : anterior;
    anterior = x.texto;
    depoisDeTitulo = false;
    if (t?.t === 'obs') {
      naObservacao = true;
      return;
    }
    if (t) {
      naObservacao = false;
      atual = null;
      if (t.t === 'secao' || t.origem !== 'numero') {
        const k = chaveNome(t.nome.slice(0, 60));
        if (CONHECIMENTOS.test(k)) sobEspecificos = /^conhecimentos? especificos?\b/.test(k);
        const viraria = t.t === 'secao' && (t.vira === 'comNumeroOuOutra' || (t.vira === 'comOutra' && porChave.size > 0));
        especifico = sobEspecificos && viraria ? i : null;
      }
      if (t.t === 'materia' && t.resto) {
        abrir(t.nome, x, t.origem, t.inicio);
        atual!.conteudo.push(t.resto);
        contaPropria = TRAZ_ITEM_UM.test(t.resto);
        estilo ??= t.alta ? 'alta' : COMECA_EM_UM.test(t.resto) ? 'nomeEUm' : 'livre';
        pendente = null;
      } else {
        // Título seguido de outro título: vale o último. O número dele conta, mesmo sem conteúdo.
        const n = numeroDeUmNivel(x.texto);
        if (t.t === 'materia') numero = conta = n;
        else conta = n ?? conta;
        pendente = { titulo: t, trecho: x };
        depoisDeTitulo = true;
      }
      return;
    }
    const naObs = naObservacao && !x.vazia;
    naObservacao = naObs;
    if (pendente && !naObs) {
      const { titulo, trecho } = pendente;
      pendente = null;
      const deModulo = ehDeModulo(titulo);
      if (titulo.t === 'materia' || viraMateria(titulo.vira, porChave.size > 0, comItemDeBaixo(i))) {
        abrir(titulo.nome, trecho, titulo.t === 'materia' ? titulo.origem : deModulo ? 'modulo' : 'secao', titulo.inicio);
        const alta = titulo.t === 'materia' ? titulo.alta : deModulo ? semMinuscula(titulo.nome) : caixaAlta(titulo.nome);
        estilo ??= alta ? 'alta' : trecho.texto.endsWith(':') && COMECA_EM_UM.test(comItemDeBaixo(i)) ? 'nomeEUm' : 'livre';
      }
    }
    // A conta das matérias anda também pela linha que vai ficar de fora. Sem matéria aberta, o 1 a recomeça.
    const linha = comItemDeBaixo(i);
    const n = numeroDeUmNivel(linha);
    contaPropria ||= TRAZ_ITEM_UM.test(linha);
    const naConta =
      !(atual && contaPropria) &&
      !terminaAberta(acima) &&
      !numeroDaPalavraAcima(acima, linha) &&
      (n === 1 || n === (conta ?? 0) + 1) &&
      LINHA_COMECA_EM_NUMERO.test(linha);
    if (naConta) conta = n;
    if (naObs || !atual) return;
    // "3. Lei nº 8.112/1990." na conta, ou "1.1 …" depois de "1. Nome: texto": o trecho é de itens.
    if (especifico !== null && numero !== null && atual.origem === 'numero') {
      const subitem = atual.conteudo.length > 0 && !/^\d/.test(atual.conteudo[0]) && linha.startsWith(`${numero}.1`) && !/^\d/.test(linha.slice(`${numero}.1`.length));
      if (naConta || subitem) comItens.add(especifico);
    }
    for (let n = 0; n < x.quantas; n++) atual.linhas.push(x.linha + n);
    atual.conteudo.push(x.texto);
  });
  return { materias: [...porChave.values()], comItens };
}

/** Junta os iguais (D202): o repetido soma os subitens ao primeiro, que mantém a grafia. */
class Assuntos {
  readonly lista: AssuntoLido[] = [];
  private porChave = new Map<string, { assunto: AssuntoLido; topicos: Set<string> }>();

  /** Devolve se o item tinha nome. Um número só não é nome: é de página, guardado como se fosse de item. */
  juntar(bruto: ItemBruto): boolean {
    const nome = nomeItem(bruto.nome);
    const k = chaveNome(nome);
    // "...: reticências; supressão.": sem nome de assunto, cada subitem é um (D256).
    if (!k) return bruto.topicos.map((t) => this.juntar({ nome: t, topicos: [] })).includes(true);
    if (SO_NUMERO.test(nome) && !bruto.topicos.length) return false;
    let e = this.porChave.get(k);
    if (!e) {
      e = { assunto: { nome, topicos: [] }, topicos: new Set() };
      this.porChave.set(k, e);
      this.lista.push(e.assunto);
    }
    for (const b of bruto.topicos) {
      const t = nomeItem(b);
      const kt = chaveNome(t);
      if (!kt || e.topicos.has(kt)) continue;
      e.topicos.add(kt);
      e.assunto.topicos.push(t);
    }
    return true;
  }
}

interface Leitura {
  materias: MateriaLida[];
  usadas: Set<Linha>;
  /** Alguma matéria que ficou tem título próprio: não veio de seção, cargo, módulo nem número. */
  temTituloProprio: boolean;
  /** Alguma matéria que ficou faz valer a segunda leitura. */
  autorizada: boolean;
}

function montarMaterias(linhas: Linha[], separadas: EmMontagem[]): Leitura {
  const r: Leitura = { materias: [], usadas: new Set(), temTituloProprio: false, autorizada: false };
  for (const m of separadas) {
    const assuntos = new Assuntos();
    for (const b of m.blocos) {
      let deuAlgo = false;
      for (const item of lerItens(b.conteudo)) deuAlgo = assuntos.juntar(item) || deuAlgo;
      if (!deuAlgo) continue;
      for (const l of b.linhas) r.usadas.add(linhas[l]);
      r.temTituloProprio ||= b.origem === 'propria';
      r.autorizada ||= b.autoriza;
    }
    const { lista } = assuntos;
    if (!lista.length) continue;
    const mesmoNome = !lista.some((a) => a.topicos.length);
    if (mesmoNome) for (const a of lista) a.topicos.push(a.nome);
    r.materias.push({ nome: m.nome, faixaBase: EH_BASE.test(chaveNome(m.nome)), mesmoNome, assuntos: lista });
  }
  return r;
}

/** Lê o conteúdo programático. Sem nenhuma matéria com conteúdo, `materias` vem vazia, e o texto é recusado. */
export function lerEdital(texto: string): EditalLido {
  const todas = limpar(texto);
  const linhas = todas.filter((l) => !l.cabecalho);
  const preparado = preparar(linhas);
  let leitura = montarMaterias(linhas, separarMaterias(preparado, false).materias);
  if (!leitura.temTituloProprio) {
    // Nenhuma matéria com título próprio: aceita também o módulo com qualquer conteúdo e "1. Nome: …", mas só se uma das
    // achadas assim é Língua Portuguesa ou Raciocínio Lógico. Sem ela, nada separa a matéria de um item (D236).
    let separadas = separarMaterias(preparado, true);
    if (separadas.comItens.size) separadas = separarMaterias(preparado, true, separadas.comItens);
    if (separadas.materias.some((m) => m.blocos.some((b) => b.autoriza))) {
      const segunda = montarMaterias(linhas, separadas.materias);
      if (segunda.autorizada) leitura = segunda;
    }
  }
  return { materias: leitura.materias, fora: todas.filter((l) => !leitura.usadas.has(l)).map((l) => l.texto) };
}
