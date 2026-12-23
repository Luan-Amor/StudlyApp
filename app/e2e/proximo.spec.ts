// E2E da história 3.1 (tela inicial: próximo bloco, começar e desfazer), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { diaPorExtenso } from '../shared/cadastro.ts';
import { dia, noBanco, test, type App } from './app.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const painel = (p: Page) => p.locator('.proximo');
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const aviso = (p: Page) => p.getByRole('alert');

const FALHA = 'Confira se o app ainda está rodando e tente de novo.';

/** Lê o banco com o app aberto. */
function consultar(app: App, sql: string): any[] {
  const db = new DatabaseSync(app.dbPath, { readOnly: true });
  try {
    return db.prepare(sql).all().map((r) => ({ ...r }));
  } finally {
    db.close();
  }
}
const emAndamento = (app: App) => consultar(app, "SELECT id, iniciado_em FROM bloco_planejado WHERE estado = 'em_andamento'");
const pendentes = (app: App) => consultar(app, "SELECT * FROM bloco_planejado WHERE estado = 'pendente' ORDER BY id");

/** Ontem, no horário dado: para o relógio do navegador (o do servidor continua em hoje). */
const ontem = (h: number, min: number, s = 0) => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, h, min, s);
};

/** Zera o limite de hoje, com o cadastro já concluído. */
async function semEstudoHoje(app: App) {
  const { semana, limites } = await app.ler();
  limites[new Date().getDay()] = 0;
  await app.put('semana', { modo: 'aba', semana, limites });
}
const ciclo = async (page: Page) => {
  await botao(page, 'Meu ciclo').click();
  await expect(page.locator('.dia').first()).toBeVisible();
  const texto = await page.locator('.dia').allInnerTexts();
  await botao(page, 'Voltar à tela inicial').click();
  return texto;
};

test('E03-REQ-01 a 06 / INV-10, INV-12: um só bloco, com os dados dele, e os dois links', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(painel(page)).toHaveCount(1);
  await expect(painel(page).getByRole('heading')).toHaveText('Língua Portuguesa');
  for (const t of ['Sintaxe', '27 min', 'Atividade', 'Filtro no QConcursos']) await expect(painel(page)).toContainText(t);
  await expect(painel(page).locator('dd')).toHaveText([
    'Leitura (passivo) ou resumo (ativo) por 9 min; depois, questões (ativo) por 18 min',
    'Sintaxe, 10 questões',
  ]);
  await expect(botao(page, 'Começar')).toBeEnabled();
  await expect(page.locator('.btn.pri')).toHaveCount(1);
  // Nada além do bloco: nem outros, nem faixa, nem total, nem aviso de dia, nem link externo.
  await expect(page.locator('main')).not.toContainText(/Direito Administrativo|Base|Específica|Nada pendente|%/);
  await expect(page.locator('a')).toHaveCount(0);

  await botao(page, 'Meu ciclo').click();
  await expect(titulo(page)).toHaveText('Meu ciclo');
  await botao(page, 'Voltar à tela inicial').click();
  await botao(page, 'Editar cadastro').click();
  await expect(page.getByRole('tab', { name: 'Edital' })).toBeVisible();
});

test('E03-REQ-07: sem estudo hoje, mostra o bloco de amanhã com o dia e deixa adiantar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await semEstudoHoje(app);
  await page.goto(app.url);
  await expect(
    page.getByText(`Nada pendente para hoje. Este bloco é de amanhã, ${diaPorExtenso(dia(1))}. Se quiser, adiante.`, { exact: true }),
  ).toBeVisible();
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(painel(page)).toContainText(/Começou às \d\d:\d\d\. Fim previsto: \d\d:\d\d/);
});

