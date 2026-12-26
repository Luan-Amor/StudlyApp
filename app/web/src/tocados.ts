import { useCallback, useEffect, useRef, useState } from 'react';

interface Tocados {
  /** Campos de que o usuário já saiu: só eles mostram o motivo da recusa. */
  tocados: ReadonlySet<string>;
  tocar(id: string): void;
  /**
   * Faz uma mudança que move a tela ao sair de um campo. Com o botão do mouse apertado, ela espera ele subir e o
   * clique terminar: feita antes, empurraria o botão, e o clique se perderia. Com Tab ou Enter, vale na hora.
   */
  aposClique(fn: () => void): void;
  /** Faz já o que espera o clique, na ordem. É para a ação que lê, troca ou deixa a lista (D224). */
  concluir(): void;
  /** Esquece os campos tocados e o que espera o clique. */
  limpar(): void;
}

export function useTocados(): Tocados {
  const [tocados, setTocados] = useState<ReadonlySet<string>>(new Set());
  const apertado = useRef(false);
  const esperando = useRef<(() => void)[]>([]);

  const concluir = useCallback(() => {
    for (const fn of esperando.current.splice(0)) fn();
  }, []);

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const desceu = () => {
      apertado.current = true;
    };
    const subiu = () => {
      apertado.current = false;
      // O clique vem logo depois do pointerup, antes do próximo turno.
      if (esperando.current.length) relogio = setTimeout(concluir);
    };
    window.addEventListener('pointerdown', desceu, true);
    window.addEventListener('pointerup', subiu, true);
    window.addEventListener('pointercancel', subiu, true);
    // No toque, o foco só muda no mousedown, que vem depois do pointerup.
    window.addEventListener('mousedown', desceu, true);
    window.addEventListener('mouseup', subiu, true);
    // Com o menu do botão direito, o pointerup pode não chegar: a primeira tecla também solta.
    window.addEventListener('keydown', subiu, true);
    return () => {
      clearTimeout(relogio);
      window.removeEventListener('pointerdown', desceu, true);
      window.removeEventListener('pointerup', subiu, true);
      window.removeEventListener('pointercancel', subiu, true);
      window.removeEventListener('mousedown', desceu, true);
      window.removeEventListener('mouseup', subiu, true);
      window.removeEventListener('keydown', subiu, true);
    };
  }, [concluir]);

  const aposClique = useCallback((fn: () => void) => {
    if (apertado.current) esperando.current.push(fn);
    else fn();
  }, []);
  const tocar = useCallback(
    (id: string) => aposClique(() => setTocados((s) => (s.has(id) ? s : new Set([...s, id])))),
    [aposClique],
  );
  const limpar = useCallback(() => {
    esperando.current = [];
    setTocados(new Set());
  }, []);
  return { tocados, tocar, aposClique, concluir, limpar };
}
