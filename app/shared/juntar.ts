// Juntar o edital em tela com o texto lido, ao acrescentar ou trocar (história 8.2), e dizer o que entra e o que sai.
// Funções puras. Regras nas D201, D202, D206, D220, D225 a D228, D234, D235, D251, D257 e D258.
//
// Na edição entra também o edital salvo: "guardado" é o item salvo cujo id não está em lugar nenhum da tela.
//
// Casar é por nome (`chaveNome`), sempre dentro do mesmo pai; contar é por `chave`, nunca por nome nem id. O item casado
// é o próprio item da tela: mantém chave, id, nome, peso e Base, e com eles os registros. Um casamento errado não apaga
// registro, mas o tira de vista.
import { plural } from './cadastro.ts';
import { chaveNome, type AssuntoLido, type MateriaLida } from './importar.ts';

// A forma dos itens da tela (`MateriaT` e os de dentro, em web/src/api.ts).
export interface TopicoTela {
  chave: string;
  id?: number;
  nome: string;
}
export interface AssuntoTela {
  chave: string;
  id?: number;
  nome: string;
  topicos: TopicoTela[];
}
export interface MateriaTela {
  chave: string;
  id?: number;
  nome: string;
  pesoTexto: string;
  peso: number | null;
  faixaBase: boolean;
  assuntos: AssuntoTela[];
}

export type Jeito = 'acrescentar' | 'trocar';

/** Item sem nome não participa da importação: ela não o tira, não o casa e não o conta (D225). */
const temNome = (x: { nome: string }): boolean => x.nome.trim() !== '';

// Juntar ----------------------------------------------------------------------

export interface Juncao {
  edital: MateriaTela[];
  /** Matérias novas que entraram com Base marcada, na ordem da lista. */
  base: string[];
  /** Algum assunto ganhou um tópico novo de mesmo nome (D206). */
  mesmoNome: boolean;
  /** Ao trocar, ficou ou, nos dois modos, voltou algum tópico que o texto não traz, de nome diferente do assunto (D235, D251). */
  ficaramTopicos: boolean;
}

/** Une à tela o que está salvo e saiu dela, no fim da lista do próprio pai. O mesmo item é o de mesmo id. Não modifica nada. */
function comGuardados(tela: MateriaTela[], salvo: MateriaTela[]): MateriaTela[] {
  const tudo = structuredClone(tela);
  const porId = <T extends { id?: number }>(l: T[]) => new Map(l.map((x) => [x.id, x]));
  const materias = porId(tudo);
  const assuntos = porId(tudo.flatMap((m) => m.assuntos));
  const topicos = porId(tudo.flatMap((m) => m.assuntos.flatMap((a) => a.topicos)));
  for (const sm of salvo) {
    let m = materias.get(sm.id);
    if (!m) tudo.push((m = { ...sm, assuntos: [] }));
    for (const sa of sm.assuntos) {
      let a = assuntos.get(sa.id);
      if (!a) m.assuntos.push((a = { ...sa, topicos: [] }));
      for (const st of sa.topicos) if (!topicos.has(st.id)) a.topicos.push({ ...st });
    }
  }
  return tudo;
}

const chavesDe = (edital: MateriaTela[]): Set<string> =>
  new Set(edital.flatMap((m) => [m, ...m.assuntos.flatMap((a) => [a, ...a.topicos])]).map((x) => x.chave));

/** Os itens de mesmo nome, na ordem da lista. Nome sem letra nem número não é igual a nenhum outro. */
function agrupar<T extends { nome: string }>(itens: T[]): Map<string, T[]> {
  const grupos = new Map<string, T[]>();
  for (const x of itens) {
    const k = chaveNome(x.nome);
    if (!k) continue;
    const g = grupos.get(k);
    if (g) g.push(x);
    else grupos.set(k, [x]);
  }
  return grupos;
}

/**
 * A tela com os guardados que o texto traz de volta (D251), procurados por nome dentro dos pais iguais. Volta o próprio
 * item, com chave, id, nome, peso e Base, e só com o que o texto tem dentro dele. `ficaram`: voltou, de assunto que o
 * texto não subdivide, tópico de nome diferente do dele.
 */
