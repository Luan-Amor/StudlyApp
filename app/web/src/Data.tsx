import { dataErro, dataPorExtenso } from '../../shared/cadastro.ts';
import type { Ctx } from './ctx.ts';

export function Data({ ctx }: { ctx: Ctx }) {
  const { dados, hoje, editar } = ctx;
  const erro = dataErro(dados.prova || null, hoje);
  // Na edição, uma data salva que já passou aparece recusada logo ao abrir a aba.
  const mostra = !!erro && (ctx.tocados.has('data') || ctx.mostrarErros || (ctx.modo === 'edicao' && !!dados.prova));
  return (
    <>
      {ctx.modo === 'onboarding' && <h1>Quando é a prova?</h1>}
      <p className="muted">Ainda sem data marcada? Use uma estimativa. Você pode corrigir quando sair a oficial.</p>
      <div className="panel datebox">
        <label htmlFor="data">Data da prova</label>
        <input
          type="date"
          id="data"
          value={dados.prova}
          aria-invalid={mostra}
          aria-describedby="e-data"
          onChange={(e) => {
            const v = e.target.value;
            // O campo de data só muda quando a data está completa; Tab anda entre dia, mês e ano
            // sem sair do campo. Uma data válida já é gravada aqui; uma recusada nunca é
            // (a última data válida continua salva).
            const valida = !dataErro(v || null, hoje);
            editar((d) => {
              d.prova = v;
              if (valida) d.provaValida = v;
            });
            if (valida) ctx.gravar('prova');
          }}
          onBlur={() => ctx.tocar('data')}
        />
        <div className="err" id="e-data" style={{ marginTop: 6 }}>
          {mostra ? erro : ''}
        </div>
        <p className="big" id="falta" aria-live="polite">
          {erro ? '' : dataPorExtenso(dados.prova, hoje)}
        </p>
      </div>
    </>
  );
}
