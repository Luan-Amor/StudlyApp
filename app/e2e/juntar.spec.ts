// E2E da história 8.2 (acrescentar ou trocar um edital já cadastrado), com o servidor de verdade e banco temporário.
import { expect, type Locator, type Page, type Route } from '@playwright/test';
import { consultar, dia, noBanco, test, type App } from './app.ts';

/** O edital de `semear()`, escrito como num edital. */
const PROPRIO = 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.\nDIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.';
const SO_PORTUGUES = 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Concordância. 1.2 Regência.';
const O_TEXTO = 'LINGUA PORTUGUESA: 1 SINTAXE. 1.1 Regencia. 1.2 Crase. 2 Ortografia.\nINFORMÁTICA: 1 Redes.';
const SO_DIREITO = 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.';
const LP = 'Língua Portuguesa';
const DA = 'Direito Administrativo';

const NADA_MUDA = 'Nada muda: a lista está igual ao edital de antes.';
const SO_ORDEM = 'Nada entra nem sai do edital. Muda só a ordem ou o que você corrigiu aqui.';
const A2 =
  'Se alguma só mudou de nome, volte ao texto e ponha o nome acima no lugar do novo, em maiúsculas se os outros títulos vierem assim. Assim ela continua a mesma.';
const A3 = 'Os registros de estudo do que sai ficam guardados e continuam nos dias estudados.';
const A4 = 'Os dos assuntos que saem deixam de contar no acerto das matérias e no edital fechado.';
const A5 =
  'Os dos tópicos que saem de assuntos que ficam continuam no acerto das matérias, mas esses tópicos deixam de contar no edital fechado.';
const A6 = 'Os blocos das matérias que saem também saem do ciclo, inclusive os já feitos e o que estiver em andamento.';
const A7 = 'Depois de salvar, o app não traz de volta o que saiu.';
const A9 = 'Onde o texto não traz os tópicos de um assunto, ficaram os que ele já tinha.';
const TOPO =
  'Se algum só mudou de nome, volte ao texto e ponha o nome antigo no lugar do novo, dentro da mesma matéria e do mesmo assunto. Assim ele continua o mesmo.';
const MESMO_NOME = 'Onde o edital não subdivide a matéria, cada assunto entrou também como tópico.';

const botao = (p: Page | Locator, name: string) => p.getByRole('button', { name, exact: true });
const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const campo = (p: Page) => p.getByRole('textbox', { name: 'Conteúdo programático' });
const nomeMateria = (p: Page) => p.getByRole('textbox', { name: 'Nome da matéria' });
const nomeAssunto = (p: Page) => p.getByRole('textbox', { name: 'Nome do assunto' });
const nomeTopico = (p: Page, assunto: string) => p.getByRole('textbox', { name: `Nome do tópico de ${assunto}`, exact: true });
const peso = (p: Page, m: string) => p.getByRole('textbox', { name: `Peso de ${m}`, exact: true });
const resumo = (p: Page) => p.locator('#imp-resumo');
const avisos = (p: Page) => p.locator('#imp-avisos p');
const barra = (p: Page) => p.locator('.undo');
const alerta = (p: Page) => p.getByRole('alert').filter({ hasText: /./ });
const entrada = (p: Page) => botao(p, 'Colar o texto do edital');
const porcento = (p: Page) => p.locator('header.barra');
const pergunta = (p: Page) => p.getByRole('group', { name: 'O que fazer com o edital que já está no cadastro?' });
const opcao = (p: Page, name: 'Acrescentar' | 'Trocar') => p.getByRole('radio', { name, exact: true });
const oQueSai = (p: Page) => p.locator('.sai');
const valores = (l: Locator) => l.evaluateAll((x) => x.map((e) => (e as HTMLInputElement).value));
const sobra = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

type Modo = 'primeiro acesso' | 'edição';
const MODOS: Modo[] = ['primeiro acesso', 'edição'];

/** Abre a tela do edital com o que está gravado. */
async function naTela(p: Page, app: App, modo: Modo) {
  await p.goto(app.url);
  if (modo === 'edição') await botao(p, 'Editar cadastro').click();
  await expect(entrada(p)).toBeVisible();
}
/** O mesmo, com o edital de `semear()`. */
async function comEdital(p: Page, app: App, modo: Modo) {
  await app.semear({ concluir: modo === 'edição' });
  await naTela(p, app, modo);
}
async function montar(p: Page, texto: string, jeito: 'Acrescentar' | 'Trocar' = 'Acrescentar') {
  await entrada(p).click();
  await campo(p).fill(texto);
  await opcao(p, jeito).check();
  await botao(p, 'Montar a lista').click();
  await expect(titulo(p)).toHaveText('Confira o edital');
}
const usar = async (p: Page) => {
  await botao(p, 'Usar este edital').click();
  await expect(barra(p)).toContainText('Edital importado:');
};
const salvar = async (p: Page) => {
  await botao(p, 'Salvar edital').click();
  await expect(p.getByText('Alterações salvas.')).toBeVisible();
};
const edital = async (app: App): Promise<any[]> => (await app.ler()).edital;
const nomes = async (app: App) => (await edital(app)).map((m) => m.nome);

