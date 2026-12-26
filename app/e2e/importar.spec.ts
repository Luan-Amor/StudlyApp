// E2E da história 8.1 (colar o texto e montar o edital), com o servidor de verdade e banco temporário.
import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, type Request } from '@playwright/test';
import { consultar, dia, noBanco, preencherLimites, test, type App } from './app.ts';

const DOC = readFileSync(
  new URL('../../_bmad-output/initiative-app-estudos-concursos/tickets/epic-importar-edital/exemplos-de-edital.md', import.meta.url),
  'utf8',
);
/** O trecho 1 do contrato, como está ali. */
const CAESB = /^## 1\. [\s\S]*?```text\n([\s\S]*?)\n```/m.exec(DOC)![1];
const FORA = [
  '19.2.1 Nas provas, serão avaliados, além de habilidades, conhecimentos conforme descritos a seguir.',
  'CONHECIMENTOS GERAIS',
  'CONHECIMENTOS ESPECÍFICOS',
  'CARGO 1: ADVOGADO – ESPECIALIDADE: ADVOGADO',
];
const TRES = 'DIREITO CIVIL: Bens. Posse.\nINFORMÁTICA: Redes.\nREDAÇÃO: Coesão.';
const RESUMO_CAESB = 'Encontrei 3 matérias, 15 assuntos e 33 tópicos. Confira e corrija o que for preciso.';
/**
 * Na edição, `comEditalVazio` deixa excluído e ainda salvo o edital de `semear()`: a conferência diz o que sai dele. Língua
 * Portuguesa está no texto, e volta (D251, D258).
 */
const resumoCaesb = (m: Modo) =>
  naEdicao(m)
    ? `${RESUMO_CAESB} Antes desta importação, já tinham saído 1 matéria, 2 assuntos e 3 tópicos, que saem ao salvar.`
    : RESUMO_CAESB;

const botao = (p: Page | Locator, name: string) => p.getByRole('button', { name, exact: true });
const titulo = (p: Page) => p.getByRole('heading', { level: 1 });
const campo = (p: Page) => p.getByRole('textbox', { name: 'Conteúdo programático' });
const nomeMateria = (p: Page) => p.getByRole('textbox', { name: 'Nome da matéria' });
const peso = (p: Page, m: string) => p.getByRole('textbox', { name: `Peso de ${m}`, exact: true });
const resumo = (p: Page) => p.locator('#imp-resumo');
const barra = (p: Page) => p.locator('.undo');
const alerta = (p: Page) => p.getByRole('alert').filter({ hasText: /./ });
const entrada = (p: Page) => botao(p, 'Colar o texto do edital');
const porcento = (p: Page) => p.locator('header.barra');
const dialogo = (p: Page, name: string) => p.getByRole('dialog', { name });

type Modo = 'primeiro acesso' | 'edição';
const MODOS: Modo[] = ['primeiro acesso', 'edição'];
const naEdicao = (m: Modo) => m === 'edição';

/** Abre o app na tela do edital vazio. Na edição, todas as matérias foram excluídas e ainda não salvas. */
async function comEditalVazio(p: Page, app: App, modo: Modo) {
  if (naEdicao(modo)) await app.semear({ concluir: true });
  await p.goto(app.url);
  if (!naEdicao(modo)) return;
  await botao(p, 'Editar cadastro').click();
  await botao(p, 'Excluir Língua Portuguesa').click();
  await botao(p, 'Excluir Direito Administrativo').click();
  await expect(nomeMateria(p)).toHaveCount(0);
}
async function montar(p: Page, texto: string) {
  await entrada(p).click();
  await campo(p).fill(texto);
  await botao(p, 'Montar a lista').click();
  await expect(titulo(p)).toHaveText('Confira o edital');
}
const usar = async (p: Page) => {
  await botao(p, 'Usar este edital').click();
  await expect(barra(p)).toContainText('Edital importado:');
};
const nomes = async (app: App) => (await app.ler()).edital.map((m: any) => m.nome);
const nomesNaTela = (p: Page) => nomeMateria(p).evaluateAll((l) => l.map((x) => (x as HTMLInputElement).value));
const sobra = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/**
 * Matéria com peso e sem nome. O peso entra sem o foco sair do nome, como faz um programa de ditado ou de
 * preenchimento automático.
 */
async function materiaSemNome(p: Page, valor: string) {
  await botao(p, 'Adicionar matéria').click();
  await expect(nomeMateria(p).last()).toBeFocused();
  await peso(p, 'nova matéria').evaluate((e, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v);
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }, valor);
  await expect(peso(p, 'nova matéria')).toHaveValue(valor);
}

/** Um clique de mouse de verdade, com o botão descendo e subindo no mesmo ponto da tela. */
async function clicarComMouse(p: Page, alvo: Locator) {
  await alvo.scrollIntoViewIfNeeded();
  const c = (await alvo.boundingBox())!;
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await p.mouse.down();
  await p.waitForTimeout(80);
  await p.mouse.up();
}

/** Posição na página, sem contar a rolagem. */
const topo = (alvo: Locator) => alvo.evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

test('E08-REQ-01: a entrada fica sempre à vista, no primeiro acesso', async ({ page, app }) => {
  await page.goto(app.url);
  await expect(entrada(page)).toBeVisible();
  await expect(page.getByText('O app lê o conteúdo programático e monta as matérias, os assuntos e os tópicos para você conferir.')).toBeVisible();
  await botao(page, 'Adicionar matéria').click();
  await expect(entrada(page)).toBeVisible(); // sem nome ainda, mas à vista
  await page.keyboard.type('Direito');
  await page.keyboard.press('Tab');
  await expect(entrada(page)).toBeVisible();
  await botao(page, 'Excluir Direito').click();
  await expect(entrada(page)).toBeVisible();
});

test('E08-REQ-01: a entrada fica sempre à vista, na edição', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  await expect(entrada(page)).toBeVisible();
  await botao(page, 'Excluir Língua Portuguesa').click();
  await expect(entrada(page)).toBeVisible();
  await botao(page, 'Excluir Direito Administrativo').click();
  await expect(entrada(page)).toBeVisible();
});

