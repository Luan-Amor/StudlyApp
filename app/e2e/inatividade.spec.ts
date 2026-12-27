// E2E da história 7.2 (pausar sozinho por inatividade), com o servidor de verdade e banco temporário. O teste
// manda nos relógios do servidor e da página, e diz ao servidor quando o computador está sem uso.
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { consultar, noBanco, test, type App } from './app.ts';
import { notificacoes, simular } from './notificacao.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const texto = (p: Page, t: string) => p.getByText(t, { exact: true });
const regiao = (p: Page) => p.locator('.proximo').getByRole('status');
const resumo = (p: Page) => p.locator('.resumo');
const aviso = (p: Page) => p.getByRole('alert');
const contagem = (p: Page) => p.getByRole('timer');
const tempo = (p: Page) => campo(p, 'Tempo de estudo');

const ESTUDANDO = 'Eu estava estudando';
const DESDE_1420 = 'Cronômetro pausado: sem uso do computador desde 14:20. Faltam 41:00.';
const VOLTA = 'Você ficou 7 min sem usar o computador, das 14:20 às 14:27. Esse tempo não conta.';
const TERMINOU = 'O cronômetro terminou com 56 min. Registre o bloco.';
const SEM_DETECCAO = 'Este computador não informa quando você para. Pause o cronômetro ao parar.';
const CONTADO = 'Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado.';
const PROXIMO = '**/api/proximo';
const [PAUSADO, DE_VOLTA, TERMINADO] = ['Cronômetro pausado', 'Cronômetro de volta', 'Cronômetro terminado'];

/** Hora de 24 de dezembro de 2026, ou de `d` dias depois. */
const em = (h: number, min: number, s = 0, d = 0) => new Date(2026, 11, 24 + d, h, min, s);
const LONGE = em(23, 0, 0, 5);
test.use({ horaInicial: em(14, 5) });

const PORTUGUES = { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [{ nome: 'Sintaxe', topicos: [{ nome: 'Concordância' }] }] };
/** Bloco de 56 min, sem leitura, começado às 14:05:00 com cronômetro. */
async function preparar(app: App, p: Page, permissao: NotificationPermission = 'denied') {
  await app.semear();
  await app.put('edital', { modo: 'rascunho', edital: [PORTUGUES] });
  const { semana } = await app.ler();
  await app.put('semana', { modo: 'aba', semana, limites: Array(7).fill(56) });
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
  await p.getByRole('radio', { name: 'Com cronômetro' }).check();
  await botao(p, 'Começar').click();
  await expect(titulo(p)).toHaveText('Bloco em andamento');
}
async function outraAba(app: App, c: BrowserContext) {
  const p = await c.newPage();
  await p.goto(app.url);
  await expect(titulo(p)).toHaveText('Bloco em andamento');
  return p;
}
/** Sem uso das 14:20 às 14:27, vistos por esta página: "pausado" às 14:26 e "de volta" às 14:28. */
async function sete(app: App, p: Page) {
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(p, em(14, 26));
  await expect(contagem(p)).toHaveText(DESDE_1420);
  await app.irPara(p, em(14, 28));
  await expect(texto(p, VOLTA)).toBeVisible();
}
/** Pausado desde 14:20, sem uso até o teste dizer outra coisa. */
async function pausado(app: App, p: Page, quando = em(14, 26)) {
  app.semUso(em(14, 20), LONGE);
  await app.irPara(p, quando);
  await expect(contagem(p)).toHaveText(DESDE_1420);
}
const semVolta = async (p: Page) => {
  await expect(botao(p, ESTUDANDO)).toHaveCount(0);
  await expect(p.getByText('Você ficou')).toHaveCount(0);
};
const abrir = async (p: Page) => {
  await botao(p, 'Registrar bloco').click();
  await expect(campo(p, 'Questões feitas')).toBeFocused();
};
async function salvar(p: Page) {
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await campo(p, c).fill(v);
  await botao(p, 'Salvar registro').click();
  await expect(resumo(p)).toContainText('Bloco registrado');
}
const tempos = (app: App) => consultar(app, "SELECT minutos, ajustado FROM registro_bloco WHERE iniciado_em > '2026-12-24' ORDER BY id").map((r) => [r.minutos, r.ajustado]);
const pausas = (app: App) =>
  consultar(app, 'SELECT * FROM pausa ORDER BY id').map((r) => [r.tipo, r.inicio_em.slice(11), r.fim_em?.slice(11) ?? null, r.devolvida]);
/** Título e se foi fechada, de cada notificação desta aba. */
const avisos = async (p: Page) => (await notificacoes(p)).map((n) => [n.titulo, n.fechada]);
/** Dá tempo a uma busca ou notificação que não deveria sair. */
const nadaMais = (p: Page) => p.waitForTimeout(250);

test('E07-REQ-24: 56 min em outro programa, sem nenhum evento na página: nenhuma pausa e termina às 15:01 com 56', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(15, 0, 59));
  await expect(contagem(page)).toHaveText('Faltam 00:01 para terminar.');
  await app.irPara(page, em(15, 1), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  expect(pausas(app)).toEqual([]);
});

