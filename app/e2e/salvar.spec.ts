// E2E da correção 8.4: mudar a tela entre "Salvar" e a resposta não perde nada (D259, D260 e D262 a D264).
// Servidor de verdade e banco temporário; só a hora da resposta é do teste.
import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { consultar, dia, noBanco, test, type App } from './app.ts';

const LP = 'Língua Portuguesa';
const DA = 'Direito Administrativo';
const SO_PORTUGUES = 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.';
const SALVAS = 'Alterações salvas.';
const MUDOU = 'Alterações salvas. O que você mudou depois ainda não foi salvo.';
const EDITAL = '/api/cadastro/edital';

const botao = (p: Page | Locator, name: string) => p.getByRole('button', { name, exact: true });
const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const nomeMateria = (p: Page) => p.getByRole('textbox', { name: 'Nome da matéria' });
const nomeAssunto = (p: Page) => p.getByRole('textbox', { name: 'Nome do assunto' });
const peso = (p: Page, m: string) => p.getByRole('textbox', { name: `Peso de ${m}`, exact: true });
const aba = (p: Page, name: string) => p.getByRole('tab', { name, exact: true });
const barra = (p: Page) => p.locator('.undo');
const faltas = (p: Page) => p.locator('#faltas');
const falhou = (p: Page) => p.getByRole('alert').filter({ hasText: 'Não consegui salvar.' });
const frase = (p: Page, texto: string) => p.getByText(texto, { exact: true });
const nomesNaTela = (p: Page) => nomeMateria(p).evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value));
const edital = async (app: App): Promise<any[]> => (await app.ler()).edital;
const registros = (app: App) => consultar(app, 'SELECT * FROM registro_bloco ORDER BY id');
const registro = (assunto: string, em: string) =>
  `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
   VALUES ((SELECT id FROM assunto WHERE nome = '${assunto}'), 'questoes', 'ativo', '${em}', 30, 12, 12);`;

/** Um instante para o que não devia acontecer aparecer. */
const instante = (p: Page) => p.waitForTimeout(200);

async function naEdicao(p: Page, app: App) {
  await app.semear({ concluir: true });
  await p.goto(app.url);
  await botao(p, 'Editar cadastro').click();
  await expect(titulo(p)).toHaveText('Seu cadastro');
}
async function importar(p: Page, texto: string, jeito: 'Acrescentar' | 'Trocar' = 'Acrescentar') {
  await botao(p, 'Colar o texto do edital').click();
  await p.getByRole('textbox', { name: 'Conteúdo programático' }).fill(texto);
  await p.getByRole('radio', { name: jeito, exact: true }).check();
  await botao(p, 'Montar a lista').click();
  await botao(p, 'Usar este edital').click();
  await expect(barra(p)).toContainText('Edital importado:');
}
/** Segura cada pedido até ele ser solto, na ordem em que chegaram. */
async function segurar(p: Page, caminho: string) {
  const fila: Route[] = [];
  let total = 0;
  await p.route(`**${caminho}`, (r) => {
    total++;
    fila.push(r);
  });
  const responder = async (evento: 'response' | 'requestfailed', fn: (r: Route) => Promise<void>) => {
    const doCaminho = (x: { url(): string }) => x.url().endsWith(caminho);
    const respondeu = evento === 'response' ? p.waitForResponse(doCaminho) : p.waitForEvent('requestfailed', doCaminho);
    await fn(fila.shift()!);
    await respondeu;
  };
  return {
    /** Quantos pedidos saíram desde o começo. */
    sairam: (n: number) => expect.poll(() => total).toBe(n),
    total: () => total,
    soltar: () => responder('response', (r) => r.continue()),
    falhar: () => responder('requestfailed', (r) => r.abort()),
    recusar: (erro: string) => responder('response', (r) => r.fulfill({ status: 422, json: { erros: [erro] } })),
    parar: () => p.unroute(`**${caminho}`),
  };
}
async function salvarSegurado(p: Page, nome = 'Salvar edital', caminho = EDITAL) {
  const pedido = await segurar(p, caminho);
  await botao(p, nome).click();
  await pedido.sairam(1);
  return pedido;
}
const salvar = async (p: Page, nome = 'Salvar edital') => {
  await botao(p, nome).click();
  await expect(frase(p, SALVAS)).toBeVisible();
};
async function sairSemSalvar(p: Page) {
  await botao(p, 'Voltar à tela inicial').click();
  await botao(p.getByRole('dialog', { name: 'Sair sem salvar?' }), 'Sair sem salvar').click();
  await expect(titulo(p)).toHaveText('Próximo bloco');
}

