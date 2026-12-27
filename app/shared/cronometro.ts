// Cronômetro do bloco (histórias 7.1 a 7.3): as contas, a regra da inatividade, os focos do Pomodoro e os textos, iguais no servidor e na tela. Tudo puro e
// em segundos inteiros, a partir do que está no banco: quem chama informa "agora", e nada é somado aqui.
import { agoraLocal, diaMes, diasAte, hojeLocal } from './cadastro.ts';
import { nomeDoBloco, type BlocoProximo } from './proximo.ts';

export type ModoCronometro = 'simples' | 'pomodoro';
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
  /** Minutos de foco e de pausa com que ele começou; só em Pomodoro. */
  focoMin?: number;
  pausaMin?: number;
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
/** `descanso` = na pausa do Pomodoro, que termina sozinha. */
export type Situacao = 'contando' | 'descanso' | 'pausado' | 'terminado';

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

// Pomodoro (história 7.3) ------------------------------------------------------

/** Minutos de foco e de pausa (D78). Os usados ficam gravados com o cronômetro. */
export const FOCO_MIN = 25;
export const PAUSA_MIN = 5;
/** Só há pausa se ainda faltarem estes minutos; menos que isso se junta ao último foco (D79). */
const SOBRA_MIN = 10;

/** Os minutos contados ao fim de cada foco que tem pausa depois. */
function fimDosFocos(duracao: number, foco: number): number[] {
  const fins: number[] = [];
  for (let min = foco; duracao - min >= SOBRA_MIN; min += foco) fins.push(min);
  return fins;
}
/** Os segundos contados em cada troca de foco para pausa; nenhum com um foco só ou fora do Pomodoro. */
const trocas = (c: Cronometro, b: BlocoContado): number[] =>
  c.modo === 'pomodoro' ? fimDosFocos(b.duracao, c.focoMin!).map((min) => min * 60) : [];
const segundosDaPausa = (c: Cronometro) => (c.pausaMin ?? 0) * 60;

/** Segundos contados quando a pausa de índice `i` começou, sem o teto da duração. */
const contadoNoComeco = (c: Cronometro, b: BlocoContado, i: number) =>
  seg(c.pausas[i].inicio) - seg(b.iniciadoEm) - descontado({ ...c, pausas: c.pausas.slice(0, i) });

/** As trocas por vir: as de contado maior que o do começo da última pausa do Pomodoro; sem nenhuma, todas (D98). */
function trocasQueFaltam(c: Cronometro, b: BlocoContado): number[] {
  const ultima = c.pausas.findLastIndex((p) => p.tipo === 'pomodoro');
  if (ultima < 0) return trocas(c, b);
  const feito = contadoNoComeco(c, b, ultima);
  return trocas(c, b).filter((t) => t > feito);
}
/** A hora da próxima troca que ainda não está em `pausas`, em segundos; nula se não há, ou se está pausado. */
function proximaTroca(c: Cronometro, b: BlocoContado): number | null {
  const [troca] = pausadoDesde(c) === null ? trocasQueFaltam(c, b) : [];
  return troca === undefined ? null : seg(b.iniciadoEm) + troca + descontado(c);
}
const pausaDoPomodoro = (c: Cronometro, inicio: number): Pausa => ({
  id: 0,
  tipo: 'pomodoro',
  inicio: agoraLocal(paraData(inicio)),
  fim: agoraLocal(paraData(inicio + segundosDaPausa(c))),
  devolvida: false,
});

/**
 * O cronômetro com as pausas do Pomodoro cuja hora já chegou e que ninguém gravou ainda, com id 0. As contas
 * partem daqui: a tela troca na hora, e o resultado é o mesmo antes e depois de o servidor gravar.
 */
export function comPausasDaHora(c: Cronometro, b: BlocoContado, agora: Date): Cronometro {
  let atual = c;
  for (;;) {
    const troca = proximaTroca(atual, b);
    if (troca === null || troca > segundosDe(agora)) return atual;
    atual = { ...atual, pausas: [...atual.pausas, pausaDoPomodoro(c, troca)] };
  }
}