test('E03-REQ-08: faltam limites, prova passada e os dois: um só pedido, que abre "Meu ciclo"', async ({ page, app }) => {
  await app.semear({ concluir: true });
  const pedido = async (texto: string, acao: string, noCiclo: string) => {
    await page.goto(app.url);
    await expect(page.getByText(texto, { exact: true })).toBeVisible();
    await expect(titulo(page)).toHaveText('Próximo bloco');
    await expect(painel(page)).toHaveCount(0);
    await expect(page.locator('.btn')).toHaveText([acao]);
    await expect(botao(page, 'Editar cadastro')).toBeVisible();
    await botao(page, acao).click();
    await expect(titulo(page)).toHaveText('Meu ciclo');
    await expect(botao(page, noCiclo)).toBeVisible();
  };
  const limites = ['Para montar seu ciclo, falta dizer quanto você quer estudar em cada dia.', 'Informar limites', 'Salvar limites'] as const;
  await noBanco(app, `UPDATE prova SET data = '${dia(-1)}'`);
  await pedido('A data da sua prova já passou. Informe uma nova data para o ciclo continuar de onde parou.', 'Informar nova data', 'Salvar data');
  await noBanco(app, 'DELETE FROM limite_dia');
  await pedido(...limites);
  await noBanco(app, `UPDATE prova SET data = '${dia(90)}'`);
  await pedido(...limites);
});

test('E03-REQ-09: nada cabe até a prova: diz o motivo, sem Começar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await semEstudoHoje(app);
  await app.put('prova', { modo: 'aba', data: dia(0) });
  await page.goto(app.url);
  await expect(
    page.getByText('Nenhum outro bloco cabe até a data da prova. Para mudar a data ou os limites de estudo, use “Editar cadastro”.', { exact: true }),
  ).toBeVisible();
  await expect(painel(page)).toHaveCount(0);
  await expect(page.locator('.btn')).toHaveCount(0);
  await expect(botao(page, 'Meu ciclo')).toBeVisible();
});

test('E03-REQ-10: o dia vira com a tela aberta, com e sem bloco em andamento; a hora anda sem nova busca', async ({ page, app }) => {
  await app.semear({ concluir: true });
  let buscas = 0;
  await page.route('**/api/proximo', (r) => {
    buscas++;
    return r.continue();
  });
  // Ontem, às 23:58:30, no relógio do navegador; o servidor já está em hoje.
  await page.clock.install({ time: ontem(23, 58, 30) });
  await page.goto(app.url);
  await expect(botao(page, 'Começar')).toBeVisible();
  await expect(page.getByText('Este bloco é de amanhã')).toBeVisible();
  const inicial = buscas;
  await page.clock.fastForward(60_000);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  expect(buscas).toBe(inicial); // mesmo dia: nada a buscar
  await page.clock.fastForward(60_000);
  await expect(page.getByText('Este bloco é de amanhã')).toHaveCount(0);
  await expect.poll(() => buscas).toBe(inicial + 1);

  // Bloco de 27 min começado ontem às 23:40: acaba às 00:07 de hoje.
  await noBanco(app, `UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = '${dia(-1)}T23:40:00' WHERE ordem = 1`);
  await page.clock.setSystemTime(ontem(23, 58, 30));
  await page.goto(app.url);
  await expect(painel(page)).toContainText('Começou às 23:40. Fim previsto: 00:07 do dia seguinte.');
  const antes = buscas;
  await page.clock.fastForward(120_000);
  await expect(painel(page)).toContainText('Começou ontem, às 23:40. Fim previsto: 00:07.');
  await expect.poll(() => buscas).toBe(antes + 1);
  await page.clock.fastForward(600_000);
  await expect(page.getByText('Começou ontem, às 23:40.', { exact: true })).toBeVisible();
  expect(buscas).toBe(antes + 1);
});

