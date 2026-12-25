// E2E do épico 6 ("Caderno de erros" e as revisões no dia), com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { br, dia, noBanco, test, type App } from './app.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const aba = (p: Page, name: string) => p.getByRole('tab', { name, exact: true });
const itens = (p: Page) => p.getByRole('tabpanel').getByRole('listitem');

/** Um bloco de 10 novas no assunto, `d` dias atrás. */
const registro = (assunto: string, certas: number, d: number, atividade = 'questoes') =>
  `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
   SELECT id, '${atividade}', 'ativo', '${dia(-d)}T08:00:00', 40, 10, ${certas} FROM assunto WHERE nome = '${assunto}';`;
async function abrir(p: Page, app: App) {
  await p.goto(app.url);
  await botao(p, 'Caderno de erros').click();
  await expect(titulo(p)).toHaveText('Caderno de erros');
}
/** Quatro assuntos: um por situação. */
async function edital(app: App) {
  await app.semear({ concluir: true });
  const m = (nome: string, peso: number, ...assuntos: string[]) => ({ nome, peso, faixaBase: false, assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: `${a} 1` }] })) });
  await app.put('edital', { modo: 'aba', edital: [m('Português', 20, 'Sintaxe', 'Crase'), m('Direito', 25, 'Atos', 'Poderes')] });
}

test('E06-REQ-10 a 12: cada assunto na sua aba, com degrau e data', async ({ page, app }) => {
  await edital(app);
  await noBanco(
    app,
    registro('Sintaxe', 8, 1) +
      registro('Atos', 8, 4) +
      registro('Crase', 8, 0) +
      registro('Poderes', 8, 60) +
      [58, 50, 2].map((d) => registro('Poderes', 8, d, 'revisao')).join(''),
  );
  await abrir(page, app);
  await expect(aba(page, 'A fazer (2)')).toHaveAttribute('aria-selected', 'true');
  await expect(itens(page)).toHaveText(['AtosDireitoRevisão de 1 diaAtrasada há 3 dias', 'SintaxePortuguêsRevisão de 1 diaVence hoje']);
  await expect(itens(page).first().getByText('Atrasada há 3 dias')).toHaveCSS('font-weight', '700');
  await aba(page, 'Próximas (1)').click();
  await expect(itens(page)).toHaveText([`CrasePortuguêsRevisão de 1 diaEm ${br(dia(1))}`]);
  await aba(page, 'Encerradas (1)').click();
  await expect(itens(page)).toHaveText([`PoderesDireitoRevisão de 30 diasSaiu em ${br(dia(-2))}`]);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator('header.barra')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }
});

test('BUG-14 / E06-REQ-13: abas vazias explicam; um erro novo aparece ao voltar à janela, na mesma aba', async ({ page, app }) => {
  await edital(app);
  await abrir(page, app);
  await expect(page.getByRole('tabpanel')).toHaveText('Nenhuma revisão para hoje.');
  await aba(page, 'Encerradas (0)').click();
  await expect(page.getByRole('tabpanel')).toHaveText(/^Nenhum assunto saiu do caderno ainda\./);
  await aba(page, 'Próximas (0)').click();
  await expect(page.getByRole('tabpanel')).toHaveText(
    'Nenhuma revisão marcada. Um assunto entra aqui quando um bloco tem erro ou chute, ou quando um bloco com 10 ou mais questões novas fica abaixo de 70% de acerto limpo.',
  );
  const db = new DatabaseSync(app.dbPath);
  db.exec(registro('Atos', 8, 0));
  db.close();
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(aba(page, 'Próximas (1)')).toHaveAttribute('aria-selected', 'true');
  await expect(itens(page)).toHaveCount(1);
});

test('E06-REQ-13: falha ao abrir oferece "Tentar de novo"', async ({ page, app }) => {
  await edital(app);
  let falhar = true;
  await page.route('**/api/caderno', (r) => (falhar ? r.abort() : r.continue()));
  await abrir(page, app);
  await expect(page.getByRole('alert')).toHaveText(/^Não consegui abrir seu caderno\. Confira se o app ainda está rodando e tente de novo\./);
  falhar = false;
  await botao(page, 'Tentar de novo').click();
  await expect(aba(page, 'A fazer (0)')).toBeVisible();
});