for (const modo of MODOS) {
  test(`E08-REQ-01/27 / INV-11: a importação mostra só ela e a barra, com o foco de cada passo (${modo})`, async ({ page, app }) => {
    await comEditalVazio(page, app, modo);
    const soAImportacao = async () => {
      await expect(porcento(page)).toHaveText(/^Edital fechado: \d+%$/);
      await expect(titulo(page)).toHaveCount(1);
      for (const t of ['Seu cadastro', 'Voltar à tela inicial', 'O que cai na sua prova?', 'Tudo o que é válido fica salvo enquanto você preenche.'])
        await expect(page.getByText(t, { exact: true })).toHaveCount(0);
      for (const papel of ['navigation', 'tablist', 'tab'] as const) await expect(page.getByRole(papel)).toHaveCount(0);
      for (const b of ['Salvar edital', 'Descartar alterações', 'Continuar para data da prova']) await expect(botao(page, b)).toHaveCount(0);
    };
    await entrada(page).click();
    await expect(titulo(page)).toHaveText('Cole o texto do edital');
    await expect(campo(page)).toBeFocused();
    await soAImportacao();
    // A região do resumo já existe, vazia.
    await expect(page.getByRole('status')).toHaveCount(1);
    await expect(resumo(page)).toHaveText('');
    await expect(resumo(page)).toHaveAttribute('role', 'status');
    // No campo, Enter quebra linha e Tab sai.
    await page.keyboard.type('a');
    await page.keyboard.press('Enter');
    await expect(campo(page)).toHaveValue('a\n');
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Montar a lista')).toBeFocused();

    await campo(page).fill(CAESB);
    await botao(page, 'Montar a lista').click();
    await expect(titulo(page)).toHaveText('Confira o edital');
    await expect(titulo(page)).toBeFocused();
    await expect(resumo(page)).toHaveText(resumoCaesb(modo));
    await soAImportacao();
    await expect(page.locator('.btn.pri:visible')).toHaveText(['Usar este edital']);
    await expect(page.getByText(naEdicao(modo) ? 'Para gravar, use depois “Salvar edital”.' : 'Ao usar, o edital fica salvo.')).toBeVisible();

    await botao(page, 'Voltar ao texto').click();
    await expect(campo(page)).toBeFocused();
    await expect(campo(page)).toHaveValue(CAESB);
    await botao(page, 'Cancelar').click();
    await expect(entrada(page)).toBeFocused();
    // O texto continua no campo.
    await entrada(page).click();
    await expect(campo(page)).toHaveValue(CAESB);
  });

  test(`E08-REQ-04/11: até usar ou salvar, só sai o pedido da barra; depois, a lista sem o texto colado (${modo})`, async ({ page, app }) => {
    await page.clock.install();
    await comEditalVazio(page, app, modo);
    await expect(porcento(page)).toHaveText(/\d+%/);
    const antes = await app.ler();
    const pedidos: Request[] = [];
    const sockets: string[] = [];
    page.on('request', (r) => pedidos.push(r));
    page.on('websocket', (w) => sockets.push(w.url()));
    const origem = new URL(app.url).origin;
    /** Um minuto depois, a barra busca de novo: prova que o teste está observando. */
    const umMinuto = async () => {
      const n = pedidos.length;
      await page.clock.fastForward(60_000);
      await expect.poll(() => pedidos.length).toBeGreaterThan(n);
    };
    const soABarra = () => {
      for (const r of pedidos) {
        expect([r.method(), r.url(), r.postData()]).toEqual(['GET', `${origem}/api/edital-fechado`, null]);
      }
      expect(sockets).toEqual([]);
    };

    await entrada(page).click();
    await umMinuto();
    await campo(page).fill(CAESB);
    await umMinuto();
    await botao(page, 'Montar a lista').click();
    await expect(resumo(page)).toHaveText(resumoCaesb(modo));
    await umMinuto();
    await nomeMateria(page).nth(1).fill('Saneamento');
    await peso(page, 'Saneamento').fill('10');
    await page.keyboard.press('Tab');
    await botao(page, 'Excluir Direito Civil').click();
    await botao(page, 'Desfazer').click();
    await expect(nomeMateria(page)).toHaveCount(3);
    await umMinuto();
    soABarra();
    expect(await app.ler()).toEqual(antes);

    const gravou = page.waitForRequest((r) => r.method() === 'PUT');
    await botao(page, 'Usar este edital').click();
    if (naEdicao(modo)) {
      await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
      await umMinuto();
      soABarra();
      expect(await app.ler()).toEqual(antes);
      await peso(page, 'Língua Portuguesa').fill('20');
      await peso(page, 'Direito Civil').fill('30');
      await botao(page, 'Salvar edital').click();
    }
    const put = await gravou;
    expect(put.url()).toBe(`${origem}/api/cadastro/edital`);
    const corpo = put.postDataJSON();
    expect(Object.keys(corpo).sort()).toEqual(['edital', 'modo']);
    expect(corpo.edital.map((m: any) => m.nome)).toEqual(['Língua Portuguesa', 'Saneamento', 'Direito Civil']);
    expect(put.postData()).not.toContain('Nas provas, serão avaliados');
    await expect.poll(() => nomes(app)).toEqual(['Língua Portuguesa', 'Saneamento', 'Direito Civil']);
    for (const r of pedidos) expect(new URL(r.url()).origin).toBe(origem);
    expect(sockets).toEqual([]);
  });

  test(`E08-REQ-11/15: cancelar com correções ou recarregar no meio não muda o cadastro (${modo})`, async ({ page, app }) => {
    await comEditalVazio(page, app, modo);
    const antes = await app.ler();
    await montar(page, CAESB);
    await nomeMateria(page).first().fill('Português');
    await peso(page, 'Português').fill('20');
    await page.keyboard.press('Tab');
    await botao(page, 'Cancelar').click();
    await dialogo(page, 'Cancelar a importação?').getByRole('button', { name: 'Cancelar importação' }).click();
    await expect(entrada(page)).toBeFocused();
    await expect(nomeMateria(page)).toHaveCount(0);
    expect(await app.ler()).toEqual(antes);

    await entrada(page).click();
    await expect(campo(page)).toHaveValue(CAESB);
    await botao(page, 'Montar a lista').click();
    await expect(resumo(page)).toHaveText(resumoCaesb(modo));
    await expect(nomeMateria(page).first()).toHaveValue('Língua Portuguesa');
    await botao(page, 'Excluir Direito Civil').click();
    await page.reload();
    await expect(titulo(page)).toHaveText(naEdicao(modo) ? 'Próximo bloco' : 'O que cai na sua prova?');
    expect(await app.ler()).toEqual(antes);
  });

  test(`E08-REQ-15/23: a barra de uma exclusão anterior volta ao cancelar e sai ao usar (${modo})`, async ({ page, app }) => {
    if (naEdicao(modo)) {
      await comEditalVazio(page, app, modo);
    } else {
      await app.put('edital', { modo: 'rascunho', edital: [{ nome: 'Direito Administrativo', peso: 5, faixaBase: false, assuntos: [] }] });
      await page.goto(app.url);
      await botao(page, 'Excluir Direito Administrativo').click();
    }
    const excluida = barra(page).filter({ hasText: '“Direito Administrativo” excluída' });
    await expect(excluida).toBeVisible();
    await entrada(page).click();
    await expect(barra(page)).toHaveCount(0);
    await botao(page, 'Cancelar').click();
    await expect(excluida).toBeVisible();
    await botao(page, 'Desfazer').click();
    await expect(nomeMateria(page)).toHaveValue('Direito Administrativo');
    if (!naEdicao(modo)) await expect.poll(() => nomes(app)).toEqual(['Direito Administrativo']);

    await botao(page, 'Excluir Direito Administrativo').click();
    await montar(page, TRES);
    await expect(barra(page)).toHaveCount(0);
    await usar(page);
    await expect(barra(page)).toHaveCount(1);
    await expect(barra(page)).toContainText('Edital importado: 3 matérias, 4 assuntos e 4 tópicos.');
    if (!naEdicao(modo)) await expect.poll(() => nomes(app)).toHaveLength(3);
    await botao(page, 'Desfazer').click();
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    await expect(nomeMateria(page)).toHaveCount(0);
    await expect(barra(page)).toHaveCount(0);
    await expect(entrada(page)).toBeVisible();
    if (!naEdicao(modo)) await expect.poll(() => nomes(app)).toEqual([]);
  });

  test(`E08-REQ-20: lista sem matéria com nome não é usada (${modo})`, async ({ page, app }) => {
    await comEditalVazio(page, app, modo);
    const antes = await app.ler();
    await montar(page, 'DIREITO CIVIL: Bens.');
    await botao(page, 'Excluir Direito Civil').click();
    const vazia = alerta(page).filter({ hasText: 'A lista está vazia. Adicione uma matéria ou volte ao texto.' });
    await expect(vazia).toHaveCount(0);
    await botao(page, 'Usar este edital').click();
    await expect(vazia).toBeVisible();
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    // Só uma matéria, com peso e sem nome: continua vazia.
    await materiaSemNome(page, '10');
    await botao(page, 'Usar este edital').click();
    await expect(nomeMateria(page)).toHaveCount(1);
    await expect(titulo(page)).toHaveText('Confira o edital');
    await expect(vazia).toBeVisible();
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    await expect(resumo(page)).toContainText('Encontrei 0 matérias, 0 assuntos e 0 tópicos.');
    expect(await app.ler()).toEqual(antes);
    // Com nome, o aviso sai.
    await nomeMateria(page).fill('Redação');
    await expect(vazia).toHaveCount(0);
  });

  test(`E08-REQ-26: em 375 px, um endereço de 80 caracteres não alarga a página (${modo})`, async ({ page, app }) => {
    const longo = `https://exemplo.org/${'a'.repeat(60)}`;
    expect(longo).toHaveLength(80);
    await page.setViewportSize({ width: 375, height: 800 });
    await comEditalVazio(page, app, modo);
    expect(await sobra(page)).toBe(0);
    await entrada(page).click();
    await campo(page).fill(`Leia ${longo}\nDIREITO CIVIL: Bens em ${longo}\nINFORMÁTICA: Redes.`);
    const caixa = (await campo(page).boundingBox())!;
    expect(caixa.width).toBeGreaterThan(330);
    expect(await campo(page).evaluate((e) => e.clientHeight / parseFloat(getComputedStyle(e).lineHeight))).toBeGreaterThanOrEqual(12);
    expect(await sobra(page)).toBe(0);
    await botao(page, 'Montar a lista').click();
    await page.getByText('Partes do texto que ficaram de fora (1)').click();
    await expect(page.locator('.fora li')).toHaveText([`Leia ${longo}`]);
    expect(await sobra(page)).toBe(0);
    // Também com o endereço no nome da matéria e na barra "Desfazer".
    await nomeMateria(page).nth(1).fill(longo);
    expect(await sobra(page)).toBe(0);
    await botao(page, `Excluir assunto Redes`).click();
    await botao(page, `Excluir ${longo}`).click();
    await expect(barra(page)).toContainText(longo);
    expect(await sobra(page)).toBe(0);
    await botao(page, 'Desfazer').click();
    await nomeMateria(page).nth(1).fill('Informática');
    await botao(page, 'Adicionar assunto').click();
    await page.keyboard.type(longo);
    await page.keyboard.press('Enter');
    await page.keyboard.type('Redes');
    await usar(page);
    expect(await sobra(page)).toBe(0);
    await peso(page, 'Direito Civil').fill('10');
    await peso(page, 'Informática').fill('10');
    if (naEdicao(modo)) {
      await botao(page, 'Salvar edital').click();
      await expect(page.getByText('Alterações salvas.')).toBeVisible();
    } else {
      await page.keyboard.press('Tab');
      await expect.poll(async () => (await app.ler()).edital.map((m: any) => m.peso)).toEqual([10, 10]);
      await app.put('prova', { modo: 'aba', data: dia(90) });
      await app.put('semana', {
        modo: 'aba',
        semana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 })),
        limites: Array(7).fill(60),
      });
      expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
    }
    await page.goto(app.url);
    await botao(page, 'Meu ciclo').click();
    await expect(page.locator('.blocos').first()).toContainText(longo);
    expect(await sobra(page)).toBe(0);
  });
}

