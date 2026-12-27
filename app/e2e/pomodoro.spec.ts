// E2E da história 7.3 (estudar em Pomodoro), com o servidor de verdade e banco temporário. O teste manda nos
// relógios do servidor e da página, e diz ao servidor quando o computador está sem uso.
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { consultar, noBanco, test, type App } from './app.ts';
import { notificacoes, simular } from './notificacao.ts';

declare global {
  interface Window {
    emBusca: number;
  }
}

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const opcao = (p: Page, name: string) => p.getByRole('radio', { name, exact: true });
const texto = (p: Page, t: string) => p.getByText(t, { exact: true });
const regiao = (p: Page) => p.locator('.proximo').getByRole('status');
const resumo = (p: Page) => p.locator('.resumo');
const aviso = (p: Page) => p.getByRole('alert');
const contagem = (p: Page) => p.getByRole('timer');

const ESTUDANDO = 'Eu estava estudando';
const VOLTAR = 'Voltar ao foco';
const FIM_1506 = 'Começou às 14:05. Fim previsto: 15:06.';
const TERMINOU = 'O cronômetro terminou com 56 min. Registre o bloco.';
const PROXIMO = '**/api/proximo';
const [HORA_DA_PAUSA, FIM_DA_PAUSA, TERMINADO] = ['Hora da pausa', 'Fim da pausa', 'Cronômetro terminado'];

/** Hora de 24 de dezembro de 2026. */
const em = (h: number, min: number, s = 0) => new Date(2026, 11, 24, h, min, s);
test.use({ horaInicial: em(14, 5) });

const PORTUGUES = { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [{ nome: 'Sintaxe', topicos: [{ nome: 'Concordância' }] }] };
/** A tela inicial com o próximo bloco, sem leitura. */
async function abrirApp(app: App, p: Page, duracao = 56, permissao: NotificationPermission = 'denied') {
  await app.semear();
  await app.put('edital', { modo: 'rascunho', edital: [PORTUGUES] });
  const { semana } = await app.ler();
  await app.put('semana', { modo: 'aba', semana, limites: Array(7).fill(duracao) });
  await noBanco(
    app,
    `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
     SELECT id, 'questoes', 'ativo', '2026-12-22T08:00:00', 20, 10, 10 FROM assunto WHERE nome = 'Sintaxe'`,
  );
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  await simular(p.context(), permissao);
  await p.clock.install({ time: em(14, 4) });
  await p.goto(app.url);
  await p.clock.pauseAt(em(14, 5));
  await expect(titulo(p)).toHaveText('Próximo bloco');
}
async function comecar(p: Page) {
  await opcao(p, 'Pomodoro').check();
  await botao(p, 'Começar').click();
  await expect(titulo(p)).toHaveText('Bloco em andamento');
}
/** Bloco começado às 14:05:00 em Pomodoro. */
async function preparar(app: App, p: Page, permissao?: NotificationPermission, duracao?: number) {
  await abrirApp(app, p, duracao, permissao);
  await comecar(p);
}
async function outraAba(app: App, c: BrowserContext) {
  const p = await c.newPage();
  await p.goto(app.url);
  await expect(titulo(p)).toHaveText('Bloco em andamento');
  return p;
}
const pausas = (app: App) =>
  consultar(app, 'SELECT * FROM pausa ORDER BY id').map((r) => [r.tipo, r.inicio_em.slice(11), r.fim_em?.slice(11) ?? null, r.devolvida]);
const UMA_PAUSA = ['pomodoro', '14:30:00', '14:35:00', 0];
/** Título, texto e se foi fechada, de cada notificação desta aba. */
const avisos = async (p: Page) => (await notificacoes(p)).map((n) => [n.titulo, n.body, n.fechada]);
/** Conta, dentro das páginas abertas a partir daqui, as buscas do estado que ainda não tiveram resposta. */
const contarBuscas = (p: Page) =>
  p.addInitScript(() => {
    const original = window.fetch;
    window.emBusca = 0;
    window.fetch = async (...args) => {
      const conta = args[0] === '/api/proximo';
      if (conta) window.emBusca++;
      try {
        return await original(...args);
      } finally {
        if (conta) window.emBusca--;
      }
    };
  });
