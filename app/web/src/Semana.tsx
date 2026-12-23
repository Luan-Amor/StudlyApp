import {
  CURTO_DIA,
  DIAS_UTEIS,
  diasSemSono,
  duracao,
  hm,
  minutos,
  minutosLivres,
  NOME_DIA,
  NOME_TIPO,
  ORDEM_SEMANA,
  rotuloFaixa,
  segmentos,
  terminaNoDiaSeguinte,
  textoFaltaSono,
  TIPOS,
  type Faixa,
  type Tipo,
} from '../../shared/cadastro.ts';
import type { Ctx } from './ctx.ts';
import { Limites } from './Limites.tsx';

export interface FormFaixa {
  tipo: Tipo;
  /** dia_semana marcados. */
  dias: number[];
  inicio: string;
  fim: string;
  /** Chave da faixa em alteração, ou nulo para nova. */
  editando: string | null;
  erros: string[];
  /** Faixas existentes em conflito (destacadas). */
  ruins: string[];
  /** Faixas recusadas, desenhadas por cima com borda tracejada. */
  fantasmas: Faixa[];
}

export const formVazio = (tipo: Tipo = 'trabalho'): FormFaixa => ({
  tipo,
  dias: [],
  inicio: '',
  fim: '',
  editando: null,
  erros: [],
  ruins: [],
  fantasmas: [],
});

/** O formulário tem início e fim preenchidos (Concluir e Salvar tentam gravá-lo primeiro). */
export const temHorario = (f: FormFaixa): boolean => !!f.inicio && !!f.fim;

const ALTURA = 480;
const px = (min: number) => (min / 1440) * ALTURA;

interface Props {
  ctx: Ctx;
  form: FormFaixa;
  setForm(fn: (f: FormFaixa) => FormFaixa): void;
  adicionar(): void;
  excluirFaixa(): void;
  selecionar(chave: string): void;
}

