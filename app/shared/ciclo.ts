// Montagem do ciclo de estudos (história 2.1): função pura, sem banco nem relógio.
// Quem chama informa a prioridade pronta (hoje, o peso) e o que o usuário já estudou.
import { PISO_MIN } from './cadastro.ts';

export type FaixaCiclo = 'base' | 'especifica';

export interface AssuntoCiclo {
  id: number;
  /** Acerto limpo, de 0 a 1; 0 sem registros. */
  acerto: number;
  /** Já tem registro ou bloco anterior: não ganha leitura. */
  visto: boolean;
}
export interface MateriaCiclo {
  id: number;
  faixaBase: boolean;
  /** Peso no edital: divide o tempo do dia entre as faixas. */
  peso: number;
  /** Decide quantos blocos a matéria recebe e a ordem de estreia. */
  prioridade: number;
  /** Na ordem do edital. */
  assuntos: readonly AssuntoCiclo[];
}
export interface EntradaCiclo {
  /** Na ordem do edital. */
  materias: readonly MateriaCiclo[];
  /** Minutos de estudo por dia_semana (0 = domingo … 6 = sábado). */
  tempos: readonly number[];
  /** 'AAAA-MM-DD': primeiro dia do ciclo. */
  hoje: string;
}
export interface BlocoMontado {
  dia: string;
  faixa: FaixaCiclo;
  materiaId: number;
  assuntoId: number | null;
  duracao: number;
  /** Minutos de leitura ou resumo no começo; 0 se o assunto não é novo. */
  leitura: number;
}

/** O que "Meu ciclo" recebe de GET /api/ciclo. */
export interface BlocoCiclo {
  id: number;
  dia: string;
  faixa: FaixaCiclo;
  materia: string;
  /** Nulo se o assunto saiu do edital. */
  assunto: string | null;
  duracao: number;
  questoes: number;
  leitura: number;
}
export interface Ciclo {
  faltamLimites: boolean;
  /** Há matérias específicas, mas o ciclo gravado ficou só com a base. */
  especificasNaoCabem: boolean;
  blocos: BlocoCiclo[];
}

const BLOCO_MAX = 60;
/** Teto técnico: um peso digitado errado não pode gerar um ciclo sem fim. */
const DIAS_MAX = 366;
const DIAS_SO_BASE = 7;

/** Questões do bloco: duração ÷ 3, entre 10 e 20. */
export function questoes(min: number): number {
  return Math.min(20, Math.max(10, Math.round(min / 3)));
}

/** Minutos de cada faixa num dia com `tempo` minutos de estudo. */
export function dividirDia(tempo: number, materias: readonly MateriaCiclo[]): { base: number; especifica: number } {
  const soma = (l: readonly MateriaCiclo[]) => l.reduce((n, m) => n + m.peso, 0);
  const daBase = materias.filter((m) => m.faixaBase);
  if (tempo < PISO_MIN || !materias.length) return { base: 0, especifica: 0 };
  const soBase = { base: tempo, especifica: 0 };
  const soEspecifica = { base: 0, especifica: tempo };
  if (!daBase.length) return soEspecifica;
  if (daBase.length === materias.length) return soBase;

  const base = Math.round((tempo * soma(daBase)) / soma(materias));
  const especifica = tempo - base;
  if (base < PISO_MIN && especifica < PISO_MIN) return base >= especifica ? soBase : soEspecifica;
  if (base < PISO_MIN) return soEspecifica;
  if (especifica < PISO_MIN) return soBase;
  return { base, especifica };
}

/** Parte da faixa no menor número de blocos de até 60 min, com no máximo 1 min de diferença. */
export function dividirBlocos(parte: number): number[] {
  const n = Math.ceil(parte / BLOCO_MAX);
  return Array.from({ length: n }, (_, i) => Math.floor(parte / n) + (i < parte % n ? 1 : 0));
}

/** Há matéria específica e nenhum dia da semana comporta um bloco dela. */
export function especificasNaoCabem(materias: readonly MateriaCiclo[], tempos: readonly number[]): boolean {
  return materias.some((m) => !m.faixaBase) && tempos.every((t) => !dividirDia(t, materias).especifica);
}

