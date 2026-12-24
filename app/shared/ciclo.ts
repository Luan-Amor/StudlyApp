// Montagem do ciclo de estudos (histórias 2.1 e 2.2): função pura, sem banco nem relógio.
// Quem chama informa a prioridade pronta (prioridadeDe) e o que o usuário já estudou.
import { PISO_MIN } from './cadastro.ts';

export type FaixaCiclo = 'base' | 'especifica';

export interface AssuntoCiclo {
  id: number;
  /** Acerto limpo, de 0 a 1; 0 sem registros. */
  acerto: number;
  /** Já tem registro ou bloco anterior: não ganha leitura. */
  visto: boolean;
  /** Já visto antes deste ciclo começar: no empate de acerto, o nunca visto vem primeiro. */
  antigo: boolean;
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
  /** Data da prova: bloco que cairia depois dela fica na sequência, sem dia. */
  prova?: string | null;
  /** Falso = só redistribui os pendentes (atraso); verdadeiro (padrão) = gera a sequência. */
  gerar?: boolean;
  /** Blocos deste ciclo já feitos ou em andamento, em ordem. */
  feitos?: readonly BlocoAnterior[];
  /** Pendentes que ficam, em ordem: vêm antes dos gerados. */
  pendentes?: readonly BlocoPendente[];
  /** Minutos já usados em cada dia por blocos feitos ou em andamento. */
  usados?: ReadonlyMap<string, Partes>;
  /** Minutos de hoje que são das revisões do caderno, feitas ou por fazer. Os outros dias não os descontam. */
  revisoesHoje?: number;
  /** Falso = só muda dia, duração e leitura dos pendentes, sem criar bloco da base. Padrão: verdadeiro. */
  criarBase?: boolean;
  /** Matérias (ids) dos blocos da base dos ciclos anteriores, em ordem: o rodízio continua deles. */
  baseAntes?: readonly number[];
  /** Há específica do ciclo em andamento: ele não terminou, e a base de hoje continua. */
  especificaAberta?: boolean;
  /** Dias anteriores a hoje com bloco feito neste ciclo: contam nos 7 dias do ciclo só da base. */
  diasFeitos?: number;
}
export interface BlocoAnterior {
  faixa: FaixaCiclo;
  materiaId: number;
  assuntoId: number | null;
}
export interface BlocoPendente extends BlocoAnterior {
  id: number;
  duracao: number;
  leitura: number;
}
/** Minutos de cada faixa num dia. */
export type Partes = Record<FaixaCiclo, number>;
export interface BlocoMontado {
  /** Só em bloco que já existia. */
  id?: number;
  /** Nulo = sem dia até a prova. */
  dia: string | null;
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
/** Revisão do caderno que cabe hoje e ainda não começou. */
export interface RevisaoCiclo {
  materia: string;
  assunto: string;
  duracao: number;
  questoes: number;
}
export interface Ciclo {
  faltamLimites: boolean;
  /** A data da prova passou: a tela pede uma nova e não recebe blocos. */
  provaPassada: boolean;
  /** Há matérias específicas, mas nenhum dia comporta um bloco delas. */
  especificasNaoCabem: boolean;
  /** Há blocos na sequência, mas nenhum cabe até a data da prova. */
  nadaAteProva: boolean;
  /** As revisões de hoje, na ordem em que são oferecidas. */
  revisoes: RevisaoCiclo[];
  /** Quantas revisões vencidas não cabem hoje. */
  revisoesPassam: number;
  /** Há dia de estudo depois de hoje, até a prova. */
  haOutroDia: boolean;
  blocos: BlocoCiclo[];
}

const BLOCO_MAX = 60;
const REVISAO_MIN = 30;
/** Teto técnico: um peso digitado errado não pode gerar um ciclo sem fim. */
const DIAS_MAX = 366;
const DIAS_SO_BASE = 7;
/** Blocos de uma específica por ciclo, salvo se só os pesos já pedirem mais. */
const TETO_BLOCOS = 10;
/** Acerto máximo que conta na base: a matéria dominada aparece pouco, mas não some. */
const ACERTO_MAX_BASE = 0.9;

/** Prioridade = peso × (1 − acerto limpo). */
export function prioridadeDe(peso: number, acerto: number, faixaBase: boolean): number {
  return peso * (1 - (faixaBase ? Math.min(acerto, ACERTO_MAX_BASE) : acerto));
}

/** Questões do bloco: duração ÷ 3, entre 10 e 20. */
export function questoes(min: number): number {
  return Math.min(20, Math.max(10, Math.round(min / 3)));
}

type PesoCiclo = Pick<MateriaCiclo, 'peso' | 'faixaBase'>;

/** Minutos de cada faixa num dia com `tempo` minutos de estudo. */
export function dividirDia(tempo: number, materias: readonly PesoCiclo[]): Partes {
  const soma = (l: readonly PesoCiclo[]) => l.reduce((n, m) => n + m.peso, 0);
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

/**
 * Minutos de cada revisão que cabe num dia de `tempo` minutos. A parte delas é a metade do dia; abaixo
 * de 60, a revisão garantida: 30 min, ou o dia todo se o resto não daria um bloco. Dela, e do dia, sai o
 * que já foi gasto. Cada uma tem de 30 a 60 min, com no máximo 1 de diferença; de 15 a 29, se só resta isso.
 */
export function dosarRevisoes(tempo: number, vencidas: number, gastoRevisoes = 0, gastoCiclo = 0): number[] {
  const parte = tempo < REVISAO_MIN + PISO_MIN ? tempo : Math.max(REVISAO_MIN, Math.floor(tempo / 2));
  const resta = Math.min(parte - gastoRevisoes, tempo - gastoRevisoes - gastoCiclo);
  if (resta < PISO_MIN || vencidas <= 0) return [];
  const n = Math.min(vencidas, Math.max(1, Math.floor(resta / REVISAO_MIN)));
  const total = Math.min(resta, n * BLOCO_MAX);
  return Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0));
}