// O que muda na tela --------------------------------------------------------------

test('BUG-13/14 (E08-REQ-38): peso mudado antes da resposta fica, com o foco e "(não salvo)"; a matéria nova recebe o id', async ({ page, app }) => {
  await naEdicao(page, app);
  await importar(page, 'INFORMÁTICA: Redes.');
  await peso(page, 'Informática').fill('10');
  const pedido = await salvarSegurado(page);
  await peso(page, LP).fill('33');
  await pedido.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  await expect(peso(page, LP)).toHaveValue('33');
  await expect(peso(page, LP)).toBeFocused();
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
  const primeiro = await edital(app);
  expect(primeiro.map((m) => [m.nome, m.peso])).toEqual([[LP, 20], [DA, 25], ['Informática', 10]]);
  await pedido.parar();
  await salvar(page);
  await expect(aba(page, 'Edital')).toBeVisible();
  expect(await edital(app)).toEqual([{ ...primeiro[0], peso: 33 }, ...primeiro.slice(1)]);
});

test('BUG-13 (E08-REQ-38): nome mudado e matéria nova digitada antes da resposta ficam; o campo aberto não perde a digitação', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, DA).fill('30');
  const pedido = await salvarSegurado(page);
  await nomeMateria(page).nth(1).fill('Direito Público');
  await botao(page, 'Adicionar matéria').click();
  await expect(nomeMateria(page).last()).toBeFocused();
  await page.keyboard.type('Reda');
  await pedido.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  await page.keyboard.type('ção');
  expect(await nomesNaTela(page)).toEqual([LP, 'Direito Público', 'Redação']);
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
  expect((await edital(app)).map((m) => [m.nome, m.peso])).toEqual([[LP, 20], [DA, 30]]);
});

test('E08-REQ-38: sem mudança, ou com o peso de volta ao enviado: "Alterações salvas.", com foco, campo e matéria no lugar', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, DA).fill('30');
  const pedido = await salvarSegurado(page);
  // A matéria escolhida é a segunda, com o foco no nome do assunto dela.
  await nomeAssunto(page).focus();
  await expect(nomeAssunto(page)).toHaveValue('Atos');
  await pedido.soltar();
  await expect(frase(page, SALVAS)).toBeVisible();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(nomeAssunto(page)).toBeFocused();
  await expect(nomeAssunto(page)).toHaveValue('Atos');

  await peso(page, LP).fill('21');
  await botao(page, 'Salvar edital').click();
  await pedido.sairam(2);
  await peso(page, LP).fill('33');
  await peso(page, LP).fill('21');
  await pedido.soltar();
  await expect(frase(page, SALVAS)).toBeVisible();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(peso(page, LP)).toBeFocused();
  expect((await edital(app)).map((m) => m.peso)).toEqual([21, 30]);
});

for (const alvo of [DA, 'Informática']) {
  test(`BUG-13/14 (E08-REQ-23/38): excluir "${alvo}" (${alvo === DA ? 'já salva' : 'enviada sem id'}) antes da resposta: fica fora, e "Desfazer" a devolve com os ids`, async ({
    page,
    app,
  }) => {
    await naEdicao(page, app);
    await importar(page, 'INFORMÁTICA: Redes.');
    await peso(page, 'Informática').fill('10');
    const pedido = await salvarSegurado(page);
    await botao(page, `Excluir ${alvo}`).click();
    await pedido.soltar();
    await expect(frase(page, MUDOU)).toBeVisible();
    expect(await nomesNaTela(page)).toEqual([LP, DA, 'Informática'].filter((n) => n !== alvo));
    await expect(barra(page)).toContainText(`“${alvo}” excluída`);
    await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
    const gravado = await edital(app);
    expect(gravado.map((m) => m.nome)).toEqual([LP, DA, 'Informática']);
    await pedido.parar();
    await botao(page, 'Desfazer').click();
    await salvar(page);
    expect(await edital(app)).toEqual(gravado);
  });
}

