// O mesmo servidor do app, com a hora dada pelo teste: a primeira vem como argumento, em milissegundos, e as
// outras por mensagem entre processos. A hora fica parada entre uma e outra. Só os testes usam este arquivo.
import { start } from '../server/index.ts';

let hora = Number(process.argv[2]);
const app = await start({ port: Number(process.env.PORT), agora: () => new Date(hora) });
const parar = () => void app.close().then(() => process.exit(0));
process.on('message', ({ agora }: { agora: number }) => {
  hora = agora;
  process.send!('certo');
});
process.on('SIGTERM', parar);
// Ouvir mensagens mantém o processo vivo: sem isto, ele sobraria se o teste caísse.
process.on('disconnect', parar);
console.log(`Studly rodando em http://localhost:${app.port}`);