/** O servidor para de responder. Antes, espera as buscas em curso: o corte não as alcança, e elas seriam respondidas com a hora seguinte. */
async function cortar(p: Page) {
  await expect.poll(() => p.evaluate(() => window.emBusca)).toBe(0);
  await p.route(PROXIMO, (r) => r.abort());
}
/** Dá tempo a uma busca ou notificação que não deveria sair. */
const nadaMais = (p: Page) => p.waitForTimeout(250);
const COMECO = (fechada: boolean) => [HORA_DA_PAUSA, '5 min de pausa. O foco volta às 14:35.', fechada];
const FIM = (minutos: number, fechada: boolean) => [FIM_DA_PAUSA, `Foco 2 de 2, de ${minutos} min.`, fechada];

test('E07-REQ-01/03/33: "Pomodoro" diz a divisão, continua marcado depois de recarregar e grava 25 e 5', async ({ page, app }) => {
  await abrirApp(app, page);
  const divisao = texto(page, '2 focos, de 25 e 31 min, com pausa de 5 min entre eles.');
  await expect(divisao).toHaveCount(0);
  await opcao(page, 'Pomodoro').check();
  await expect(divisao).toBeVisible();
  await page.reload();
  await expect(opcao(page, 'Pomodoro')).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('studly.cronometro'))).toBe('pomodoro');
  await expect(divisao).toBeVisible();
  await opcao(page, 'Com cronômetro').check();
  await expect(divisao).toHaveCount(0);
  await comecar(page);
  expect(consultar(app, 'SELECT modo, foco_min, pausa_min FROM cronometro')).toEqual([{ modo: 'pomodoro', foco_min: 25, pausa_min: 5 }]);
  await expect(contagem(page)).toHaveText('Foco 1 de 2. Faltam 25:00 para a pausa.');
});

test('E07-REQ-05/09/34: foco, pausa e segundo foco: textos, botões, título, fim previsto, e o foco do teclado no mesmo botão', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 17, 30));
  await expect(contagem(page)).toHaveText('Foco 1 de 2. Faltam 12:30 para a pausa.');
  await expect(page).toHaveTitle('13 min · Studly');
  await expect(texto(page, FIM_1506)).toBeVisible();
  await botao(page, 'Pausar').focus();
  await app.irPara(page, em(14, 30, 50));
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 04:10.');
  await expect(page).toHaveTitle('Pausa · Studly');
  await expect(texto(page, FIM_1506)).toBeVisible();
  await expect(botao(page, 'Pausar')).toHaveCount(0);
  await expect(botao(page, VOLTAR)).toHaveClass('btn');
  await expect(botao(page, VOLTAR)).toBeFocused();
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  // A contagem da pausa anda a cada segundo, sem mudar a região de status.
  await expect(regiao(page)).toHaveText('Pausa de 5 min.');
  await app.irPara(page, em(14, 30, 52), 'passo');
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 04:08.');
  await expect(regiao(page)).toHaveText('Pausa de 5 min.');
  await app.irPara(page, em(14, 35, 1));
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 30:59 para terminar.');
  await expect(page).toHaveTitle('31 min · Studly');
  await expect(texto(page, FIM_1506)).toBeVisible();
  await expect(botao(page, 'Pausar')).toBeFocused();
  await app.irPara(page, em(15, 6), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  expect(pausas(app)).toEqual([UMA_PAUSA]);
});

