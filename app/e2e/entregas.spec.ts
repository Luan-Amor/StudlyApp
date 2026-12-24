// E2E da história 5.2 ("Minhas entregas"), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { segundaDe, somarDias, textoSemana } from '../shared/entregas.ts';
import { dia, noBanco, test, type App } from './app.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const lista = (p: Page, name: string) => p.getByRole('list', { name, exact: true }).getByRole('listitem');
const totais = (p: Page) => p.locator('.totais li');
const semana = (p: Page) => p.locator('#t-semana');
const ROTA = '**/api/entregas*';

/** Um registro de questões no assunto, começado `d` dias atrás. */
const registro = (assunto: string, novas: number, certas: number, min: number, d = 0, atividade = 'questoes') =>
  `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
   SELECT id, '${atividade}', '${atividade === 'leitura' ? 'passivo' : 'ativo'}', '${dia(-d)}T08:00:00', ${min}, ${novas}, ${certas}
     FROM assunto WHERE nome = '${assunto}';`;
async function abrir(p: Page, app: App) {
  await p.goto(app.url);
  await botao(p, 'Minhas entregas').click();
  await expect(titulo(p)).toHaveText('Minhas entregas');
}

test('E05-REQ-12 a 18: números e textos; as horas ficam abaixo das entregas', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 0, 0, 20, 0, 'leitura') + registro('Sintaxe', 14, 10, 40));
  await abrir(page, app);
  await expect(totais(page)).toHaveText(['1 bloco concluído', '2 de 3 tópicos fechados', 'Acerto limpo: 71% em 14 questões novas']);
  await expect(lista(page, 'Por matéria')).toHaveText([
    'Língua Portuguesa2 de 2 tópicos71% em 14 questões',
    'Direito Administrativo0 de 1 tópicoAinda sem questões registradas',
  ]);
  await expect(semana(page)).toHaveText(/^Semana de /);
  await expect(page.getByText(/^Feitas 1 h de .* previstas$/)).toBeVisible();
  await expect(lista(page, 'Por dia')).toHaveCount(7);
  await expect(lista(page, 'Por dia').first()).toHaveText(/^Segunda/);
  await expect(lista(page, 'Por dia').last()).toHaveText(/^Domingo/);
  await expect(lista(page, 'Por dia').filter({ hasText: '1 h de 1 h' })).toHaveText(/Ativo 40 min · Passivo 20 min$/);
  const y = async (s: string) => (await page.locator(s).boundingBox())!.y;
  expect(await y('#t-semana')).toBeGreaterThan(await y('section[aria-label="Entregas"]'));
  // INV-11 e largura.
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator('header.barra')).toHaveText('Edital fechado: 44%');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test('E05-REQ-15/20: sem registros, textos de vazio, sem "0%", e só a semana atual', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await abrir(page, app);
  await expect(totais(page)).toHaveText([
    '0 blocos concluídos',
    '0 de 3 tópicos fechados',
    'Ainda sem questões registradas. Conclua um bloco para ver seu acerto limpo.',
  ]);
  await expect(page.locator('main')).not.toContainText('%');
  await expect(botao(page, 'Semana anterior')).toHaveCount(0);
  await expect(botao(page, 'Próxima semana')).toHaveCount(0);
});

test('E05-REQ-20: volta até a semana do primeiro registro e retorna, pelo teclado', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 10, 7, 45, 14));
  await abrir(page, app);
  const atual = (await semana(page).textContent())!;
  await botao(page, 'Semana anterior').press('Enter');
  await expect(semana(page)).not.toHaveText(atual);
  await expect(botao(page, 'Próxima semana')).toBeVisible();
  await expect(botao(page, 'Semana anterior')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(botao(page, 'Semana anterior')).toHaveCount(0);
  // Antes da conclusão do cadastro não há previsto.
  await expect(page.getByText('Feitas 45 min', { exact: true })).toBeVisible();
  await expect(semana(page)).toBeFocused();
  await botao(page, 'Próxima semana').click();
  await botao(page, 'Próxima semana').click();
  await expect(semana(page)).toHaveText(atual);
  await expect(botao(page, 'Próxima semana')).toHaveCount(0);
});

test('E05-REQ-11: abrir com o registro preenchido e voltar mantém o rascunho', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  await campo(page, 'Questões feitas').fill('14');
  await botao(page, 'Minhas entregas').click();
  await expect(titulo(page)).toHaveText('Minhas entregas');
  await botao(page, 'Voltar à tela inicial').click();
  await expect(campo(page, 'Questões feitas')).toHaveValue('14');
});