test('BUG-13/14 (E08-REQ-23/38): "Desfazer" a importação antes da resposta: a tela fica com o de antes, e salvar devolve ids e registros', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', `${dia(-2)}T08:00:00`) + registro('Atos', `${dia(-1)}T08:00:00`));
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  const [antes, reg] = [await edital(app), registros(app)];
  await importar(page, SO_PORTUGUES, 'Trocar');
  const pedido = await salvarSegurado(page);
  await botao(page, 'Desfazer').click();
  await pedido.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  expect(await nomesNaTela(page)).toEqual([LP, DA]);
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
  expect(await edital(app)).toEqual([antes[0]]);
  await pedido.parar();
  await salvar(page);
  expect(await edital(app)).toEqual(antes);
  expect(registros(app)).toEqual(reg);
});

test('BUG-13 (E08-REQ-38): "Descartar alterações" antes da resposta deixa o edital de antes, não salvo; de novo, leva ao que foi salvo', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await botao(page, 'Descartar alterações').click();
  await expect(peso(page, LP)).toHaveValue('20');
  await pedido.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  await expect(peso(page, LP)).toHaveValue('20');
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
  await botao(page, 'Descartar alterações').click();
  await expect(peso(page, LP)).toHaveValue('33');
  await expect(aba(page, 'Edital')).toBeVisible();
});

test('BUG-14 (E08-REQ-38): a barra "Desfazer" que já existia no clique some com a resposta', async ({ page, app }) => {
  await naEdicao(page, app);
  await botao(page, `Excluir ${DA}`).click();
  const pedido = await salvarSegurado(page);
  await expect(barra(page)).toBeVisible();
  await pedido.soltar();
  await expect(frase(page, SALVAS)).toBeVisible();
  await expect(barra(page)).toHaveCount(0);
});

test('BUG-13 (E08-REQ-38): voltar ao valor de antes com o pedido em andamento já aparece como não salvo, e sair pergunta', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await peso(page, LP).fill('20');
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
  await botao(page, 'Voltar à tela inicial').click();
  const sair = page.getByRole('dialog', { name: 'Sair sem salvar?' });
  await expect(sair).toBeVisible();
  await botao(sair, 'Continuar editando').click();
  // Falhou: o banco e a tela têm o valor de antes, e não há mais o que salvar.
  await pedido.falhar();
  await expect(falhou(page)).toBeVisible();
  await expect(aba(page, 'Edital')).toBeVisible();
  expect((await edital(app))[0].peso).toBe(20);
});

// Um por vez ----------------------------------------------------------------------

test('BUG-15 (E08-REQ-38): três cliques em salvar: um pedido por vez, dois ao todo, e a matéria nova existe uma vez', async ({ page, app }) => {
  await naEdicao(page, app);
  await importar(page, 'INFORMÁTICA: Redes.');
  await peso(page, 'Informática').fill('10');
  const pedido = await salvarSegurado(page);
  await botao(page, 'Salvar edital').click();
  await peso(page, 'Informática').fill('12');
  await botao(page, 'Salvar edital').click();
  await instante(page);
  expect(pedido.total()).toBe(1);
  await pedido.soltar();
  await pedido.sairam(2);
  const primeiro = await edital(app);
  await pedido.soltar();
  await expect(frase(page, SALVAS)).toBeVisible();
  await instante(page);
  expect(pedido.total()).toBe(2);
  expect(await edital(app)).toEqual([...primeiro.slice(0, 2), { ...primeiro[2], peso: 12 }]);
  expect(consultar(app, "SELECT COUNT(*) AS n FROM materia WHERE nome = 'Informática'")).toEqual([{ n: 1 }]);
});

