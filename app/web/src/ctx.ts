import type { Aba } from '../../shared/cadastro.ts';
import type { AssuntoT, Dados, MateriaT, TopicoT } from './api.ts';

/** O que as partes do cadastro (Edital, Data, Semana) recebem, no primeiro acesso e na edição. */
export interface Ctx {
  modo: 'onboarding' | 'edicao';
  dados: Dados;
  hoje: string;
  /** Altera uma cópia dos dados (a tela redesenha). */
  editar(fn: (d: Dados) => void): void;
  /** Primeiro acesso: grava a seção com os últimos valores válidos. Edição: não faz nada. */
  gravar(aba: Aba): void;
  /** Leva o foco ao elemento com esse id depois de redesenhar. */
  focar(id: string): void;
  /** A lista de faltas está aberta: os erros dos campos aparecem mesmo sem tocar. */
  mostrarErros: boolean;
  tocados: ReadonlySet<string>;
  tocar(id: string): void;
  /** Mudança que move a tela ao sair de um campo: espera o clique do mouse terminar. */
  aposClique(fn: () => void): void;
}

export type Achado =
  | { tipo: 'm'; m: MateriaT; lista: MateriaT[] }
  | { tipo: 'a'; m: MateriaT; a: AssuntoT; lista: AssuntoT[] }
  | { tipo: 't'; m: MateriaT; a: AssuntoT; t: TopicoT; lista: TopicoT[] };

export function achar(edital: MateriaT[], chave: string): Achado | undefined {
  for (const m of edital) {
    if (m.chave === chave) return { tipo: 'm', m, lista: edital };
    for (const a of m.assuntos) {
      if (a.chave === chave) return { tipo: 'a', m, a, lista: m.assuntos };
      for (const t of a.topicos) if (t.chave === chave) return { tipo: 't', m, a, t, lista: a.topicos };
    }
  }
  return undefined;
}

export const contarTopicos = (m: { assuntos: { topicos: unknown[] }[] }): number =>
  m.assuntos.reduce((n, a) => n + a.topicos.length, 0);
