// E2E da história 4.4 (ser lembrado no fim do bloco), com o servidor de verdade e banco temporário.
// O relógio do navegador é fixo e a Notification é simulada, salvo onde está dito.
import { expect, type BrowserContext, type Page, type Request } from '@playwright/test';
import { consultar, dia, noBanco, test, type App } from './app.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const painel = (p: Page) => p.locator('.proximo');
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const resumo = (p: Page) => p.locator('.resumo');
const aviso = (p: Page) => p.getByRole('alert');
const texto = (p: Page, t: string) => p.getByText(t, { exact: true });

const NORMAL = 'Studly';
const LEMBRETE = 'Registrar bloco · Studly';
const NOTA = 'Quando terminar, registre o resultado. Leva uns 10 segundos.';
const CHEGOU = 'O fim previsto chegou. Registre o bloco quando terminar.';
const FUTURO = 'Começou às 14:05. Fim previsto: 15:01.';
const PASSADO = 'Começou às 14:05. O fim previsto era 15:01.';
const AVISAR = 'Avisar no fim do bloco';
const ACEITA = 'O aviso vai aparecer às 15:01.';
const NEGADA = 'O navegador bloqueou as notificações. O lembrete aparece nesta tela e no título da aba.';
const PROXIMO = '**/api/proximo';
const REGISTRAR = '**/api/proximo/registrar';
const DESFAZER = '**/api/proximo/desfazer';

