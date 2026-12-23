import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { hojeLocal, tempo } from '../../shared/cadastro.ts';
import {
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
  ID_FEITAS,
  lerEnviado,
  lerRascunho,
  marcarDesfeito,
  rascunhoGravado,
  rascunhoVazio,
  Registro,
  type DoBloco,
  type Rascunho,
} from './Registro.tsx';
import { useRelogio } from './relogio.ts';

/** A resposta com o plano que o bloco registrado tinha, se esta aba o guardou. */
type Resposta = Proximo & { plano?: PlanoBloco };
type Tela = { t: 'abrindo' } | { t: 'falha' } | EstadoProximo;

const AVISOS: Record<AvisoProximo, string> = {
  proximoMudou: 'O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar.',
  outroEmAndamento: 'Já havia um bloco em andamento. Nenhum outro foi começado.',
  andamentoMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito.',
  jaRegistrado: 'Este bloco já estava registrado. Vale o primeiro registro.',
  registroMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo.',
  cicloMudou: 'O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava.',
};
const FALHA_COMECAR = 'Não consegui começar o bloco. Confira se o app ainda está rodando e tente de novo.';
const FALHA_REGISTRAR =
  'Não consegui salvar o registro. O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo.';
const FALHA_DESFAZER = 'Não consegui desfazer o início. Confira se o app ainda está rodando e tente de novo.';
const FALHA_CORRIGIR = 'Não consegui abrir o registro para corrigir. Confira se o app ainda está rodando e tente de novo.';
const ID_REGISTRAR = 'registrar-bloco';

/** O bloco do rascunho, ou do pedido guardado, é o que está em andamento. */
const emAndamento = (p: DoBloco, tela: Tela) => tela.t === 'andamento' && tela.bloco.id === p.id && tela.iniciadoEm === p.iniciadoEm;

