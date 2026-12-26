import { useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import type { BlocoProximo, PlanoBloco, TopicoBloco } from '../../shared/proximo.ts';
import {
  CAMPOS,
  conferir,
  tempoPronto,
  textoConta,
  TOPICO_SAIU,
  type Campo,
  type Comeco,
  type ErrosRegistro,
  type PedidoRegistro,
  type ValoresGravados,
} from '../../shared/registro.ts';

// O que sobrevive à recarga --------------------------------------------------
// Fica em sessionStorage, que é de uma aba só. Sem ele, o app funciona sem guardar.

/** O bloco a que o rascunho ou o pedido pertence. A hora vai junto: o id de um bloco apagado pode voltar em outro. */
export interface DoBloco {
  id: number;
  iniciadoEm: string | null;
}
type CampoTexto = 'refeitas' | 'refeitasCertas' | 'feitas' | 'certas' | 'chute' | 'consulta';
export interface Rascunho extends DoBloco, Record<CampoTexto, string> {
  aberto: boolean;
  /** Nulo enquanto segue o relógio, ou o cronômetro. */
  tempo: string | null;
  /**
   * Só com cronômetro: o tempo está fixo sem o usuário ter mexido nele, então continua a ser o contado.
   * `envio`: o do primeiro envio, que falhou, até uma pausa ser devolvida, o contado ficar menor ou "Voltar" (D102).
   * `correcao`: o gravado, até o cronômetro voltar a contar.
   */
  fixo?: 'envio' | 'correcao';
  /** Com `correcao`: a parada a que o tempo gravado pertence. Outra parada é de outra aba, que contou mais. */
  paradoEm?: string | null;
  /** Quantas pausas já tinham sido devolvidas quando o tempo ficou fixo. Outro número: "Eu estava estudando" mudou o contado. Ausente = 0. */
  devolvidas?: number;
  /** Com `envio`: a hora dele, em milissegundos. */
  enviadoEm?: number;
  comeco: Comeco;
  topico: number | null;
}
/** O último registro enviado, até o app saber se foi gravado (D30). */
export interface Enviado {
  pedido: PedidoRegistro;
  /** O plano do bloco antes do registro, para corrigir um parcial. Falta no que uma versão anterior guardou. */
  plano?: PlanoBloco;
  /** O usuário acionou "Desfazer início" depois do envio. */
  desfeito?: boolean;
}

const RASCUNHO = 'studly.registro.rascunho';
const ENVIADO = 'studly.registro.enviado';

function ler<T>(chave: string, vale: (v: any) => boolean): T | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(chave) ?? 'null');
    return v && vale(v) ? v : null;
  } catch {
    return null;
  }
}
function guardar(chave: string, valor: unknown): void {
  try {
    sessionStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Sem onde guardar: só se perde na recarga.
  }
}
/** Apaga só se o que está guardado é desse bloco. */
function apagar(chave: string, guardado: DoBloco | undefined, p: DoBloco): void {
  if (guardado?.id !== p.id || guardado.iniciadoEm !== p.iniciadoEm) return;
  try {
    sessionStorage.removeItem(chave);
  } catch {
    // Nada guardado.
  }
}

export const rascunhoVazio = (id: number, iniciadoEm: string | null): Rascunho => ({
  id,
  iniciadoEm,
  aberto: false,
  refeitas: '',
  refeitasCertas: '',
  feitas: '',
  certas: '',
  chute: '',
  consulta: '0',
  tempo: null,
  comeco: 'leitura',
  topico: null,
});
/** O formulário aberto com o que estava gravado. O tempo volta em minutos, sem seguir o relógio; o contado pelo cronômetro continua contado. */
export const rascunhoGravado = ({ id, iniciadoEm }: DoBloco, v: ValoresGravados, parada: Pick<Rascunho, 'paradoEm' | 'devolvidas'> = {}): Rascunho => ({
  id,
  iniciadoEm,
  aberto: true,
  refeitas: String(v.refeitas ?? ''),
  refeitasCertas: String(v.refeitasCertas ?? ''),
  feitas: String(v.feitas),
  certas: String(v.certas),
  chute: String(v.chute),
  consulta: String(v.consulta),
  tempo: String(v.tempo),
  ...(v.ajustado === 0 ? { fixo: 'correcao' as const, ...parada } : {}),
  comeco: v.comeco,
  topico: v.topico,
});
/** "Voltar": o tempo do envio que falhou deixa de valer, e o campo segue o cronômetro (D102). O digitado e o da correção ficam. */
export const soltarEnvio = (r: Rascunho): Rascunho => (r.fixo === 'envio' ? { ...r, tempo: null, fixo: undefined } : r);
export function lerRascunho(): Rascunho | null {
  const r = ler<Rascunho>(RASCUNHO, (v) => [v.feitas, v.certas, v.chute, v.consulta].every((x) => typeof x === 'string'));
  // Uma versão anterior guardava sem as refeitas.
  return r && { ...r, refeitas: r.refeitas ?? '', refeitasCertas: r.refeitasCertas ?? '' };
}
export const guardarRascunho = (r: Rascunho) => guardar(RASCUNHO, r);
export const apagarRascunho = (p: DoBloco) => apagar(RASCUNHO, lerRascunho() ?? undefined, p);

