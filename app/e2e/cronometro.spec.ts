// E2E da história 7.1 (contar o bloco com o cronômetro), com o servidor de verdade e banco temporário. O
// teste manda nos dois relógios: o do servidor e o da página ficam parados entre um `irPara` e outro.
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { consultar, noBanco, test, type App } from './app.ts';
import { notificacoes, simular } from './notificacao.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const painel = (p: Page) => p.locator('.proximo');
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const opcao = (p: Page, name: string) => p.getByRole('radio', { name, exact: true });
const texto = (p: Page, t: string) => p.getByText(t, { exact: true });
const regiao = (p: Page) => painel(p).getByRole('status');
const resumo = (p: Page) => p.locator('.resumo');
const aviso = (p: Page) => p.getByRole('alert');
const contagem = (p: Page) => p.getByRole('timer');
const formulario = (p: Page) => p.getByRole('form', { name: 'Registro do bloco' });
const tempo = (p: Page) => campo(p, 'Tempo de estudo');

const [SEM, COM] = ['Sem cronômetro', 'Com cronômetro'];
const NOTA = 'Quando terminar, registre o resultado. Leva uns 10 segundos.';
const TERMINOU = 'O cronômetro terminou com 56 min. Registre o bloco.';
const REGISTRAR_TITULO = 'Registrar bloco · Studly';
const AVISAR = 'Avisar quando pausar ou terminar';
const ACEITA = 'O aviso vai aparecer quando o cronômetro pausar ou terminar.';
const NEGADA = 'O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba.';
const CONTADO = 'Contado pelo cronômetro. Se mudar, o registro fica marcado como ajustado.';
const DIGITADO = 'Em minutos, como 42, ou 1h10.';
const PROXIMO = '**/api/proximo';

/** Hora de 24 de dezembro de 2026, ou de `d` dias depois. */
const em = (h: number, min: number, s = 0, d = 0) => new Date(2026, 11, 24 + d, h, min, s);
test.use({ horaInicial: em(14, 5) });

const PORTUGUES = { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [{ nome: 'Sintaxe', topicos: [{ nome: 'Concordância' }] }] };
/**
 * A tela inicial com o próximo bloco, de 56 min e sem leitura: uma matéria só, com limite de 56 min por dia e
 * um registro bom de dois dias antes. A página fica parada na hora do servidor.
 */
async function abrirApp(app: App, p: Page, permissao: NotificationPermission = 'denied') {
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
  await abrirPagina(app, p, permissao);
}
async function abrirPagina(app: App, p: Page, permissao: NotificationPermission = 'denied') {
  await simular(p.context(), permissao);
  await p.clock.install({ time: em(14, 4) });
  await p.goto(app.url);
  await p.clock.pauseAt(em(14, 5));
  await expect(titulo(p)).toHaveText('Próximo bloco');
}
async function comecar(p: Page, com = COM) {
  await opcao(p, com).check();
  await botao(p, 'Começar').click();
  await expect(titulo(p)).toHaveText('Bloco em andamento');
}
/** Bloco de 56 min começado às 14:05:00 com cronômetro. */
async function preparar(app: App, p: Page, permissao?: NotificationPermission) {
  await abrirApp(app, p, permissao);
  await comecar(p);
}
async function outraAba(app: App, c: BrowserContext, esperado = 'Bloco em andamento') {
  const p = await c.newPage();
  await p.goto(app.url);
  await expect(titulo(p)).toHaveText(esperado);
  return p;
}
const pausar = async (p: Page) => {
  await botao(p, 'Pausar').click();
  await expect(botao(p, 'Continuar')).toBeEnabled();
};
const continuar = async (p: Page) => {
  await botao(p, 'Continuar').click();
  await expect(botao(p, 'Pausar')).toBeEnabled();
};
const abrir = async (p: Page) => {
  await botao(p, 'Registrar bloco').click();
  await expect(campo(p, 'Questões feitas')).toBeFocused();
};
async function preencher(p: Page) {
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await campo(p, c).fill(v);
}
const salvar = async (p: Page) => {
  await botao(p, 'Salvar registro').click();
  await expect(resumo(p)).toContainText('Bloco registrado');
};
const corrigir = async (p: Page) => {
  await botao(p, 'Corrigir registro').click();
  await expect(formulario(p)).toBeVisible();
};
const tempos = (app: App) => consultar(app, "SELECT minutos, ajustado FROM registro_bloco WHERE iniciado_em > '2026-12-24' ORDER BY id").map((r) => [r.minutos, r.ajustado]);
const pausas = (app: App) => consultar(app, 'SELECT inicio_em, fim_em FROM pausa ORDER BY id').map((r) => [r.inicio_em.slice(11), r.fim_em?.slice(11) ?? null]);
const semCronometro = async (p: Page) => {
  await expect(contagem(p)).toHaveCount(0);
  await expect(botao(p, 'Pausar')).toHaveCount(0);
  await expect(botao(p, 'Continuar')).toHaveCount(0);
};
/** Dá tempo a uma busca ou notificação que não deveria sair. */
const nadaMais = (p: Page) => p.waitForTimeout(250);
function contarBuscas(p: Page) {
  const c = { n: 0 };
  p.on('request', (r) => {
    if (r.method() === 'GET' && r.url().endsWith('/api/proximo')) c.n++;
  });
  return c;
}