test('E07-REQ-35: "Voltar ao foco": falha e tenta de novo; em envio, botões desabilitados; clique duplo, uma mudança só', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 32));
  await page.route('**/voltar', (r) => r.abort());
  await botao(page, VOLTAR).click();
  await expect(aviso(page)).toHaveText('Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo.');
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 03:00.');
  await expect(botao(page, VOLTAR)).toBeFocused();
  expect(pausas(app)).toEqual([UMA_PAUSA]);
  await page.unroute('**/voltar');

  let pedidos = 0;
  const soltar = Promise.withResolvers<void>();
  await page.route('**/voltar', async (r) => {
    pedidos++;
    await soltar.promise;
    await r.continue();
  });
  await botao(page, VOLTAR).dblclick({ force: true });
  await expect(botao(page, VOLTAR)).toBeDisabled();
  await expect(botao(page, 'Registrar bloco')).toBeDisabled();
  soltar.resolve();
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 31:00 para terminar.');
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:03.')).toBeVisible();
  await expect(regiao(page)).toHaveText('Foco 2 de 2.');
  await expect(botao(page, 'Pausar')).toBeFocused();
  await expect(aviso(page)).toHaveCount(0);
  expect(pedidos).toBe(1);
  expect(pausas(app)).toEqual([['pomodoro', '14:30:00', '14:32:00', 0]]);
});

test('E07-REQ-05/34: região de status: começar, pausar e continuar, volta sozinha', async ({ page, app }) => {
  await preparar(app, page);
  await expect(regiao(page)).toHaveText('Foco 1 de 2.');
  await expect(regiao(page).locator('.sr')).toHaveText('Foco 1 de 2.');
  await botao(page, 'Pausar').click();
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
  await botao(page, 'Continuar').click();
  await expect(regiao(page)).toHaveText('Foco 1 de 2.');
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(page, em(14, 26));
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
  await app.irPara(page, em(14, 28));
  await expect(regiao(page)).toHaveText('Foco 1 de 2.');
});

test('E07-REQ-05/32/34: bloco de 30 min: um foco só, com os textos de "Com cronômetro"', async ({ page, app }) => {
  await abrirApp(app, page, 30);
  await opcao(page, 'Pomodoro').check();
  await expect(texto(page, 'Este bloco cabe em um foco só, sem pausa.')).toBeVisible();
  await comecar(page);
  await expect(regiao(page)).toHaveText('Cronômetro contando.');
  await app.irPara(page, em(14, 15));
  await expect(contagem(page)).toHaveText('Faltam 20:00 para terminar.');
  await expect(page).toHaveTitle('20 min · Studly');
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 14:35.')).toBeVisible();
});

test('E07-REQ-34: devolver às 14:36: "15 min devolvidos." visível e "Pausa de 5 min." só para o leitor de tela; sai na volta ao foco', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 20), em(14, 35));
  await app.irPara(page, em(14, 36));
  await botao(page, ESTUDANDO).click();
  await expect(regiao(page).locator('p')).toHaveText(['15 min devolvidos.']);
  await expect(texto(page, '15 min devolvidos.')).toBeVisible();
  await expect(regiao(page).locator('.sr')).toHaveText('Pausa de 5 min.');
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 05:00.');
  await expect(texto(page, FIM_1506)).toBeVisible();
  await expect(botao(page, ESTUDANDO)).toHaveCount(0);
  await app.irPara(page, em(14, 40, 50), 'passo');
  await expect(texto(page, '15 min devolvidos.')).toBeVisible();
  await app.irPara(page, em(14, 41), 'passo');
  await expect(regiao(page)).toHaveText('Foco 2 de 2.');
});

test('E07-REQ-34: devolver às 14:56: "36 min devolvidos." e "Foco 2 de 2.", sem pausa; sai ao pausar', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 20), em(14, 56));
  await app.irPara(page, em(14, 56));
  await botao(page, ESTUDANDO).click();
  await expect(regiao(page).locator('p')).toHaveText(['36 min devolvidos.']);
  await expect(regiao(page).locator('.sr')).toHaveText('Foco 2 de 2.');
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 05:00 para terminar.');
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:01.')).toBeVisible();
  await botao(page, 'Pausar').click();
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
});

