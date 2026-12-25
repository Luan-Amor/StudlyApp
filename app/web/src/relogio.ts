import { useEffect, useRef } from 'react';

/** O maior prazo que `setTimeout` aceita; acima disso ele dispararia na hora. */
const ESPERA_MAX = 2 ** 31 - 1;

/**
 * Chama `ao` a cada minuto (ou `cada` milissegundos), ao focar a janela e ao voltar à aba: para a tela notar que o dia virou.
 * Com `instante`, também quando o relógio chegar nele. Quem chama deixa de passá-lo depois que ele chegou.
 */
export function useRelogio(ao: () => void, instante?: Date, cada = 60_000): void {
  const atual = useRef(ao);
  atual.current = ao;
  useEffect(() => {
    const ver = () => atual.current();
    const t = setInterval(ver, cada);
    window.addEventListener('focus', ver);
    document.addEventListener('visibilitychange', ver);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', ver);
      document.removeEventListener('visibilitychange', ver);
    };
  }, [cada]);

  const ms = instante?.getTime();
  useEffect(() => {
    if (ms === undefined) return;
    let t: ReturnType<typeof setTimeout>;
    // Vale a hora do relógio, não a contagem: se o prazo disparou antes da hora, espera de novo.
    const armar = () => {
      const espera = Math.min(Math.max(ms - Date.now(), 0), ESPERA_MAX);
      t = setTimeout(() => (Date.now() >= ms ? atual.current() : armar()), espera);
    };
    armar();
    return () => clearTimeout(t);
  }, [ms]);
}

/** Chama `ao` na virada de cada segundo do relógio. Devolve como parar. */
export function aCadaSegundo(ao: () => void): () => void {
  let t: ReturnType<typeof setTimeout>;
  const armar = () => {
    t = setTimeout(() => {
      ao();
      armar();
    }, 1000 - (Date.now() % 1000));
  };
  armar();
  return () => clearTimeout(t);
}