test('E07-REQ-01/02: a primeira vez vem sem cronômetro; a opção marcada volta depois de recarregar; valor inválido ou ilegível, sem', async ({ page, app }) => {
  await abrirApp(app, page);
  const grupo = page.getByRole('group', { name: 'Cronômetro' });
  await expect(grupo.getByRole('radio')).toHaveCount(3);
  await expect(opcao(page, SEM)).toBeChecked();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  // Abaixo do filtro e acima de "Começar", que continua o único primário.
  const y = async (l: ReturnType<typeof botao>) => (await l.boundingBox())!.y;
  expect(await y(texto(page, 'Filtro no QConcursos'))).toBeLessThan(await y(grupo));
  expect(await y(grupo)).toBeLessThan(await y(botao(page, 'Começar')));
  await expect(page.locator('.btn.pri')).toHaveText(['Começar']);
  await opcao(page, COM).check();
  await page.reload();
  await expect(opcao(page, COM)).toBeChecked();
  for (const v of ['x', '']) {
    await page.evaluate((v) => localStorage.setItem('studly.cronometro', v), v);
    await page.reload();
    await expect(opcao(page, SEM)).toBeChecked();
  }
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('bloqueado'); } });
  });
  await page.reload();
  await expect(opcao(page, SEM)).toBeChecked();
  await comecar(page);
  await expect(contagem(page)).toHaveText('Faltam 56:00 para terminar.');
  // No meio do bloco não se escolhe nada.
  await expect(page.getByRole('radio')).toHaveCount(0);
});

test('E07-REQ-01: bloco sem assunto: sem o grupo, e começa sem cronômetro mesmo com a opção guardada', async ({ page, app }) => {
  await abrirApp(app, page);
  await opcao(page, COM).check();
  await page.route(PROXIMO, async (r) => {
    const corpo = await (await r.fetch()).json();
    await r.fulfill({ json: { estado: { ...corpo.estado, bloco: { ...corpo.estado.bloco, assunto: null } } } });
  });
  await page.reload();
  await expect(botao(page, 'Começar')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Cronômetro' })).toHaveCount(0);
  const pedido = page.waitForRequest('**/api/proximo/comecar');
  await botao(page, 'Começar').click();
  expect('cronometro' in (await pedido).postDataJSON()).toBe(false);
});

test('E07-REQ-04: sem cronômetro: o mesmo pedido, texto e título de antes, nenhuma busca em 2 min, `ajustado` 1', async ({ page, app }) => {
  await abrirApp(app, page);
  const pedido = page.waitForRequest('**/api/proximo/comecar');
  await comecar(page, SEM);
  expect(Object.keys((await pedido).postDataJSON()).sort()).toEqual(['assunto', 'duracao', 'leitura', 'materia']);
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:01.')).toBeVisible();
  await expect(page).toHaveTitle('Studly');
  await semCronometro(page);
  const buscas = contarBuscas(page);
  await app.irPara(page, em(14, 7), 'passo');
  await nadaMais(page);
  expect(buscas.n).toBe(0);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await expect(tempo(page)).toHaveValue('36');
  await expect(texto(page, DIGITADO)).toBeVisible();
  await preencher(page);
  const registro = page.waitForRequest('**/api/proximo/registrar');
  await salvar(page);
  expect('tempoContado' in (await registro).postDataJSON()).toBe(false);
  expect(tempos(app)).toEqual([[36, 1]]);
  expect(consultar(app, 'SELECT * FROM cronometro')).toEqual([]);
});

test('E07-REQ-05: às 14:19:40: contagem e título na tela inicial; só o título em "Meu ciclo"; acima do formulário aberto', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 19, 40));
  await expect(contagem(page)).toHaveText('Faltam 41:20 para terminar.');
  await expect(page).toHaveTitle('42 min · Studly');
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:01.')).toBeVisible();
  await expect(texto(page, NOTA)).toBeVisible();
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  await expect(botao(page, 'Pausar')).toHaveClass('btn');
  await app.irPara(page, em(14, 19, 41), 'passo');
  await expect(contagem(page)).toHaveText('Faltam 41:19 para terminar.');

  await botao(page, 'Meu ciclo').click();
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await semCronometro(page);
  await app.irPara(page, em(14, 20), 'passo');
  await expect(page).toHaveTitle('41 min · Studly');
  await botao(page, 'Voltar à tela inicial').click();

  await abrir(page);
  await expect(texto(page, NOTA)).toHaveCount(0);
  const y = async (l: ReturnType<typeof botao>) => (await l.boundingBox())!.y;
  for (const l of [contagem(page), botao(page, 'Pausar')]) expect(await y(l)).toBeLessThan(await y(formulario(page)));
  await pausar(page);
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
  await expect(formulario(page)).toBeVisible();
});

test('E07-REQ-05: a região de status só muda em pausar, continuar e terminar, não a cada segundo', async ({ page, app }) => {
  await preparar(app, page);
  await expect(regiao(page)).toHaveText('Cronômetro contando.');
  await regiao(page).evaluate((el) => {
    window.eventos = [];
    new MutationObserver(() => window.eventos.push(el.textContent!)).observe(el, { childList: true, subtree: true, characterData: true });
  });
  const eventos = () => page.evaluate(() => window.eventos);
  await app.irPara(page, em(14, 7), 'passo');
  await expect(contagem(page)).toHaveText('Faltam 54:00 para terminar.');
  expect(await eventos()).toEqual([]);
  await pausar(page);
  expect(await eventos()).toEqual(['Cronômetro pausado.']);
  await app.irPara(page, em(14, 8), 'passo');
  await continuar(page);
  expect(await eventos()).toEqual(['Cronômetro pausado.', 'Cronômetro contando.']);
  await app.irPara(page, em(15, 2));
  await expect(regiao(page)).toHaveText(TERMINOU);
  await app.irPara(page, em(15, 4), 'passo');
  expect(await eventos()).toEqual(['Cronômetro pausado.', 'Cronômetro contando.', TERMINOU]);
});

