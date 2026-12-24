// E2E das histórias 4.2 e 4.3 e do ticket 4.5 (registrar o fim do bloco e corrigir o registro), com o servidor de verdade e banco temporário.
import { expect, type Page, type Route } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { consultar, dia, noBanco, test, type App } from './app.ts';

const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const painel = (p: Page) => p.locator('.proximo');
const botao = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const campo = (p: Page, name: string) => p.getByLabel(name, { exact: true });
const aviso = (p: Page) => p.getByRole('alert');
const resumo = (p: Page) => p.locator('.resumo');
const formulario = (p: Page) => p.getByRole('form', { name: 'Registro do bloco' });

const FALHA =
  'Não consegui salvar o registro. O que você digitou continua nesta tela. Confira se o app ainda está rodando e tente de novo.';
const MUDOU = 'O bloco em andamento mudou enquanto esta tela estava aberta. O registro não foi salvo.';
const JA = 'Este bloco já estava registrado. Vale o primeiro registro.';
const REGISTRAR = '**/api/proximo/registrar';
const CORRIGIR = '**/api/proximo/corrigir';
const FALHA_CORRIGIR = 'Não consegui abrir o registro para corrigir. Confira se o app ainda está rodando e tente de novo.';
const CICLO_MUDOU = 'O ciclo mudou enquanto esta tela estava aberta. O registro ficou como estava.';

const registros = (app: App) => consultar(app, 'SELECT * FROM registro_bloco ORDER BY id');
const sessoes = (app: App) =>
  consultar(app, 'SELECT iniciado_em, SUM(minutos) AS minutos, SUM(novas) AS novas FROM registro_bloco GROUP BY iniciado_em ORDER BY 1');

