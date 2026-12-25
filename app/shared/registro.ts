// Registro do fim do bloco (história 4.2): o que a tela envia, o que é recusado, como os minutos se
// dividem e os textos do resumo. A tela e o servidor usam as mesmas regras. Tudo puro: quem chama
// informa "agora".
import type { Situacao } from './caderno.ts';
import { dataBr, diaMes, diasAte, hojeLocal, limiteMinutos, plural } from './cadastro.ts';
import { textoPausas, type TipoPausa } from './cronometro.ts';

/** Questões novas para o bloco contar como concluído (INV-5). */
export const NOVAS_MIN = 10;
export const FEITAS_MAX = 200;
export const TEMPO_MAX = 240;

export type Comeco = 'leitura' | 'resumo' | 'direto';
/** O que o usuário digitou, ou o número já lido. */
export type Digitado = string | number | null;

export interface NumerosDigitados {
  /** Erradas refeitas e quantas delas certas: só em revisão; ausentes nos outros blocos. */
  refeitas?: Digitado;
  refeitasCertas?: Digitado;
  feitas: Digitado;
  certas: Digitado;
  chute: Digitado;
  consulta: Digitado;
  /** Texto como "42" ou "1h10"; número já está em minutos. */
  tempo: Digitado;
}

/** O bloco em andamento que a tela mostrava e o que o usuário informou. */
export interface PedidoRegistro extends NumerosDigitados {
  id: number;
  iniciadoEm: string | null;
  /** Só em bloco com leitura inicial; ausente = direto nas questões. */
  comeco?: Comeco;
  /** Nulo = "O assunto todo", ou assunto com menos de dois tópicos. */
  topico: number | null;
  /** O tempo é o contado pelo cronômetro, sem o usuário mexer no campo. Ausente sem cronômetro. */
  tempoContado?: boolean;
  /** Só confere se o pedido foi gravado; nunca grava. */
  soConferir?: boolean;
}

/** Na ordem da tela: o foco vai ao primeiro recusado. */
export const CAMPOS = ['refeitas', 'refeitasCertas', 'feitas', 'certas', 'chute', 'consulta', 'tempo', 'topico'] as const;
export type Campo = (typeof CAMPOS)[number];
/** Motivo da recusa de cada campo. */
export type ErrosRegistro = Partial<Record<Campo, string>>;

export interface Numeros {
  /** Só em revisão. */
  refeitas?: number;
  refeitasCertas?: number;
  feitas: number;
  certas: number;
  chute: number;
  consulta: number;
  tempo: number;
}

// Recusas -----------------------------------------------------------------

export const FEITAS_VAZIO = 'Informe quantas questões você fez. Se não fez nenhuma, escreva 0.';
export const CERTAS_VAZIO = 'Informe quantas você acertou. Se não acertou nenhuma, escreva 0.';
export const CHUTE_VAZIO = 'Informe quantos acertos foram no chute. Se nenhum, escreva 0.';
export const REFEITAS_VAZIO = 'Informe quantas questões erradas você refez. Se não refez nenhuma, escreva 0.';
export const REFEITAS_CERTAS_VAZIO = 'Informe quantas das refeitas você acertou. Se não acertou nenhuma, escreva 0.';
export const NUMERO_NEGATIVO = 'O número não pode ser negativo.';
export const NUMERO_TEXTO = 'Use um número inteiro, como 14.';
export const FEITAS_ALTO = `O máximo é ${FEITAS_MAX} questões por bloco. Confira o número.`;
export const TEMPO_TEXTO = 'Informe o tempo em minutos, como 42, ou 1h10.';
export const TEMPO_CURTO = 'O tempo precisa ser de pelo menos 1 minuto.';
export const TEMPO_ALTO = 'O máximo é 4 horas por bloco. Confira o tempo.';
export const TOPICO_SAIU = 'Esse tópico saiu do edital. Escolha outro ou “O assunto todo”.';