test('E03-REQ-10: matéria renomeada aparece ao voltar à tela inicial, inclusive em andamento', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  const renomear = async (de: string, para: string) => {
    await expect(painel(page).getByRole('heading')).toHaveText(de);
    await botao(page, 'Editar cadastro').click();
    await page.getByLabel('Nome da matéria').first().fill(para);
    await botao(page, 'Salvar edital').click();
    await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
    await botao(page, 'Voltar à tela inicial').click();
    await expect(painel(page).getByRole('heading')).toHaveText(para);
  };
  await renomear('Língua Portuguesa', 'Português');
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await renomear('Português', 'Gramática');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

test('E03-REQ-13: clique duplo em Começar não desfaz, e em Desfazer não recomeça; o foco vai ao título', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  /** Clique duplo em que a tela troca de botão entre os cliques: o segundo cai no botão novo. */
  const duplo = async (nome: string, depois: string) => {
    for (const [i, b] of [nome, depois].entries()) {
      await expect(botao(page, b)).toBeEnabled();
      const c = (await botao(page, b).boundingBox())!;
      await page.mouse.move(c.x + 20, c.y + c.height / 2);
      await page.mouse.down({ clickCount: i + 1 });
      await page.mouse.up({ clickCount: i + 1 });
    }
    await page.waitForTimeout(300);
    await expect(botao(page, depois)).toBeEnabled();
  };
  await duplo('Começar', 'Desfazer início');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  expect(emAndamento(app)).toHaveLength(1);
  await duplo('Desfazer início', 'Começar');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(emAndamento(app)).toHaveLength(0);

  // Pelo teclado, a ação funciona e o foco vai ao título.
  await botao(page, 'Começar').press('Enter');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(titulo(page)).toBeFocused();
  await botao(page, 'Desfazer início').press('Enter');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(titulo(page)).toBeFocused();
});

test('E03-REQ-13/14/16: abas antigas recebem o aviso e o estado atual', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  const outra = await context.newPage();
  await outra.goto(app.url);
  await expect(botao(outra, 'Começar')).toBeVisible();

  // Limite mudou: a duração mostrada não vale mais.
  const { semana } = await app.ler();
  await app.put('semana', { modo: 'aba', semana, limites: Array(7).fill(90) });
  await botao(page, 'Começar').click();
  await expect(aviso(page)).toHaveText('O próximo bloco mudou enquanto esta tela estava aberta. Confira antes de começar.');
  await expect(painel(page)).toContainText('40 min');
  expect(emAndamento(app)).toHaveLength(0);
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(aviso(page)).toHaveCount(0);
  const [inicio] = emAndamento(app);

  await botao(outra, 'Começar').click();
  await expect(aviso(outra)).toHaveText('Já havia um bloco em andamento. Nenhum outro foi começado.');
  await expect(botao(outra, 'Desfazer início')).toBeEnabled();
  expect(emAndamento(app)).toEqual([inicio]);

  await noBancoAberto(app, `UPDATE bloco_planejado SET iniciado_em = '${dia(0)}T00:00:00' WHERE id = ${inicio.id}`);
  await botao(outra, 'Desfazer início').click();
  await expect(aviso(outra)).toHaveText('O bloco em andamento mudou enquanto esta tela estava aberta. Nada foi desfeito.');
  expect(emAndamento(app)).toHaveLength(1);
});

/** Grava com o app no ar, para a aba aberta continuar no mesmo endereço. */
function noBancoAberto(app: App, sql: string) {
  const db = new DatabaseSync(app.dbPath);
  db.exec(`PRAGMA busy_timeout = 5000; ${sql}`);
  db.close();
}