test('E08-REQ-38 (D262): um à espera por aba; "Descartar alterações" cancela o da aba dela', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const doEdital = await salvarSegurado(page);
  const daProva = await segurar(page, '/api/cadastro/prova');
  await botao(page, 'Salvar edital').click();
  await aba(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(40));
  await botao(page, 'Salvar data da prova').click();
  await aba(page, 'Edital (não salvo)').click();
  await botao(page, 'Descartar alterações').click();
  await instante(page);
  expect([doEdital.total(), daProva.total()]).toEqual([1, 0]);
  await doEdital.soltar();
  await daProva.sairam(1);
  await daProva.soltar();
  await expect(aba(page, 'Data da prova')).toBeVisible();
  await instante(page);
  expect(doEdital.total()).toBe(1);
  expect((await app.ler()).prova).toBe(dia(40));
  await expect(peso(page, LP)).toHaveValue('20');
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
});

test('BUG-14 (E08-REQ-38, D262): a barra que veio depois do segundo clique continua quando o salvamento que esperou responde', async ({ page, app }) => {
  await naEdicao(page, app);
  const antes = await edital(app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await botao(page, 'Salvar edital').click();
  await botao(page, `Excluir ${DA}`).click();
  await pedido.soltar();
  await pedido.sairam(2);
  await pedido.soltar();
  await expect(frase(page, SALVAS)).toBeVisible();
  await expect.poll(async () => (await edital(app)).map((m) => m.nome)).toEqual([LP]);
  await instante(page);
  await expect(barra(page)).toContainText(`“${DA}” excluída`);
  await pedido.parar();
  await botao(page, 'Desfazer').click();
  await salvar(page);
  expect(await edital(app)).toEqual([{ ...antes[0], peso: 33 }, antes[1]]);
});

test('BUG-15 (E08-REQ-38, D260): sair da edição cancela o salvamento à espera', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await peso(page, LP).fill('34');
  await botao(page, 'Salvar edital').click();
  await sairSemSalvar(page);
  await pedido.soltar();
  await instante(page);
  expect(pedido.total()).toBe(1);
  expect((await edital(app))[0].peso).toBe(33);
});

// Outra aba, outra tela --------------------------------------------------------------

test('BUG-16/19 (E08-REQ-38): a resposta do edital não mexe na data nem na semana, e a outra aba não diz que salvou', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await aba(page, 'Semana-tipo').click();
  await page.locator('#limite-1').fill('2');
  await aba(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(40));
  await pedido.soltar();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(page.locator('#data')).toHaveValue(dia(40));
  await expect(aba(page, 'Data da prova (não salvo)')).toBeVisible();
  await expect(aba(page, 'Semana-tipo (não salvo)')).toBeVisible();
  await expect(page.getByText(/Alterações salvas/)).toHaveCount(0);
  await aba(page, 'Edital').click();
  await expect(peso(page, LP)).toHaveValue('33');
});

test('BUG-19 (E08-REQ-38): data da prova e semana-tipo: o que muda antes da resposta fica, como não salvo', async ({ page, app }) => {
  await naEdicao(page, app);
  await aba(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(40));
  const daProva = await salvarSegurado(page, 'Salvar data da prova', '/api/cadastro/prova');
  await page.locator('#data').fill(dia(50));
  await daProva.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  await expect(page.locator('#data')).toHaveValue(dia(50));
  await expect(aba(page, 'Data da prova (não salvo)')).toBeVisible();
  expect((await app.ler()).prova).toBe(dia(40));

  await aba(page, 'Semana-tipo').click();
  await page.locator('#limite-1').fill('2');
  const daSemana = await salvarSegurado(page, 'Salvar semana-tipo', '/api/cadastro/semana');
  await page.locator('#limite-1').fill('3');
  await daSemana.soltar();
  await expect(frase(page, MUDOU)).toBeVisible();
  await expect(page.locator('#limite-1')).toHaveValue('3');
  await expect(page.locator('#limite-1')).toBeFocused();
  await expect(aba(page, 'Semana-tipo (não salvo)')).toBeVisible();
  expect((await app.ler()).limites[1]).toBe(120);
});