/** Há matéria específica e nenhum dia da semana comporta um bloco dela. */
export function especificasNaoCabem(materias: readonly PesoCiclo[], tempos: readonly number[]): boolean {
  return materias.some((m) => !m.faixaBase) && tempos.every((t) => !dividirDia(t, materias).especifica);
}

/** Blocos de cada específica no ciclo: prioridade ÷ menor prioridade, no mínimo um e no máximo o teto. */
function vezes(materias: readonly MateriaCiclo[]): number[] {
  const positivas = materias.map((m) => m.prioridade).filter((p) => p > 0);
  if (!positivas.length) return materias.map(() => 1);
  const pesos = materias.map((m) => m.peso);
  const teto = Math.max(TETO_BLOCOS, Math.max(...pesos) / Math.min(...pesos));
  const menor = Math.min(...positivas);
  const maior = Math.max(...positivas);
  const divisor = maior / menor > teto ? maior / teto : menor;
  return materias.map((m) => Math.max(1, Math.round(m.prioridade / divisor)));
}

const porPrioridade = (l: readonly MateriaCiclo[]) => [...l].sort((a, b) => b.prioridade - a.prioridade);

/**
 * Rodízio ponderado suave: a cada vez todos ganham crédito igual ao próprio peso; sai o de maior
 * crédito, que paga a soma dos pesos. Em `soma` vezes seguidas, cada um sai exatamente `peso` vezes.
 * Empate fica com o primeiro da lista, então a estreia segue a ordem dela (pesos decrescentes).
 * `jaSairam` (ids) repete o crédito do que já saiu, para continuar de onde parou. O crédito fica
 * entre −soma e soma, como no rodízio normal: matéria nova não recebe tudo o que "perdeu" de uma vez.
 */