test('E07-REQ-06 a 09, 15 a 18 / INV-10: pausar às 14:20, continuar às 14:27, terminar às 15:08 e registrar 56 min', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
  await expect(texto(page, 'Começou às 14:05.')).toBeVisible();
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect(botao(page, 'Continuar')).toBeFocused();
  await app.irPara(page, em(14, 27));
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
  await continuar(page);
  await expect(botao(page, 'Pausar')).toBeFocused();
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:08.')).toBeVisible();
  await app.irPara(page, em(15, 7, 59));
  await expect(contagem(page)).toHaveText('Faltam 00:01 para terminar.');
  await expect(page).toHaveTitle('1 min · Studly');
  await app.irPara(page, em(15, 8), 'passo');
  await expect(regiao(page)).toHaveText(TERMINOU);
  await expect(texto(page, TERMINOU)).toBeVisible();
  await expect(page).toHaveTitle(REGISTRAR_TITULO);
  await expect(texto(page, 'Começou às 14:05.')).toBeVisible();
  await expect(texto(page, NOTA)).toHaveCount(0);
  await semCronometro(page);
  // O foco estava em "Pausar", que saiu.
  await expect(titulo(page)).toBeFocused();
  await abrir(page);
  await expect(tempo(page)).toHaveValue('56');
  await preencher(page);
  await salvar(page);
  await expect(resumo(page)).toContainText('Hoje conta como dia estudado. Pausas: 7 min suas.');
  await expect(page).toHaveTitle('Studly');
  expect(tempos(app)).toEqual([[56, 0]]);
  await botao(page, 'Minhas entregas').click();
  await expect(page.locator('main')).toContainText('56 min');
  await expect(page.locator('main')).not.toContainText('1 h 3 min');
});

test('E07-REQ-06/09: o dia vira com a página visível: "ontem" em até 10 s; continuado às 23:50, "de amanhã" sai depois da meia-noite', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(23, 59, 55));
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
  await app.irPara(page, em(0, 0, 5, 1), 'passo');
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você ontem, às 14:20. Faltam 41:00.');
  await app.irPara(page, em(23, 50, 0, 1));
  await continuar(page);
  await expect(texto(page, 'Começou ontem, às 14:05. Fim previsto: 00:31 de amanhã.')).toBeVisible();
  await app.irPara(page, em(0, 0, 10, 2), 'passo');
  await expect(texto(page, 'Começou em 24 de dezembro, às 14:05. Fim previsto: 00:31.')).toBeVisible();
});

test('E07-REQ-10: com permissão e duas abas: pausar e continuar não notificam; o fim, uma só; recarregar, nenhuma nova', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  const [{ id }] = consultar(app, "SELECT id FROM bloco_planejado WHERE estado = 'em_andamento'");
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(14, 27));
  await expect(outra).toHaveTitle('Pausado · Studly');
  await continuar(page);
  await app.irPara(page, em(15, 7, 50));
  await expect(outra).toHaveTitle('1 min · Studly');
  for (const p of [page, outra]) expect(await notificacoes(p)).toEqual([]);
  await app.irPara(page, em(15, 8));
  const unica = {
    titulo: 'Cronômetro terminado',
    body: 'Língua Portuguesa, Sintaxe: 56 min contados. Registre o resultado.',
    tag: `studly-${id}-2026-12-24T14:05:00-terminou`,
    fechada: false,
  };
  // A mesma identificação nas duas abas: o sistema mostra uma só.
  for (const p of [page, outra]) await expect.poll(() => notificacoes(p)).toEqual([unica]);
  expect(await page.evaluate(() => window.notificacoes[0].opcoes)).toEqual(['body', 'tag']);
  await app.irPara(page, em(15, 12), 'passo');
  for (const p of [page, outra]) expect(await notificacoes(p)).toEqual([unica]);
  await page.reload();
  await expect(texto(page, TERMINOU)).toBeVisible();
  await app.irPara(page, em(15, 14), 'passo');
  await nadaMais(page);
  expect(await notificacoes(page)).toEqual([]);
  // Sair de andamento fecha a da outra aba.
  await botao(page, 'Desfazer início').click();
  await expect.poll(async () => (await notificacoes(outra)).map((n) => n.fechada)).toEqual([true]);
});

test('E07-REQ-10: a conferência do fim acha o cronômetro pausado por outra aba: não notifica; notifica no fim verdadeiro', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await app.irPara(page, em(15, 0, 30));
  // Até o fim, esta aba não fica sabendo de nada.
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  await app.irPara(page, em(15, 0, 59));
  await expect(contagem(page)).toHaveText('Faltam 00:01 para terminar.');
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 1));
  await expect(page).toHaveTitle('Pausado · Studly');
  await nadaMais(page);
  expect(await notificacoes(page)).toEqual([]);
  await app.irPara(page, em(15, 10));
  await continuar(outra);
  await app.irPara(page, em(15, 10, 20));
  await expect(page).toHaveTitle('1 min · Studly');
  await app.irPara(page, em(15, 10, 30));
  await expect(page).toHaveTitle(REGISTRAR_TITULO);
  await expect.poll(async () => (await notificacoes(page)).length).toBe(1);
});

test('E07-REQ-10: servidor parado no fim: notifica mesmo assim', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(15, 1));
  await expect.poll(async () => (await notificacoes(page)).map((n) => n.titulo)).toEqual(['Cronômetro terminado']);
  await expect(texto(page, TERMINOU)).toBeVisible();
});

test('E07-REQ-10: outra aba pausou e a conferência do fim falha: o aviso falso é fechado, e o fim verdadeiro avisa uma vez', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await app.irPara(page, em(15, 0, 30));
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  const fechadas = async () => (await notificacoes(page)).map((n) => n.fechada);
  await app.irPara(page, em(15, 1));
  await expect.poll(fechadas).toEqual([false]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 1, 10), 'passo');
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect.poll(fechadas).toEqual([true]);
  await app.irPara(page, em(15, 10));
  await continuar(outra);
  await app.irPara(page, em(15, 10, 20), 'passo');
  await expect(page).toHaveTitle('1 min · Studly');
  await app.irPara(page, em(15, 10, 30));
  await expect.poll(fechadas).toEqual([true, false]);
  await app.irPara(page, em(15, 12), 'passo');
  await nadaMais(page);
  expect(await fechadas()).toEqual([true, false]);
});

