import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { agoraLocal, hojeLocal, tempo } from '../../shared/cadastro.ts';
import {
  comPausasDaHora,
  minutosContados,
  minutosNaHora,
  pausaADevolver,
  pausaEmCurso,
  proximoMinuto,
  SEM_DETECCAO,
  situacao,
  textoContagem,
  textoDevolvidos,
  textoFocos,
  textoHorarioCronometro,
  textoSituacao,
  textoTerminado,
  textoVolta,
  type BlocoContado,
  type Cronometro,
  type ModoCronometro,
  type Pausa,
  type Situacao,
} from '../../shared/cronometro.ts';
import {
  fimPrevisto,
  textoAtividade,
  textoFiltro,
  textoHorario,
  textoOutroDia,
  type AvisoProximo,
  type BlocoProximo,
  type EstadoProximo,
  type PlanoBloco,
  type Proximo,
} from '../../shared/proximo.ts';
import { linhaResumo, NOVAS_MIN, textoResumo, type ErrosRegistro, type PedidoRegistro, type Resumo } from '../../shared/registro.ts';
import { api } from './api.ts';
import {
  apagarEnviado,
  apagarRascunho,
  guardarEnviado,
  guardarRascunho,
  primeiroCampo,
  lerEnviado,
  lerRascunho,
  marcarDesfeito,
  rascunhoGravado,
  rascunhoVazio,
  Registro,
  soltarEnvio,
  type DoBloco,
  type Rascunho,
  type TempoContado,
} from './Registro.tsx';
import { BUSCA_CRONOMETRO, type Lembrete } from './lembrete.ts';
import { aCadaSegundo, useRelogio } from './relogio.ts';

/** A resposta com o plano que o bloco registrado tinha, se esta aba o guardou. */
type Resposta = Proximo & { plano?: PlanoBloco };
type BlocoDoCronometro = { id: number; iniciadoEm: string };
type Tela = { t: 'abrindo' } | { t: 'falha' } | EstadoProximo;

const AVISOS: Record<AvisoProximo, string> = {
  proximoMudou: 'O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar.',
  outroEmAndamento: 'Já havia um bloco em andamento. Nenhum outro foi começado.',
  andamentoMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito.',
  jaRegistrado: 'Este bloco já estava registrado. Vale o primeiro registro.',
  registroMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo.',
  cicloMudou: 'O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava.',
  cronometroMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. O cronômetro não mudou.',
};
const FALHA_COMECAR = 'Não consegui começar o bloco. Confira se o app ainda está rodando e tente de novo.';
const FALHA_REGISTRAR =
  'Não consegui salvar o registro. O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo.';
const FALHA_DESFAZER = 'Não consegui desfazer o início. Confira se o app ainda está rodando e tente de novo.';
const FALHA_CORRIGIR = 'Não consegui abrir o registro para corrigir. Confira se o app ainda está rodando e tente de novo.';
const FALHA_PAUSAR = 'Não consegui pausar o cronômetro. Confira se o app ainda está rodando e tente de novo.';
const FALHA_CONTINUAR = 'Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo.';
const FALHA_DEVOLVER = 'Não consegui devolver o tempo. Confira se o app ainda está rodando e tente de novo.';
const ID_REGISTRAR = 'registrar-bloco';
const ID_CRONOMETRO = 'mudar-cronometro';
const ID_DEVOLVER = 'devolver-tempo';
const ID_FOCOS = 'focos-do-bloco';

// A última opção marcada neste navegador (D74) --------------------------------

type Opcao = 'sem' | ModoCronometro;
const OPCOES: { valor: Opcao; rotulo: string }[] = [
  { valor: 'sem', rotulo: 'Sem cronômetro' },
  { valor: 'simples', rotulo: 'Com cronômetro' },
  { valor: 'pomodoro', rotulo: 'Pomodoro' },
];
const OPCAO = 'studly.cronometro';
function lerOpcao(): Opcao {
  try {
    const v = localStorage.getItem(OPCAO);
    return OPCOES.find((o) => o.valor === v)?.valor ?? 'sem';
  } catch {
    return 'sem';
  }
}
function guardarOpcao(o: Opcao): void {
  try {
    localStorage.setItem(OPCAO, o);
  } catch {
    // Sem onde guardar: vale só enquanto esta tela estiver aberta.
  }
}