export const lerEnviado = () => ler<Enviado>(ENVIADO, (v) => typeof v.pedido?.id === 'number');
export const guardarEnviado = (e: Enviado) => guardar(ENVIADO, e);
export const apagarEnviado = (p: DoBloco) => apagar(ENVIADO, lerEnviado()?.pedido, p);
/** Antes de desfazer: a resposta também pode se perder. */
export function marcarDesfeito(p: DoBloco): void {
  const e = lerEnviado();
  if (e && e.pedido.id === p.id && e.pedido.iniciadoEm === p.iniciadoEm) guardarEnviado({ ...e, desfeito: true });
}

// Formulário -----------------------------------------------------------------

const idDe = (campo: Campo) => `registro-${campo}`;
/** O primeiro campo do formulário aberto. */
export const primeiroCampo = () => document.getElementById(idDe('refeitas')) ?? document.getElementById(idDe('feitas'));

const DA_REVISAO: typeof NUMEROS = [
  { campo: 'refeitas', rotulo: 'Questões refeitas', ajuda: 'As que você tinha errado e fez de novo. Não mudam o acerto limpo.' },
  { campo: 'refeitasCertas', rotulo: 'Certas nas refeitas', ajuda: 'Quantas dessas você acertou agora.' },
];
const NUMEROS: { campo: CampoTexto; rotulo: string; ajuda: string }[] = [
  { campo: 'feitas', rotulo: 'Questões feitas', ajuda: 'Só as novas.' },
  { campo: 'certas', rotulo: 'Certas', ajuda: 'Todas as que você acertou, inclusive no chute ou com consulta.' },
  { campo: 'chute', rotulo: 'Certas no chute', ajuda: 'Acertos sem certeza, marcados antes do gabarito. Contam como erro.' },
  {
    campo: 'consulta',
    rotulo: 'Certas com consulta',
    ajuda: 'Acertos olhando o material. Não entram no acerto limpo. Se foi chute e consulta, conte só em um.',
  },
];
const COMECOS: { valor: Comeco; rotulo: string }[] = [
  { valor: 'leitura', rotulo: 'Leitura (passivo)' },
  { valor: 'resumo', rotulo: 'Resumo de memória (ativo)' },
  { valor: 'direto', rotulo: 'Direto nas questões' },
];

/** O que o cronômetro diz ao campo de tempo. */
export interface TempoContado {
  minutos: number;
  /** Quando parou, pelo registro que foi corrigido, à espera de "Continuar"; nulo se já não espera. */
  paradoEm: string | null;
  /** Quantas pausas foram devolvidas. */
  devolvidas: number;
  /** Os minutos contados numa hora que já passou, com as pausas conhecidas agora. */
  naHora(hora: Date): number;
}

interface Props {
  bloco: BlocoProximo;
  topicos: TopicoBloco[];
  agora: Date;
  /** Ausente em bloco sem cronômetro. Se o bloco saiu de andamento, o último valor. */
  contado?: TempoContado;
  rascunho: Rascunho;
  enviando: boolean;
  aoMudar(r: Rascunho): void;
  /** Devolve os motivos se o servidor recusar algum campo. */
  aoSalvar(p: PedidoRegistro, botao: HTMLElement | null): Promise<ErrosRegistro | null>;
  aoVoltar(e: MouseEvent): void;
}