/** Hoje (ou `d` dias depois), no horário dado: para o relógio do navegador. O do servidor não muda. */
const as = (h: number, min: number, s = 0, d = 0) => {
  const x = new Date();
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() + d, h, min, s);
};
/** O primeiro bloco em andamento, com 42 min (14 de leitura), começado hoje às 14:05. */
const emCurso = (app: App, inicio: string | null = `${dia(0)}T14:05:00`) =>
  noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', duracao_min = 42, leitura_min = 14,
            iniciado_em = ${inicio === null ? 'NULL' : `'${inicio}'`} WHERE ordem = 1`,
  );
/** Grava com o app no ar. */
function noBancoAberto(app: App, sql: string) {
  const db = new DatabaseSync(app.dbPath);
  db.exec(`PRAGMA busy_timeout = 5000; ${sql}`);
  db.close();
}
async function preencher(p: Page, feitas: string, certas: string, chute: string) {
  await campo(p, 'Questões feitas').fill(feitas);
  await campo(p, 'Certas').fill(certas);
  await campo(p, 'Certas no chute').fill(chute);
}
const abrir = async (p: Page) => {
  await botao(p, 'Registrar bloco').press('Enter');
  await expect(campo(p, 'Questões feitas')).toBeFocused();
};
/** O registro chega ao servidor, mas a resposta se perde. Só no primeiro envio; `soConferir` passa por `conferir`. */
async function perderResposta(p: Page, conferir: (r: Route) => Promise<void> = (r) => r.continue()) {
  let perdida = false;
  await p.route(REGISTRAR, async (r) => {
    if (r.request().postDataJSON().soConferir) return conferir(r);
    if (perdida) return r.continue();
    perdida = true;
    await r.fetch();
    await r.abort();
  });
}

test('E04-REQ-01/02: o formulário abre no painel, uma ação por vez, e "Voltar" guarda o digitado', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await expect(painel(page)).toContainText('Quando terminar, registre o resultado. Leva uns 10 segundos.');
  await expect(page.locator('.btn')).toHaveText(['Registrar bloco', 'Desfazer início']);
  await expect(page.locator('.btn.pri')).toHaveText(['Registrar bloco']);
  await abrir(page);
  await expect(painel(page).locator('form')).toBeVisible();
  await expect(page.locator('.btn')).toHaveText(['Salvar registro', 'Voltar']);
  await expect(page.locator('.btn.pri')).toHaveText(['Salvar registro']);
  await expect(formulario(page).locator('label:not(.chips label), legend')).toHaveText([
    'Questões feitas',
    'Certas',
    'Certas no chute',
    'Certas com consulta',
    'Tempo de estudo',
    'Como você começou?',
    'Tópico',
  ]);
  await expect(campo(page, 'Certas com consulta')).toHaveValue('0');
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('1');
  await expect(page.getByLabel('Leitura (passivo)')).toBeChecked();
  await expect(page.locator('#registro-topico option')).toHaveText(['O assunto todo', 'Concordância', 'Regência']);
  await expect(campo(page, 'Tópico')).toHaveValue('');
  await expect(page.locator('.err:visible')).toHaveCount(0);

  await campo(page, 'Questões feitas').fill('14');
  await botao(page, 'Voltar').click();
  await expect(formulario(page)).toHaveCount(0);
  await expect(botao(page, 'Registrar bloco')).toBeFocused();
  await expect(botao(page, 'Desfazer início')).toBeVisible();
  await abrir(page);
  await expect(campo(page, 'Questões feitas')).toHaveValue('14');
  expect(registros(app)).toEqual([]);
});

test('E04-REQ-08/20 / INV-12: só pelo teclado, em até 1 s; "hoje" entra nos dias estudados', async ({ page, app }) => {
  await app.semear({ concluir: true });
  const externos: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(app.url)) externos.push(r.url());
  });
  // O primeiro bloco é de Sintaxe, com dois tópicos; o segundo, de Atos, com um.
  const casos: [string, number, RegExp][] = [
    ['vários tópicos', 0, /^2 tópicos, 0 de leitura$/],
    ['um tópico', 0, /^1 tópicos, 0 de leitura$/],
    ['bloco com leitura', 9, /^\d tópicos, 9 de leitura$/],
  ];
  for (const [i, [caso, leitura, esperado]] of casos.entries()) {
    await noBanco(app, `UPDATE bloco_planejado SET leitura_min = ${leitura} WHERE estado = 'pendente'`);
    await page.goto(app.url);
    await botao(page, 'Começar').press('Enter');
    await botao(page, 'Registrar bloco').focus();
    const { estado } = await (await fetch(`${app.url}/api/proximo`)).json();
    expect(`${estado.topicos.length} tópicos, ${estado.bloco.leitura} de leitura`).toMatch(esperado);
    for (const t of ['Enter', '1', '4', 'Tab', '1', '0', 'Tab', '2']) await page.keyboard.press(t);
    await expect(campo(page, 'Tópico'), caso).toHaveCount(estado.topicos.length > 1 ? 1 : 0);
    await expect(page.getByRole('group', { name: 'Como você começou?' }), caso).toHaveCount(estado.bloco.leitura > 0 ? 1 : 0);
    await page.keyboard.press('Enter');
    await expect(resumo(page), caso).toContainText('Acerto limpo: 57% (8 de 14).', { timeout: 1000 });
    await expect(resumo(page)).toContainText(
      'Fora da conta: 2 no chute. Conta como bloco concluído. Hoje conta como dia estudado.',
    );
    await expect(page.getByRole('heading', { name: 'Bloco registrado' })).toBeVisible();
    await expect(titulo(page)).toHaveText('Próximo bloco');
    await expect(titulo(page)).toBeFocused();
    await expect(page.locator('.btn.pri')).toHaveText(['Começar']);
    // Pelo bloco: o teste começa mais de um no mesmo segundo.
    expect(consultar(app, 'SELECT DISTINCT bloco_id FROM registro_bloco')).toHaveLength(i + 1);
  }
  const r = await (await fetch(`${app.url}/api/dias-estudados?de=${dia(-13)}&ate=${dia(0)}`)).json();
  expect(r).toEqual({ total: 1, dias: [dia(0)] });
  // O resumo some ao começar outro bloco.
  await botao(page, 'Começar').press('Enter');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(resumo(page)).toHaveCount(0);
  expect(externos).toEqual([]);
});

test('E04-REQ-07: motivo ao sair do campo e ao salvar, com o foco no primeiro recusado; nada gravado', async ({ page, app }) => {
  await app.semear({ concluir: true });
  let envios = 0;
  await page.route(REGISTRAR, (r) => {
    envios++;
    return r.continue();
  });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  const erro = (c: string) => page.locator(`#e-registro-${c}`);
  await page.keyboard.press('Tab');
  await expect(erro('feitas')).toHaveText('Informe quantas questões você fez. Se não fez nenhuma, escreva 0.');
  await expect(erro('certas')).toBeHidden();
  await campo(page, 'Questões feitas').fill('14');
  await expect(erro('feitas')).toBeHidden();

  const INTEIRO = 'Use um número inteiro, como 14.';
  const NEGATIVO = 'O número não pode ser negativo.';
  const TEMPO = 'Informe o tempo em minutos, como 42, ou 1h10.';
  for (const [c, valores, texto] of [
    ['feitas', ['', '5', '2', '0', '20'], 'Informe quantas questões você fez. Se não fez nenhuma, escreva 0.'],
    ['certas', ['14', '', '', '0', '20'], 'Informe quantas você acertou. Se não acertou nenhuma, escreva 0.'],
    ['chute', ['14', '10', '', '0', '20'], 'Informe quantos acertos foram no chute. Se nenhum, escreva 0.'],
    ['feitas', ['-1', '10', '2', '0', '20'], NEGATIVO],
    ['certas', ['14', '1,5', '2', '0', '20'], INTEIRO],
    ['consulta', ['14', '10', '2', 'x', '20'], INTEIRO],
    ['feitas', ['201', '10', '2', '0', '20'], 'O máximo é 200 questões por bloco. Confira o número.'],
    ['certas', ['14', '15', '2', '0', '20'], 'As certas (15) não podem passar das feitas (14).'],
    ['chute', ['14', '10', '12', '0', '20'], 'Os acertos no chute (12) não podem passar das certas (10).'],
    ['consulta', ['14', '10', '2', '10', '20'], 'Chute e consulta somam 12, mais que as 10 certas. Se foi chute e consulta, conte só em um.'],
    ['tempo', ['14', '10', '2', '0', ''], TEMPO],
    ['tempo', ['14', '10', '2', '0', '1,5'], TEMPO],
    ['tempo', ['14', '10', '2', '0', '0'], 'O tempo precisa ser de pelo menos 1 minuto.'],
    ['tempo', ['14', '10', '2', '0', '241'], 'O máximo é 4 horas por bloco. Confira o tempo.'],
  ] as [string, string[], string][]) {
    for (const [i, id] of ['feitas', 'certas', 'chute', 'consulta', 'tempo'].entries()) await page.locator(`#registro-${id}`).fill(valores[i]);
    // Clique com o foco em outro campo: o motivo que surge não pode engolir o clique.
    await botao(page, 'Salvar registro').click();
    await expect(erro(c)).toHaveText(texto);
    await expect(page.locator(`#registro-${c}`)).toBeFocused();
    await expect(page.locator(`#registro-${c}`)).toHaveValue(valores[['feitas', 'certas', 'chute', 'consulta', 'tempo'].indexOf(c)]);
  }
  expect(envios).toBe(0);
  expect(registros(app)).toEqual([]);
});

test('E04-REQ-07: valor inválido e clique logo em seguida, sem sair do campo antes: o clique não se perde', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '12');
  await botao(page, 'Voltar').click();
  await expect(formulario(page)).toHaveCount(0);
  await abrir(page);
  await expect(campo(page, 'Certas no chute')).toHaveValue('12');
});