/** A matéria escolhida em tela: "Assunto [Tópico · Tópico]". */
async function arvore(p: Page, materia: string): Promise<string[]> {
  const i = (await valores(nomeMateria(p))).indexOf(materia);
  await nomeMateria(p).nth(i).focus();
  await expect(p.getByRole('heading', { level: 2, name: materia, exact: true })).toBeVisible();
  return p.locator('.ass').evaluateAll((l) =>
    l.map((a) => {
      const [nome, ...topicos] = [...a.querySelectorAll<HTMLInputElement>('input[type=text]')].map((e) => e.value);
      return topicos.length ? `${nome} [${topicos.join(' · ')}]` : nome;
    }),
  );
}
async function novaMateria(p: Page, nome: string, assunto?: string) {
  await botao(p, 'Adicionar matéria').click();
  await expect(nomeMateria(p).last()).toBeFocused();
  await p.keyboard.type(nome);
  await p.keyboard.press('Tab');
  if (!assunto) return;
  await botao(p, 'Adicionar assunto').click();
  await expect(nomeAssunto(p).last()).toBeFocused();
  await p.keyboard.type(assunto);
  await p.keyboard.press('Tab');
}
/** Matéria sem nome com um assunto dentro. */
async function semNome(p: Page, assunto: string) {
  await botao(p, 'Adicionar matéria').click();
  await expect(nomeMateria(p).last()).toBeFocused();
  await botao(p, 'Adicionar assunto').click();
  await expect(nomeAssunto(p)).toHaveCount(1);
  await expect(nomeAssunto(p)).toBeFocused();
  await p.keyboard.type(assunto);
  await p.keyboard.press('Tab');
}
async function clicarComMouse(p: Page, alvo: Locator) {
  await alvo.scrollIntoViewIfNeeded();
  const c = (await alvo.boundingBox())!;
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(80);
  await p.mouse.up();
}
/** Segura cada pedido até `soltar`, um de cada vez e na ordem em que chegaram. */
async function segurar(p: Page, caminho: string) {
  const fila: Route[] = [];
  await p.route(`**${caminho}`, (r) => void fila.push(r));
  return {
    chegaram: (n: number) => expect.poll(() => fila.length).toBe(n),
    soltar: async (falha = false) => {
      const r = fila.shift()!;
      const respondeu = falha ? p.waitForEvent('requestfailed') : p.waitForResponse(`**${caminho}`);
      await (falha ? r.abort() : r.continue());
      await respondeu;
    },
    parar: () => p.unroute(`**${caminho}`),
  };
}
const registro = (assunto: string, topico: string | null, em: string, bloco = 'NULL') =>
  `INSERT INTO registro_bloco (bloco_id, assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
   VALUES (${bloco}, (SELECT id FROM assunto WHERE nome = '${assunto}'), ${topico ? `(SELECT id FROM topico WHERE nome = '${topico}')` : 'NULL'},
           'questoes', 'ativo', '${em}', 30, 12, 12);`;
const registros = (app: App) => consultar(app, 'SELECT * FROM registro_bloco ORDER BY id');

// Escolha -----------------------------------------------------------------------

for (const modo of MODOS) {
  test(`E08-REQ-28: "Acrescentar" vem marcado, a escolha fica ao voltar ao texto e volta ao padrão ao abrir (${modo})`, async ({ page, app }) => {
    await comEdital(page, app, modo);
    await entrada(page).click();
    await expect(page.getByText('Abra o edital, copie o conteúdo programático do seu cargo e cole aqui. Pode colar uma parte de cada vez. Nada é salvo ainda.')).toBeVisible();
    await expect(pergunta(page)).toBeVisible();
    await expect(opcao(page, 'Acrescentar')).toBeChecked();
    await expect(opcao(page, 'Acrescentar')).toHaveAccessibleDescription('Entra só o que falta. Nada do que já está no edital sai.');
    await expect(opcao(page, 'Trocar')).toHaveAccessibleDescription('O edital passa a ser o do texto. O que não estiver no texto sai.');
    // Só com o teclado, entre o campo e o botão.
    await campo(page).fill(SO_PORTUGUES);
    await page.keyboard.press('Tab');
    await expect(opcao(page, 'Acrescentar')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(opcao(page, 'Trocar')).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Montar a lista')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(resumo(page)).toHaveText('Saem 1 matéria, 1 assunto e 1 tópico.');
    await botao(page, 'Voltar ao texto').click();
    await expect(opcao(page, 'Trocar')).toBeChecked();
    await botao(page, 'Cancelar').click();
    await expect(entrada(page)).toBeFocused();
    await entrada(page).click();
    await expect(campo(page)).toHaveValue(SO_PORTUGUES);
    await expect(opcao(page, 'Acrescentar')).toBeChecked();
  });
}

test('E08-REQ-28: com o edital vazio, sem a pergunta e com o resumo da história 1', async ({ page, app }) => {
  await page.goto(app.url);
  await entrada(page).click();
  await expect(page.getByText('Pode colar uma parte de cada vez.')).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await campo(page).fill('INFORMÁTICA: Redes.');
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText('Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso.');
  await expect(avisos(page)).toHaveCount(0);
  await expect(oQueSai(page)).toHaveCount(0);
});

test('E08-REQ-28/29/34: matéria sem nome: sozinha, não há pergunta; com outra, fica no fim, e conta ao ganhar nome', async ({ page, app }) => {
  await page.goto(app.url);
  await semNome(page, 'Cores');
  await entrada(page).click();
  await expect(pergunta(page)).toHaveCount(0);
  await campo(page).fill('INFORMÁTICA: Redes.');
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText('Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso.');
  expect(await valores(nomeMateria(page))).toEqual(['', 'Informática']);
  await usar(page);
  expect(await valores(nomeMateria(page))).toEqual(['', 'Informática']);

  await montar(page, 'DIREITO: Atos.\nINFORMÁTICA: Redes.', 'Trocar');
  expect(await valores(nomeMateria(page))).toEqual(['Direito', 'Informática', '']);
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await expect(avisos(page)).toHaveCount(0);
  await nomeMateria(page).last().fill('Artes');
  await expect(resumo(page)).toHaveText('Entram 2 matérias, 2 assuntos e 1 tópico. O que já estava no edital continua.');
});

// Acrescentar e trocar -------------------------------------------------------------

test('E08-REQ-29/31/32: acrescentar põe só o que falta, e salvar mantém ids, nomes, pesos e Base', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  const antes = await edital(app);
  await montar(page, O_TEXTO);
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 2 assuntos e 2 tópicos. O que já estava no edital continua.');
  await expect(page.getByText(MESMO_NOME)).toBeVisible();
  await expect(page.getByText(/^Já marquei Base/)).toHaveCount(0);
  await expect(oQueSai(page)).toHaveCount(0);
  expect(await valores(nomeMateria(page))).toEqual([LP, DA, 'Informática']);
  expect(await arvore(page, LP)).toEqual(['Sintaxe [Concordância · Regência · Crase]', 'Ortografia']);
  expect(await arvore(page, 'Informática')).toEqual(['Redes [Redes]']);
  await usar(page);
  await expect(barra(page)).toContainText('Edital importado: 3 matérias, 4 assuntos e 5 tópicos.');
  await expect(peso(page, 'Informática')).toBeFocused();
  await page.keyboard.type('15');
  await salvar(page);
  const [lp, da, info] = await edital(app);
  expect(da).toEqual(antes[1]);
  expect({ ...lp, assuntos: 0 }).toEqual({ ...antes[0], assuntos: 0 });
  expect(lp.assuntos[0].id).toBe(antes[0].assuntos[0].id);
  expect(lp.assuntos[0].topicos.slice(0, 2)).toEqual(antes[0].assuntos[0].topicos);
  expect([info.nome, info.peso, info.faixaBase]).toEqual(['Informática', 15, false]);
});