test('BUG-17/18 (E08-REQ-38): "Editar cadastro" espera a resposta e abre com o que foi salvo', async ({ page, app }) => {
  await naEdicao(page, app);
  await importar(page, 'INFORMÁTICA: Redes.');
  await peso(page, 'Informática').fill('10');
  const pedido = await salvarSegurado(page);
  await sairSemSalvar(page);
  await botao(page, 'Editar cadastro').click();
  await instante(page);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await pedido.soltar();
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await expect(aba(page, 'Edital')).toBeVisible();
  expect(await nomesNaTela(page)).toEqual([LP, DA, 'Informática']);
  await expect(page.getByText(/Alterações salvas/)).toHaveCount(0);
  await pedido.parar();
  const gravado = await edital(app);
  await salvar(page);
  expect(await edital(app)).toEqual(gravado);
});

test('BUG-18 (E08-REQ-38): sair antes da resposta não traz de volta; à espera de "Editar cadastro" ou "Meu ciclo", ir a outra tela cancela', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await sairSemSalvar(page);
  await pedido.soltar();
  await instante(page);
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await expect(page.getByText(/Alterações salvas/)).toHaveCount(0);

  let n = 1;
  for (const tela of ['Editar cadastro', 'Meu ciclo']) {
    await botao(page, 'Editar cadastro').click();
    await peso(page, LP).fill(`4${n}`);
    await botao(page, 'Salvar edital').click();
    await pedido.sairam(++n);
    await sairSemSalvar(page);
    await botao(page, tela).click();
    if (tela === 'Meu ciclo') await botao(page, 'Voltar à tela inicial').click();
    await botao(page, 'Minhas entregas').click();
    await expect(titulo(page)).toHaveText('Minhas entregas');
    await pedido.soltar();
    await instante(page);
    await expect(titulo(page)).toHaveText('Minhas entregas');
    await botao(page, 'Voltar à tela inicial').click();
  }
});

test('E08-REQ-38 (D264): "Meu ciclo" abre na hora e só busca o ciclo depois da resposta', async ({ page, app }) => {
  await naEdicao(page, app);
  let buscas = 0;
  await page.route('**/api/ciclo', (r) => {
    buscas++;
    return r.continue();
  });
  await botao(page, `Excluir ${DA}`).click();
  const pedido = await salvarSegurado(page);
  await sairSemSalvar(page);
  await botao(page, 'Meu ciclo').click();
  await expect(page.getByText('Abrindo seu ciclo…')).toBeVisible();
  await instante(page);
  expect(buscas).toBe(0);
  await pedido.soltar();
  await expect(page.locator('.dia').first()).toBeVisible();
  expect(buscas).toBe(1);
  await expect(page.locator('.blocos li', { hasText: DA })).toHaveCount(0);
});

for (const falha of [false, true]) {
  test(`E08-REQ-38 (D264): com "Meu ciclo" à espera, a ${falha ? 'falha' : 'resposta'} do edital não deixa aviso nem mensagem ali`, async ({ page, app }) => {
    await app.semear({ concluir: true });
    await noBanco(app, 'DELETE FROM limite_dia'); // "Meu ciclo" pede os limites, na tela que mostra avisos
    await page.goto(app.url);
    await botao(page, 'Editar cadastro').click();
    await peso(page, LP).fill('33');
    const pedido = await salvarSegurado(page);
    await sairSemSalvar(page);
    await botao(page, 'Meu ciclo').click();
    await expect(page.getByText('Abrindo seu ciclo…')).toBeVisible();
    await (falha ? pedido.falhar() : pedido.soltar());
    await expect(page.locator('#limite-1')).toBeVisible();
    await instante(page);
    await expect(falhou(page)).toHaveCount(0);
    await expect(page.getByText(/Alterações salvas/)).toHaveCount(0);
  });
}