test('E07-REQ-25: pausado desde 14:20: texto, título da aba, região de status e botões', async ({ page, app }) => {
  await preparar(app, page);
  await pausado(app, page);
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
  await expect(texto(page, 'Começou às 14:05.')).toBeVisible();
  await expect(botao(page, 'Continuar')).toHaveClass('btn');
  await expect(botao(page, ESTUDANDO)).toHaveClass('link');
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  await expect(page.getByText('Você ficou')).toHaveCount(0);
});

test('E07-REQ-26/28: a volta mantém o foco no botão; ao terminar, somem o texto e o botão, e o foco vai ao título', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(page, em(14, 26));
  await botao(page, ESTUDANDO).focus();
  await app.irPara(page, em(14, 28));
  await expect(texto(page, VOLTA)).toBeVisible();
  await expect(contagem(page)).toHaveText('Faltam 40:00 para terminar.');
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:08.')).toBeVisible();
  await expect(botao(page, ESTUDANDO)).toBeFocused();
  await app.irPara(page, em(15, 7, 59));
  await expect(botao(page, ESTUDANDO)).toBeFocused();
  await app.irPara(page, em(15, 8), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  await semVolta(page);
  await expect(titulo(page)).toBeFocused();
  await abrir(page);
  await expect(tempo(page)).toHaveValue('56');
  await salvar(page);
  await expect(resumo(page)).toContainText('Pausas: 7 min por inatividade.');
  expect(tempos(app)).toEqual([[56, 0]]);
});

test('E07-REQ-28: o mesmo fim com o formulário aberto: o texto e o botão somem, e o foco vai ao título', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await abrir(page);
  await botao(page, ESTUDANDO).focus();
  await app.irPara(page, em(15, 8), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  await semVolta(page);
  await expect(titulo(page)).toBeFocused();
  await expect(tempo(page)).toHaveValue('56');
});

test('E07-REQ-28: devolver às 14:28 a pausa fechada: "7 min devolvidos.", fim às 15:01; some ao pausar', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await botao(page, ESTUDANDO).click();
  await expect(regiao(page)).toContainText('7 min devolvidos.');
  await expect(texto(page, '7 min devolvidos.')).toBeVisible();
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:01.')).toBeVisible();
  await semVolta(page);
  await expect(titulo(page)).toBeFocused();
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:27:00', 1]]);
  await app.irPara(page, em(14, 29), 'passo');
  await expect(texto(page, '7 min devolvidos.')).toBeVisible();
  await botao(page, 'Pausar').click();
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
});

test('E07-REQ-28: devolver às 14:31 a pausa aberta: volta a contar com "Faltam 30:00" e termina às 15:01', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 20), em(14, 31, 1));
  await app.irPara(page, em(14, 31));
  await botao(page, ESTUDANDO).click();
  await expect(contagem(page)).toHaveText('Faltam 30:00 para terminar.');
  await expect(texto(page, '11 min devolvidos.')).toBeVisible();
  await app.irPara(page, em(15, 1));
  await expect(regiao(page)).toHaveText(TERMINOU);
});

test('E07-REQ-28/10: devolver às 15:10 a pausa aberta: "50 min devolvidos." e o fim na região de status; nenhuma aba avisa o fim', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await pausado(app, page, em(15, 10));
  for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  await botao(page, ESTUDANDO).click();
  await expect(regiao(page).locator('p')).toHaveText(['50 min devolvidos.', TERMINOU]);
  await semVolta(page);
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);
  await app.irPara(page, em(15, 10, 10), 'passo');
  await expect(outra).toHaveTitle('Registrar bloco · Studly');
  await app.irPara(page, em(15, 12), 'passo');
  await nadaMais(page);
  for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true]]);
});

test('E07-REQ-10: a outra aba só busca no fim antigo, e a devolução já tinha terminado o cronômetro: ela não avisa o fim', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await sete(app, page);
  await expect(texto(outra, VOLTA)).toBeVisible();
  await app.irPara(page, em(15, 7));
  await outra.route(PROXIMO, (r) => r.abort());
  await botao(page, ESTUDANDO).click();
  await expect(regiao(page)).toContainText(TERMINOU);
  await app.irPara(page, em(15, 7, 59));
  await outra.unroute(PROXIMO);
  await app.irPara(page, em(15, 8));
  await expect(outra).toHaveTitle('Registrar bloco · Studly');
  await nadaMais(outra);
  for (const p of [page, outra]) expect((await avisos(p)).map(([t]) => t)).toEqual([PAUSADO, DE_VOLTA]);
});

test('E07-REQ-28: devolver em duas abas grava uma devolução; outra pausa tira o botão', async ({ page, app, context }) => {
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await sete(app, page);
  await expect(texto(outra, VOLTA)).toBeVisible();
  await botao(page, ESTUDANDO).click();
  await expect(texto(page, '7 min devolvidos.')).toBeVisible();
  await botao(outra, ESTUDANDO).click();
  await semVolta(outra);
  await expect(aviso(outra)).toHaveCount(0);
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:27:00', 1]]);
  app.semUso(em(14, 40), em(14, 46));
  await app.irPara(page, em(14, 47));
  await expect(botao(page, ESTUDANDO)).toBeVisible();
  await expect(texto(page, '7 min devolvidos.')).toHaveCount(0);
  await botao(page, 'Pausar').click();
  await expect(contagem(page)).toContainText('pausado por você às 14:47');
  await semVolta(page);
});