test('E04-REQ-06: a conta dos minutos acompanha o começo, o tempo e as feitas', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app, `${dia(-1)}T14:05:00`);
  await page.goto(app.url);
  await abrir(page);
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('42');
  const conta = (t: string) => expect(formulario(page).getByText(t, { exact: true })).toBeVisible();
  await conta('Leitura: 14 min. Questões: 28 min.');
  await campo(page, 'Questões feitas').fill('14');
  await conta('Leitura: 14 min. Questões: 28 min.');
  await campo(page, 'Questões feitas').fill('0');
  await conta('Leitura: 42 min.');
  await page.getByLabel('Resumo de memória (ativo)').check();
  await conta('Resumo: 42 min.');
  await page.getByLabel('Direto nas questões').check();
  await expect(formulario(page).getByText(/^(Leitura|Resumo|Questões): /)).toHaveCount(0);
  // Zero feitas: certas e chute vazios valem 0.
  await campo(page, 'Questões feitas').press('Enter');
  await expect(resumo(page)).toContainText('Sem questões novas, não há acerto limpo nem bloco concluído.');
  await expect(resumo(page)).toContainText(/Ontem, \d+ de [a-zç]+, não conta como dia estudado\./);
  expect(registros(app).map((r) => [r.atividade, r.minutos])).toEqual([['questoes', 42]]);
});

test('E04-REQ-04: tópico escolhido sai do edital em outra aba: motivo no campo, e dá para trocar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await campo(page, 'Tópico').selectOption('Regência');
  const { edital } = await app.ler();
  edital[0].assuntos[0].topicos = edital[0].assuntos[0].topicos.slice(0, 1);
  await app.put('edital', { modo: 'aba', edital });
  const motivo = page.locator('#e-registro-topico');
  await botao(page, 'Salvar registro').click();
  await expect(motivo).toHaveText('Esse tópico saiu do edital. Escolha outro ou “O assunto todo”.');
  await expect(campo(page, 'Tópico')).toBeFocused();
  expect(registros(app)).toEqual([]);

  // Ao recarregar, resta um tópico, mas o campo continua, com a escolha antiga à vista.
  await page.reload();
  await expect(motivo).toHaveText('Esse tópico saiu do edital. Escolha outro ou “O assunto todo”.');
  await expect(page.locator('#registro-topico option:checked')).toHaveText('Tópico retirado do edital');
  await campo(page, 'Tópico').selectOption('O assunto todo');
  await expect(motivo).toBeHidden();
  await campo(page, 'Certas').press('Enter');
  await expect(resumo(page)).toContainText('57%');
});

test('E04-REQ-03/10: bloco sem assunto no banco e bloco sem hora de início', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app, null);
  await page.goto(app.url);
  await abrir(page);
  await expect(page.getByText('Este bloco está sem hora de início. O registro vai contar para hoje.', { exact: true })).toBeVisible();
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('42');
  await noBanco(app, "UPDATE bloco_planejado SET assunto_id = NULL WHERE estado = 'em_andamento'");
  await page.goto(app.url);
  await expect(
    page.getByText('O assunto deste bloco saiu do edital, e o registro precisa de um. Desfaça o início para seguir com o próximo bloco.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(formulario(page)).toHaveCount(0);
  await expect(page.locator('.btn')).toHaveText(['Desfazer início']);
  await botao(page, 'Desfazer início').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
});

test('E04-REQ-11: clique duplo em "Salvar registro" grava uma vez, e em "Começar" não abre o formulário', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  const c = (await botao(page, 'Começar').boundingBox())!;
  await page.mouse.click(c.x + 20, c.y + 20);
  await expect(botao(page, 'Registrar bloco')).toBeEnabled();
  const r = (await botao(page, 'Registrar bloco').boundingBox())!;
  await page.mouse.move(r.x + 20, r.y + 20);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForTimeout(200);
  await expect(formulario(page)).toHaveCount(0);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await botao(page, 'Salvar registro').dblclick();
  await expect(resumo(page)).toBeVisible();
  await page.waitForTimeout(200);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(sessoes(app)).toHaveLength(1);
});

test('E04-REQ-12: outra aba desfaz o início, ou começa de novo: nada gravado, aviso e estado atual', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  const outra = await context.newPage();
  await outra.goto(app.url);
  await botao(outra, 'Desfazer início').click();
  await expect(titulo(outra)).toHaveText('Próximo bloco');
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toHaveText(MUDOU);
  await expect(titulo(page)).toHaveText('Próximo bloco');

  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await expect(campo(page, 'Questões feitas')).toHaveValue(''); // o rascunho era do outro início
  await preencher(page, '14', '10', '2');
  noBancoAberto(app, `UPDATE bloco_planejado SET iniciado_em = '${dia(0)}T00:00:00' WHERE estado = 'em_andamento'`);
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toHaveText(MUDOU);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(formulario(page)).toHaveCount(0);
  expect(registros(app)).toEqual([]);
});

test('E04-REQ-13: servidor parado ao salvar: mensagem, digitado na tela, e a segunda tentativa grava uma vez', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await page.route(REGISTRAR, (r) => r.abort());
  await botao(page, 'Salvar registro').click();
  await expect(aviso(page)).toHaveText(FALHA);
  await expect(campo(page, 'Questões feitas')).toHaveValue('14');
  await expect(botao(page, 'Salvar registro')).toBeEnabled();
  await expect(botao(page, 'Salvar registro')).toBeFocused();
  await page.unroute(REGISTRAR);
  await page.keyboard.press('Enter');
  await expect(resumo(page)).toContainText('57%');
  await expect(aviso(page)).toHaveCount(0);
  expect(sessoes(app)).toHaveLength(1);
});

test('E04-REQ-05/11: resposta perdida e nova tentativa sem recarregar: o tempo fica em 30, sem aviso', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await page.clock.install({ time: as(14, 33) });
  await page.goto(app.url);
  await abrir(page);
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('28');
  await page.clock.fastForward(120_000);
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('30');
  await preencher(page, '14', '10', '2');
  await perderResposta(page);
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await page.clock.fastForward(300_000);
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('30');
  await botao(page, 'Salvar registro').press('Enter');
  await expect(resumo(page)).toContainText('57%');
  await expect(aviso(page)).toHaveCount(0);
  expect(sessoes(app)).toEqual([{ iniciado_em: `${dia(0)}T14:05:00`, minutos: 30, novas: 14 }]);
});

