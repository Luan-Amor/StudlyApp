// E2E das histórias 2.1 e 2.2 (limites por dia e "Meu ciclo"), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { dia, preencherLimites, test, type App } from './app.ts';

const semanaTipo = (p: Page) =>
  p.getByRole('navigation', { name: 'Passos do cadastro' }).getByRole('button', { name: 'Semana-tipo' });
const limite = (p: Page, d: number) => p.locator(`#limite-${d}`);

test('E02-REQ-01: limites aceitos em vários formatos, recusados com motivo, e iguais depois de reiniciar', async ({ page, app }) => {
  await page.goto(app.url);
  await semanaTipo(page).click();
  const valores: [number, string, number, string][] = [
    [1, '4', 240, '4 h'],
    [2, '1,5', 90, '1 h 30 min'],
    [3, '1h30', 90, '1 h 30 min'],
    [4, '1:15', 75, '1 h 15 min'],
    [5, '40min', 40, '40 min'],
    [6, '0', 0, 'sem estudo'],
    [0, '2h', 120, '2 h'],
  ];
  for (const [d, texto, , lido] of valores) {
    await limite(page, d).fill(texto);
    await expect(page.locator(`#e-limite-${d}`)).toHaveText(lido);
  }
  await limite(page, 0).blur();
  const esperado = [...valores].sort((a, b) => a[0] - b[0]).map((v) => v[2]);
  await expect.poll(async () => (await app.ler()).limites).toEqual(esperado);

  const terca = page.getByRole('textbox', { name: 'Limite de terça' });
  for (const [v, motivo] of [
    ['-1', 'O limite não pode ser negativo. Se não vai estudar nesse dia, escreva 0.'],
    ['abc', 'O limite precisa ser um tempo, como 4, 1h30 ou 40 min.'],
    ['25 h', 'O limite não pode passar de 24 horas. Para minutos, escreva “40 min”.'],
  ]) {
    await terca.fill(v);
    await terca.press('Tab');
    await expect(terca).toHaveAttribute('aria-invalid', 'true');
    await expect(terca).toHaveAccessibleDescription(motivo);
    await expect(terca).toHaveValue(v);
  }
  await page.waitForTimeout(200);
  expect((await app.ler()).limites).toEqual(esperado);

  await app.reiniciar();
  await page.goto(app.url);
  await semanaTipo(page).click();
  for (const [d, , , lido] of valores) await expect(page.locator(`#e-limite-${d}`)).toHaveText(lido);
  await expect(limite(page, 2)).toHaveValue('1 h 30 min');
});

test('E02-REQ-02: sem limite na terça, sete zeros e semana curta bloqueiam a conclusão e levam ao campo', async ({ page, app }) => {
  await app.semear();
  await page.goto(app.url);
  await semanaTipo(page).click();
  await limite(page, 2).fill('');
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();
  const lista = page.locator('#faltas');
  await expect(lista).toBeFocused();
  await expect(lista.getByRole('listitem')).toHaveText(['Falta o limite de estudo em: terça.']);
  await lista.getByRole('button').click();
  await expect(limite(page, 2)).toBeFocused();

  await preencherLimites(page, '0');
  await expect(lista.getByRole('listitem')).toHaveText([/^Os sete dias estão sem estudo\./]);
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();
  await expect(lista).toBeFocused();

  await preencherLimites(page, '14 min');
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();
  await expect(lista.getByRole('listitem')).toHaveText([/^Nenhum dia chega a 15 min de estudo\./]);
  expect((await app.ler()).concluido).toBe(false);
});

test('E02-REQ-05/17/18: concluir pela tela; o link abre "Meu ciclo" com as duas faixas a partir de hoje', async ({ page, app }) => {
  await app.semear();
  await page.goto(app.url);
  await semanaTipo(page).click();
  await preencherLimites(page, '1');
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Tela inicial' })).toBeVisible();
  await expect(page.locator('.home')).toContainText('Próximo bloco');
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.getByRole('heading', { name: 'Meu ciclo' })).toBeVisible();

  // Pesos 20 (base) e 25: 60 min = 27 + 33.
  const hoje = page.locator('.dia').first();
  await expect(hoje.getByRole('heading')).toHaveText(/^Hoje, /);
  await expect(hoje).toContainText('Base 27 min · Específicas 33 min');
  const itens = hoje.getByRole('listitem');
  // Uma específica só: o ciclo tem um bloco dela.
  await expect(itens).toHaveCount(2);
  for (const t of ['Base', 'Língua Portuguesa', 'Sintaxe', '27 min · 10 questões', '9 min de leitura']) {
    await expect(itens.nth(0)).toContainText(t);
  }
  for (const t of ['Específica', 'Direito Administrativo', 'Atos', '33 min · 11 questões', '11 min de leitura']) {
    await expect(itens.nth(1)).toContainText(t);
  }
  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await expect(page.getByRole('heading', { name: 'Tela inicial' })).toBeVisible();
});