/** A pausa do Pomodoro em curso, ou nula. Com id 0, ainda não foi gravada. */
export function pausaEmCurso(c: Cronometro, b: BlocoContado, agora: Date): Pausa | null {
  if (pausadoDesde(c) !== null) return null;
  const instante = segundosDe(agora);
  return comPausasDaHora(c, b, agora).pausas.find((p) => p.tipo === 'pomodoro' && seg(p.inicio) <= instante && instante < seg(p.fim!)) ?? null;
}

/**
 * Um clique em `agora` fez o tempo voltar a contar: a pausa do Pomodoro a gravar, se o contado passou de uma
 * troca que falta. Uma só vale por todas as passadas (D98). Se faltam menos de 10 min, ela tem 0 s: diz que a
 * troca passou sem pausa (D97). Com o relógio atrasado, nunca começa antes do início nem do fim da última pausa.
 */
export function pausaDoClique(c: Cronometro, b: BlocoContado, agora: Date): { inicio: string; fim: string } | null {
  if (pausadoDesde(c) !== null) return null;
  const inicio = Math.max(segundosDe(agora), seg(b.iniciadoEm), ...c.pausas.map((p) => seg(p.fim!)));
  const feito = inicio - seg(b.iniciadoEm) - descontado(c);
  if (!trocasQueFaltam(c, b).some((t) => t <= feito)) return null;
  const p = pausaDoPomodoro(c, inicio);
  return { inicio: p.inicio, fim: b.duracao * 60 - feito >= SOBRA_MIN * 60 ? p.fim! : p.inicio };
}

/**
 * O bloco foi registrado em `agora`: as pausas do Pomodoro a gravar (id 0) ou a encurtar. A última termina no
 * registro, mas nunca antes do próprio começo. Se ele já estava parado, nenhuma.
 */
export function pausasAoParar(c: Cronometro, b: BlocoContado, agora: Date): Pausa[] {
  if (c.paradoEm !== null) return [];
  const hora = agoraLocal(agora);
  const corta = (p: Pausa, i: number, todas: Pausa[]) => i === todas.length - 1 && p.tipo === 'pomodoro' && p.fim! > hora;
  return comPausasDaHora(c, b, agora).pausas.flatMap((p, i, todas) => {
    if (corta(p, i, todas)) return [{ ...p, fim: p.inicio > hora ? p.inicio : hora }];
    return p.id === 0 ? [p] : [];
  });
}

/** Em que foco está, de quantos, e quantos segundos faltam para a próxima pausa ou, no último, para o fim. */
function focoAtual(c: Cronometro, b: BlocoContado, agora: Date): { numero: number; total: number; falta: number; ultimo: boolean } {
  const fins = trocas(c, b);
  const feito = contado(c, b, agora);
  const feitas = fins.filter((t) => t <= feito).length;
  return { numero: feitas + 1, total: fins.length + 1, falta: (fins[feitas] ?? b.duracao * 60) - feito, ultimo: feitas === fins.length };
}

// Contas ------------------------------------------------------------------------

/** Segundos contados, entre 0 e a duração do bloco. Pausado ou na pausa do Pomodoro, o valor não muda com o relógio. */
export function contado(c: Cronometro, b: BlocoContado, agora: Date): number {
  const desde = pausadoDesde(c);
  const instante = desde === null ? segundosDe(agora) : seg(desde);
  return Math.max(0, Math.min(b.duracao * 60, instante - seg(b.iniciadoEm) - descontado(comPausasDaHora(c, b, agora), instante)));
}

/** Segundos que faltam. */
export const falta = (c: Cronometro, b: BlocoContado, agora: Date): number => b.duracao * 60 - contado(c, b, agora);

export function situacao(c: Cronometro, b: BlocoContado, agora: Date): Situacao {
  if (falta(c, b, agora) === 0) return 'terminado';
  if (pausadoDesde(c) !== null) return 'pausado';
  return pausaEmCurso(c, b, agora) ? 'descanso' : 'contando';
}

/** Quando o cronômetro termina se nada mudar, com as pausas do Pomodoro por vir; nulo se está pausado. */
export function fimDoCronometro(c: Cronometro, b: BlocoContado): Date | null {
  if (pausadoDesde(c) !== null) return null;
  return paraData(seg(b.iniciadoEm) + b.duracao * 60 + descontado(c) + trocasQueFaltam(c, b).length * segundosDaPausa(c));
}