test('E08-REQ-38 / E04-REQ-35: quem saiu antes da resposta também tem o lembrete conferido: sem o bloco, o título volta ao normal', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', duracao_min = 56, leitura_min = 0, iniciado_em = '${dia(0)}T14:05:00' WHERE ordem = 1`,
  );
  const [{ nome }] = consultar(app, 'SELECT m.nome FROM bloco_planejado b JOIN materia m ON m.id = b.materia_id WHERE b.ordem = 1');
  const d = new Date();
  await page.clock.install({ time: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 15, 10) });
  await page.goto(app.url);
  await expect(page).toHaveTitle('Registrar bloco · Studly');
  await botao(page, 'Editar cadastro').click();
  await botao(page, `Excluir ${nome}`).click();
  const pedido = await salvarSegurado(page);
  await botao(page, 'Voltar à tela inicial').click();
  await botao(page.getByRole('dialog', { name: 'Sair sem salvar?' }), 'Sair sem salvar').click();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await expect(page).toHaveTitle('Registrar bloco · Studly');
  await pedido.soltar();
  await expect(page).toHaveTitle('Studly');
});

// "Meu ciclo" ---------------------------------------------------------------------

/** O cadastro concluído com um limite faltando (como o de antes de eles existirem) ou com a prova passada. */
const CICLO = [
  { pede: 'limites', sql: 'DELETE FROM limite_dia', campo: '#limite-1', botao: 'Salvar limites', caminho: '/api/cadastro/semana', de: '1', para: '2' },
  { pede: 'data', sql: `UPDATE prova SET data = '${dia(-1)}'`, campo: '#data', botao: 'Salvar data', caminho: '/api/cadastro/prova', de: dia(30), para: dia(40) },
] as const;

for (const c of CICLO) {
  const abrir = async (page: Page, app: App) => {
    await app.semear({ concluir: true });
    await noBanco(app, c.sql);
    await page.goto(app.url);
    await botao(page, 'Meu ciclo').click();
    await expect(page.locator(c.campo)).toBeVisible();
    if (c.pede === 'limites') for (const d of [1, 2, 3, 4, 5, 6, 0]) await page.locator(`#limite-${d}`).fill('1');
    else await page.locator(c.campo).fill(c.de);
  };
  const noServidor = async (app: App) => {
    const x = await app.ler();
    return c.pede === 'limites' ? x.limites[1] : x.prova;
  };

  test(`BUG-18/19 (E08-REQ-38): "Meu ciclo", ${c.pede}: mudar antes da resposta fica nos campos; salvar de novo abre o ciclo`, async ({ page, app }) => {
    await abrir(page, app);
    const pedido = await salvarSegurado(page, c.botao, c.caminho);
    await page.locator(c.campo).fill(c.para);
    await pedido.soltar();
    await expect(page.getByRole('status').filter({ hasText: MUDOU })).toBeVisible();
    await expect(page.locator(c.campo)).toHaveValue(c.para);
    await expect(page.locator(c.campo)).toBeFocused();
    await expect(page.locator('.dia')).toHaveCount(0);
    expect(await noServidor(app)).toBe(c.pede === 'limites' ? 60 : c.de);

    // Falha: tudo fica, e "Tentar de novo" salva e abre o ciclo.
    await botao(page, c.botao).click();
    await pedido.sairam(2);
    await pedido.falhar();
    await expect(falhou(page)).toBeVisible();
    await expect(page.locator(c.campo)).toHaveValue(c.para);
    await pedido.parar();
    await botao(page, 'Tentar de novo').click();
    await expect(page.locator('.dia').first()).toBeVisible();
    await expect(falhou(page)).toHaveCount(0);
    expect(await noServidor(app)).toBe(c.pede === 'limites' ? 120 : c.para);
  });

  test(`BUG-18/19 (E08-REQ-38): "Meu ciclo", ${c.pede}: sair antes da resposta não volta; dois cliques, com o ciclo aberto, dão um pedido`, async ({ page, app }) => {
    await abrir(page, app);
    const pedido = await salvarSegurado(page, c.botao, c.caminho);
    await botao(page, 'Voltar à tela inicial').click();
    await pedido.soltar();
    await instante(page);
    await expect(titulo(page)).toHaveText('Próximo bloco');
    await expect(page.locator('.dia')).toHaveCount(0);

    await noBanco(app, c.sql);
    await page.goto(app.url);
    await botao(page, 'Meu ciclo').click();
    if (c.pede === 'limites') for (const d of [1, 2, 3, 4, 5, 6, 0]) await page.locator(`#limite-${d}`).fill('1');
    else await page.locator(c.campo).fill(c.de);
    await botao(page, c.botao).click();
    await pedido.sairam(2);
    await botao(page, c.botao).click();
    await pedido.soltar();
    await expect(page.locator('.dia').first()).toBeVisible();
    await instante(page);
    expect(pedido.total()).toBe(2);
  });
}