test('E04-REQ-05/14: o envio não chega; ao recarregar, formulário aberto com 30 min, e o registro sai com 30', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await page.clock.install({ time: as(14, 35) });
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await page.route(REGISTRAR, (r) => r.abort());
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await page.unroute(REGISTRAR);
  await page.clock.fastForward(300_000);
  await page.reload();
  await expect(campo(page, 'Questões feitas')).toHaveValue('14');
  await expect(campo(page, 'Tempo de estudo')).toHaveValue('30');
  await botao(page, 'Salvar registro').press('Enter');
  await expect(resumo(page)).toContainText('57%');
  expect(sessoes(app)).toEqual([{ iniciado_em: `${dia(0)}T14:05:00`, minutos: 30, novas: 14 }]);
});

const VOLTAS: [string, (p: Page) => Promise<unknown>][] = [
  ['recarregar', (p) => p.reload()],
  [
    'ir a "Meu ciclo" e voltar',
    async (p) => {
      await botao(p, 'Meu ciclo').click();
      await botao(p, 'Voltar à tela inicial').click();
    },
  ],
  ['virar o dia', (p) => p.clock.fastForward(10 * 60 * 60_000)],
];
for (const [volta, voltar] of VOLTAS) {
  test(`E04-REQ-11/13: gravado sem resposta, com 14 e com 5 feitas; ${volta}: resumo sem clique nem aviso`, async ({ page, app }) => {
    await app.semear({ concluir: true });
    for (const [feitas, texto] of [['14', 'Conta como bloco concluído.'], ['5', 'Ele volta para o ciclo.']]) {
      await noBanco(app, "DELETE FROM registro_bloco; UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL");
      await emCurso(app);
      await page.clock.install({ time: as(14, 35) });
      await page.goto(app.url);
      await abrir(page);
      await preencher(page, feitas, '4', '0');
      await perderResposta(page);
      await botao(page, 'Salvar registro').press('Enter');
      await expect(aviso(page)).toHaveText(FALHA);
      await voltar(page);
      await expect(resumo(page)).toContainText(texto);
      await expect(aviso(page)).toHaveCount(0);
      await expect(titulo(page)).toHaveText('Próximo bloco');
      await expect(botao(page, 'Começar')).toBeEnabled();
      expect(sessoes(app)).toEqual([{ iniciado_em: `${dia(0)}T14:05:00`, minutos: 30, novas: Number(feitas) }]);
      await page.reload();
      await expect(botao(page, 'Começar')).toBeVisible();
      await expect(resumo(page)).toHaveCount(0);
      await page.unroute(REGISTRAR);
    }
  });
}

test('E04-REQ-13: a conferência falha; o resumo chega depois, acima do bloco novo, sem mexer no digitado nem no foco', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await page.clock.install({ time: as(14, 35) });
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  let falhar = true;
  let conferencias = 0;
  await perderResposta(page, (r) => {
    conferencias++;
    return falhar ? r.abort() : r.continue();
  });
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await page.reload();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(aviso(page)).toHaveCount(0);
  await expect(resumo(page)).toHaveCount(0);
  expect(conferencias).toBe(1);
  await botao(page, 'Começar').press('Enter');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await abrir(page);
  await campo(page, 'Certas').fill('7');
  await campo(page, 'Questões feitas').fill('9');
  falhar = false;
  await page.clock.fastForward(60_000);
  await expect(resumo(page)).toContainText('57%');
  await expect(aviso(page)).toHaveCount(0);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await expect(campo(page, 'Questões feitas')).toHaveValue('9');
  await expect(campo(page, 'Certas')).toHaveValue('7');
  // Não some sozinho; e, conferido, o app não pergunta de novo.
  const feitas = conferencias;
  await page.clock.fastForward(120_000);
  await expect(resumo(page)).toBeVisible();
  expect(conferencias).toBe(feitas);
  expect(sessoes(app)).toHaveLength(1);
});

test('E04-REQ-13: a conferência que dá certo na resposta de "Começar" fica acima do bloco novo', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  let falhar = true;
  await perderResposta(page, (r) => (falhar ? r.abort() : r.continue()));
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await page.reload();
  await expect(botao(page, 'Começar')).toBeVisible();
  falhar = false;
  await botao(page, 'Começar').press('Enter');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(resumo(page)).toContainText('57%');
});

test('E04-REQ-12/13: o envio não chega; outra aba desfaz, ou registra outros números; recarregar', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  const outra = await context.newPage();
  const falharNoEnvio = async () => {
    await page.goto(app.url);
    await botao(page, 'Começar').press('Enter');
    await abrir(page);
    await preencher(page, '14', '10', '2');
    await page.route(REGISTRAR, (r) => r.abort());
    await botao(page, 'Salvar registro').press('Enter');
    await expect(aviso(page)).toHaveText(FALHA);
    await page.unroute(REGISTRAR);
    await outra.goto(app.url);
  };
  await falharNoEnvio();
  await botao(outra, 'Desfazer início').click();
  await expect(titulo(outra)).toHaveText('Próximo bloco');
  await page.reload();
  await expect(aviso(page)).toHaveText(MUDOU);
  await expect(resumo(page)).toHaveCount(0);
  expect(registros(app)).toEqual([]);
  await page.reload();
  await expect(botao(page, 'Começar')).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);

  await falharNoEnvio();
  await abrir(outra);
  await preencher(outra, '10', '5', '0');
  await botao(outra, 'Salvar registro').press('Enter');
  await expect(resumo(outra)).toBeVisible();
  await page.reload();
  await expect(aviso(page)).toHaveText(JA);
  await expect(resumo(page)).toContainText('Acerto limpo: 50% (5 de 10).');
  expect(sessoes(app)).toHaveLength(1);
});