test('E08-REQ-33/06: assunto sem subitem mantém os tópicos, com aviso fixo; sem nenhum, entra o de mesmo nome', async ({ page, app }) => {
  await comEdital(page, app, 'primeiro acesso');
  await montar(page, 'LÍNGUA PORTUGUESA: 1 Sintaxe. 2 Crase.', 'Trocar');
  expect(await arvore(page, LP)).toEqual(['Sintaxe [Concordância · Regência]', 'Crase']);
  await expect(page.getByText(A9, { exact: true })).toBeVisible();
  await expect(page.getByText(MESMO_NOME)).toHaveCount(0);
  // Fixo desde a montagem.
  await botao(page, 'Excluir assunto Sintaxe').click();
  await expect(page.getByText(A9, { exact: true })).toBeVisible();
  await botao(page, 'Desfazer').click();
  await botao(page, 'Voltar ao texto').click();
  await campo(page).fill('LÍNGUA PORTUGUESA: 1 Crase.');
  await botao(page, 'Montar a lista').click();
  expect(await arvore(page, LP)).toEqual(['Crase [Crase]']);
  await expect(page.getByText(A9, { exact: true })).toHaveCount(0);
  await expect(page.getByText(MESMO_NOME)).toBeVisible();
});

test('E08-REQ-31 (BUG-01): matéria excluída com a barra "Desfazer" à espera volta pelo nome: é a mesma, com o peso', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  const antes = await edital(app);
  await botao(page, `Excluir ${DA}`).click();
  await expect(barra(page)).toContainText(`“${DA}” excluída`);
  await montar(page, PROPRIO);
  await expect(resumo(page)).toHaveText('Voltam 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await usar(page);
  await expect(peso(page, DA)).toHaveValue('25');
  await salvar(page);
  expect(await edital(app)).toEqual(antes);
});

// Em partes, antes de salvar (correção 8.4) ---------------------------------------------

/** Com registros em "Concordância" e em "Atos", na edição. */
async function comRegistros(p: Page, app: App) {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 'Concordância', `${dia(-2)}T08:00:00`) + registro('Atos', null, `${dia(-1)}T08:00:00`));
  await naTela(p, app, 'edição');
}

