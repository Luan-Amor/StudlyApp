import type { ReactNode } from 'react';
import { diasAte, tempo } from '../../shared/cadastro.ts';
import type { BlocoCiclo, Ciclo, FaixaCiclo } from '../../shared/ciclo.ts';

export type EstadoCiclo = { t: 'abrindo' } | { t: 'falha' } | { t: 'pronto'; ciclo: Ciclo };

const NOME_FAIXA: Record<FaixaCiclo, string> = { base: 'Base', especifica: 'Específica' };

/** "Hoje, quarta-feira, 23 de dezembro". */
function tituloDia(dia: string, hoje: string): string {
  const [a, m, d] = dia.split('-').map(Number);
  const texto = new Date(a, m - 1, d, 12).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const n = diasAte(dia, hoje);
  if (n === 0) return `Hoje, ${texto}`;
  if (n === 1) return `Amanhã, ${texto}`;
  return texto[0].toUpperCase() + texto.slice(1);
}

/** Total do dia por faixa: "Base 1 h 12 min · Específicas 2 h 48 min". */
function totais(blocos: BlocoCiclo[]): string {
  const soma = (f: FaixaCiclo) => blocos.filter((b) => b.faixa === f).reduce((n, b) => n + b.duracao, 0);
  return (
    [
      ['Base', soma('base')],
      ['Específicas', soma('especifica')],
    ] as const
  )
    .filter(([, min]) => min > 0)
    .map(([nome, min]) => `${nome} ${tempo(min)}`)
    .join(' · ');
}

interface Props {
  estado: EstadoCiclo;
  hoje: string;
  aoVoltar(): void;
  aoTentar(): void;
  aoSalvar(): void;
  /** Avisos e campos de limite, para o cadastro concluído antes de eles existirem. */
  limites: ReactNode;
  /** Avisos e campo de data, para quando a data da prova já passou. */
  data: ReactNode;
}

/** "Meu ciclo": os blocos pendentes em sequência, por dia. */
export function MeuCiclo({ estado, hoje, aoVoltar, aoTentar, aoSalvar, limites, data }: Props) {
  return (
    <main className="wrap">
      <button type="button" className="link" onClick={aoVoltar}>
        Voltar à tela inicial
      </button>
      <h1 style={{ marginTop: 8 }}>Meu ciclo</h1>
      {estado.t === 'abrindo' && (
        <p className="muted" role="status">
          Abrindo seu ciclo…
        </p>
      )}
      {estado.t === 'falha' && (
        <div role="alert">
          <p>Não consegui abrir seu ciclo. Confira se o app ainda está rodando e tente de novo.</p>
          <button type="button" className="btn pri" onClick={aoTentar}>
            Tentar de novo
          </button>
        </div>
      )}
      {estado.t === 'pronto' &&
        (estado.ciclo.faltamLimites ? (
          <>
            <p>Para montar seu ciclo, falta dizer quanto você quer estudar em cada dia. O resto do cadastro continua como está.</p>
            {limites}
            <div className="foot">
              <span className="sp" />
              <button type="button" className="btn pri" onClick={aoSalvar}>
                Salvar limites
              </button>
            </div>
          </>
        ) : estado.ciclo.provaPassada ? (
          <>
            <p>A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou.</p>
            {data}
            <div className="foot">
              <span className="sp" />
              <button type="button" className="btn pri" onClick={aoSalvar}>
                Salvar data
              </button>
            </div>
          </>
        ) : (
          <Blocos ciclo={estado.ciclo} hoje={hoje} />
        ))}
    </main>
  );
}

function Blocos({ ciclo, hoje }: { ciclo: Ciclo; hoje: string }) {
  const dias = [...Map.groupBy(ciclo.blocos, (b) => b.dia)];
  return (
    <>
      {ciclo.especificasNaoCabem && (
        <p className="note">
          As matérias específicas não couberam em nenhum dia: o ciclo ficou só com a base. Aumente o limite de estudo de algum dia em
          “Editar cadastro”, na aba Semana-tipo.
        </p>
      )}
      {!dias.length && (
        <p className="muted">
          {ciclo.nadaAteProva
            ? 'Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”.'
            : 'Nenhum bloco pendente.'}
        </p>
      )}
      {dias.map(([dia, blocos]) => (
        <section className="panel dia" key={dia} aria-labelledby={`dia-${dia}`}>
          <div className="topo">
            <h2 id={`dia-${dia}`}>{tituloDia(dia, hoje)}</h2>
            <span className="small muted num">{totais(blocos)}</span>
          </div>
          <ol className="blocos">
            {blocos.map((b) => (
              <li key={b.id}>
                <span className="small muted">{NOME_FAIXA[b.faixa]}</span>
                <span>
                  <strong>{b.materia}</strong>
                  <br />
                  {b.assunto ?? 'Assunto retirado do edital'}
                </span>
                <span className="num">
                  {tempo(b.duracao)} · {b.questoes} questões
                  {b.leitura > 0 && (
                    <>
                      <br />
                      <span className="small muted">Comece com {b.leitura} min de leitura ou resumo</span>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