/** Tela inicial: só o próximo bloco, ou o que está em andamento. Busca o estado sempre que é aberta. */
export function Inicio({ aoEditar, aoCiclo }: { aoEditar(): void; aoCiclo(): void }) {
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

  /**
   * O último registro enviado ficou sem resposta e o bloco dele não está mais em andamento: pergunta ao
   * servidor, sem gravar, se ele foi gravado (D30). Se a pergunta falhar, vale o estado que já veio, e
   * o pedido continua guardado para a próxima vez. Nulo se outro pedido passou à frente.
   */
  const conferirEnviado = async (r: Resposta, n: number): Promise<Resposta | null> => {
    const enviado = lerEnviado();
    if (!enviado || emAndamento(enviado.pedido, r.estado)) return r;
    let c: Proximo | { erros: ErrosRegistro };
    try {
      c = await api.registrar({ ...enviado.pedido, soConferir: true });
    } catch {
      return n === pedido.current ? r : null;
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
   */
  const pedir = async <R extends Resposta | { erros: ErrosRegistro }>(
    enviar: () => Promise<R>,
    aoFalhar: () => void,
    comecando = false,
  ): Promise<R | null> => {
    const n = ++pedido.current;
    const dia = hojeLocal();
    esperando.current = true;
    let r: R | null;
    try {
      r = await enviar();
    } catch {
      r = null;
    }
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

  useRelogio(() => {
    setAgora(new Date());
    const mostraEstado = tela.t !== 'abrindo' && tela.t !== 'falha';
    if (!mostraEstado || esperando.current) return;
    const enviado = lerEnviado();
    const faltaConferir = !!enviado && !emAndamento(enviado.pedido, tela);
    if (faltaConferir || diaDaTela.current !== hojeLocal()) void buscarSozinho();
  });

  useLayoutEffect(() => {
    if (focos) alvoDoFoco.current()?.focus();
  }, [focos]);
  const focar = (alvo: () => HTMLElement | null) => {
    alvoDoFoco.current = alvo;
    setFocos((n) => n + 1);
  };

  const noTitulo = (): HTMLElement | null => titulo.current;

  const agir = async (e: MouseEvent, enviar: () => Promise<Proximo>, falha: string, comecando = false, depois = noTitulo) => {
    // Segundo clique de um clique duplo: cairia no botão que acabou de entrar no lugar do primeiro.
    if (e.detail > 1) return;
    const botao = e.currentTarget as HTMLElement;
    setAviso('');
    setEnviando(true);
    const deuCerto = await pedir(enviar, () => setAviso(falha), comecando);
    setEnviando(false);
    // Se deu certo, o botão saiu da tela: o foco vai ao título, e não ao botão que entrou no lugar.
    // Se falhou, volta ao botão: desabilitá-lo tira o foco dele em alguns navegadores.
    focar(deuCerto ? depois : () => botao);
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
      mudarRascunho({ ...r, aberto });
    });
    document.getElementById(aberto ? ID_FEITAS : ID_REGISTRAR)?.focus();
  };

  /** Apaga o registro do resumo e reabre o formulário com o que estava gravado. */
  const corrigir = (e: MouseEvent, r: Resumo, { id, iniciadoEm, ...resto }: NonNullable<Resumo['corrigir']>, plano?: PlanoBloco) => {
    if (e.detail > 1) return;
    // Antes do envio: o registro é apagado na hora, e a resposta pode se perder. Se for recusado, `pedir` descarta.
    mudarRascunho(
      rascunhoGravado({ id, iniciadoEm }, { feitas: r.novas, certas: r.certas, chute: r.chutes, consulta: r.consultadas, ...resto }),
    );
    void agir(
      e,
      async () => {
        const p = await api.corrigir({ id, iniciadoEm, plano: plano ?? null });
        // Prevalece sobre o resumo: outra aba pode ter corrigido e salvado no meio.
        if (p.corrigido) mudarRascunho(rascunhoGravado({ id, iniciadoEm }, p.corrigido));
        return p;
      },
      FALHA_CORRIGIR,
      false,
      () => document.getElementById(ID_FEITAS) ?? titulo.current,
    );
  };

  /** Envia o registro; devolve os motivos se o servidor recusar algum campo. */
  const salvarRegistro = async (p: PedidoRegistro, botao: HTMLElement | null): Promise<ErrosRegistro | null> => {
    if (enviando) return null;
    // Antes do envio: se a resposta se perder, o app confere depois o que foi feito deste pedido.
    const plano = tela.t === 'andamento' ? { duracao: tela.bloco.duracao, leitura: tela.bloco.leitura, dia: tela.dia } : undefined;
    guardarEnviado({ pedido: p, plano });
    setAviso('');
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
              <button
                key="comecar"
                type="button"
                className="btn pri"
                disabled={enviando}
                onClick={(e) => void agir(e, () => api.comecar(bloco), FALHA_COMECAR, true)}
              >
                Começar
              </button>
            </Painel>
          </>
        );
      }
      case 'andamento': {
        const { bloco, iniciadoEm, topicos, semAssunto } = tela;
        const r = rascunho && emAndamento(rascunho, tela) ? rascunho : rascunhoVazio(bloco.id, iniciadoEm);
        return (
          <Painel bloco={bloco}>
            {iniciadoEm !== null && <p className="num">{textoHorario(iniciadoEm, bloco.duracao, agora)}</p>}
            {r.aberto && !semAssunto ? (
              <Registro
                key={`${bloco.id} ${iniciadoEm}`}
                bloco={bloco}
                topicos={topicos}
                agora={agora}
                rascunho={r}
                enviando={enviando}
                aoMudar={mudarRascunho}
                aoSalvar={salvarRegistro}
                aoVoltar={(e) => abrirRegistro(e, r, false)}
              />
            ) : (
              <>
                <p className={semAssunto ? undefined : 'small muted'}>
                  {semAssunto
                    ? 'O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco.'
                    : 'Quando terminar, registre o resultado. Leva uns 10 segundos.'}
                </p>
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
                      if (e.detail <= 1) marcarDesfeito({ id: bloco.id, iniciadoEm });
                      void agir(e, () => api.desfazer({ id: bloco.id, iniciadoEm }), FALHA_DESFAZER);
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
        <div className="topo">
          <button type="button" className="link" onClick={aoCiclo}>
            Meu ciclo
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
