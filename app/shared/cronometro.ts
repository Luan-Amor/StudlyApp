// Cronômetro do bloco (histórias 7.1 e 7.2): as contas, a regra da inatividade e os textos, iguais no servidor e na tela. Tudo puro e
// em segundos inteiros, a partir do que está no banco: quem chama informa "agora", e nada é somado aqui.
import { agoraLocal, diaMes, diasAte, hojeLocal } from './cadastro.ts';
import { nomeDoBloco, type BlocoProximo } from './proximo.ts';

/** Os modos que esta versão sabe começar. */
export type ModoCronometro = 'simples';
export type TipoPausa = 'manual' | 'inatividade' | 'pomodoro';

export interface Pausa {
  id: number;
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
  /** Na ordem em que começaram. */
  pausas: Pausa[];
  /** O computador não informa o uso (E07-REQ-30). Só o servidor em execução sabe: não vem do banco. */
  semDeteccao?: true;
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

// Inatividade (história 7.2) ---------------------------------------------------
// "Sinal" é o último uso do computador. Tudo em segundos.

/** Sem uso por este tempo, o cronômetro pausa (D70). */
export const INATIVIDADE = 5 * 60;
/** Pausa por inatividade deste tamanho só volta com "Continuar" (D72). */
export const PAUSA_LONGA = 30 * 60;
/** De quanto em quanto tempo o servidor lê o uso. */
export const ENTRE_LEITURAS = 30;

/**
 * `sinal_em` igual ao início é um valor reservado: o cronômetro começou na versão 7.1, que gravava o próprio
 * início e nunca leu o uso do computador (D93). A primeira leitura só troca o valor, sem criar pausa. A
 * versão 7.2 nunca grava esse valor: ver `sinalGravavel`.
 */
const usoNuncaLido = (sinalEm: string, iniciadoEm: string) => sinalEm === iniciadoEm;
/** O que gravar em `sinal_em`: o próprio início, que é reservado, vira 1 segundo antes. Isso não entra em conta nenhuma. */
export const sinalGravavel = (sinalEm: string, iniciadoEm: string): string =>
  usoNuncaLido(sinalEm, iniciadoEm) ? agoraLocal(paraData(seg(iniciadoEm) - 1)) : sinalEm;

/** De onde se mede a inatividade: o último sinal, o início ou o fim da última pausa, o que for mais tarde. */
const semUsoDesde = (c: Cronometro, b: BlocoContado, sinal: number) =>
  Math.max(sinal, seg(b.iniciadoEm), ...c.pausas.filter((p) => p.fim !== null).map((p) => seg(p.fim!)));
/** Parado pelo registro ou em pausa de outro tipo: a inatividade não é medida. */
const naoMede = (c: Cronometro) => c.paradoEm !== null || c.pausas.some((p) => p.fim === null && p.tipo !== 'inatividade');
/**
 * Os 5 minutos se completam antes de o cronômetro terminar. Sem olhar a hora de agora: com o app fechado às
 * 14:20 e reaberto às 16:00, o cronômetro parece terminado, mas pausou às 14:20.
 */
const pausaAntesDoFim = (c: Cronometro, b: BlocoContado, desde: number) => (desde + INATIVIDADE) * 1000 <= fimDoCronometro(c, b)!.getTime();

/** O que uma leitura do uso muda no banco. */
export interface MudancaDeUso {
  sinalEm: string;
  /** A hora em que termina a pausa por inatividade que estava aberta. */
  fechar?: string;
  /** Pausas por inatividade a gravar, na ordem. */
  novas: { inicio: string; fim: string | null }[];
}

/**
 * A regra da inatividade: o que muda com a leitura feita em `em`, que viu o último uso em `sinal`. Nulo se a
 * inatividade não é medida agora. Ler na hora ou atrasado dá as mesmas pausas.
 */
export function aplicarLeitura(c: Cronometro, b: BlocoContado, sinalEm: string, em: Date, sinal: Date): MudancaDeUso | null {
  if (naoMede(c)) return null;
  const local = (s: number) => agoraLocal(paraData(s));
  const lidaEm = segundosDe(em);
  if (usoNuncaLido(sinalEm, b.iniciadoEm)) return { sinalEm: sinalGravavel(local(lidaEm), b.iniciadoEm), novas: [] };

  const anterior = Math.min(seg(sinalEm), lidaEm);
  const visto = Math.min(segundosDe(sinal), lidaEm);
  const novo = visto - anterior > 1;
  const ultimo = novo ? visto : anterior;
  const mudanca: MudancaDeUso = { sinalEm: sinalGravavel(local(ultimo), b.iniciadoEm), novas: [] };
  let pausas = c.pausas;
  const atual = () => ({ ...c, pausas });
  const gravar = (inicio: number, fim: number | null) => {
    const nova = { inicio: local(inicio), fim: fim === null ? null : local(fim) };
    mudanca.novas.push(nova);
    pausas = [...pausas, { id: 0, tipo: 'inatividade', devolvida: false, ...nova }];
  };

  const pausa = aberta(c);
  if (pausa) {
    if (!novo || visto - seg(pausa.inicio) >= PAUSA_LONGA) return mudanca;
    // Com o relógio atrasado, a pausa termina no próprio começo.
    const fim = local(Math.max(visto, seg(pausa.inicio)));
    mudanca.fechar = fim;
    pausas = pausas.map((p) => (p === pausa ? { ...p, fim } : p));
  } else if (novo) {
    const desde = semUsoDesde(c, b, anterior);
    if (visto - desde >= INATIVIDADE && pausaAntesDoFim(c, b, desde)) gravar(desde, visto - desde < PAUSA_LONGA ? visto : null);
  }
  if (aberta(atual())) return mudanca;
  const desde = semUsoDesde(atual(), b, ultimo);
  if (lidaEm - desde >= INATIVIDADE && pausaAntesDoFim(atual(), b, desde)) gravar(desde, null);
  return mudanca;
}

/**
 * Quando ler o uso de novo; nulo se não há o que ler. Além de a cada 30 s, 1 segundo antes de cada limite e
 * aos 5 minutos: o computador só informa o último uso, e quem voltou pouco antes do limite pareceria ausente (D96).
 */
export function proximaLeitura(c: Cronometro, b: BlocoContado, sinalEm: string, ultima: Date | null, agora: Date): Date | null {
  if (naoMede(c)) return null;
  const desde = semUsoDesde(c, b, seg(sinalEm));
  const fim = fimDoCronometro(c, b);
  // Terminado de vez: nem uma leitura atrasada acharia uma pausa antes do fim.
  if (fim && agora >= fim && (usoNuncaLido(sinalEm, b.iniciadoEm) || !pausaAntesDoFim(c, b, desde))) return null;
  if (!ultima || agora < ultima) return agora;
  const limites = [desde + INATIVIDADE - 1, desde + INATIVIDADE];
  const pausa = aberta(c);
  if (pausa) limites.push(seg(pausa.inicio) + PAUSA_LONGA - 1);
  const depois = limites.map((s) => s * 1000).filter((ms) => ms > ultima.getTime());
  return new Date(Math.min(ultima.getTime() + ENTRE_LEITURAS * 1000, ...depois));
}

/** A pausa de "Eu estava estudando": a última, se foi por inatividade e ainda não foi devolvida, até o cronômetro terminar (D94). */
export function pausaADevolver(c: Cronometro, b: BlocoContado, agora: Date): Pausa | null {
  const p = c.pausas.at(-1);
  return p && p.tipo === 'inatividade' && !p.devolvida && situacao(c, b, agora) !== 'terminado' ? p : null;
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
const hora = (em: string) => em.slice(11, 16);
/** O dia da hora gravada: '' se é hoje (ou no futuro, com o relógio atrasado), "ontem" ou "23 de dezembro". */
function dia(em: string, agora: Date): string {
  const data = em.slice(0, 10);
  const dias = diasAte(hojeLocal(agora), data);
  if (dias <= 0) return '';
  return dias === 1 ? 'ontem' : diaMes(data);
}
/** "ontem" ou "em 23 de dezembro". */
const noDia = (d: string) => (d === 'ontem' ? d : `em ${d}`);
function quando(em: string, agora: Date): string {
  const d = dia(em, agora);
  return `${d && `${noDia(d)}, `}às ${hora(em)}`;
}

/** O estado e quanto falta. Terminado, '': esse texto é o de `textoTerminado`. */
export function textoContagem(c: Cronometro, b: BlocoContado, agora: Date): string {
  const s = situacao(c, b, agora);
  if (s === 'terminado') return '';
  const faltam = `Faltam ${mmss(falta(c, b, agora))}`;
  if (s === 'contando') return `${faltam} para terminar.`;
  const p = aberta(c);
  if (p?.tipo === 'inatividade') {
    const d = dia(p.inicio, agora);
    return `Cronômetro pausado: sem uso do computador desde ${d && `${d}, às `}${hora(p.inicio)}. ${faltam}.`;
  }
  return `Cronômetro pausado por você ${quando(pausadoDesde(c)!, agora)}. ${faltam}.`;
}
export const textoTerminado = (duracao: number): string => `O cronômetro terminou com ${duracao} min. Registre o bloco.`;

const emMinutos = (s: number) => Math.round(s / 60);
/** Minutos de uma pausa já fechada. */
const minutosDaPausa = (p: Pausa) => emMinutos(seg(p.fim!) - seg(p.inicio));

/** Depois da volta: quanto tempo ficou de fora, com o dia de cada ponta se não foi hoje (D91). */
export function textoVolta(p: Pausa, agora: Date): string {
  const [de, ate] = [dia(p.inicio, agora), dia(p.fim!, agora)];
  const mesmoDia = !de || p.inicio.slice(0, 10) === p.fim!.slice(0, 10);
  const periodo = mesmoDia
    ? `${de && ` ${noDia(de)}`}, das ${hora(p.inicio)} às ${hora(p.fim!)}`
    : `, de ${de}, às ${hora(p.inicio)}, até ${ate || 'hoje'}, às ${hora(p.fim!)}`;
  return `Você ficou ${minutosDaPausa(p)} min sem usar o computador${periodo}. Esse tempo não conta.`;
}
export const textoDevolvidos = (p: Pausa): string => `${minutosDaPausa(p)} min devolvidos.`;
export const SEM_DETECCAO = 'Este computador não informa quando você para. Pause o cronômetro ao parar.';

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

export const TITULO_NOTIFICACAO_PAUSA = 'Cronômetro pausado';
/** Fica parada na tela: se a pausa começou antes de hoje, usa sempre a data, nunca "ontem" (D91). */
export function textoNotificacaoPausa(p: Pausa, agora: Date): string {
  const data = dia(p.inicio, agora) && `${diaMes(p.inicio.slice(0, 10))}, às `;
  return `Sem uso do computador desde ${data}${hora(p.inicio)}. Esse tempo não conta.`;
}
export const TITULO_NOTIFICACAO_VOLTA = 'Cronômetro de volta';
export const textoNotificacaoVolta = (p: Pausa): string =>
  `${minutosDaPausa(p)} min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco.`;

/** "Pausas: 7 min por inatividade e 3 min suas.", ou '' se nenhuma chega a um minuto arredondado. */
export function textoPausas(pausas: Partial<Record<TipoPausa, number>>): string {
  const partes = ([['inatividade', 'por inatividade'], ['manual', 'suas']] as const)
    .map(([tipo, nome]) => [emMinutos(pausas[tipo] ?? 0), nome] as const)
    .filter(([min]) => min > 0)
    .map(([min, nome]) => `${min} min ${nome}`);
  return partes.length ? `Pausas: ${partes.join(' e ')}.` : '';
}