function rodizio(materias: readonly MateriaCiclo[], pesos: readonly number[], jaSairam: readonly number[] = []): () => MateriaCiclo {
  const credito = pesos.map(() => 0);
  const soma = pesos.reduce((a, b) => a + b, 0);
  for (const id of jaSairam) {
    const saiu = materias.findIndex((m) => m.id === id);
    if (saiu < 0) continue;
    credito[saiu] -= soma;
    pesos.forEach((p, i) => (credito[i] = Math.max(-soma, Math.min(soma, credito[i] + p))));
  }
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

/**
 * Específicas do ciclo em sequência, sem as que já foram feitas nele: tira de cada matéria as
 * primeiras ocorrências. Sem mudança no cadastro, o que resta sai igual ao que estava planejado.
 */
function sequenciaEspecificas(materias: readonly MateriaCiclo[], feitas: readonly number[]): () => MateriaCiclo | null {
  const n = vezes(materias);
  const proxima = rodizio(materias, n);
  const pular = new Map<number, number>();
  for (const id of feitas) pular.set(id, (pular.get(id) ?? 0) + 1);
  let faltam = n.reduce((a, b) => a + b, 0);
  return () => {
    while (faltam > 0) {
      faltam--;
      const m = proxima();
      const k = pular.get(m.id) ?? 0;
      if (!k) return m;
      pular.set(m.id, k - 1);
    }
    return null;
  };
}

/** Assunto menos usado no ciclo; empate: menor acerto limpo, depois o nunca visto, depois ordem do edital. */
function escolhedorDeAssunto(anteriores: readonly BlocoAnterior[]): (m: MateriaCiclo) => { id: number | null; novo: boolean } {
  const usos = new Map<number, number>();
  const usar = (id: number) => usos.set(id, (usos.get(id) ?? 0) + 1);
  for (const b of anteriores) if (b.assuntoId !== null) usar(b.assuntoId);
  return (m) => {
    let melhor: AssuntoCiclo | undefined;
    for (const a of m.assuntos) {
      const d = melhor
        ? (usos.get(a.id) ?? 0) - (usos.get(melhor.id) ?? 0) || a.acerto - melhor.acerto || Number(a.antigo) - Number(melhor.antigo)
        : -1;
      if (d < 0) melhor = a;
    }
    if (!melhor) return { id: null, novo: false };
    const novo = !melhor.visto && !usos.has(melhor.id);
    usar(melhor.id);
    return { id: melhor.id, novo };
  };
}

/** Dia seguinte a `data` em n dias, com o dia da semana. */
function somarDias(data: string, n: number): { data: string; diaSemana: number } {
  const [a, m, d] = data.split('-').map(Number);
  const r = new Date(Date.UTC(a, m - 1, d + n));
  return { data: r.toISOString().slice(0, 10), diaSemana: r.getUTCDay() };
}

/** O que sobra de cada faixa num dia que já teve blocos; sobra menor que o piso não vira bloco. */
function sobra(tempo: number, parte: Partes, usado: Partes | undefined): Partes {
  if (!usado) return parte;
  const livre = tempo - usado.base - usado.especifica;
  const piso = (min: number) => (min < PISO_MIN ? 0 : min);
  const base = piso(Math.min(parte.base - usado.base, livre));
  return { base, especifica: piso(Math.min(parte.especifica - usado.especifica, livre - base)) };
}

/**
 * Minutos de cada bloco que o ciclo ainda põe num dia: o tempo sem as `revisoes`, dividido entre as
 * faixas, menos o que já foi usado. É a única conta disso: se a de `montarCiclo` e a de quem confere se o
 * dia mudou fossem diferentes, o app gravaria a cada abertura.
 */
export function blocosDoDia(tempo: number, materias: readonly PesoCiclo[], usado?: Partes, revisoes = 0): Record<FaixaCiclo, number[]> {
  const t = Math.max(0, tempo - revisoes);
  const parte = sobra(t, dividirDia(t, materias), usado);
  return { base: dividirBlocos(parte.base), especifica: dividirBlocos(parte.especifica) };
}

/**
 * Distribui o ciclo a partir de hoje: primeiro os pendentes que ficaram, na mesma sequência de cada
 * faixa, depois os gerados. As específicas dizem até onde o ciclo vai; a base recebe só a dose de
 * cada dia e continua o rodízio, inclusive de um ciclo para o outro, enquanto houver específica. Sem
 * específicas (ou se elas não couberem em dia algum), gerar dá 7 dias só com a base, contando os já
 * feitos, e nunca um ciclo vazio.
 */
export function montarCiclo(e: EntradaCiclo): BlocoMontado[] {
  const { materias, tempos, hoje, prova = null, gerar = true, feitos = [], pendentes = [], usados } = e;
  const { baseAntes = [], especificaAberta = false, diasFeitos = 0, revisoesHoje = 0, criarBase = true } = e;
  const base = porPrioridade(materias.filter((m) => m.faixaBase));
  const especificas = porPrioridade(materias.filter((m) => !m.faixaBase));
  const soBase = !especificas.length || especificasNaoCabem(materias, tempos);

  const anteriores: BlocoAnterior[] = [...feitos, ...pendentes];
  const idsDe = (l: readonly BlocoAnterior[], f: FaixaCiclo) => l.filter((b) => b.faixa === f).map((b) => b.materiaId);
  const proximaBase = rodizio(base, base.map((m) => m.prioridade), [...baseAntes, ...idsDe(anteriores, 'base')]);
  const proximaEspecifica = gerar && !soBase ? sequenciaEspecificas(especificas, idsDe(anteriores, 'especifica')) : () => null;
  const assuntoDe = escolhedorDeAssunto(anteriores);

  const fila = {
    base: pendentes.filter((b) => b.faixa === 'base'),
    especifica: pendentes.filter((b) => b.faixa === 'especifica'),
  };
  let gerada = proximaEspecifica();
  const diasSoBase = Math.max(1, DIAS_SO_BASE - diasFeitos);

  const blocos: BlocoMontado[] = [];
  const existente = (dia: string | null, b: BlocoPendente, duracao: number) =>
    blocos.push({ ...b, dia, duracao, leitura: b.leitura > 0 ? Math.round(duracao / 3) : 0 });
  const novo = (dia: string | null, faixa: FaixaCiclo, m: MateriaCiclo, duracao: number) => {
    const a = assuntoDe(m);
    blocos.push({ dia, faixa, materiaId: m.id, assuntoId: a.id, duracao, leitura: a.novo ? Math.round(duracao / 3) : 0 });
  };

  for (let i = 0; i < DIAS_MAX; i++) {
    const geraBase =
      criarBase &&
      base.length > 0 &&
      (soBase
        ? gerar && (i < diasSoBase || !blocos.length)
        : fila.especifica.length > 0 || gerada !== null || (especificaAberta && i === 0));
    if (!geraBase && !fila.base.length && !fila.especifica.length && !gerada) break;
    const { data, diaSemana } = somarDias(hoje, i);
    const dia = prova !== null && data > prova ? null : data;
    const cabem = blocosDoDia(tempos[diaSemana], materias, usados?.get(data), i ? 0 : revisoesHoje);
    for (const min of cabem.base) {
      const b = fila.base.shift();
      if (b) existente(dia, b, min);
      else if (geraBase) novo(dia, 'base', proximaBase(), min);
    }
    for (const min of cabem.especifica) {
      const b = fila.especifica.shift();
      if (b) existente(dia, b, min);
      else if (gerada) {
        novo(dia, 'especifica', gerada, min);
        gerada = proximaEspecifica();
      }
    }
  }
  // Além do teto técnico: o bloco que já existia não some da sequência.
  for (const b of [...fila.base, ...fila.especifica]) existente(null, b, b.duracao);
  return blocos;
}
