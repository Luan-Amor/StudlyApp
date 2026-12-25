// Lembrete no fim previsto do bloco (história 4.4): título da aba, texto do painel e, com permissão,
// uma notificação do sistema. Fica no App porque vale em qualquer tela. Guarda também o cronômetro vivo
// do bloco (história 7.1): o que o servidor contou por último, buscado a cada 10 s só se há cronômetro.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { fimDoCronometro, situacao, textoNotificacaoFim, TITULO_NOTIFICACAO_FIM, tituloCronometro, type Cronometro } from '../../shared/cronometro.ts';
import { fimPrevisto, textoNotificacao, type EstadoProximo, type Proximo } from '../../shared/proximo.ts';
import { api } from './api.ts';
import type { DoBloco } from './Registro.tsx';
import { aCadaSegundo, useRelogio } from './relogio.ts';

const TITULO = 'Studly';
const TITULO_LEMBRETE = 'Registrar bloco · Studly';
const CANAL = 'studly-lembrete';
/** De quanto em quanto tempo o cronômetro é buscado, em milissegundos. */
export const BUSCA_CRONOMETRO = 10_000;

/** O bloco em andamento que esta aba conhece. O objeto é o mesmo enquanto o início for o mesmo. */
interface Conhecido {
  id: number;
  iniciadoEm: string;
  duracao: number;
  materia: string;
  assunto: string | null;
  cronometro?: Cronometro;
  /** Falso quando outra aba o tirou de andamento e esta ainda o mostra. */
  ativo: boolean;
  /** O fim deste início ainda não foi percebido: é quando se decide, uma vez, se há notificação. */
  armado: boolean;
}
/** O que uma aba conta às outras. `mudou` = o bloco em andamento pode ser outro: quem recebe relê. */
type Mensagem = (DoBloco & { t: 'saiu' | 'voltou' }) | { t: 'mudou' };

export interface Lembrete {
  /** O lembrete deste bloco, sem cronômetro, está valendo: o fim chegou e ele continua em andamento. */
  lembra(p: DoBloco): boolean;
  /** O cronômetro deste bloco, como o servidor o deu por último; nulo se não tem ou se o bloco saiu de andamento. */
  cronometro(p: DoBloco): Cronometro | null;
  /** O que oferecer antes do fim: o botão, a resposta ao pedido feito para este início, ou nada. */
  oferta(p: DoBloco): 'pedir' | 'aceita' | 'negada' | null;
  /** Só a partir de um clique. Resolve quando o usuário responde. */
  pedirPermissao(p: DoBloco): Promise<void>;
  /** Número de ordem de um pedido que traz o estado; tirar antes de enviar. */
  numerar(): number;
  /** O estado que o servidor devolveu ao pedido `n`. */
  aplicar(n: number, estado: EstadoProximo): void;
  /** Depois de `aplicar`: o servidor respondeu a um pedido que tira `p` de andamento ou o devolve; as outras abas ficam sabendo. */
  confirmar(p: DoBloco, estado: EstadoProximo): void;
  /** Um bloco começou: as outras abas releem o estado. */
  avisarComeco(): void;
  /** Em volta de cada pedido da tela inicial, até depois de `aplicar`: com cronômetro, as buscas esperam o fim dele. */
  enviando(sim: boolean): void;
  /** A tela inicial mostra um bloco que começou com cronômetro: a busca segue mesmo que ele saia, porque pode voltar. */
  naTela: RefObject<boolean>;
  /** O edital foi salvo: a exclusão da matéria tira o bloco de andamento. */
  conferirEdital(): Promise<void>;
  /** A tela inicial, quando está aberta: recebe o estado novo que a conferência do fim achou. */
  mostrar: RefObject<((r: Proximo) => void) | null>;
}