test('E07-REQ-10: pausado no fim antigo: nenhum lembrete; pedido de permissão aberto, aceito e negado', async ({ page, app }) => {
  await preparar(app, page, 'default');
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(15, 1));
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect(regiao(page)).toHaveText('Cronômetro pausado.');
  for (const [resposta, esperado] of [['granted', ACEITA], ['denied', NEGADA]] as const) {
    await page.reload();
    await expect(botao(page, AVISAR)).toHaveClass('link');
    await botao(page, AVISAR).click();
    await expect(texto(page, esperado)).toHaveCount(0);
    await page.evaluate((r) => window.responder(r), resposta);
    await expect(texto(page, esperado)).toBeVisible();
    await expect(botao(page, AVISAR)).toHaveCount(0);
    await expect(titulo(page)).toBeFocused();
  }
  expect(await notificacoes(page)).toEqual([]);
  // O pedido some no fim, com o cronômetro.
  await page.reload();
  await continuar(page);
  await expect(botao(page, AVISAR)).toBeVisible();
  await app.irPara(page, em(15, 42));
  await expect(texto(page, TERMINOU)).toBeVisible();
  await expect(botao(page, AVISAR)).toHaveCount(0);
});

test('E07-REQ-11: recarregar e reiniciar às 14:30 mantêm estado e fim; app fechado das 14:30 às 16:00 volta terminado', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(14, 27));
  await continuar(page);
  await app.irPara(page, em(14, 30));
  const igual = async () => {
    await expect(contagem(page)).toHaveText('Faltam 38:00 para terminar.');
    await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:08.')).toBeVisible();
  };
  await igual();
  await page.reload();
  await igual();
  await app.reiniciar();
  await page.goto(app.url);
  await igual();
  await page.goto('about:blank');
  await app.irPara(page, em(16, 0));
  await app.reiniciar();
  await page.goto(app.url);
  await expect(texto(page, TERMINOU)).toBeVisible();
  await semCronometro(page);
  await abrir(page);
  await expect(tempo(page)).toHaveValue('56');
});

test('E07-REQ-12: a aba que só olha mostra a pausa em até 10 s; com duas buscas falhando, a tela fica e se acerta na seguinte', async ({ page, app, context }) => {
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(14, 20, 10), 'passo');
  await expect(contagem(outra)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
  await expect(outra).toHaveTitle('Pausado · Studly');

  let falhas = 0;
  await outra.route(PROXIMO, (r) => (falhas++, r.abort()));
  await continuar(page);
  for (const [s, n] of [[20, 1], [30, 2]]) {
    await app.irPara(page, em(14, 20, s), 'passo');
    await expect.poll(() => falhas).toBe(n);
    await nadaMais(outra);
    await expect(contagem(outra)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
    await expect(aviso(outra)).toHaveCount(0);
  }
  await outra.unroute(PROXIMO);
  await app.irPara(page, em(14, 20, 40), 'passo');
  await expect(contagem(outra)).toHaveText('Faltam 40:30 para terminar.');
});

test('E07-REQ-12: a busca também sai ao focar a janela', async ({ page, app, context }) => {
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await pausar(page);
  await outra.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(outra).toHaveTitle('Pausado · Studly');
});

test('E07-REQ-13: outra aba registra com o formulário preenchido aqui: some só o cronômetro; corrige: ele reaparece', async ({ page, app, context }) => {
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 41));
  await abrir(outra);
  await campo(outra, 'Questões feitas').fill('14');
  await expect(tempo(outra)).toHaveValue('36');
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await semCronometro(outra);
  await expect(texto(outra, 'Começou às 14:05.')).toBeVisible();
  await expect(regiao(outra)).toHaveText('');
  await expect(outra).toHaveTitle('Studly');
  await expect(campo(outra, 'Questões feitas')).toBeFocused();
  await expect(campo(outra, 'Questões feitas')).toHaveValue('14');
  // O tempo para no último valor, também com o relógio andando e com o formulário reaberto.
  await app.irPara(page, em(14, 43), 'passo');
  await expect(tempo(outra)).toHaveValue('36');
  await botao(outra, 'Voltar').click();
  await expect(texto(outra, NOTA)).toBeVisible();
  await abrir(outra);
  await expect(tempo(outra)).toHaveValue('36');
  await expect(aviso(outra)).toHaveCount(0);

  await corrigir(page);
  await expect(contagem(outra)).toHaveText('Cronômetro pausado por você às 14:41. Faltam 20:00.');
  await expect(outra).toHaveTitle('Pausado · Studly');
  await expect(campo(outra, 'Questões feitas')).toHaveValue('14');
});

test('E07-REQ-13: sem o aviso entre abas, a busca de 10 s tira e devolve o cronômetro; o foco no botão que saiu vai ao título', async ({ page, app, context }) => {
  await context.addInitScript(() => delete (window as Partial<Window & typeof globalThis>).BroadcastChannel);
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 20));
  await botao(outra, 'Pausar').focus();
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await expect(botao(outra, 'Pausar')).toBeFocused();
  await app.irPara(page, em(14, 20, 10), 'passo');
  await semCronometro(outra);
  await expect(titulo(outra)).toHaveText('Bloco em andamento');
  await expect(titulo(outra)).toBeFocused();
  await corrigir(page);
  await app.irPara(page, em(14, 20, 20), 'passo');
  await expect(contagem(outra)).toHaveText('Cronômetro pausado por você às 14:20. Faltam 41:00.');
});

