import { useEffect, useRef, useState } from 'react';
import { aoResponder } from './api.ts';
import { useRelogio } from './relogio.ts';

/**
 * Dados de uma tela só de leitura, em dia com a barra: busca ao abrir, quando um pedido desta aba pode ter
 * mudado a conta, a cada minuto e ao voltar à janela. Se uma busca que o usuário não pediu falhar, ficam
 * os dados de antes. `ler` é sempre o da última renderização. Devolve também como pedir de novo.
 */
export function useConsulta<T extends object>(ler: () => Promise<T>): { dados: T | 'abrindo' | 'falha'; pedir(): void; tentar(): void } {
  const [dados, setDados] = useState<T | 'abrindo' | 'falha'>('abrindo');
  const atual = useRef(ler);
  atual.current = ler;
  /** Pedido mais novo: a resposta de um anterior é ignorada. */
  const pedido = useRef(0);
  /** O usuário espera uma resposta: se ela falhar, a tela avisa. */
  const esperado = useRef(false);

  const buscar = async () => {
    const n = ++pedido.current;
    let r: T | 'falha';
    try {
      r = await atual.current();
    } catch {
      r = 'falha';
    }
    if (n !== pedido.current) return;
    const avisar = esperado.current;
    esperado.current = false;
    setDados((antes) => (r === 'falha' && !avisar && typeof antes === 'object' ? antes : r));
  };
  const pedir = () => {
    esperado.current = true;
    void buscar();
  };
  useEffect(() => {
    pedir();
    const parar = aoResponder((mudou) => {
      if (mudou) void buscar();
    });
    return () => {
      parar();
      pedido.current++;
    };
  }, []);
  useRelogio(() => void buscar());

  const tentar = () => {
    setDados('abrindo');
    pedir();
  };
  return { dados, pedir, tentar };
}
