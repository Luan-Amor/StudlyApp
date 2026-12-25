import { useEffect, useRef, type ReactNode } from 'react';

export const NOMES_ABA = ['Edital', 'Data da prova', 'Semana-tipo'];
const SALVAR = ['Salvar edital', 'Salvar data da prova', 'Salvar semana-tipo'];

interface Props {
  aba: number;
  /** Abas com alteração não salva. */
  pendentes: boolean[];
  msg: string;
  aoAba(i: number): void;
  aoVoltar(): void;
  aoSalvar(): void;
  aoDescartar(): void;
  sairAberto: boolean;
  aoFicar(): void;
  aoSair(): void;
  /** Avisos (falha ao salvar, lista de erros, desfazer) e o corpo da aba. */
  children: ReactNode;
}

/** "Seu cadastro": as três partes em abas, cada uma salva sozinha. */
export function SeuCadastro(p: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (p.sairAberto && !d.open) d.showModal();
    if (!p.sairAberto && d.open) d.close();
  }, [p.sairAberto]);

  return (
    <main className="wrap">
      <button type="button" className="link" onClick={p.aoVoltar}>
        Voltar à tela inicial
      </button>
      <h1 style={{ marginTop: 8 }}>Seu cadastro</h1>
      <div className="tabs" role="tablist" aria-label="Partes do cadastro">
        {NOMES_ABA.map((n, i) => (
          <button
            key={n}
            type="button"
            role="tab"
            id={`aba-${i}`}
            aria-selected={p.aba === i}
            aria-controls="painel-aba"
            onClick={() => p.aoAba(i)}
          >
            {n}
            {p.pendentes[i] ? ' (não salvo)' : ''}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="painel-aba" aria-labelledby={`aba-${p.aba}`}>
        {p.children}
      </div>
      <div className="foot">
        <span className="small" role="status">
          {p.msg || (p.pendentes[p.aba] ? 'Alterações ainda não salvas.' : '')}
        </span>
        <span className="sp" />
        <button type="button" className="btn" onClick={p.aoDescartar}>
          Descartar alterações
        </button>
        <button type="button" className="btn pri" id="salvar-aba" onClick={p.aoSalvar}>
          {SALVAR[p.aba]}
        </button>
      </div>
      <dialog
        ref={dlg}
        aria-labelledby="sair-titulo"
        onCancel={(e) => {
          e.preventDefault();
          p.aoFicar();
        }}
      >
        <h2 id="sair-titulo">Sair sem salvar?</h2>
        <p style={{ marginTop: 8 }}>As alterações que você fez no cadastro ainda não foram salvas.</p>
        <div className="foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn pri" autoFocus onClick={p.aoFicar}>
            Continuar editando
          </button>
          <button type="button" className="btn" onClick={p.aoSair}>
            Sair sem salvar
          </button>
        </div>
      </dialog>
    </main>
  );
}
