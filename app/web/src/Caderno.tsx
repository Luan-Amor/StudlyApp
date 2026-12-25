import { useState } from 'react';
import { plural } from '../../shared/cadastro.ts';
import { textoData, type Caderno as Dados } from '../../shared/caderno.ts';
import { api } from './api.ts';
import { useConsulta } from './consulta.ts';

const ABAS: { lista: 'aFazer' | 'proximas' | 'encerradas'; nome: string; vazia: string }[] = [
  { lista: 'aFazer', nome: 'A fazer', vazia: 'Nenhuma revisão para hoje.' },
  {
    lista: 'proximas',
    nome: 'Próximas',
    vazia: 'Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo.',
  },
  {
    lista: 'encerradas',
    nome: 'Encerradas',
    vazia: 'Nenhum assunto saiu do caderno ainda. Ele sai depois da revisão de 30 dias com 70% ou mais de acerto limpo.',
  },
];

/** "Caderno de erros": os assuntos com revisão a fazer, marcada ou encerrada. */
export function Caderno({ aoVoltar }: { aoVoltar(): void }) {
  const { dados, tentar } = useConsulta(api.caderno);
  return (
    <main className="wrap">
      <button type="button" className="link" onClick={aoVoltar}>
        Voltar à tela inicial
      </button>
      <h1 style={{ marginTop: 8 }}>Caderno de erros</h1>
      {dados === 'abrindo' ? (
        <p className="muted" role="status">
          Abrindo seu caderno…
        </p>
      ) : dados === 'falha' ? (
        <div role="alert">
          <p>Não consegui abrir seu caderno. Confira se o app ainda está rodando e tente de novo.</p>
          <button type="button" className="btn pri" onClick={tentar}>
            Tentar de novo
          </button>
        </div>
      ) : (
        <Conteudo d={dados} />
      )}
    </main>
  );
}

function Conteudo({ d }: { d: Dados }) {
  const [aba, setAba] = useState(0);
  const { lista, nome, vazia } = ABAS[aba];
  return (
    <>
      <div className="tabs" role="tablist" aria-label="Revisões">
        {ABAS.map((a, i) => (
          <button
            key={a.lista}
            type="button"
            role="tab"
            id={`caderno-${i}`}
            aria-selected={aba === i}
            aria-controls="painel-caderno"
            onClick={() => setAba(i)}
          >
            {a.nome} ({d[a.lista].length})
          </button>
        ))}
      </div>
      <div role="tabpanel" id="painel-caderno" aria-labelledby={`caderno-${aba}`}>
        {d[lista].length ? (
          <section className="panel entregas">
            <ul aria-label={nome}>
              {d[lista].map((i) => {
                const data = textoData(i, d.hoje);
                return (
                  <li key={i.assuntoId}>
                    <span>
                      <strong>{i.assunto}</strong>
                      <br />
                      <span className="small muted">{i.materia}</span>
                    </span>
                    <span className="num">Revisão de {plural(i.degrau ?? 30, 'dia', 'dias')}</span>
                    <span className="num">{i.degrau !== null && i.data < d.hoje ? <strong>{data}</strong> : data}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <p className="muted">{vazia}</p>
        )}
      </div>
    </>
  );
}