function trazerDeVolta(tela: MateriaTela[], tudo: MateriaTela[], lidas: MateriaLida[]): { edital: MateriaTela[]; ficaram: boolean } {
  const naTela = chavesDe(tela);
  const fica = new Set(naTela);
  let ficaram = false;

  /** Dos iguais, os que estão em tela e os guardados. A tela vem primeiro: com um igual não salvo nela, os guardados não contam. */
  const procurar = <T extends { chave: string; id?: number; nome: string }>(itens: T[]) => {
    const grupos = agrupar(itens);
    return (nome: string): { daTela: T[]; guardados: T[]; iguais: T[] } => {
      const todos = grupos.get(chaveNome(nome)) ?? [];
      const daTela = todos.filter((x) => naTela.has(x.chave));
      const guardados = daTela.every((x) => x.id !== undefined) ? todos.filter((x) => !naTela.has(x.chave)) : [];
      return { daTela, guardados, iguais: [...daTela, ...guardados] };
    };
  };

  const materias = procurar(tudo);
  for (const lida of lidas) {
    const ms = materias(lida.nome);
    // Das repetidas guardadas, as que não tiverem assunto no texto ficam fora, menos a primeira.
    if (!ms.daTela.length && ms.guardados.length) fica.add(ms.guardados[0].chave);
    const assuntos = procurar(ms.iguais.flatMap((m) => m.assuntos));
    for (const lido of lida.assuntos) {
      const as = assuntos(lido.nome);
      for (const a of as.guardados) fica.add(a.chave);
      if (lida.mesmoNome || !lido.topicos.length) {
        // O texto não o subdivide: o assunto que volta traz todos os tópicos; o que está em tela não recebe nada.
        for (const a of as.guardados) {
          for (const x of a.topicos) {
            fica.add(x.chave);
            ficaram ||= chaveNome(x.nome) !== chaveNome(a.nome);
          }
        }
        continue;
      }
      const topicos = procurar(as.iguais.flatMap((a) => a.topicos));
      for (const nome of lido.topicos) for (const x of topicos(nome).guardados) fica.add(x.chave);
    }
  }

  const edital: MateriaTela[] = [];
  for (const m of structuredClone(tudo)) {
    m.assuntos = m.assuntos.filter((a) => fica.has(a.chave));
    for (const a of m.assuntos) a.topicos = a.topicos.filter((x) => fica.has(x.chave));
    // A matéria guardada volta também pelo assunto que volta dentro dela.
    if (fica.has(m.chave) || m.assuntos.length) edital.push(m);
  }
  return { edital, ficaram };
}

interface Nivel<T, L> {
  trocar: boolean;
  /** O item lido já está em um dos pais: `iguais` são todos os de mesmo nome dentro deles. */
  casar(iguais: T[], lido: L): void;
  criar(lido: L): T;
}

/**
 * Junta os itens lidos às listas dos pais iguais (modifica no lugar). O item novo entra na primeira lista. Ao trocar, a
 * ordem é a do texto, com os iguais em seguida e os sem nome no fim, e sai o que tem nome e não foi lido.
 */
function juntarNivel<T extends { nome: string }, L extends { nome: string }>(listas: T[][], lidos: L[], nivel: Nivel<T, L>): void {
  const grupos = agrupar(listas.flat());
  const novos = new Map<L, T>();
  for (const l of lidos) {
    const iguais = grupos.get(chaveNome(l.nome));
    if (iguais) nivel.casar(iguais, l);
    else novos.set(l, nivel.criar(l));
  }
  listas.forEach((lista, i) => {
    if (nivel.trocar) {
      const daqui = agrupar(lista);
      const semNome = lista.filter((x) => !temNome(x));
      lista.length = 0;
      for (const l of lidos) {
        for (const x of daqui.get(chaveNome(l.nome)) ?? []) lista.push(x);
        const novo = i === 0 && novos.get(l);
        if (novo) lista.push(novo);
      }
      for (const x of semNome) lista.push(x);
    } else if (i === 0) for (const x of novos.values()) lista.push(x);
  });
}