test('E08-REQ-26: em 375 px, matéria de 80 caracteres sem espaço não alarga o edital nem "Meu ciclo"', async ({ page, app }) => {
  const longa = 'M'.repeat(80);
  await app.semear({ concluir: true });
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  await nomeMateria(page).first().fill(longa);
  await botao(page, 'Salvar edital').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  expect(await sobra(page)).toBe(0);
  await page.goto(app.url);
  await botao(page, 'Meu ciclo').click();
  await expect(page.locator('.blocos').first()).toContainText(longa);
  expect(await sobra(page)).toBe(0);
});

test('E08-REQ-05/27: as três recusas mantêm o texto, com o motivo ligado ao campo e o foco nele', async ({ page, app }) => {
  await page.goto(app.url);
  await entrada(page).click();
  const recusa = async (texto: string, motivo: string) => {
    await campo(page).fill(texto);
    await expect(campo(page)).toHaveAttribute('aria-invalid', 'false');
    await botao(page, 'Montar a lista').click();
    await expect(titulo(page)).toHaveText('Cole o texto do edital');
    await expect(alerta(page)).toHaveText(motivo);
    await expect(campo(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(campo(page)).toHaveAccessibleDescription(new RegExp(`^${motivo.replace(/[.()]/g, '\\$&')}`));
    await expect(campo(page)).toBeFocused();
    expect(await campo(page).inputValue()).toBe(texto);
  };
  const SEM_MATERIA =
    'Não encontrei nenhuma matéria neste texto. Cada matéria precisa começar em uma linha nova, em letras maiúsculas ou seguida de dois-pontos, como “LÍNGUA PORTUGUESA” ou “Língua Portuguesa:”. Ajuste o texto ou cole outro trecho.';
  await recusa('', 'Cole o texto antes de continuar.');
  await recusa('  \n\n \t', 'Cole o texto antes de continuar.');
  await recusa('O candidato deve chegar cedo.', SEM_MATERIA);
  const cheio = (n: number) => `DIREITO CIVIL: ${'Bens públicos. '.repeat(n / 15)}`.slice(0, n - 1).padEnd(n, '.');
  await recusa(cheio(300_001), 'O texto tem 300.001 caracteres, e o limite é 300.000. Cole só o conteúdo programático do seu cargo.');
  await campo(page).fill(cheio(300_000));
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText(/^Encontrei 1 matéria, \d+ assuntos? e \d+ tópicos?\./);
  await expect(alerta(page)).toHaveCount(0);
});

test('E08-REQ-10/12/13: a conferência do trecho da Caesb, e o resumo acompanha as correções; os avisos, não', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, CAESB);
  await expect(resumo(page)).toHaveText(RESUMO_CAESB);
  await expect(nomeMateria(page)).toHaveCount(3);
  expect(await nomesNaTela(page)).toEqual(['Língua Portuguesa', 'Legislação de Saneamento', 'Direito Civil']);
  const base = page.getByRole('checkbox', { name: 'Língua Portuguesa é da faixa base' });
  await expect(base).toBeChecked();
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(1);
  const avisoBase = page.getByText('Já marquei Base em Língua Portuguesa. Mude se quiser.', { exact: true });
  const avisoMesmoNome = page.getByText('Onde o edital não subdivide a matéria, cada assunto entrou também como tópico.', { exact: true });
  await expect(avisoBase).toBeVisible();
  await expect(avisoMesmoNome).toBeVisible();
  const falta = page.getByText(/^Falta o peso de/);
  await expect(falta).toHaveText('Falta o peso de 3 matérias. Dá para informar agora ou depois de usar este edital.');
  // Partes de fora: fechadas, e na ordem do texto.
  await expect(page.locator('.fora li')).toHaveCount(0);
  await page.getByText('Partes do texto que ficaram de fora (4)', { exact: true }).click();
  await expect(page.locator('.fora li')).toHaveText(FORA);

  // Renomear, excluir, desfazer e adicionar.
  await nomeMateria(page).first().fill('Português');
  await expect(resumo(page)).toHaveText(RESUMO_CAESB);
  await botao(page, 'Excluir Direito Civil').click();
  await expect(resumo(page)).toContainText('Encontrei 2 matérias, 8 assuntos e 16 tópicos.');
  await expect(falta).toContainText('Falta o peso de 2 matérias.');
  await expect(barra(page)).toHaveText(/“Direito Civil” excluída com 7 assuntos e 17 tópicos\./);
  await expect(botao(page, 'Desfazer')).toBeFocused();
  await botao(page, 'Desfazer').click();
  await expect(botao(page, 'Adicionar matéria')).toBeFocused();
  await expect(resumo(page)).toHaveText(RESUMO_CAESB);
  await nomeMateria(page).nth(2).click();
  await botao(page, 'Adicionar tópico').last().click();
  await expect(resumo(page)).toHaveText(RESUMO_CAESB); // sem nome ainda
  await page.keyboard.type('Contagem');
  await expect(resumo(page)).toContainText('Encontrei 3 matérias, 15 assuntos e 34 tópicos.');

  // Item sem nome não conta, nem o que há dentro dele.
  await materiaSemNome(page, '0');
  await botao(page, 'Adicionar assunto').click();
  await page.keyboard.type('Assunto perdido');
  await expect(resumo(page)).toContainText('Encontrei 3 matérias, 15 assuntos e 34 tópicos.');
  await expect(falta).toContainText('Falta o peso de 3 matérias.');
  for (const [m, v] of [['Português', '20'], ['Legislação de Saneamento', '0'], ['Direito Civil', '1,5']]) await peso(page, m).fill(v);
  await expect(falta).toHaveText('Falta o peso de 1 matéria. Dá para informar agora ou depois de usar este edital.');
  await peso(page, 'Legislação de Saneamento').fill('3');
  await expect(falta).toHaveCount(0);

  // Os avisos da montagem ficam, mesmo sem Base marcada e com outro nome.
  await page.getByRole('checkbox', { name: 'Português é da faixa base' }).uncheck();
  await expect(avisoBase).toBeVisible();
  await expect(avisoMesmoNome).toBeVisible();
});