test('BUG-01/02/08/09 (E08-REQ-31/32/34): trocar o edital em duas partes e salvar deixa tudo como estava', async ({ page, app }) => {
  await comRegistros(page, app);
  const quantosBlocos = () => consultar(app, 'SELECT COUNT(*) AS n FROM bloco_planejado')[0].n;
  await expect(porcento(page)).toHaveText(/\d+%/);
  const [antes, reg, n, fechado] = [await edital(app), registros(app), quantosBlocos(), await porcento(page).textContent()];
  await montar(page, SO_PORTUGUES, 'Trocar');
  await usar(page);
  await montar(page, SO_DIREITO);
  await expect(resumo(page)).toHaveText('Voltam 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await expect(avisos(page)).toHaveCount(0);
  await expect(oQueSai(page)).toHaveCount(0);
  await expect(peso(page, DA)).toHaveValue('25');
  await usar(page);
  await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible(); // sem "(não salvo)"
  await salvar(page);
  expect(await edital(app)).toEqual(antes);
  expect(registros(app)).toEqual(reg);
  expect(quantosBlocos()).toBe(n);
  await expect(porcento(page)).toHaveText(fechado!);
});

test('BUG-09/10 (E08-REQ-34/35): o que já tinha saído da tela aparece no resumo, nos avisos e em "O que sai"', async ({ page, app }) => {
  await comRegistros(page, app);
  await montar(page, SO_PORTUGUES, 'Trocar');
  await usar(page);
  const JA = 'Antes desta importação, já tinham saído 1 matéria, 1 assunto e 1 tópico, que saem ao salvar.';
  await montar(page, SO_PORTUGUES, 'Trocar');
  await expect(resumo(page)).toHaveText(`Esta importação não muda nada. ${JA}`);
  await botao(page, 'Cancelar').click();
  await montar(page, 'INFORMÁTICA: 1 Redes.');
  await expect(resumo(page)).toHaveText(`Entram 1 matéria, 1 assunto e 1 tópico. ${JA}`);
  await expect(avisos(page)).toHaveText([`Matérias que saem: ${DA}.`, A2, `${A3} ${A4}`, A6, A7]);
  await expect(oQueSai(page).locator('summary')).toHaveText('O que sai (3)');
  await oQueSai(page).locator('summary').click();
  await expect(oQueSai(page).locator('li')).toHaveCount(3);
  await expect(oQueSai(page).locator('li').first()).toContainText(DA);
});

test('BUG-11 (E08-REQ-35): com as duas matérias excluídas, sem pergunta, e a conferência mostra o que sai', async ({ page, app }) => {
  await comRegistros(page, app);
  const antes = await edital(app);
  await botao(page, `Excluir ${LP}`).click();
  await botao(page, `Excluir ${DA}`).click();
  await entrada(page).click();
  await expect(pergunta(page)).toHaveCount(0);
  await campo(page).fill(SO_DIREITO);
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText(
    'Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso. Antes desta importação, já tinham saído 1 matéria, 1 assunto e 2 tópicos, que saem ao salvar.',
  );
  await expect(avisos(page).first()).toHaveText(`Matérias que saem: ${LP}.`);
  await expect(oQueSai(page).locator('summary')).toHaveText('O que sai (4)');
  await usar(page);
  await salvar(page);
  expect(await edital(app)).toEqual([antes[1]]);
});

test('BUG-12: no primeiro acesso, a matéria excluída já saiu: a importada é nova, e nada "já tinha saído"', async ({ page, app }) => {
  await comEdital(page, app, 'primeiro acesso');
  await botao(page, `Excluir ${DA}`).click();
  await expect.poll(() => nomes(app)).toEqual([LP]);
  await montar(page, PROPRIO);
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await expect(oQueSai(page)).toHaveCount(0);
});

test('E08-REQ-30/35: a matéria repetida que fica sem assunto sai, e o aviso diz que há outra', async ({ page, app }) => {
  const civil = (assunto: string, topico: string) => ({
    nome: 'Direito Civil',
    peso: 10,
    faixaBase: false,
    assuntos: [{ nome: assunto, topicos: [{ nome: topico }] }],
  });
  await app.put('edital', { modo: 'rascunho', edital: [civil('Bens', 'Posse'), civil('Multa', 'Juros')] });
  await naTela(page, app, 'primeiro acesso');
  await montar(page, 'DIREITO CIVIL: 1 Bens. 1.1 Posse.', 'Trocar');
  await expect(resumo(page)).toHaveText('Saem 1 matéria, 1 assunto e 1 tópico.');
  await expect(avisos(page)).toHaveText(['Matérias que saem: Direito Civil (há outra com esse nome na lista).']);
  expect(await arvore(page, 'Direito Civil')).toEqual(['Bens [Posse]']);
});

test('E08-REQ-01: colar os básicos, usar, colar os específicos, usar e salvar uma vez: o edital tem os dois', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await montar(page, 'INFORMÁTICA: Redes.');
  await usar(page);
  await entrada(page).click();
  await expect(campo(page)).toHaveValue('');
  await botao(page, 'Cancelar').click();
  await montar(page, 'DIREITO PENAL: Crime.');
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await usar(page);
  for (const m of ['Informática', 'Direito Penal']) await peso(page, m).fill('10');
  await salvar(page);
  expect(await nomes(app)).toEqual([LP, DA, 'Informática', 'Direito Penal']);
});

// Resumo, avisos e "O que sai" --------------------------------------------------------

test('E08-REQ-34: colar o próprio edital, nos dois modos; outra ordem; excluir uma matéria antiga em "Acrescentar"', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  for (const jeito of ['Acrescentar', 'Trocar'] as const) {
    await montar(page, PROPRIO, jeito);
    await expect(resumo(page)).toHaveText(NADA_MUDA);
    await expect(avisos(page)).toHaveCount(0);
    await expect(oQueSai(page)).toHaveCount(0);
    await botao(page, 'Cancelar').click();
  }
  await montar(page, PROPRIO.split('\n').reverse().join('\n'), 'Trocar');
  await expect(resumo(page)).toHaveText(SO_ORDEM);
  await botao(page, 'Cancelar').click();

  await montar(page, 'INFORMÁTICA: Redes.');
  await botao(page, `Excluir ${DA}`).click();
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. Saem 1 matéria, 1 assunto e 1 tópico.');
  await expect(avisos(page)).toHaveText([`Matérias que saem: ${DA}.`, A2, `${A3} ${A4}`, A6, A7]);
  await botao(page, 'Desfazer').click();
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await expect(avisos(page)).toHaveCount(0);
});

for (const modo of MODOS) {
  test(`E08-REQ-35: os avisos de uma matéria salva que sai (${modo})`, async ({ page, app }) => {
    await comEdital(page, app, modo);
    await montar(page, SO_PORTUGUES, 'Trocar');
    const dois = [`Matérias que saem: ${DA}.`, A2];
    await expect(avisos(page)).toHaveText(modo === 'edição' ? [...dois, `${A3} ${A4}`, A6, A7] : dois);
    await expect(oQueSai(page).locator('summary')).toHaveText('O que sai (3)');
    // Na ordem da tela: resumo, avisos, "O que sai" e a lista.
    const y = async (l: Locator) => (await l.boundingBox())!.y;
    const ordem = [await y(resumo(page)), await y(avisos(page).first()), await y(oQueSai(page)), await y(nomeMateria(page).first())];
    expect(ordem).toEqual([...ordem].sort((a, b) => a - b));
  });
}