test('E07-REQ-10/13: a conferência do fim é a primeira a ver que outra aba registrou: sai só o cronômetro, sem notificar', async ({ page, app, context }) => {
  await context.addInitScript(() => delete (window as Partial<Window & typeof globalThis>).BroadcastChannel);
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  await abrir(page);
  await campo(page, 'Questões feitas').fill('14');
  await app.irPara(page, em(15, 0, 30));
  await page.route(PROXIMO, (r) => r.abort());
  await abrir(outra);
  await preencher(outra);
  await salvar(outra);
  await app.irPara(page, em(15, 0, 59));
  await expect(contagem(page)).toHaveText('Faltam 00:01 para terminar.');
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 1));
  await semCronometro(page);
  await expect(regiao(page)).toHaveText('');
  await expect(page).toHaveTitle('Studly');
  await nadaMais(page);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(formulario(page)).toBeVisible();
  await expect(campo(page, 'Questões feitas')).toHaveValue('14');
  expect(await notificacoes(page)).toEqual([]);
});

test('E07-REQ-13: aba aberta depois do registro: quando a outra corrige, só o título mostra o cronômetro', async ({ page, app, context }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  const outra = await outraAba(app, context, 'Próximo bloco');
  await expect(outra).toHaveTitle('Studly');
  await corrigir(page);
  await expect(outra).toHaveTitle('Pausado · Studly');
  await expect(titulo(outra)).toHaveText('Próximo bloco');
  await expect(botao(outra, 'Começar')).toBeVisible();
  await semCronometro(outra);
});

test('E07-REQ-14: servidor parado ao pausar e ao continuar: texto de cada caso, estado igual e foco no botão', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  for (const [rotulo, rota, falha, antes, agir] of [
    ['Pausar', '**/pausar', 'Não consegui pausar o cronômetro. Confira se o app ainda está rodando e tente de novo.', 'Faltam 41:00 para terminar.', pausar],
    ['Continuar', '**/continuar', 'Não consegui continuar o cronômetro. Confira se o app ainda está rodando e tente de novo.', 'Cronômetro pausado por você às 14:20. Faltam 41:00.', continuar],
  ] as const) {
    await page.route(rota, (r) => r.abort());
    await botao(page, rotulo).click();
    await expect(aviso(page)).toHaveText(falha);
    await expect(contagem(page)).toHaveText(antes);
    await expect(botao(page, rotulo)).toBeEnabled();
    await expect(botao(page, rotulo)).toBeFocused();
    await page.unroute(rota);
    await agir(page);
    await expect(aviso(page)).toHaveCount(0);
  }
});

test('E07-REQ-14: em envio, o botão fica desabilitado e nenhuma busca sai; clique duplo faz um pedido só', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  const pedidos: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/api/proximo')) pedidos.push(r.url().split('/').at(-1)!);
  });
  await nadaMais(page);
  pedidos.length = 0;
  const soltar = Promise.withResolvers<void>();
  await page.route('**/pausar', async (r) => {
    await soltar.promise;
    await r.continue();
  });
  await botao(page, 'Pausar').dblclick({ force: true });
  await expect(botao(page, 'Pausar')).toBeDisabled();
  await app.irPara(page, em(14, 20, 20), 'passo');
  await nadaMais(page);
  expect(pedidos).toEqual(['pausar']);
  soltar.resolve();
  await expect(botao(page, 'Continuar')).toBeFocused();
  // A busca que esperou sai agora, e não desfaz nada.
  await expect.poll(() => pedidos).toEqual(['pausar', 'proximo']);
  await page.unroute('**/pausar');
  await expect(botao(page, 'Continuar')).toBeEnabled();
  await botao(page, 'Continuar').dblclick();
  await expect(botao(page, 'Pausar')).toBeEnabled();
  await nadaMais(page);
  expect(pausas(app)).toEqual([['14:20:20', '14:20:20']]);
});

test('E07-REQ-14: pausar em duas abas grava uma pausa; pausar um bloco já trocado avisa e não muda nada', async ({ page, app, context }) => {
  await context.addInitScript(() => delete (window as Partial<Window & typeof globalThis>).BroadcastChannel);
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await pausar(outra);
  await expect(aviso(outra)).toHaveCount(0);
  expect(pausas(app)).toEqual([['14:20:00', null]]);
  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await app.irPara(page, em(14, 20, 5));
  await botao(page, 'Começar').click();
  await expect(contagem(page)).toBeVisible();
  await botao(outra, 'Continuar').click();
  await expect(aviso(outra)).toHaveText('O bloco em andamento mudou enquanto esta tela estava aberta. O cronômetro não mudou.');
  await expect(contagem(outra)).toHaveText('Faltam 56:00 para terminar.');
  expect(pausas(app)).toEqual([]);
});

test('E07-REQ-15/16: o campo segue o contado; mexer muda a ajuda e grava ajustado, mesmo voltando ao mesmo número', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 5, 20));
  await abrir(page);
  await expect(tempo(page)).toHaveValue('1');
  await expect(texto(page, CONTADO)).toBeVisible();
  await app.irPara(page, em(14, 41, 59), 'passo');
  await expect(tempo(page)).toHaveValue('36');
  await preencher(page);
  await salvar(page);
  expect(tempos(app)).toEqual([[36, 0]]);
  await corrigir(page);
  await expect(tempo(page)).toHaveValue('36');
  await expect(texto(page, CONTADO)).toBeVisible();
  await tempo(page).fill('30');
  await expect(texto(page, DIGITADO)).toBeVisible();
  await expect(texto(page, CONTADO)).toHaveCount(0);
  await salvar(page);
  expect(tempos(app)).toEqual([[30, 1]]);
  // Era ajustado: continua, e "Continuar" não faz o campo seguir.
  await corrigir(page);
  await expect(tempo(page)).toHaveValue('30');
  await expect(texto(page, DIGITADO)).toBeVisible();
  await continuar(page);
  await app.irPara(page, em(14, 45));
  await expect(tempo(page)).toHaveValue('30');
  await salvar(page);
  expect(tempos(app)).toEqual([[30, 1]]);
});