const quantasDevolvidas = (c: Cronometro) => c.pausas.filter((p) => p.devolvida).length;

/** O botão do cronômetro, que é sempre o mesmo elemento: o foco do teclado não sai dele. */
const ROTULOS = { contando: 'Pausar', descanso: 'Voltar ao foco', pausado: 'Continuar' };

/** O id da última pausa, contando a do Pomodoro que já começou e ainda não foi gravada (0). */
const idDaUltima = (c: Cronometro, b: BlocoContado, agora: Date) => comPausasDaHora(c, b, agora).pausas.at(-1)?.id;

/** O bloco do rascunho, ou do pedido guardado, é o que está em andamento. */
const emAndamento = (p: DoBloco, tela: Tela) => tela.t === 'andamento' && tela.bloco.id === p.id && tela.iniciadoEm === p.iniciadoEm;

/** Tela inicial: só o próximo bloco, ou o que está em andamento. Busca o estado sempre que é aberta. */
export function Inicio({
  lembrete,
  aoEditar,
  aoCiclo,
  aoEntregas,
  aoCaderno,
}: {
  lembrete: Lembrete;
  aoEditar(): void;
  aoCiclo(): void;
  aoEntregas(): void;
  aoCaderno(): void;
}) {
  const [tela, setTela] = useState<Tela>({ t: 'abrindo' });
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [agora, setAgora] = useState(() => new Date());
  const titulo = useRef<HTMLHeadingElement>(null);
  /** Quem recebe o foco depois do próximo desenho; `focos` o dispara. */
  const alvoDoFoco = useRef<() => HTMLElement | null>(() => null);
  const [focos, setFocos] = useState(0);
  /** Pedido mais novo: a resposta de um anterior é ignorada. */
  const pedido = useRef(0);
  const esperando = useRef(false);
  /** Dia em que o que está na tela foi buscado. */
  const diaDaTela = useRef('');
  const [resumo, setResumo] = useState<(Resumo & { plano?: PlanoBloco }) | null>(null);
  const [rascunho, setRascunho] = useState<Rascunho | null>(lerRascunho);
  const [opcao, setOpcao] = useState(lerOpcao);
  /**
   * A pausa que esta tela acabou de devolver, e como isso deixou o cronômetro: "7 min devolvidos." vale enquanto a
   * situação e a última pausa não mudarem. A última pode ser outra: a do Pomodoro que a devolução começou.
   */
  const [devolvida, setDevolvida] = useState<{ pausa: number; ultima?: number; situacao: Situacao } | null>(null);

  /**
   * O último registro enviado ficou sem resposta e o bloco dele não está mais em andamento: pergunta ao
   * servidor, sem gravar, se ele foi gravado (D30). Se a pergunta falhar, vale o estado que já veio, e
   * o pedido continua guardado para a próxima vez. Nulo se outro pedido passou à frente.
   */
  const conferirEnviado = async (r: Resposta, n: number): Promise<Resposta | null> => {
    const enviado = lerEnviado();
    if (!enviado || emAndamento(enviado.pedido, r.estado)) return r;
    let c: Proximo | { erros: ErrosRegistro };
    const ordem = lembrete.numerar();
    try {
      c = await api.registrar({ ...enviado.pedido, soConferir: true });
    } catch {
      return n === pedido.current ? r : null;
    }
    if (!('erros' in c)) {
      lembrete.aplicar(ordem, c.estado);
      lembrete.confirmar(enviado.pedido, c.estado);
    }
    if (n !== pedido.current) return null;
    if ('erros' in c) {
      apagarEnviado(enviado.pedido);
      return r;
    }
    if (c.registro || c.aviso) apagarEnviado(enviado.pedido);
    // Quem pediu para desfazer o início não precisa saber que o registro não foi salvo.
    const aviso = c.aviso === 'registroMudou' && enviado.desfeito ? undefined : c.aviso;
    return { estado: c.estado, registro: c.registro, plano: enviado.plano, aviso: aviso ?? r.aviso };
  };

  /**
   * Faz o pedido e mostra, de uma vez, o estado que ele devolve; se falhar, chama `aoFalhar`. Nulo se
   * falhou ou se outro pedido passou à frente; a recusa de um registro volta sem mudar a tela.
   * `mexido`: o bloco que este pedido tira de andamento, ou devolve. `clique`: veio de um botão do cronômetro.
   */
  const pedir = async <R extends Resposta | { erros: ErrosRegistro }>(
    enviar: () => Promise<R>,
    aoFalhar: () => void,
    { comecando = false, mexido, clique }: { comecando?: boolean; mexido?: DoBloco; clique?: boolean } = {},
  ): Promise<R | null> => {
    const n = ++pedido.current;
    const ordem = lembrete.numerar();
    const dia = hojeLocal();
    esperando.current = true;
    lembrete.enviando(true);
    let r: R | null;
    try {
      r = await enviar();
    } catch {
      r = null;
    }
    // Antes de descartar: o lembrete vale também se o usuário já saiu desta tela.
    if (r && !('erros' in r)) {
      lembrete.aplicar(ordem, r.estado, clique);
      if (mexido) lembrete.confirmar(mexido, r.estado);
      if (comecando && r.estado.t === 'andamento' && !r.aviso) lembrete.avisarComeco();
    }
    lembrete.enviando(false);
    if (n !== pedido.current) return null;
    if (!r || 'erros' in r) {
      esperando.current = false;
      if (!r) aoFalhar();
      return r;
    }
    const novo = await conferirEnviado(r, n);
    if (!novo) return null;
    esperando.current = false;
    diaDaTela.current = dia;
    setAgora(new Date());
    setTela(novo.estado);
    setAviso(novo.aviso ? AVISOS[novo.aviso] : '');
    if (novo.registro) setResumo({ ...novo.registro, plano: novo.plano });
    // Começou outro bloco: sai o resumo que estava na tela, mas não o que acabou de chegar.
    else if (comecando && novo.estado.t === 'andamento' && !r.aviso) setResumo(null);
    // O registro do resumo foi aberto para corrigir, por este pedido, por um sem resposta ou em outra aba.
    setResumo((x) => (x?.corrigir && emAndamento(x.corrigir, novo.estado) ? null : x));
    // O bloco do rascunho não está mais em andamento.
    const guardado = lerRascunho();
    if (guardado && !emAndamento(guardado, novo.estado)) apagarRascunho(guardado);
    setRascunho((x) => (x && emAndamento(x, novo.estado) ? x : null));
    return r;
  };

  const buscar = () =>
    pedir(api.proximo, () => {
      setAviso('');
      setTela({ t: 'falha' });
    });
  /** Busca que o usuário não pediu: se falhar, a tela fica como está, e a próxima volta do relógio tenta de novo. */
  const buscarSozinho = () => pedir(api.proximo, () => {});

  useEffect(() => {
    void buscar();
    return () => {
      pedido.current++;
    };
  }, []);

  // A conferência do fim previsto achou outro estado: mostra-o, sem buscar de novo.
  useEffect(() => {
    lembrete.mostrar.current = (r) => {
      if (!esperando.current) void pedir(async () => r, () => {});
    };
    return () => {
      lembrete.mostrar.current = null;
    };
  });

  // O bloco vem de `tela`; o cronômetro, sempre do lembrete, que o acompanha em outras abas. `tela` com
  // cronômetro e lembrete sem ele: outra aba tirou o bloco de andamento, e só o cronômetro some (D87).
  const crono = tela.t === 'andamento' && tela.iniciadoEm !== null && tela.cronometro
    ? { id: tela.bloco.id, iniciadoEm: tela.iniciadoEm, duracao: tela.bloco.duracao, daTela: tela.cronometro }
    : null;
  const vivo = crono && lembrete.cronometro(crono);
  const estadoCrono = vivo && situacao(vivo, crono, agora);
  /** O último tempo contado que esta tela mostrou: fica no campo se o bloco sair. */
  const ultimoContado = useRef<{ p: DoBloco; contado: TempoContado } | null>(null);
  const contadoDe = (c: Cronometro, b: BlocoContado): TempoContado => ({
    minutos: minutosContados(c, b, agora),
    paradoEm: c.paradoEm,
    devolvidas: quantasDevolvidas(c),
    naHora: (hora) => minutosNaHora(c, b, hora),
  });
  const aDevolver = vivo && pausaADevolver(vivo, crono, agora);
  /** A pausa que esta tela acabou de devolver, se nada mudou desde então. */
  const devolveu =
    vivo && devolvida && devolvida.situacao === estadoCrono && devolvida.ultima === idDaUltima(vivo, crono, agora)
      ? vivo.pausas.find((p) => p.id === devolvida.pausa && p.devolvida)
      : undefined;
  if (vivo) ultimoContado.current = { p: { id: crono.id, iniciadoEm: crono.iniciadoEm }, contado: contadoDe(vivo, crono) };
  useEffect(() => {
    lembrete.naTela.current = crono !== null;
    return () => {
      lembrete.naTela.current = false;
    };
  });

  const fim = tela.t === 'andamento' && tela.iniciadoEm !== null && !crono ? fimPrevisto(tela.iniciadoEm, tela.bloco.duracao) : null;
  const antesDoFim = crono ? vivo !== null && estadoCrono !== 'terminado' : fim !== null && agora < fim;
  useRelogio(() => {
    setAgora(new Date());
    const mostraEstado = tela.t !== 'abrindo' && tela.t !== 'falha';
    if (!mostraEstado || esperando.current) return;
    const enviado = lerEnviado();
    const faltaConferir = !!enviado && !emAndamento(enviado.pedido, tela);
    if (faltaConferir || diaDaTela.current !== hojeLocal()) void buscarSozinho();
  }, (vivo ? proximoMinuto(vivo, crono!, agora) : antesDoFim && fim) || undefined, crono ? BUSCA_CRONOMETRO : undefined);

  useLayoutEffect(() => {
    if (focos) alvoDoFoco.current()?.focus();
  }, [focos]);
  const focar = (alvo: () => HTMLElement | null) => {
    alvoDoFoco.current = alvo;
    setFocos((n) => n + 1);
  };

  // "Avisar no fim do bloco" some sozinho quando o fim chega, e o botão do cronômetro, também se o bloco sai: se o foco estava nele, vai ao título.
  const perdeuFoco = useRef(false);
  const refSome = useCallback(
    (botao: HTMLButtonElement) => () => {
      // Ainda na página: o React solta a referência antes de remover o elemento.
      if (document.activeElement === botao) perdeuFoco.current = true;
    },
    [],
  );
  useLayoutEffect(() => {
    if (perdeuFoco.current && document.activeElement === document.body) titulo.current?.focus();
    perdeuFoco.current = false;
  });

  const noTitulo = (): HTMLElement | null => titulo.current;

  const agir = async (
    e: MouseEvent,
    enviar: () => Promise<Proximo>,
    falha: string,
    {
      depois = noTitulo,
      seFalhar,
      ...opcoes
    }: { comecando?: boolean; mexido?: DoBloco; clique?: boolean; depois?: () => HTMLElement | null; seFalhar?: () => HTMLElement | null },
  ) => {
    // Segundo clique de um clique duplo: cairia no botão que acabou de entrar no lugar do primeiro.
    if (e.detail > 1) return;
    const botao = e.currentTarget as HTMLElement;
    setAviso('');
    setDevolvida(null);
    setEnviando(true);
    const deuCerto = await pedir(enviar, () => setAviso(falha), opcoes);
    setEnviando(false);
    // Se deu certo, o botão saiu da tela: o foco vai ao título, e não ao botão que entrou no lugar.
    // Se falhou, volta ao botão: desabilitá-lo tira o foco dele em alguns navegadores.
    focar(deuCerto ? depois : (seFalhar ?? (() => botao)));
  };

  const mudarRascunho = (r: Rascunho) => {
    guardarRascunho(r);
    setRascunho(r);
  };
  /** Abre ou fecha o formulário e já põe o foco no lugar: a próxima tecla é do campo. */
  const abrirRegistro = (e: MouseEvent, r: Rascunho, aberto: boolean) => {
    // Segundo clique de um clique duplo em Começar.
    if (e.detail > 1) return;
    flushSync(() => {
      setAgora(new Date());
      setDevolvida(null);
      mudarRascunho({ ...r, aberto });
    });
    (aberto ? primeiroCampo() : document.getElementById(ID_REGISTRAR))?.focus();
  };

  /** Apaga o registro do resumo e reabre o formulário com o que estava gravado. */
  const corrigir = (e: MouseEvent, r: Resumo, { id, iniciadoEm, ...resto }: NonNullable<Resumo['corrigir']>, plano?: PlanoBloco) => {
    if (e.detail > 1) return;
    const refeitas = r.revisao && { refeitas: r.revisao.refeitas, refeitasCertas: r.revisao.refeitasCertas };
    const ultimo = ultimoContado.current;
    const devolvidas = ultimo?.p.id === id && ultimo.p.iniciadoEm === iniciadoEm ? ultimo.contado.devolvidas : undefined;
    // Antes do envio: o registro é apagado na hora, e a resposta pode se perder. Se for recusado, `pedir` descarta.
    mudarRascunho(
      rascunhoGravado(
        { id, iniciadoEm },
        { feitas: r.novas, certas: r.certas, chute: r.chutes, consulta: r.consultadas, ...refeitas, ...resto },
        { devolvidas },
      ),
    );
    void agir(
      e,
      async () => {
        const p = await api.corrigir({ id, iniciadoEm, plano: plano ?? null });
        // Prevalece sobre o resumo: outra aba pode ter corrigido e salvado no meio.
        const c = p.estado.t === 'andamento' ? p.estado.cronometro : undefined;
        if (p.corrigido) mudarRascunho(rascunhoGravado({ id, iniciadoEm }, p.corrigido, c && { paradoEm: c.paradoEm, devolvidas: quantasDevolvidas(c) }));
        return p;
      },
      FALHA_CORRIGIR,
      { mexido: { id, iniciadoEm }, depois: () => primeiroCampo() ?? titulo.current },
    );
  };

  /** O foco estava neste botão e ninguém o levou para outro lugar. */
  const focoEraDe = (botao: HTMLElement | null) => {
    const f = document.activeElement;
    return !f || f === document.body || f === botao;
  };
  /** O foco volta ao botão, que é o mesmo com outro rótulo, se ninguém o levou para outro lugar. */
  const noBotao = (id: string) => () => {
    const b = document.getElementById(id);
    return focoEraDe(b) ? (b ?? titulo.current) : null;
  };
  /**
   * Envia "Continuar" ou "Eu estava estudando". Antes: com uma pausa por inatividade aberta, o clique a termina, e nenhuma aba
   * avisa que ela voltou sozinha. Se falhar, elas ficam sabendo antes de qualquer busca, mesmo que o usuário já tenha saído desta tela.
   */
  const comClique = async ({ id, iniciadoEm }: BlocoDoCronometro, enviar: () => Promise<Proximo>) => {
    const falhou = aDevolver && lembrete.clicar({ id, iniciadoEm }, aDevolver.id);
    try {
      return await enviar();
    } catch (erro) {
      falhou?.();
      throw erro;
    }
  };
  /** "Pausar", "Continuar" ou, na pausa do Pomodoro, "Voltar ao foco". */
  const mudarCronometro = (e: MouseEvent, { id, iniciadoEm }: BlocoDoCronometro, estado: Situacao, descanso: Pausa | null) =>
    void agir(
      e,
      () => {
        if (descanso) return api.voltar({ id, iniciadoEm, pausa: descanso.id });
        if (estado === 'contando') return api.pausar({ id, iniciadoEm });
        return comClique({ id, iniciadoEm }, () => api.continuar({ id, iniciadoEm }));
      },
      estado === 'contando' ? FALHA_PAUSAR : FALHA_CONTINUAR,
      { clique: true, depois: noBotao(ID_CRONOMETRO), seFalhar: noBotao(ID_CRONOMETRO) },
    );
  /** "Eu estava estudando". */
  const devolver = (e: MouseEvent, b: BlocoDoCronometro & BlocoContado, pausa: number) =>
    void agir(
      e,
      async () => {
        const r = await comClique(b, () => api.devolver({ id: b.id, iniciadoEm: b.iniciadoEm, pausa }));
        const c = r.estado.t === 'andamento' ? r.estado.cronometro : undefined;
        const hora = new Date();
        if (c) setDevolvida({ pausa, ultima: idDaUltima(c, b, hora), situacao: situacao(c, b, hora) });
        return r;
      },
      FALHA_DEVOLVER,
      {
        clique: true,
        depois: () => (focoEraDe(document.getElementById(ID_DEVOLVER)) ? titulo.current : null),
        seFalhar: noBotao(ID_DEVOLVER),
      },
    );

  const avisarNoFim = async (e: MouseEvent, p: DoBloco) => {
    if (e.detail > 1) return;
    const botao = e.currentTarget as HTMLElement;
    await lembrete.pedirPermissao(p);
    // O botão saiu da tela com o foco nele: vai ao título. Se o usuário já está em outro lugar, fica lá.
    focar(() => (botao.isConnected || document.activeElement !== document.body ? null : titulo.current));
  };

  /** Envia o registro; devolve os motivos se o servidor recusar algum campo. */
  const salvarRegistro = async (p: PedidoRegistro, botao: HTMLElement | null): Promise<ErrosRegistro | null> => {
    if (enviando) return null;
    // Antes do envio: se a resposta se perder, o app confere depois o que foi feito deste pedido.
    const plano = tela.t === 'andamento' ? { duracao: tela.bloco.duracao, leitura: tela.bloco.leitura, dia: tela.dia } : undefined;
    guardarEnviado({ pedido: p, plano });
    setAviso('');
    setDevolvida(null);
    setEnviando(true);
    const r = await pedir(
      async () => {
        const r = await api.registrar(p);
        // Aqui, e não depois de mostrar: vale também se o usuário já saiu desta tela.
        apagarEnviado(p);
        if ('erros' in r) return r;
        apagarRascunho(p);
        return { ...r, plano };
      },
      () => setAviso(FALHA_REGISTRAR),
      { mexido: p },
    );
    setEnviando(false);
    if (r && 'erros' in r) return r.erros;
    focar(r ? noTitulo : () => botao);
    return null;
  };

  const conteudo = (): ReactNode => {
    switch (tela.t) {
      case 'abrindo':
        return (
          <p className="muted" role="status">
            Abrindo seu próximo bloco…
          </p>
        );
      case 'falha':
        return (
          <div role="alert">
            <p>Não consegui abrir seu próximo bloco. Confira se o app ainda está rodando e tente de novo.</p>
            <button
              type="button"
              className="btn pri"
              onClick={() => {
                setTela({ t: 'abrindo' });
                focar(noTitulo);
                void buscar();
              }}
            >
              Tentar de novo
            </button>
          </div>
        );
      case 'faltamLimites':
        return (
          <>
            <p>Para montar seu ciclo, falta dizer quanto você quer estudar em cada dia.</p>
            <button type="button" className="btn pri" onClick={aoCiclo}>
              Informar limites
            </button>
          </>
        );
      case 'provaPassada':
        return (
          <>
            <p>A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou.</p>
            <button type="button" className="btn pri" onClick={aoCiclo}>
              Informar nova data
            </button>
          </>
        );
      case 'nadaAteProva':
        return (
          <p className="muted">
            Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”.
          </p>
        );
      case 'nenhum':
        return <p className="muted">Nenhum bloco pendente.</p>;
      case 'bloco': {
        const { bloco, dia } = tela;
        const outroDia = textoOutroDia(dia, hojeLocal(agora));
        return (
          <>
            {outroDia && <p>{outroDia}</p>}
            <Painel bloco={bloco}>
              {bloco.assunto !== null && (
                <fieldset>
                  <legend>Cronômetro</legend>
                  <div className="chips">
                    {OPCOES.map((o) => (
                      <label key={o.valor}>
                        <input
                          type="radio"
                          name="cronometro"
                          checked={opcao === o.valor}
                          disabled={enviando}
                          aria-describedby={o.valor === 'pomodoro' && opcao === o.valor ? ID_FOCOS : undefined}
                          onChange={() => {
                            guardarOpcao(o.valor);
                            setOpcao(o.valor);
                          }}
                        />
                        {o.rotulo}
                      </label>
                    ))}
                  </div>
                  {opcao === 'pomodoro' && (
                    <p id={ID_FOCOS} className="small muted num">
                      {textoFocos(bloco.duracao)}
                    </p>
                  )}
                </fieldset>
              )}
              <button
                key="comecar"
                type="button"
                className="btn pri"
                disabled={enviando}
                onClick={(e) => {
                  const cronometro = opcao !== 'sem' && bloco.assunto !== null ? opcao : undefined;
                  void agir(e, () => api.comecar({ ...bloco, cronometro }), FALHA_COMECAR, { comecando: true });
                }}
              >
                Começar
              </button>
            </Painel>
          </>
        );
      }
      case 'andamento': {
        const { bloco, iniciadoEm, topicos, semAssunto } = tela;
        const este: DoBloco = { id: bloco.id, iniciadoEm };
        const r = rascunho && emAndamento(rascunho, tela) ? rascunho : rascunhoVazio(bloco.id, iniciadoEm);
        const lembra = lembrete.lembra(este);
        const ultimo = ultimoContado.current;
        const contado = crono ? (ultimo && emAndamento(ultimo.p, tela) ? ultimo.contado : contadoDe(crono.daTela, crono)) : undefined;
        const oferta = antesDoFim && !lembra && !semAssunto ? lembrete.oferta(este) : null;
        return (
          <Painel bloco={bloco}>
            {iniciadoEm !== null && (
              <p className="num">{crono ? textoHorarioCronometro(vivo, crono, agora) : textoHorario(iniciadoEm, bloco.duracao, agora)}</p>
            )}
            {/* Fora do formulário e sempre no painel: o lembrete é anunciado uma vez, quando o fim chega. */}
            {iniciadoEm !== null && !semAssunto && (
              <div role="status">
                {lembra && <p>O fim previsto chegou. Registre o bloco quando terminar.</p>}
                {devolveu && <p>{textoDevolvidos(devolveu)}</p>}
                {/* Só o estado: a contagem mudaria a cada segundo, e seria lida toda vez. */}
                {estadoCrono === 'terminado' && <p>{textoTerminado(bloco.duracao)}</p>}
                {vivo && estadoCrono !== 'terminado' && <span className="sr">{textoSituacao(vivo, crono!, agora)}</span>}
              </div>
            )}
            {vivo && estadoCrono !== 'terminado' && (
              <div className="cronometro">
                <Contagem cronometro={vivo} bloco={crono!} anda={estadoCrono !== 'pausado'} />
                <button
                  id={ID_CRONOMETRO}
                  type="button"
                  ref={refSome}
                  className="btn"
                  disabled={enviando}
                  onClick={(e) => mudarCronometro(e, crono!, estadoCrono!, pausaEmCurso(vivo, crono!, agora))}
                >
                  {ROTULOS[estadoCrono!]}
                </button>
                {aDevolver && (
                  <div className="volta">
                    {aDevolver.fim !== null && <p>{textoVolta(aDevolver, agora)}</p>}
                    {/* O mesmo botão com a pausa aberta ou fechada: não perde o foco quando ela volta sozinha. */}
                    <button
                      id={ID_DEVOLVER}
                      type="button"
                      ref={refSome}
                      className="link"
                      disabled={enviando}
                      onClick={(e) => devolver(e, crono!, aDevolver.id)}
                    >
                      Eu estava estudando
                    </button>
                  </div>
                )}
              </div>
            )}
            {vivo?.semDeteccao && estadoCrono !== 'terminado' && <p className="note">{SEM_DETECCAO}</p>}
            {r.aberto && !semAssunto ? (
              <Registro
                key={`${bloco.id} ${iniciadoEm}`}
                bloco={bloco}
                topicos={topicos}
                agora={agora}
                contado={contado}
                rascunho={r}
                enviando={enviando}
                aoMudar={mudarRascunho}
                aoSalvar={salvarRegistro}
                aoVoltar={(e) => abrirRegistro(e, soltarEnvio(r), false)}
              />
            ) : (
              <>
                {!lembra && estadoCrono !== 'terminado' && (
                  <p className={semAssunto ? undefined : 'small muted'}>
                    {semAssunto
                      ? 'O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco.'
                      : 'Quando terminar, registre o resultado. Leva uns 10 segundos.'}
                  </p>
                )}
                {oferta && (
                  <p className="small">
                    {oferta === 'pedir' ? (
                      <button type="button" ref={refSome} className="link" onClick={(e) => void avisarNoFim(e, este)}>
                        {crono ? 'Avisar quando pausar ou terminar' : 'Avisar no fim do bloco'}
                      </button>
                    ) : oferta === 'aceita' ? (
                      crono ? 'O aviso vai aparecer quando o cronômetro pausar ou terminar.' : `O aviso vai aparecer às ${agoraLocal(fim!).slice(11, 16)}.`
                    ) : (
                      'O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba.'
                    )}
                  </p>
                )}
                <div className="acoes">
                  {!semAssunto && (
                    <button
                      id={ID_REGISTRAR}
                      type="button"
                      className="btn pri"
                      disabled={enviando}
                      onClick={(e) => abrirRegistro(e, r, true)}
                    >
                      Registrar bloco
                    </button>
                  )}
                  <button
                    key="desfazer"
                    type="button"
                    className="btn"
                    disabled={enviando}
                    onClick={(e) => {
                      if (e.detail <= 1) marcarDesfeito(este);
                      void agir(e, () => api.desfazer(este), FALHA_DESFAZER, { mexido: este });
                    }}
                  >
                    Desfazer início
                  </button>
                </div>
              </>
            )}
          </Painel>
        );
      }
    }
  };

  // Com um bloco em andamento, ou sem o plano de antes de um parcial, o servidor recusaria.
  const aCorrigir = tela.t !== 'andamento' && resumo && (resumo.novas >= NOVAS_MIN || resumo.plano) ? resumo.corrigir : undefined;

  return (
    <main className="wrap">
      <div className="topo inicio">
        <h1 ref={titulo} tabIndex={-1}>
          {tela.t === 'andamento' ? 'Bloco em andamento' : 'Próximo bloco'}
        </h1>
        <div className="topo links">
          <button type="button" className="link" onClick={aoCiclo}>
            Meu ciclo
          </button>
          <button type="button" className="link" onClick={aoEntregas}>
            Minhas entregas
          </button>
          <button type="button" className="link" onClick={aoCaderno}>
            Caderno de erros
          </button>
          <button type="button" className="link" onClick={aoEditar}>
            Editar cadastro
          </button>
        </div>
      </div>
      {aviso && (
        <p className="note" role="alert">
          {aviso}
        </p>
      )}
      <section className={resumo ? 'panel resumo' : undefined} aria-labelledby={resumo ? 't-resumo' : undefined}>
        {/* Sempre na tela: só o que entra numa região que já existe é anunciado. O botão fica fora, para não ser lido como texto. */}
        <div role="status">
          {resumo && (
            <>
              <h2 id="t-resumo">Bloco registrado</h2>
              <p>{linhaResumo(resumo)}</p>
              <p className="num">{textoResumo(resumo, agora)}</p>
            </>
          )}
        </div>
        {resumo && aCorrigir && (
          <button type="button" className="btn" disabled={enviando} onClick={(e) => corrigir(e, resumo, aCorrigir, resumo.plano)}>
            Corrigir registro
          </button>
        )}
      </section>
      {conteudo()}
    </main>
  );
}

/** Quanto falta, à parte: só ela é redesenhada a cada segundo. `timer` não é lido sozinho pelo leitor de tela. */
function Contagem({ cronometro, bloco, anda }: { cronometro: Cronometro; bloco: BlocoContado; anda: boolean }) {
  const [, setTique] = useState(0);
  useEffect(() => (anda ? aCadaSegundo(() => setTique((n) => n + 1)) : undefined), [anda]);
  return (
    <p className="num" role="timer">
      {textoContagem(cronometro, bloco, new Date())}
    </p>
  );
}

function Painel({ bloco, children }: { bloco: BlocoProximo; children: ReactNode }) {
  return (
    <section className="panel proximo" aria-labelledby="proximo-materia">
      <div className="topo">
        <h2 id="proximo-materia">{bloco.materia}</h2>
        <span className="num">{tempo(bloco.duracao)}</span>
      </div>
      <p>{bloco.assunto ?? 'Assunto retirado do edital'}</p>
      <dl>
        <dt>Atividade</dt>
        <dd className="num">{textoAtividade(bloco)}</dd>
        <dt>Filtro no QConcursos</dt>
        <dd className="num">{textoFiltro(bloco)}</dd>
      </dl>
      {children}
    </section>
  );
}