test('E08-REQ-02/12: matérias numeradas em minúsculas, e um cabeçalho de duas linhas em três páginas, na conferência', async ({ page, app }) => {
  await page.goto(app.url);
  const cabecalho = ['Prefeitura de Paulínia', 'Secretaria de Gestão'];
  const paginas = ['Vírgula.', 'Regência.', 'Ponto.'].flatMap((item, i) => [...cabecalho, `${11 + i}`, item]);
  await montar(page, ['1. Língua Portuguesa: Crase.', ...paginas, '2. Informática: Redes. Dados.'].join('\n'));
  expect(await nomesNaTela(page)).toEqual(['Língua Portuguesa', 'Informática']);
  await expect(page.getByRole('checkbox', { name: 'Língua Portuguesa é da faixa base' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Informática é da faixa base' })).not.toBeChecked();
  await expect(resumo(page)).toContainText('Encontrei 2 matérias, 6 assuntos e 6 tópicos.');
  await page.getByText('Partes do texto que ficaram de fora (2)', { exact: true }).click();
  await expect(page.locator('.fora li')).toHaveText(cabecalho);
});

test('E08-REQ-10: avisos só quando valem, com os nomes em lista e os números no singular', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, 'LÍNGUA PORTUGUESA: 1 Crase. 1.1 Uso.\nPORTUGUÊS: 1 Vírgula. 1.1 Uso.\nRACIOCÍNIO LÓGICO: 1 Conjuntos. 1.1 União.');
  await expect(page.getByText('Já marquei Base em Língua Portuguesa, Português e Raciocínio Lógico. Mude se quiser.', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Onde o edital não subdivide/)).toHaveCount(0);
  await expect(page.getByText(/^Partes do texto/)).toHaveCount(0);
  await botao(page, 'Voltar ao texto').click();
  await campo(page).fill('REDAÇÃO: 1 Coesão. 1.1 Uso.');
  await botao(page, 'Montar a lista').click();
  await expect(resumo(page)).toHaveText('Encontrei 1 matéria, 1 assunto e 1 tópico. Confira e corrija o que for preciso.');
  await expect(page.getByText(/^Já marquei Base/)).toHaveCount(0);
});

for (const onde of ['conferência', 'tela do edital'] as const) {
  test(`E08-REQ-14: Enter no peso vai ao próximo vazio ou inválido abaixo; sem ele, a "Adicionar assunto" (${onde})`, async ({ page, app }) => {
    await page.goto(app.url);
    await montar(page, TRES);
    if (onde === 'tela do edital') await usar(page);
    await peso(page, 'Informática').fill('10');
    await peso(page, 'Direito Civil').click();
    await page.keyboard.type('5');
    await page.keyboard.press('Enter');
    await expect(peso(page, 'Redação')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(botao(page, 'Adicionar assunto')).toBeFocused();
    // Inválido também conta.
    await peso(page, 'Informática').fill('0');
    await peso(page, 'Direito Civil').press('Enter');
    await expect(peso(page, 'Informática')).toBeFocused();
    // Não volta para o de cima: vazio (Informática) e inválido (Direito Civil).
    await peso(page, 'Informática').fill('');
    await peso(page, 'Direito Civil').fill('0');
    await peso(page, 'Redação').fill('10');
    await page.keyboard.press('Enter');
    await expect(botao(page, 'Adicionar assunto')).toBeFocused();
  });
}

test('E08-REQ-16/27: sem correção, sai direto; com só um peso mudado, pergunta, e "Continuar conferindo" mantém', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, TRES);
  // Mudar e voltar atrás não é correção.
  await botao(page, 'Excluir Redação').click();
  await botao(page, 'Desfazer').click();
  await botao(page, 'Voltar ao texto').click();
  await expect(campo(page)).toBeFocused();
  await botao(page, 'Montar a lista').click();
  await botao(page, 'Cancelar').click();
  await expect(entrada(page)).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await entrada(page).click();
  await botao(page, 'Montar a lista').click();
  await peso(page, 'Direito Civil').fill('7');
  for (const [abre, nome, descarta] of [
    ['Cancelar', 'Cancelar a importação?', 'Cancelar importação'],
    ['Voltar ao texto', 'Voltar ao texto?', 'Voltar ao texto'],
  ]) {
    const d = dialogo(page, nome);
    const abrir = page.locator('main > .foot').getByRole('button', { name: abre, exact: true });
    await abrir.click();
    await expect(d).toContainText('As correções que você fez nesta lista serão descartadas.');
    await expect(d.getByRole('button')).toHaveText(['Continuar conferindo', descarta]);
    await expect(botao(d, 'Continuar conferindo')).toBeFocused();
    await botao(d, 'Continuar conferindo').click();
    await expect(d).toHaveCount(0);
    await expect(abrir).toBeFocused();
    await expect(peso(page, 'Direito Civil')).toHaveValue('7');
    // Esc é o mesmo que continuar, e o diálogo abre de novo depois dele.
    await abrir.click();
    await page.keyboard.press('Escape');
    await expect(d).toHaveCount(0);
    await expect(abrir).toBeFocused();
    await abrir.click();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(d).toHaveCount(0);
  }
  // Mudar só a Base também é correção.
  await peso(page, 'Direito Civil').fill('');
  await page.getByRole('checkbox', { name: 'Redação é da faixa base' }).check();
  await botao(page, 'Voltar ao texto').click();
  await botao(dialogo(page, 'Voltar ao texto?'), 'Voltar ao texto').click();
  await expect(campo(page)).toBeFocused();
  await expect(campo(page)).toHaveValue(TRES);
  expect(await nomes(app)).toEqual([]);
});

test('E08-REQ-16: voltar ao texto e montar de novo não traz a barra "Desfazer" da lista descartada', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, TRES);
  await botao(page, 'Excluir Redação').click();
  await expect(barra(page)).toHaveCount(1);
  await botao(page, 'Voltar ao texto').click();
  await botao(dialogo(page, 'Voltar ao texto?'), 'Voltar ao texto').click();
  await expect(campo(page)).toBeFocused();
  await expect(barra(page)).toHaveCount(0);
  await botao(page, 'Montar a lista').click();
  await expect(nomeMateria(page)).toHaveCount(3);
  await expect(barra(page)).toHaveCount(0);
});

test('E08-REQ-17: o clique na notificação não tira da importação com texto ou lista; fechada e sem mudança, tira', async ({ page, app }) => {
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
  const avisos = () => page.evaluate(() => (window as unknown as { avisos: unknown[] }).avisos.length);
  await expect.poll(avisos).toBe(1);
  const clicar = async () => {
    await page.evaluate(() => (window as unknown as { avisos: { onclick(): void }[] }).avisos[0].onclick());
    await page.waitForTimeout(250);
  };

  await botao(page, 'Editar cadastro').click();
  await botao(page, 'Excluir Língua Portuguesa').click();
  await botao(page, 'Excluir Direito Administrativo').click();
  await entrada(page).click();
  await campo(page).fill(TRES);
  await clicar();
  await expect(campo(page)).toHaveValue(TRES);
  await botao(page, 'Montar a lista').click();
  await clicar();
  await expect(titulo(page)).toHaveText('Confira o edital');
  await expect(nomeMateria(page)).toHaveCount(3);
  await botao(page, 'Cancelar').click();
  await botao(page, 'Descartar alterações').click();
  await clicar();
  await expect(titulo(page)).toHaveText('Bloco em andamento');
});

