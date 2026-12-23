import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { hojeLocal, tempo } from '../../shared/cadastro.ts';
import {
  textoAtividade,
  textoFiltro,
  textoHorario,
  textoOutroDia,
  type AvisoProximo,
  type BlocoProximo,
  type EstadoProximo,
  type Proximo,
} from '../../shared/proximo.ts';
import { api } from './api.ts';
import { useRelogio } from './relogio.ts';

type Tela = { t: 'abrindo' } | { t: 'falha' } | EstadoProximo;

const AVISOS: Record<AvisoProximo, string> = {
  proximoMudou: 'O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar.',
  outroEmAndamento: 'Já havia um bloco em andamento. Nenhum outro foi começado.',
  andamentoMudou: 'O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito.',
};
const FALHA_COMECAR = 'Não consegui começar o bloco. Confira se o app ainda está rodando e tente de novo.';
const FALHA_DESFAZER = 'Não consegui desfazer o início. Confira se o app ainda está rodando e tente de novo.';

/** Tela inicial: só o próximo bloco, ou o que está em andamento. Busca o estado sempre que é aberta. */
export function Inicio({ aoEditar, aoCiclo }: { aoEditar(): void; aoCiclo(): void }) {
  const [tela, setTela] = useState<Tela>({ t: 'abrindo' });
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [agora, setAgora] = useState(() => new Date());
  const titulo = useRef<HTMLHeadingElement>(null);
  /** Quem recebe o foco depois do próximo desenho; `focos` o dispara. */
  const alvoDoFoco = useRef<HTMLElement | null>(null);
  const [focos, setFocos] = useState(0);
  /** Pedido mais novo: a resposta de um anterior é ignorada. */
  const pedido = useRef(0);
  const esperando = useRef(false);
  /** Dia em que o que está na tela foi buscado. */
  const diaDaTela = useRef('');

  /** Faz o pedido e mostra o estado que ele devolve; se falhar, chama `aoFalhar`. */
  const pedir = async (enviar: () => Promise<Proximo>, aoFalhar: () => void): Promise<boolean> => {
    const n = ++pedido.current;
    const dia = hojeLocal();
    esperando.current = true;
    let r: Proximo | null;
    try {
      r = await enviar();
    } catch {
      r = null;
    }
    if (n !== pedido.current) return false;
    esperando.current = false;
    if (!r) {
      aoFalhar();
      return false;
    }
    diaDaTela.current = dia;
    setAgora(new Date());
    setTela(r.estado);
    setAviso(r.aviso ? AVISOS[r.aviso] : '');
    return true;
  };

  const buscar = () =>
    pedir(api.proximo, () => {
      setAviso('');
      setTela({ t: 'falha' });
    });

  useEffect(() => {
    void buscar();
    return () => {
      pedido.current++;
    };
  }, []);

  useRelogio(() => {
    setAgora(new Date());
    const mostraEstado = tela.t !== 'abrindo' && tela.t !== 'falha';
    if (mostraEstado && !esperando.current && diaDaTela.current !== hojeLocal()) void buscar();
  });

  useLayoutEffect(() => {
    if (focos) alvoDoFoco.current?.focus();
  }, [focos]);
  const focar = (el: HTMLElement | null) => {
    alvoDoFoco.current = el;
    setFocos((n) => n + 1);
  };

  const agir = async (e: MouseEvent, enviar: () => Promise<Proximo>, falha: string) => {
    // Segundo clique de um clique duplo: cairia no botão que acabou de entrar no lugar do primeiro.
    if (e.detail > 1) return;
    const botao = e.currentTarget as HTMLElement;
    setAviso('');
    setEnviando(true);
    const deuCerto = await pedir(enviar, () => setAviso(falha));
    setEnviando(false);
    // Se deu certo, o botão saiu da tela: o foco vai ao título, e não ao botão que entrou no lugar.
    // Se falhou, volta ao botão: desabilitá-lo tira o foco dele em alguns navegadores.
    focar(deuCerto ? titulo.current : botao);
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
                focar(titulo.current);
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
                onClick={(e) => void agir(e, () => api.comecar(bloco), FALHA_COMECAR)}
              >
                Começar
              </button>
            </Painel>
          </>
        );
      }
      case 'andamento': {
        const { bloco, iniciadoEm } = tela;
        return (
          <Painel bloco={bloco}>
            {iniciadoEm !== null && <p className="num">{textoHorario(iniciadoEm, bloco.duracao, agora)}</p>}
            <p className="small muted">
              O registro do fim do bloco chega em uma próxima versão. Por enquanto, este bloco fica em andamento até você desfazer o
              início.
            </p>
            <button
              key="desfazer"
              type="button"
              className="btn"
              disabled={enviando}
              onClick={(e) => void agir(e, () => api.desfazer({ id: bloco.id, iniciadoEm }), FALHA_DESFAZER)}
            >
              Desfazer início
            </button>
          </Painel>
        );
      }
    }
  };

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