/** O edital em tela com o texto lido dentro. `salvo`: o último salvo, só na edição. Não modifica `antes` nem `salvo`. */
export function juntar(
  antes: MateriaTela[],
  lidas: MateriaLida[],
  jeito: Jeito,
  novaChave: () => string,
  salvo: MateriaTela[] = [],
): Juncao {
  const trocar = jeito === 'trocar';
  const tudo = comGuardados(antes, salvo);
  const { edital, ficaram } = trazerDeVolta(antes, tudo, lidas);
  const r: Juncao = { edital, base: [], mesmoNome: false, ficaramTopicos: ficaram };

  const criarTopico = (nome: string): TopicoTela => ({ chave: novaChave(), nome });
  const criarAssunto = (a: AssuntoLido): AssuntoTela => ({ chave: novaChave(), nome: a.nome, topicos: a.topicos.map(criarTopico) });

  const casarAssunto = (iguais: AssuntoTela[], lido: AssuntoLido) => {
    if (lido.topicos.length) {
      const topicos = lido.topicos.map((nome) => ({ nome }));
      juntarNivel(iguais.map((a) => a.topicos), topicos, { trocar, casar: () => {}, criar: (t) => criarTopico(t.nome) });
      return;
    }
    // O texto não o subdivide: os tópicos que ele já tinha ficam.
    if (trocar) r.ficaramTopicos ||= iguais.some((a) => a.topicos.some((t) => temNome(t) && chaveNome(t.nome) !== chaveNome(a.nome)));
  };

  /** Matérias repetidas que ficaram sem assunto: só a primeira das iguais fica sempre. */
  const vazias = new Set<MateriaTela>();
  // Os tópicos de mesmo nome da leitura não são do edital: não casam, não tiram os que há e são refeitos no fim.
  const semMesmoNome = lidas.map((m) => (m.mesmoNome ? { ...m, assuntos: m.assuntos.map((a) => ({ ...a, topicos: [] })) } : m));
  juntarNivel([edital], semMesmoNome, {
    trocar,
    casar(iguais, lida) {
      juntarNivel(iguais.map((m) => m.assuntos), lida.assuntos, { trocar, casar: casarAssunto, criar: criarAssunto });
      if (trocar) for (const m of iguais.slice(1)) if (!m.assuntos.length) vazias.add(m);
    },
    criar(lida) {
      if (lida.faixaBase) r.base.push(lida.nome);
      return {
        chave: novaChave(),
        nome: lida.nome,
        pesoTexto: '',
        peso: null,
        faixaBase: lida.faixaBase,
        assuntos: lida.assuntos.map(criarAssunto),
      };
    },
  });
  if (vazias.size) r.edital = edital.filter((m) => !vazias.has(m));

  const naLista = chavesDe(r.edital);
  const materias = agrupar(r.edital);
  /** Por assunto, os tópicos salvos que ficaram fora da lista. */
  const guardados = new Map(tudo.flatMap((m) => m.assuntos).map((a) => [a.chave, a.topicos.filter((x) => !naLista.has(x.chave))]));
  for (const lida of lidas) {
    const assuntos = (materias.get(chaveNome(lida.nome)) ?? []).flatMap((m) => m.assuntos.filter(temNome));
    if (assuntos.some((a) => a.topicos.some(temNome))) continue;
    const grupos = agrupar(assuntos);
    for (const a of lida.assuntos) {
      const iguais = grupos.get(chaveNome(a.nome));
      if (!iguais) continue;
      // O que está salvo volta, no próprio pai, em vez de nascer outro (D251).
      let voltou = false;
      for (const x of iguais) {
        for (const g of guardados.get(x.chave) ?? []) {
          if (chaveNome(g.nome) !== chaveNome(x.nome)) continue;
          x.topicos.push({ ...g });
          voltou = true;
        }
      }
      if (voltou) continue;
      // Um só por assunto lido, no primeiro dos iguais, como todo item novo.
      iguais[0].topicos.push(criarTopico(iguais[0].nome));
      r.mesmoNome = true;
    }
  }
  return r;
}

// Diferença -------------------------------------------------------------------

export interface Contagem {
  materias: number;
  assuntos: number;
  topicos: number;
}