test('E08-REQ-13/18: no primeiro acesso, usar sem pesos grava a lista e leva ao primeiro peso; reabrir a mostra', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, CAESB);
  await usar(page);
  await expect(titulo(page)).toHaveText('O que cai na sua prova?');
  await expect(barra(page)).toContainText('Edital importado: 3 matérias, 15 assuntos e 33 tópicos.');
  await expect(peso(page, 'Língua Portuguesa')).toBeFocused();
  await expect(entrada(page)).toBeVisible();
  await expect.poll(() => nomes(app)).toEqual(['Língua Portuguesa', 'Legislação de Saneamento', 'Direito Civil']);
  const { edital } = await app.ler();
  expect(edital.map((m: any) => [m.peso, m.faixaBase, m.assuntos.length])).toEqual([
    [null, true, 6],
    [null, false, 2],
    [null, false, 7],
  ]);
  expect(edital[2].assuntos[0].topicos.map((t: any) => t.nome)[2]).toBe('Eficácia da lei no espaço');
  await page.goto(app.url);
  await expect(nomeMateria(page)).toHaveCount(3);

  // O campo ficou limpo: com o edital vazio de novo, a importação abre sem texto.
  for (const m of ['Língua Portuguesa', 'Legislação de Saneamento', 'Direito Civil']) await botao(page, `Excluir ${m}`).click();
  await montar(page, TRES);
  await peso(page, 'Direito Civil').fill('10');
  await usar(page);
  // A primeira sem peso válido.
  await expect(peso(page, 'Informática')).toBeFocused();
  await botao(page, 'Desfazer').click();
  await entrada(page).click();
  await expect(campo(page)).toHaveValue('');
});

test('E08-REQ-18/27: com todos os pesos, usar leva ao botão que segue, nos dois modos', async ({ page, app }) => {
  const comPesos = async () => {
    await montar(page, TRES);
    for (const m of ['Direito Civil', 'Informática', 'Redação']) await peso(page, m).fill('10');
    await usar(page);
  };
  await page.goto(app.url);
  await comPesos();
  await expect(botao(page, 'Continuar para data da prova')).toBeFocused();
  await expect.poll(async () => (await app.ler()).edital.map((m: any) => m.peso)).toEqual([10, 10, 10]);
  await comEditalVazio(page, app, 'edição');
  await comPesos();
  await expect(botao(page, 'Salvar edital')).toBeFocused();
});

test('E08-REQ-19: na edição, usar não grava; salvar sem peso lista as faltas; com pesos, grava e refaz o ciclo', async ({ page, app }) => {
  await comEditalVazio(page, app, 'edição');
  const antes = await app.ler();
  const blocos = consultar(app, 'SELECT * FROM bloco_planejado ORDER BY id');
  await montar(page, TRES);
  await usar(page);
  await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
  await expect(peso(page, 'Direito Civil')).toBeFocused();
  expect(await app.ler()).toEqual(antes);
  await botao(page, 'Salvar edital').click();
  await expect(page.locator('#faltas')).toBeFocused();
  await expect(page.locator('#faltas li')).toHaveCount(3);
  expect(await app.ler()).toEqual(antes);
  expect(consultar(app, 'SELECT * FROM bloco_planejado ORDER BY id')).toEqual(blocos);
  for (const m of ['Direito Civil', 'Informática', 'Redação']) await peso(page, m).fill('10');
  await botao(page, 'Salvar edital').click();
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  await expect(barra(page)).toHaveCount(0);
  expect(await nomes(app)).toEqual(['Direito Civil', 'Informática', 'Redação']);
  const ciclo = await (await fetch(`${app.url}/api/ciclo`)).json();
  expect(new Set(ciclo.blocos.map((b: any) => b.materia))).toEqual(new Set(['Direito Civil', 'Informática', 'Redação']));
});

test('E08-REQ-21: falha ao gravar no primeiro acesso: a lista fica, avisa e "Tentar de novo" grava', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, TRES);
  let parado = true;
  await page.route('**/api/**', (r) => (parado ? r.abort() : r.continue()));
  await usar(page);
  await expect(alerta(page)).toContainText('Não consegui salvar.');
  await expect(nomeMateria(page)).toHaveCount(3);
  expect(await nomes(app)).toEqual([]);
  parado = false;
  await botao(page, 'Tentar de novo').click();
  await expect(alerta(page)).toHaveCount(0);
  await expect.poll(() => nomes(app)).toEqual(['Direito Civil', 'Informática', 'Redação']);
});

test('E08-REQ-15: a falha de uma gravação de antes espera a volta da importação', async ({ page, app }) => {
  await app.put('edital', { modo: 'rascunho', edital: [{ nome: 'Direito', peso: 5, faixaBase: false, assuntos: [] }] });
  await page.goto(app.url);
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  await page.route('**/api/cadastro/edital', async (r) => {
    await espera;
    await r.abort();
  });
  await botao(page, 'Excluir Direito').click();
  await entrada(page).click();
  const falhou = page.waitForEvent('requestfailed');
  soltar();
  await falhou;
  await page.waitForTimeout(150);
  await expect(alerta(page)).toHaveCount(0);
  await botao(page, 'Cancelar').click();
  await expect(alerta(page)).toContainText('Não consegui salvar.');
});

test('E08-REQ-22: cadastro concluído em outra aba antes de usar: aviso que já existe, e o banco fica igual', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, TRES);
  await app.semear({ concluir: true });
  const antes = await app.ler();
  await usar(page);
  await expect(alerta(page)).toContainText('O cadastro foi concluído enquanto esta tela estava aberta.');
  expect(await app.ler()).toEqual(antes);
  await botao(page, 'Ir para a tela inicial').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
});