test('E06-REQ-01/09: registrar com erro leva ao caderno; abrir e voltar mantém o rascunho', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  const campo = (nome: string) => page.getByLabel(nome, { exact: true });
  await campo('Questões feitas').fill('14');
  await botao(page, 'Caderno de erros').click();
  await expect(aba(page, 'Próximas (0)')).toBeVisible();
  await botao(page, 'Voltar à tela inicial').click();
  await expect(campo('Questões feitas')).toHaveValue('14');
  await campo('Certas').fill('12');
  await campo('Certas no chute').fill('0');
  await campo('Certas com consulta').fill('0');
  await botao(page, 'Salvar registro').click();
  await expect(botao(page, 'Corrigir registro')).toBeVisible();
  await botao(page, 'Caderno de erros').click();
  await aba(page, 'Próximas (1)').click();
  await expect(itens(page)).toHaveText([new RegExp(`Revisão de 1 diaEm ${br(dia(1))}$`)]);
});

// História 6.2: fazer a revisão ----------------------------------------------

test('E06-REQ-14 a 17: a revisão abre a sessão; registrar, corrigir e seguir para o ciclo', async ({ page, app }) => {
  await edital(app);
  await noBanco(app, registro('Atos', 8, 2));
  await page.goto(app.url);
  const campo = (nome: string) => page.getByLabel(nome, { exact: true });
  const painel = page.locator('.proximo');
  await expect(painel).toContainText('Atos');
  await expect(painel).toContainText('Revisão (ativo): refazer as erradas por 10 min; depois, questões novas por 20 min');
  await expect(painel).toContainText('Atos, só as que você errou. Depois, Atos, 10 questões novas');
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await botao(page, 'Registrar bloco').click();
  await expect(campo('Questões refeitas')).toBeFocused();
  await expect(page.getByText('Como você começou?')).toHaveCount(0);
  await botao(page, 'Salvar registro').click();
  await expect(campo('Questões refeitas')).toBeFocused();
  await expect(page.getByText('Informe quantas questões erradas você refez. Se não refez nenhuma, escreva 0.')).toBeVisible();
  await campo('Questões refeitas').fill('3');
  await campo('Certas nas refeitas').fill('4');
  await campo('Questões feitas').fill('10');
  await campo('Certas').fill('6');
  await campo('Certas no chute').fill('0');
  await botao(page, 'Salvar registro').click();
  await expect(page.getByText('As certas (4) não podem passar das refeitas (3).')).toBeVisible();
  await campo('Certas nas refeitas').fill('2');
  // O rascunho aguenta a recarga, com as refeitas.
  await page.reload();
  await expect(campo('Certas nas refeitas')).toHaveValue('2');
  await botao(page, 'Salvar registro').click();
  const resumo = page.locator('.resumo');
  await expect(resumo).toContainText(`Refeitas: 2 certas de 3. Acerto limpo: 60% (6 de 10).`);
  await expect(resumo).toContainText(`Abaixo de 70%, a revisão volta a 1 dia: ${br(dia(1))}.`);
  await botao(page, 'Corrigir registro').click();
  await expect(campo('Questões refeitas')).toHaveValue('3');
  await expect(campo('Questões refeitas')).toBeFocused();
  await campo('Certas').fill('8');
  await botao(page, 'Salvar registro').click();
  await expect(resumo).toContainText(`Próxima revisão em 7 dias, ${br(dia(7))}.`);
  // Sem outra revisão vencida, o ciclo segue.
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(painel).toContainText('questões');
  await expect(painel).not.toContainText('Revisão');
  await botao(page, 'Caderno de erros').click();
  await aba(page, 'Próximas (1)').click();
  await expect(itens(page)).toHaveText([`AtosDireitoRevisão de 7 diasEm ${br(dia(7))}`]);
});

test('E06-REQ-14/20: desfazer oferece a mesma revisão; com menos de 10 novas ela continua vencida', async ({ page, app }) => {
  await edital(app);
  await noBanco(app, registro('Atos', 8, 2));
  await page.goto(app.url);
  await botao(page, 'Começar').click();
  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(page.locator('.proximo')).toContainText('Revisão (ativo)');
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  for (const [nome, valor] of [['Questões refeitas', '0'], ['Questões feitas', '5'], ['Certas', '5'], ['Certas no chute', '0']]) {
    await page.getByLabel(nome, { exact: true }).fill(valor);
  }
  await botao(page, 'Salvar registro').click();
  await expect(page.locator('.resumo')).toContainText('A revisão continua vencida.');
  await expect(page.locator('.proximo')).toContainText('Revisão (ativo)');
  // Corrigir a revisão curta reabre a mesma, e com 10 novas ela avança.
  await botao(page, 'Corrigir registro').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(page.getByLabel('Questões refeitas', { exact: true })).toHaveValue('0');
  await page.getByLabel('Questões feitas', { exact: true }).fill('10');
  await page.getByLabel('Certas', { exact: true }).fill('10');
  await botao(page, 'Salvar registro').click();
  await expect(page.locator('.resumo')).toContainText(`Próxima revisão em 7 dias, ${br(dia(7))}.`);
});