test('E07-REQ-16: mexer e voltar ao mesmo número grava ajustado 1', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await tempo(page).fill('30');
  await tempo(page).fill('36');
  await salvar(page);
  expect(tempos(app)).toEqual([[36, 1]]);
});

test('E07-REQ-16: envio que falha às 14:41, repetido às 14:45, também depois de recarregar: 36 min e ajustado 0', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await page.route('**/registrar', (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await app.irPara(page, em(14, 43));
  await expect(tempo(page)).toHaveValue('36');
  await page.unroute('**/registrar');
  await page.reload();
  // Fixo pelo envio, mesmo depois de pausar e continuar.
  await pausar(page);
  await continuar(page);
  await app.irPara(page, em(14, 45));
  await expect(tempo(page)).toHaveValue('36');
  await expect(texto(page, CONTADO)).toBeVisible();
  await salvar(page);
  expect(tempos(app)).toEqual([[36, 0]]);
});

test('E07-REQ-16: tempo digitado, envio que falha e nova tentativa: continua digitado, com ajustado 1', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await tempo(page).fill('30');
  await page.route('**/registrar', (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await expect(tempo(page)).toHaveValue('30');
  await expect(texto(page, DIGITADO)).toBeVisible();
  await page.unroute('**/registrar');
  await app.irPara(page, em(14, 45));
  await expect(texto(page, DIGITADO)).toBeVisible();
  await salvar(page);
  expect(tempos(app)).toEqual([[30, 1]]);
});

/** Salva sem o servidor receber: o formulário continua aberto. */
const falhaAoSalvar = async (p: Page) => {
  await p.route('**/registrar', (r) => r.abort());
  await botao(p, 'Salvar registro').click();
  await expect(aviso(p)).toContainText('Não consegui salvar o registro.');
  await p.unroute('**/registrar');
};
const voltar = async (p: Page) => {
  await botao(p, 'Voltar').click();
  await expect(formulario(p)).toHaveCount(0);
};

test('BUG-15: envio que falha às 14:25 com 20, "Voltar" e estudar até 15:01: o campo segue o cronômetro, e grava 56 sem ajuste', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 25));
  await abrir(page);
  await preencher(page);
  await falhaAoSalvar(page);
  await expect(tempo(page)).toHaveValue('20');
  await voltar(page);
  await app.irPara(page, em(15, 1), 'passo');
  await expect(texto(page, TERMINOU)).toBeVisible();
  await abrir(page);
  await expect(tempo(page)).toHaveValue('56');
  await expect(texto(page, CONTADO)).toBeVisible();
  await salvar(page);
  expect(tempos(app)).toEqual([[56, 0]]);
});

test('BUG-22: gravado às 14:25 com 20 e a resposta perdida; "Voltar" e salvar de novo às 14:27: o resumo dos 20, sem aviso', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 25));
  await abrir(page);
  await preencher(page);
  await page.route('**/registrar', async (r) => {
    await r.fetch();
    await r.abort();
  });
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await page.unroute('**/registrar');
  expect(tempos(app)).toEqual([[20, 0]]);
  await voltar(page);
  // A tela ainda não sabe que o bloco foi registrado: o campo mostra outro tempo.
  await page.route(PROXIMO, (r) => r.abort());
  await app.irPara(page, em(14, 27), 'passo');
  await abrir(page);
  await expect(tempo(page)).toHaveValue('22');
  await page.unroute(PROXIMO);
  await salvar(page);
  await expect(aviso(page)).toHaveCount(0);
  await expect(page.getByText('já estava registrado')).toHaveCount(0);
  expect(tempos(app)).toEqual([[20, 0]]);
  // O resumo é o da sessão gravada: "Corrigir registro" traz os 20.
  await corrigir(page);
  await expect(tempo(page)).toHaveValue('20');
});

test('BUG-19: tempo digitado, envio que falha e "Voltar": continua digitado, com ajustado 1', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await tempo(page).fill('30');
  await falhaAoSalvar(page);
  await voltar(page);
  await app.irPara(page, em(14, 45));
  await abrir(page);
  await expect(tempo(page)).toHaveValue('30');
  await expect(texto(page, DIGITADO)).toBeVisible();
  await salvar(page);
  expect(tempos(app)).toEqual([[30, 1]]);
});

test('BUG-19: corrigido e "Voltar": o campo continua no tempo gravado, com o cronômetro pausado, e grava 36 sem ajuste', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await corrigir(page);
  await voltar(page);
  await app.irPara(page, em(14, 45));
  await abrir(page);
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:41. Faltam 20:00.');
  await expect(tempo(page)).toHaveValue('36');
  await salvar(page);
  expect(tempos(app)).toEqual([[36, 0]]);
});

test('BUG-19: gravado com 36 às 14:45, com 40 contados; corrigido e "Voltar": o campo continua nos 36, e não no contado', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await falhaAoSalvar(page);
  await app.irPara(page, em(14, 45));
  await salvar(page);
  await corrigir(page);
  await voltar(page);
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:45. Faltam 16:00.');
  await abrir(page);
  await expect(tempo(page)).toHaveValue('36');
  await salvar(page);
  expect(tempos(app)).toEqual([[36, 0]]);
});