/** Número digitado; nulo se vazio; NaN se não for número. Decimal volta decimal, para ser recusado. */
function numero(v: Digitado): number | null {
  if (v === null || typeof v === 'number') return v;
  const t = v.trim().replace('−', '-');
  if (t === '') return null;
  if (/^[-+]?\d+$/.test(t)) return Number(t);
  // "-1,5" é negativo antes de ser decimal; "14,0" continua a não ser inteiro.
  return /^-(\d+[.,]\d*|[.,]\d+)$/.test(t) ? -1 : NaN;
}

/** Motivo de o número não valer sozinho, ou '' se vale. */
const numeroErro = (n: number) => (n < 0 ? NUMERO_NEGATIVO : Number.isInteger(n) ? '' : NUMERO_TEXTO);

/**
 * Tempo → minutos. Ao contrário do limite do dia, número inteiro sem unidade é em minutos, e decimal
 * sem unidade não vale. Nulo se vazio; NaN se não for um tempo.
 */
export function tempoMinutos(v: Digitado): number | null {
  if (v === null || typeof v === 'number') return v;
  const t = v.trim().replace('−', '-');
  if (/^[-+]?\s*\d+$/.test(t)) return Number(t.replace(/\s/g, ''));
  if (/^[-+]?\s*(\d+[.,]\d*|[.,]\d+)$/.test(t)) return NaN;
  return limiteMinutos(t);
}

function tempoErro(n: number | null): string {
  if (n === null || !Number.isInteger(n)) return TEMPO_TEXTO;
  if (n < 1) return TEMPO_CURTO;
  return n > TEMPO_MAX ? TEMPO_ALTO : '';
}

/** Confere o que foi digitado: os números prontos para gravar, ou o motivo de cada campo recusado. */
export function conferir(d: NumerosDigitados): { ok: true; numeros: Numeros } | { ok: false; erros: ErrosRegistro } {
  const erros: ErrosRegistro = {};
  const recusar = (campo: Campo, texto: string) => {
    if (texto) erros[campo] = texto;
  };
  const quantas = (campo: 'feitas' | 'refeitas', vazio: string) => {
    const n = numero(d[campo] ?? null);
    recusar(campo, n === null ? vazio : numeroErro(n) || (n > FEITAS_MAX ? FEITAS_ALTO : ''));
    return n;
  };
  // Vazio só é recusado com questões feitas; com zero feitas, vale 0.
  const opcional = (campo: 'certas' | 'chute' | 'consulta' | 'refeitasCertas', vazio: string, total = feitas): number => {
    const n = numero(d[campo] ?? null);
    if (n !== null) recusar(campo, numeroErro(n));
    else if (total !== null && total > 0) recusar(campo, vazio);
    return n ?? 0;
  };
  const feitas = quantas('feitas', FEITAS_VAZIO);
  let daRevisao: Pick<Numeros, 'refeitas' | 'refeitasCertas'> = {};
  if (d.refeitas !== undefined) {
    const refeitas = quantas('refeitas', REFEITAS_VAZIO);
    const refeitasCertas = opcional('refeitasCertas', REFEITAS_CERTAS_VAZIO, refeitas);
    if (refeitas !== null && !erros.refeitas && !erros.refeitasCertas && refeitasCertas > refeitas) {
      recusar('refeitasCertas', `As certas (${refeitasCertas}) não podem passar das refeitas (${refeitas}).`);
    }
    daRevisao = { refeitas: refeitas ?? 0, refeitasCertas };
  }
  const certas = opcional('certas', CERTAS_VAZIO);
  const chute = opcional('chute', CHUTE_VAZIO);
  const consulta = opcional('consulta', '');

  // Um campo só é comparado com outro se os dois têm número válido.
  const [certasVale, chuteVale] = [!erros.certas, !erros.chute];
  if (feitas !== null && !erros.feitas && certasVale && certas > feitas) {
    recusar('certas', `As certas (${certas}) não podem passar das feitas (${feitas}).`);
  }
  if (certasVale && chuteVale && chute > certas) {
    recusar('chute', `Os acertos no chute (${chute}) não podem passar das certas (${certas}).`);
  } else if (certasVale && chuteVale && !erros.consulta && chute + consulta > certas) {
    recusar(
      'consulta',
      `Chute e consulta somam ${chute + consulta}, mais que as ${certas} certas. Se foi chute e consulta, conte só em um.`,
    );
  }

  const tempo = tempoMinutos(d.tempo);
  recusar('tempo', tempoErro(tempo));
  if (Object.keys(erros).length) return { ok: false, erros };
  return { ok: true, numeros: { ...daRevisao, feitas: feitas!, certas, chute, consulta, tempo: tempo! } };
}

