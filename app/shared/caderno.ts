// Caderno de erros (história 6.1): função pura, sem banco nem relógio. O caderno não é gravado; sai dos registros.
import { dataBr, diasAte, plural } from './cadastro.ts';
import { LIMIAR, somarDias } from './entregas.ts';
import { NOVAS_MIN } from './registro.ts';

export type Degrau = 1 | 7 | 30;

/** Um registro com questões novas. */
export interface RegistroCaderno {
  assuntoId: number;
  /** 'AAAA-MM-DD' em que o bloco começou. */
  dia: string;
  revisao: boolean;
  /** Anterior ao caderno: só o último destes conta, em cada assunto. */
  historico: boolean;
  novas: number;
  certas: number;
  chutes: number;
  consultadas: number;
}
/** Situação de um assunto: no caderno, com a data da revisão, ou fora dele, com a data da saída. */
export type Situacao = { t: 'dentro'; degrau: Degrau; data: string } | { t: 'saiu'; data: string };

const SEGUINTE: Record<Degrau, Degrau | null> = { 1: 7, 7: 30, 30: null };

/** Situação de cada assunto que está ou já esteve no caderno. `registros` vem do mais antigo ao mais novo. */
export function situacoes(registros: readonly RegistroCaderno[]): Map<number, Situacao> {
  const mapa = new Map<number, Situacao>();
  for (const r of registros) {
    const { assuntoId: id, dia, novas } = r;
    if (r.historico) mapa.delete(id);
    const atual = mapa.get(id);
    const erros = novas - r.certas + r.chutes; // INV-1
    const valido = novas >= NOVAS_MIN; // INV-5
    const ruim = valido && (r.certas - r.chutes - r.consultadas) * 100 < novas * LIMIAR; // INV-4
    const marcar = (degrau: Degrau) => mapa.set(id, { t: 'dentro', degrau, data: somarDias(dia, degrau) });
    if (atual?.t !== 'dentro') {
      if (erros > 0 || ruim) marcar(1);
    } else if (ruim) marcar(1);
    else if (r.revisao && valido) {
      const degrau = SEGUINTE[atual.degrau];
      if (degrau) marcar(degrau);
      else mapa.set(id, { t: 'saiu', data: dia });
    }
  }
  return mapa;
}

export interface ItemCaderno {
  assuntoId: number;
  materia: string;
  assunto: string;
  /** Nulo se saiu do caderno. */
  degrau: Degrau | null;
  /** Da revisão ou, se saiu, da saída. */
  data: string;
}
/** O que "Caderno de erros" recebe de GET /api/caderno, cada lista já em ordem. */
export interface Caderno {
  /** Dia que separou as abas, no relógio do servidor. */
  hoje: string;
  aFazer: ItemCaderno[];
  proximas: ItemCaderno[];
  encerradas: ItemCaderno[];
}

/** "Vence hoje", "Atrasada há 3 dias", "Em 31/12/2026" ou "Saiu em 24/12/2026". */
export function textoData({ degrau, data }: Pick<ItemCaderno, 'degrau' | 'data'>, hoje: string): string {
  if (degrau === null) return `Saiu em ${dataBr(data)}`;
  if (data > hoje) return `Em ${dataBr(data)}`;
  return data === hoje ? 'Vence hoje' : `Atrasada há ${plural(diasAte(hoje, data), 'dia', 'dias')}`;
}