test('E03-REQ-17: falha ao abrir, ao começar e ao desfazer: mensagem de cada caso, e repetir funciona', async ({ page, app }) => {
  await app.semear({ concluir: true });
  let falhar = true;
  await page.route(/\/api\/proximo/, (r) => (falhar ? r.abort() : r.continue()));
  await page.goto(app.url);
  await expect(aviso(page)).toContainText(`Não consegui abrir seu próximo bloco. ${FALHA}`);
  await expect(botao(page, 'Meu ciclo')).toBeVisible();
  await expect(page.locator('.btn.pri')).toHaveCount(1);
  falhar = false;
  await botao(page, 'Tentar de novo').click();
  await expect(painel(page)).toContainText('Sintaxe');
  await expect(titulo(page)).toBeFocused();

  for (const [acao, texto, depois] of [
    ['Começar', 'Não consegui começar o bloco.', 'Bloco em andamento'],
    ['Desfazer início', 'Não consegui desfazer o início.', 'Próximo bloco'],
  ]) {
    falhar = true;
    await botao(page, acao).click();
    await expect(aviso(page)).toHaveText(`${texto} ${FALHA}`);
    await expect(painel(page)).toContainText('Sintaxe');
    await expect(botao(page, acao)).toBeEnabled();
    await expect(botao(page, acao)).toBeFocused();
    falhar = false;
    // Longe do clique anterior, para não contar como clique duplo.
    await botao(page, acao).press('Enter');
    await expect(titulo(page)).toHaveText(depois);
    await expect(aviso(page)).toHaveCount(0);
  }
});

test('E03-REQ-02/12: em andamento sem assunto e sem início gravado', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, "UPDATE bloco_planejado SET estado = 'em_andamento', assunto_id = NULL, iniciado_em = NULL WHERE ordem = 1");
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(painel(page).getByText('Assunto retirado do edital', { exact: true })).toBeVisible();
  await expect(painel(page).locator('dd').last()).toHaveText('Língua Portuguesa, 10 questões');
  await expect(painel(page)).not.toContainText('Começou');
  await expect(botao(page, 'Desfazer início')).toBeEnabled();
});

test('E03-REQ-09: nenhum pendente: diz isso, sem painel nem Começar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.route('**/api/proximo', (r) => r.fulfill({ json: { estado: { t: 'nenhum' } } }));
  await page.goto(app.url);
  await expect(page.getByText('Nenhum bloco pendente.', { exact: true })).toBeVisible();
  await expect(painel(page)).toHaveCount(0);
  await expect(botao(page, 'Começar')).toHaveCount(0);
  for (const link of ['Meu ciclo', 'Editar cadastro']) await expect(botao(page, link)).toBeVisible();
});

test('E03-REQ-10: resposta atrasada da virada do dia não repõe o bloco já começado', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.clock.install({ time: ontem(23, 58, 30) });
  await page.goto(app.url);
  await expect(botao(page, 'Começar')).toBeVisible();
  const lida = Promise.withResolvers<void>();
  const soltar = Promise.withResolvers<void>();
  await page.route('**/api/proximo', async (r) => {
    const resposta = await r.fetch(); // lida do servidor antes de Começar
    lida.resolve();
    await soltar.promise;
    await r.fulfill({ response: resposta });
  });
  await page.clock.fastForward(120_000);
  await lida.promise;
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  const velha = page.waitForResponse('**/api/proximo');
  soltar.resolve();
  await (await velha).finished();
  await page.waitForTimeout(300);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(botao(page, 'Desfazer início')).toBeEnabled();
});

test('E03-REQ-10/17: a busca da virada do dia falha: mensagem de falha ao abrir, e "Tentar de novo" recupera', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.clock.install({ time: ontem(23, 58, 30) });
  await page.goto(app.url);
  await expect(painel(page)).toContainText('Sintaxe');
  let falhar = true;
  await page.route('**/api/proximo', (r) => (falhar ? r.abort() : r.continue()));
  await page.clock.fastForward(120_000);
  await expect(aviso(page)).toContainText(`Não consegui abrir seu próximo bloco. ${FALHA}`);
  await expect(painel(page)).toHaveCount(0);
  falhar = false;
  await botao(page, 'Tentar de novo').click();
  await expect(painel(page)).toContainText('Sintaxe');
  await expect(botao(page, 'Começar')).toBeEnabled();
});

