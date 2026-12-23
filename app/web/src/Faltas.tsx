import type { Alvo } from '../../shared/cadastro.ts';

export interface ItemFalta {
  texto: string;
  /** Sem alvo: recusa do servidor sem campo associado. */
  alvo?: Alvo;
}

/** Lista "Falta isto para concluir" / "Corrija antes de salvar": cada item leva ao campo que o resolve. */
export function Faltas({ titulo, itens, aoIr }: { titulo: string; itens: ItemFalta[]; aoIr(alvo: Alvo): void }) {
  return (
    <div className="gaps" role="alert" tabIndex={-1} id="faltas">
      <h2>{titulo}</h2>
      <ul>
        {itens.map((f, i) => (
          <li key={i}>
            {f.alvo ? (
              <button type="button" className="link" onClick={() => aoIr(f.alvo!)}>
                {f.texto}
              </button>
            ) : (
              f.texto
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