// História 6.3: dosar as revisões no dia -------------------------------------

/** Limites da semana em minutos: hoje e os outros dias. */
const limites = (app: App, hoje: number, outros = hoje) =>
  app.put('semana', {
    modo: 'aba',
    semana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 })),
    limites: Array.from({ length: 7 }, (_, d) => (d === new Date().getDay() ? hoje : outros)),
  });
async function abrirCiclo(p: Page, app: App) {
  await p.goto(app.url);
  await botao(p, 'Meu ciclo').click();
  await expect(titulo(p)).toHaveText('Meu ciclo');
}
/** Português é da base, com 40% dos pesos. */
async function comBase(app: App) {
  await app.semear({ concluir: true });
  const m = (nome: string, peso: number, faixaBase: boolean, ...assuntos: string[]) => ({ nome, peso, faixaBase, assuntos: assuntos.map((a) => ({ nome: a, topicos: [{ nome: `${a} 1` }] })) });
  await app.put('edital', { modo: 'aba', edital: [m('Português', 40, true, 'Sintaxe', 'Crase'), m('Direito', 60, false, 'Atos', 'Poderes')] });
}
const painelHoje = (p: Page) => p.locator('section.dia', { has: p.getByRole('heading', { name: /^Hoje, / }) });

test('E06-REQ-14/21/24/26: "Meu ciclo" mostra as revisões que cabem antes dos blocos, o total e quantas passam', async ({ page, app }) => {
  await comBase(app);
  await limites(app, 120);
  await noBanco(app, registro('Atos', 8, 5) + registro('Poderes', 8, 4) + registro('Crase', 8, 3));
  await abrirCiclo(page, app);
  const hoje = painelHoje(page);
  await expect(hoje.locator('.topo')).toContainText('Revisões 1 h · Base 24 min · Específicas 36 min');
  const linhas = hoje.getByRole('listitem');
  await expect(linhas).toHaveCount(4);
  await expect(linhas.nth(0)).toHaveText('RevisãoDireitoAtos30 min · 10 questões novasRefaça as erradas nos primeiros 10 min');
  await expect(linhas.nth(1)).toContainText('Poderes');
  await expect(linhas.nth(2)).toContainText(/^BasePortuguês/);
  await expect(linhas.nth(3)).toContainText(/^EspecíficaDireito/);
  await expect(hoje).toContainText(/1 revisão passa para o próximo dia de estudo\.$/);
  await expect(page.locator('.note')).toHaveCount(0);
  for (const width of [1280, 375]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(linhas.first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  }

  // A tela inicial oferece as duas e, depois, o ciclo.
  await botao(page, 'Voltar à tela inicial').click();
  const painel = page.locator('.proximo');
  for (const assunto of ['Atos', 'Poderes']) {
    await expect(painel).toContainText(`${assunto}, só as que você errou. Depois, ${assunto}, 10 questões novas`);
    await botao(page, 'Começar').click();
    if (assunto === 'Atos') {
      // Em andamento, ela sai da lista, e o ciclo de hoje não muda.
      await botao(page, 'Meu ciclo').click();
      await expect(linhas).toHaveCount(3);
      await expect(hoje.locator('.topo')).toContainText('Revisões 30 min · Base 24 min · Específicas 36 min');
      await botao(page, 'Voltar à tela inicial').click();
    }
    await botao(page, 'Registrar bloco').click();
    for (const [nome, valor] of [['Questões refeitas', '0'], ['Questões feitas', '10'], ['Certas', '10'], ['Certas no chute', '0']]) {
      await page.getByLabel(nome, { exact: true }).fill(valor);
    }
    await botao(page, 'Salvar registro').click();
    await expect(titulo(page)).toHaveText('Próximo bloco');
  }
  await expect(painel).toContainText('Português');
  await expect(painel).not.toContainText('Revisão');
});

test('E06-REQ-26: dia só com revisões, no plural; sem dia de estudo hoje, a frase vira nota', async ({ page, app }) => {
  await comBase(app);
  await limites(app, 40, 120);
  await noBanco(app, registro('Atos', 8, 5) + registro('Poderes', 8, 4) + registro('Crase', 8, 3));
  await abrirCiclo(page, app);
  const hoje = painelHoje(page);
  await expect(hoje.locator('.topo')).toContainText(/Revisões 40 min$/);
  await expect(hoje.getByRole('listitem')).toHaveText(['RevisãoDireitoAtos40 min · 13 questões novasRefaça as erradas nos primeiros 13 min']);
  await expect(hoje).toContainText('2 revisões passam para o próximo dia de estudo.');
  await expect(page.locator('section.dia').nth(1)).toContainText('Amanhã, ');
  await expect(page.locator('section.dia').nth(1)).not.toContainText('Revis');

  await limites(app, 0, 120);
  await abrirCiclo(page, app);
  await expect(page.locator('section.dia').first()).toContainText('Amanhã, ');
  await expect(page.locator('section.dia').first()).not.toContainText('Revis');
  await expect(hoje).toHaveCount(0);
  await expect(page.locator('.note')).toHaveText('3 revisões passam para o próximo dia de estudo.');
  await botao(page, 'Voltar à tela inicial').click();
  await expect(page.locator('.proximo')).toContainText('Atos, só as que você errou.');
  const aviso = page.getByText(/^Nada pendente para hoje\. Este bloco é de amanhã, .* Se quiser, adiante\.$/);
  await expect(aviso).toBeVisible();
  await botao(page, 'Começar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(page.getByRole('main')).toContainText('Atos');
  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(page.locator('.proximo')).toContainText('Atos, só as que você errou.');
  await expect(aviso).toBeVisible();
});

test('E06-REQ-24/26: sem dia de estudo até a prova, "Meu ciclo" diz que as revisões não cabem', async ({ page, app }) => {
  await comBase(app);
  await limites(app, 0, 60);
  await app.put('prova', { modo: 'aba', data: dia(0) });
  await noBanco(app, registro('Atos', 8, 5));
  await abrirCiclo(page, app);
  await expect(page.locator('.note')).toHaveText('1 revisão não cabe até a data da prova.');
  await expect(page.getByText('Nenhum outro bloco cabe até a data da prova.')).toBeVisible();
  await noBanco(app, registro('Poderes', 8, 4));
  await abrirCiclo(page, app);
  await expect(page.locator('.note')).toHaveText('2 revisões não cabem até a data da prova.');
});

test('BUG-07/08 (D66): a revisão curta vai para depois da outra vencida na tela inicial, em "Meu ciclo" e em "A fazer"', async ({ page, app }) => {
  await comBase(app);
  await limites(app, 240);
  await noBanco(app, registro('Atos', 8, 5) + registro('Poderes', 8, 4));
  await page.goto(app.url);
  const painel = page.locator('.proximo');
  await expect(painel).toContainText('Atos, só as que você errou.');
  await botao(page, 'Começar').click();
  await botao(page, 'Registrar bloco').click();
  for (const [nome, valor] of [['Questões refeitas', '0'], ['Questões feitas', '5'], ['Certas', '5'], ['Certas no chute', '0'], ['Tempo de estudo', '20']]) {
    await page.getByLabel(nome, { exact: true }).fill(valor);
  }
  await botao(page, 'Salvar registro').click();
  await expect(page.locator('.resumo')).toContainText('A revisão continua vencida.');
  await expect(painel).toContainText('Poderes, só as que você errou.');

  await botao(page, 'Meu ciclo').click();
  const revisoes = painelHoje(page).getByRole('listitem').filter({ hasText: /^Revisão/ });
  await expect(revisoes).toHaveText([/^RevisãoDireitoPoderes/, /^RevisãoDireitoAtos/]);
  await botao(page, 'Voltar à tela inicial').click();

  await botao(page, 'Caderno de erros').click();
  await expect(itens(page)).toHaveText(['PoderesDireitoRevisão de 1 diaAtrasada há 3 dias', 'AtosDireitoRevisão de 1 diaAtrasada há 4 dias']);
});
