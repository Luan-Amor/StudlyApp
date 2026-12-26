// Itens do edital na tela: excluir e devolver, e as contagens. A tela do edital e a conferência da importação usam as mesmas regras.
import { pesoErro, plural } from '../../shared/cadastro.ts';
import { copia, type AssuntoT, type MateriaT, type TopicoT } from './api.ts';
import { achar, contarTopicos } from './ctx.ts';

/** Só o item excluído e onde ele estava: o Desfazer o devolve no edital atual, sem desfazer o resto. */
export type Excluido = { msg: string; indice: number } & (
  | { tipo: 'm'; item: MateriaT }
  | { tipo: 'a'; pai: string; item: AssuntoT }
  | { tipo: 't'; pai: string; item: TopicoT }
);

/**
 * O que guardar antes de excluir. Item com conteúdo (nome, peso, assuntos ou tópicos) ganha Desfazer;
 * um item novo vazio só some, e aí `excluido` é nulo. Sem resultado se o item não existe.
 */
export function guardarItem(edital: MateriaT[], chave: string): { excluido: Excluido | null } | undefined {
  const r = achar(edital, chave);
  if (!r) return undefined;
  if (r.tipo === 'm') {
    const { m } = r;
    const nome = m.nome.trim();
    if (!nome && !m.pesoTexto.trim() && !m.assuntos.length) return { excluido: null };
    const msg = `“${nome || 'Matéria sem nome'}” excluída com ${plural(m.assuntos.length, 'assunto', 'assuntos')} e ${plural(contarTopicos(m), 'tópico', 'tópicos')}.`;
    return { excluido: { tipo: 'm', item: copia(m), indice: r.lista.indexOf(m), msg } };
  }
  if (r.tipo === 'a') {
    const { a } = r;
    const nome = a.nome.trim();
    if (!nome && !a.topicos.length) return { excluido: null };
    const msg = `“${nome || 'Assunto sem nome'}” excluído com ${plural(a.topicos.length, 'tópico', 'tópicos')}.`;
    return { excluido: { tipo: 'a', pai: r.m.chave, item: copia(a), indice: r.lista.indexOf(a), msg } };
  }
  const { t } = r;
  const nome = t.nome.trim();
  if (!nome) return { excluido: null };
  return { excluido: { tipo: 't', pai: r.a.chave, item: copia(t), indice: r.lista.indexOf(t), msg: `“${nome}” excluído.` } };
}

/** Tira o item do edital (modifica no lugar). */
export function tirarItem(edital: MateriaT[], chave: string): void {
  const r = achar(edital, chave);
  if (!r) return;
  const item = r.tipo === 'm' ? r.m : r.tipo === 'a' ? r.a : r.t;
  (r.lista as unknown[]).splice((r.lista as unknown[]).indexOf(item), 1);
}

/** Item novo que ficou sem nome e sem nada dentro, mesmo com Base marcada: sai da lista quando o usuário deixa a linha. */
export const estaVazio = (edital: MateriaT[], chave: string): boolean => guardarItem(edital, chave)?.excluido === null;

/**
 * Tira o item se ele ainda está vazio e, então, também o de cima que ficou vazio (modifica no lugar).
 * `emUso` diz se o foco está em algum campo ou botão da linha do item: esse fica (D233). Falso se nada saiu.
 */
export function tirarVazio(edital: MateriaT[], chave: string, emUso: (chave: string) => boolean = () => false): boolean {
  const r = achar(edital, chave);
  if (!r || !estaVazio(edital, chave) || emUso(chave)) return false;
  tirarItem(edital, chave);
  if (r.tipo !== 'm') tirarVazio(edital, r.tipo === 't' ? r.a.chave : r.m.chave, emUso);
  return true;
}

/**
 * Devolve o item na posição antiga do edital atual, limitada ao tamanho da lista (modifica no lugar).
 * Falso se o pai também saiu: não há onde devolver.
 */
export function devolverItem(edital: MateriaT[], u: Excluido): boolean {
  const pos = (l: unknown[]) => Math.min(u.indice, l.length);
  if (u.tipo === 'm') {
    edital.splice(pos(edital), 0, copia(u.item));
    return true;
  }
  const p = achar(edital, u.pai);
  if (u.tipo === 'a' && p?.tipo === 'm') p.m.assuntos.splice(pos(p.m.assuntos), 0, copia(u.item));
  else if (u.tipo === 't' && p?.tipo === 'a') p.a.topicos.splice(pos(p.a.topicos), 0, copia(u.item));
  else return false;
  return true;
}

/** O item excluído era o único conteúdo de um item sem nome, que ficou vazio. */
export const voltaParaVazio = (edital: MateriaT[], u: Excluido): boolean => u.tipo !== 'm' && estaVazio(edital, u.pai);

/** Item sem nome não vai para o servidor, nem o que há dentro dele: também não conta (D218). */
const comNome = <T extends { nome: string }>(l: T[]): T[] => l.filter((x) => x.nome.trim());

export const materiasComNome = (edital: MateriaT[]): MateriaT[] => comNome(edital);

/** Matérias com nome e sem peso válido: vazio, zero ou texto. */
export const semPeso = (edital: MateriaT[]): MateriaT[] => comNome(edital).filter((m) => pesoErro(m.pesoTexto));

/** "3 matérias, 15 assuntos e 33 tópicos", só com os itens que têm nome. */
export function textoContagem(edital: MateriaT[]): string {
  const materias = comNome(edital);
  const assuntos = materias.flatMap((m) => comNome(m.assuntos));
  const topicos = assuntos.reduce((n, a) => n + comNome(a.topicos).length, 0);
  return `${plural(materias.length, 'matéria', 'matérias')}, ${plural(assuntos.length, 'assunto', 'assuntos')} e ${plural(topicos, 'tópico', 'tópicos')}`;
}

/** O que está escrito no edital, sem chaves nem ids: serve para saber se algo mudou. */
export const conteudo = (edital: MateriaT[]): string =>
  JSON.stringify(edital.map((m) => [m.nome, m.pesoTexto, m.faixaBase, m.assuntos.map((a) => [a.nome, a.topicos.map((t) => t.nome)])]));