test('E08-REQ-23: desfazer devolve o edital vazio; a primeira mudança, e a troca de passo, tiram a barra', async ({ page, app }) => {
  await page.goto(app.url);
  await montar(page, TRES);
  await usar(page);
  await expect.poll(() => nomes(app)).toHaveLength(3);
  // Os ids que chegam do servidor e sair de um nome sem mudar nada não contam como mudança.
  await nomeMateria(page).first().click();
  await page.keyboard.press('Tab');
  await expect(peso(page, 'Direito Civil')).toBeFocused();
  await expect(barra(page)).toHaveCount(1);
  await botao(page, 'Desfazer').click();
  await expect(botao(page, 'Adicionar matéria')).toBeFocused();
  await expect(nomeMateria(page)).toHaveCount(0);
  await expect.poll(() => nomes(app)).toEqual([]);

  await montar(page, TRES);
  await usar(page);
  await page.keyboard.type('8');
  await expect(barra(page)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(peso(page, 'Direito Civil')).toHaveValue('8');
  await expect.poll(async () => (await app.ler()).edital.map((m: any) => m.peso)).toEqual([8, null, null]);
  // Voltar atrás não traz a barra de novo.
  await peso(page, 'Direito Civil').fill('');
  await expect(barra(page)).toHaveCount(0);

  for (const m of ['Direito Civil', 'Informática', 'Redação']) await botao(page, `Excluir ${m}`).click();
  await montar(page, TRES);
  await usar(page);
  await botao(page, 'Continuar para data da prova').click();
  await botao(page, 'Voltar').click();
  await expect(nomeMateria(page)).toHaveCount(3);
  await expect(barra(page)).toHaveCount(0);
});

test('E08-REQ-25: peso "0" e um clique de mouse em "Usar este edital" e em "Continuar para data da prova"', async ({ page, app }) => {
  // Numa coluna só, o motivo empurra o botão.
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto(app.url);
  await montar(page, TRES);
  await peso(page, 'Redação').focus();
  const antes = await topo(botao(page, 'Usar este edital'));
  await peso(page, 'Redação').fill('0');
  await page.keyboard.press('Tab');
  await expect(page.getByText('O peso precisa ser maior que zero.')).toBeVisible();
  expect(await topo(botao(page, 'Usar este edital'))).toBeGreaterThan(antes);
  await peso(page, 'Direito Civil').click();
  await page.keyboard.type('0');
  await clicarComMouse(page, botao(page, 'Usar este edital'));
  await expect(barra(page)).toContainText('Edital importado: 3 matérias');
  await expect(peso(page, 'Direito Civil')).toBeFocused();
  await peso(page, 'Informática').click();
  await page.keyboard.type('0');
  await clicarComMouse(page, botao(page, 'Continuar para data da prova'));
  await expect(titulo(page)).toHaveText('Quando é a prova?');
});

test('E08-REQ-25: peso "0" e um clique de mouse em "Salvar edital"; com Tab, o motivo aparece na hora', async ({ page, app }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  await peso(page, 'Direito Administrativo').focus();
  const antes = await topo(botao(page, 'Salvar edital'));
  await peso(page, 'Direito Administrativo').fill('0');
  await page.keyboard.press('Tab');
  await expect(page.getByText('O peso precisa ser maior que zero.')).toBeVisible();
  expect(await topo(botao(page, 'Salvar edital'))).toBeGreaterThan(antes);
  await peso(page, 'Direito Administrativo').fill('25');
  await peso(page, 'Língua Portuguesa').fill('0');
  await expect(page.getByText('O peso precisa ser maior que zero.')).toHaveCount(0);
  await clicarComMouse(page, botao(page, 'Salvar edital'));
  await expect(page.locator('#faltas')).toBeFocused();
  await botao(page, 'Descartar alterações').click();
  await expect(page.locator('#faltas')).toHaveCount(0);
  await peso(page, 'Língua Portuguesa').fill('0');
  await page.keyboard.press('Tab');
  await expect(peso(page, 'Língua Portuguesa')).toHaveAccessibleDescription('O peso precisa ser maior que zero.', { timeout: 300 });
  // Clicar fora, sem botão nenhum, também mostra o motivo depois do clique.
  await peso(page, 'Direito Administrativo').fill('0');
  await clicarComMouse(page, titulo(page));
  await expect(peso(page, 'Direito Administrativo')).toHaveAttribute('aria-invalid', 'true');
});

for (const fim of ['nenhum', 'pointercancel'] as const) {
  test(`E08-REQ-25: botão do mouse que desceu e não subiu (depois dele: ${fim}) não atrasa o motivo com Tab`, async ({ page, app }) => {
    await page.goto(app.url);
    await montar(page, TRES);
    const evento = (tipo: string) => peso(page, 'Direito Civil').dispatchEvent(tipo, { bubbles: true });
    await peso(page, 'Direito Civil').fill('0');
    await evento('pointerdown');
    if (fim === 'pointercancel') {
      // Sai do campo com o botão apertado: o motivo espera, e vem com o cancelamento, sem tecla nenhuma.
      await nomeMateria(page).first().focus();
      await page.waitForTimeout(150);
      await expect(peso(page, 'Direito Civil')).toHaveAttribute('aria-invalid', 'false');
      await evento('pointercancel');
      await expect(peso(page, 'Direito Civil')).toHaveAttribute('aria-invalid', 'true');
      await peso(page, 'Informática').fill('0');
      await page.keyboard.press('Tab');
      await expect(peso(page, 'Informática')).toHaveAttribute('aria-invalid', 'true', { timeout: 300 });
    } else {
      await page.keyboard.press('Tab');
      await expect(peso(page, 'Direito Civil')).toHaveAttribute('aria-invalid', 'true', { timeout: 300 });
    }
  });
}

// Item novo sem nome, deixado com um clique de mouse (D224). Numa coluna só, a linha que sai puxa os botões para cima.

const TELAS = ['conferência', 'tela do edital'] as const;
/** Abre a tela, com uma coluna, três matérias e uma nova sem nome, com o foco nela. */
async function comLinhaVazia(p: Page, app: App, onde: (typeof TELAS)[number], modo: Modo = 'primeiro acesso') {
  await p.setViewportSize({ width: 800, height: 900 });
  await comEditalVazio(p, app, modo);
  await montar(p, TRES);
  if (onde === 'tela do edital') await usar(p);
  await novaLinha(p);
}
async function novaLinha(p: Page) {
  const n = await nomeMateria(p).count();
  await botao(p, 'Adicionar matéria').click();
  await expect(nomeMateria(p)).toHaveCount(n + 1);
  await expect(nomeMateria(p).last()).toBeFocused();
}
const AS_TRES = ['Direito Civil', 'Informática', 'Redação'];

for (const modo of MODOS) {
  test(`E08-REQ-25: linha vazia e um clique em "Usar este edital": usa sem ela, e a barra fica (${modo})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, 'conferência', modo);
    await clicarComMouse(page, botao(page, 'Usar este edital'));
    await expect(barra(page)).toContainText('Edital importado: 3 matérias');
    expect(await nomesNaTela(page)).toEqual(AS_TRES);
    // Sair do campo chama a edição sem mudar nada: a barra continua.
    await expect(peso(page, 'Direito Civil')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.waitForTimeout(200);
    await expect(barra(page)).toContainText('Edital importado: 3 matérias');
    await botao(page, 'Desfazer').click();
    await expect(nomeMateria(page)).toHaveCount(0);
  });

  test(`E08-REQ-25: linha vazia e um clique em "Cancelar" ou "Voltar ao texto": sai direto, sem diálogo (${modo})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, 'conferência', modo);
    await clicarComMouse(page, botao(page, 'Voltar ao texto'));
    await expect(titulo(page)).toHaveText('Cole o texto do edital');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await botao(page, 'Montar a lista').click();
    await expect(titulo(page)).toHaveText('Confira o edital');
    expect(await nomesNaTela(page)).toEqual(AS_TRES);
    await novaLinha(page);
    await clicarComMouse(page, botao(page, 'Cancelar'));
    await expect(entrada(page)).toBeFocused();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
}

test('E08-REQ-20/25: a única matéria é a vazia e um clique em "Usar este edital": a lista está vazia', async ({ page, app }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto(app.url);
  await montar(page, 'INFORMÁTICA: Redes.');
  await botao(page, 'Excluir Informática').click();
  await novaLinha(page);
  await clicarComMouse(page, botao(page, 'Usar este edital'));
  await expect(alerta(page)).toHaveText('A lista está vazia. Adicione uma matéria ou volte ao texto.');
  await expect(botao(page, 'Adicionar matéria')).toBeFocused();
  await expect(nomeMateria(page)).toHaveCount(0);
});

for (const onde of TELAS) {
  test(`E08-REQ-25: linha vazia e um clique em "Adicionar matéria": uma linha nova só, com o foco (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const antes = await nomeMateria(page).last().getAttribute('id');
    await clicarComMouse(page, botao(page, 'Adicionar matéria'));
    await expect.poll(() => nomeMateria(page).last().getAttribute('id')).not.toBe(antes);
    await expect(nomeMateria(page)).toHaveCount(4);
    await expect(nomeMateria(page).last()).toBeFocused();
    await page.keyboard.type('Ética');
    await expect.poll(() => nomesNaTela(page)).toEqual([...AS_TRES, 'Ética']);
  });

  test(`E08-REQ-25: linha vazia e um clique no "×" dela ou no de outra (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    if (onde === 'tela do edital') await expect(barra(page)).toHaveCount(0); // a da importação saiu com a linha nova
    await clicarComMouse(page, botao(page, 'Excluir nova matéria'));
    await expect(nomeMateria(page)).toHaveCount(3);
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    await expect(barra(page)).toHaveCount(0);
    await novaLinha(page);
    await clicarComMouse(page, botao(page, 'Excluir Informática'));
    await expect(barra(page)).toContainText('“Informática” excluída com 1 assunto e 1 tópico.');
    expect(await nomesNaTela(page)).toEqual(['Direito Civil', 'Redação']);
    // "Desfazer" também conclui a retirada que espera.
    await novaLinha(page);
    await clicarComMouse(page, botao(page, 'Desfazer'));
    await expect.poll(() => nomesNaTela(page)).toEqual(AS_TRES);
    await expect(barra(page)).toHaveCount(0);
  });

  test(`E08-REQ-25: um clique em "Adicionar assunto" com a matéria sem nome: o assunto entra nela (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const assunto = page.getByRole('textbox', { name: 'Nome do assunto' });
    await clicarComMouse(page, botao(page, 'Adicionar assunto'));
    await expect(assunto).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Nova matéria' })).toBeVisible();
    await expect(assunto).toHaveCount(1);
    await expect(nomeMateria(page)).toHaveCount(4);
    // O assunto também fica vazio: saem os dois, depois do clique.
    await clicarComMouse(page, titulo(page));
    await expect.poll(() => nomesNaTela(page)).toEqual(AS_TRES);
    // Com o clique no nome da matéria sem nome, sai só o assunto.
    await novaLinha(page);
    await clicarComMouse(page, botao(page, 'Adicionar assunto'));
    await expect(assunto).toBeFocused();
    await clicarComMouse(page, nomeMateria(page).last());
    await expect(assunto).toHaveCount(0);
    await expect(nomeMateria(page)).toHaveCount(4);
    await expect(nomeMateria(page).last()).toBeFocused();
    // Enter no assunto vazio sobe um nível, e a matéria vazia não fica para trás.
    await clicarComMouse(page, botao(page, 'Adicionar assunto'));
    await expect(assunto).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    expect(await nomesNaTela(page)).toEqual(AS_TRES);
  });

  test(`E08-REQ-25: a linha vazia espera o clique; a que ganha nome antes de o botão subir fica; com Tab, fica até sair da linha, e aí sai na hora (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const c = (await titulo(page).boundingBox())!;
    await page.mouse.move(c.x + 5, c.y + 5);
    await page.mouse.down();
    await expect(nomeMateria(page).last()).not.toBeFocused();
    await page.waitForTimeout(150);
    await expect(nomeMateria(page)).toHaveCount(4);
    await page.mouse.up();
    await expect(nomeMateria(page)).toHaveCount(3);

    await novaLinha(page);
    await page.mouse.move(c.x + 5, c.y + 5);
    await page.mouse.down();
    await expect(nomeMateria(page).last()).not.toBeFocused();
    await nomeMateria(page).last().evaluate((e) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, 'Ética');
      e.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.mouse.up();
    await page.waitForTimeout(150);
    expect(await nomesNaTela(page)).toEqual([...AS_TRES, 'Ética']);
    // O nome que chegou depois de o foco sair também é gravado.
    if (onde === 'tela do edital') await expect.poll(() => nomes(app)).toEqual([...AS_TRES, 'Ética']);

    await novaLinha(page);
    await page.keyboard.press('Tab');
    await expect(peso(page, 'nova matéria')).toBeFocused();
    await page.waitForTimeout(150);
    await expect(nomeMateria(page)).toHaveCount(5);
    await nomeMateria(page).last().focus();
    await page.keyboard.press('Shift+Tab');
    await expect(nomeMateria(page)).toHaveCount(4, { timeout: 300 });
  });
}

for (const onde of TELAS) {
  test(`E08-REQ-25: Enter num tópico vazio, com matéria e assunto sem nome, deixa a matéria com um assunto novo (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const assunto = page.getByRole('textbox', { name: 'Nome do assunto' });
    const topico = page.getByRole('textbox', { name: /^Nome do tópico/ });
    await clicarComMouse(page, botao(page, 'Adicionar assunto'));
    await expect(assunto).toBeFocused();
    // Um clique com o assunto vazio à espera: o tópico entra nele.
    await clicarComMouse(page, botao(page, 'Adicionar tópico'));
    await expect(topico).toBeFocused();
    const antes = await assunto.getAttribute('id');
    await page.keyboard.press('Enter');
    await expect(topico).toHaveCount(0);
    await expect(assunto).toHaveCount(1);
    await expect(assunto).toBeFocused();
    expect(await assunto.getAttribute('id')).not.toBe(antes);
    await expect(nomeMateria(page)).toHaveCount(4);
  });

  test(`E08-REQ-25: "Desfazer" devolve o tópico ao assunto sem nome que esperava o clique (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const assunto = page.getByRole('textbox', { name: 'Nome do assunto' });
    await clicarComMouse(page, botao(page, 'Adicionar assunto'));
    await clicarComMouse(page, botao(page, 'Adicionar tópico'));
    await page.keyboard.type('Cores');
    await clicarComMouse(page, botao(page, 'Excluir tópico Cores'));
    await expect(barra(page)).toContainText('“Cores” excluído.');
    await assunto.click();
    await clicarComMouse(page, botao(page, 'Desfazer'));
    await expect(page.getByRole('textbox', { name: /^Nome do tópico/ })).toHaveValue('Cores');
    await expect(nomeMateria(page)).toHaveCount(4);
    await expect(barra(page)).toHaveCount(0);
  });
}

// A linha nova sem nome fica enquanto o foco estiver em qualquer controle dela (D233).

const caixaBase = (p: Page) => p.getByRole('checkbox', { name: 'Nova matéria é da faixa base' });
/** Espera o que um clique ou uma tecla ainda poderia tirar e confere que a linha continua ali. */
async function continua(p: Page, quantas: number) {
  await p.waitForTimeout(150);
  await expect(nomeMateria(p)).toHaveCount(quantas);
}

for (const onde of TELAS) {
  test(`E08-REQ-37: linha nova, um clique no peso, 10, e o nome depois: a linha fica com os dois (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    await clicarComMouse(page, peso(page, 'nova matéria'));
    await continua(page, 4);
    await expect(peso(page, 'nova matéria')).toBeFocused();
    await page.keyboard.type('10');
    await clicarComMouse(page, nomeMateria(page).last());
    await page.keyboard.type('Ética');
    await clicarComMouse(page, titulo(page));
    await continua(page, 4);
    expect(await nomesNaTela(page)).toEqual([...AS_TRES, 'Ética']);
    await expect(peso(page, 'Ética')).toHaveValue('10');
    if (onde === 'conferência') return;
    await expect.poll(async () => (await app.ler()).edital.map((m: any) => [m.nome, m.peso]).at(-1)).toEqual(['Ética', 10]);
  });

  test(`E08-REQ-37: um clique em Base mantém a linha; Base sozinha não a segura quando o foco sai (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    await clicarComMouse(page, caixaBase(page));
    await expect(caixaBase(page)).toBeChecked();
    await continua(page, 4);
    const c = (await titulo(page).boundingBox())!;
    await page.mouse.move(c.x + 5, c.y + 5);
    await page.mouse.down();
    await expect(caixaBase(page)).not.toBeFocused();
    await continua(page, 4);
    await page.mouse.up();
    await expect(nomeMateria(page)).toHaveCount(3);
    expect(await nomesNaTela(page)).toEqual(AS_TRES);
  });

  test(`E08-REQ-37: Tab por nome, peso, Base e "×" mantém a linha; o seguinte, e Shift+Tab a partir do nome, a tiram na hora (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    for (const alvo of [peso(page, 'nova matéria'), caixaBase(page), botao(page, 'Excluir nova matéria')]) {
      await page.keyboard.press('Tab');
      await expect(alvo).toBeFocused();
      await continua(page, 4);
    }
    await page.keyboard.press('Tab');
    await expect(nomeMateria(page)).toHaveCount(3, { timeout: 300 });
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();

    await novaLinha(page);
    await page.keyboard.press('Shift+Tab');
    await expect(nomeMateria(page)).toHaveCount(3, { timeout: 300 });

    // Enter no nome vazio leva ao peso, e "×" pelo teclado tira a linha sem "Desfazer".
    await novaLinha(page);
    await page.keyboard.press('Enter');
    await expect(peso(page, 'nova matéria')).toBeFocused();
    await continua(page, 4);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Excluir nova matéria')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(nomeMateria(page)).toHaveCount(3);
    await expect(botao(page, 'Adicionar matéria')).toBeFocused();
    await expect(barra(page)).toHaveCount(0);
  });

  test(`E08-REQ-37: assunto sem nome: Tab até "Adicionar tópico" e Enter põe o tópico nele; o tópico fica no "×" dele (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    const assunto = page.getByRole('textbox', { name: 'Nome do assunto' });
    const topico = page.getByRole('textbox', { name: /^Nome do tópico/ });
    await nomeMateria(page).first().focus();
    await expect(nomeMateria(page)).toHaveCount(3);
    const n = await assunto.count();
    await botao(page, 'Adicionar assunto').click();
    await expect(assunto).toHaveCount(n + 1);
    await expect(assunto.last()).toBeFocused();
    const id = await assunto.last().getAttribute('id');
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Excluir assunto sem nome')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Adicionar tópico').last()).toBeFocused();
    await page.waitForTimeout(150);
    await expect(assunto).toHaveCount(n + 1);
    const t = await topico.count();
    await page.keyboard.press('Enter');
    await expect(topico).toHaveCount(t + 1);
    await expect(topico.last()).toBeFocused();
    expect(await assunto.last().getAttribute('id')).toBe(id);
    await page.keyboard.press('Tab');
    await expect(botao(page, 'Excluir tópico sem nome')).toBeFocused();
    await page.waitForTimeout(150);
    await expect(topico).toHaveCount(t + 1);
    // Ao passar para "Adicionar tópico", sai só o tópico; ao sair também dali, o assunto.
    await page.keyboard.press('Tab');
    await expect(topico).toHaveCount(t, { timeout: 300 });
    await expect(botao(page, 'Adicionar tópico').last()).toBeFocused();
    await expect(assunto).toHaveCount(n + 1);
    await page.keyboard.press('Tab');
    await expect(assunto).toHaveCount(n, { timeout: 300 });
    await expect(botao(page, 'Adicionar assunto')).toBeFocused();
  });

  test(`E08-REQ-37: trocar de janela com o foco na linha vazia não a tira (${onde})`, async ({ page, app }) => {
    await comLinhaVazia(page, app, onde);
    for (const alvo of [nomeMateria(page).last(), peso(page, 'nova matéria'), caixaBase(page)]) {
      await alvo.focus();
      // O navegador de teste não perde o foco da janela: o evento é o que ele manda, sem destino e com o campo ainda ativo.
      await alvo.evaluate((e) => e.dispatchEvent(new FocusEvent('focusout', { bubbles: true })));
      await continua(page, 4);
      await expect(alvo).toBeFocused();
    }
    // Na volta, a linha ainda sai quando o foco a deixa.
    await nomeMateria(page).last().focus();
    await page.keyboard.press('Shift+Tab');
    await expect(nomeMateria(page)).toHaveCount(3, { timeout: 300 });
  });
}

