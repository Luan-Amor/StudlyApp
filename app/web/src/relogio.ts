import { useEffect, useRef } from 'react';

/** Chama `ao` a cada minuto, ao focar a janela e ao voltar à aba: para a tela notar que o dia virou. */
export function useRelogio(ao: () => void): void {
  const atual = useRef(ao);
  atual.current = ao;
  useEffect(() => {
    const ver = () => atual.current();
    const t = setInterval(ver, 60_000);
    window.addEventListener('focus', ver);
    document.addEventListener('visibilitychange', ver);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', ver);
      document.removeEventListener('visibilitychange', ver);
    };
  }, []);
}