// Tempo -------------------------------------------------------------------

/** O menor entre o previsto e os minutos desde o início, no mínimo 1. Sem hora de início, o previsto. */
export function tempoPronto(iniciadoEm: string | null, duracao: number, agora: Date): number {
  if (iniciadoEm === null) return duracao;
  const [a, m, d, h, min] = iniciadoEm.split(/\D/).map(Number);
  // Em minutos, como o horário do painel: os segundos não contam.
  const fim = new Date(agora).setSeconds(0, 0);
  const decorridos = Math.round((fim - new Date(a, m - 1, d, h, min).getTime()) / 60_000);
  return Math.max(1, Math.min(duracao, decorridos));
}

export interface Parte {
  atividade: 'leitura' | 'resumo' | 'questoes';
  minutos: number;
}

/**
 * As partes que serão gravadas, com o tempo total dividido na proporção planejada entre a leitura (ou
 * o resumo) e as questões. Uma parte só leva o tempo todo.
 */
export function dividirMinutos(
  bloco: { duracao: number; leitura: number },
  comeco: Comeco,
  feitas: number,
  total: number,
): Parte[] {
  if (comeco === 'direto' || !bloco.leitura) return [{ atividade: 'questoes', minutos: total }];
  if (feitas === 0) return [{ atividade: comeco, minutos: total }];
  const inicio = Math.round((total * bloco.leitura) / bloco.duracao);
  if (!inicio) return [{ atividade: 'questoes', minutos: total }];
  return [
    { atividade: comeco, minutos: inicio },
    { atividade: 'questoes', minutos: total - inicio },
  ];
}

const NOME_PARTE = { leitura: 'Leitura', resumo: 'Resumo', questoes: 'Questões' } as const;

/** "Leitura: 14 min. Questões: 28 min.", ou '' se não há o que dividir. */
export function textoConta(bloco: { duracao: number; leitura: number }, comeco: Comeco, feitas: Digitado, tempo: Digitado): string {
  const total = tempoMinutos(tempo);
  if (tempoErro(total)) return '';
  // Feitas ainda vazio ou inválido: as duas partes, como se houvesse questões.
  const partes = dividirMinutos(bloco, comeco, numero(feitas) === 0 ? 0 : 1, total!);
  if (partes[0].atividade === 'questoes') return '';
  return partes.map((p) => `${NOME_PARTE[p.atividade]}: ${p.minutos} min.`).join(' ');
}

// Resumo ------------------------------------------------------------------

/** Os valores de uma sessão gravada, como voltam ao formulário. */
export interface ValoresGravados extends Numeros {
  comeco: Comeco;
  topico: number | null;
  /** Presente se o tempo foi o contado pelo cronômetro, sem mudança; ausente = informado à mão. */
  ajustado?: 0;
}

/** A sessão gravada, para o resumo. */
export interface Resumo {
  /** Nulo = matéria retirada do edital. */
  materia: string | null;
  /** Nulo = assunto retirado do edital. */
  assunto: string | null;
  /** Data em que o bloco começou. */
  dia: string;
  novas: number;
  certas: number;
  chutes: number;
  consultadas: number;
  /** Só em revisão. `situacao`: a do assunto no caderno depois dela. */
  revisao?: { refeitas: number; refeitasCertas: number; situacao: Situacao | null };
  /** Há bloco concluído nesse dia, este ou outro. */
  diaConta: boolean;
  /**
   * O que falta para "Corrigir registro": o bloco e os outros valores gravados. Ausente = não dá para
   * corrigir: o bloco não tinha hora de início, ou não está mais no ciclo.
   */
  corrigir?: { id: number; iniciadoEm: string } & Pick<ValoresGravados, 'tempo' | 'comeco' | 'topico' | 'ajustado'>;
  /** Segundos de cada tipo de pausa do cronômetro. Ausente se não houve. */
  pausas?: Partial<Record<TipoPausa, number>>;
}