test('E02-REQ-04: banco v1 concluído: "Meu ciclo" pede os limites e, ao salvar, mostra o ciclo', async ({ page, app }) => {
  await app.reiniciar(() => {
    for (const s of ['', '-wal', '-shm']) rmSync(app.dbPath + s, { force: true });
    const db = new DatabaseSync(app.dbPath);
    db.exec(readFileSync(join(import.meta.dirname, '..', 'server', 'db', 'schema-v1.fixture.sql'), 'utf8'));
    db.exec(`
      PRAGMA user_version = 1;
      INSERT INTO materia (id, nome, peso, faixa_base, ordem) VALUES (1, 'Português', 20, 1, 1), (2, 'Constitucional', 40, 0, 2);
      INSERT INTO assunto (id, materia_id, nome, ordem) VALUES (1, 1, 'Sintaxe', 1), (2, 2, 'Direitos', 1);
      INSERT INTO topico (id, assunto_id, nome, ordem) VALUES (1, 1, 'Crase', 1), (2, 2, 'Remédios', 1);
      INSERT INTO prova (id, data) VALUES (1, '2099-06-12');
      UPDATE cadastro SET concluido_em = '2026-12-20T10:00:00';
      INSERT INTO faixa_horario (tipo, dia_semana, inicio_min, fim_min)
        VALUES ('sono',0,1380,420),('sono',1,1380,420),('sono',2,1380,420),('sono',3,1380,420),
               ('sono',4,1380,420),('sono',5,1380,420),('sono',6,1380,420);
    `);
    db.close();
  });
  const antes = await app.ler();
  expect(antes.concluido).toBe(true);
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.getByRole('heading', { name: 'Quanto você quer estudar por dia?' })).toBeVisible();

  await page.getByRole('button', { name: 'Salvar limites' }).click();
  const lista = page.locator('#faltas');
  await expect(lista).toBeFocused();
  await expect(lista.getByRole('listitem')).toHaveText(['Falta o limite de estudo dos sete dias.']);
  await lista.getByRole('button').click();
  await expect(limite(page, 1)).toBeFocused();

  await preencherLimites(page, '1');
  // Falha de rede: o digitado fica e "Tentar de novo" salva.
  let falhar = true;
  await page.route('**/api/cadastro/semana', (r) => (falhar ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'Salvar limites' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Não consegui salvar.' })).toBeVisible();
  await expect(limite(page, 1)).toHaveValue('1');
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();

  await expect(page.locator('.dia').first()).toContainText('Base 20 min · Específicas 40 min');
  await expect(page.getByRole('button', { name: 'Salvar limites' })).toHaveCount(0);
  const { limites, ...depois } = await app.ler();
  expect(limites).toEqual(Array(7).fill(60));
  const { limites: _, ...original } = antes;
  // O id da faixa de horário é refeito ao salvar a semana (história 1.2); o conteúdo é o mesmo.
  const semId = (c: any) => ({ ...c, semana: c.semana.map(({ id: _i, ...f }: any) => f) });
  expect(semId(depois)).toEqual(semId(original));
});

test('E02-REQ-01 na edição: limite alterado marca "(não salvo)", descarta e salva', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await page.getByRole('tab', { name: 'Semana-tipo' }).click();
  const seg = limite(page, 1);
  await expect(seg).toHaveValue('1 h');
  await seg.fill('60 min'); // o mesmo tempo, escrito de outro jeito
  await expect(page.getByRole('tab', { name: 'Semana-tipo', exact: true })).toBeVisible();
  await seg.fill('25 h');
  await expect(page.getByRole('tab', { name: 'Semana-tipo (não salvo)' })).toBeVisible();
  await page.getByRole('button', { name: 'Salvar semana-tipo' }).click();
  await expect(page.locator('#faltas').getByRole('listitem')).toHaveText(['Limite de segunda: o valor informado não é válido.']);
  await page.getByRole('button', { name: 'Descartar alterações' }).click();
  await expect(seg).toHaveValue('1 h');

  await seg.fill('2');
  await page.getByRole('button', { name: 'Salvar semana-tipo' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
  await expect(seg).toHaveValue('2 h');
  expect((await app.ler()).limites).toEqual([60, 120, 60, 60, 60, 60, 60]);
});

test('"Meu ciclo": falha ao abrir oferece "Tentar de novo"; específicas que não couberam avisam', async ({ page, app }) => {
  await app.semear();
  const c = await app.ler();
  c.edital[1].peso = 2; // 60 min × 2/22 = 5 min: nunca chega a 15
  await app.put('edital', { modo: 'aba', edital: c.edital });
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  let falhar = true;
  await page.route('**/api/ciclo', (r) => (falhar ? r.abort() : r.continue()));
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.getByRole('alert')).toContainText('Não consegui abrir seu ciclo.');
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.locator('.dia')).toHaveCount(7);
  await expect(page.locator('.note')).toContainText('As matérias específicas não couberam em nenhum dia');
});

