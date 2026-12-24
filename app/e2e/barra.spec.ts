// E2E da história 5.1 (barra "% do edital fechado" em todas as telas), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { dia, noBanco, test, type App } from './app.ts';

const barra = (p: Page) => p.locator('header.barra');
const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const da = (p: Page, n: number) => expect(barra(p)).toHaveText(`Edital fechado: ${n}%`);
const ROTA = '**/api/edital-fechado';
const FALHA = 'Não consegui calcular o edital fechado.';

/** A: peso 30, 3 tópicos (25% cada). B: peso 10, 2 tópicos (12,5% cada). O primeiro bloco é de A. */
async function semear(app: App) {
  await app.semear();
  const m = (nome: string, peso: number, faixaBase: boolean, topicos: string[]) => ({
    nome,
    peso,
    faixaBase,
    assuntos: [{ nome: `Assunto ${nome}`, topicos: topicos.map((t) => ({ nome: t })) }],
  });
  await app.put('edital', { modo: 'aba', edital: [m('A', 30, true, ['a1', 'a2', 'a3']), m('B', 10, false, ['b1', 'b2'])] });
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
}
/** Começa o próximo bloco e o registra em um tópico. */
async function registrar(p: Page, certas: string, topico: string) {
  await botao(p, 'Começar').click();
  await botao(p, 'Registrar bloco').click();
  await campo(p, 'Questões feitas').fill('10');
  await campo(p, 'Certas').fill(certas);
  await campo(p, 'Certas no chute').fill('0');
  await campo(p, 'Tópico').selectOption({ label: topico });
  await botao(p, 'Salvar registro').click();
  await expect(p.locator('.resumo')).toBeVisible();
}
/** Marca a página: some se ela recarregar. */
const marcar = (p: Page) => p.evaluate(() => void ((window as any).marca = 1));
const semRecarregar = async (p: Page) => expect(await p.evaluate(() => (window as any).marca)).toBe(1);