/** Uma linha de "O que sai". O pai que fica só aparece por causa do que sai dentro dele, e não conta. */
export interface Saida {
  chave: string;
  nome: string;
  fica: boolean;
  dentro: Saida[];
}

/** Cada item com nome conta em um grupo só (D257). */
export interface Diferenca {
  /** Na lista; não estava na tela nem no salvo. */
  entram: Contagem;
  /** Na lista e no salvo; não estava na tela. */
  voltam: Contagem;
  /** Estava na tela; não está na lista. */
  saem: Contagem;
  /** No salvo; não estava na tela nem está na lista: sai ao salvar. */
  jaSairam: Contagem;
  /** Mesmos itens, ordem, nomes, pesos e Base, inclusive nos itens sem nome. */
  igual: boolean;
  /** `outra`: há na lista outra matéria com esse nome. */
  materiasQueSaem: { nome: string; outra: boolean }[];
  /** Se sai, ou já tinha saído, item salvo (com id), por tipo. `topicoSalvo` só conta o de assunto que fica. */
  materiaSalva: boolean;
  assuntoSalvo: boolean;
  topicoSalvo: boolean;
  /** O que sai e o que já tinha saído. */
  arvore: Saida[];
}

export const total = (c: Contagem): number => c.materias + c.assuntos + c.topicos;

/** As chaves do que conta: item com nome, dentro de pais com nome. */
function contados(edital: MateriaTela[]): Record<keyof Contagem, Set<string>> {
  const materias = edital.filter(temNome);
  const assuntos = materias.flatMap((m) => m.assuntos.filter(temNome));
  const topicos = assuntos.flatMap((a) => a.topicos.filter(temNome));
  const chaves = (l: { chave: string }[]) => new Set(l.map((x) => x.chave));
  return { materias: chaves(materias), assuntos: chaves(assuntos), topicos: chaves(topicos) };
}

const forma = (edital: MateriaTela[]): string =>
  JSON.stringify(
    edital.map((m) => [
      m.chave,
      m.nome,
      m.pesoTexto.trim(),
      m.faixaBase,
      m.assuntos.map((a) => [a.chave, a.nome, a.topicos.map((t) => [t.chave, t.nome])]),
    ]),
  );

/** O que muda do edital em tela para a lista. `salvo`: o último salvo, só na edição. */
export function diferenca(tela: MateriaTela[], depois: MateriaTela[], salvo: MateriaTela[] = []): Diferenca {
  const antes = comGuardados(tela, salvo);
  const [a, t, d] = [contados(antes), contados(tela), contados(depois)];
  const contar = (de: typeof a, vale: (tipo: keyof Contagem, chave: string) => boolean): Contagem => {
    const quantos = (tipo: keyof Contagem) => [...de[tipo]].filter((chave) => vale(tipo, chave)).length;
    return { materias: quantos('materias'), assuntos: quantos('assuntos'), topicos: quantos('topicos') };
  };
  const r: Diferenca = {
    entram: contar(d, (tipo, k) => !a[tipo].has(k)),
    voltam: contar(d, (tipo, k) => a[tipo].has(k) && !t[tipo].has(k)),
    saem: contar(t, (tipo, k) => !d[tipo].has(k)),
    jaSairam: contar(a, (tipo, k) => !t[tipo].has(k) && !d[tipo].has(k)),
    igual: forma(tela) === forma(depois),
    materiasQueSaem: [],
    materiaSalva: false,
    assuntoSalvo: false,
    topicoSalvo: false,
    arvore: [],
  };
  if (!total(r.saem) && !total(r.jaSairam)) return r;

  const nomes = agrupar(depois);
  for (const m of antes.filter(temNome)) {
    const materia: Saida = { chave: m.chave, nome: m.nome.trim(), fica: d.materias.has(m.chave), dentro: [] };
    if (!materia.fica) {
      r.materiasQueSaem.push({ nome: materia.nome, outra: nomes.has(chaveNome(m.nome)) });
      r.materiaSalva ||= m.id !== undefined;
    }
    for (const x of m.assuntos.filter(temNome)) {
      const assunto: Saida = { chave: x.chave, nome: x.nome.trim(), fica: d.assuntos.has(x.chave), dentro: [] };
      if (!assunto.fica) r.assuntoSalvo ||= x.id !== undefined;
      for (const t of x.topicos.filter(temNome)) {
        if (d.topicos.has(t.chave)) continue;
        assunto.dentro.push({ chave: t.chave, nome: t.nome.trim(), fica: false, dentro: [] });
        if (assunto.fica) r.topicoSalvo ||= t.id !== undefined;
      }
      if (!assunto.fica || assunto.dentro.length) materia.dentro.push(assunto);
    }
    if (!materia.fica || materia.dentro.length) r.arvore.push(materia);
  }
  return r;
}