test('E07-REQ-34: "15 min devolvidos." com o foco 1 ainda contando também sai quando a pausa começa', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 10), em(14, 25));
  await app.irPara(page, em(14, 26));
  await botao(page, ESTUDANDO).click();
  await expect(texto(page, '15 min devolvidos.')).toBeVisible();
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(14, 30), 'passo');
  await expect(regiao(page)).toHaveText('Pausa de 5 min.');
});

test('E07-REQ-10/18: com permissão, até o fim: uma notificação por troca e uma no fim; o resumo separa as pausas', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 10), em(14, 17));
  await app.irPara(page, em(14, 18));
  await expect.poll(async () => (await avisos(page)).length).toBe(1);
  const novos = async () => (await avisos(page)).slice(1);
  await app.irPara(page, em(14, 37), 'passo');
  const comeco = (fechada: boolean) => [HORA_DA_PAUSA, '5 min de pausa. O foco volta às 14:42.', fechada];
  await expect.poll(novos).toEqual([comeco(false)]);
  await app.irPara(page, em(14, 41, 50), 'passo');
  expect(await novos()).toEqual([comeco(false)]);
  await app.irPara(page, em(14, 42), 'passo');
  await expect.poll(novos).toEqual([comeco(true), FIM(31, false)]);
  await app.irPara(page, em(15, 13), 'passo');
  await expect.poll(novos).toEqual([comeco(true), FIM(31, true), [TERMINADO, 'Língua Portuguesa, Sintaxe: 56 min contados. Registre o resultado.', false]]);
  await botao(page, 'Registrar bloco').click();
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await campo(page, c).fill(v);
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('56');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Pausas: 5 min do Pomodoro e 7 min por inatividade.');
});

test('E07-REQ-10: "Voltar ao foco" em uma aba fecha "Hora da pausa" nas duas, e nenhuma avisa o fim da pausa', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 30), 'passo');
  for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([COMECO(false)]);
  await app.irPara(page, em(14, 32), 'passo');
  await botao(page, VOLTAR).click();
  await expect.poll(() => avisos(page)).toEqual([COMECO(true)]);
  await app.irPara(page, em(14, 32, 10), 'passo');
  await expect.poll(() => avisos(outra)).toEqual([COMECO(true)]);
  await expect(contagem(outra)).toHaveText('Foco 2 de 2. Faltam 30:50 para terminar.');
  await app.irPara(page, em(14, 36), 'passo');
  await nadaMais(outra);
  for (const p of [page, outra]) expect(await avisos(p)).toEqual([COMECO(true)]);
});

test('E07-REQ-10: a pausa que a devolução começa não avisa em nenhuma aba; o fim dela avisa, com o que falta do foco', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  app.semUso(em(14, 20), em(14, 35));
  await app.irPara(page, em(14, 36));
  for (const p of [page, outra]) await expect(botao(p, ESTUDANDO)).toBeVisible();
  const antes = [(await avisos(page)).length, (await avisos(outra)).length];
  await botao(page, ESTUDANDO).click();
  await expect(page).toHaveTitle('Pausa · Studly');
  await app.irPara(page, em(14, 36, 10), 'passo');
  await expect(outra).toHaveTitle('Pausa · Studly');
  await nadaMais(outra);
  expect([(await avisos(page)).length, (await avisos(outra)).length]).toEqual(antes);
  await app.irPara(page, em(14, 41), 'passo');
  for (const [i, p] of [page, outra].entries()) await expect.poll(async () => (await avisos(p)).slice(antes[i])).toEqual([FIM(25, false)]);
});

