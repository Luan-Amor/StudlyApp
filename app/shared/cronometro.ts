// Cronômetro do bloco (história 7.1): as contas e os textos, iguais no servidor e na tela. Tudo puro e
// em segundos inteiros, a partir do que está no banco: quem chama informa "agora", e nada é somado aqui.
import { agoraLocal, diaMes, diasAte, hojeLocal } from './cadastro.ts';
import { nomeDoBloco, type BlocoProximo } from './proximo.ts';

/** Os modos que esta versão sabe começar. */
export type ModoCronometro = 'simples';
export type TipoPausa = 'manual' | 'inatividade' | 'pomodoro';

export interface Pausa {
  tipo: TipoPausa;
  inicio: string;
  /** Nulo = pausa aberta. */
  fim: string | null;
  /** O tempo dela voltou a contar. */
  devolvida: boolean;
}
export interface Cronometro {
  modo: ModoCronometro;
  /** Quando o registro o parou. Com o bloco de novo em andamento, espera "Continuar" (D89). */
  paradoEm: string | null;
  pausas: Pausa[];
}
/** O que as contas precisam saber do bloco. */
export interface BlocoContado {
  iniciadoEm: string;
  duracao: number;
}
export type Situacao = 'contando' | 'pausado' | 'terminado';

/** Data e hora local → segundos. */
const seg = (s: string) => {
  const [a, m, d, h, min, sg] = s.split(/\D/).map(Number);
  return new Date(a, m - 1, d, h, min, sg || 0).getTime() / 1000;
};
const segundosDe = (d: Date) => Math.floor(d.getTime() / 1000);
const paraData = (s: number) => new Date(s * 1000);

const aberta = (c: Cronometro) => c.pausas.find((p) => p.fim === null);
/** Desde quando está pausado, ou nulo se não está. */
const pausadoDesde = (c: Cronometro) => aberta(c)?.inicio ?? c.paradoEm;
/** Segundos das pausas fechadas, sem as devolvidas; com `ate`, só a parte antes dele. */
const descontado = (c: Cronometro, ate = Infinity) =>
  c.pausas
    .filter((p) => p.fim !== null && !p.devolvida)
    .reduce((n, p) => n + Math.max(0, Math.min(seg(p.fim!), ate) - seg(p.inicio)), 0);

/** Segundos contados, entre 0 e a duração do bloco. Pausado, o valor não muda com o relógio. */
export function contado(c: Cronometro, b: BlocoContado, agora: Date): number {
  const desde = pausadoDesde(c);
  const instante = desde === null ? segundosDe(agora) : seg(desde);
  return Math.max(0, Math.min(b.duracao * 60, instante - seg(b.iniciadoEm) - descontado(c, instante)));
}

/** Segundos que faltam. */
export const falta = (c: Cronometro, b: BlocoContado, agora: Date): number => b.duracao * 60 - contado(c, b, agora);

export function situacao(c: Cronometro, b: BlocoContado, agora: Date): Situacao {
  if (falta(c, b, agora) === 0) return 'terminado';
  return pausadoDesde(c) === null ? 'contando' : 'pausado';
}

/** Quando o cronômetro termina se nada mudar; nulo se está pausado. */
export function fimDoCronometro(c: Cronometro, b: BlocoContado): Date | null {
  return pausadoDesde(c) === null ? paraData(seg(b.iniciadoEm) + b.duracao * 60 + descontado(c)) : null;
}

/** Quando o próximo minuto contado se completa; nulo se não está contando. O último é o fim. */
export function proximoMinuto(c: Cronometro, b: BlocoContado, agora: Date): Date | null {
  if (situacao(c, b, agora) !== 'contando') return null;
  const minutos = Math.floor(contado(c, b, agora) / 60) + 1;
  return paraData(seg(b.iniciadoEm) + minutos * 60 + descontado(c));
}

