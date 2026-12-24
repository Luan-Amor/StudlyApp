// Lembrete no fim previsto do bloco (história 4.4): título da aba, texto do painel e, com permissão,
// uma notificação do sistema. Fica no App porque vale em qualquer tela.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { fimPrevisto, textoNotificacao, type EstadoProximo, type Proximo } from '../../shared/proximo.ts';
import { api } from './api.ts';
import type { DoBloco } from './Registro.tsx';
import { useRelogio } from './relogio.ts';

const TITULO = 'Studly';
const TITULO_LEMBRETE = 'Registrar bloco · Studly';
const CANAL = 'studly-lembrete';

/** O bloco em andamento que esta aba conhece. O objeto é o mesmo enquanto o início for o mesmo. */
interface Conhecido {
  id: number;
  iniciadoEm: string;
  fim: Date;
  materia: string;
  assunto: string | null;
  /** Falso quando outra aba o tirou de andamento e esta ainda o mostra. */
  ativo: boolean;
  /** O fim deste início ainda não foi percebido: é quando se decide, uma vez, se há notificação. */
  armado: boolean;
}
/** O que uma aba conta às outras. */
type Mensagem = DoBloco & { t: 'saiu' | 'voltou' };

export interface Lembrete {
  /** O lembrete deste bloco está valendo: o fim chegou e ele continua em andamento. */
  lembra(p: DoBloco): boolean;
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
  /** O edital foi salvo: a exclusão da matéria tira o bloco de andamento. */
  conferirEdital(): Promise<void>;
  /** A tela inicial, quando está aberta: recebe o estado novo que a conferência do fim achou. */
  mostrar: RefObject<((r: Proximo) => void) | null>;
}

const mesmo = (a: DoBloco | null, b: DoBloco | null) => !!a && !!b && a.id === b.id && a.iniciadoEm === b.iniciadoEm;
const temBloco = (p: DoBloco, e: EstadoProximo) => e.t === 'andamento' && mesmo(p, { id: e.bloco.id, iniciadoEm: e.iniciadoEm });
const tagDe = (b: DoBloco) => `studly-${b.id}-${b.iniciadoEm}`;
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
  const pedindo = useRef(false);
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
  const notificar = (b: Conhecido) => {
    const tag = tagDe(b);
    if (notificada.current === tag || permissao() !== 'granted') return;
    notificada.current = tag;
    try {
      const notificacao = new Notification('Fim previsto do bloco', { body: textoNotificacao(b), tag });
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

  /** O fim chegou, com permissão: confere se o bloco ainda está em andamento antes de notificar. */
  const conferirFim = async (b: Conhecido) => {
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
    if (bloco.current === b && b.ativo) notificar(b);
    else if (r && !temBloco(b, r.estado)) mostrar.current?.(r);
  };

  /** Olha o relógio. É aqui, uma vez por início, que se decide a notificação. */
  const ver = () => {
    const hora = new Date();
    setAgora(hora);
    const b = bloco.current;
    if (!b?.armado || hora < b.fim) return;
    b.armado = false;
    if (permissao() === 'granted' && !pedindo.current) void conferirFim(b);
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
      if (b && temBloco(b, e)) Object.assign(b, { materia, assunto, ativo: true });
      else {
        const fim = fimPrevisto(e.iniciadoEm, duracao);
        bloco.current = { id, iniciadoEm: e.iniciadoEm, fim, materia, assunto, ativo: true, armado: new Date() < fim };
      }
    }
    acertar();
  };

  const avisar = (t: Mensagem['t'], { id, iniciadoEm }: DoBloco) => canal.current?.postMessage({ t, id, iniciadoEm } satisfies Mensagem);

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
    const b = bloco.current;
    if (!b || !mesmo(b, m)) return;
    // O que já tinha sido pedido pode ter sido lido antes da mudança.
    minimo.current = ultimoPedido.current + 1;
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
  useRelogio(ver, b && agora < b.fim ? b.fim : undefined);

  const lembrando = !!b?.ativo && agora >= b.fim;
  useEffect(() => {
    document.title = lembrando ? TITULO_LEMBRETE : TITULO;
  }, [lembrando]);

  return {
    lembra: (p) => lembrando && mesmo(b, p),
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
      if (atual && new Date() >= atual.fim) atual.armado = false;
      redesenhar();
      ver();
    },
    numerar,
    aplicar,
    confirmar,
    conferirEdital,
    mostrar,
  };
}