// Falha e recusa -------------------------------------------------------------------

test('BUG-13/20 (E08-REQ-38): falha com mudança depois do clique: tudo na tela, e "Tentar de novo" salva como está', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await peso(page, DA).fill('44');
  await pedido.falhar();
  await expect(falhou(page)).toBeVisible();
  await expect(peso(page, LP)).toHaveValue('33');
  await expect(peso(page, DA)).toHaveValue('44');
  await pedido.parar();
  await botao(page, 'Tentar de novo').click();
  await expect(frase(page, SALVAS)).toBeVisible();
  await expect(falhou(page)).toHaveCount(0);
  expect((await edital(app)).map((m) => m.peso)).toEqual([33, 44]);
});

test('BUG-20 (E08-REQ-38, D263): falha do edital com "Data da prova" aberta: o aviso aparece ali, e "Tentar de novo" salva o edital', async ({ page, app }) => {
  await naEdicao(page, app);
  const prova = (await app.ler()).prova;
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await aba(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(40));
  await pedido.falhar();
  await expect(falhou(page)).toBeVisible();
  await expect(page.locator('#data')).toBeFocused();
  await pedido.parar();
  await botao(page, 'Tentar de novo').click();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(falhou(page)).toHaveCount(0);
  await expect(aba(page, 'Data da prova (não salvo)')).toBeVisible();
  await expect(page.locator('#data')).toHaveValue(dia(40));
  await expect(page.getByText(/Alterações salvas/)).toHaveCount(0);
  const depois = await app.ler();
  expect([depois.edital[0].peso, depois.prova]).toEqual([33, prova]);
});

/** O edital falha com "Data da prova" aberta e a data mudada. */
async function falhaEmOutraAba(p: Page, app: App) {
  await naEdicao(p, app);
  await peso(p, LP).fill('33');
  const pedido = await salvarSegurado(p);
  await aba(p, 'Data da prova').click();
  await p.locator('#data').fill(dia(40));
  await pedido.falhar();
  await expect(falhou(p)).toBeVisible();
  return pedido;
}

test('BUG-20 (E08-REQ-38, D263): edital e data falharam: um "Tentar de novo" salva os dois', async ({ page, app }) => {
  const doEdital = await falhaEmOutraAba(page, app);
  const daProva = await salvarSegurado(page, 'Salvar data da prova', '/api/cadastro/prova');
  await daProva.falhar();
  await instante(page);
  await doEdital.parar();
  await daProva.parar();
  await botao(page, 'Tentar de novo').click();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(aba(page, 'Data da prova')).toBeVisible();
  await expect(falhou(page)).toHaveCount(0);
  const depois = await app.ler();
  expect([depois.edital[0].peso, depois.prova]).toEqual([33, dia(40)]);
});

test('E08-REQ-38 (D263): trocar de aba esquece a falha: salvar a data não a traz de volta', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await pedido.falhar();
  await expect(falhou(page)).toBeVisible();
  await aba(page, 'Data da prova').click();
  await expect(falhou(page)).toHaveCount(0);
  await page.locator('#data').fill(dia(40));
  await salvar(page, 'Salvar data da prova');
  await instante(page);
  await expect(falhou(page)).toHaveCount(0);
  await expect(aba(page, 'Edital (não salvo)')).toBeVisible();
});