test('E07-REQ-19: corrigido, com falha ao salvar: o campo fica no gravado e volta a seguir o cronômetro em "Continuar"', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await corrigir(page);
  await page.route('**/registrar', (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await page.unroute('**/registrar');
  await app.irPara(page, em(14, 50));
  await expect(tempo(page)).toHaveValue('36');
  await continuar(page);
  await app.irPara(page, em(14, 54));
  await expect(tempo(page)).toHaveValue('40');
  await expect(texto(page, CONTADO)).toBeVisible();
  await salvar(page);
  expect(tempos(app)).toEqual([[40, 0]]);
});

test('E07-REQ-18/19: salvo às 14:50, corrigido às 14:55 e continuado às 15:00: 38 no campo, fim às 15:18 e 17 min suas', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 20));
  await pausar(page);
  await app.irPara(page, em(14, 27));
  await continuar(page);
  await app.irPara(page, em(14, 50));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await expect(resumo(page)).toContainText('Pausas: 7 min suas.');
  await app.irPara(page, em(14, 55));
  await corrigir(page);
  await expect(contagem(page)).toHaveText('Cronômetro pausado por você às 14:50. Faltam 18:00.');
  await expect(tempo(page)).toHaveValue('38');
  await app.irPara(page, em(15, 0));
  await expect(tempo(page)).toHaveValue('38');
  await continuar(page);
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:18.')).toBeVisible();
  await app.irPara(page, em(15, 2), 'passo');
  await expect(tempo(page)).toHaveValue('40');
  // A regra sai do que está gravado: vale também depois de recarregar.
  await page.reload();
  await expect(tempo(page)).toHaveValue('40');
  await app.irPara(page, em(15, 18));
  await expect(texto(page, TERMINOU)).toBeVisible();
  await expect(tempo(page)).toHaveValue('56');
  await salvar(page);
  await expect(resumo(page)).toContainText('Pausas: 17 min suas.');
  expect(tempos(app)).toEqual([[56, 0]]);
  // Corrigir depois de terminado: terminado, sem botões.
  await corrigir(page);
  await expect(texto(page, TERMINOU)).toBeVisible();
  await semCronometro(page);
});

test('E07-REQ-05: o assunto deixou de existir no banco: pede para desfazer, sem contagem, botões, título nem avisos', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await noBanco(app, "UPDATE bloco_planejado SET assunto_id = NULL WHERE estado = 'em_andamento'");
  await app.irPara(page, em(14, 20));
  await page.goto(app.url);
  await expect(page.getByText('Desfaça o início para seguir com o próximo bloco.')).toBeVisible();
  await semCronometro(page);
  await expect(page).toHaveTitle('Studly');
  await expect(regiao(page)).toHaveCount(0);
  await expect(botao(page, AVISAR)).toHaveCount(0);
  await app.irPara(page, em(15, 1));
  await nadaMais(page);
  expect(await notificacoes(page)).toEqual([]);
  await expect(page).toHaveTitle('Studly');
  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(consultar(app, 'SELECT * FROM cronometro')).toEqual([]);
});