test('E03-REQ-13: o botão fica desabilitado durante o envio', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  for (const [acao, rota, depois] of [
    ['Começar', 'comecar', 'Bloco em andamento'],
    ['Desfazer início', 'desfazer', 'Próximo bloco'],
  ]) {
    const soltar = Promise.withResolvers<void>();
    await page.route(`**/api/proximo/${rota}`, async (r) => {
      await soltar.promise;
      await r.continue();
    });
    await botao(page, acao).press('Enter');
    await expect(botao(page, acao)).toBeDisabled();
    soltar.resolve();
    await expect(titulo(page)).toHaveText(depois);
  }
});

test('E03-REQ-11/15/16: começa com um clique, fecha e reabre, vê o mesmo início, desfaz, e "Meu ciclo" é o mesmo', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  const antes = await ciclo(page);
  const gravado = pendentes(app);
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(botao(page, 'Começar')).toHaveCount(0);
  await expect(page.locator('.btn.pri')).toHaveCount(0);
  await expect(painel(page)).toContainText(
    'O registro do fim do bloco chega em uma próxima versão. Por enquanto, este bloco fica em andamento até você desfazer o início.',
  );
  const horario = await painel(page).getByText(/^Começou às/).innerText();
  const [inicio] = emAndamento(app);
  expect(horario).toContain(`Começou às ${inicio.iniciado_em.slice(11, 16)}. Fim previsto: `);

  await app.reiniciar();
  await page.goto(app.url);
  await expect(painel(page).getByText(/^Começou/)).toHaveText(horario);
  expect(emAndamento(app)).toEqual([inicio]);

  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(pendentes(app)).toEqual(gravado);
  expect(await ciclo(page)).toEqual(antes);
});

/** 67 letras largas: a matéria assim já espreme a duração em 1280 px. */
const PALAVRA = 'abdominomamoplastia'.repeat(4).slice(0, 67);
for (const [caso, materia, assunto] of [
  ['A: matéria longa', 'Conhecimentos Específicos de Administração Financeira e Orçamentária Pública', 'Sintaxe'],
  ['B: matéria média', 'Raciocínio Lógico e Matemático', 'Sintaxe'],
  ['C: matéria de uma palavra', PALAVRA, 'Sintaxe'],
  ['D: assunto de uma palavra', 'Língua Portuguesa', PALAVRA],
]) {
  test(`E03-REQ-02 / BUG-01 a 03, caso ${caso}: duração em uma linha e texto completo dentro do painel`, async ({ page, app }) => {
    await app.semear({ concluir: true });
    await app.put('edital', { modo: 'aba', edital: [{ nome: materia, peso: 20, faixaBase: true, assuntos: [{ nome: assunto, topicos: [{ nome: 'x' }] }] }] });
    await page.goto(app.url);
    const conferir = async (estado: string) => {
      await expect(titulo(page)).toHaveText(estado);
      await expect(painel(page).getByRole('heading')).toHaveText(materia);
      await expect(painel(page).getByText(assunto, { exact: true })).toBeVisible();
      await expect(painel(page).locator('dd')).toHaveText([/^Leitura \(passivo\) .* questões \(ativo\) por \d+ min$/, new RegExp(`^${assunto}, \\d+ questões$`)]);
      for (const width of [1280, 375]) {
        await page.setViewportSize({ width, height: 800 });
        // A duração é um item flexível: só o Range conta as linhas do texto dentro dela.
        const medida = await painel(page).evaluate((el) => {
          const texto = document.createRange();
          texto.selectNodeContents(el.querySelector('.topo .num')!);
          const sobra = (e: Element) => e.scrollWidth - e.clientWidth;
          return {
            linhas: texto.getClientRects().length,
            painel: Math.max(...[el, ...el.querySelectorAll('*')].map(sobra)),
            pagina: sobra(document.documentElement),
          };
        });
        expect.soft(medida, `${estado}, ${width} px`).toEqual({ linhas: 1, painel: 0, pagina: 0 });
      }
    };
    await conferir('Próximo bloco');
    await botao(page, 'Começar').click();
    await conferir('Bloco em andamento');
  });
}
