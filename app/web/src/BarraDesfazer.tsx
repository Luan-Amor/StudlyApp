/** O que acabou de acontecer, com "Desfazer". */
export function BarraDesfazer({ msg, aoDesfazer }: { msg: string; aoDesfazer(): void }) {
  return (
    <div className="undo" role="status">
      <span>{msg}</span>
      <button type="button" id="desfazer" onClick={aoDesfazer}>
        Desfazer
      </button>
    </div>
  );
}