test('E08-REQ-38 (D263): "Descartar alterações" da data mantém a falha do edital, e "Tentar de novo" o salva', async ({ page, app }) => {
  const pedido = await falhaEmOutraAba(page, app);
  await botao(page, 'Descartar alterações').click();
  await expect(aba(page, 'Data da prova')).toBeVisible();
  await expect(falhou(page)).toBeVisible();
  await pedido.parar();
  await botao(page, 'Tentar de novo').click();
  await expect(aba(page, 'Edital')).toBeVisible();
  await expect(falhou(page)).toHaveCount(0);
  expect((await edital(app))[0].peso).toBe(33);
});

test('E08-REQ-38 (D263): o edital que falhou ficou inválido: "Tentar de novo" mostra a lista dele, que leva ao campo e continua lá', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await peso(page, DA).fill('0');
  await aba(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(-1));
  await pedido.falhar();
  await expect(falhou(page)).toBeVisible();
  await botao(page, 'Tentar de novo').click();
  await expect(faltas(page).getByRole('listitem')).toHaveText([`${DA}: o peso informado não é válido.`]);
  await expect(faltas(page)).not.toBeFocused();
  await expect(falhou(page)).toHaveCount(0);
  expect(pedido.total()).toBe(1);
  await faltas(page).getByRole('button').click();
  await expect(peso(page, DA)).toBeFocused();
  await expect(faltas(page)).toBeVisible();
  await peso(page, DA).fill('26');
  await expect(faltas(page)).toHaveCount(0);
});

test('E08-REQ-38 (D263): recusa do servidor em outra aba aparece sem tirar o foco; na própria aba, o foco vai à lista', async ({ page, app }) => {
  await naEdicao(page, app);
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  await aba(page, 'Data da prova').click();
  await page.locator('#data').focus();
  await pedido.recusar('Recusa de teste.');
  await expect(faltas(page).getByRole('listitem')).toHaveText(['Recusa de teste.']);
  await expect(page.locator('#data')).toBeFocused();
  // Salvar a data só tira os avisos dela.
  await page.locator('#data').fill(dia(40));
  await salvar(page, 'Salvar data da prova');
  await expect(faltas(page)).toBeVisible();
  // Trocar de aba esconde a lista.
  await aba(page, 'Edital (não salvo)').click();
  await expect(faltas(page)).toHaveCount(0);
  await botao(page, 'Salvar edital').click();
  await pedido.sairam(2);
  await pedido.recusar('Recusa de teste.');
  await expect(faltas(page)).toBeFocused();
});

test('E08-REQ-38: falha ou recusa depois de sair não deixa aviso em nenhuma tela, nem ao entrar de novo', async ({ page, app }) => {
  await naEdicao(page, app);
  const semAviso = async () => {
    await expect(falhou(page)).toHaveCount(0);
    await expect(faltas(page)).toHaveCount(0);
  };
  await peso(page, LP).fill('33');
  const pedido = await salvarSegurado(page);
  for (const responder of [pedido.falhar, () => pedido.recusar('Recusa de teste.')]) {
    await sairSemSalvar(page);
    // Também com "Editar cadastro" à espera.
    await botao(page, 'Editar cadastro').click();
    await responder();
    await expect(titulo(page)).toHaveText('Seu cadastro');
    await instante(page);
    await semAviso();
    await expect(peso(page, LP)).toHaveValue('20');
    await botao(page, 'Voltar à tela inicial').click();
    await botao(page, 'Meu ciclo').click();
    await expect(page.locator('.dia').first()).toBeVisible();
    await semAviso();
    await botao(page, 'Voltar à tela inicial').click();
    await botao(page, 'Editar cadastro').click();
    await semAviso();
    if (pedido.total() > 1) break;
    await peso(page, LP).fill('33');
    await botao(page, 'Salvar edital').click();
    await pedido.sairam(2);
  }
  await pedido.parar();
  await peso(page, LP).fill('34');
  await salvar(page);
});