test('E07-REQ-28: servidor parado: texto de falha, estado igual, foco no botão; depois dá certo. Em envio, botões desabilitados', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await page.route('**/devolver', (r) => r.abort());
  await botao(page, ESTUDANDO).click();
  await expect(aviso(page)).toHaveText('Não consegui devolver o tempo. Confira se o app ainda está rodando e tente de novo.');
  await expect(texto(page, VOLTA)).toBeVisible();
  await expect(contagem(page)).toHaveText('Faltam 40:00 para terminar.');
  await expect(botao(page, ESTUDANDO)).toBeFocused();
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:27:00', 0]]);
  await page.unroute('**/devolver');

  let pedidos = 0;
  const soltar = Promise.withResolvers<void>();
  await page.route('**/devolver', async (r) => {
    pedidos++;
    await soltar.promise;
    await r.continue();
  });
  await botao(page, ESTUDANDO).dblclick({ force: true });
  await expect(botao(page, ESTUDANDO)).toBeDisabled();
  await expect(botao(page, 'Pausar')).toBeDisabled();
  // O usuário já foi a outro lugar: o foco fica lá.
  await botao(page, 'Meu ciclo').focus();
  soltar.resolve();
  await expect(texto(page, '7 min devolvidos.')).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
  await expect(botao(page, 'Meu ciclo')).toBeFocused();
  expect(pedidos).toBe(1);
});

test('E07-REQ-28: corrigido às 14:55 e devolvido sem continuar: o campo passa de 38 para 45, sem ajuste, e segue pausado', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await app.irPara(page, em(14, 50));
  await abrir(page);
  await salvar(page);
  await app.irPara(page, em(14, 55));
  await botao(page, 'Corrigir registro').click();
  await expect(tempo(page)).toHaveValue('38');
  await expect(texto(page, VOLTA)).toBeVisible();
  await page.reload();
  await expect(tempo(page)).toHaveValue('38');
  await botao(page, ESTUDANDO).click();
  await expect(tempo(page)).toHaveValue('45');
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:50. Faltam 11:00.');
  await page.reload();
  await expect(tempo(page)).toHaveValue('45');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Bloco registrado');
  await expect(resumo(page)).not.toContainText('Pausas');
  expect(tempos(app)).toEqual([[45, 0]]);
  // Corrigir de novo: o campo traz o tempo gravado.
  await botao(page, 'Corrigir registro').click();
  await expect(tempo(page)).toHaveValue('45');
});