/**
 * Quando a situação muda sozinha: a próxima troca, o fim da pausa do Pomodoro ou o fim do cronômetro. Uma pausa gravada
 * que o relógio desta página ainda não alcançou também conta. Nulo se está pausado ou terminado.
 */
export function proximaMudanca(c: Cronometro, b: BlocoContado, agora: Date): Date | null {
  const fim = fimDoCronometro(c, b);
  if (!fim || agora >= fim) return null;
  const instante = segundosDe(agora);
  const ja = comPausasDaHora(c, b, agora);
  const pomodoro = ja.pausas.filter((p) => p.tipo === 'pomodoro').flatMap((p) => [seg(p.inicio), seg(p.fim!)]);
  const depois = [...pomodoro, proximaTroca(ja, b) ?? 0, segundosDe(fim)].filter((s) => s > instante);
  return paraData(Math.min(...depois));
}

/** Quando a tela muda: o próximo minuto contado se completa, ou a situação muda. Nulo se nada muda com o relógio. O último é o fim. */
export function proximoMinuto(c: Cronometro, b: BlocoContado, agora: Date): Date | null {
  const s = situacao(c, b, agora);
  if (s !== 'contando') return s === 'descanso' ? proximaMudanca(c, b, agora) : null;
  const minutos = Math.floor(contado(c, b, agora) / 60) + 1;
  const comeca = seg(b.iniciadoEm) + minutos * 60;
  if (c.modo === 'simples') return paraData(comeca + descontado(c));
  const ja = comPausasDaHora(c, b, agora);
  const passadas = descontado({ ...ja, pausas: ja.pausas.filter((p) => seg(p.inicio) <= segundosDe(agora)) });
  const mudanca = proximaMudanca(c, b, agora);
  return paraData(Math.min(comeca + passadas, mudanca ? segundosDe(mudanca) : Infinity));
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
 * Os 5 minutos se completam antes da próxima troca do Pomodoro ou, se não há, antes de o cronômetro terminar. Sem olhar a hora de agora: com o app fechado às
 * 14:20 e reaberto às 16:00, o cronômetro parece terminado, mas pausou às 14:20.
 */
const inatividadePrimeiro = (c: Cronometro, b: BlocoContado, desde: number) =>
  desde + INATIVIDADE <= (proximaTroca(c, b) ?? segundosDe(fimDoCronometro(c, b)!));

/** O que uma leitura do uso muda no banco. */
export interface MudancaDeUso {
  sinalEm: string;
  /** A pausa aberta por uma leitura que falhou, com o começo certo; `inicio` nulo = ela não devia existir, e sai. */
  corrigir?: { id: number; inicio: string | null };
  /** A hora em que termina a pausa por inatividade que estava aberta. */
  fechar?: string;
  /** Pausas por inatividade e do Pomodoro a gravar, na ordem. */
  novas: Pick<Pausa, 'tipo' | 'inicio' | 'fim'>[];
}

/**
 * A regra da inatividade e das trocas do Pomodoro: o que muda com a leitura feita em `em`, que viu o último uso em `sinal`. Nulo se a
 * inatividade não é medida agora. Ler na hora ou atrasado dá as mesmas pausas, também depois de leituras que falharam (D109).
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
  const gravar = (tipo: TipoPausa, inicio: string, fim: string | null) => {
    mudanca.novas.push({ tipo, inicio, fim });
    pausas = [...pausas, { id: 0, tipo, inicio, fim, devolvida: false }];
  };
  /**
   * Percorre, na ordem, o que houve de `de`, o último uso, até `ate`, sem nenhum uso no meio. `voltou`: em `ate`
   * houve uso, e a pausa por inatividade termina ali, se tem menos de 30 min.
   */
  const percorrer = (de: number, ate: number, voltou: boolean) => {
    for (;;) {
      const desde = semUsoDesde(atual(), b, de);
      if (inatividadePrimeiro(atual(), b, desde)) {
        if (ate - desde >= INATIVIDADE) gravar('inatividade', local(desde), voltou && ate - desde < PAUSA_LONGA ? local(ate) : null);
        return;
      }
      const troca = proximaTroca(atual(), b);
      if (troca === null || troca > ate) return;
      const { inicio, fim } = pausaDoPomodoro(c, troca);
      gravar('pomodoro', inicio, fim);
    }
  };

  const pausa = aberta(c);
  // Pausa aberta por uma leitura certa só vê uso novo 5 min ou mais depois do próprio começo: se o uso é de antes, foi uma falha
  // que a abriu. Com o relógio atrasado, ou num clique, que é uso na hora da leitura, isso não vale: a pausa só termina.
  const limite = pausa ? seg(pausa.inicio) + INATIVIDADE : 0;
  const provisoria = pausa && novo && visto < limite && lidaEm >= limite ? pausa : null;
  // Percorre de novo, do sinal guardado, que a falha não mudou, como se ela não existisse.
  if (provisoria) pausas = pausas.filter((p) => p !== provisoria);
  if (pausa && !provisoria) {
    if (!novo || visto - seg(pausa.inicio) >= PAUSA_LONGA) return mudanca;
    // Com o relógio atrasado, a pausa termina no próprio começo.
    const fim = local(Math.max(visto, seg(pausa.inicio)));
    mudanca.fechar = fim;
    pausas = pausas.map((p) => (p === pausa ? { ...p, fim } : p));
  } else if (novo) percorrer(anterior, visto, true);
  if (!aberta(atual())) percorrer(ultimo, lidaEm, false);
  if (provisoria) {
    // A pausa aberta que saiu daqui é a mesma, com outro começo.
    const certa = mudanca.novas.find((p) => p.fim === null);
    mudanca.corrigir = { id: provisoria.id, inicio: certa?.inicio ?? null };
    mudanca.novas = mudanca.novas.filter((p) => p !== certa);
  }
  return mudanca;
}

