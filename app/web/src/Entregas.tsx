import { useEffect, useRef, useState } from 'react';
import { NOME_DIA, ORDEM_SEMANA, plural } from '../../shared/cadastro.ts';
import {
  somarDias,
  textoAcerto,
  textoAtivoPassivo,
  textoFeito,
  textoSemana,
  type Entregas as Dados,
} from '../../shared/entregas.ts';
import { api, aoResponder } from './api.ts';
import { useRelogio } from './relogio.ts';

const SEM_QUESTOES = 'Ainda sem questões registradas';
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "Minhas entregas": blocos, tópicos e acerto limpo e, em segundo plano, as horas da semana. */
export function Entregas({ aoVoltar }: { aoVoltar(): void }) {
  const [tela, setTela] = useState<Dados | 'abrindo' | 'falha'>('abrindo');
  /** Um dia da semana pedida; nulo = a atual. */
  const semana = useRef<string | null>(null);
  /** Pedido mais novo: a resposta de um anterior é ignorada. */
  const pedido = useRef(0);
  /** O usuário espera uma resposta: se ela falhar, a tela avisa. */
  const esperado = useRef(false);

  const buscar = async (qual: string | null) => {
    const n = ++pedido.current;
    semana.current = qual;
    let r: Dados | 'falha';
    try {
      r = await api.entregas(qual);
    } catch {
      r = 'falha';
    }
    if (n !== pedido.current) return;
    // De volta à semana atual: continua a ser "a atual" se a semana virar.
    if (r !== 'falha' && !r.semana.temProxima) semana.current = null;
    const avisar = esperado.current;
    esperado.current = false;
    setTela((antes) => (r === 'falha' && !avisar && typeof antes === 'object' ? antes : r));
  };
  const pedir = (qual: string | null) => {
    esperado.current = true;
    void buscar(qual);
  };
  useEffect(() => {
    pedir(null);
    const parar = aoResponder((mudou) => {
      if (mudou) void buscar(semana.current);
    });
    return () => {
      parar();
      pedido.current++;
    };
  }, []);
  // Como a barra: outra aba pode ter registrado um bloco, ou o dia virou. Se falhar, ficam os números de antes.
  useRelogio(() => void buscar(semana.current));

  return (
    <main className="wrap">
      <button type="button" className="link" onClick={aoVoltar}>
        Voltar à tela inicial
      </button>
      <h1 style={{ marginTop: 8 }}>Minhas entregas</h1>
      {tela === 'abrindo' ? (
        <p className="muted" role="status">
          Abrindo suas entregas…
        </p>
      ) : tela === 'falha' ? (
        <div role="alert">
          <p>Não consegui abrir suas entregas. Confira se o app ainda está rodando e tente de novo.</p>
          <button
            type="button"
            className="btn pri"
            onClick={() => {
              setTela('abrindo');
              pedir(semana.current);
            }}
          >
            Tentar de novo
          </button>
        </div>
      ) : (
        <Conteudo d={tela} aoTrocar={pedir} />
      )}
    </main>
  );
}

function Conteudo({ d, aoTrocar }: { d: Dados; aoTrocar(semana: string): void }) {
  const fechados = d.materias.reduce((n, m) => n + m.fechados, 0);
  const topicos = d.materias.reduce((n, m) => n + m.total, 0);
  const acerto = textoAcerto(d.total, 'questão nova', 'questões novas');
  const { dias } = d.semana;
  const inicio = dias[0].dia;
  const separado = textoAtivoPassivo(d.semana);
  const titulo = useRef<HTMLHeadingElement>(null);
  const anterior = useRef(inicio);
  // Na ponta, o botão acionado some e levaria o foco junto: ele passa ao título da semana.
  useEffect(() => {
    if (anterior.current !== inicio && document.activeElement === document.body) titulo.current?.focus();
    anterior.current = inicio;
  }, [inicio]);
  return (
    <>
      <section className="panel entregas" aria-label="Entregas">
        <ul className="totais num">
          <li>
            <strong>{plural(d.blocos, 'bloco concluído', 'blocos concluídos')}</strong>
          </li>
          <li>
            <strong>
              {fechados} de {plural(topicos, 'tópico fechado', 'tópicos fechados')}
            </strong>
          </li>
          <li>{acerto ? <strong>Acerto limpo: {acerto}</strong> : `${SEM_QUESTOES}. Conclua um bloco para ver seu acerto limpo.`}</li>
        </ul>
        <ul aria-label="Por matéria">
          {d.materias.map((m) => (
            <li key={m.id}>
              <strong>{m.nome}</strong>
              <span className="num">
                {m.fechados} de {plural(m.total, 'tópico', 'tópicos')}
              </span>
              {textoAcerto(m) ? <span className="num">{textoAcerto(m)}</span> : <span className="muted">{SEM_QUESTOES}</span>}
            </li>
          ))}
          {d.retirados.novas > 0 && (
            <li>
              <span>Itens retirados do edital</span>
              <span />
              <span className="num">{textoAcerto(d.retirados)}</span>
            </li>
          )}
        </ul>
      </section>
      <section className="entregas small muted" aria-labelledby="t-semana">
        <div aria-live="polite">
          <h2 id="t-semana" className="small" ref={titulo} tabIndex={-1}>
            {textoSemana(inicio)}
          </h2>
          <p className="num">
            Feitas {textoFeito(d.semana)}
            {d.semana.previsto ? ' previstas' : ''}
          </p>
          {separado && <p className="num">{separado}</p>}
        </div>
        <div className="acoes">
          {d.semana.temAnterior ? (
            <button type="button" className="link" onClick={() => aoTrocar(somarDias(inicio, -7))}>
              Semana anterior
            </button>
          ) : (
            // Guarda o lugar: o segundo clique de um clique duplo não cai em "Próxima semana".
            d.semana.temProxima && (
              <span className="link" aria-hidden="true" style={{ visibility: 'hidden' }}>
                Semana anterior
              </span>
            )
          )}
          {d.semana.temProxima && (
            <button type="button" className="link" onClick={() => aoTrocar(somarDias(inicio, 7))}>
              Próxima semana
            </button>
          )}
        </div>
        <ul aria-label="Por dia">
          {dias.map((h, i) => (
            <li key={h.dia}>
              <span>{maiuscula(NOME_DIA[ORDEM_SEMANA[i]])}</span>
              <span className="num">{textoFeito(h)}</span>
              <span className="num">{textoAtivoPassivo(h)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