test('E04-REQ-13: resposta perdida, "Voltar" e "Desfazer início": resumo se gravou; senão, próximo bloco sem aviso', async ({ page, app }) => {
  await app.semear({ concluir: true });
  for (const gravou of [false, true]) {
    await page.goto(app.url);
    await botao(page, 'Começar').press('Enter');
    await abrir(page);
    await preencher(page, '14', '10', '2');
    if (gravou) await perderResposta(page);
    else await page.route(REGISTRAR, (r) => (r.request().postDataJSON().soConferir ? r.continue() : r.abort()));
    await botao(page, 'Salvar registro').press('Enter');
    await expect(aviso(page)).toHaveText(FALHA);
    await botao(page, 'Voltar').click();
    await botao(page, 'Desfazer início').press('Enter');
    await expect(titulo(page)).toHaveText('Próximo bloco');
    await expect(aviso(page)).toHaveCount(0);
    await expect(resumo(page)).toHaveCount(gravou ? 1 : 0);
    expect(sessoes(app)).toHaveLength(gravou ? 1 : 0);
    await page.unroute(REGISTRAR);
  }
});

test('E04-REQ-13: desfeito depois da falha, com a conferência também falhando: descarta sem aviso mais tarde', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.clock.install();
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await page.route(REGISTRAR, (r) => r.abort());
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await botao(page, 'Voltar').click();
  await botao(page, 'Desfazer início').press('Enter');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await page.unroute(REGISTRAR);
  const conferencia = page.waitForResponse(REGISTRAR);
  await page.clock.fastForward(60_000);
  await (await conferencia).finished();
  await page.waitForTimeout(200);
  await expect(aviso(page)).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
});

test('E04-REQ-14: recarregar, ir a "Meu ciclo" e virar o dia mantêm o formulário e os valores', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app, `${dia(-1)}T23:40:00`);
  await page.clock.install({ time: as(23, 58, 30, -1) });
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await campo(page, 'Certas com consulta').fill('1');
  await page.getByLabel('Resumo de memória (ativo)').check();
  await campo(page, 'Tópico').selectOption('Regência');
  const conferir = async (tempo: string) => {
    for (const [c, v] of [['Questões feitas', '14'], ['Certas', '10'], ['Certas no chute', '2'], ['Certas com consulta', '1'], ['Tempo de estudo', tempo]])
      await expect(campo(page, c)).toHaveValue(v);
    await expect(page.getByLabel('Resumo de memória (ativo)')).toBeChecked();
    await expect(page.locator('#registro-topico option:checked')).toHaveText('Regência');
  };
  await conferir('18');
  await page.reload();
  await conferir('18');
  await botao(page, 'Meu ciclo').click();
  await botao(page, 'Voltar à tela inicial').click();
  await conferir('18');
  const busca = page.waitForResponse('**/api/proximo');
  await page.clock.fastForward(120_000);
  await (await busca).finished();
  await expect(painel(page)).toContainText('Começou ontem, às 23:40.');
  await conferir('20');
  await campo(page, 'Tempo de estudo').fill('35');
  await page.reload();
  await conferir('35');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText(/Ontem, \d+ de [a-zç]+, conta como dia estudado\./);
});

test('E04-REQ-13/14: a resposta chega depois de sair da tela: rascunho e pedido guardado saem mesmo assim', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  const guardados = () => page.evaluate(() => sessionStorage.length);
  const soltar = Promise.withResolvers<void>();
  await page.route(REGISTRAR, async (r) => {
    await soltar.promise;
    await r.continue();
  });
  await botao(page, 'Salvar registro').press('Enter');
  await expect(botao(page, 'Salvar registro')).toBeDisabled();
  await botao(page, 'Meu ciclo').click();
  await expect(titulo(page)).toHaveText('Meu ciclo');
  expect(await guardados()).toBe(2);
  soltar.resolve();
  await expect.poll(guardados).toBe(0);
  await botao(page, 'Voltar à tela inicial').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(aviso(page)).toHaveCount(0);
  expect(sessoes(app)).toHaveLength(1);
});

test('E04-REQ-15: o dia vira com o servidor parado, sem e com bloco em andamento: a tela fica e se recupera sozinha', async ({ page, app }) => {
  await app.semear({ concluir: true });
  for (const andamento of [false, true]) {
    if (andamento) await emCurso(app, `${dia(-1)}T23:40:00`);
    await page.clock.install({ time: as(23, 58, 30, -1) });
    await page.goto(app.url);
    if (andamento) {
      await abrir(page);
      await campo(page, 'Questões feitas').fill('12');
    } else await expect(page.getByText('Este bloco é de amanhã')).toBeVisible();
    let [falhar, buscas] = [true, 0];
    await page.route('**/api/proximo', (r) => {
      buscas++;
      return falhar ? r.abort() : r.continue();
    });
    await page.clock.fastForward(120_000);
    await expect.poll(() => buscas).toBe(1);
    await expect(aviso(page)).toHaveCount(0);
    await expect(painel(page)).toContainText('Sintaxe');
    falhar = false;
    await page.clock.fastForward(60_000);
    await expect.poll(() => buscas).toBe(2);
    await page.clock.fastForward(60_000);
    await expect(painel(page)).toContainText('Sintaxe');
    expect(buscas).toBe(2);
    if (andamento) await expect(campo(page, 'Questões feitas')).toHaveValue('12');
    await page.unroute('**/api/proximo');
  }
});