test('E08-REQ-35: na edição, só um tópico sai: avisos 3, 5 e 7, e a lista com a frase do topo', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await montar(page, PROPRIO.replace(' 1.2 Regência.', ''), 'Trocar');
  await expect(resumo(page)).toHaveText('Sai 1 tópico.');
  await expect(avisos(page)).toHaveText([`${A3} ${A5}`, A7]);
  await oQueSai(page).locator('summary').click();
  await expect(oQueSai(page).getByText(TOPO, { exact: true })).toBeVisible();
  await expect(oQueSai(page).locator('li li li')).toHaveText(['Regência']);
});

test('E08-REQ-35: na edição, sai só uma matéria não salva; depois, uma salva e uma não salva', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await novaMateria(page, 'Redação', 'Coesão');
  await montar(page, PROPRIO, 'Trocar');
  await expect(resumo(page)).toHaveText('Saem 1 matéria e 1 assunto.');
  await expect(avisos(page)).toHaveText(['Matérias que saem: Redação.', A2]);
  await oQueSai(page).locator('summary').click();
  await expect(oQueSai(page).locator('li')).toHaveCount(2);
  await expect(oQueSai(page).getByText(TOPO)).toHaveCount(0);
  await botao(page, 'Cancelar').click();
  await montar(page, SO_PORTUGUES, 'Trocar');
  await expect(avisos(page)).toHaveText([`Matérias que saem: ${DA} e Redação.`, A2, `${A3} ${A4}`, A6, A7]);
  await expect(oQueSai(page).locator('summary')).toHaveText('O que sai (5)');
});

test('E08-REQ-34/35: "O que sai", fechada; aberta, acompanha as correções, some e volta aberta; montar de novo a fecha', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await montar(page, 'LÍNGUA PORTUGUESA: 1 Sintaxe. 1.1 Regência. 1.2 Crase.', 'Trocar');
  await expect(resumo(page)).toHaveText('Entra 1 tópico. Saem 1 matéria, 1 assunto e 2 tópicos.');
  const resumoDaLista = oQueSai(page).locator('summary');
  await expect(resumoDaLista).toHaveText('O que sai (4)');
  await expect(oQueSai(page)).not.toHaveAttribute('open');
  await expect(oQueSai(page).locator('li')).toHaveCount(0);
  await resumoDaLista.click();
  await expect(oQueSai(page).getByText(TOPO, { exact: true })).toBeVisible();
  /** Cada linha, com um recuo por nível. */
  const linhas = () =>
    oQueSai(page)
      .locator('li')
      .evaluateAll((l) =>
        l.map((li) => {
          let nivel = -1;
          for (let e: Element | null = li; e; e = e.parentElement) if (e.tagName === 'UL') nivel++;
          return '  '.repeat(nivel) + [...li.childNodes].filter((x) => x.nodeName !== 'UL').map((x) => x.textContent).join('');
        }),
      );
  const QUATRO = [`${LP} (fica)`, '  Sintaxe (fica)', '    Concordância', DA, '  Atos', '    Atributos'];
  expect(await linhas()).toEqual(QUATRO);

  await botao(page, 'Excluir tópico Regência').click();
  await expect(resumoDaLista).toHaveText('O que sai (5)');
  await expect.poll(linhas).toEqual([...QUATRO.slice(0, 3), '    Regência', ...QUATRO.slice(3)]);
  await botao(page, 'Desfazer').click();
  await expect.poll(linhas).toEqual(QUATRO);
  await expect(oQueSai(page)).toHaveAttribute('open');

  await botao(page, 'Voltar ao texto').click();
  await botao(page, 'Montar a lista').click();
  await expect(resumoDaLista).toHaveText('O que sai (4)');
  await expect(oQueSai(page)).not.toHaveAttribute('open');
  await botao(page, 'Cancelar').click();

  // Sumir e voltar por correções não a fecha.
  await montar(page, PROPRIO);
  await botao(page, 'Excluir tópico Regência').click();
  await resumoDaLista.click();
  await expect.poll(linhas).toEqual([`${LP} (fica)`, '  Sintaxe (fica)', '    Regência']);
  await botao(page, 'Desfazer').click();
  await expect(oQueSai(page)).toHaveCount(0);
  await botao(page, 'Excluir tópico Concordância').click();
  await expect(oQueSai(page)).toHaveAttribute('open');
  await expect.poll(linhas).toEqual([`${LP} (fica)`, '  Sintaxe (fica)', '    Concordância']);
});

test('E08-REQ-35: seguir o aviso 2 com a matéria renomeada e não salva: ela mantém o id e os registros', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Atos', null, `${dia(-1)}T08:00:00`));
  await naTela(page, app, 'edição');
  const [antes, reg] = [await edital(app), registros(app)];
  await nomeMateria(page).nth(1).fill('Direito Público');
  await montar(page, `${SO_PORTUGUES}\nDIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.`, 'Trocar');
  await expect(avisos(page).first()).toHaveText('Matérias que saem: Direito Público.');
  await expect(avisos(page).nth(1)).toHaveText(A2);
  await botao(page, 'Voltar ao texto').click();
  await campo(page).fill(`${SO_PORTUGUES}\nDIREITO PÚBLICO: 1 Atos. 1.1 Atributos.`);
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText(NADA_MUDA);
  await usar(page);
  await salvar(page);
  expect(await edital(app)).toEqual([antes[0], { ...antes[1], nome: 'Direito Público' }]);
  expect(registros(app)).toEqual(reg);
});

