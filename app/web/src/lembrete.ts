// Lembrete no fim previsto do bloco (história 4.4): título da aba, texto do painel e, com permissão,
// uma notificação do sistema. Fica no App porque vale em qualquer tela. Guarda também o cronômetro vivo
// do bloco (história 7.1): o que o servidor contou por último, buscado a cada 10 s só se há cronômetro. A pausa
// por inatividade e a volta (história 7.2) e as trocas do Pomodoro (história 7.3) também notificam, a partir do
// estado recebido, e não do relógio.
import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  avisoPomodoro,
  fimDoCronometro,
  pausaADevolver,
  proximaMudanca,
  situacao,
  textoNotificacaoFim,
  textoNotificacaoPausa,
  textoNotificacaoVolta,
  TITULO_NOTIFICACAO_FIM,
  TITULO_NOTIFICACAO_PAUSA,
  TITULO_NOTIFICACAO_VOLTA,
  tituloCronometro,
  type Cronometro,
  type Pausa,
} from '../../shared/cronometro.ts';
import { agoraLocal } from '../../shared/cadastro.ts';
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
  /** Os acontecimentos de inatividade e do Pomodoro já vistos, avisados ou não: cada um avisa no máximo uma vez. Da tag ao id da pausa. */
  vistos: Map<string, number>;
}
/** "Continuar" ou "Eu estava estudando" acionado com esta pausa por inatividade na tela. `hora` em milissegundos. */
interface Clique extends DoBloco {
  pausa: number;
  hora: number;
  /** Diz de qual clique é uma falha: outra aba pode ter clicado na mesma pausa. */
  chave: string;
  /** Quando o pedido falhou, em milissegundos. O servidor pode tê-lo atendido, e só a resposta se perdeu. */
  falhouEm?: number;
}
/** O que uma aba conta às outras. `mudou` = o bloco em andamento pode ser outro: quem recebe relê. */
type Mensagem = (DoBloco & { t: 'saiu' | 'voltou' }) | ({ t: 'clique' } & Clique) | { t: 'mudou' };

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
  /** O estado que o servidor devolveu ao pedido `n`. `aoClique`: o pedido veio de um botão do cronômetro, e a tela já responde, sem notificação. */
  aplicar(n: number, estado: EstadoProximo, aoClique?: boolean): void;
  /**
   * Antes de enviar "Continuar" ou "Eu estava estudando" com uma pausa por inatividade na tela: nenhuma aba avisa
   * que ela voltou sozinha. Depois do envio seria tarde: a busca de outra aba pode chegar antes da resposta. Devolve o
   * que chamar se o pedido falhar, antes de `enviando(false)`: a pausa que terminar depois disso avisa (D103).
   */
  clicar(p: DoBloco, pausa: number): () => void;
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
interface Acontecimento {
  tag: string;
  pausa: Pausa;
  /** Só no Pomodoro: o que notificar, ou nulo se foi um clique. */
  pomodoro?: ReturnType<typeof avisoPomodoro>;
}
/** O que dizer da última pausa. Por inatividade: está aberta, ou terminou sem ter sido devolvida. Do Pomodoro: começou ou terminou. */
function acontecimento(b: Conhecido, hora: Date): Acontecimento | null {
  if (!b.cronometro) return null;
  const de = `studly-${b.id}-${b.iniciadoEm}`;
  const pomodoro = avisoPomodoro(b.cronometro, b, hora);
  if (pomodoro) return { tag: `${de}-${pomodoro.momento}-${pomodoro.pausa.id}`, pausa: pomodoro.pausa, pomodoro };
  const pausa = pausaADevolver(b.cronometro, b, hora);
  return pausa && { tag: `${de}-${pausa.fim === null ? 'pausou' : 'voltou'}-${pausa.id}`, pausa };
}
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
  /** Quando o Pomodoro muda de foco para pausa ou de pausa para foco, em milissegundos; nulo se não é antes do fim. */
  const troca = useRef<number | null>(null);
  /** A tag da última notificação "Hora da pausa". */
  const descansando = useRef('');
  /** O último início notificado: o relógio do computador pode ser atrasado. */
  const notificada = useRef('');
  /** O aviso do cronômetro que saiu sem o servidor confirmar o fim, porque a conferência falhou. */
  const semConfirmar = useRef('');
  const pedindo = useRef(false);
  /** Os cliques em "Continuar" e "Eu estava estudando" numa pausa por inatividade, nesta aba ou em outra, pela chave. */
  const cliques = useRef(new Map<string, Clique>());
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
  /** Uma notificação nova fecha a anterior desta aba. */
  const abrir = (titulo: string, tag: string, opcoes: NotificationOptions) => {
    fechar();
    try {
      const notificacao = new Notification(titulo, { ...opcoes, tag });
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
  /** Avisa o fim. */
  const notificar = (b: Conhecido, confirmado: boolean) => {
    const tag = tagDe(b);
    if (notificada.current === tag || permissao() !== 'granted') return;
    notificada.current = tag;
    semConfirmar.current = b.cronometro && !confirmado ? tag : '';
    abrir(b.cronometro ? TITULO_NOTIFICACAO_FIM : 'Fim previsto do bloco', tag, { body: b.cronometro ? textoNotificacaoFim(b) : textoNotificacao(b) });
  };

  /** Houve um clique nesta pausa, feito a partir de `desde`, e, se o pedido falhou, ela já tinha terminado até ali: o servidor o atendeu. */
  const foiClique = (b: Conhecido, pausa: Pausa, desde = 0) =>
    [...cliques.current.values()].some(
      (c) =>
        mesmo(c, b) &&
        c.pausa === pausa.id &&
        // Um clique de antes do começo foi em outra pausa, que saiu e deixou o id para esta (D110).
        agoraLocal(new Date(c.hora)) > pausa.inicio &&
        c.hora >= desde &&
        // Em segundos, como o fim gravado: no mesmo segundo, foi o clique.
        (c.falhouEm === undefined || (pausa.fim !== null && pausa.fim <= agoraLocal(new Date(c.falhouEm)))),
    );
  /** Foi a devolução que terminou o cronômetro, e não o tempo: quem clicou já sabe, e o fim não avisa. */
  const terminouNoClique = (b: Conhecido) => {
    const fim = b.cronometro && fimDe(b);
    return !!fim && b.cronometro!.pausas.some((p) => p.devolvida && foiClique(b, p, fim.getTime()));
  };
  /** Um estado novo chegou: avisa a pausa por inatividade, a volta ou a troca do Pomodoro, se é a primeira vez que esta aba a vê. */
  const verPausa = (b: Conhecido, calado: boolean) => {
    const hora = new Date();
    const { cronometro } = b;
    const pausas = cronometro?.pausas ?? [];
    // A leitura certa pode tirar uma pausa aberta por uma falha, e o banco dá o id dela à seguinte, que é outra (D110).
    const saiu = (id: number) => !pausas.some((p) => p.id === id);
    for (const [tag, id] of b.vistos) if (saiu(id)) b.vistos.delete(tag);
    const atual = acontecimento(b, hora);
    const novidade = !!atual && !b.vistos.has(atual.tag);
    // Também os das pausas anteriores, já superados: se a última sair, o que vinha antes dela não é novidade.
    pausas.forEach((_, i) => {
      const a = acontecimento({ ...b, cronometro: { ...cronometro!, pausas: pausas.slice(0, i + 1) } }, hora);
      if (a) b.vistos.set(a.tag, a.pausa.id);
    });
    if (!novidade) return;
    const { tag, pausa, pomodoro } = atual;
    if (calado || permissao() !== 'granted' || pedindo.current) return;
    if (pomodoro) {
      if (!pomodoro.notificacao) return;
      abrir(pomodoro.notificacao.titulo, tag, { body: pomodoro.notificacao.texto });
      descansando.current = pomodoro.momento === 'pausa' ? tag : '';
    } else if (pausa.fim === null) {
      abrir(TITULO_NOTIFICACAO_PAUSA, tag, { body: textoNotificacaoPausa(pausa, hora), requireInteraction: true });
    } else if (b.cronometro!.paradoEm === null && !foiClique(b, pausa)) {
      // Parado por um registro, a pausa terminou ao salvar, e não por uma volta.
      abrir(TITULO_NOTIFICACAO_VOLTA, tag, { body: textoNotificacaoVolta(pausa) });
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
      if (notifica && (!b.cronometro || (terminou(b, new Date()) && !terminouNoClique(b)))) notificar(b, r !== null);
    } else if (r && !b.cronometro && !temBloco(b, r.estado)) mostrar.current?.(r);
  };

  /** Olha o relógio. É aqui, uma vez por início, que se decide a notificação. */
  const ver = () => {
    const hora = new Date();
    setAgora(hora);
    const b = bloco.current;
    // "Hora da pausa" sai na hora em que a pausa acaba, mesmo que o servidor não responda.
    if (b && descansando.current && descansando.current === aberta.current?.tag && acontecimento(b, hora)?.tag !== descansando.current) fechar();
    if (troca.current !== null && hora.getTime() >= troca.current) {
      // Na troca do Pomodoro, busca na hora: a notificação espera o servidor. O fim tem a própria conferência.
      troca.current = null;
      void reler();
    }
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
    // Fecha o que deixou de valer (D95). A pausa longa continua aberta até o clique, e a notificação dela também.
    const valem = b?.ativo ? [tagDe(b), acontecimento(b, new Date())?.tag] : [];
    if (aberta.current && !valem.includes(aberta.current.tag)) fechar();
    redesenhar();
    ver();
  };

  const numerar = () => ++ultimoPedido.current;

  const aplicar = (n: number, e: EstadoProximo, aoClique = false) => {
    if (n < minimo.current) return;
    if (saida.current && n <= saida.current.ate && temBloco(saida.current.p, e)) return;
    minimo.current = n;
    const b = bloco.current;
    if (e.t !== 'andamento' || e.iniciadoEm === null || e.semAssunto) bloco.current = null;
    else {
      const { id, materia, assunto, duracao } = e.bloco;
      const { iniciadoEm, cronometro } = e;
      const conhecido = !!b && temBloco(b, e);
      if (conhecido) Object.assign(b, { materia, assunto, duracao, cronometro, ativo: true });
      else bloco.current = { id, iniciadoEm, duracao, materia, assunto, cronometro, ativo: true, armado: !cronometro && new Date() < fimPrevisto(iniciadoEm, duracao), vistos: new Map() };
      // Pausado, corrigido ou ainda contando: o fim verdadeiro está por vir.
      const atual = bloco.current!;
      const contaMais = !!cronometro && !terminou(atual, new Date());
      if (contaMais) atual.armado = true;
      const doFim = tagDe(atual);
      // O aviso era falso, porque outra aba tinha pausado ou uma leitura certa achou depois a ausência: sai, e o fim verdadeiro
      // ainda avisa. Confirmado pelo servidor, só se pausou: com o relógio atrasado, voltar a contar não repete o fim.
      if (contaMais && (semConfirmar.current === doFim || (notificada.current === doFim && situacao(cronometro, atual, new Date()) === 'pausado'))) {
        if (aberta.current?.tag === doFim) fechar();
        notificada.current = '';
      }
      if (semConfirmar.current === doFim) semConfirmar.current = '';
      if (terminouNoClique(atual)) atual.armado = false;
      // Do primeiro estado de um bloco, só guarda: o que já tinha acontecido não é novidade.
      verPausa(atual, aoClique || !conhecido);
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

  const clicar = ({ id, iniciadoEm }: DoBloco, pausa: number) => {
    const este: Clique = { id, iniciadoEm, pausa, hora: Date.now(), chave: crypto.randomUUID() };
    const contar = (c: Clique) => {
      cliques.current.set(c.chave, c);
      canal.current?.postMessage({ t: 'clique', ...c } satisfies Mensagem);
    };
    contar(este);
    return () => contar({ ...este, falhouEm: Date.now() });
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
    if (m.t === 'clique') {
      cliques.current.set(m.chave, m);
      return;
    }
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
  // O fim ou, em Pomodoro, a próxima troca: o título muda na hora, sem esperar o servidor.
  const mudanca = b?.cronometro ? proximaMudanca(b.cronometro, b, agora) : fim && agora < fim ? fim : null;
  troca.current = mudanca && fim && mudanca < fim ? mudanca.getTime() : null;
  useRelogio(ver, mudanca ?? undefined);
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
    clicar,
    confirmar,
    avisarComeco: avisarMudou,
    enviando,
    naTela,
    conferirEdital,
    mostrar,
  };
}