test('E07-REQ-21: bloco em andamento num banco da versão 7: continua sem cronômetro, com o lembrete de hoje', async ({ page, app }) => {
  await abrirApp(app, page, 'granted');
  await noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = '2026-12-24T14:05:00' WHERE id = (SELECT MIN(id) FROM bloco_planejado);
     DROP TABLE pausa; DROP TABLE cronometro; PRAGMA user_version = 7;`,
  );
  await page.goto(app.url);
  await expect(texto(page, 'Começou às 14:05. Fim previsto: 15:01.')).toBeVisible();
  await semCronometro(page);
  await app.irPara(page, em(15, 1));
  await expect(page).toHaveTitle(REGISTRAR_TITULO);
  await expect(texto(page, 'O fim previsto chegou. Registre o bloco quando terminar.')).toBeVisible();
  await expect.poll(async () => (await notificacoes(page)).map((n) => n.titulo)).toEqual(['Fim previsto do bloco']);
});

test('E07-REQ-22: a aba aberta antes lembra do bloco que outra começou; excluir a matéria tira o lembrete, e o painel fica', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  await abrirPagina(app, page);
  const outra = await outraAba(app, context, 'Próximo bloco');
  await comecar(page, SEM);
  await nadaMais(outra);
  await expect(outra).toHaveTitle('Studly');
  await app.irPara(page, em(15, 1));
  await expect(outra).toHaveTitle(REGISTRAR_TITULO);
  const igual = async () => {
    await expect(titulo(outra)).toHaveText('Próximo bloco');
    await expect(botao(outra, 'Começar')).toBeVisible();
    await expect(aviso(outra)).toHaveCount(0);
  };
  await igual();

  // A matéria do bloco sai, e a página que salva o edital não viu o bloco: é o salvamento que avisa.
  const { edital } = await app.ler();
  await app.put('edital', { modo: 'aba', edital: edital.filter((m: { nome: string }) => m.nome !== 'Língua Portuguesa') });
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  const salvarEdital = async (nome: string) => {
    await botao(page, 'Editar cadastro').click();
    await page.getByLabel('Nome da matéria').first().fill(nome);
    await botao(page, 'Salvar edital').click();
    await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
    await botao(page, 'Voltar à tela inicial').click();
  };
  await outra.route(PROXIMO, (r) => r.abort());
  const falhou = outra.waitForEvent('requestfailed');
  await salvarEdital('Direito');
  await falhou;
  await nadaMais(outra);
  await expect(outra).toHaveTitle(REGISTRAR_TITULO);
  await outra.unroute(PROXIMO);
  await salvarEdital('Administrativo');
  await expect(outra).toHaveTitle('Studly');
  await igual();
});

test('E07-REQ-22: a leitura falha quando outra aba começa: o lembrete não muda', async ({ page, app, context }) => {
  await abrirApp(app, page);
  const outra = await outraAba(app, context, 'Próximo bloco');
  await outra.route(PROXIMO, (r) => r.abort());
  await comecar(page, SEM);
  await nadaMais(outra);
  await app.irPara(page, em(15, 1));
  await expect(page).toHaveTitle(REGISTRAR_TITULO);
  await expect(outra).toHaveTitle('Studly');
  await expect(aviso(outra)).toHaveCount(0);
});

test('E07-REQ-22: outra aba começa com cronômetro: esta mostra só o título', async ({ page, app, context }) => {
  await abrirApp(app, page);
  const outra = await outraAba(app, context, 'Próximo bloco');
  await comecar(page);
  await expect(outra).toHaveTitle('56 min · Studly');
  await expect(titulo(outra)).toHaveText('Próximo bloco');
  await semCronometro(outra);
});

test('E07-REQ-10: fim verdadeiro com o servidor parado: a confirmação que chega depois não fecha nem repete o aviso', async ({ page, app }) => {
  await preparar(app, page, 'granted');
  await app.irPara(page, em(15, 0, 30));
  await page.route(PROXIMO, (r) => r.abort());
  const fechadas = async () => (await notificacoes(page)).map((n) => n.fechada);
  await app.irPara(page, em(15, 1));
  await expect.poll(fechadas).toEqual([false]);
  await app.irPara(page, em(15, 1, 40), 'passo');
  await page.unroute(PROXIMO);
  const volta = page.waitForResponse(PROXIMO);
  await app.irPara(page, em(15, 1, 50), 'passo');
  await volta;
  await app.irPara(page, em(15, 5), 'passo');
  await nadaMais(page);
  expect(await fechadas()).toEqual([false]);
});

test('E07-REQ-10: dois avisos falsos seguidos, porque a outra aba pausou duas vezes: os dois são fechados, e o fim verdadeiro avisa', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  const fechadas = async () => (await notificacoes(page)).map((n) => n.fechada);
  await app.irPara(page, em(15, 0, 30));
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  await app.irPara(page, em(15, 1));
  await expect.poll(fechadas).toEqual([false]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 1, 10), 'passo');
  await expect.poll(fechadas).toEqual([true]);
  await app.irPara(page, em(15, 10));
  await continuar(outra);
  await app.irPara(page, em(15, 10, 20), 'passo');
  await expect(page).toHaveTitle('1 min · Studly');
  // Contados 55 min 50 s: faltam 10 s, e a outra aba pausa de novo sem esta saber.
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  await app.irPara(page, em(15, 10, 30));
  await expect.poll(fechadas).toEqual([true, false]);
  await page.unroute(PROXIMO);
  await app.irPara(page, em(15, 10, 50), 'passo');
  await expect(page).toHaveTitle('Pausado · Studly');
  await expect.poll(fechadas).toEqual([true, true]);
  await app.irPara(page, em(15, 20));
  await continuar(outra);
  await app.irPara(page, em(15, 21), 'passo');
  await expect.poll(fechadas).toEqual([true, true, false]);
});

test('E07-REQ-10/13/19: aviso falso, e a outra aba registra, corrige e continua: o fim verdadeiro avisa uma vez', async ({ page, app, context }) => {
  await preparar(app, page, 'granted');
  const outra = await outraAba(app, context);
  const fechadas = async () => (await notificacoes(page)).map((n) => n.fechada);
  await app.irPara(page, em(15, 0, 30));
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  await app.irPara(page, em(15, 1));
  await expect.poll(fechadas).toEqual([false]);
  await abrir(outra);
  await preencher(outra);
  await salvar(outra);
  await expect.poll(fechadas).toEqual([true]);
  await page.unroute(PROXIMO);
  await corrigir(outra);
  await expect(page).toHaveTitle('Pausado · Studly');
  await continuar(outra);
  await app.irPara(page, em(15, 1, 10), 'passo');
  await expect(page).toHaveTitle('1 min · Studly');
  await app.irPara(page, em(15, 2), 'passo');
  await expect.poll(fechadas).toEqual([true, false]);
});

test('E07-REQ-19: corrigido aqui, e a outra aba continua, registra e corrige de novo: o campo mostra o tempo contado', async ({ page, app, context }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await corrigir(page);
  await expect(tempo(page)).toHaveValue('36');
  const outra = await outraAba(app, context);
  await continuar(outra);
  await app.irPara(page, em(14, 50), 'passo');
  await expect(tempo(page)).toHaveValue('45');
  await abrir(outra);
  await preencher(outra);
  await salvar(outra);
  await semCronometro(page);
  await expect(tempo(page)).toHaveValue('45');
  await corrigir(outra);
  await expect(contagem(page)).toContainText('Faltam 11:00.');
  await expect(tempo(page)).toHaveValue('45');
  await page.reload();
  await expect(tempo(page)).toHaveValue('45');
  await salvar(page);
  expect(tempos(app)).toEqual([[45, 0]]);
});

test('E07-REQ-16/19: corrigido e continuado, com falha ao salvar: a nova tentativa mantém o tempo do primeiro envio', async ({ page, app }) => {
  await preparar(app, page);
  await app.irPara(page, em(14, 41));
  await abrir(page);
  await preencher(page);
  await salvar(page);
  await corrigir(page);
  await continuar(page);
  await app.irPara(page, em(14, 45));
  await expect(tempo(page)).toHaveValue('40');
  await page.route('**/registrar', (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  await page.unroute('**/registrar');
  await app.irPara(page, em(14, 49));
  await expect(contagem(page)).toHaveText('Faltam 12:00 para terminar.');
  await expect(tempo(page)).toHaveValue('40');
  await salvar(page);
  expect(tempos(app)).toEqual([[40, 0]]);
});

test('E07-REQ-12: sem permissão de notificação, a busca do fim previsto mostra a pausa feita em outra aba', async ({ page, app, context }) => {
  await preparar(app, page);
  const outra = await outraAba(app, context);
  await app.irPara(page, em(15, 0, 55));
  await page.route(PROXIMO, (r) => r.abort());
  await pausar(outra);
  await app.irPara(page, em(15, 0, 59));
  await expect(page).toHaveTitle('1 min · Studly');
  await page.unroute(PROXIMO);
  const buscas = contarBuscas(page);
  // Um segundo só: a volta de 10 s não cai aqui.
  await app.irPara(page, em(15, 1), 'passo');
  await expect(page).toHaveTitle('Pausado · Studly');
  expect(buscas.n).toBe(1);
});
