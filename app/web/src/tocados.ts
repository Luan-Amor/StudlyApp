import { useCallback, useEffect, useRef, useState } from 'react';

interface Tocados {
  /** Campos de que o usuário já saiu: só eles mostram o motivo da recusa. */
  tocados: ReadonlySet<string>;
  tocar(id: string): void;
  limpar(): void;
}

/**
 * Sair do campo com o mouse não pode mostrar o motivo antes de o clique terminar: ele empurraria o botão, e o
 * clique se perderia. Com o botão do mouse apertado, a marca espera ele subir; com Tab, vale na hora.
 */
export function useTocados(): Tocados {
  const [tocados, setTocados] = useState<ReadonlySet<string>>(new Set());
  const apertado = useRef(false);
  const esperando = useRef<string[]>([]);

  const marcar = useCallback(
    (ids: string[]) => setTocados((s) => (ids.every((id) => s.has(id)) ? s : new Set([...s, ...ids]))),
    [],
  );

  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const desceu = () => {
      apertado.current = true;
    };
    const subiu = () => {
      apertado.current = false;
      if (!esperando.current.length) return;
      // O clique vem logo depois do pointerup, antes do próximo turno.
      relogio = setTimeout(() => marcar(esperando.current.splice(0)));
    };
    window.addEventListener('pointerdown', desceu, true);
    window.addEventListener('pointerup', subiu, true);
    window.addEventListener('pointercancel', subiu, true);
    // Com o menu do botão direito, o pointerup pode não chegar: a primeira tecla também solta.
    window.addEventListener('keydown', subiu, true);
    return () => {
      clearTimeout(relogio);
      window.removeEventListener('pointerdown', desceu, true);
      window.removeEventListener('pointerup', subiu, true);
      window.removeEventListener('pointercancel', subiu, true);
      window.removeEventListener('keydown', subiu, true);
    };
  }, [marcar]);

  const tocar = useCallback(
    (id: string) => {
      if (apertado.current) esperando.current.push(id);
      else marcar([id]);
    },
    [marcar],
  );
  const limpar = useCallback(() => {
    esperando.current = [];
    setTocados(new Set());
  }, []);
  return { tocados, tocar, limpar };
}