test('E08-REQ-35: em 375 px, com a lista aberta e nomes de 80 caracteres sem espaço, a página não rola para o lado', async ({ page, app }) => {
  const longo = (letra: string) => letra.repeat(80);
  await page.setViewportSize({ width: 375, height: 800 });
  const assunto = (nome: string, topico: string) => ({ nome, topicos: [{ nome: topico }] });
  await app.put('edital', {
    modo: 'rascunho',
    edital: [
      { nome: longo('M'), peso: 1, faixaBase: false, assuntos: [assunto(longo('A'), longo('T'))] },
      { nome: 'Direito', peso: 1, faixaBase: false, assuntos: [{ nome: longo('B'), topicos: [{ nome: longo('U') }, { nome: 'Forma' }] }] },
    ],
  });
  await naTela(page, app, 'primeiro acesso');
  await entrada(page).click();
  expect(await sobra(page)).toBe(0);
  await campo(page).fill(`DIREITO: 1 ${longo('B')}. 1.1 Forma.`);
  await opcao(page, 'Trocar').check();
  await botao(page, 'Montar a lista').click();
  await oQueSai(page).locator('summary').click();
  await expect(oQueSai(page).locator('li')).toHaveCount(6);
  expect(await sobra(page)).toBe(0);
  // Nem o nome sai da caixa.
  for (const li of await oQueSai(page).locator('li').all()) expect(await li.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('E08-REQ-35/36: sai a matéria com um bloco feito e outro em andamento: os blocos saem, registros e dias ficam', async ({ page, app }) => {
  await app.semear({ concluir: true });
  // O bloco que o ciclo já tem fica em andamento, e um feito, com registro, entra antes dele.
  await noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', iniciado_em = '${dia(0)}T00:01:00'
      WHERE id = (SELECT MIN(b.id) FROM bloco_planejado b JOIN materia m ON m.id = b.materia_id WHERE m.nome = '${DA}');
     INSERT INTO bloco_planejado (faixa, materia_id, assunto_id, atividade, duracao_min, ordem, estado, dia, ciclo_id, iniciado_em)
     SELECT 'especifica', materia_id, id, 'questoes', 30, 0, 'feito', '${dia(-1)}', (SELECT MAX(id) FROM ciclo), '${dia(-1)}T08:00:00'
       FROM assunto WHERE nome = 'Atos';
     ${registro('Atos', 'Atributos', `${dia(-1)}T08:00:00`, "(SELECT id FROM bloco_planejado WHERE estado = 'feito')")}
     ${registro('Sintaxe', 'Concordância', `${dia(-2)}T08:00:00`)}`,
  );
  await naTela(page, app, 'edição');
  const dias = async () => (await fetch(`${app.url}/api/dias-estudados?de=${dia(-10)}&ate=${dia(0)}`)).json();
  const [reg, estudados, antes] = [registros(app), await dias(), await edital(app)];
  expect(estudados.total).toBe(2);
  expect(reg[0].bloco_id).not.toBeNull();
  const estados = () =>
    consultar(app, `SELECT DISTINCT estado FROM bloco_planejado WHERE materia_id = ${antes[1].id} AND estado <> 'pendente' ORDER BY estado`).map((b) => b.estado);
  expect(estados()).toEqual(['em_andamento', 'feito']);

  await montar(page, SO_PORTUGUES, 'Trocar');
  await expect(avisos(page).filter({ hasText: A6 })).toBeVisible();
  await usar(page);
  await salvar(page);
  expect(await edital(app)).toEqual([antes[0]]);
  expect(consultar(app, `SELECT id FROM bloco_planejado WHERE materia_id = ${antes[1].id}`)).toEqual([]);
  expect(registros(app)).toEqual(reg.map((r) => ({ ...r, bloco_id: null })));
  expect(await dias()).toEqual(estudados);
});

test('INV-11: a barra "% do edital fechado" fica à vista e não muda até salvar', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(app, registro('Sintaxe', 'Concordância', `${dia(-1)}T08:00:00`));
  await naTela(page, app, 'edição');
  const valor = 'Edital fechado: 22%';
  await expect(porcento(page)).toHaveText(valor);
  await montar(page, 'DIREITO ADMINISTRATIVO: 1 Atos. 1.1 Atributos.', 'Trocar');
  await expect(resumo(page)).toHaveText('Saem 1 matéria, 1 assunto e 2 tópicos.');
  await expect(porcento(page)).toBeInViewport();
  await expect(porcento(page)).toHaveText(valor);
  await usar(page);
  await expect(porcento(page)).toHaveText(valor);
  await salvar(page);
  await expect(porcento(page)).toHaveText('Edital fechado: 0%');
});

// Desfazer ------------------------------------------------------------------------

for (const modo of MODOS) {
  test(`E08-REQ-23: trocar, usar e desfazer devolve o edital de antes, com os mesmos ids (${modo})`, async ({ page, app }) => {
    await app.semear({ concluir: modo === 'edição' });
    await noBanco(app, registro('Atos', 'Atributos', `${dia(-1)}T08:00:00`));
    await naTela(page, app, modo);
    const [antes, reg] = [await edital(app), registros(app)];
    await montar(page, O_TEXTO, 'Trocar');
    await usar(page);
    expect(await valores(nomeMateria(page))).toEqual([LP, 'Informática']);
    if (modo === 'primeiro acesso') await expect.poll(() => nomes(app)).toEqual([LP, 'Informática']);
    await botao(page, 'Desfazer').click();
    expect(await valores(nomeMateria(page))).toEqual([LP, DA]);
    if (modo === 'primeiro acesso') {
      await expect.poll(() => edital(app)).toEqual(antes);
    } else {
      await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible(); // sem "(não salvo)"
      await montar(page, O_TEXTO, 'Trocar');
      await usar(page);
      await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
      await botao(page, 'Descartar alterações').click();
      expect(await valores(nomeMateria(page))).toEqual([LP, DA]);
      await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible();
      await peso(page, DA).fill('26');
      await salvar(page);
      expect(await edital(app)).toEqual([antes[0], { ...antes[1], peso: 26 }]);
    }
    expect(registros(app)).toEqual(reg);
  });
}

// Corridas -------------------------------------------------------------------------

test('E08-REQ-23: primeiro acesso, a gravação responde com a importação aberta: os itens mantêm os ids gravados', async ({ page, app }) => {
  await page.goto(app.url);
  const pedido = await segurar(page, '/api/cadastro/edital');
  await novaMateria(page, 'Direito', 'Atos');
  await botao(page, 'Adicionar tópico').click();
  await expect(nomeTopico(page, 'Atos')).toBeFocused();
  await page.keyboard.type('Atributos');
  await page.keyboard.press('Tab');
  await pedido.chegaram(1);
  // Não espera: a importação abre na hora.
  await montar(page, 'INFORMÁTICA: Redes.');
  // A primeira gravação leva só a matéria; a seguinte, o assunto e o tópico.
  await pedido.soltar();
  await pedido.chegaram(1);
  await pedido.soltar();
  await pedido.parar();
  const gravado = await edital(app);
  expect(gravado).toMatchObject([
    { nome: 'Direito', id: expect.any(Number), assuntos: [{ nome: 'Atos', id: expect.any(Number), topicos: [{ nome: 'Atributos', id: expect.any(Number) }] }] },
  ]);
  await expect(resumo(page)).toHaveText('Entram 1 matéria, 1 assunto e 1 tópico. O que já estava no edital continua.');
  await usar(page);
  await expect.poll(() => nomes(app)).toEqual(['Direito', 'Informática']);
  expect((await edital(app))[0]).toEqual(gravado[0]);
  await botao(page, 'Desfazer').click();
  await expect.poll(() => edital(app)).toEqual(gravado);
  await page.reload();
  await expect(nomeMateria(page)).toHaveCount(1);
  await expect(nomeMateria(page)).toHaveValue('Direito');
});

test('E08-REQ-23: primeiro acesso, a gravação responde depois de "Usar este edital": desfazer mantém o id gravado', async ({ page, app }) => {
  await page.goto(app.url);
  const pedido = await segurar(page, '/api/cadastro/edital');
  await novaMateria(page, 'Direito');
  await pedido.chegaram(1);
  await montar(page, 'INFORMÁTICA: Redes.');
  await usar(page);
  await pedido.soltar();
  // A gravação da importação só sai depois da resposta: até soltá-la, o banco tem só a primeira.
  await pedido.chegaram(1);
  const gravado = await edital(app);
  expect(gravado).toMatchObject([{ nome: 'Direito', id: expect.any(Number) }]);
  await pedido.soltar();
  await pedido.parar();
  await expect.poll(() => nomes(app)).toEqual(['Direito', 'Informática']);
  await botao(page, 'Desfazer').click();
  await expect.poll(() => edital(app)).toEqual(gravado);
  expect(await valores(nomeMateria(page))).toEqual(['Direito']);
});

test('E08-REQ-23: edição, com dois "Salvar edital" acionados: sai um pedido por vez, a importação abre depois das respostas, uma vez, e nada some', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  const antes = await edital(app);
  await peso(page, DA).fill('30');
  const pedido = await segurar(page, '/api/cadastro/edital');
  await botao(page, 'Salvar edital').click();
  await botao(page, 'Salvar edital').click();
  await entrada(page).click();
  await entrada(page).click();
  await page.waitForTimeout(250);
  await pedido.chegaram(1);
  await pedido.soltar();
  await pedido.chegaram(1);
  await page.waitForTimeout(250);
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await pedido.soltar();
  await expect(titulo(page)).toHaveText('Cole o texto do edital');
  await expect(campo(page)).toBeFocused();
  await pedido.parar();
  await botao(page, 'Cancelar').click();
  await page.waitForTimeout(150);
  await expect(titulo(page)).toHaveText('Seu cadastro');

  await montar(page, 'INFORMÁTICA: Redes.');
  await page.waitForTimeout(150);
  await usar(page);
  expect(await valores(nomeMateria(page))).toEqual([LP, DA, 'Informática']);
  await expect(barra(page)).toBeVisible();
  await peso(page, 'Informática').fill('10');
  await salvar(page);
  const depois = await edital(app);
  expect(depois.slice(0, 2)).toEqual([antes[0], { ...antes[1], peso: 30 }]);
  expect(depois).toHaveLength(3);
});

test('E08-REQ-23: edição, o salvamento à espera falha: a importação abre e, ao cancelar, o aviso está lá', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await peso(page, DA).fill('30');
  const pedido = await segurar(page, '/api/cadastro/edital');
  await botao(page, 'Salvar edital').click();
  await pedido.chegaram(1);
  await entrada(page).click();
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await pedido.soltar(true);
  await expect(titulo(page)).toHaveText('Cole o texto do edital');
  await expect(alerta(page)).toHaveCount(0);
  await botao(page, 'Cancelar').click();
  await expect(alerta(page)).toContainText('Não consegui salvar.');
  expect(await valores(nomeMateria(page))).toEqual([LP, DA]);
  await expect(peso(page, DA)).toHaveValue('30');
  await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
});

test('E08-REQ-23: quem saiu da tela antes da resposta não cai na importação', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await peso(page, DA).fill('30');
  const pedido = await segurar(page, '/api/cadastro/edital');
  await botao(page, 'Salvar edital').click();
  await pedido.chegaram(1);
  await entrada(page).click();
  await page.getByRole('tab', { name: 'Data da prova' }).click();
  await pedido.soltar();
  await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible();
  await page.waitForTimeout(200);
  await expect(titulo(page)).toHaveText('Seu cadastro');
  await page.getByRole('tab', { name: 'Edital', exact: true }).click();
  await expect(entrada(page)).toBeVisible();
});

test('E08-REQ-23: "Voltar à tela inicial" antes da resposta: a pergunta fica aberta e a importação não aparece', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await peso(page, DA).fill('30');
  const pedido = await segurar(page, '/api/cadastro/edital');
  await botao(page, 'Salvar edital').click();
  await pedido.chegaram(1);
  await entrada(page).click();
  await botao(page, 'Voltar à tela inicial').click();
  const sair = page.getByRole('dialog', { name: 'Sair sem salvar?' });
  await expect(sair).toBeVisible();
  await pedido.soltar();
  await page.waitForTimeout(200);
  await expect(page.locator('#imp-texto')).toHaveCount(0);
  await expect(sair).toBeVisible();
  await expect(page.getByText('Alterações salvas.')).toBeAttached();
});

test('E08-REQ-23: primeiro acesso, com a conclusão à espera: a resposta leva à tela inicial, sem abrir a importação', async ({ page, app }) => {
  await comEdital(page, app, 'primeiro acesso');
  const pedido = await segurar(page, '/api/cadastro/concluir');
  const passo = (n: string) => page.getByRole('navigation', { name: 'Passos do cadastro' }).getByRole('button', { name: n });
  await passo('Semana-tipo').click();
  await botao(page, 'Concluir cadastro').click();
  await pedido.chegaram(1);
  await passo('Edital').click();
  await entrada(page).click();
  await page.waitForTimeout(150);
  await expect(titulo(page)).toHaveText('O que cai na sua prova?');
  await pedido.soltar();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await botao(page, 'Editar cadastro').click();
  await expect(titulo(page)).toHaveText('Seu cadastro');
});

// Sair da importação ------------------------------------------------------------------

test('E08-REQ-16: excluir um item e digitar outro igual é correção: entra 1, sai 1, e cancelar pergunta', async ({ page, app }) => {
  await comEdital(page, app, 'edição');
  await montar(page, PROPRIO);
  await nomeMateria(page).nth(1).focus();
  await botao(page, 'Excluir tópico Atributos').click();
  await botao(page, 'Adicionar tópico').click();
  await expect(nomeTopico(page, 'Atos')).toBeFocused();
  await page.keyboard.type('Atributos');
  await page.keyboard.press('Tab');
  await expect(resumo(page)).toHaveText('Entra 1 tópico. Sai 1 tópico.');
  await botao(page, 'Cancelar').click();
  const d = page.getByRole('dialog', { name: 'Cancelar a importação?' });
  await expect(d).toBeVisible();
  await botao(d, 'Cancelar importação').click();
  await expect(entrada(page)).toBeFocused();
  await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible();
});

test('E08-REQ-17: com o edital salvo e sem mudança, o clique na notificação não tira da importação com texto nem com a lista', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await noBanco(
    app,
    `UPDATE bloco_planejado SET estado = 'em_andamento', duracao_min = 56, leitura_min = 0, iniciado_em = '${dia(0)}T14:05:00' WHERE ordem = 1`,
  );
  await page.addInitScript(() => {
    const w = window as unknown as { avisos: { onclick: (() => void) | null }[] };
    w.avisos = [];
    class Falsa {
      static permission = 'granted';
      onclick: (() => void) | null = null;
      constructor() {
        w.avisos.push(this);
      }
      close() {}
    }
    Object.defineProperty(window, 'Notification', { value: Falsa });
  });
  const d = new Date();
  const as = (h: number, min: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, min);
  await page.clock.install({ time: as(14, 30) });
  await page.goto(app.url);
  await expect(titulo(page)).toHaveText('Bloco em andamento');
  await page.clock.fastForward(as(15, 1).getTime() - (await page.evaluate(() => Date.now())));
  await expect.poll(() => page.evaluate(() => (window as unknown as { avisos: unknown[] }).avisos.length)).toBe(1);
  const clicar = async () => {
    await page.evaluate(() => (window as unknown as { avisos: { onclick(): void }[] }).avisos[0].onclick());
    await page.waitForTimeout(250);
  };
  await botao(page, 'Editar cadastro').click();
  await entrada(page).click();
  await campo(page).fill(PROPRIO);
  await clicar();
  await expect(campo(page)).toHaveValue(PROPRIO);
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText(NADA_MUDA);
  await clicar();
  await expect(titulo(page)).toHaveText('Confira o edital');
  // Fechada, e com o edital sem mudança, tira.
  await botao(page, 'Cancelar').click();
  await clicar();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

for (const modo of MODOS) {
  test(`E08-REQ-01/34: linha nova vazia e um clique de mouse na entrada: abre no primeiro clique, sem ela (${modo})`, async ({ page, app }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await comEdital(page, app, modo);
    await botao(page, 'Adicionar matéria').click();
    await expect(nomeMateria(page).last()).toBeFocused();
    await clicarComMouse(page, entrada(page));
    await expect(campo(page)).toBeFocused();
    await campo(page).fill(PROPRIO);
    await botao(page, 'Montar a lista').click();
    await expect(resumo(page)).toHaveText(NADA_MUDA);
    await expect(nomeMateria(page)).toHaveCount(2);
    await botao(page, 'Cancelar').click();
    expect(await valores(nomeMateria(page))).toEqual([LP, DA]);
  });
}