test('E05-REQ-16: falha ao abrir oferece "Tentar de novo"', async ({ page, app }) => {
  await app.semear({ concluir: true });
  let falhar = true;
  await page.route(ROTA, (r) => (falhar ? r.abort() : r.continue()));
  await abrir(page, app);
  await expect(page.getByRole('alert')).toHaveText(/^Não consegui abrir suas entregas\. Confira se o app ainda está rodando e tente de novo\./);
  falhar = false;
  await botao(page, 'Tentar de novo').click();
  await expect(totais(page)).toHaveCount(3);
});

test('E05-REQ-11: clicar na notificação com o painel aberto leva à tela inicial', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, `UPDATE bloco_planejado SET estado = 'em_andamento', duracao_min = 42, iniciado_em = '${dia(0)}T14:05:00' WHERE ordem = 1`);
  await page.addInitScript(() => {
    const w = window as any;
    w.Notification = class {
      static permission = 'granted';
      onclick: (() => void) | null = null;
      constructor() {
        w.ultima = this;
      }
      close() {}
    };
  });
  await page.clock.install({ time: new Date(`${dia(0)}T14:30:00`) });
  await abrir(page, app);
  await page.clock.fastForward(20 * 60_000);
  await expect.poll(() => page.evaluate(() => !!(window as any).ultima)).toBe(true);
  await page.evaluate(() => (window as any).ultima.onclick());
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

// Revisão da história 5.2 ----------------------------------------------------

const focar = (p: Page) => p.evaluate(() => window.dispatchEvent(new Event('focus')));

test('E05-REQ-13: registro feito em outra aba aparece ao voltar; se a busca falhar, os números ficam', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await abrir(page, app);
  await expect(totais(page).first()).toHaveText('0 blocos concluídos');
  // Com o app aberto, como outra aba: `noBanco` o reiniciaria em outra porta.
  const db = new DatabaseSync(app.dbPath);
  db.exec(registro('Sintaxe', 14, 10, 40));
  db.close();
  await focar(page);
  await expect(totais(page).first()).toHaveText('1 bloco concluído');
  await expect(page.locator('header.barra')).toHaveText('Edital fechado: 44%');
  await page.route(ROTA, (r) => r.abort());
  const falhou = page.waitForEvent('requestfailed', (r) => r.url().includes('/api/entregas'));
  await focar(page);
  await falhou;
  await expect(totais(page).first()).toHaveText('1 bloco concluído');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('E05-REQ-20: clique duplo não desfaz a troca, e a semana atual volta a ser "a atual"', async ({ page, app }) => {
  await app.semear({ concluir: true });
  // Horas nas duas semanas: a mesma altura, e os botões ficam na mesma linha.
  await noBanco(app, registro('Sintaxe', 10, 7, 45, 7) + registro('Sintaxe', 10, 7, 45));
  await abrir(page, app);
  const atual = (await semana(page).textContent())!;
  const { x, y, width, height } = (await botao(page, 'Semana anterior').boundingBox())!;
  const [cx, cy] = [x + width / 2, y + height / 2];
  await page.mouse.click(cx, cy);
  await expect(botao(page, 'Semana anterior')).toHaveCount(0);
  await page.mouse.click(cx, cy);
  // Tempo para a troca errada aparecer, se houvesse.
  await page.waitForTimeout(500);
  await expect(semana(page)).not.toHaveText(atual);
  await expect(botao(page, 'Próxima semana')).toBeVisible();
  await botao(page, 'Próxima semana').click();
  await expect(semana(page)).toHaveText(atual);
  const pedido = page.waitForRequest(ROTA);
  await focar(page);
  expect(new URL((await pedido).url()).search).toBe('');
});

// Ticket 5.3 -------------------------------------------------------------------

/** O título da semana de `n` semanas atrás. */
const semanaDe = (n: number) => textoSemana(somarDias(segundaDe(dia(0)), -7 * n));

test('E05-REQ-14: o acerto do que saiu do edital fica na linha "Itens retirados do edital"', async ({ page, app }) => {
  await app.semear();
  const m = (nome: string, peso: number, assuntos: Record<string, string[]>) => ({
    nome,
    peso,
    faixaBase: false,
    assuntos: Object.entries(assuntos).map(([a, t]) => ({ nome: a, topicos: t.map((x) => ({ nome: x })) })),
  });
  await app.put('edital', { modo: 'aba', edital: [m('A', 30, { a: ['a1', 'a2', 'a3'], d: ['d1'] }), m('B', 10, { b: ['b1', 'b2'] })] });
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  await noBanco(
    app,
    `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
     SELECT assunto_id, id, 'questoes', 'ativo', '${dia(0)}T08:00:00', 30, CASE nome WHEN 'a1' THEN 10 ELSE 14 END, 7
       FROM topico WHERE nome IN ('a1', 'd1')`,
  );
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await botao(page, 'Excluir assunto d').click();
  await botao(page, 'Salvar edital').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  await botao(page, 'Voltar à tela inicial').click();
  await botao(page, 'Minhas entregas').click();
  await expect(lista(page, 'Por matéria')).toHaveText([
    'A1 de 3 tópicos70% em 10 questões',
    'B0 de 2 tópicosAinda sem questões registradas',
    'Itens retirados do edital50% em 14 questões',
  ]);
  await expect(totais(page).last()).toHaveText('Acerto limpo: 58% em 24 questões novas');
});

test('E05-REQ-16: se a troca de semana falhar, "Tentar de novo" abre a semana pedida, não a atual', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 10, 7, 45, 14));
  await abrir(page, app);
  await expect(semana(page)).toHaveText(semanaDe(0));
  const rota = '**/api/entregas?semana=*';
  await page.route(rota, (r) => r.abort());
  await botao(page, 'Semana anterior').click();
  await expect(page.getByRole('alert')).toHaveText(/^Não consegui abrir suas entregas\./);
  await page.unroute(rota);
  await botao(page, 'Tentar de novo').click();
  await expect(semana(page)).toHaveText(semanaDe(1));
});