const mesmo = (a: DoBloco | null, b: DoBloco | null) => !!a && !!b && a.id === b.id && a.iniciadoEm === b.iniciadoEm;
const temBloco = (p: DoBloco, e: EstadoProximo) => e.t === 'andamento' && mesmo(p, { id: e.bloco.id, iniciadoEm: e.iniciadoEm });
const terminou = (b: Conhecido, hora: Date) => !!b.cronometro && situacao(b.cronometro, b, hora) === 'terminado';
/** Quando avisar; nulo se o cronômetro está pausado. */
const fimDe = (b: Conhecido) => (b.cronometro ? fimDoCronometro(b.cronometro, b) : fimPrevisto(b.iniciadoEm, b.duracao));
/** A do cronômetro diz também o acontecimento (D77). */
const tagDe = (b: Conhecido) => `studly-${b.id}-${b.iniciadoEm}${b.cronometro ? '-terminou' : ''}`;
/** Lida sempre na hora: pode mudar em outra aba ou nas configurações. */
const permissao = (): NotificationPermission | null => ('Notification' in window ? Notification.permission : null);

/** `aoClicar`: o usuário clicou na notificação; a aba já veio para a frente. */
export function useLembrete(aoClicar: () => void): Lembrete {
  const [agora, setAgora] = useState(() => new Date());
  const [, setTique] = useState(0);
  const redesenhar = () => setTique((n) => n + 1);

  const bloco = useRef<Conhecido | null>(null);
  const ultimoPedido = useRef(0);
  /** Respostas de pedidos de número menor são ignoradas. */
  const minimo = useRef(0);
  /** O último bloco que esta aba tirou de andamento: um pedido que já tinha saído ainda pode trazê-lo. */
  const saida = useRef<{ p: DoBloco; ate: number } | null>(null);

  const aberta = useRef<{ tag: string; notificacao: Notification } | null>(null);
  /** O último início notificado: o relógio do computador pode ser atrasado. */
  const notificada = useRef('');
  /** O aviso do cronômetro que saiu sem o servidor confirmar o fim, porque a conferência falhou. */
  const semConfirmar = useRef('');
  const pedindo = useRef(false);
  /** Pedidos da tela inicial em envio, e se uma busca ficou esperando por eles. */
  const envios = useRef(0);
  const buscaAdiada = useRef(false);
  const naTela = useRef(false);
  /** O início para o qual o usuário respondeu ao pedido de permissão. */
  const respondido = useRef<DoBloco | null>(null);
  const canal = useRef<BroadcastChannel | null>(null);
  const mostrar = useRef<((r: Proximo) => void) | null>(null);
  const clicou = useRef(aoClicar);
  clicou.current = aoClicar;

  const fechar = () => {
    aberta.current?.notificacao.close();
    aberta.current = null;
  };
  const notificar = (b: Conhecido, confirmado: boolean) => {
    const tag = tagDe(b);
    if (notificada.current === tag || permissao() !== 'granted') return;
    notificada.current = tag;
    semConfirmar.current = b.cronometro && !confirmado ? tag : '';
    try {
      const notificacao = new Notification(b.cronometro ? TITULO_NOTIFICACAO_FIM : 'Fim previsto do bloco', {
        body: b.cronometro ? textoNotificacaoFim(b) : textoNotificacao(b),
        tag,
      });
      notificacao.onclick = () => {
        window.focus();
        notificacao.close();
        clicou.current();
      };
      aberta.current = { tag, notificacao };
    } catch {
      // Navegador que só notifica por service worker: ficam o título e o texto.
    }
  };

  /**
   * O fim chegou: confere no servidor antes de notificar. Com cronômetro, outra aba pode tê-lo pausado: aí
   * `aplicar` arma de novo, e nada além do cronômetro muda na tela (D87).
   */
  const conferirFim = async (b: Conhecido, notifica: boolean) => {
    const n = numerar();
    let r: Proximo | null;
    try {
      r = await api.proximo();
    } catch {
      r = null;
    }
    // Registrado, desfeito ou trocado durante a espera.
    if (bloco.current !== b) return;
    if (r) aplicar(n, r.estado);
    if (bloco.current === b && b.ativo) {
      if (notifica && (!b.cronometro || terminou(b, new Date()))) notificar(b, r !== null);
    } else if (r && !b.cronometro && !temBloco(b, r.estado)) mostrar.current?.(r);
  };

  /** Olha o relógio. É aqui, uma vez por início, que se decide a notificação. */
  const ver = () => {
    const hora = new Date();
    setAgora(hora);
    const b = bloco.current;
    if (!b?.armado) return;
    const fim = fimDe(b);
    if (!fim || hora < fim) return;
    // Com cronômetro, o pedido em envio pode ser o de pausar: a decisão fica para depois dele.
    if (b.cronometro && (!b.ativo || envios.current)) return;
    b.armado = false;
    const notifica = permissao() === 'granted' && !pedindo.current;
    if (notifica || b.cronometro) void conferirFim(b, notifica);
  };

  /** Depois de qualquer mudança no bloco conhecido. */
  const acertar = () => {
    const b = bloco.current;
    if (aberta.current && !(b?.ativo && tagDe(b) === aberta.current.tag)) fechar();
    redesenhar();
    ver();
  };

  const numerar = () => ++ultimoPedido.current;

  const aplicar = (n: number, e: EstadoProximo) => {
    if (n < minimo.current) return;
    if (saida.current && n <= saida.current.ate && temBloco(saida.current.p, e)) return;
    minimo.current = n;
    const b = bloco.current;
    if (e.t !== 'andamento' || e.iniciadoEm === null || e.semAssunto) bloco.current = null;
    else {
      const { id, materia, assunto, duracao } = e.bloco;
      const { iniciadoEm, cronometro } = e;
      if (b && temBloco(b, e)) Object.assign(b, { materia, assunto, duracao, cronometro, ativo: true });
      else bloco.current = { id, iniciadoEm, duracao, materia, assunto, cronometro, ativo: true, armado: !cronometro && new Date() < fimPrevisto(iniciadoEm, duracao) };
      // Pausado, corrigido ou ainda contando: o fim verdadeiro está por vir.
      const atual = bloco.current!;
      const contaMais = !!cronometro && !terminou(atual, new Date());
      if (contaMais) atual.armado = true;
      if (semConfirmar.current === tagDe(atual)) {
        // O aviso era falso, porque outra aba tinha pausado: sai, e o fim verdadeiro ainda avisa.
        if (contaMais) {
          if (aberta.current?.tag === semConfirmar.current) fechar();
          notificada.current = '';
        }
        semConfirmar.current = '';
      }
    }
    acertar();
  };

  /** Relê o estado, sem mexer no painel. Falha: nada muda. */
  const reler = async () => {
    if (envios.current) {
      buscaAdiada.current = true;
      return;
    }
    const n = numerar();
    try {
      aplicar(n, (await api.proximo()).estado);
    } catch {
      // Com cronômetro, a volta seguinte tenta de novo.
    }
  };
  const enviando = (sim: boolean) => {
    envios.current += sim ? 1 : -1;
    if (envios.current) return;
    if (buscaAdiada.current) {
      buscaAdiada.current = false;
      void reler();
    }
    if (bloco.current?.cronometro) ver();
  };

  const avisar = (t: 'saiu' | 'voltou', { id, iniciadoEm }: DoBloco) => canal.current?.postMessage({ t, id, iniciadoEm } satisfies Mensagem);
  const avisarMudou = () => canal.current?.postMessage({ t: 'mudou' } satisfies Mensagem);

  const confirmar = (p: DoBloco, e: EstadoProximo) => {
    const b = bloco.current;
    if (temBloco(p, e)) {
      if (b?.ativo && mesmo(b, p)) avisar('voltou', p);
      return;
    }
    saida.current = { p, ate: ultimoPedido.current };
    // Uma busca mais nova, mas lida antes, pode tê-lo deixado aqui.
    if (b && mesmo(b, p)) {
      b.ativo = false;
      acertar();
    }
    avisar('saiu', p);
  };

  const conferirEdital = async () => {
    // Antes de sair: outra aba pode lembrar de um bloco que esta não conhece.
    avisarMudou();
    const b = bloco.current;
    if (!b) return;
    const n = numerar();
    let r: Proximo;
    try {
      r = await api.proximo();
    } catch {
      return; // Falha não é "sem bloco".
    }
    aplicar(n, r.estado);
    if (!temBloco(b, r.estado)) confirmar(b, r.estado);
  };

  const receber = (m: Mensagem) => {
    if (m.t === 'mudou') return void reler();
    const b = bloco.current;
    const conhecido = !!b && mesmo(b, m);
    // O que já tinha sido pedido pode ter sido lido antes da mudança.
    if (conhecido) minimo.current = ultimoPedido.current + 1;
    // Corrigir muda o cronômetro; e esta aba pode não ter visto o bloco começar.
    if (m.t === 'voltou' && !(conhecido && !b.cronometro)) return void reler();
    if (!conhecido) return;
    b.ativo = m.t === 'voltou';
    acertar();
  };
  const aoReceber = useRef(receber);
  aoReceber.current = receber;

  useEffect(() => {
    const c = 'BroadcastChannel' in window ? new BroadcastChannel(CANAL) : null;
    if (c) c.onmessage = (e: MessageEvent<Mensagem>) => aoReceber.current(e.data);
    canal.current = c;
    // Recarregar perde o objeto da notificação, e ninguém mais a fecharia.
    window.addEventListener('pagehide', fechar);
    return () => {
      c?.close();
      canal.current = null;
      window.removeEventListener('pagehide', fechar);
    };
  }, []);

  const b = bloco.current;
  const fim = b && fimDe(b);
  useRelogio(ver, fim && agora < fim ? fim : undefined);
  useRelogio(
    () => {
      if (bloco.current?.cronometro || naTela.current) void reler();
    },
    undefined,
    BUSCA_CRONOMETRO,
  );

  const vivo = b?.ativo ? b.cronometro : undefined;
  const lembrando = !!b?.ativo && !vivo && agora >= fim!;
  // Direto na página: um estado por segundo aqui redesenharia o app inteiro.
  const escreverTitulo = useRef(() => {});
  escreverTitulo.current = () => {
    const titulo = vivo ? tituloCronometro(vivo, b!, new Date()) : lembrando ? TITULO_LEMBRETE : TITULO;
    if (document.title !== titulo) document.title = titulo;
  };
  useEffect(() => escreverTitulo.current());
  const contando = !!vivo && situacao(vivo, b!, agora) === 'contando';
  useEffect(() => (contando ? aCadaSegundo(() => escreverTitulo.current()) : undefined), [contando]);

  return {
    lembra: (p) => lembrando && mesmo(b, p),
    cronometro: (p) => (vivo && mesmo(b, p) ? vivo : null),
    oferta: (p) => {
      const atual = permissao();
      if (atual === 'default') return 'pedir';
      if (!atual || !mesmo(respondido.current, p)) return null;
      return atual === 'granted' ? 'aceita' : 'negada';
    },
    pedirPermissao: async (p) => {
      // Sem barrar outro pedido: o navegador pode deixar sem resposta o que o usuário fechou.
      pedindo.current = true;
      try {
        await Notification.requestPermission();
      } catch {
        // Sem resposta: vale a permissão lida depois.
      }
      pedindo.current = false;
      respondido.current = { id: p.id, iniciadoEm: p.iniciadoEm };
      // Aceita só depois do fim: esse início não notifica mais.
      const atual = bloco.current;
      const fim = atual && fimDe(atual);
      if (atual && fim && new Date() >= fim) atual.armado = false;
      redesenhar();
      ver();
    },
    numerar,
    aplicar,
    confirmar,
    avisarComeco: avisarMudou,
    enviando,
    naTela,
    conferirEdital,
    mostrar,
  };
}
