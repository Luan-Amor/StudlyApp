import { useEffect, useRef, useState } from 'react';
import { api, aoResponder } from './api.ts';
import { useRelogio } from './relogio.ts';

/**
 * Barra "% do edital fechado" (INV-11). Fica fora das telas, no topo de todas, e busca sozinha: ao abrir,
 * quando um pedido pode ter mudado a conta, ao voltar à janela e, se falhou, no pedido seguinte que der certo.
 */
export function Barra() {
  const [porcento, setPorcento] = useState<number | 'abrindo' | 'falha'>('abrindo');
  /** Pedido mais novo: a resposta de um anterior é ignorada. */
  const pedido = useRef(0);
  const falhou = useRef(false);

  const buscar = async () => {
    const n = ++pedido.current;
    let r: number | 'falha';
    try {
      r = (await api.editalFechado()).porcento ?? 'falha';
    } catch {
      r = 'falha';
    }
    if (n !== pedido.current) return;
    falhou.current = r === 'falha';
    setPorcento(r);
  };

  useEffect(() => {
    void buscar();
    const parar = aoResponder((mudou) => {
      if (mudou || falhou.current) void buscar();
    });
    return () => {
      parar();
      pedido.current++;
    };
  }, []);
  useRelogio(() => void buscar());

  return (
    <header className="barra">
      {porcento === 'falha' ? (
        <p className="small">Não consegui calcular o edital fechado.</p>
      ) : (
        <>
          <p className="small num">Edital fechado: {porcento === 'abrindo' ? '…' : `${porcento}%`}</p>
          <div className="trilho" aria-hidden="true">
            <div style={{ width: `${porcento === 'abrindo' ? 0 : porcento}%` }} />
          </div>
        </>
      )}
    </header>
  );
}