/**
 * A leitura feita em `em` falhou: nenhum uso novo conhecido (D101). O que muda no banco, ou nulo. Pode abrir uma pausa por
 * inatividade desde o último uso conhecido, mas nunca termina uma. Só abre se o app ficou 5 min parado: também desde a leitura
 * `anterior`, certa ou não, nula se o app acabou de abrir (D105, D108). Sem pausa, e só com `semDeteccao`, a hora da leitura vale como uso.
 */
export function aplicarFalha(c: Cronometro, b: BlocoContado, sinalEm: string, em: Date, semDeteccao: boolean, anterior: Date | null): MudancaDeUso | null {
  if (naoMede(c) || aberta(c)) return null;
  const sinal = seg(sinalEm);
  const paradoDesde = Math.max(semUsoDesde(c, b, sinal), anterior ? segundosDe(anterior) : -Infinity);
  // Começado na 7.1, não há ponto de onde medir (D93).
  const mede = !usoNuncaLido(sinalEm, b.iniciadoEm) && segundosDe(em) - paradoDesde >= INATIVIDADE;
  const mudanca = mede ? aplicarLeitura(c, b, sinalEm, em, paraData(sinal)) : null;
  if (!semDeteccao || mudanca?.novas.some((p) => p.tipo === 'inatividade')) return mudanca;
  // Sem passar por `aplicarLeitura`, que veria uma ausência no trecho das falhas: dele, só entram as trocas do Pomodoro.
  const novas = comPausasDaHora(c, b, em).pausas.slice(c.pausas.length);
  return {
    sinalEm: sinalGravavel(agoraLocal(em), b.iniciadoEm),
    novas: novas.map(({ tipo, inicio, fim }) => ({ tipo, inicio, fim })),
  };
}

/**
 * Quando ler o uso de novo; nulo se não há o que ler. Além de a cada 30 s, 1 segundo antes de cada limite e
 * aos 5 minutos: o computador só informa o último uso, e quem voltou pouco antes do limite pareceria ausente (D96).
 * Em Pomodoro, também na hora da troca; com a pausa dele gravada, só no fim dela.
 */
