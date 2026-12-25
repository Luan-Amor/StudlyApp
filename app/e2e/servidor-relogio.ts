// O mesmo servidor do app, com a hora e o uso do computador dados pelo teste: os primeiros vêm como argumentos (a
// hora em milissegundos e o uso em JSON), e os outros por mensagem entre processos. A hora fica parada entre uma e
// outra; no caminho, o servidor faz as leituras de uso que o tempo real faria. Só os testes usam este arquivo.
import { start } from '../server/index.ts';
import { UsoSimulado, type Cenario } from './uso-simulado.ts';

const simulado = new UsoSimulado(Number(process.argv[2]), JSON.parse(process.argv[3]) as Cenario);
const app = await start({ port: Number(process.env.PORT), agora: simulado.agora, semUso: simulado.ler });
const parar = () => void app.close().then(() => process.exit(0));
process.on('message', async ({ agora, cenario }: { agora: number; cenario: Cenario }) => {
  simulado.cenario = cenario;
  await simulado.passar(app.uso, agora);
  process.send!('certo');
});
process.on('SIGTERM', parar);
// Ouvir mensagens mantém o processo vivo: sem isto, ele sobraria se o teste caísse.
process.on('disconnect', parar);
console.log(`Studly rodando em http://localhost:${app.port}`);
