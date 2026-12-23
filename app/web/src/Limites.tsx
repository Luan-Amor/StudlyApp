import { limiteErro, limiteMinutos, NOME_DIA, ORDEM_SEMANA, tempo } from '../../shared/cadastro.ts';
import type { Ctx } from './ctx.ts';

/** Limite de estudo de cada dia: no passo e na aba Semana-tipo, e em "Meu ciclo" quando faltam. */
export function Limites({ ctx }: { ctx: Ctx }) {
  return (
    <section className="panel limites" aria-labelledby="t-limites">
      <h2 id="t-limites">Quanto você quer estudar por dia?</h2>
      <p className="small muted">
        Em horas, como 4, 1,5 ou 1h30; em minutos, 40 min. Escreva 0 no dia sem estudo. Se o tempo livre do dia for menor que o
        limite, vale o tempo livre.
      </p>
      <div className="lims">
        {ORDEM_SEMANA.map((d) => {
          const id = `limite-${d}`;
          const { texto } = ctx.dados.limites[d];
          const erro = limiteErro(texto);
          const mostra = !!erro && (ctx.tocados.has(id) || ctx.mostrarErros);
          const min = limiteMinutos(texto);
          return (
            <div className="lim" key={d}>
              <label htmlFor={id}>
                <span className="sr">Limite de </span>
                {NOME_DIA[d][0].toUpperCase() + NOME_DIA[d].slice(1)}
              </label>
              <input
                type="text"
                id={id}
                autoComplete="off"
                value={texto}
                aria-invalid={mostra}
                aria-describedby={`e-${id}`}
                onChange={(e) => {
                  const v = e.target.value;
                  ctx.editar((x) => {
                    x.limites[d].texto = v;
                  });
                }}
                onBlur={(e) => {
                  const v = e.currentTarget.value;
                  ctx.tocar(id);
                  if (limiteErro(v)) return; // o último limite válido continua salvo
                  ctx.editar((x) => {
                    x.limites[d].min = limiteMinutos(v);
                  });
                  ctx.gravar('semana');
                }}
              />
              <span id={`e-${id}`} className={erro ? 'err' : 'small muted'}>
                {erro ? (mostra ? erro : '') : min ? tempo(min) : 'sem estudo'}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
