// Próximo bloco (história 3.1): o que a tela inicial recebe e envia, e os textos que dependem do
// bloco e da hora. Tudo puro: quem chama informa "agora".
import { agoraLocal, diaMes, diaPorExtenso, diasAte, hojeLocal } from './cadastro.ts';
import type { BlocoCiclo } from './ciclo.ts';
import type { Cronometro, ModoCronometro } from './cronometro.ts';
import type { Resumo, ValoresGravados } from './registro.ts';

export type BlocoProximo = Pick<BlocoCiclo, 'id' | 'materia' | 'assunto' | 'duracao' | 'questoes' | 'leitura'> & {
  /** Revisão do caderno de erros. Antes de começar ela não está no banco, e o id é 0. */
  revisao?: true;
};

export interface TopicoBloco {
  id: number;
  nome: string;
}

export type EstadoProximo =
  /**
   * `iniciadoEm` nulo = em andamento sem hora gravada. `topicos` são os do assunto, na ordem do edital;
   * nenhum se o assunto foi retirado. `semAssunto` = o bloco não tem assunto nem no banco, e por isso
   * não pode ser registrado. `dia` = o planejado; nulo se não cabia até a prova. `cronometro` só existe
   * se o bloco começou com ele.
   */
  | {
      t: 'andamento';
      bloco: BlocoProximo;
      dia: string | null;
      iniciadoEm: string | null;
      topicos: TopicoBloco[];
      semAssunto: boolean;
      cronometro?: Cronometro;
    }
  | { t: 'faltamLimites' }
  | { t: 'provaPassada' }
  | { t: 'bloco'; bloco: BlocoProximo; dia: string }
  /** Há blocos na sequência ou revisões vencidas, mas nada cabe até a data da prova. */
  | { t: 'nadaAteProva' }
  | { t: 'nenhum' };

/** Por que Começar, Desfazer, Registrar, Corrigir, Pausar, Continuar, devolver ou voltar ao foco não gravou nada. */
export type AvisoProximo =
  | 'proximoMudou'
  | 'outroEmAndamento'
  | 'andamentoMudou'
  | 'jaRegistrado'
  | 'registroMudou'
  | 'cicloMudou'
  | 'cronometroMudou';

/** Resposta das rotas /api/proximo*. */
export interface Proximo {
  estado: EstadoProximo;
  aviso?: AvisoProximo;
  /** A sessão registrada por este pedido, ou a que já estava gravada. */
  registro?: Resumo;
  /** O que estava na sessão apagada por "Corrigir registro", para o formulário. */
  corrigido?: ValoresGravados;
}

/** O que a tela mostrava ao acionar Começar. `cronometro` ausente = sem cronômetro. */
export type PedidoComecar = Pick<BlocoProximo, 'materia' | 'assunto' | 'duracao' | 'leitura' | 'revisao'> & { cronometro?: ModoCronometro };
/** O bloco em andamento que a tela mostrava ao acionar "Desfazer início". */
export interface PedidoDesfazer {
  id: number;
  iniciadoEm: string | null;
}
/** O bloco com cronômetro que a tela mostrava ao acionar Pausar ou Continuar. */
export interface PedidoCronometro {
  id: number;
  iniciadoEm: string;
}
/** `pausa` = o id da que a tela mostrava ao acionar "Eu estava estudando" ou "Voltar ao foco"; neste, 0 = a em curso, ainda sem id. */
export interface PedidoDevolver extends PedidoCronometro {
  pausa: number;
}
/** O plano do bloco enquanto estava em andamento: um registro parcial o muda no banco. */
export interface PlanoBloco {
  duracao: number;
  leitura: number;
  dia: string | null;
}
/** A sessão do resumo ao acionar "Corrigir registro". `plano` nulo = a aba não o tem; só faz falta no parcial. */
export interface PedidoCorrigir {
  id: number;
  iniciadoEm: string;
  plano: PlanoBloco | null;
}

/** O que é ativo e o que é passivo no bloco (INV-10). O ciclo só grava blocos de questões. */
export function textoAtividade(b: Pick<BlocoProximo, 'duracao' | 'leitura' | 'revisao'>): string {
  if (b.revisao) {
    const refazer = Math.round(b.duracao / 3);
    return `Revisão (ativo): refazer as erradas por ${refazer} min; depois, questões novas por ${b.duracao - refazer} min`;
  }
  if (!b.leitura) return 'Questões (ativo)';
  return `Leitura (passivo) ou resumo (ativo) por ${b.leitura} min; depois, questões (ativo) por ${b.duracao - b.leitura} min`;
}

/** Filtro para o usuário montar no QConcursos: só texto (INV-12). */
export function textoFiltro(b: Pick<BlocoProximo, 'materia' | 'assunto' | 'questoes' | 'revisao'>): string {
  const nome = b.assunto ?? b.materia;
  if (b.revisao) return `${nome}, só as que você errou. Depois, ${nome}, ${b.questoes} questões novas`;
  return `${nome}, ${b.questoes} questões`;
}

/** Aviso de bloco de outro dia, ou '' se é de hoje. */
export function textoOutroDia(dia: string, hoje: string): string {
  const n = diasAte(dia, hoje);
  if (n <= 0) return '';
  return `Nada pendente para hoje. Este bloco é de ${n === 1 ? 'amanhã, ' : ''}${diaPorExtenso(dia)}. Se quiser, adiante.`;
}

/** Quando o bloco deve acabar. Em minutos: os segundos do início não contam. */
export function fimPrevisto(iniciadoEm: string, duracao: number): Date {
  const [a, m, d] = iniciadoEm.slice(0, 10).split('-').map(Number);
  const [h, min] = iniciadoEm.slice(11, 16).split(':').map(Number);
  return new Date(a, m - 1, d, h, min + duracao);
}

/** "Começou às 14:05. Fim previsto: 15:01.", conforme o dia de `agora`; no mesmo dia, no passado se o fim chegou. */
export function textoHorario(iniciadoEm: string, duracao: number, agora: Date): string {
  const [data, hora] = [iniciadoEm.slice(0, 10), iniciadoEm.slice(11, 16)];
  const instante = fimPrevisto(iniciadoEm, duracao);
  const fim = agoraLocal(instante).slice(0, 16);
  const horaFim = fim.slice(11);

  const dias = diasAte(hojeLocal(agora), data);
  if (dias <= 0) {
    if (agora >= instante) return `Começou às ${hora}. O fim previsto era ${horaFim}.`;
    return `Começou às ${hora}. Fim previsto: ${horaFim}${fim.slice(0, 10) > data ? ' do dia seguinte' : ''}.`;
  }
  const quando = dias === 1 ? 'ontem' : `em ${diaMes(data)}`;
  const passou = agoraLocal(agora).slice(0, 16) > fim;
  return `Começou ${quando}, às ${hora}.${passou ? '' : ` Fim previsto: ${horaFim}.`}`;
}

/** Matéria e assunto; só a matéria se o assunto saiu do edital. */
export const nomeDoBloco = ({ materia, assunto }: Pick<BlocoProximo, 'materia' | 'assunto'>): string =>
  assunto === null ? materia : `${materia}, ${assunto}`;

/** Texto da notificação do fim previsto: "Raciocínio Lógico, Porcentagem. Registre o resultado." */
export function textoNotificacao(b: Pick<BlocoProximo, 'materia' | 'assunto'>): string {
  return `${nomeDoBloco(b)}. Registre o resultado.`;
}