test('E07-REQ-28: devolvido antes do registro, que gravou menos que o contado: corrigir mostra o gravado, e não o contado', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await botao(page, ESTUDANDO).click();
  await expect(texto(page, '7 min devolvidos.')).toBeVisible();
  await app.irPara(page, em(14, 41));
  await abrir(page);
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await campo(page, c).fill(v);
  await page.route('**/registrar', (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await page.unroute('**/registrar');
  await app.irPara(page, em(14, 45));
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Bloco registrado');
  expect(tempos(app)).toEqual([[36, 0]]);
  await botao(page, 'Corrigir registro').click();
  // Contado: 40.
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:45. Faltam 16:00.');
  await expect(tempo(page)).toHaveValue('36');
  await page.reload();
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:45. Faltam 16:00.');
  await expect(tempo(page)).toHaveValue('36');
});

const preencher = async (p: Page) => {
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await campo(p, c).fill(v);
};
const falhaAoSalvar = async (p: Page) => {
  await botao(p, 'Salvar registro').click();
  await expect(aviso(p)).toContainText('Não consegui salvar o registro.');
};

test('BUG-13: salvar falha às 14:50 com 25, e "Eu estava estudando" devolve 20 min: o campo volta a seguir o cronômetro, e grava 45 sem ajuste', async ({ page, app }) => {
  await preparar(app, page);
  app.semUso(em(14, 20), em(14, 40));
  await app.irPara(page, em(14, 50));
  await abrir(page);
  await preencher(page);
  await page.route('**/registrar', (r) => r.abort());
  await falhaAoSalvar(page);
  await page.unroute('**/registrar');
  await expect(tempo(page)).toHaveValue('25');
  await botao(page, ESTUDANDO).click();
  await expect(tempo(page)).toHaveValue('45');
  await expect(texto(page, CONTADO)).toBeVisible();
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Bloco registrado');
  expect(tempos(app)).toEqual([[45, 0]]);
});

/** Servidor fora das 14:20 às 14:50, sem uso do computador. Salvar falha às 14:50 com 45 no campo, e o servidor volta. */
async function falhaComServidorFora(app: App, p: Page) {
  await preparar(app, p);
  await app.irPara(p, em(14, 20));
  await abrir(p);
  await preencher(p);
  app.semUso(em(14, 20), em(14, 50));
  await app.fechar();
  await app.irPara(p, em(14, 50));
  await expect(tempo(p)).toHaveValue('45');
  await falhaAoSalvar(p);
  await expect(tempo(p)).toHaveValue('45');
  await app.abrir(em(14, 50));
}

test('BUG-14/20: a ausência descoberta depois da falha solta o campo: de 45 para 15, sem ajuste, com a pausa no resumo', async ({ page, app }) => {
  await falhaComServidorFora(app, page);
  await app.irPara(page, em(14, 50, 10), 'passo');
  await expect(tempo(page)).toHaveValue('15');
  await expect(texto(page, CONTADO)).toBeVisible();
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Pausas: 30 min por inatividade.');
  expect(tempos(app)).toEqual([[15, 0]]);
});

test('BUG-20: o mesmo, salvando antes de a tela se atualizar: grava 15 sem ajuste e sem aviso', async ({ page, app }) => {
  await falhaComServidorFora(app, page);
  await expect(tempo(page)).toHaveValue('45');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Pausas: 30 min por inatividade.');
  await expect(aviso(page)).toHaveCount(0);
  expect(tempos(app)).toEqual([[15, 0]]);
});

test('BUG-16/18: solto, o campo segue o cronômetro; outro envio que falha às 14:55 fixa 19, e grava 19 às 14:58', async ({ page, app }) => {
  await falhaComServidorFora(app, page);
  await app.irPara(page, em(14, 51), 'passo');
  await botao(page, 'Continuar').click();
  await expect(contagem(page)).toHaveText('Faltam 41:00 para terminar.');
  await app.irPara(page, em(14, 55));
  await expect(tempo(page)).toHaveValue('19');
  await page.route('**/registrar', (r) => r.abort());
  await falhaAoSalvar(page);
  await page.unroute('**/registrar');
  await expect(tempo(page)).toHaveValue('19');
  await app.irPara(page, em(14, 58));
  await expect(contagem(page)).toHaveText('Faltam 34:00 para terminar.');
  await expect(tempo(page)).toHaveValue('19');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Bloco registrado');
  expect(tempos(app)).toEqual([[19, 0]]);
});

test('BUG-16: solto de vez: o campo segue o cronômetro mesmo quando o contado volta a passar dos 45 do envio, e depois de recarregar', async ({ page, app }) => {
  await falhaComServidorFora(app, page);
  await app.irPara(page, em(14, 51), 'passo');
  await botao(page, 'Continuar').click();
  await expect(contagem(page)).toHaveText('Faltam 41:00 para terminar.');
  await app.irPara(page, em(15, 25));
  await expect(tempo(page)).toHaveValue('49');
  await page.reload();
  await expect(tempo(page)).toHaveValue('49');
});

test('E07-REQ-28: corrigido e com o tempo mudado à mão: devolver não mexe no campo', async ({ page, app }) => {
  await preparar(app, page);
  await sete(app, page);
  await app.irPara(page, em(14, 50));
  await abrir(page);
  await salvar(page);
  await botao(page, 'Corrigir registro').click();
  await tempo(page).fill('30');
  await botao(page, ESTUDANDO).click();
  await expect(contagem(page)).toContainText('Faltam 11:00.');
  await expect(tempo(page)).toHaveValue('30');
});

test('E07-REQ-29: app fechado das 14:20 às 9:00: pausado desde ontem, à espera de "Continuar"', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await page.goto('about:blank');
  await app.fecharAte(em(9, 0, 0, 1));
  await app.irPara(page, em(9, 0, 0, 1));
  await page.goto(app.url);
  await expect(contagem(page)).toHaveText('Cronômetro pausado: sem uso do computador desde ontem, às 14:20. Faltam 41:00.');
  await botao(page, 'Continuar').click();
  await expect(texto(page, 'Você ficou 1120 min sem usar o computador, de ontem, às 14:20, até hoje, às 09:00. Esse tempo não conta.')).toBeVisible();
  await expect(contagem(page)).toHaveText('Faltam 41:00 para terminar.');
});

test('E07-REQ-30: o computador não informa o uso: aviso depois de três falhas, que some quando ele volta a informar', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 10));
  app.semInformar(true);
  await app.irPara(page, em(14, 11));
  await expect(contagem(page)).toHaveText('Faltam 50:00 para terminar.');
  await expect(texto(page, SEM_DETECCAO)).toHaveCount(0);
  await app.irPara(page, em(14, 11, 30));
  await expect(texto(page, SEM_DETECCAO)).toBeVisible();
  await expect(contagem(page)).toHaveText('Faltam 49:30 para terminar.');
  app.semInformar(false);
  await app.irPara(page, em(14, 12));
  await expect(texto(page, SEM_DETECCAO)).toHaveCount(0);
  app.semInformar(true);
  await app.irPara(page, em(15, 1), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  await expect(texto(page, SEM_DETECCAO)).toHaveCount(0);
  expect(pausas(app)).toEqual([]);
});

test('BUG-04/07: reaberto às 16:00 com a leitura do uso falhando: pausado desde 14:20, e não terminado', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await page.goto('about:blank');
  app.semInformar(true);
  await app.fecharAte(em(16, 0));
  await app.irPara(page, em(16, 0));
  await page.goto(app.url);
  await expect(contagem(page)).toHaveText(DESDE_1420);
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect(botao(page, 'Continuar')).toBeVisible();
  await expect(botao(page, ESTUDANDO)).toBeVisible();
  await expect(texto(page, SEM_DETECCAO)).toHaveCount(0);
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', null, 0]]);
});