// História 2.2 --------------------------------------------------------------

/** Mexe no banco com o app fechado (os estados do bloco e o passar dos dias ainda não têm tela). */
const noBanco = (app: App, sql: string) =>
  app.reiniciar(() => {
    const db = new DatabaseSync(app.dbPath);
    db.exec(sql);
    db.close();
  });
const abrirCiclo = async (page: Page, app: App) => {
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.locator('.dia, .datebox, .limites').first()).toBeVisible();
};
const blocos = (page: Page) => page.locator('.blocos li strong').allTextContents();

test('E02-REQ-19/21: um dia perdido desloca a mesma sequência; mudar o peso muda os pendentes; peso 0 não muda nada', async ({ page, app }) => {
  await app.semear();
  const c = await app.ler();
  c.edital.push({ nome: 'Informática', peso: 25, faixaBase: false, assuntos: [{ nome: 'Redes', topicos: [{ nome: 'TCP' }] }] });
  await app.put('edital', { modo: 'aba', edital: c.edital });
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  await abrirCiclo(page, app);
  const antes = await blocos(page);

  await noBanco(app, "UPDATE bloco_planejado SET dia = date(dia, '-1 day')");
  await abrirCiclo(page, app);
  await expect(page.locator('.dia h2').first()).toContainText('Hoje');
  expect(await blocos(page)).toEqual(antes);

  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  const peso = page.getByLabel('Peso de Informática');
  await peso.fill('0');
  await peso.press('Tab');
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  await expect(page.locator('#faltas')).toBeFocused();
  const { blocos: igual } = await (await fetch(`${app.url}/api/ciclo`)).json();
  expect(igual.map((b: any) => b.materia)).toEqual(antes);

  await peso.fill('75');
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.locator('.blocos li', { hasText: 'Informática' })).toHaveCount(3);
});

test('E02-REQ-21: matéria excluída sai de "Meu ciclo"', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await abrirCiclo(page, app);
  await expect(page.locator('.blocos li', { hasText: 'Direito Administrativo' })).not.toHaveCount(0);
  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await page.getByRole('button', { name: 'Excluir Direito Administrativo' }).click();
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.locator('.dia')).toHaveCount(7);
  await expect(page.locator('.blocos li', { hasText: 'Direito Administrativo' })).toHaveCount(0);
});

test('E02-REQ-26: prova passada pede nova data em "Meu ciclo"; recusa data passada; ao salvar, mostra o ciclo', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, `UPDATE prova SET data = '${dia(-1)}'`);
  await abrirCiclo(page, app);
  await expect(page.getByText('A data da sua prova já passou.')).toBeVisible();
  await expect(page.locator('.dia')).toHaveCount(0);
  await expect(page.locator('#e-data')).toContainText('Essa data já passou');

  await page.getByRole('button', { name: 'Salvar data' }).click();
  await expect(page.locator('#faltas')).toBeFocused();
  await page.locator('#faltas').getByRole('button').click();
  await expect(page.locator('#data')).toBeFocused();

  await page.locator('#data').fill(dia(30));
  await page.getByRole('button', { name: 'Salvar data' }).click();
  await expect(page.locator('.dia h2').first()).toContainText('Hoje');
  expect((await app.ler()).prova).toBe(dia(30));
});

test('E02-REQ-26: nada cabe até a prova: "Meu ciclo" diz isso', async ({ page, app }) => {
  await app.semear({ concluir: true });
  const { semana, limites } = await app.ler();
  limites[new Date().getDay()] = 0;
  await app.put('semana', { modo: 'aba', semana, limites });
  await app.put('prova', { modo: 'aba', data: dia(0) });
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.getByText('Nenhum outro bloco cabe até a data da prova.')).toBeVisible();
  await expect(page.locator('.dia')).toHaveCount(0);
});

test('E02-REQ-19: o dia vira com "Meu ciclo" aberto: a tela busca o ciclo de novo', async ({ page, app }) => {
  await app.semear({ concluir: true });
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  await page.clock.setFixedTime(ontem);
  let buscas = 0;
  await page.route('**/api/ciclo', (r) => {
    buscas++;
    return r.continue();
  });
  await abrirCiclo(page, app);
  const focar = () => page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await focar();
  expect(buscas).toBe(1); // mesmo dia: nada a buscar
  await page.clock.setFixedTime(new Date());
  await focar();
  await expect(page.locator('.dia h2').first()).toContainText('Hoje');
  expect(buscas).toBe(2);
});