const as = (h: number, min: number, s = 0, d = 0) => {
  const x = new Date();
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + d, h, min, s);
};
/** O primeiro bloco em andamento, com 56 min, começado hoje às 14:05: o fim previsto é 15:01. */
const emCurso = (app: App, inicio: string | null = `${dia(0)}T14:05:00`, duracao = 56) =>
  noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', duracao_min = ${duracao}, leitura_min = 0,
            iniciado_em = ${inicio === null ? 'NULL' : `'${inicio}'`} WHERE ordem = 1`,
  );

interface Simulada {
  titulo: string;
  body: string;
  tag: string;
  opcoes: string[];
  fechada: boolean;
  onclick: (() => void) | null;
}
declare global {
  interface Window {
    notificacoes: Simulada[];
    pedidos: number;
    responder(p: NotificationPermission): void;
    eventos: string[];
  }
}
/** Troca a Notification das páginas abertas a partir daqui. O pedido fica esperando `responder`. */
const simular = (c: BrowserContext, permissao: NotificationPermission, lancar = false) =>
  c.addInitScript(
    ([permissao, lancar]) => {
      window.notificacoes = [];
      window.pedidos = 0;
      class Falsa implements Simulada {
        static permission = permissao;
        static requestPermission() {
          window.pedidos++;
          return new Promise<NotificationPermission>((ok) => {
            window.responder = (p) => {
              Falsa.permission = p;
              ok(p);
            };
          });
        }
        titulo: string;
        body: string;
        tag: string;
        opcoes: string[];
        fechada = false;
        onclick: (() => void) | null = null;
        constructor(titulo: string, o: NotificationOptions = {}) {
          if (lancar) throw new TypeError('Illegal constructor');
          this.titulo = titulo;
          this.body = o.body ?? '';
          this.tag = o.tag ?? '';
          this.opcoes = Object.keys(o).sort();
          window.notificacoes.push(this);
        }
        close() {
          this.fechada = true;
        }
      }
      Object.defineProperty(window, 'Notification', { value: Falsa, configurable: true, writable: true });
    },
    [permissao, lancar] as const,
  );
const notificacoes = (p: Page) => p.evaluate(() => window.notificacoes.map(({ titulo, body, tag, fechada }) => ({ titulo, body, tag, fechada })));
const quantas = async (p: Page) => (await notificacoes(p)).length;
const clicar = (p: Page) => p.evaluate(() => window.notificacoes.at(-1)!.onclick!());
const responder = (p: Page, r: NotificationPermission) => p.evaluate((r) => window.responder(r), r);

/** Salta o relógio, em todas as abas, para esta hora. */
const irPara = async (p: Page, quando: Date) => {
  const agora = await p.evaluate(() => Date.now());
  await p.clock.fastForward(quando.getTime() - agora);
};
/** Dá tempo a uma busca ou notificação que não deveria sair. */
const nadaMais = (p: Page) => p.waitForTimeout(250);

/** Conta as buscas do estado feitas pela página. */
function contarBuscas(p: Page) {
  const c = { n: 0 };
  p.on('request', (r) => {
    if (r.method() === 'GET' && r.url().endsWith('/api/proximo')) c.n++;
  });
  return c;
}
async function preparar(app: App, p: Page, permissao: NotificationPermission, hora: Date) {
  await app.semear({ concluir: true });
  await emCurso(app);
  await simular(p.context(), permissao);
  await p.clock.install({ time: hora });
  await p.goto(app.url);
  await expect(titulo(p)).toHaveText('Bloco em andamento');
}
const lembrando = async (p: Page) => {
  await expect(p).toHaveTitle(LEMBRETE);
  await expect(texto(p, CHEGOU)).toBeVisible();
  await expect(texto(p, NOTA)).toHaveCount(0);
};
const semLembrete = async (p: Page) => {
  await expect(p).toHaveTitle(NORMAL);
  await expect(texto(p, CHEGOU)).toHaveCount(0);
};
const abrir = async (p: Page) => {
  await botao(p, 'Registrar bloco').press('Enter');
  await expect(campo(p, 'Questões feitas')).toBeFocused();
};
async function preencher(p: Page, feitas = '14', certas = '10', chute = '2') {
  await campo(p, 'Questões feitas').fill(feitas);
  await campo(p, 'Certas').fill(certas);
  await campo(p, 'Certas no chute').fill(chute);
}
async function registrar(p: Page) {
  await abrir(p);
  await preencher(p);
  await botao(p, 'Salvar registro').press('Enter');
  await expect(resumo(p)).toBeVisible();
}
const desfazer = async (p: Page) => {
  await botao(p, 'Desfazer início').press('Enter');
  await expect(titulo(p)).toHaveText('Próximo bloco');
};
const corrigir = async (p: Page) => {
  await botao(p, 'Corrigir registro').press('Enter');
  await expect(campo(p, 'Questões feitas')).toBeFocused();
};

test('E04-REQ-31: às 15:00:59 nada muda; às 15:01:00, título, texto anunciado e horário no passado', async ({ page, app }) => {
  await preparar(app, page, 'denied', as(14, 30));
  const buscas = contarBuscas(page);
  await page.clock.pauseAt(as(15, 0, 59));
  await semLembrete(page);
  await expect(texto(page, FUTURO)).toBeVisible();
  await expect(texto(page, NOTA)).toBeVisible();
  // A região já está no painel, vazia, logo abaixo do horário; conta quantas vezes o texto entra nela.
  const regiao = painel(page).getByRole('status');
  await expect(regiao).toHaveCount(1);
  await expect(regiao).toHaveText('');
  await regiao.evaluate((el) => {
    window.eventos = [(el.previousElementSibling as HTMLElement).innerText];
    new MutationObserver(() => window.eventos.push(el.textContent!)).observe(el, { childList: true, subtree: true, characterData: true });
  });
  await page.clock.runFor(1000);
  await lembrando(page);
  await expect(texto(page, PASSADO)).toBeVisible();
  await expect(regiao).toHaveText(CHEGOU);
  await botao(page, 'Registrar bloco').click();
  await botao(page, 'Voltar').click();
  await page.clock.runFor(180_000);
  await lembrando(page);
  expect(await page.evaluate(() => window.eventos)).toEqual([FUTURO, CHEGOU]);
  // Sem permissão, o fim não busca nada. "Registrar bloco" continua o único primário.
  expect(buscas.n).toBe(0);
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  await expect(botao(page, 'Desfazer início')).toBeEnabled();
});

test('E04-REQ-31: em "Meu ciclo" o título muda, e a tela inicial já abre com o lembrete', async ({ page, app }) => {
  await preparar(app, page, 'denied', as(14, 30));
  await botao(page, 'Meu ciclo').click();
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await expect(page).toHaveTitle(NORMAL);
  await irPara(page, as(15, 1));
  await expect(page).toHaveTitle(LEMBRETE);
  await botao(page, 'Voltar à tela inicial').click();
  await lembrando(page);
  await expect(texto(page, PASSADO)).toBeVisible();
});

test('E04-REQ-31/32: recarregar às 15:10 não notifica; recarregar às 14:30 e esperar o fim notifica', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(15, 10));
  await lembrando(page);
  await page.reload();
  await lembrando(page);
  await page.clock.fastForward(120_000);
  await nadaMais(page);
  expect(await quantas(page)).toBe(0);

  await page.clock.setSystemTime(as(14, 30));
  await page.reload();
  await expect(texto(page, FUTURO)).toBeVisible();
  await semLembrete(page);
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect.poll(() => quantas(page)).toBe(1);
});

for (const caso of ['sem hora de início', 'sem assunto no banco'] as const) {
  test(`E04-REQ-31: bloco ${caso}: sem lembrete, sem botão de aviso e sem erro`, async ({ page, app }) => {
    const erros: Error[] = [];
    page.on('pageerror', (e) => erros.push(e));
    await app.semear({ concluir: true });
    const semHora = caso === 'sem hora de início';
    await emCurso(app, semHora ? null : undefined);
    if (!semHora) await noBanco(app, "UPDATE bloco_planejado SET assunto_id = NULL WHERE estado = 'em_andamento'");
    await simular(page.context(), 'default');
    await page.clock.install({ time: as(14, 30) });
    await page.goto(app.url);
    const instrucao = texto(
      page,
      semHora ? NOTA : 'O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco.',
    );
    await expect(instrucao).toBeVisible();
    await expect(botao(page, AVISAR)).toHaveCount(0);
    await irPara(page, as(15, 10));
    if (!semHora) await expect(texto(page, PASSADO)).toBeVisible();
    await nadaMais(page);
    await semLembrete(page);
    await expect(instrucao).toBeVisible();
    await expect(botao(page, AVISAR)).toHaveCount(0);
    expect(await quantas(page)).toBe(0);
    expect(erros).toEqual([]);
  });
}

test('E04-REQ-31: início às 23:40 e fim às 00:20 do dia seguinte', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app, `${dia(-1)}T23:40:00`, 40);
  await simular(page.context(), 'granted');
  await page.clock.install({ time: as(23, 50, 0, -1) });
  await page.goto(app.url);
  await expect(texto(page, 'Começou às 23:40. Fim previsto: 00:20 do dia seguinte.')).toBeVisible();
  await page.clock.pauseAt(as(0, 19, 59));
  await expect(texto(page, 'Começou ontem, às 23:40. Fim previsto: 00:20.')).toBeVisible();
  await semLembrete(page);
  await page.clock.runFor(1000);
  await lembrando(page);
  await expect(texto(page, 'Começou ontem, às 23:40. Fim previsto: 00:20.')).toBeVisible();
  await expect.poll(() => quantas(page)).toBe(1);
  // Passa das 00:21 e da volta de minuto seguinte.
  await page.clock.runFor(120_000);
  await expect(texto(page, 'Começou ontem, às 23:40.')).toBeVisible();
  await lembrando(page);
});

test('E04-REQ-31: o fim chega com o formulário preenchido: texto do lembrete, digitado e foco iguais; "Voltar" sem a nota', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await abrir(page);
  await expect(texto(page, NOTA)).toHaveCount(0);
  await expect(painel(page).getByRole('status')).toHaveText('');
  await preencher(page);
  await campo(page, 'Certas').focus();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect.poll(() => quantas(page)).toBe(1);
  await expect(campo(page, 'Certas')).toBeFocused();
  for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2']]) await expect(campo(page, c)).toHaveValue(v);
  await botao(page, 'Voltar').click();
  await lembrando(page);
  await expect(botao(page, 'Registrar bloco')).toBeFocused();
});

test('E04-REQ-32: uma notificação, com os textos certos, e nenhuma outra em 10 minutos', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const [{ id }] = consultar(app, "SELECT id FROM bloco_planejado WHERE estado = 'em_andamento'");
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  for (let i = 0; i < 10; i++) await page.clock.fastForward(60_000);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await nadaMais(page);
  expect(await notificacoes(page)).toEqual([
    {
      titulo: 'Fim previsto do bloco',
      body: 'Língua Portuguesa, Sintaxe. Registre o resultado.',
      tag: `studly-${id}-${dia(0)}T14:05:00`,
      fechada: false,
    },
  ]);
  expect(await page.evaluate(() => window.notificacoes[0].opcoes)).toEqual(['body', 'tag']);
  // Relógio atrasado e o mesmo início corrigido antes do fim: não repete.
  await registrar(page);
  await page.clock.setSystemTime(as(14, 50));
  await corrigir(page);
  await semLembrete(page);
  await irPara(page, as(15, 1));
  await lembrando(page);
  await nadaMais(page);
  expect(await quantas(page)).toBe(1);
});

test('E04-REQ-32: assunto retirado do edital: a notificação só leva a matéria', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  const { edital } = await app.ler();
  edital[0].assuntos = [{ nome: 'Morfologia', topicos: [{ nome: 'Verbo' }] }];
  await app.put('edital', { modo: 'aba', edital });
  await simular(page.context(), 'granted');
  await page.clock.install({ time: as(14, 30) });
  await page.goto(app.url);
  await expect(texto(page, 'Assunto retirado do edital')).toBeVisible();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect.poll(async () => (await notificacoes(page)).map((n) => n.body)).toEqual(['Língua Portuguesa. Registre o resultado.']);
});

test('E04-REQ-32: duas abas usam a mesma identificação', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await expect(titulo(outra)).toHaveText('Bloco em andamento');
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await expect.poll(() => quantas(outra)).toBe(1);
  expect((await notificacoes(page))[0].tag).toBe((await notificacoes(outra))[0].tag);
});

test('E04-REQ-32/35: Notification real: a segunda aba troca a da primeira, e registrar fecha a que ficou', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await context.grantPermissions(['notifications'], { origin: app.url });
  await context.addInitScript(() => {
    window.eventos = [];
    const Real = window.Notification;
    window.Notification = class extends Real {
      constructor(t: string, o?: NotificationOptions) {
        super(t, o);
        for (const e of ['show', 'close']) this.addEventListener(e, () => window.eventos.push(e));
      }
    };
  });
  const eventos = (p: Page) => p.evaluate(() => window.eventos);
  await page.clock.install({ time: as(14, 30) });
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  const outra = await context.newPage();
  await outra.goto(app.url);
  await expect(titulo(outra)).toHaveText('Bloco em andamento');
  // A conferência da segunda espera a primeira notificar, para a ordem ser conhecida.
  const soltar = Promise.withResolvers<void>();
  await outra.route(PROXIMO, async (r) => {
    await soltar.promise;
    await r.continue();
  });
  await irPara(page, as(15, 1));
  await expect.poll(() => eventos(page)).toEqual(['show']);
  soltar.resolve();
  await expect.poll(() => eventos(outra)).toEqual(['show']);
  await expect.poll(() => eventos(page)).toEqual(['show', 'close']);
  await registrar(page);
  await expect.poll(() => eventos(outra)).toEqual(['show', 'close']);
});

test('E04-REQ-32: o relógio salta de 14:30 para 16:00: uma notificação ao voltar', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  // Só a hora muda, como na suspensão: nenhum prazo dispara até a aba voltar.
  await page.clock.setSystemTime(as(16, 0));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await lembrando(page);
  await expect.poll(() => quantas(page)).toBe(1);
  await page.clock.fastForward(60_000);
  await nadaMais(page);
  expect(await quantas(page)).toBe(1);
});

test('E04-REQ-32: clique leva de "Meu ciclo" e do cadastro sem alteração à tela inicial', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await botao(page, 'Meu ciclo').click();
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await clicar(page);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await lembrando(page);
  expect((await notificacoes(page))[0].fechada).toBe(true);

  await page.clock.setSystemTime(as(14, 30));
  await page.reload();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await botao(page, 'Editar cadastro').click();
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await clicar(page);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

test('E04-REQ-32: clique com cadastro não salvo, em outra aba dele ou só com horário de faixa: fica, com o digitado', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await botao(page, 'Editar cadastro').click();
  await page.getByLabel('Nome da matéria').first().fill('Português');
  // Alteração feita com a notificação já na tela: o clique lê o valor atual.
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await page.getByRole('tab', { name: 'Data da prova' }).click();
  await clicar(page);
  await nadaMais(page);
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await page.getByRole('tab', { name: /^Edital/ }).click();
  await expect(page.getByLabel('Nome da matéria').first()).toHaveValue('Português');

  await botao(page, 'Descartar alterações').click();
  await page.getByRole('tab', { name: 'Semana-tipo' }).click();
  await page.locator('#f-inicio').fill('08:00');
  await clicar(page);
  await nadaMais(page);
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await expect(page.locator('#f-inicio')).toHaveValue('08:00');
  await page.locator('#f-inicio').fill('');
  await clicar(page);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

test('E04-REQ-32: clique em "Meu ciclo" com os limites pedidos já digitados: fica, com o digitado', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await noBanco(app, 'DELETE FROM limite_dia');
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await botao(page, 'Meu ciclo').click();
  await expect(botao(page, 'Salvar limites')).toBeVisible();
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await page.locator('#limite-1').fill('2');
  await clicar(page);
  await nadaMais(page);
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await expect(page.locator('#limite-1')).toHaveValue('2');
});

test('E04-REQ-32/35: outra aba registra antes do fim, com permissão: uma busca, estado novo e nenhum lembrete', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await registrar(outra);
  const buscas = contarBuscas(page);
  await nadaMais(page);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  expect(buscas.n).toBe(0);
  await irPara(page, as(15, 1));
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await semLembrete(page);
  await nadaMais(page);
  expect(buscas.n).toBe(1);
  expect(await quantas(page)).toBe(0);
  expect(await quantas(outra)).toBe(0);
});

test('E04-REQ-35: o registro desta aba ficou sem resposta; no fim, uma busca traz o estado novo com o resumo', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await abrir(page);
  await preencher(page);
  await page.route(REGISTRAR, async (r) => {
    if (r.request().postDataJSON().soConferir) return r.continue();
    await r.fetch();
    await r.abort();
  });
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toContainText('Não consegui salvar o registro.');
  const buscas = contarBuscas(page);
  await irPara(page, as(15, 1));
  await expect(resumo(page)).toContainText('57%');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await semLembrete(page);
  expect(buscas.n).toBe(1);
  expect(await quantas(page)).toBe(0);
});

test('E04-REQ-35: outra aba registra antes do fim e a conferência falha: também não notifica', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await registrar(outra);
  await page.route(PROXIMO, (r) => r.abort());
  const falhou = page.waitForEvent('requestfailed');
  await irPara(page, as(15, 1));
  await falhou;
  await nadaMais(page);
  await semLembrete(page);
  await expect(texto(page, NOTA)).toBeVisible();
  expect(await quantas(page)).toBe(0);
});

test('E04-REQ-35: outra aba registra antes do fim, sem permissão: nenhuma busca, título normal e a nota', async ({ page, app, context }) => {
  await preparar(app, page, 'denied', as(14, 30));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await registrar(outra);
  const buscas = contarBuscas(page);
  await irPara(page, as(15, 1));
  await expect(texto(page, PASSADO)).toBeVisible();
  await nadaMais(page);
  await semLembrete(page);
  await expect(texto(page, NOTA)).toBeVisible();
  expect(buscas.n).toBe(0);
});

test('E04-REQ-32: servidor parado no fim: notifica mesmo assim', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await page.route(PROXIMO, (r) => r.abort());
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await lembrando(page);
  await expect(aviso(page)).toHaveCount(0);
});

test('E04-REQ-32: o usuário registra enquanto a conferência do fim espera: sem notificação, resumo na tela', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const [lida, soltar] = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
  await page.route(PROXIMO, async (r) => {
    const response = await r.fetch(); // lida com o bloco ainda em andamento
    lida.resolve();
    await soltar.promise;
    await r.fulfill({ response });
  });
  await irPara(page, as(15, 1));
  await lida.promise;
  await lembrando(page);
  await registrar(page);
  await semLembrete(page);
  const velha = page.waitForResponse(PROXIMO);
  soltar.resolve();
  await (await velha).finished();
  await nadaMais(page);
  expect(await quantas(page)).toBe(0);
  await semLembrete(page);
  await expect(resumo(page)).toContainText('57%');
  await expect(titulo(page)).toHaveText('Próximo bloco');
});

test('E04-REQ-33/34: nenhum pedido ao abrir e ao começar; aceitar e negar: texto no lugar do botão e foco no título', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await simular(page.context(), 'default');
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await expect(botao(page, AVISAR)).toBeVisible();
  await expect(botao(page, AVISAR)).toHaveClass('link');
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  expect(await page.evaluate(() => window.pedidos)).toBe(0);

  await emCurso(app);
  await page.clock.install({ time: as(14, 30) });
  for (const [resposta, esperado, outro] of [['granted', ACEITA, NEGADA], ['denied', NEGADA, ACEITA]] as const) {
    await page.goto(app.url);
    await botao(page, AVISAR).press('Enter');
    expect(await page.evaluate(() => window.pedidos)).toBe(1);
    await expect(texto(page, esperado)).toHaveCount(0);
    await responder(page, resposta);
    await expect(texto(page, esperado)).toBeVisible();
    await expect(texto(page, outro)).toHaveCount(0);
    await expect(texto(page, NOTA)).toBeVisible();
    await expect(botao(page, AVISAR)).toHaveCount(0);
    await expect(titulo(page)).toBeFocused();
    // Continua depois de passar por "Meu ciclo".
    await botao(page, 'Meu ciclo').click();
    await botao(page, 'Voltar à tela inicial').click();
    await expect(texto(page, esperado)).toBeVisible();
  }
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect(texto(page, NEGADA)).toHaveCount(0);
});

test('E04-REQ-33: aceito antes do fim: a resposta some no fim, e a notificação sai', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  await botao(page, AVISAR).click();
  await responder(page, 'granted');
  await expect(texto(page, ACEITA)).toBeVisible();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect(texto(page, ACEITA)).toHaveCount(0);
  await expect.poll(() => quantas(page)).toBe(1);
});

test('E04-REQ-33: pedido fechado sem decidir: o botão continua, com o foco e sem mensagem, e pede de novo', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  for (const n of [1, 2]) {
    await botao(page, AVISAR).press('Enter');
    expect(await page.evaluate(() => window.pedidos)).toBe(n);
    await responder(page, 'default');
    await nadaMais(page);
    await expect(botao(page, AVISAR)).toBeFocused();
    await expect(texto(page, ACEITA)).toHaveCount(0);
    await expect(texto(page, NEGADA)).toHaveCount(0);
  }
});

test('E04-REQ-33: o primeiro pedido nunca responde: acionar de novo pede de novo, e aceitar o segundo vale', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  for (const n of [1, 2]) {
    await botao(page, AVISAR).press('Enter');
    expect(await page.evaluate(() => window.pedidos)).toBe(n);
  }
  await responder(page, 'granted'); // só o segundo: `responder` é o do último pedido
  await expect(texto(page, ACEITA)).toBeVisible();
  await expect(titulo(page)).toBeFocused();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect.poll(() => quantas(page)).toBe(1);
});

test('E04-REQ-31: o fim chega com o foco em "Avisar no fim do bloco": vai ao título; em outro botão, não se move', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  await botao(page, AVISAR).focus();
  await page.clock.fastForward(60_000);
  await expect(botao(page, AVISAR)).toBeFocused();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect(botao(page, AVISAR)).toHaveCount(0);
  await expect(titulo(page)).toBeFocused();

  await page.clock.setSystemTime(as(14, 30));
  await page.reload();
  await expect(botao(page, AVISAR)).toBeVisible();
  await botao(page, 'Desfazer início').focus();
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect(botao(page, 'Desfazer início')).toBeFocused();
});

test('E04-REQ-33: permissão aceita só depois do fim: não promete nem notifica; o foco não se perde', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  await botao(page, AVISAR).press('Enter');
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect(botao(page, AVISAR)).toHaveCount(0);
  await responder(page, 'granted');
  await page.clock.fastForward(120_000);
  await nadaMais(page);
  await expect(texto(page, ACEITA)).toHaveCount(0);
  expect(await quantas(page)).toBe(0);
  await expect(titulo(page)).toBeFocused();

  // O mesmo se nenhum prazo tiver disparado até a resposta, como numa suspensão.
  await page.clock.setSystemTime(as(14, 30));
  await page.reload();
  await botao(page, AVISAR).press('Enter');
  await page.clock.setSystemTime(as(15, 5));
  await responder(page, 'granted');
  await lembrando(page);
  await page.clock.fastForward(60_000);
  await nadaMais(page);
  expect(await quantas(page)).toBe(0);
});

test('E04-REQ-33: com o formulário aberto, o botão e a resposta somem; "Voltar" os traz', async ({ page, app }) => {
  await preparar(app, page, 'default', as(14, 30));
  const abrirEVoltar = async (algo: ReturnType<typeof texto>) => {
    await expect(algo).toBeVisible();
    await abrir(page);
    await expect(algo).toHaveCount(0);
    await botao(page, 'Voltar').click();
    await expect(algo).toBeVisible();
  };
  await abrirEVoltar(botao(page, AVISAR));
  await botao(page, AVISAR).click();
  await responder(page, 'granted');
  await abrirEVoltar(texto(page, ACEITA));
});

for (const caso of ['navegador sem notificações', 'negada antes', 'criar a notificação lança erro'] as const) {
  test(`E04-REQ-34: ${caso}: sem botão nem mensagem; título e texto funcionam`, async ({ page, app }) => {
    const erros: Error[] = [];
    page.on('pageerror', (e) => erros.push(e));
    await app.semear({ concluir: true });
    await emCurso(app);
    if (caso === 'navegador sem notificações') await page.addInitScript(() => delete (window as Partial<Window & typeof globalThis>).Notification);
    else await simular(page.context(), caso === 'negada antes' ? 'denied' : 'granted', caso !== 'negada antes');
    await page.clock.install({ time: as(14, 30) });
    await page.goto(app.url);
    await expect(texto(page, NOTA)).toBeVisible();
    await expect(botao(page, AVISAR)).toHaveCount(0);
    for (const t of [ACEITA, NEGADA]) await expect(texto(page, t)).toHaveCount(0);
    await irPara(page, as(15, 1));
    await lembrando(page);
    await nadaMais(page);
    await registrar(page);
    await semLembrete(page);
    expect(erros).toEqual([]);
  });
}

test('E04-REQ-35: registrar, ou desfazer, depois do fim: título normal e notificação fechada; antes do fim, nada na hora', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  for (const agir of [desfazer, registrar]) {
    await noBanco(app, "UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL");
    await emCurso(app);
    await page.clock.setSystemTime(as(14, 30));
    await page.goto(app.url);
    await expect(texto(page, FUTURO)).toBeVisible();
    await irPara(page, as(15, 1));
    await lembrando(page);
    await expect.poll(() => quantas(page)).toBe(1);
    await agir(page);
    await semLembrete(page);
    expect((await notificacoes(page)).map((n) => n.fechada)).toEqual([true]);
  }
  await noBanco(app, "DELETE FROM registro_bloco; UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL");
  await emCurso(app);
  await page.clock.setSystemTime(as(14, 30));
  await page.goto(app.url);
  await desfazer(page);
  await irPara(page, as(15, 1));
  await nadaMais(page);
  await semLembrete(page);
  expect(await quantas(page)).toBe(0);
});

test('E04-REQ-35: registrar depois do fim e corrigir: título e texto voltam, sem notificação nova', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  await registrar(page);
  await semLembrete(page);
  await corrigir(page);
  await lembrando(page);
  await page.clock.fastForward(60_000);
  await nadaMais(page);
  expect(await quantas(page)).toBe(1);
});

for (const [hora, min, esperadas] of [[15, 5, 0], [14, 55, 1]]) {
  test(`E04-REQ-35: registrar às 14:50 e corrigir às ${hora}:${String(min).padStart(2, '0')}: ${esperadas} notificação`, async ({ page, app }) => {
    await preparar(app, page, 'granted', as(14, 50));
    await registrar(page);
    await irPara(page, as(hora, min));
    await semLembrete(page);
    await corrigir(page);
    if (esperadas) {
      await semLembrete(page);
      await irPara(page, as(15, 1));
    }
    await lembrando(page);
    await expect.poll(() => quantas(page)).toBe(esperadas);
    await page.clock.fastForward(60_000);
    await nadaMais(page);
    expect(await quantas(page)).toBe(esperadas);
  });
}

test('E04-REQ-35: outra aba desfaz, ou registra e corrige, depois do fim: a antiga acompanha, sem busca e sem mudar o painel', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const outra = await context.newPage();
  for (const agir of [desfazer, registrar]) {
    await noBanco(app, "UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL");
    await emCurso(app);
    await page.clock.setSystemTime(as(14, 30));
    await page.goto(app.url);
    await expect(texto(page, FUTURO)).toBeVisible();
    await outra.goto(app.url);
    await expect(titulo(outra)).toHaveText('Bloco em andamento');
    await irPara(page, as(15, 1));
    await lembrando(page);
    await expect.poll(() => quantas(page)).toBe(1);
    const buscas = contarBuscas(page);
    await agir(outra);
    await semLembrete(page);
    expect((await notificacoes(page))[0].fechada).toBe(true);
    await expect(texto(page, NOTA)).toBeVisible();
    await expect(texto(page, PASSADO)).toBeVisible();
    await expect(titulo(page)).toHaveText('Bloco em andamento');
    await expect(page.locator('.btn')).toHaveText(['Registrar bloco', 'Desfazer início']);
    await nadaMais(page);
    expect(buscas.n).toBe(0);
    if (agir === registrar) {
      await corrigir(outra);
      await lembrando(page);
      await nadaMais(page);
      expect(await quantas(page)).toBe(1);
      expect(buscas.n).toBe(0);
    }
  }
});

test('E04-REQ-35: outra aba registra e corrige antes do fim: a antiga volta a notificar no fim', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(14, 30));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await registrar(outra);
  await corrigir(outra);
  await irPara(page, as(15, 1));
  await lembrando(page);
  await expect.poll(() => quantas(page)).toBe(1);
});

for (const [falha, esperado] of [[false, NORMAL], [true, LEMBRETE]] as const) {
  test(`E04-REQ-35: registrar depois do fim e ir a "Meu ciclo" antes da resposta, que ${falha ? 'falha: o lembrete fica' : 'chega: título normal'}`, async ({ page, app }) => {
    await preparar(app, page, 'granted', as(15, 10));
    await abrir(page);
    await preencher(page);
    const soltar = Promise.withResolvers<void>();
    await page.route(REGISTRAR, async (r) => {
      await soltar.promise;
      await (falha ? r.abort() : r.continue());
    });
    await botao(page, 'Salvar registro').press('Enter');
    await botao(page, 'Meu ciclo').click();
    await expect(titulo(page)).toHaveText('Meu ciclo');
    await expect(page).toHaveTitle(LEMBRETE);
    const doRegistro = (r: Request) => r.url().endsWith('/registrar');
    const fim = falha ? page.waitForEvent('requestfailed', doRegistro) : page.waitForEvent('requestfinished', doRegistro);
    soltar.resolve();
    await fim;
    await nadaMais(page);
    await expect(page).toHaveTitle(esperado);
    await expect(titulo(page)).toHaveText('Meu ciclo');
  });
}

test('E04-REQ-35: desfazer sem resposta não tira o lembrete; a segunda tentativa tira', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(15, 10));
  await page.route(DESFAZER, (r) => r.abort());
  await botao(page, 'Desfazer início').press('Enter');
  await expect(aviso(page)).toContainText('Não consegui desfazer o início.');
  await lembrando(page);
  await page.unroute(DESFAZER);
  await desfazer(page);
  await semLembrete(page);
});

test('E04-REQ-35: matéria do bloco excluída e edital salvo depois do fim: título normal ainda no cadastro, e a outra aba acompanha', async ({ page, app, context }) => {
  await preparar(app, page, 'granted', as(15, 10));
  const outra = await context.newPage();
  await outra.goto(app.url);
  await lembrando(outra);
  const salvar = async () => {
    await botao(page, 'Salvar edital').click();
    await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
  };
  await botao(page, 'Editar cadastro').click();
  // Edição que não toca no bloco: o lembrete fica.
  await page.getByLabel('Nome da matéria').first().fill('Português');
  await salvar();
  await nadaMais(page);
  await expect(page).toHaveTitle(LEMBRETE);

  await botao(page, 'Excluir Português').click();
  await page.route(PROXIMO, (r) => r.abort());
  await salvar();
  await nadaMais(page);
  await expect(page).toHaveTitle(LEMBRETE); // a busca falhou
  await page.unroute(PROXIMO);
  await salvar();
  await expect(page).toHaveTitle(NORMAL);
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await semLembrete(outra);
});

test('E04-REQ-31/35: nada novo guardado no navegador', async ({ page, app }) => {
  await preparar(app, page, 'granted', as(14, 30));
  await irPara(page, as(15, 1));
  await expect.poll(() => quantas(page)).toBe(1);
  expect(await page.evaluate(() => [sessionStorage.length, localStorage.length])).toEqual([0, 0]);
});