test('BUG-10/11: página aberta desde antes, e a primeira leitura das 16:00 falha: avisa a pausa, e não o fim; às 16:42, o fim, uma vez', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await app.irPara(page, em(14, 20));
  await app.fechar();
  app.semInformar(true);
  await app.abrir(em(16, 0));
  await app.irPara(page, em(16, 0));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await expect(contagem(page)).toHaveText(DESDE_1420);
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, false]]);
  app.semInformar(false);
  await app.irPara(page, em(16, 1), 'passo');
  await expect(contagem(page)).toHaveText(DESDE_1420);
  await botao(page, 'Continuar').click();
  await expect(contagem(page)).toHaveText('Faltam 41:00 para terminar.');
  await app.irPara(page, em(16, 41, 59));
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, true]]);
  await app.irPara(page, em(16, 42), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [TERMINADO, false]]);
  await expect(regiao(page)).toHaveText(TERMINOU);
  await app.irPara(page, em(16, 43), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, true], [TERMINADO, false]]);
});

test('BUG-41/43: a detecção cai às 14:24:10, com a página aberta: nenhum aviso de pausa, o texto às 14:25:00, e o fim às 15:01', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 20), em(14, 24, 10));
  await app.irPara(page, em(14, 24, 10));
  app.semInformar(true);
  await app.irPara(page, em(14, 24, 59));
  await expect(contagem(page)).toHaveText('Faltam 36:01 para terminar.');
  await expect(texto(page, SEM_DETECCAO)).toHaveCount(0);
  await app.irPara(page, em(14, 25), 'passo');
  await app.irPara(page, em(14, 25, 10), 'passo');
  await expect(texto(page, SEM_DETECCAO)).toBeVisible();
  await expect(contagem(page)).toHaveText('Faltam 35:50 para terminar.');
  await app.irPara(page, em(15, 0, 59));
  await nadaMais(page);
  expect(await avisos(page)).toEqual([]);
  await app.irPara(page, em(15, 1), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, false]]);
  expect(pausas(app)).toEqual([]);
});

/** Fecha o app às 14:20 com as páginas abertas, e o abre em `quando` com a leitura falhando. O último uso foi às 14:24:50. */
async function reabrirFalhando(app: App, p: Page, quando: Date, volta = em(14, 40)) {
  await app.irPara(p, em(14, 20));
  await app.fechar();
  app.semUso(em(14, 24, 50), volta);
  app.semInformar(true);
  await app.abrir(quando);
  await app.irPara(p, quando);
  await expect(contagem(p)).toHaveText(DESDE_1420);
  app.semInformar(false);
}

test('BUG-48/49/54: reaberto às 14:35 com uma falha, com duas abas: o começo da pausa muda, e cada aba avisa a pausa e a volta uma vez', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await reabrirFalhando(app, page, em(14, 35));
  const duas = [page, outra];
  for (const p of duas) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  await app.irPara(page, em(14, 35, 30), 'passo');
  await app.irPara(page, em(14, 35, 40), 'passo');
  for (const p of duas) {
    await expect(contagem(p)).toHaveText('Cronômetro pausado: sem uso do computador desde 14:24. Faltam 36:10.');
    await nadaMais(p);
    expect(await avisos(p)).toEqual([[PAUSADO, false]]);
    expect((await notificacoes(p))[0].body).toBe('Sem uso do computador desde 14:20. Esse tempo não conta.');
  }
  await app.irPara(page, em(14, 41), 'passo');
  for (const p of duas) {
    await expect(contagem(p)).toHaveText('Faltam 35:10 para terminar.');
    await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true], [DE_VOLTA, false]]);
  }
  expect(pausas(app)).toEqual([['inatividade', '14:24:50', '14:40:00', 0]]);
});

test('BUG-50/55/57: reaberto às 14:26 com uma falha: a leitura certa tira a pausa e fecha o aviso, sem outro; a pausa das 14:29:50 avisa', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await reabrirFalhando(app, page, em(14, 26));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await app.irPara(page, em(14, 26, 30), 'passo');
  await expect(contagem(page)).toHaveText('Faltam 34:30 para terminar.');
  await expect(page).toHaveTitle('35 min · Studly');
  await semVolta(page);
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);
  await app.irPara(page, em(14, 29, 40), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, true]]);
  await app.irPara(page, em(14, 30), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [PAUSADO, false]]);
  expect(pausas(app)).toEqual([['inatividade', '14:24:50', null, 0]]);
});

test('BUG-56: o mesmo depois de uma ausência já avisada: "Cronômetro de volta" não se repete, nem na aba aberta durante a pausa provisória', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 8), em(14, 15));
  await app.irPara(page, em(14, 14));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await app.irPara(page, em(14, 16));
  const antes = [[PAUSADO, true], [DE_VOLTA, true]];
  await expect.poll(async () => (await avisos(page)).length).toBe(2);
  await app.irPara(page, em(14, 20));
  await app.fechar();
  app.semUso(em(14, 24, 50), em(14, 40));
  app.semInformar(true);
  await app.abrir(em(14, 26));
  await app.irPara(page, em(14, 26));
  await expect.poll(() => avisos(page)).toEqual([...antes, [PAUSADO, false]]);
  const outra = await outraAba(app, context);
  await expect(contagem(outra)).toContainText('Cronômetro pausado: sem uso do computador desde 14:20.');
  app.semInformar(false);
  await app.irPara(page, em(14, 26, 30), 'passo');
  await app.irPara(page, em(14, 26, 40), 'passo');
  for (const p of [page, outra]) await expect(contagem(p)).toHaveText('Faltam 41:20 para terminar.');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([...antes, [PAUSADO, true]]);
  expect(await avisos(outra)).toEqual([]);
  await app.irPara(page, em(14, 30), 'passo');
  await expect.poll(() => avisos(page)).toEqual([...antes, [PAUSADO, true], [PAUSADO, false]]);
  await expect.poll(() => avisos(outra)).toEqual([[PAUSADO, false]]);
});