// Textos ----------------------------------------------------------------------

/** "A", "A e B", "A, B e C". */
export const emLista = (nomes: string[]): string =>
  nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;

/** "1 matéria, 1 assunto e 1 tópico", sem as partes com zero. */
const escrever = (c: Contagem): string =>
  emLista(
    [
      c.materias && plural(c.materias, 'matéria', 'matérias'),
      c.assuntos && plural(c.assuntos, 'assunto', 'assuntos'),
      c.topicos && plural(c.topicos, 'tópico', 'tópicos'),
    ].filter((p) => p !== 0),
  );

const frase = (um: string, varios: string, c: Contagem): string[] => (total(c) ? [`${total(c) === 1 ? um : varios} ${escrever(c)}.`] : []);

/** `encontrei`: a frase da história 1, no lugar da conta, se nenhuma matéria em tela tinha nome (D258). */
export function textoResumo(d: Diferenca, encontrei?: string): string {
  const conta = encontrei
    ? [encontrei]
    : [...frase('Entra', 'Entram', d.entram), ...frase('Volta', 'Voltam', d.voltam), ...frase('Sai', 'Saem', d.saem)];
  if (total(d.jaSairam)) {
    if (!conta.length) conta.push(d.igual ? 'Esta importação não muda nada.' : 'Esta importação só muda a ordem ou o que você corrigiu aqui.');
    const [ja, ao] = total(d.jaSairam) === 1 ? ['tinha saído', 'sai'] : ['tinham saído', 'saem'];
    conta.push(`Antes desta importação, já ${ja} ${escrever(d.jaSairam)}, que ${ao} ao salvar.`);
  } else if (!conta.length) {
    return d.igual
      ? 'Nada muda: a lista está igual ao edital de antes.'
      : 'Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui.';
  } else if (!encontrei && !total(d.saem)) conta.push('O que já estava no edital continua.');
  return conta.join(' ');
}

/** Os avisos 1 a 7 da conferência, um por parágrafo. Os de registros e de blocos, só na edição e só do que já foi salvo. */
export function avisosDeSaida(d: Diferenca, edicao: boolean): string[] {
  const avisos: string[] = [];
  if (d.materiasQueSaem.length) {
    avisos.push(`Matérias que saem: ${emLista(d.materiasQueSaem.map((m) => (m.outra ? `${m.nome} (há outra com esse nome na lista)` : m.nome)))}.`);
  }
  if (d.materiasQueSaem.some((m) => !m.outra)) {
    avisos.push(
      'Se alguma só mudou de nome, volte ao texto e ponha o nome acima no lugar do novo, em maiúsculas se os outros títulos vierem assim. Assim ela continua a mesma.',
    );
  }
  if (!edicao) return avisos;
  if (d.assuntoSalvo || d.topicoSalvo) {
    const registros = ['Os registros de estudo do que sai ficam guardados e continuam nos dias estudados.'];
    if (d.assuntoSalvo) registros.push('Os dos assuntos que saem deixam de contar no acerto das matérias e no edital fechado.');
    if (d.topicoSalvo) {
      registros.push(
        'Os dos tópicos que saem de assuntos que ficam continuam no acerto das matérias, mas esses tópicos deixam de contar no edital fechado.',
      );
    }
    avisos.push(registros.join(' '));
  }
  if (d.materiaSalva) {
    avisos.push('Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos e o que estiver em andamento.');
  }
  if (d.materiaSalva || d.assuntoSalvo || d.topicoSalvo) avisos.push('Depois de salvar, o app não traz de volta o que saiu.');
  return avisos;
}