test('E05-REQ-20: a resposta atrasada de uma troca de semana não desfaz a mais nova', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 10, 7, 45, 28));
  await abrir(page, app);
  /** Prende a resposta do próximo pedido de semana. */
  const prenderUma = async () => {
    let soltar = () => {};
    const espera = new Promise<void>((ok) => (soltar = ok));
    let avisar = () => {};
    const chegou = new Promise<void>((ok) => (avisar = ok));
    await page.route(
      '**/api/entregas?semana=*',
      async (r) => {
        const velha = await r.fetch();
        avisar();
        await espera;
        await r.fulfill({ response: velha });
      },
      { times: 1 },
    );
    return {
      chegou,
      async soltar() {
        const resposta = page.waitForResponse(ROTA);
        soltar();
        await resposta;
        // Tempo para a troca errada aparecer, se houvesse.
        await page.waitForTimeout(200);
      },
    };
  };

  // Duas vezes "Semana anterior", com a primeira resposta por último.
  const a = await prenderUma();
  await botao(page, 'Semana anterior').click();
  await a.chegou;
  await botao(page, 'Semana anterior').click();
  await expect(semana(page)).toHaveText(semanaDe(1));
  await a.soltar();
  await expect(semana(page)).toHaveText(semanaDe(1));

  // Os dois cliques acima pedem a mesma semana. Aqui a resposta presa é de outra.
  const b = await prenderUma();
  await botao(page, 'Semana anterior').click();
  await b.chegou;
  await botao(page, 'Próxima semana').click();
  await expect(semana(page)).toHaveText(semanaDe(0));
  await b.soltar();
  await expect(semana(page)).toHaveText(semanaDe(0));
});

test('E05-REQ-13: o registro que termina de salvar com o painel aberto entra nos totais, sem recarregar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  // Preso antes de chegar ao servidor: o painel abre sem o bloco.
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  await page.route('**/api/proximo/registrar', async (r) => {
    await espera;
    await r.continue();
  });
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  for (const [nome, valor] of [['Questões feitas', '10'], ['Certas', '7'], ['Certas no chute', '0']]) await campo(page, nome).fill(valor);
  const pedido = page.waitForRequest('**/api/proximo/registrar');
  await botao(page, 'Salvar registro').click();
  await pedido;
  await botao(page, 'Minhas entregas').click();
  await expect(totais(page).first()).toHaveText('0 blocos concluídos');
  await page.evaluate(() => void ((window as any).marca = 1));
  soltar();
  await expect(totais(page).first()).toHaveText('1 bloco concluído');
  await expect(totais(page).last()).toHaveText('Acerto limpo: 70% em 10 questões novas');
  expect(await page.evaluate(() => (window as any).marca)).toBe(1);
});