test('BUG-55/56: a volta de antes não chegou a ser vista, e a pausa provisória sai: "Cronômetro de volta" não sai atrasada', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 8), em(14, 15));
  await app.irPara(page, em(14, 14));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(14, 20));
  await app.fechar();
  app.semUso(em(14, 24, 50), em(14, 40));
  app.semInformar(true);
  await app.abrir(em(14, 26));
  await page.unroute(PROXIMO);
  await app.irPara(page, em(14, 26));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [PAUSADO, false]]);
  app.semInformar(false);
  await app.irPara(page, em(14, 26, 30), 'passo');
  await expect(contagem(page)).toHaveText('Faltam 41:30 para terminar.');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, true], [PAUSADO, true]]);
});

test('BUG-57: "Continuar" numa pausa que já tinha saído: a ausência seguinte, com o mesmo id, avisa a pausa e a volta, uma vez em cada aba', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await reabrirFalhando(app, page, em(14, 26), em(14, 33));
  const duas = [page, outra];
  for (const p of duas) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  const [{ id }] = consultar(app, 'SELECT id FROM pausa');
  // A leitura certa tira a pausa, mas esta aba ainda a mostra.
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(14, 26, 30), 'passo');
  await expect(contagem(page)).toHaveText(DESDE_1420);
  expect(pausas(app)).toEqual([]);
  await botao(page, 'Continuar').click();
  await expect(contagem(page)).toHaveText('Faltam 34:30 para terminar.');
  await page.unroute(PROXIMO);
  await app.irPara(page, em(14, 26, 50), 'passo');
  for (const p of duas) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true]]);
  // O clique valeu como uso: a ausência se mede dele.
  await app.irPara(page, em(14, 31, 40), 'passo');
  expect(consultar(app, 'SELECT id, inicio_em FROM pausa')).toEqual([{ id, inicio_em: '2026-12-24T14:26:30' }]);
  for (const p of duas) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true], [PAUSADO, false]]);
  await app.irPara(page, em(14, 33, 40), 'passo');
  for (const p of duas) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true], [PAUSADO, true], [DE_VOLTA, false]]);
  await app.irPara(page, em(14, 35), 'passo');
  for (const p of duas) {
    await nadaMais(p);
    expect(await avisos(p)).toEqual([[PAUSADO, true], [PAUSADO, true], [DE_VOLTA, false]]);
  }
});

test('E07-REQ-10: com permissão: uma notificação ao pausar, que fica na tela, e uma ao voltar, que fecha a primeira', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  const [{ id }] = consultar(app, "SELECT id FROM bloco_planejado WHERE estado = 'em_andamento'");
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(page, em(14, 26));
  const tag = (t: string) => `studly-${id}-2026-12-24T14:05:00-${t}-1`;
  const pausa = { titulo: PAUSADO, body: 'Sem uso do computador desde 14:20. Esse tempo não conta.', tag: tag('pausou') };
  await expect.poll(() => notificacoes(page)).toEqual([{ ...pausa, fechada: false }]);
  expect(await page.evaluate(() => window.notificacoes[0].opcoes)).toEqual(['body', 'requireInteraction', 'tag']);
  await app.irPara(page, em(14, 26, 50), 'passo');
  expect(await avisos(page)).toEqual([[PAUSADO, false]]);
  await app.irPara(page, em(14, 28));
  const volta = {
    titulo: DE_VOLTA,
    body: '7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco.',
    tag: tag('voltou'),
  };
  await expect.poll(() => notificacoes(page)).toEqual([{ ...pausa, fechada: true }, { ...volta, fechada: false }]);
  expect(await page.evaluate(() => window.notificacoes[1].opcoes)).toEqual(['body', 'tag']);
  await app.irPara(page, em(14, 40), 'passo');
  expect(await avisos(page)).toEqual([[PAUSADO, true], [DE_VOLTA, false]]);
  // Termina: fecha a da volta e avisa o fim.
  await app.irPara(page, em(15, 8));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [DE_VOLTA, true], [TERMINADO, false]]);
});

test('E07-REQ-10: a página só percebe depois da volta: uma notificação, a da volta; recarregar não repete', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(page, em(14, 28));
  await expect.poll(() => avisos(page)).toEqual([[DE_VOLTA, false]]);
  await page.reload();
  await expect(texto(page, VOLTA)).toBeVisible();
  await app.irPara(page, em(14, 30), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([]);
});