test('E04-REQ-20: a frase do dia muda com o resumo na tela; dois dias atrás leva a data', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app, `${dia(0)}T23:10:00`);
  await page.clock.install({ time: as(23, 58, 30) });
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await page.keyboard.press('Enter');
  await expect(resumo(page)).toContainText('Hoje conta como dia estudado.');
  await page.clock.fastForward(120_000);
  await expect(resumo(page)).toContainText(/Ontem, \d+ de [a-zç]+, conta como dia estudado\./);
  await expect(resumo(page)).not.toContainText('Hoje');

  await emCurso(app, `${dia(-2)}T10:00:00`);
  await page.clock.setSystemTime(as(12, 0));
  await page.goto(app.url);
  await abrir(page);
  await preencher(page, '5', '3', '0');
  await page.keyboard.press('Enter');
  await expect(resumo(page)).toContainText(/O dia \d+ de [a-zç]+ não conta como dia estudado\./);
});

test('sem sessionStorage, o registro funciona', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'sessionStorage', {
      get() {
        throw new DOMException('bloqueado', 'SecurityError');
      },
    });
  });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await page.keyboard.press('Enter');
  await expect(resumo(page)).toContainText('57%');
});

// Corrigir o registro recém-salvo (história 4.3) -----------------------------

const blocosDe = (app: App) => consultar(app, 'SELECT * FROM bloco_planejado ORDER BY ordem, id');
const conferirValores = async (p: Page, valores: string[]) => {
  for (const [i, c] of ['Questões feitas', 'Certas', 'Certas no chute', 'Certas com consulta', 'Tempo de estudo'].entries())
    await expect(campo(p, c)).toHaveValue(valores[i]);
};
/** Começa o próximo bloco e salva o registro, com o resumo na tela. */
async function registrarBloco(p: Page, feitas = '14', certas = '10', chute = '2') {
  await botao(p, 'Começar').press('Enter');
  await abrir(p);
  await preencher(p, feitas, certas, chute);
  await botao(p, 'Salvar registro').press('Enter');
  await expect(resumo(p)).toBeVisible();
}

test('E04-REQ-24/25: 20 feitas e 15 certas, corrigir para 5 e salvar: uma sessão só, com 25%', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await registrarBloco(page, '20', '15', '0');
  await expect(resumo(page)).toContainText('75%');
  // Secundário, no painel do resumo e fora da região anunciada.
  await expect(page.locator('.btn')).toHaveText(['Corrigir registro', 'Começar']);
  await expect(page.locator('.btn.pri')).toHaveText(['Começar']);
  await expect(resumo(page).getByRole('button')).toHaveText(['Corrigir registro']);
  await expect(page.getByRole('status')).toContainText('Bloco registrado');
  await expect(page.getByRole('status').getByRole('button')).toHaveCount(0);
  await botao(page, 'Corrigir registro').press('Enter');
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(resumo(page)).toHaveCount(0);
  await expect(aviso(page)).toHaveCount(0);
  await conferirValores(page, ['20', '15', '0', '0', '1']);
  expect(registros(app)).toEqual([]);
  await campo(page, 'Certas').fill('5');
  await page.keyboard.press('Enter');
  await expect(resumo(page)).toContainText('Acerto limpo: 25% (5 de 20).');
  await expect(botao(page, 'Corrigir registro')).toBeVisible();
  expect(sessoes(app)).toHaveLength(1);
  expect(consultar(app, 'SELECT SUM(novas_certas) AS certas FROM registro_bloco')).toEqual([{ certas: 5 }]);
  // O resumo, com o botão, sai ao começar outro bloco.
  await botao(page, 'Começar').press('Enter');
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(botao(page, 'Corrigir registro')).toHaveCount(0);
});

test('E04-REQ-24/25: leitura, tópico e consulta voltam; "Voltar" e recarregar mantêm; "Desfazer início" devolve o bloco', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await emCurso(app);
  await page.goto(app.url);
  await abrir(page);
  const antes = blocosDe(app);
  await preencher(page, '14', '10', '2');
  await campo(page, 'Certas com consulta').fill('1');
  await campo(page, 'Tempo de estudo').fill('1h10');
  await page.getByLabel('Resumo de memória (ativo)').check();
  await campo(page, 'Tópico').selectOption('Regência');
  await botao(page, 'Salvar registro').press('Enter');
  await botao(page, 'Corrigir registro').click();
  const conferir = async () => {
    await conferirValores(page, ['14', '10', '2', '1', '70']);
    await expect(page.getByLabel('Resumo de memória (ativo)')).toBeChecked();
    await expect(page.locator('#registro-topico option:checked')).toHaveText('Regência');
  };
  await conferir();
  expect(blocosDe(app)).toEqual(antes);
  await page.reload();
  await conferir();
  await botao(page, 'Voltar').click();
  await page.reload();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await abrir(page);
  await conferir();
  await botao(page, 'Voltar').click();
  await botao(page, 'Desfazer início').press('Enter');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(resumo(page)).toHaveCount(0);
  expect(registros(app)).toEqual([]);
  expect(blocosDe(app)[0]).toMatchObject({ id: antes[0].id, estado: 'pendente', iniciado_em: null });
});

test('E04-REQ-26: servidor parado ao corrigir: resumo, mensagem e foco no botão; a segunda tentativa funciona', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await registrarBloco(page);
  await page.route(CORRIGIR, (r) => r.abort());
  await botao(page, 'Corrigir registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA_CORRIGIR);
  await expect(resumo(page)).toContainText('57%');
  await expect(botao(page, 'Corrigir registro')).toBeFocused();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(sessoes(app)).toHaveLength(1);
  await page.unroute(CORRIGIR);
  await page.keyboard.press('Enter');
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await conferirValores(page, ['14', '10', '2', '0', '1']);
  await expect(aviso(page)).toHaveCount(0);
  expect(registros(app)).toEqual([]);
});