export function Semana({ ctx, form, setForm, adicionar, excluirFaixa, selecionar }: Props) {
  const semana = ctx.dados.semana;
  const ini = minutos(form.inicio);
  const fim = minutos(form.fim);
  const vira = ini !== null && fim !== null && terminaNoDiaSeguinte(ini, fim) ? `Termina às ${form.fim} do dia seguinte.` : '';
  const semSono = diasSemSono(semana);
  const enter = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    adicionar();
  };

  return (
    <>
      {ctx.modo === 'onboarding' && <h1>Como é a sua semana?</h1>}
      <p className="muted">Marque os horários de trabalho, curso e sono. O que sobra é o seu tempo livre para estudar.</p>
      <div className="sem">
        <section className="panel form" aria-label="Faixa de horário">
          <h2 style={{ marginBottom: 14 }}>{form.editando ? 'Alterar faixa' : 'Nova faixa'}</h2>
          <fieldset>
            <legend>O que é</legend>
            <div className="chips">
              {TIPOS.map((t) => (
                <label key={t}>
                  <input
                    type="radio"
                    name="tipo"
                    value={t}
                    checked={form.tipo === t}
                    onChange={() => setForm((f) => ({ ...f, tipo: t }))}
                  />
                  {NOME_TIPO[t]}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Em quais dias</legend>
            <div className="chips">
              {ORDEM_SEMANA.map((d) => (
                <label key={d}>
                  <input
                    type="checkbox"
                    name="dia"
                    value={d}
                    aria-label={NOME_DIA[d]}
                    checked={form.dias.includes(d)}
                    onChange={(e) => {
                      const v = e.target.checked;
                      setForm((f) => ({ ...f, dias: v ? [...f.dias, d] : f.dias.filter((x) => x !== d) }));
                    }}
                  />
                  {CURTO_DIA[d]}
                </label>
              ))}
            </div>
            <button type="button" className="link small" onClick={() => setForm((f) => ({ ...f, dias: [...DIAS_UTEIS] }))}>
              Segunda a sexta
            </button>{' '}
            <button type="button" className="link small" onClick={() => setForm((f) => ({ ...f, dias: [...ORDEM_SEMANA] }))}>
              Todos os dias
            </button>
          </fieldset>
          <div className="times">
            <label>
              Das
              <input
                type="time"
                id="f-inicio"
                value={form.inicio}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((f) => ({ ...f, inicio: v }));
                }}
                onKeyDown={enter}
              />
            </label>
            <label>
              Até
              <input
                type="time"
                id="f-fim"
                value={form.fim}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm((f) => ({ ...f, fim: v }));
                }}
                onKeyDown={enter}
              />
            </label>
          </div>
          <p className="small muted" id="vira" style={{ margin: '6px 0 0' }}>
            {vira}
          </p>
          <div role="alert" id="erros-faixa">
            {form.erros.map((e, i) => (
              <p key={i} className="err" style={{ margin: '12px 0 0' }}>
                {e}
              </p>
            ))}
          </div>
          <div className="foot" style={{ marginTop: 16 }}>
            <button type="button" className="btn" onClick={adicionar}>
              {form.editando ? 'Alterar faixa' : 'Adicionar faixa'}
            </button>
            {form.editando && (
              <button type="button" className="btn" onClick={excluirFaixa}>
                Excluir faixa
              </button>
            )}
            {(form.editando || form.erros.length > 0) && (
              <button type="button" className="link" onClick={() => setForm((f) => formVazio(f.tipo))}>
                Cancelar
              </button>
            )}
          </div>
        </section>

        <section className="panel gridw" aria-label="Sua semana">
          <div className="grid">
            <div />
            {ORDEM_SEMANA.map((d) => (
              <div className="dh" key={d}>
                {CURTO_DIA[d]}
                <span data-testid={`livre-${d}`}>{semana.length ? `${duracao(minutosLivres(semana, d))} livres` : '–'}</span>
              </div>
            ))}
            <div className="hrs" aria-hidden="true">
              {[4, 8, 12, 16, 20].map((h) => (
                <span key={h} style={{ top: px(h * 60) }}>
                  {h}h
                </span>
              ))}
            </div>
            {ORDEM_SEMANA.map((d) => (
              <div className="col" key={d}>
                {semana.flatMap((b) =>
                  segmentos(b)
                    .filter((s) => s.dia === d)
                    .map((s, i) => (
                      <button
                        type="button"
                        key={`${b.chave}-${i}`}
                        className={`band ${b.tipo} ${form.ruins.includes(b.chave) ? 'bad' : ''} ${form.editando === b.chave ? 'cur' : ''}`}
                        style={{ top: px(s.de), height: Math.max(16, px(s.ate - s.de)) }}
                        aria-label={`${rotuloFaixa(b)}${form.ruins.includes(b.chave) ? ' (em conflito)' : ''}. Alterar`}
                        onClick={() => selecionar(b.chave)}
                      >
                        {NOME_TIPO[b.tipo]}
                        <br />
                        {hm(b.inicio)}–{hm(b.fim)}
                      </button>
                    )),
                )}
                {form.fantasmas.flatMap((b, j) =>
                  segmentos(b)
                    .filter((s) => s.dia === d)
                    .map((s, i) => (
                      <div
                        key={`g${j}-${i}`}
                        className="band ghost"
                        style={{ top: px(s.de), height: Math.max(16, px(s.ate - s.de)) }}
                      >
                        {hm(b.inicio)}–{hm(b.fim)}
                      </div>
                    )),
                )}
              </div>
            ))}
          </div>
          {semana.length ? (
            semSono.length ? (
              <p className="note">{textoFaltaSono(semSono)}</p>
            ) : null
          ) : (
            <p className="muted" style={{ margin: '14px 0 0' }}>
              Nenhuma faixa ainda. Uma boa primeira: sono, todos os dias.
            </p>
          )}
        </section>
      </div>
      <Limites ctx={ctx} />
    </>
  );
}
