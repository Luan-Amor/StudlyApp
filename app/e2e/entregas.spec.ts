// E2E da história 5.2 ("Minhas entregas"), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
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