/** Matéria e assunto do resumo; o nome do que saiu do edital não aparece. */
export function linhaResumo(r: Pick<Resumo, 'materia' | 'assunto'>): string {
  if (r.materia === null) return 'Matéria retirada do edital';
  return `${r.materia}, ${r.assunto ?? 'assunto retirado do edital'}`;
}

function fraseDoDia(r: Resumo, hoje: string): string {
  const n = diasAte(hoje, r.dia);
  const conta = `${r.diaConta ? 'conta' : 'não conta'} como dia estudado.`;
  // Início no futuro (relógios diferentes) é tratado como hoje.
  if (n <= 0) {
    if (r.novas >= NOVAS_MIN) return 'Hoje conta como dia estudado.';
    return r.diaConta ? 'Hoje já conta como dia estudado.' : 'Hoje ainda não conta como dia estudado.';
  }
  return n === 1 ? `Ontem, ${diaMes(r.dia)}, ${conta}` : `O dia ${diaMes(r.dia)} ${conta}`;
}

/** O que a revisão mudou no caderno. */
function fraseDaRevisao(r: Resumo): string {
  if (r.materia === null || r.assunto === null) return 'O assunto saiu do edital, e a revisão dele fica guardada.';
  const s = r.revisao!.situacao;
  if (r.novas < NOVAS_MIN) return 'A revisão continua vencida.';
  if (s?.t !== 'dentro') return 'O assunto saiu do caderno de erros.';
  if (s.degrau === 1) return `Abaixo de 70%, a revisão volta a 1 dia: ${dataBr(s.data)}.`;
  return `Próxima revisão em ${s.degrau} dias, ${dataBr(s.data)}.`;
}

/** Acerto limpo, se o bloco contou e se o dia contou, conforme o dia de `agora`; por último, as pausas. */
export function textoResumo(r: Resumo, agora: Date): string {
  const retirado = r.materia === null || r.assunto === null;
  const naoVolta = 'O assunto saiu do edital, então o bloco não volta para o ciclo.';
  const frases: string[] = [];
  if (!r.novas) {
    frases.push('Sem questões novas, não há acerto limpo nem bloco concluído.');
    if (r.revisao) frases.push('O tempo ficou registrado.');
    else if (retirado) frases.push('O tempo ficou registrado.', naoVolta);
    else frases.push('O tempo ficou registrado, e o bloco volta para o ciclo.');
  } else {
    // INV-1 e INV-2: chute e consulta não são acerto limpo. Para baixo: 69,6% não vira 70%.
    const limpas = r.certas - r.chutes - r.consultadas;
    frases.push(`Acerto limpo: ${Math.floor((100 * limpas) / r.novas)}% (${limpas} de ${r.novas}).`);
    const fora = [r.chutes && `${r.chutes} no chute`, r.consultadas && `${r.consultadas} com consulta`].filter(Boolean);
    if (fora.length) frases.push(`Fora da conta: ${fora.join(' e ')}.`);
    if (r.novas >= NOVAS_MIN) frases.push('Conta como bloco concluído.');
    else {
      frases.push(`Com menos de ${NOVAS_MIN} questões novas, não conta como bloco concluído.`);
      if (!r.revisao) frases.push(retirado ? naoVolta : 'Ele volta para o ciclo.');
    }
  }
  if (r.revisao) {
    const { refeitas, refeitasCertas } = r.revisao;
    if (refeitas) frases.unshift(`Refeitas: ${plural(refeitasCertas, 'certa', 'certas')} de ${refeitas}.`);
    frases.push(fraseDaRevisao(r));
  }
  return [...frases, fraseDoDia(r, hojeLocal(agora)), textoPausas(r.pausas ?? {})].filter(Boolean).join(' ');
}
