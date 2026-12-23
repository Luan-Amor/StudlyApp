/** Tela inicial provisória: o conteúdo ("Próximo bloco") chega no épico 3. */
export function Inicio({ aoEditar, aoCiclo }: { aoEditar(): void; aoCiclo(): void }) {
  return (
    <main className="wrap">
      <div className="topo">
        <h1>Tela inicial</h1>
        <div className="topo">
          <button type="button" className="link" onClick={aoCiclo}>
            Meu ciclo
          </button>
          <button type="button" className="btn" onClick={aoEditar}>
            Editar cadastro
          </button>
        </div>
      </div>
      <div className="home">Aqui entra o “Próximo bloco” (épico 3).</div>
    </main>
  );
}
