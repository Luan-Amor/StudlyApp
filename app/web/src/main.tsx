import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

// App vazio (história 1.1). As telas do cadastro chegam na história 1.2.
function App() {
  return (
    <main>
      <h1>Studly</h1>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