test('E07-REQ-10: relógio da página atrás do servidor: a pausa já gravada só avisa, uma vez, quando a hora chega', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await app.irPara(page, em(14, 29, 45), 'passo');
  // O servidor está à frente: já responde com a pausa das 14:30.
  await page.route(PROXIMO, async (r) => {
    const resposta = await r.fetch();
    const corpo = await resposta.json();
    corpo.estado.cronometro.pausas = [{ id: 1, tipo: 'pomodoro', inicio: '2026-12-24T14:30:00', fim: '2026-12-24T14:35:00', devolvida: false }];
    await r.fulfill({ response: resposta, json: corpo });
  });
  const chegou = page.waitForResponse(PROXIMO);
  await app.irPara(page, em(14, 29, 58), 'passo');
  await chegou;
  await nadaMais(page);
  expect(await avisos(page)).toEqual([]);
  await expect(contagem(page)).toHaveText('Foco 1 de 2. Faltam 00:02 para a pausa.');
  await app.irPara(page, em(14, 30), 'passo');
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 05:00.');
  await expect.poll(() => avisos(page)).toEqual([COMECO(false)]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(14, 34, 58), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([COMECO(false)]);
  await app.irPara(page, em(14, 35), 'passo');
  await expect.poll(() => avisos(page)).toEqual([COMECO(true), FIM(31, false)]);
  await app.irPara(page, em(14, 36), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([COMECO(true), FIM(31, false)]);
});

test('E07-REQ-34: servidor sem resposta nas trocas: painel e título mudam na hora; a notificação espera a resposta', async ({ page, app }) => {
  await contarBuscas(page);
  await preparar(app, page, 'granted');
  // Em um salto: em passos, seriam cerca de 140 buscas em fila.
  await app.irPara(page, em(14, 29));
  await cortar(page);
  await app.irPara(page, em(14, 30), 'passo');
  await expect(contagem(page)).toHaveText('Pausa. O foco volta sozinho em 05:00.');
  await expect(page).toHaveTitle('Pausa · Studly');
  await expect(botao(page, VOLTAR)).toBeVisible();
  await nadaMais(page);
  expect(await avisos(page)).toEqual([]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(14, 30, 10), 'passo');
  await expect.poll(() => avisos(page)).toEqual([COMECO(false)]);
  await cortar(page);
  await app.irPara(page, em(14, 35), 'passo');
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 31:00 para terminar.');
  await expect(page).toHaveTitle('31 min · Studly');
  // A que diz "pausa" deixou de valer, e sai; a do foco ainda espera.
  await expect.poll(() => avisos(page)).toEqual([COMECO(true)]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(14, 35, 10), 'passo');
  await expect.poll(() => avisos(page)).toEqual([COMECO(true), FIM(31, false)]);
});

test('E07-REQ-34/35: na troca, antes de a tela saber o id da pausa, "Voltar ao foco" já vale', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 29), 'passo');
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(14, 31), 'passo');
  await botao(page, VOLTAR).click();
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 31:00 para terminar.');
  expect(pausas(app)).toEqual([['pomodoro', '14:30:00', '14:31:00', 0]]);
});

test('BUG-56: em Pomodoro, a pausa aberta por uma falha sai depois de "Fim da pausa" já avisada: ela não se repete', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await app.irPara(page, em(14, 30), 'passo');
  await expect.poll(() => avisos(page)).toEqual([COMECO(false)]);
  await app.irPara(page, em(14, 35), 'passo');
  await expect.poll(() => avisos(page)).toEqual([COMECO(true), FIM(31, false)]);
  await app.irPara(page, em(14, 36));
  await app.fechar();
  app.semUso(em(14, 40, 50), em(14, 55));
  app.semInformar(true);
  await app.abrir(em(14, 42));
  await app.irPara(page, em(14, 42));
  const pausado = (fechada: boolean) => ['Cronômetro pausado', 'Sem uso do computador desde 14:36. Esse tempo não conta.', fechada];
  await expect.poll(() => avisos(page)).toEqual([COMECO(true), FIM(31, true), pausado(false)]);
  app.semInformar(false);
  await app.irPara(page, em(14, 42, 30), 'passo');
  await expect(contagem(page)).toHaveText('Foco 2 de 2. Faltam 23:30 para terminar.');
  expect(pausas(app)).toEqual([UMA_PAUSA]);
  await app.irPara(page, em(14, 43), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([COMECO(true), FIM(31, true), pausado(true)]);
});
