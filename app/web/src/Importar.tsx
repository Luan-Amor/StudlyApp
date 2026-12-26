import { useId, useLayoutEffect, useRef, useState } from 'react';
import { lerEdital, LIMITE_CARACTERES } from '../../shared/importar.ts';
import { copia, novaChave, type Dados, type MateriaT } from './api.ts';
import { BarraDesfazer } from './BarraDesfazer.tsx';
import type { Ctx } from './ctx.ts';
import { Edital } from './Edital.tsx';
import { conteudo, devolverItem, guardarItem, materiasComNome, semPeso, textoContagem, tirarItem, voltaParaVazio, type Excluido } from './itens.ts';
import { useTocados } from './tocados.ts';

const VAZIO = 'Cole o texto antes de continuar.';
const SEM_MATERIA =
  'Não encontrei nenhuma matéria neste texto. Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos, como “LÍNGUA PORTUGUESA” ou “Língua Portuguesa:”. Ajuste o texto ou cole outro trecho.';
const numero = (n: number) => n.toLocaleString('pt-BR');
const grandeDemais = (n: number) =>
  `O texto tem ${numero(n)} caracteres, e o limite é ${numero(LIMITE_CARACTERES)}. Cole só o conteúdo programático do seu cargo.`;

/** "A", "A e B", "A, B e C". */
const lista = (nomes: string[]): string =>
  nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`;

/** O que o app fez ao montar a lista. Não muda com as correções (D217). */
interface Montagem {
  /** A lista como foi montada, para saber se há correção. */
  conteudo: string;
  base: string[];
  mesmoNome: boolean;
  fora: string[];
}

interface Props {
  modo: Ctx['modo'];
  hoje: string;
  /** O texto do campo fica com quem abre a importação: cancelar não o perde. */
  texto: string;
  setTexto(v: string): void;
  focar(id: string): void;
  aoCancelar(): void;
  aoUsar(edital: MateriaT[]): void;
}

/** Colar o texto, conferir a lista numa cópia em memória e usá-la. Nada aqui grava nem pede nada ao servidor. */
export function Importar({ modo, hoje, texto, setTexto, focar, aoCancelar, aoUsar }: Props) {
  const [recusa, setRecusa] = useState('');
  const [montagem, setMontagem] = useState<Montagem | null>(null);
  const [edital, setEdital] = useState<MateriaT[]>([]);
  const editalRef = useRef<MateriaT[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [desfazer, setDesfazer] = useState<Excluido | null>(null);
  const [usouVazia, setUsouVazia] = useState(false);
  const [pergunta, setPergunta] = useState<'cancelar' | 'voltar' | null>(null);
  const { tocados, tocar, aposClique, concluir, limpar } = useTocados();

  const trocar = (novo: MateriaT[]) => {
    editalRef.current = novo;
    setEdital(novo);
  };

  const recusar = (motivo: string) => {
    setRecusa(motivo);
    focar('imp-texto');
  };

  const montar = () => {
    if (!texto.trim()) return recusar(VAZIO);
    if (texto.length > LIMITE_CARACTERES) return recusar(grandeDemais(texto.length));
    const lido = lerEdital(texto);
    if (!lido.materias.length) return recusar(SEM_MATERIA);
    const novo = lido.materias.map(
      (m): MateriaT => ({
        chave: novaChave(),
        nome: m.nome,
        pesoTexto: '',
        peso: null,
        faixaBase: m.faixaBase,
        assuntos: m.assuntos.map((a) => ({
          chave: novaChave(),
          nome: a.nome,
          topicos: a.topicos.map((t) => ({ chave: novaChave(), nome: t })),
        })),
      }),
    );
    trocar(novo);
    setMontagem({
      conteudo: conteudo(novo),
      base: lido.materias.filter((m) => m.faixaBase).map((m) => m.nome),
      mesmoNome: lido.materias.some((m) => m.mesmoNome),
      fora: lido.fora,
    });
    setRecusa('');
    setSel(novo[0].chave);
    setDesfazer(null);
    setUsouVazia(false);
    limpar();
    focar('imp-titulo');
  };

  const editar = (fn: (d: Dados) => void) => {
    const d: Dados = { edital: copia(editalRef.current), prova: '', provaValida: null, semana: [], limites: [] };
    fn(d);
    trocar(d.edital);
  };

  const excluir = (chave: string) => {
    concluir();
    const r = guardarItem(editalRef.current, chave);
    if (!r) return focar('add-materia'); // era o item vazio que esperava o clique para sair
    editar((d) => tirarItem(d.edital, chave));
    if (r.excluido) setDesfazer(r.excluido);
    focar(r.excluido ? 'desfazer' : 'add-materia');
  };

  const acionarDesfazer = () => {
    if (!desfazer) return;
    // O item de cima, vazio e sem nome, pode estar esperando o clique para sair: aí ele recebe o filho de volta e fica.
    if (!voltaParaVazio(editalRef.current, desfazer)) concluir();
    setDesfazer(null);
    editar((d) => void devolverItem(d.edital, desfazer));
    concluir();
    focar('add-materia');
  };

  const voltarAoTexto = () => {
    setPergunta(null);
    setMontagem(null);
    limpar();
    trocar([]);
    focar('imp-texto');
  };

  const corrigiu = () => !!montagem && conteudo(editalRef.current) !== montagem.conteudo;
  const sair = (para: 'cancelar' | 'voltar') => {
    concluir();
    if (corrigiu()) setPergunta(para);
    else if (para === 'cancelar') aoCancelar();
    else voltarAoTexto();
  };
  const ficar = (botao: string) => {
    setPergunta(null);
    focar(botao);
  };

  const usar = () => {
    concluir();
    if (!materiasComNome(editalRef.current).length) {
      setUsouVazia(true);
      focar('add-materia');
      return;
    }
    aoUsar(editalRef.current);
  };

  const faltam = semPeso(edital).length;
  const ctx: Ctx = {
    modo,
    dados: { edital, prova: '', provaValida: null, semana: [], limites: [] },
    hoje,
    editar,
    gravar: () => {},
    focar,
    mostrarErros: false,
    tocados,
    tocar,
    aposClique,
  };

  return (
    <main className="wrap importar">
      <h1 id="imp-titulo" tabIndex={-1}>
        {montagem ? 'Confira o edital' : 'Cole o texto do edital'}
      </h1>
      {/* A região existe desde a primeira etapa, para o leitor de tela anunciar o resumo quando ele chega. */}
      <p role="status" id="imp-resumo">
        {montagem ? `Encontrei ${textoContagem(edital)}. Confira e corrija o que for preciso.` : ''}
      </p>

      {!montagem ? (
        <>
          <p className="muted">
            Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Nada é salvo ainda.
          </p>
          <label htmlFor="imp-texto">Conteúdo programático</label>
          <textarea
            id="imp-texto"
            rows={14}
            value={texto}
            spellCheck={false}
            aria-invalid={!!recusa}
            aria-describedby="imp-recusa imp-ajuda"
            onChange={(e) => {
              setTexto(e.target.value);
              setRecusa('');
            }}
          />
          <p className="err" id="imp-recusa" role="alert">
            {recusa}
          </p>
          <p className="muted small" id="imp-ajuda">
            Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos.
          </p>
          <div className="foot">
            <button type="button" className="btn pri" onClick={montar}>
              Montar a lista
            </button>
            <button type="button" className="btn" onClick={() => sair('cancelar')}>
              Cancelar
            </button>
          </div>
        </>
      ) : (
        <>
          {montagem.base.length > 0 && <p>Já marquei Base em {lista(montagem.base)}. Mude se quiser.</p>}
          {montagem.mesmoNome && <p>Onde o edital não subdivide a matéria, cada assunto entrou também como tópico.</p>}
          {usouVazia && !materiasComNome(edital).length && (
            <div className="gaps" role="alert">
              A lista está vazia. Adicione uma matéria ou volte ao texto.
            </div>
          )}
          {desfazer && <BarraDesfazer msg={desfazer.msg} aoDesfazer={acionarDesfazer} />}
          <Edital ctx={ctx} sel={sel} setSel={setSel} excluir={excluir} semAbertura />
          {montagem.fora.length > 0 && <Fora linhas={montagem.fora} />}
          {faltam > 0 && (
            <p className="note">
              Falta o peso de {faltam === 1 ? '1 matéria' : `${faltam} matérias`}. Dá para informar agora ou depois de usar este edital.
            </p>
          )}
          <div className="foot">
            <button type="button" className="btn pri" onClick={usar}>
              Usar este edital
            </button>
            <span className="muted small">
              {modo === 'onboarding' ? 'Ao usar, o edital fica salvo.' : 'Para gravar, use depois “Salvar edital”.'}
            </span>
            <span className="sp" />
            <button type="button" className="btn" id="imp-voltar" onClick={() => sair('voltar')}>
              Voltar ao texto
            </button>
            <button type="button" className="btn" id="imp-cancelar" onClick={() => sair('cancelar')}>
              Cancelar
            </button>
          </div>
        </>
      )}

      <Confirmacao
        aberta={pergunta === 'cancelar'}
        titulo="Cancelar a importação?"
        texto="As correções que você fez nesta lista serão descartadas. O edital do cadastro continua como estava."
        acao="Cancelar importação"
        aoFicar={() => ficar('imp-cancelar')}
        aoConfirmar={aoCancelar}
      />
      <Confirmacao
        aberta={pergunta === 'voltar'}
        titulo="Voltar ao texto?"
        texto="As correções que você fez nesta lista serão descartadas. O texto continua no campo."
        acao="Voltar ao texto"
        aoFicar={() => ficar('imp-voltar')}
        aoConfirmar={voltarAoTexto}
      />
    </main>
  );
}

/** As linhas que não foram para a lista. São desenhadas só ao abrir: podem ser milhares. */
function Fora({ linhas }: { linhas: string[] }) {
  const [aberto, setAberto] = useState(false);
  return (
    <details className="panel fora" onToggle={(e) => setAberto(e.currentTarget.open)}>
      <summary>Partes do texto que ficaram de fora ({linhas.length})</summary>
      {aberto && (
        <ul>
          {linhas.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
    </details>
  );
}

interface ConfirmacaoProps {
  aberta: boolean;
  titulo: string;
  texto: string;
  /** Texto do botão que descarta as correções. */
  acao: string;
  aoFicar(): void;
  aoConfirmar(): void;
}

function Confirmacao({ aberta, titulo, texto, acao, aoFicar, aoConfirmar }: ConfirmacaoProps) {
  const dlg = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Antes de pintar, e antes de o App pôr o foco: com o diálogo aberto, o resto da página não recebe foco.
  useLayoutEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);
  return (
    <dialog
      ref={dlg}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        aoFicar();
      }}
      // O navegador fecha sozinho num segundo Esc seguido.
      onClose={() => aberta && aoFicar()}
    >
      <h2 id={id}>{titulo}</h2>
      <p style={{ marginTop: 8 }}>{texto}</p>
      <div className="foot" style={{ marginTop: 16 }}>
        <button type="button" className="btn pri" autoFocus onClick={aoFicar}>
          Continuar conferindo
        </button>
        <button type="button" className="btn" onClick={aoConfirmar}>
          {acao}
        </button>
      </div>
    </dialog>
  );
}