/** O resultado do bloco em andamento, no painel dele. */
export function Registro({ bloco, topicos, agora, contado, rascunho: r, enviando, aoMudar, aoSalvar, aoVoltar }: Props) {
  /** Campos em que o motivo já aparece: os que o usuário deixou, ou todos depois de tentar salvar. */
  const [tocados, setTocados] = useState<ReadonlySet<Campo>>(new Set());
  /** Recusa que só o servidor sabia dar; some quando o campo muda. */
  const [doServidor, setDoServidor] = useState<ErrosRegistro>({});
  const [recusas, setRecusas] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  const topicoSaiu = r.topico !== null && !topicos.some((t) => t.id === r.topico);
  /** Depois de avisar que o tópico saiu, pela tela ou pelo servidor, o campo não some debaixo do usuário quando ele escolhe outro (D43). */
  const mantemTopico = useRef(false);
  mantemTopico.current ||= topicoSaiu || doServidor.topico !== undefined;

  /** O usuário não mexeu no campo: vale o tempo do cronômetro, mesmo que fixo. */
  const semMexer = !!contado && (r.tempo === null || !!r.fixo);
  /**
   * Voltou a contar depois da correção, mesmo que outra aba já o tenha parado de novo, ou uma pausa foi devolvida.
   * Sem comparar os minutos: uma nova tentativa pode ter gravado menos que o contado, de propósito.
   */
  const contouMais =
    !!contado && (contado.paradoEm === null || (!!r.paradoEm && contado.paradoEm !== r.paradoEm) || contado.devolvidas !== (r.devolvidas ?? 0));
  /**
   * O envio falhou, e o tempo dele deixou de ser o contado: uma pausa foi devolvida, ou apareceu uma ausência. Sai sempre do
   * que está guardado, e a pausa descoberta fica no banco: depois de solto, o campo não volta a ficar fixo sozinho.
   */
  const envioSolto =
    !!contado &&
    (contado.devolvidas !== (r.devolvidas ?? 0) ||
      contado.minutos < Number(r.tempo) ||
      (r.enviadoEm !== undefined && contado.naHora(new Date(r.enviadoEm)) < Number(r.tempo)));
  const segue = r.tempo === null || (r.fixo === 'correcao' && contouMais) || (r.fixo === 'envio' && envioSolto);
  const tempo = segue ? String(contado ? contado.minutos : tempoPronto(r.iniciadoEm, bloco.duracao, agora)) : r.tempo!;
  const comeco = bloco.leitura ? r.comeco : 'direto';
  const refeitas = bloco.revisao ? { refeitas: r.refeitas, refeitasCertas: r.refeitasCertas } : {};
  const { feitas, certas, chute, consulta } = r;
  const conferido = conferir({ ...refeitas, feitas, certas, chute, consulta, tempo });
  const erros: ErrosRegistro = {
    ...doServidor,
    ...(conferido.ok ? {} : conferido.erros),
    ...(topicoSaiu ? { topico: TOPICO_SAIU } : {}),
  };
  const erroDe = (campo: Campo) => (tocados.has(campo) || campo === 'topico' ? (erros[campo] ?? '') : '');

  useLayoutEffect(() => {
    if (recusas) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [recusas]);
  const recusar = () => {
    setTocados(new Set(CAMPOS));
    setRecusas((n) => n + 1);
  };

  const mudar = (campo: Campo, parte: Partial<Rascunho>) => {
    setDoServidor(({ [campo]: _, ...resto }) => resto);
    aoMudar({ ...r, ...parte });
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (Object.keys(erros).length) return recusar();
    // O tempo mostrado fica fixo a partir do envio, mesmo que ele falhe (D29); com cronômetro, só até `envioSolto` (D102).
    // Fixo pela correção, continua assim: "Continuar" ainda o faz seguir o cronômetro (E07-REQ-19).
    const fixo = !semMexer ? undefined : r.fixo === 'correcao' && !segue ? 'correcao' : 'envio';
    // Uma nova tentativa com o campo ainda fixo mantém a hora do primeiro envio.
    const envio = contado && fixo === 'envio' && segue ? { enviadoEm: Date.now(), devolvidas: contado.devolvidas } : {};
    aoMudar({ ...r, tempo, ...(contado ? { fixo } : {}), ...envio });
    const { id, iniciadoEm, topico } = r;
    const pedido: PedidoRegistro = { id, iniciadoEm, ...refeitas, feitas, certas, chute, consulta, tempo, topico };
    if (bloco.leitura) pedido.comeco = comeco;
    if (contado) pedido.tempoContado = semMexer;
    const recusa = await aoSalvar(pedido, botao.current);
    if (!recusa) return;
    setDoServidor(recusa);
    recusar();
  };

  const campo = (nome: Campo, rotulo: string, ajuda: string, controle: (props: object) => ReactNode, extra?: ReactNode) => {
    const [id, erro] = [idDe(nome), erroDe(nome)];
    return (
      <div className="campo" key={nome}>
        <label htmlFor={id}>{rotulo}</label>
        {controle({
          id,
          'aria-invalid': !!erro,
          'aria-describedby': `e-${id} a-${id}`,
          onBlur: (e: { currentTarget: Element }) => {
            // Trocar de janela também tira o foco, mas o usuário não saiu do campo.
            if (document.activeElement !== e.currentTarget) setTocados((s) => new Set(s).add(nome));
          },
        })}
        <p id={`e-${id}`} className="err">
          {erro}
        </p>
        <p id={`a-${id}`} className="small muted">
          {ajuda}
        </p>
        {extra}
      </div>
    );
  };
  const texto = (nome: CampoTexto | 'tempo', valor: string) => (props: object) => (
    <input
      type="text"
      inputMode={nome === 'tempo' ? undefined : 'numeric'}
      autoComplete="off"
      value={valor}
      onChange={(e) => mudar(nome, { [nome]: e.target.value, ...(nome === 'tempo' ? { fixo: undefined } : {}) })}
      {...props}
    />
  );
  const conta = textoConta(bloco, comeco, r.feitas, tempo);
  // Clicar tira o foco do campo; o motivo que aparece ali empurraria o botão, e o clique se perderia.
  const segurarFoco = (e: MouseEvent) => e.preventDefault();

  return (
    <form className="registro" ref={form} noValidate aria-label="Registro do bloco" onSubmit={(e) => void salvar(e)}>
      {r.iniciadoEm === null && <p className="note">Este bloco está sem hora de início. O registro vai contar para hoje.</p>}
      {(bloco.revisao ? [...DA_REVISAO, ...NUMEROS] : NUMEROS).map((n) => campo(n.campo, n.rotulo, n.ajuda, texto(n.campo, r[n.campo])))}
      {campo(
        'tempo',
        'Tempo de estudo',
        semMexer ? 'Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado.' : 'Em minutos, como 42, ou 1h10.',
        texto('tempo', tempo),
        conta && <p className="small num">{conta}</p>,
      )}
      {bloco.leitura > 0 && (
        <fieldset>
          <legend>Como você começou?</legend>
          <div className="chips">
            {COMECOS.map((c) => (
              <label key={c.valor}>
                <input
                  type="radio"
                  name="comeco"
                  checked={comeco === c.valor}
                  onChange={() => aoMudar({ ...r, comeco: c.valor })}
                />
                {c.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {(topicos.length > 1 || mantemTopico.current) &&
        campo('topico', 'Tópico', 'Mude só se as questões foram de um tópico.', (props) => (
          <select
            value={r.topico ?? ''}
            onChange={(e) => mudar('topico', { topico: e.target.value ? Number(e.target.value) : null })}
            {...props}
          >
            <option value="">O assunto todo</option>
            {topicos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
            {topicoSaiu && <option value={r.topico!}>Tópico retirado do edital</option>}
          </select>
        ))}
      <div className="acoes">
        <button
          type="submit"
          ref={botao}
          className="btn pri"
          disabled={enviando}
          onMouseDown={segurarFoco}
          onClick={(e) => {
            // Segundo clique de um clique duplo.
            if (e.detail > 1) e.preventDefault();
          }}
        >
          Salvar registro
        </button>
        <button type="button" className="btn" disabled={enviando} onMouseDown={segurarFoco} onClick={aoVoltar}>
          Voltar
        </button>
      </div>
    </form>
  );
}