test('E08-REQ-37: o nome que chega com o botão do mouse apertado sobre o peso da linha é gravado', async ({ page, app }) => {
  await comLinhaVazia(page, app, 'tela do edital');
  const c = (await peso(page, 'nova matéria').boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await expect(peso(page, 'nova matéria')).toBeFocused();
  await nomeMateria(page).last().evaluate((e) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, 'Ética');
    e.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.mouse.up();
  await continua(page, 4);
  await expect.poll(() => nomes(app)).toEqual([...AS_TRES, 'Ética']);
});

test('E08-REQ-25: linha vazia e um clique num item da lista de faltas: o foco vai à matéria escolhida', async ({ page, app }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  await materiaSemNome(page, '10');
  await peso(page, 'nova matéria').focus();
  await novaLinha(page);
  await page.keyboard.type('Redação');
  await botao(page, 'Salvar edital').click();
  await expect(page.locator('#faltas')).toBeFocused();
  await peso(page, 'nova matéria').fill('');
  await nomeMateria(page).nth(2).focus();
  await clicarComMouse(page, page.locator('#faltas').getByRole('button', { name: /Redação.*peso/ }));
  await expect(peso(page, 'Redação')).toBeFocused();
  await expect(nomeMateria(page)).toHaveCount(3);
});

test.describe('com toque', () => {
  test.use({ hasTouch: true });
  test('E08-REQ-25: linha vazia ou peso "0" e um toque só no botão', async ({ page, app }) => {
    const tocar = async (alvo: Locator) => {
      await alvo.scrollIntoViewIfNeeded();
      const c = (await alvo.boundingBox())!;
      await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 2);
    };
    await comLinhaVazia(page, app, 'conferência');
    const antes = await nomeMateria(page).last().getAttribute('id');
    await tocar(botao(page, 'Adicionar matéria'));
    await expect.poll(() => nomeMateria(page).last().getAttribute('id')).not.toBe(antes);
    await expect(nomeMateria(page)).toHaveCount(4);
    await expect(nomeMateria(page).last()).toBeFocused();
    await tocar(botao(page, 'Usar este edital'));
    await expect(barra(page)).toContainText('Edital importado: 3 matérias');
    expect(await nomesNaTela(page)).toEqual(AS_TRES);
    await peso(page, 'Informática').fill('0');
    await tocar(botao(page, 'Continuar para data da prova'));
    await expect(titulo(page)).toHaveText('Quando é a prova?');
  });
});