test('E04-REQ-26: corrigido sem resposta: tentar de novo, ou recarregar, abre o formulário com os valores', async ({ page, app }) => {
  await app.semear({ concluir: true });
  for (const recarregar of [false, true]) {
    await page.goto(app.url);
    await registrarBloco(page, '5', '4', '1');
    await page.route(CORRIGIR, async (r) => {
      await r.fetch();
      await r.abort();
    });
    await botao(page, 'Corrigir registro').press('Enter');
    await expect(aviso(page)).toHaveText(FALHA_CORRIGIR);
    expect(registros(app)).toEqual([]);
    await page.unroute(CORRIGIR);
    if (recarregar) await page.reload();
    else await botao(page, 'Corrigir registro').press('Enter');
    await conferirValores(page, ['5', '4', '1', '0', '1']);
    await expect(resumo(page)).toHaveCount(0);
    await expect(aviso(page)).toHaveCount(0);
    await botao(page, 'Voltar').click();
    await botao(page, 'Desfazer início').press('Enter');
    await expect(titulo(page)).toHaveText('Próximo bloco');
  }
});

test('E04-REQ-26: clique duplo em "Corrigir registro": um pedido, formulário aberto, sem aviso', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await registrarBloco(page);
  let envios = 0;
  await page.route(CORRIGIR, (r) => {
    envios++;
    return r.continue();
  });
  await botao(page, 'Corrigir registro').dblclick();
  await expect(formulario(page)).toBeVisible();
  await page.waitForTimeout(200);
  await conferirValores(page, ['14', '10', '2', '0', '1']);
  await expect(aviso(page)).toHaveCount(0);
  expect(envios).toBe(1);
  expect(registros(app)).toEqual([]);
});

test('E04-REQ-24/25: resposta do registro perdida, com 14 e com 5 feitas; recarregar e corrigir', async ({ page, app }) => {
  await app.semear({ concluir: true });
  for (const feitas of ['14', '5']) {
    await noBanco(app, "DELETE FROM registro_bloco; UPDATE bloco_planejado SET estado = 'pendente', iniciado_em = NULL");
    await emCurso(app);
    await page.goto(app.url);
    const [antes] = blocosDe(app);
    await abrir(page);
    await preencher(page, feitas, '4', '1');
    await campo(page, 'Tempo de estudo').fill('30');
    await perderResposta(page);
    await botao(page, 'Salvar registro').press('Enter');
    await expect(aviso(page)).toHaveText(FALHA);
    await page.reload();
    await botao(page, 'Corrigir registro').press('Enter');
    await conferirValores(page, [feitas, '4', '1', '0', '30']);
    const [{ ordem: _, ...depois }] = consultar(app, "SELECT * FROM bloco_planejado WHERE estado = 'em_andamento'");
    const { ordem: __, ...esperado } = antes;
    expect(depois).toEqual(esperado);
    expect([depois.duracao_min, depois.leitura_min]).toEqual([42, 14]);
    expect(registros(app)).toEqual([]);
    await page.unroute(REGISTRAR);
  }
});

test('E04-REQ-24: parcial sem plano guardado: resumo sem botão; "Vale o primeiro registro": valores gravados', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  const outra = await context.newPage();
  // Pedido guardado por uma versão anterior: sem o plano.
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '5', '4', '1');
  await perderResposta(page);
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(FALHA);
  await page.evaluate(() => {
    const { plano: _, ...e } = JSON.parse(sessionStorage.getItem('studly.registro.enviado')!);
    sessionStorage.setItem('studly.registro.enviado', JSON.stringify(e));
  });
  await page.reload();
  await expect(resumo(page)).toContainText('Ele volta para o ciclo.');
  await expect(botao(page, 'Corrigir registro')).toHaveCount(0);
  await page.unroute(REGISTRAR);

  // O mesmo bloco começa de novo: no mesmo segundo do servidor, as duas sessões teriam o mesmo início.
  await page.waitForTimeout(1000);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await preencher(page, '14', '10', '2');
  await outra.goto(app.url);
  await abrir(outra);
  await preencher(outra, '6', '5', '0');
  await botao(outra, 'Salvar registro').press('Enter');
  await expect(resumo(outra)).toBeVisible();
  await botao(page, 'Salvar registro').press('Enter');
  await expect(aviso(page)).toHaveText(JA);
  await botao(page, 'Corrigir registro').press('Enter');
  await conferirValores(page, ['6', '5', '0', '0', '1']);
  await expect(aviso(page)).toHaveCount(0);
});

test('E04-REQ-26: outra aba começa outro bloco: nada muda, aviso, resumo na tela e rascunho descartado', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await registrarBloco(page);
  const outra = await context.newPage();
  await outra.goto(app.url);
  await botao(outra, 'Começar').press('Enter');
  await expect(titulo(outra)).toHaveText('Bloco em andamento');
  const antes = [registros(app), blocosDe(app)];
  await botao(page, 'Corrigir registro').press('Enter');
  await expect(aviso(page)).toHaveText(CICLO_MUDOU);
  await expect(resumo(page)).toContainText('57%');
  // Agora a tela sabe do outro bloco: o botão sai, e volta se o início for desfeito.
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(titulo(page)).toBeFocused();
  await expect(botao(page, 'Corrigir registro')).toHaveCount(0);
  await expect(formulario(page)).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect([registros(app), blocosDe(app)]).toEqual(antes);
  await botao(page, 'Desfazer início').press('Enter');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await botao(page, 'Corrigir registro').press('Enter');
  await conferirValores(page, ['14', '10', '2', '0', '1']);
});

test('E04-REQ-26: outra aba muda um peso depois de um parcial: nada muda, aviso e resumo na tela', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await registrarBloco(page, '5', '4', '1');
  const { edital } = await app.ler();
  edital[1].peso = 60;
  await app.put('edital', { modo: 'aba', edital });
  const antes = [registros(app), blocosDe(app)];
  await botao(page, 'Corrigir registro').press('Enter');
  await expect(aviso(page)).toHaveText(CICLO_MUDOU);
  await expect(resumo(page)).toContainText('Ele volta para o ciclo.');
  await expect(titulo(page)).toHaveText('Próximo bloco');
  expect(await page.evaluate(() => sessionStorage.length)).toBe(0);
  expect([registros(app), blocosDe(app)]).toEqual(antes);
});