export function proximaLeitura(c: Cronometro, b: BlocoContado, sinalEm: string, ultima: Date | null, agora: Date): Date | null {
  if (naoMede(c)) return null;
  const descanso = pausaEmCurso(c, b, agora);
  if (descanso?.id) return paraData(seg(descanso.fim!));
  const desde = semUsoDesde(c, b, seg(sinalEm));
  const troca = proximaTroca(c, b);
  const fim = fimDoCronometro(c, b);
  // Terminado de vez: nem uma leitura atrasada acharia uma pausa antes do fim, nem há troca por gravar.
  if (fim && agora >= fim && (usoNuncaLido(sinalEm, b.iniciadoEm) || (troca === null && !inatividadePrimeiro(c, b, desde)))) return null;
  if (!ultima || agora < ultima) return agora;
  const limites = [desde + INATIVIDADE - 1, desde + INATIVIDADE];
  const pausa = aberta(c);
  if (pausa) limites.push(seg(pausa.inicio) + PAUSA_LONGA - 1);
  if (troca !== null) limites.push(troca);
  const depois = limites.map((s) => s * 1000).filter((ms) => ms > ultima.getTime());
  return new Date(Math.min(ultima.getTime() + ENTRE_LEITURAS * 1000, ...depois));
}

/** A pausa de "Eu estava estudando": a última, se foi por inatividade e ainda não foi devolvida, até o cronômetro terminar (D94). */
export function pausaADevolver(c: Cronometro, b: BlocoContado, agora: Date): Pausa | null {
  const p = comPausasDaHora(c, b, agora).pausas.at(-1);
  return p && p.tipo === 'inatividade' && !p.devolvida && situacao(c, b, agora) !== 'terminado' ? p : null;
}

/** Tempo do registro: os minutos inteiros contados, no mínimo 1. */
export const minutosContados = (c: Cronometro, b: BlocoContado, agora: Date): number =>
  Math.max(1, Math.floor(contado(c, b, agora) / 60));