test('E08-REQ-25: linha vazia e um clique em "Continuar para data da prova"', async ({ page, app }) => {
  await comLinhaVazia(page, app, 'tela do edital');
  await clicarComMouse(page, botao(page, 'Continuar para data da prova'));
  await expect(titulo(page)).toHaveText('Quando é a prova?');
  await botao(page, 'Voltar').click();
  await expect.poll(() => nomesNaTela(page)).toEqual(AS_TRES);
});

test('E08-REQ-25: linha vazia e um clique em "Salvar edital", numa aba, em "Descartar alterações" e em "Voltar à tela inicial"', async ({ page, app }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await botao(page, 'Editar cadastro').click();
  const DUAS = ['Língua Portuguesa', 'Direito Administrativo'];
  await peso(page, 'Direito Administrativo').fill('30');
  await novaLinha(page);
  const [r] = await Promise.all([
    page.waitForRequest((q) => q.method() === 'PUT'),
    clicarComMouse(page, botao(page, 'Salvar edital')),
  ]);
  expect(r.postDataJSON().edital.map((m: any) => m.nome)).toEqual(DUAS);
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  await page.waitForTimeout(150);
  await expect(page.getByText('Alterações salvas.')).toBeVisible();
  expect(await nomesNaTela(page)).toEqual(DUAS);

  await novaLinha(page);
  await clicarComMouse(page, page.getByRole('tab', { name: /^Data da prova/ }));
  await expect(page.getByRole('tab', { name: /^Data da prova/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible(); // sem "(não salvo)"
  await page.getByRole('tab', { name: 'Edital', exact: true }).click();
  expect(await nomesNaTela(page)).toEqual(DUAS);

  await peso(page, 'Direito Administrativo').fill('40');
  await novaLinha(page);
  await clicarComMouse(page, botao(page, 'Descartar alterações'));
  await expect(peso(page, 'Direito Administrativo')).toHaveValue('30');
  expect(await nomesNaTela(page)).toEqual(DUAS);

  // Só a linha vazia não é alteração: sai sem perguntar.
  await novaLinha(page);
  await clicarComMouse(page, botao(page, 'Voltar à tela inicial'));
  await expect(botao(page, 'Editar cadastro')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('E08-REQ-04: sem rede nenhuma, dá para colar, montar, corrigir e usar; depois, o primeiro acesso segue até o ciclo', async ({ page, app }) => {
  await page.goto(app.url);
  await expect(entrada(page)).toBeVisible();
  await page.context().setOffline(true);
  await montar(page, CAESB);
  await nomeMateria(page).nth(1).fill('Saneamento');
  for (const [m, v] of [['Língua Portuguesa', '20'], ['Saneamento', '10'], ['Direito Civil', '30']]) await peso(page, m).fill(v);
  // O navegador simulado perde até o servidor local: a lista fica na tela e é gravada quando ele volta.
  await usar(page);
  await expect(nomeMateria(page)).toHaveCount(3);
  await page.context().setOffline(false);
  await botao(page, 'Tentar de novo').click();
  await expect.poll(() => nomes(app)).toEqual(['Língua Portuguesa', 'Saneamento', 'Direito Civil']);
  await botao(page, 'Continuar para data da prova').click();
  await page.locator('#data').fill(dia(90));
  await botao(page, 'Continuar para semana-tipo').click();
  await page.getByRole('radio', { name: 'Sono' }).check();
  await botao(page, 'Todos os dias').click();
  await page.locator('#f-inicio').fill('23:00');
  await page.locator('#f-fim').fill('07:00');
  await botao(page, 'Adicionar faixa').click();
  await preencherLimites(page, '1');
  await botao(page, 'Concluir cadastro').click();
  await expect(titulo(page)).toHaveText('Próximo bloco');
  await botao(page, 'Meu ciclo').click();
  await expect(page.locator('.blocos').first()).toContainText('Compreensão e interpretação de textos de gêneros variados');
});