test('E04-REQ-24/25: outra aba corrige e salva outros números: a correção traz os que estão gravados', async ({ page, app, context }) => {
  await app.semear({ concluir: true });
  const outra = await context.newPage();
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await abrir(page);
  await outra.goto(app.url);
  await abrir(outra);
  for (const p of [page, outra]) {
    await preencher(p, '14', '10', '2');
    await campo(p, 'Tempo de estudo').fill('30');
    await botao(p, 'Salvar registro').press('Enter');
    await expect(resumo(p)).toContainText('57%');
  }
  await botao(outra, 'Corrigir registro').press('Enter');
  await campo(outra, 'Certas').fill('8');
  await botao(outra, 'Salvar registro').press('Enter');
  await expect(resumo(outra)).toContainText('42%');
  await botao(page, 'Corrigir registro').press('Enter');
  await conferirValores(page, ['14', '8', '2', '0', '30']);
  // A mesma sessão, aberta para corrigir nesta aba, sai do resumo da outra sem erro.
  await botao(outra, 'Corrigir registro').press('Enter');
  await conferirValores(outra, ['14', '8', '2', '0', '30']);
  await expect(resumo(outra)).toHaveCount(0);
  await expect(aviso(outra)).toHaveCount(0);
});

// Tópico recusado pelo servidor (ticket 4.5) ----------------------------------

const TOPICO_SAIU = 'Esse tópico saiu do edital. Escolha outro ou “O assunto todo”.';
/** Troca os tópicos de Sintaxe, como em outra aba. */
async function trocarTopicos(app: App, trocar: (t: { id?: number; nome: string }[]) => { id?: number; nome: string }[]) {
  const { edital } = await app.ler();
  edital[0].assuntos[0].topicos = trocar(edital[0].assuntos[0].topicos);
  await app.put('edital', { modo: 'aba', edital });
}
/** Assunto com um só tópico, registrado e em correção; em outra aba, o tópico dá lugar a outro. Devolve a contagem dos envios. */
async function corrigirComTopicoTrocado(page: Page, app: App) {
  await app.semear({ concluir: true });
  await trocarTopicos(app, (t) => t.slice(0, 1));
  const envios = { total: 0 };
  page.on('request', (r) => {
    if (r.url().endsWith('/api/proximo/registrar')) envios.total++;
  });
  await page.goto(app.url);
  await registrarBloco(page);
  await botao(page, 'Corrigir registro').click();
  await expect(campo(page, 'Questões feitas')).toBeFocused();
  await expect(campo(page, 'Tópico')).toHaveCount(0);
  await trocarTopicos(app, () => [{ nome: 'Crase' }]);
  envios.total = 0;
  return envios;
}
const conferirRecusa = async (page: Page, app: App) => {
  await expect(page.locator('#e-registro-topico')).toHaveText(TOPICO_SAIU);
  await expect(campo(page, 'Tópico')).toBeFocused();
  expect(registros(app)).toEqual([]);
};

test('BUG-07/08/09 (E04-REQ-07): o servidor recusa o tópico fora da tela: campo com o motivo; "O assunto todo" salva', async ({ page, app }) => {
  const envios = await corrigirComTopicoTrocado(page, app);
  await botao(page, 'Salvar registro').click();
  await conferirRecusa(page, app);
  expect(envios.total).toBe(1);

  await campo(page, 'Tópico').selectOption('O assunto todo');
  await expect(page.locator('#e-registro-topico')).toBeHidden();
  await expect(campo(page, 'Tópico')).toBeFocused();
  await expect(campo(page, 'Tópico')).toHaveValue('');
  await botao(page, 'Salvar registro').click();
  await expect(resumo(page)).toContainText('Acerto limpo: 57% (8 de 14).');
  expect(envios.total).toBe(2);
  expect(sessoes(app)).toHaveLength(1);
  // Com um só tópico no edital, "O assunto todo" grava o id dele (D1).
  const [{ id }] = consultar(app, "SELECT id FROM topico WHERE nome = 'Crase'");
  expect(new Set(registros(app).map((r) => r.topico_id))).toEqual(new Set([id]));
});

test('BUG-08 (E04-REQ-07): depois da recusa, "Voltar", reabrir e salvar sem mudar o tópico: a recusa com o campo de novo', async ({ page, app }) => {
  const envios = await corrigirComTopicoTrocado(page, app);
  await botao(page, 'Salvar registro').click();
  await conferirRecusa(page, app);
  await botao(page, 'Voltar').click();
  await expect(formulario(page)).toHaveCount(0);
  await abrir(page);
  await botao(page, 'Salvar registro').click();
  await conferirRecusa(page, app);
  expect(envios.total).toBe(2);
});

test('BUG-10: assunto sem tópico ou com um só, sem recusa do servidor: o campo "Tópico" fica fora da tela', async ({ page, app }) => {
  await app.semear({ concluir: true });
  const { edital } = await app.ler();
  // A matéria precisa de um tópico em algum assunto.
  edital[0].assuntos = [{ ...edital[0].assuntos[0], topicos: [] }, { nome: 'Crase', topicos: [{ nome: 'Uso' }] }];
  await app.put('edital', { modo: 'aba', edital });
  await page.goto(app.url);
  await botao(page, 'Começar').press('Enter');
  await expect(painel(page)).toContainText('Sintaxe');
  await abrir(page);
  for (const topicos of [0, 1]) {
    if (topicos) {
      await trocarTopicos(app, () => [{ nome: 'Regência' }]);
      await page.reload();
    }
    const { estado } = await (await fetch(`${app.url}/api/proximo`)).json();
    expect(estado.topicos).toHaveLength(topicos);
    await expect(campo(page, 'Questões feitas')).toBeVisible();
    await expect(campo(page, 'Tópico')).toHaveCount(0);
    // A recusa de outro campo também não o traz.
    await botao(page, 'Salvar registro').click();
    await expect(campo(page, 'Questões feitas')).toBeFocused();
    await expect(campo(page, 'Tópico')).toHaveCount(0);
  }
});