for (const [nome, fazer] of [
  ['"Continuar"', (p: Page) => botao(p, 'Continuar').click()],
  ['"Eu estava estudando"', (p: Page) => botao(p, ESTUDANDO).click()],
  ['desfazer', (p: Page) => botao(p, 'Desfazer início').click()],
  ['registrar', async (p: Page) => (await abrir(p), await salvar(p))],
] as const) {
  test(`E07-REQ-10: a pausa termina por ${nome} em uma aba: "Cronômetro pausado" fecha nas duas, e nenhuma avisa a volta`, async ({ page, app, context }) => {
    await preparar(app, page, 'granted');
    const outra = await outraAba(app, context);
    await pausado(app, page);
    for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
    await fazer(page);
    await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);
    await app.irPara(page, em(14, 26, 10), 'passo');
    await expect.poll(() => avisos(outra)).toEqual([[PAUSADO, true]]);
    await app.irPara(page, em(14, 28), 'passo');
    await nadaMais(outra);
    for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true]]);
  });
}

for (const [nome, rota, devolvida] of [['Continuar', '**/continuar', 0], [ESTUDANDO, '**/devolver', 1]] as const) {
  test(`BUG-24: "${nome}" falha sem chegar ao servidor, e o uso volta depois: as duas abas avisam a volta, uma vez`, async ({ page, app, context }) => {
    await preparar(app, page, 'granted');
    const outra = await outraAba(app, context);
    app.semUso(em(14, 20), em(14, 27));
    await app.irPara(page, em(14, 26));
    for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
    await page.route(rota, (r) => r.abort());
    await botao(page, nome).click();
    await expect(aviso(page)).toContainText('Confira se o app ainda está rodando e tente de novo.');
    await app.irPara(page, em(14, 27), 'passo');
    for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true], [DE_VOLTA, false]]);
    expect((await notificacoes(outra))[1].body).toBe('7 min sem uso do computador não contam. Se estava estudando, devolva o tempo na tela do bloco.');
    await app.irPara(page, em(14, 29), 'passo');
    await nadaMais(outra);
    for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true], [DE_VOLTA, false]]);
    expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:27:00', 0]]);
  });

  test(`BUG-25: "${nome}" é atendido, e só a resposta se perde: nenhuma aba avisa a volta`, async ({ page, app, context }) => {
    await preparar(app, page, 'granted');
    const outra = await outraAba(app, context);
    app.semUso(em(14, 20), em(14, 27));
    await app.irPara(page, em(14, 26));
    for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
    await page.route(rota, async (r) => {
      await r.fetch();
      await r.abort();
    });
    await botao(page, nome).click();
    await expect(aviso(page)).toContainText('Confira se o app ainda está rodando e tente de novo.');
    await app.irPara(page, em(14, 27), 'passo');
    for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, true]]);
    await app.irPara(page, em(14, 29), 'passo');
    await nadaMais(outra);
    for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true]]);
    expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:26:00', devolvida]]);
  });
}

/** Clica em "Continuar" e deixa o pedido preso até o teste dizer. */
const clicarEPrender = async (p: Page) => {
  const [chegou, soltar] = [Promise.withResolvers<void>(), Promise.withResolvers<'abort' | 'continue'>()];
  await p.route('**/continuar', async (r) => {
    chegou.resolve();
    await r[await soltar.promise]();
  });
  await botao(p, 'Continuar').click();
  await chegou.promise;
  // O aviso do clique chega à outra aba.
  await nadaMais(p);
  return soltar.resolve;
};
test('BUG-26: o clique de uma aba falha depois de outra ter clicado, e o da outra dá certo: nenhuma avisa a volta', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await pausado(app, page);
  for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  const daPrimeira = await clicarEPrender(page);
  const daSegunda = await clicarEPrender(outra);
  daPrimeira('abort');
  await expect(aviso(page)).toContainText('Não consegui continuar o cronômetro.');
  await app.irPara(page, em(14, 26, 5), 'passo');
  daSegunda('continue');
  await expect(botao(outra, 'Pausar')).toBeVisible();
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:26:05', 0]]);
  await app.irPara(page, em(14, 26, 20), 'passo');
  await expect(contagem(page)).toHaveText('Faltam 40:45 para terminar.');
  await nadaMais(page);
  for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true]]);
});

test('BUG-26: o clique da segunda aba falha antes, e o da primeira dá certo depois: nenhuma avisa a volta', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await pausado(app, page);
  for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  const daPrimeira = await clicarEPrender(page);
  const daSegunda = await clicarEPrender(outra);
  daSegunda('abort');
  await expect(aviso(outra)).toContainText('Não consegui continuar o cronômetro.');
  await app.irPara(page, em(14, 26, 5), 'passo');
  daPrimeira('continue');
  await expect(botao(page, 'Pausar')).toBeVisible();
  expect(pausas(app)).toEqual([['inatividade', '14:20:00', '14:26:05', 0]]);
  await app.irPara(page, em(14, 26, 25), 'passo');
  await expect(contagem(outra)).toHaveText('Faltam 40:40 para terminar.');
  await nadaMais(outra);
  for (const p of [page, outra]) expect(await avisos(p)).toEqual([[PAUSADO, true]]);
});