/** Os minutos contados numa hora que já passou, com as pausas conhecidas hoje: uma ausência descoberta depois os diminui. */
export function minutosNaHora(c: Cronometro, b: BlocoContado, hora: Date): number {
  const jaTinha = (s: string) => seg(s) <= segundosDe(hora);
  const paradoEm = c.paradoEm !== null && jaTinha(c.paradoEm) ? c.paradoEm : null;
  return minutosContados({ ...c, paradoEm, pausas: c.pausas.filter((p) => jaTinha(p.inicio)) }, b, hora);
}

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
/** "25", "25 e 31" ou "25, 25 e 10". */
const lista = (partes: string[]) => (partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`);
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

const textoFoco = ({ numero, total }: { numero: number; total: number }) => `Foco ${numero} de ${total}`;

/** Sob a opção "Pomodoro", antes de começar (E07-REQ-33): "2 focos, de 25 e 31 min, com pausa de 5 min entre eles." */
export function textoFocos(duracao: number): string {
  const fins = [0, ...fimDosFocos(duracao, FOCO_MIN), duracao];
  const focos = fins.slice(1).map((min, i) => min - fins[i]);
  if (focos.length === 1) return 'Este bloco cabe em um foco só, sem pausa.';
  return `${focos.length} focos, de ${lista(focos.map(String))} min, com ${focos.length > 2 ? 'pausas' : 'pausa'} de ${PAUSA_MIN} min entre eles.`;
}

/** O estado para o leitor de tela, sem nada que mude a cada segundo (D100). Terminado, '': o texto é o de `textoTerminado`. */
export function textoSituacao(c: Cronometro, b: BlocoContado, agora: Date): string {
  switch (situacao(c, b, agora)) {
    case 'terminado':
      return '';
    case 'pausado':
      return 'Cronômetro pausado.';
    case 'descanso':
      return `Pausa de ${minutosDaPausa(pausaEmCurso(c, b, agora)!)} min.`;
    case 'contando': {
      const f = focoAtual(c, b, agora);
      return f.total === 1 ? 'Cronômetro contando.' : `${textoFoco(f)}.`;
    }
  }
}

/** O estado e quanto falta. Terminado, '': esse texto é o de `textoTerminado`. */
export function textoContagem(c: Cronometro, b: BlocoContado, agora: Date): string {
  const s = situacao(c, b, agora);
  if (s === 'terminado') return '';
  const faltam = `Faltam ${mmss(falta(c, b, agora))}`;
  if (s === 'descanso') return `Pausa. O foco volta sozinho em ${mmss(seg(pausaEmCurso(c, b, agora)!.fim!) - segundosDe(agora))}.`;
  if (s === 'contando') {
    const f = focoAtual(c, b, agora);
    if (f.total === 1) return `${faltam} para terminar.`;
    return `${textoFoco(f)}. Faltam ${mmss(f.falta)} para ${f.ultimo ? 'terminar' : 'a pausa'}.`;
  }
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

/** Linha de horário com cronômetro: o fim só aparece contando ou na pausa do Pomodoro. `c` nulo = o cronômetro saiu da tela (D87). */
export function textoHorarioCronometro(c: Cronometro | null, b: BlocoContado, agora: Date): string {
  const comecou = `Começou ${quando(b.iniciadoEm, agora)}.`;
  const fim = c && ['contando', 'descanso'].includes(situacao(c, b, agora)) ? fimDoCronometro(c, b) : null;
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
  if (s === 'descanso') return 'Pausa · Studly';
  return s === 'pausado' ? 'Pausado · Studly' : `${Math.ceil(focoAtual(c, b, agora).falta / 60)} min · Studly`;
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

/** O que a última pausa do Pomodoro tem a dizer: começou ou terminou. */
export interface AvisoPomodoro {
  momento: 'pausa' | 'foco';
  pausa: Pausa;
  /** Nulo se foi um clique que a começou ou terminou: a tela já respondeu. */
  notificacao: { titulo: string; texto: string } | null;
}
/**
 * Só a partir do que o servidor gravou, nunca das pausas de id 0. Automática ou de clique sai do próprio estado,
 * e por isso vale igual em qualquer aba: a automática começa com o contado exato de uma troca, e termina inteira.
 * Nulo também se o relógio desta página ainda não chegou ao começo da pausa.
 */
export function avisoPomodoro(c: Cronometro, b: BlocoContado, agora: Date): AvisoPomodoro | null {
  const pausa = c.pausas.at(-1);
  if (pausa?.tipo !== 'pomodoro' || c.paradoEm !== null || situacao(c, b, agora) === 'terminado') return null;
  const [inicio, fim, instante] = [seg(pausa.inicio), seg(pausa.fim!), segundosDe(agora)];
  if (instante < inicio) return null;
  if (instante < fim) {
    // Devolver ou continuar também pode deixar o contado exato de uma troca, mas aí a pausa anterior termina no clique,
    // no segundo em que esta começa. Antes de uma troca automática há sempre algum foco.
    const noClique = c.pausas.at(-2)?.fim === pausa.inicio;
    const automatica = !noClique && trocas(c, b).includes(contadoNoComeco(c, b, c.pausas.length - 1));
    const texto = `${minutosDaPausa(pausa)} min de pausa. O foco volta às ${hora(pausa.fim!)}.`;
    return { momento: 'pausa', pausa, notificacao: automatica ? { titulo: 'Hora da pausa', texto } : null };
  }
  // O que falta do foco na hora em que a pausa acabou, e não agora: o aviso pode atrasar (D99).
  const f = focoAtual(c, b, paraData(fim));
  const texto = `${textoFoco(f)}, de ${Math.ceil(f.falta / 60)} min.`;
  return { momento: 'foco', pausa, notificacao: fim - inicio === segundosDaPausa(c) ? { titulo: 'Fim da pausa', texto } : null };
}

/** "Pausas: 5 min do Pomodoro, 7 min por inatividade e 3 min suas.", ou '' se nenhuma chega a um minuto arredondado. */
export function textoPausas(pausas: Partial<Record<TipoPausa, number>>): string {
  const partes = ([['pomodoro', 'do Pomodoro'], ['inatividade', 'por inatividade'], ['manual', 'suas']] as const)
    .map(([tipo, nome]) => [emMinutos(pausas[tipo] ?? 0), nome] as const)
    .filter(([min]) => min > 0)
    .map(([min, nome]) => `${min} min ${nome}`);
  return partes.length ? `Pausas: ${lista(partes)}.` : '';
}