/** Tempo do registro: os minutos inteiros contados, no mínimo 1. */
export const minutosContados = (c: Cronometro, b: BlocoContado, agora: Date): number =>
  Math.max(1, Math.floor(contado(c, b, agora) / 60));

/** Segundos de cada tipo de pausa, sem as devolvidas nem a aberta. */
export function somarPausas(pausas: readonly Pausa[]): Partial<Record<TipoPausa, number>> {
  const soma: Partial<Record<TipoPausa, number>> = {};
  for (const { tipo, inicio, fim, devolvida } of pausas) {
    if (fim !== null && !devolvida) soma[tipo] = (soma[tipo] ?? 0) + seg(fim) - seg(inicio);
  }
  return soma;
}

// Textos --------------------------------------------------------------------

/** 2480 → "41:20". */
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
/** Antes da hora: '' se é de hoje (ou do futuro, com o relógio atrasado), "ontem, " ou "em 23 de dezembro, ". */
function dia(data: string, hoje: string): string {
  const dias = diasAte(hoje, data);
  if (dias <= 0) return '';
  return dias === 1 ? 'ontem, ' : `em ${diaMes(data)}, `;
}
const quando = (em: string, agora: Date) => `${dia(em.slice(0, 10), hojeLocal(agora))}às ${em.slice(11, 16)}`;

/** O estado e quanto falta. Terminado, '': esse texto é o de `textoTerminado`. */
export function textoContagem(c: Cronometro, b: BlocoContado, agora: Date): string {
  const s = situacao(c, b, agora);
  if (s === 'terminado') return '';
  const faltam = `Faltam ${mmss(falta(c, b, agora))}`;
  if (s === 'contando') return `${faltam} para terminar.`;
  return `Cronômetro pausado por você ${quando(pausadoDesde(c)!, agora)}. ${faltam}.`;
}
export const textoTerminado = (duracao: number): string => `O cronômetro terminou com ${duracao} min. Registre o bloco.`;

/** Linha de horário com cronômetro: o fim só aparece contando. `c` nulo = o cronômetro saiu da tela (D87). */
export function textoHorarioCronometro(c: Cronometro | null, b: BlocoContado, agora: Date): string {
  const comecou = `Começou ${quando(b.iniciadoEm, agora)}.`;
  const fim = c && situacao(c, b, agora) === 'contando' ? fimDoCronometro(c, b) : null;
  if (!fim) return comecou;
  const [data, hora] = [agoraLocal(fim).slice(0, 10), agoraLocal(fim).slice(11, 16)];
  const [comeco, hoje] = [b.iniciadoEm.slice(0, 10), hojeLocal(agora)];
  // Começado hoje, "do dia seguinte"; começado antes, isso seria hoje, e o texto é outro (D92).
  const outro = comeco >= hoje ? (data > comeco ? ' do dia seguinte' : '') : data > hoje ? ' de amanhã' : '';
  return `${comecou} Fim previsto: ${hora}${outro}.`;
}

export function tituloCronometro(c: Cronometro, b: BlocoContado, agora: Date): string {
  const s = situacao(c, b, agora);
  if (s === 'terminado') return 'Registrar bloco · Studly';
  return s === 'pausado' ? 'Pausado · Studly' : `${Math.ceil(falta(c, b, agora) / 60)} min · Studly`;
}

export const TITULO_NOTIFICACAO_FIM = 'Cronômetro terminado';
/** "Raciocínio Lógico, Porcentagem: 56 min contados. Registre o resultado." */
export const textoNotificacaoFim = (b: Pick<BlocoProximo, 'materia' | 'assunto' | 'duracao'>): string =>
  `${nomeDoBloco(b)}: ${b.duracao} min contados. Registre o resultado.`;

/** "Pausas: 7 min suas.", ou '' se nenhuma chega a um minuto arredondado. */
export function textoPausas(pausas: Partial<Record<TipoPausa, number>>): string {
  const suas = Math.round((pausas.manual ?? 0) / 60);
  return suas ? `Pausas: ${suas} min suas.` : '';
}