test('E07-REQ-10: a pausa terminou ao salvar, e o registro foi corrigido em seguida: a outra aba não avisa a volta', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await pausado(app, page);
  for (const p of [page, outra]) await expect.poll(() => avisos(p)).toEqual([[PAUSADO, false]]);
  await abrir(page);
  await salvar(page);
  await botao(page, 'Corrigir registro').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect.poll(() => avisos(outra)).toEqual([[PAUSADO, true]]);
  await app.irPara(page, em(14, 26, 10), 'passo');
  await expect(outra).toHaveTitle('Pausado · Studly');
  await nadaMais(outra);
  expect(await avisos(outra)).toEqual([[PAUSADO, true]]);
});

test('E07-REQ-10: "Pausar" com a tela ainda contando e bloco apagado também fecham "Cronômetro pausado"', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 19));
  // Esta aba não fica sabendo da pausa automática: ainda oferece "Pausar".
  await outra.route(PROXIMO, (r) => r.abort());
  await pausado(app, page);
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await outra.unroute(PROXIMO);
  await botao(outra, 'Pausar').click();
  await expect(contagem(outra)).toContainText('pausado por você às 14:26');
  expect(await avisos(outra)).toEqual([]);
  await app.irPara(page, em(14, 26, 10), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);

  // Continua, fica sem uso de novo, e a matéria do bloco sai do edital.
  await botao(outra, 'Continuar').click();
  await app.irPara(page, em(14, 33));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [PAUSADO, false]]);
  await app.put('edital', { modo: 'aba', edital: [{ ...PORTUGUES, nome: 'Direito' }] });
  await app.irPara(page, em(14, 33, 10), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [PAUSADO, true]]);
});

test('E07-REQ-10: volta sozinho já sem permissão: a da pausa fecha, e nenhuma outra sai', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 20), em(14, 27));
  await app.irPara(page, em(14, 26));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await page.evaluate(() => Object.assign(window.Notification, { permission: 'denied' }));
  await app.irPara(page, em(14, 28));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);
  await page.evaluate(() => Object.assign(window.Notification, { permission: 'granted' }));
  await app.irPara(page, em(14, 29), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, true]]);
});

test('E07-REQ-10: "Cronômetro de volta" fecha ao devolver e ao começar outra pausa', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await sete(app, page);
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [DE_VOLTA, false]]);
  await botao(page, 'Pausar').click();
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true], [DE_VOLTA, true]]);
  await botao(page, 'Continuar').click();
  app.semUso(em(14, 40), em(14, 46));
  await app.irPara(page, em(14, 47));
  await expect.poll(async () => (await avisos(page)).slice(2)).toEqual([[DE_VOLTA, false]]);
  await botao(page, ESTUDANDO).click();
  await expect.poll(async () => (await avisos(page)).slice(2)).toEqual([[DE_VOLTA, true]]);
});

test('E07-REQ-10/27: 30 min ou mais, com o uso de volta e depois com o servidor sem resposta: a notificação fica até o clique', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 20), em(14, 55));
  await app.irPara(page, em(14, 26));
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, false]]);
  await app.irPara(page, em(15, 0));
  await expect(contagem(page)).toHaveText(DESDE_1420);
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(15, 5), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[PAUSADO, false]]);
  await page.unroute(PROXIMO);
  await botao(page, 'Continuar').click();
  await expect.poll(() => avisos(page)).toEqual([[PAUSADO, true]]);
  await expect(contagem(page)).toHaveText('Faltam 41:00 para terminar.');
});

test('E07-REQ-10: servidor sem resposta no fim, com o cronômetro pausado: o aviso falso fecha, e saem a pausa e o fim verdadeiro', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 50), em(15, 10));
  await app.irPara(page, em(14, 52));
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(15, 1));
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, false]]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 1, 10), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, true], [PAUSADO, false]]);
  await app.irPara(page, em(15, 10, 30));
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, true], [PAUSADO, true], [DE_VOLTA, false]]);
  await app.irPara(page, em(15, 21));
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, true], [PAUSADO, true], [DE_VOLTA, true], [TERMINADO, false]]);
});

test('E07-REQ-10 / BUG-44: duas falhas aos 5 min, e o fim avisado antes da leitura certa: ele fecha, sai a pausa, e o fim verdadeiro avisa uma vez', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  app.semUso(em(14, 55, 40), em(15, 2));
  await app.irPara(page, em(15, 0, 38));
  app.semInformar(true);
  await app.irPara(page, em(15, 0, 40), 'passo');
  app.semInformar(false);
  await app.irPara(page, em(15, 1), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, false]]);
  await app.irPara(page, em(15, 1, 10), 'passo');
  await app.irPara(page, em(15, 1, 20), 'passo');
  await expect.poll(() => avisos(page)).toEqual([[TERMINADO, true], [PAUSADO, false]]);
  expect(pausas(app)).toEqual([['inatividade', '14:55:40', null, 0]]);
  await app.irPara(page, em(15, 1, 50), 'passo');
  await botao(page, 'Continuar').click();
  await expect(contagem(page)).toHaveText('Faltam 05:20 para terminar.');
  await app.irPara(page, em(15, 7, 9), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual([[TERMINADO, true], [PAUSADO, true]]);
  await app.irPara(page, em(15, 7, 10), 'passo');
  const fim = [[TERMINADO, true], [PAUSADO, true], [TERMINADO, false]];
  await expect.poll(() => avisos(page)).toEqual(fim);
  await app.irPara(page, em(15, 8), 'passo');
  await nadaMais(page);
  expect(await avisos(page)).toEqual(fim);
});