test('E05-REQ-07/09 / INV-11: a barra está em todas as telas, em 1280 e 375 px, sem rolagem lateral', async ({ page, app }) => {
  const conferir = async (n: number) => {
    for (const width of [1280, 375]) {
      await page.setViewportSize({ width, height: 800 });
      await da(page, n);
      const b = (await barra(page).boundingBox())!;
      const main = (await page.locator('main').boundingBox())!;
      expect(b.y).toBe(0);
      expect(b.y + b.height).toBeLessThanOrEqual(main.y + 1);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
  };
  await page.goto(app.url);
  await conferir(0);
  await page.getByRole('button', { name: /^2?\s*Data da prova \(/ }).click();
  await conferir(0);
  await page.getByRole('button', { name: /^3?\s*Semana-tipo \(/ }).click();
  await conferir(0);

  await semear(app);
  await page.reload();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await conferir(0);
  await registrar(page, '7', 'a1');
  await conferir(25);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await conferir(25);
  await botao(page, 'Voltar à tela inicial').click();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await conferir(25);

  await page.route('**/api/cadastro', (r) => r.abort());
  await page.reload();
  await expect(titulo(page)).toHaveText('Não consegui abrir seu cadastro');
  await conferir(25);
  // O preenchimento tem a proporção do número.
  const [cheio, trilho] = await Promise.all(
    ['.trilho div', '.trilho'].map(async (s) => (await barra(page).locator(s).boundingBox())!.width),
  );
  expect(cheio / trilho).toBeCloseTo(0.25, 2);
});

test('E05-REQ-08: registrar e corrigir mudam a barra sem recarregar', async ({ page, app }) => {
  await semear(app);
  await page.goto(app.url);
  await da(page, 0);
  await marcar(page);
  await registrar(page, '7', 'a1');
  await da(page, 25);
  await botao(page, 'Corrigir registro').click();
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await da(page, 0);
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await expect(campo(page, 'Questões feitas')).toHaveValue('10');
  await campo(page, 'Certas').fill('6');
  await botao(page, 'Salvar registro').click();
  await expect(page.locator('.resumo')).toBeVisible();
  await da(page, 0);
  await semRecarregar(page);
});

test('E05-REQ-08: registro gravado com a resposta perdida também muda a barra', async ({ page, app }) => {
  await semear(app);
  await page.goto(app.url);
  await page.route('**/api/proximo/registrar', async (r) => {
    await r.fetch();
    await r.abort();
  });
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  await campo(page, 'Questões feitas').fill('10');
  await campo(page, 'Certas').fill('7');
  await campo(page, 'Certas no chute').fill('0');
  await botao(page, 'Salvar registro').click();
  await da(page, 75);
});

test('E05-REQ-08: editar só muda a barra depois de salvar', async ({ page, app }) => {
  await semear(app);
  await page.goto(app.url);
  await registrar(page, '7', 'a1');
  await da(page, 25);
  await marcar(page);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await page.locator('input[value="a3"]').press('Enter');
  await page.keyboard.type('a4');
  await page.keyboard.press('Tab');
  await expect(page.locator('input[value="a4"]')).toBeVisible();
  // Voltar à janela refaz a busca: continua valendo o edital salvo.
  const busca = page.waitForResponse(ROTA);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await busca;
  await da(page, 25);
  await page.getByRole('button', { name: 'Salvar', exact: false }).first().click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  await da(page, 18);
  await semRecarregar(page);
});

test('E05-REQ-10: só a barra falha: aviso no lugar dela, o resto funciona, e ela volta', async ({ page, app }) => {
  await semear(app);
  let falhar = true;
  await page.route(ROTA, (r) => (falhar ? r.abort() : r.continue()));
  await page.goto(app.url);
  await expect(barra(page)).toHaveText(FALHA);
  await registrar(page, '7', 'a1');
  await expect(barra(page)).toHaveText(FALHA);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await botao(page, 'Voltar à tela inicial').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  falhar = false;
  // Um pedido qualquer que dá certo basta.
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await da(page, 25);
});

test('E05-REQ-08: a resposta atrasada de uma busca antiga não volta a barra', async ({ page, app }) => {
  await semear(app);
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  let primeira = true;
  await page.route(ROTA, async (r) => {
    if (!primeira) return r.continue();
    primeira = false;
    const velha = await r.fetch();
    await espera;
    await r.fulfill({ response: velha });
  });
  await page.goto(app.url);
  await expect(barra(page)).toHaveText('Edital fechado: …');
  await registrar(page, '7', 'a1');
  await da(page, 25);
  const chegou = page.waitForResponse(ROTA);
  soltar();
  await chegou;
  await page.waitForTimeout(200);
  await da(page, 25);
});

test('E05-REQ-09: no primeiro acesso, com o edital pela metade, a barra fica em 0% mesmo com tópico que fecharia', async ({ page, app }) => {
  const m = (nome: string, peso: number | null) => ({ nome, peso, faixaBase: false, assuntos: [{ nome: `Assunto ${nome}`, topicos: [{ nome: `t${nome}` }] }] });
  await app.put('edital', { modo: 'rascunho', edital: [m('A', 30), m('B', null)] });
  await noBanco(
    app,
    `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
     SELECT id, 'questoes', 'ativo', '${dia(0)}T08:00:00', 30, 10, 10 FROM assunto WHERE nome = 'Assunto A'`,
  );
  await page.goto(app.url);
  await expect(page.locator('input[value="A"]')).toBeVisible();
  await da(page, 0);
});

test('E05-REQ-07 / INV-11: a barra já está na tela de abertura', async ({ page, app }) => {
  await semear(app);
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  await page.route('**/api/cadastro', async (r) => {
    await espera;
    await r.continue();
  });
  await page.goto(app.url);
  await expect(page.getByText('Abrindo seu cadastro…')).toBeVisible();
  await da(page, 0);
  soltar();
  await expect(titulo(page)).toHaveText('Próximo bloco');
});

test('E05-REQ-08: a barra muda com o usuário digitando: foco, cursor e texto ficam', async ({ page, app }) => {
  await semear(app);
  await page.goto(app.url);
  await da(page, 0);
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  const feitas = campo(page, 'Questões feitas');
  await feitas.pressSequentially('1');
  await page.route(ROTA, (r) => r.fulfill({ json: { porcento: 61 } }));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await da(page, 61);
  await expect(feitas).toBeFocused();
  await page.keyboard.type('4');
  await expect(feitas).toHaveValue('14');
});

// Ticket 5.3 -------------------------------------------------------------------

test('E05-REQ-10/23: concluído com pesos faltando: aviso no lugar da barra, o resto funciona, e salvar os pesos a traz de volta', async ({ page, app }) => {
  await semear(app);
  await noBanco(
    app,
    `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
     SELECT assunto_id, id, 'questoes', 'ativo', '${dia(0)}T08:00:00', 30, 10, 7 FROM topico WHERE nome = 'a1';
     UPDATE materia SET peso = NULL;`,
  );
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(barra(page)).toHaveText(FALHA);
  await expect(barra(page).locator('.trilho')).toHaveCount(0);
  await marcar(page);
  await botao(page, 'Minhas entregas').click();
  await expect(page.locator('.totais li').first()).toHaveText('1 bloco concluído');
  await expect(barra(page)).toHaveText(FALHA);
  await botao(page, 'Voltar à tela inicial').click();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await page.getByRole('textbox', { name: 'Peso de A' }).fill('30');
  await page.getByRole('textbox', { name: 'Peso de B' }).fill('10');
  await botao(page, 'Salvar edital').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  await da(page, 25);
  await semRecarregar(page);
});

test('E05-REQ-02: a revisão, com "O assunto todo" pré-escolhido, fecha todos os tópicos do assunto', async ({ page, app }) => {
  await semear(app);
  await noBanco(
    app,
    `INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
     SELECT assunto_id, id, 'questoes', 'ativo', '${dia(-2)}T08:00:00', 30, 10, 6 FROM topico WHERE nome = 'a1'`,
  );
  await page.goto(app.url);
  await expect(page.locator('.proximo')).toContainText('Revisão (ativo)');
  await da(page, 0);
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  await expect(campo(page, 'Tópico').locator('option:checked')).toHaveText('O assunto todo');
  for (const [nome, valor] of [['Questões refeitas', '0'], ['Questões feitas', '10'], ['Certas', '7'], ['Certas no chute', '0']])
    await campo(page, nome).fill(valor);
  await botao(page, 'Salvar registro').click();
  await expect(page.locator('.resumo')).toBeVisible();
  await da(page, 75);
});