/** Blocos de cada específica no ciclo: prioridade ÷ menor prioridade, no mínimo um. */
function vezes(materias: readonly MateriaCiclo[]): number[] {
  const menor = Math.min(...materias.map((m) => m.prioridade).filter((p) => p > 0));
  return materias.map((m) => Math.max(1, Math.round(m.prioridade / menor)));
}

const porPrioridade = (l: readonly MateriaCiclo[]) => [...l].sort((a, b) => b.prioridade - a.prioridade);

/**
 * Rodízio ponderado suave: a cada vez todos ganham crédito igual ao próprio peso; sai o de maior
 * crédito, que paga a soma dos pesos. Em `soma` vezes seguidas, cada um sai exatamente `peso` vezes.
 * Empate fica com o primeiro da lista, então a estreia segue a ordem dela (pesos decrescentes).
 */
function rodizio(materias: readonly MateriaCiclo[], pesos: readonly number[]): () => MateriaCiclo {
  const credito = pesos.map(() => 0);
  const soma = pesos.reduce((a, b) => a + b, 0);
  return () => {
    let melhor = 0;
    for (let i = 0; i < pesos.length; i++) {
      credito[i] += pesos[i];
      if (credito[i] > credito[melhor]) melhor = i;
    }
    credito[melhor] -= soma;
    return materias[melhor];
  };
}

/** Assuntos da matéria do menor acerto ao maior (empate: ordem do edital), repetindo só depois de usar todos. */
function escolhedorDeAssunto(): (m: MateriaCiclo) => { id: number | null; novo: boolean } {
  const filas = new Map<number, { ordem: AssuntoCiclo[]; usados: number }>();
  return (m) => {
    let f = filas.get(m.id);
    if (!f) filas.set(m.id, (f = { ordem: [...m.assuntos].sort((a, b) => a.acerto - b.acerto), usados: 0 }));
    if (!f.ordem.length) return { id: null, novo: false };
    const a = f.ordem[f.usados % f.ordem.length];
    const novo = !a.visto && f.usados < f.ordem.length;
    f.usados++;
    return { id: a.id, novo };
  };
}

/** Dia seguinte a `data` em n dias, com o dia da semana. */
function somarDias(data: string, n: number): { data: string; diaSemana: number } {
  const [a, m, d] = data.split('-').map(Number);
  const r = new Date(Date.UTC(a, m - 1, d + n));
  return { data: r.toISOString().slice(0, 10), diaSemana: r.getUTCDay() };
}

/**
 * Monta um ciclo a partir de hoje. Ele termina no dia em que a última específica recebe seu último
 * bloco; sem específicas (ou se elas não couberem em dia algum), são 7 dias só com a base.
 */
export function montarCiclo({ materias, tempos, hoje }: EntradaCiclo): BlocoMontado[] {
  const base = porPrioridade(materias.filter((m) => m.faixaBase));
  const especificas = porPrioridade(materias.filter((m) => !m.faixaBase));
  const soBase = !especificas.length || especificasNaoCabem(materias, tempos);

  const nEspecificas = vezes(especificas);
  const proximaBase = rodizio(base, base.map((m) => m.prioridade));
  const proximaEspecifica = rodizio(especificas, nEspecificas);
  const assuntoDe = escolhedorDeAssunto();
  let faltam = soBase ? 0 : nEspecificas.reduce((a, b) => a + b, 0);

  const blocos: BlocoMontado[] = [];
  const por = (dia: string, faixa: FaixaCiclo, m: MateriaCiclo, duracao: number) => {
    const a = assuntoDe(m);
    blocos.push({ dia, faixa, materiaId: m.id, assuntoId: a.id, duracao, leitura: a.novo ? Math.round(duracao / 3) : 0 });
  };
  const dias = soBase ? DIAS_SO_BASE : DIAS_MAX;
  for (let i = 0; i < dias && (soBase || faltam > 0); i++) {
    const { data, diaSemana } = somarDias(hoje, i);
    const parte = dividirDia(tempos[diaSemana], materias);
    for (const min of dividirBlocos(parte.base)) por(data, 'base', proximaBase(), min);
    for (const min of dividirBlocos(parte.especifica).slice(0, faltam)) {
      por(data, 'especifica', proximaEspecifica(), min);
      faltam--;
    }
  }
  return blocos;
}
