// E2E da história 1.2 (cadastro do primeiro acesso): linhas "Teste e2e" e "Teste negativo"
// da Verification, com o servidor de verdade e banco temporário.
import { expect, type Page } from '@playwright/test';
import { DatabaseSync } from 'node:sqlite';
import { br, consultar, dia, noBanco, preencherLimites, test, type App } from './app.ts';

const nomeMateria = (p: Page) => p.getByRole('textbox', { name: 'Nome da matéria' });
const passo = (p: Page, nome: string) => p.getByRole('navigation', { name: 'Passos do cadastro' }).getByRole('button', { name: nome });

/** Digita no campo focado e aperta Enter. */
async function digitarEnter(p: Page, texto: string) {
  await p.keyboard.type(texto);
  await p.keyboard.press('Enter');
}

test('E01-REQ-02: primeiro acesso abre no edital; Continuar segue a ordem; bolinhas levam a qualquer passo', async ({ page, app }) => {
  await page.goto(app.url);
  await expect(page.getByRole('heading', { name: 'O que cai na sua prova?' })).toBeVisible();
  await expect(passo(page, 'Edital')).toHaveAttribute('aria-current', 'step');
  await page.getByRole('button', { name: 'Continuar para data da prova' }).click();
  await expect(page.getByRole('heading', { name: 'Quando é a prova?' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar para semana-tipo' }).click();
  await expect(page.getByRole('heading', { name: 'Como é a sua semana?' })).toBeVisible();
  await expect(page.getByText('Nenhuma faixa ainda. Uma boa primeira: sono, todos os dias.')).toBeVisible();
  // Navegação livre, mesmo com falta.
  await passo(page, 'Edital').click();
  await expect(page.getByRole('heading', { name: 'O que cai na sua prova?' })).toBeVisible();
  await passo(page, 'Semana-tipo').click();
  await expect(page.getByRole('heading', { name: 'Como é a sua semana?' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await expect(page.getByRole('heading', { name: 'Quando é a prova?' })).toBeVisible();
});

test('E01-REQ-03/04/06: árvore pelo teclado, renomear, excluir assunto com tópicos e Desfazer sem confirmação', async ({ page, app }) => {
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Adicionar matéria' }).click();
  await digitarEnter(page, 'Língua Portuguesa'); // → peso
  await digitarEnter(page, '20'); // → Adicionar assunto
  await page.keyboard.press('Enter'); // cria o assunto
  await digitarEnter(page, 'Sintaxe'); // assunto novo com nome → primeiro tópico
  await digitarEnter(page, 'Concordância'); // → próximo tópico
  await digitarEnter(page, 'Regência');
  await page.keyboard.press('Enter'); // tópico vazio → sobe: cria assunto
  await digitarEnter(page, 'Interpretação');
  await digitarEnter(page, 'Textos');
  await page.keyboard.press('Enter'); // tópico vazio → assunto
  await page.keyboard.press('Enter'); // assunto vazio → foco em Adicionar matéria
  await expect(page.getByRole('button', { name: 'Adicionar matéria' })).toBeFocused();
  await page.keyboard.press('Enter');
  await digitarEnter(page, 'Raciocínio Lógico');
  await digitarEnter(page, '10');

  // Faixa base nas duas.
  await page.getByRole('checkbox', { name: 'Língua Portuguesa é da faixa base' }).check();
  await page.getByRole('checkbox', { name: 'Raciocínio Lógico é da faixa base' }).check();
  await expect(page.locator('.share')).toHaveText(['67%', '33%']);

  // Renomear um tópico.
  await nomeMateria(page).first().focus();
  await page.getByRole('textbox', { name: 'Nome do tópico de Sintaxe' }).first().fill('Concordância verbal');
  await page.getByRole('textbox', { name: 'Nome do tópico de Sintaxe' }).first().press('Tab');
  // Apagar o nome inteiro devolve o anterior.
  const interp = page.getByRole('textbox', { name: 'Nome do assunto' }).nth(1);
  await interp.fill('');
  await interp.press('Tab');
  await expect(interp).toHaveValue('Interpretação');

  await expect
    .poll(async () => {
      const c = await app.ler();
      return c.edital.map((m: any) => [m.nome, m.peso, m.faixaBase, m.assuntos.map((a: any) => [a.nome, a.topicos.map((t: any) => t.nome)])]);
    })
    .toEqual([
      ['Língua Portuguesa', 20, true, [['Sintaxe', ['Concordância verbal', 'Regência']], ['Interpretação', ['Textos']]]],
      ['Raciocínio Lógico', 10, true, []],
    ]);
  const idsAntes = (await app.ler()).edital[0].assuntos[0];

  // Excluir assunto: sem confirmação, com Desfazer.
  let dialogo = false;
  page.on('dialog', () => (dialogo = true));
  await page.getByRole('button', { name: 'Excluir assunto Sintaxe' }).click();
  await expect(page.getByRole('status').filter({ hasText: '“Sintaxe” excluído com 2 tópicos.' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Nome do tópico de Sintaxe' })).toHaveCount(0);
  await expect.poll(async () => (await app.ler()).edital[0].assuntos.map((a: any) => a.nome)).toEqual(['Interpretação']);

  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('textbox', { name: 'Nome do tópico de Sintaxe' })).toHaveCount(2);
  await expect.poll(async () => (await app.ler()).edital[0].assuntos[0]).toEqual(idsAntes);
  expect(dialogo).toBe(false);

  // Exclui de novo e deixa excluído; a barra fica até trocar de passo.
  await page.getByRole('button', { name: 'Excluir assunto Sintaxe' }).click();
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible();
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible();
  await passo(page, 'Data da prova').click();
  await passo(page, 'Edital').click();
  await expect(page.getByRole('button', { name: 'Desfazer' })).toHaveCount(0);
  await expect
    .poll(async () => (await app.ler()).edital[0].assuntos.map((a: any) => [a.nome, a.topicos.length]))
    .toEqual([['Interpretação', 1]]);
});

test('E01-REQ-05: peso vazio, 0, −1 e texto recusados com motivo; o último válido continua salvo', async ({ page, app }) => {
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Adicionar matéria' }).click();
  await digitarEnter(page, 'Direito');
  await page.keyboard.type('12');
  await page.keyboard.press('Tab');
  await expect.poll(async () => (await app.ler()).edital[0]?.peso).toBe(12);

  const peso = page.getByRole('textbox', { name: 'Peso de Direito' });
  const casos: [string, string][] = [
    ['', 'Informe o peso. Copie do edital o número de questões ou de pontos da matéria.'],
    ['0', 'O peso precisa ser maior que zero.'],
    ['-1', 'O peso precisa ser maior que zero.'],
    ['abc', 'O peso precisa ser um número, como 20 ou 1,5.'],
  ];
  for (const [v, msg] of casos) {
    await peso.fill(v);
    await peso.press('Tab');
    await expect(peso).toHaveAttribute('aria-invalid', 'true');
    await expect(peso).toHaveAccessibleDescription(msg);
    await expect(peso).toHaveValue(v); // mantém o digitado
  }
  expect((await app.ler()).edital[0].peso).toBe(12);
  await peso.fill('1,5');
  await peso.press('Tab');
  await expect(peso).toHaveAttribute('aria-invalid', 'false');
  await expect.poll(async () => (await app.ler()).edital[0].peso).toBe(1.5);
});

test('E01-REQ-07/08: hoje aceito com data por extenso; ontem recusado; a última válida continua', async ({ page, app }) => {
  await page.goto(app.url);
  await passo(page, 'Data da prova').click();
  const data = page.locator('#data');
  await data.fill(dia(0));
  await data.blur();
  await expect(page.locator('#falta')).toHaveText(/: é hoje$/);
  await expect.poll(async () => (await app.ler()).prova).toBe(dia(0));

  await data.fill(dia(-1));
  await data.blur();
  await expect(page.locator('#e-data')).toHaveText(
    `Essa data já passou (${br(dia(-1))}). Informe a data de hoje ou uma data futura.`,
  );
  await expect(data).toHaveAttribute('aria-invalid', 'true');
  await page.waitForTimeout(200);
  expect((await app.ler()).prova).toBe(dia(0));

  await data.fill(dia(10));
  await data.blur();
  await expect(page.locator('#falta')).toHaveText(/: faltam 10 dias$/);
  await expect.poll(async () => (await app.ler()).prova).toBe(dia(10));
});

async function adicionarFaixa(page: Page, tipo: string, dias: string[], de: string, ate: string) {
  await page.getByRole('radio', { name: tipo }).check();
  for (const d of dias) await page.getByRole('checkbox', { name: d, exact: true }).check();
  await page.locator('#f-inicio').fill(de);
  await page.locator('#f-fim').fill(ate);
  await page.getByRole('button', { name: /^(Adicionar|Alterar) faixa$/ }).click();
}

test('E01-REQ-09/10: madrugada em dois pedaços; sobreposição apontada nas duas faixas e nada gravado; encostar passa', async ({
  page,
  app,
}) => {
  await page.goto(app.url);
  await passo(page, 'Semana-tipo').click();

  // Sono de domingo 23:00–07:00: aviso de dia seguinte e dois pedaços.
  await page.getByRole('radio', { name: 'Sono' }).check();
  await page.getByRole('checkbox', { name: 'domingo' }).check();
  await page.locator('#f-inicio').fill('23:00');
  await page.locator('#f-fim').fill('07:00');
  await expect(page.locator('#vira')).toHaveText('Termina às 07:00 do dia seguinte.');
  await page.getByRole('button', { name: 'Adicionar faixa' }).click();
  await expect(page.getByRole('button', { name: 'Sono de domingo, 23:00–07:00. Alterar' })).toHaveCount(2);
  // Formulário limpo, com o mesmo tipo.
  await expect(page.locator('#f-inicio')).toHaveValue('');
  await expect(page.getByRole('radio', { name: 'Sono' })).toBeChecked();
  await expect.poll(async () => (await app.ler()).semana.length).toBe(1);

  // Início igual ao fim.
  await adicionarFaixa(page, 'Trabalho', ['segunda'], '08:00', '08:00');
  await expect(page.locator('#erros-faixa')).toHaveText('O início e o fim são iguais. Mude um dos dois.');

  // Trabalho de segunda 06:00 bate com o sono de domingo (madrugada).
  await page.locator('#f-inicio').fill('06:00');
  await page.locator('#f-fim').fill('15:00');
  await page.getByRole('button', { name: 'Adicionar faixa' }).click();
  await expect(page.locator('#erros-faixa')).toContainText(
    'Trabalho de segunda, 06:00–15:00 bate com Sono de domingo, 23:00–07:00.',
  );
  await expect(page.locator('#erros-faixa')).toContainText('A faixa não foi salva. Mude o horário de uma das duas.');
  await expect(page.locator('.band.bad')).toHaveCount(2); // os dois pedaços do sono
  await expect(page.locator('.band.ghost')).toHaveCount(1);
  await page.getByRole('button', { name: 'Cancelar' }).click();

  // Trabalho seg 08–17 passa (07:00 só encosta no fim do sono).
  await adicionarFaixa(page, 'Trabalho', ['segunda'], '08:00', '17:00');
  await expect(page.getByRole('button', { name: 'Trabalho de segunda, 08:00–17:00. Alterar' })).toBeVisible();
  await expect.poll(async () => (await app.ler()).semana.length).toBe(2);

  // Curso seg 16–19 e ter 16–19: conflito na segunda, nenhum dia gravado.
  await adicionarFaixa(page, 'Curso', ['segunda', 'terça'], '16:00', '19:00');
  await expect(page.locator('#erros-faixa')).toContainText(
    'Curso de segunda, 16:00–19:00 bate com Trabalho de segunda, 08:00–17:00.',
  );
  await expect(page.locator('#erros-faixa')).toContainText(
    'Nenhum dos dias foi salvo. Mude o horário ou tire os dias em conflito.',
  );
  await expect(page.getByRole('button', { name: 'Trabalho de segunda, 08:00–17:00 (em conflito). Alterar' })).toHaveClass(/bad/);
  await expect(page.getByRole('button', { name: /^Curso/ })).toHaveCount(0);
  await page.waitForTimeout(200);
  expect((await app.ler()).semana.length).toBe(2);

  // Corrigido no próprio formulário: 17:00 encosta e passa.
  await page.locator('#f-inicio').fill('17:00');
  await page.getByRole('button', { name: 'Adicionar faixa' }).click();
  await expect(page.getByRole('button', { name: /^Curso de (segunda|terça), 17:00–19:00\. Alterar$/ })).toHaveCount(2);
  await expect.poll(async () => (await app.ler()).semana.length).toBe(4);
  // Horas livres da segunda: 24 h − 7 h de sono − 9 h de trabalho − 2 h de curso.
  await expect(page.getByTestId('livre-1')).toHaveText('6 h livres');
});

test('E01-REQ-11: conclusão bloqueada com a lista de faltas, foco nela, e cada falta leva ao campo', async ({ page, app }) => {
  await app.put('edital', {
    modo: 'rascunho',
    edital: [
      { nome: 'Língua Portuguesa', peso: 20, faixaBase: true, assuntos: [{ nome: 'Sintaxe', topicos: [{ nome: 'Crase' }] }] },
      { nome: 'Raciocínio Lógico', peso: null, faixaBase: true, assuntos: [] },
    ],
  });
  await app.put('prova', { modo: 'rascunho', data: dia(30) });
  // Sono só de segunda a sexta, 00:00–07:00.
  await app.put('semana', {
    modo: 'rascunho',
    semana: [1, 2, 3, 4, 5].map((d) => ({ tipo: 'sono', dia: d, inicio: 0, fim: 420 })),
    limites: Array(7).fill(60),
  });
  await page.goto(app.url);
  await expect(page.getByRole('heading', { name: 'O que cai na sua prova?' })).toBeVisible();
  await passo(page, 'Semana-tipo').click();
  await expect(page.locator('.note')).toHaveText('Falta o sono em: sábado, domingo.');
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();

  const lista = page.locator('#faltas');
  await expect(lista).toBeFocused();
  await expect(lista.getByRole('heading')).toHaveText('Falta isto para concluir');
  await expect(lista.getByRole('listitem')).toHaveText([
    'Raciocínio Lógico: falta o peso.',
    'Raciocínio Lógico: falta pelo menos um tópico.',
    'Falta o sono em: sábado, domingo.',
  ]);
  expect((await app.ler()).concluido).toBe(false);

  // Falta de sono: abre o formulário com Sono e os dias que faltam.
  await lista.getByRole('button', { name: 'Falta o sono em: sábado, domingo.' }).click();
  await expect(page.locator('#f-inicio')).toBeFocused();
  await expect(page.getByRole('radio', { name: 'Sono' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'sábado' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'domingo' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'segunda' })).not.toBeChecked();

  // Falta de peso: leva ao campo de peso da matéria.
  await lista.getByRole('button', { name: 'Raciocínio Lógico: falta o peso.' }).click();
  await expect(page.getByRole('textbox', { name: 'Peso de Raciocínio Lógico' })).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Peso de Raciocínio Lógico' })).toHaveAccessibleDescription(
    'Informe o peso. Copie do edital o número de questões ou de pontos da matéria.',
  );
  // Falta de tópico: seleciona a matéria e leva a "Adicionar assunto".
  await lista.getByRole('button', { name: 'Raciocínio Lógico: falta pelo menos um tópico.' }).click();
  await expect(page.getByRole('button', { name: 'Adicionar assunto' })).toBeFocused();
  await expect(page.locator('.tree h2')).toHaveText('Raciocínio Lógico');
});

test('E01-REQ-12/13: cadastro completo pela tela conclui na tela inicial; reaberto, continua na tela inicial', async ({
  page,
  app,
}) => {
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Adicionar matéria' }).click();
  await digitarEnter(page, 'Língua Portuguesa');
  await digitarEnter(page, '20');
  await page.keyboard.press('Enter');
  await digitarEnter(page, 'Interpretação de textos');
  await page.getByRole('textbox', { name: 'Nome do tópico de Interpretação de textos' }).press('Escape');
  // "O edital não subdivide": o assunto vira tópico.
  await page.getByRole('textbox', { name: 'Nome do tópico de Interpretação de textos' }).fill('');
  await page.getByRole('button', { name: 'Adicionar assunto' }).focus();
  await page.getByRole('button', { name: 'O edital não subdivide: usar o assunto como tópico' }).click();
  await expect(page.getByRole('textbox', { name: 'Nome do tópico de Interpretação de textos' })).toHaveValue(
    'Interpretação de textos',
  );
  await expect(passo(page, 'Edital')).toHaveClass(/ok/);

  await page.getByRole('button', { name: 'Continuar para data da prova' }).click();
  await page.locator('#data').fill(dia(160));
  await page.getByRole('button', { name: 'Continuar para semana-tipo' }).click();
  await expect(passo(page, 'Data da prova')).toHaveClass(/ok/);

  await page.getByRole('radio', { name: 'Sono' }).check();
  await page.getByRole('button', { name: 'Todos os dias' }).click();
  await page.locator('#f-inicio').fill('23:00');
  await page.locator('#f-fim').fill('07:00');
  await page.getByRole('button', { name: 'Adicionar faixa' }).click();
  await page.getByRole('radio', { name: 'Trabalho' }).check();
  await page.getByRole('button', { name: 'Segunda a sexta' }).click();
  await page.locator('#f-inicio').fill('08:00');
  await page.locator('#f-fim').fill('17:00');
  await preencherLimites(page, '1h30');
  // Concluir tenta gravar a faixa que está no formulário primeiro.
  await page.getByRole('button', { name: 'Concluir cadastro' }).click();

  await expect(page.getByRole('heading', { name: 'Próximo bloco' })).toBeVisible();
  const c = await app.ler();
  expect(c.concluido).toBe(true);
  expect(c.semana.filter((f: any) => f.tipo === 'trabalho').length).toBe(5);
  expect(c.edital[0].assuntos[0].topicos.map((t: any) => t.nome)).toEqual(['Interpretação de textos']);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Próximo bloco' })).toBeVisible();
  await app.reiniciar();
  await page.goto(app.url);
  await expect(page.getByRole('heading', { name: 'Próximo bloco' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Editar cadastro' })).toBeVisible();
});

test('E01-REQ-13: metade do edital digitada, navegador fechado e reaberto: passo 1 com o que foi digitado', async ({
  browser,
  app,
}) => {
  const ctx1 = await browser.newContext();
  const p1 = await ctx1.newPage();
  await p1.goto(app.url);
  await p1.getByRole('button', { name: 'Adicionar matéria' }).click();
  await digitarEnter(p1, 'Direito Constitucional');
  await digitarEnter(p1, '15');
  await p1.keyboard.press('Enter');
  await digitarEnter(p1, 'Direitos fundamentais');
  await p1.keyboard.type('Remédios constitucionais');
  // Sai do campo e fecha logo em seguida: o valor não se perde.
  await p1.keyboard.press('Tab');
  await ctx1.close();

  await expect
    .poll(async () => (await app.ler()).edital[0]?.assuntos[0]?.topicos.map((t: any) => t.nome))
    .toEqual(['Remédios constitucionais']);
  await app.reiniciar();

  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto(app.url);
  await expect(p2.getByRole('heading', { name: 'O que cai na sua prova?' })).toBeVisible();
  await expect(nomeMateria(p2)).toHaveValue('Direito Constitucional');
  await expect(p2.getByRole('textbox', { name: 'Peso de Direito Constitucional' })).toHaveValue('15');
  await expect(p2.getByRole('textbox', { name: 'Nome do assunto' })).toHaveValue('Direitos fundamentais');
  await expect(p2.getByRole('textbox', { name: 'Nome do tópico de Direitos fundamentais' })).toHaveValue(
    'Remédios constitucionais',
  );
  await ctx2.close();
});

test('E01-REQ-14: na edição, peso 0 e data de ontem recusados; valores válidos salvos; "Alterações salvas."', async ({
  page,
  app,
}) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Seu cadastro' })).toBeVisible();

  const peso = page.getByRole('textbox', { name: 'Peso de Direito Administrativo' });
  await peso.fill('0');
  await peso.press('Tab');
  await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
  // Na edição nada é gravado antes de Salvar.
  await page.waitForTimeout(200);
  expect((await app.ler()).edital[1].peso).toBe(25);
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  const lista = page.locator('#faltas');
  await expect(lista).toBeFocused();
  await expect(lista.getByRole('heading')).toHaveText('Corrija antes de salvar');
  await expect(lista.getByRole('listitem')).toHaveText(['Direito Administrativo: o peso informado não é válido.']);
  expect((await app.ler()).edital[1].peso).toBe(25);

  await peso.fill('30');
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Edital', exact: true })).toBeVisible();
  expect((await app.ler()).edital[1].peso).toBe(30);

  await page.getByRole('tab', { name: 'Data da prova' }).click();
  const data = page.locator('#data');
  await data.fill(dia(-1));
  await data.blur();
  await page.getByRole('button', { name: 'Salvar data da prova' }).click();
  await expect(page.locator('#faltas').getByRole('listitem')).toHaveText(['Data da prova: a data informada já passou.']);
  await expect(page.locator('#e-data')).toHaveText(`Essa data já passou (${br(dia(-1))}). Informe a data de hoje ou uma data futura.`);
  expect((await app.ler()).prova).toBe(dia(90));

  // Descartar volta ao último valor salvo.
  await page.getByRole('button', { name: 'Descartar alterações' }).click();
  await expect(data).toHaveValue(dia(90));
  await expect(page.getByRole('tab', { name: 'Data da prova', exact: true })).toBeVisible();

  // Semana: sono faltando bloqueia o salvar da aba.
  await page.getByRole('tab', { name: 'Semana-tipo' }).click();
  // Sem o sono de sexta e o de sábado, o sábado fica sem sono (o de sexta cobria a madrugada).
  for (const d of ['sexta', 'sábado']) {
    await page.getByRole('button', { name: `Sono de ${d}, 23:00–07:00. Alterar` }).first().click();
    await page.getByRole('button', { name: 'Excluir faixa' }).click();
  }
  await expect(page.locator('.note')).toHaveText('Falta o sono em: sábado.');
  await page.getByRole('button', { name: 'Salvar semana-tipo' }).click();
  await expect(page.locator('#faltas').getByRole('listitem')).toHaveText(['Falta o sono em: sábado.']);
  expect((await app.ler()).semana.length).toBe(7);
});

test('E01-REQ-14: sair com aba alterada pergunta antes; "Continuar editando" mantém; aba Data intocada', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  const nome = nomeMateria(page).first();
  await nome.fill('Português');
  await nome.press('Tab');
  await expect(page.getByRole('tab', { name: 'Edital (não salvo)' })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Data da prova', exact: true })).toBeVisible();

  // Trocar de aba mantém a alteração pendente.
  await page.getByRole('tab', { name: 'Data da prova' }).click();
  await page.getByRole('tab', { name: 'Edital (não salvo)' }).click();
  await expect(nomeMateria(page).first()).toHaveValue('Português');

  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sair sem salvar?' });
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: 'Continuar editando' }).click();
  await expect(dlg).toBeHidden();
  await expect(nomeMateria(page).first()).toHaveValue('Português');

  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await dlg.getByRole('button', { name: 'Sair sem salvar' }).click();
  await expect(page.getByRole('heading', { name: 'Próximo bloco' })).toBeVisible();
  const c = await app.ler();
  expect(c.edital[0].nome).toBe('Língua Portuguesa');
  expect(c.prova).toBe(dia(90));
  // Reabrir a edição mostra o que está salvo.
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(nomeMateria(page).first()).toHaveValue('Língua Portuguesa');
});

test('data salva que venceu: abre a tela inicial e a aba Data da prova mostra a recusa', async ({ page, app }) => {
  await app.semear({ concluir: true });
  await app.reiniciar(() => {
    const db = new DatabaseSync(app.dbPath);
    db.prepare('UPDATE prova SET data = ? WHERE id = 1').run(dia(-3));
    db.close();
  });
  await page.goto(app.url);
  await expect(page.getByRole('heading', { name: 'Próximo bloco' })).toBeVisible();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await page.getByRole('tab', { name: 'Data da prova' }).click();
  await expect(page.locator('#e-data')).toHaveText(`Essa data já passou (${br(dia(-3))}). Informe a data de hoje ou uma data futura.`);
});

test('falha ao salvar no primeiro acesso: mantém o digitado, avisa e "Tentar de novo" grava', async ({ page, app }) => {
  await page.goto(app.url);
  let falhar = true;
  await page.route('**/api/cadastro/edital', (r) => (falhar ? r.abort() : r.continue()));
  await page.getByRole('button', { name: 'Adicionar matéria' }).click();
  await page.keyboard.type('Informática');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('alert').filter({ hasText: 'Não consegui salvar.' })).toBeVisible();
  await expect(nomeMateria(page)).toHaveValue('Informática');
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Não consegui salvar.' })).toHaveCount(0);
  await expect.poll(async () => (await app.ler()).edital.map((m: any) => m.nome)).toEqual(['Informática']);
});

test('falha ao abrir: mensagem e "Tentar de novo", nunca o passo 1 vazio', async ({ page, app }) => {
  let falhar = true;
  await page.route('**/api/cadastro', (r) => (falhar ? r.abort() : r.continue()));
  await page.goto(app.url);
  await expect(page.getByRole('heading', { name: 'Não consegui abrir seu cadastro' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O que cai na sua prova?' })).toHaveCount(0);
  falhar = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByRole('heading', { name: 'O que cai na sua prova?' })).toBeVisible();
});

// História 4.1: excluir do edital sem perder registros ----------------------

const registrosDe = (app: App) => consultar(app, 'SELECT * FROM registro_bloco ORDER BY id');
const retirados = (app: App) => consultar(app, 'SELECT id FROM assunto WHERE retirado_em IS NOT NULL').map((a) => a.id);
const assuntosDe = async (app: App) => (await app.ler()).edital[0].assuntos;

/** Cadastro concluído com Sintaxe e Crase em Língua Portuguesa, e dois registros em Sintaxe. */
async function comRegistros(app: App) {
  await app.semear();
  const { edital } = await app.ler();
  edital[0].assuntos.push({ nome: 'Crase', topicos: [{ nome: 'Casos' }] });
  await app.put('edital', { modo: 'aba', edital });
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  await noBanco(
    app,
    ['2026-12-20', '2026-12-21']
      .map(
        (d) => `INSERT INTO registro_bloco (assunto_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
                  SELECT id, 'questoes', 'ativo', '${d}T08:00:00', 27, 12, 9 FROM assunto WHERE nome = 'Sintaxe';`,
      )
      .join('\n'),
  );
  const registros = registrosDe(app);
  expect(registros).toHaveLength(2);
  return { registros, sintaxe: (await assuntosDe(app))[0] };
}
const abrirEdicao = async (page: Page, app: App) => {
  await page.goto(app.url);
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Seu cadastro' })).toBeVisible();
};
const excluirSintaxe = async (page: Page) => {
  await page.getByRole('button', { name: 'Excluir assunto Sintaxe' }).click();
  await expect(page.getByRole('status').filter({ hasText: '“Sintaxe” excluído com 2 tópicos.' })).toBeVisible();
};
const salvarEdital = async (page: Page) => {
  await page.getByRole('button', { name: 'Salvar edital' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Alterações salvas.' })).toBeVisible();
};

test('E04-REQ-27/28: excluir assunto com registros salva; ele some do edital, de "Meu ciclo" e da tela inicial', async ({ page, app }) => {
  const { registros, sintaxe } = await comRegistros(app);
  await page.goto(app.url);
  await expect(page.locator('.proximo')).toContainText('Sintaxe');

  await abrirEdicao(page, app);
  await excluirSintaxe(page);
  await salvarEdital(page);
  const nomes = page.getByRole('textbox', { name: 'Nome do assunto' });
  await expect(nomes).toHaveCount(1);
  await expect(nomes).toHaveValue('Crase');

  await page.getByRole('button', { name: 'Voltar à tela inicial' }).click();
  await expect(page.locator('.proximo')).toContainText('Crase');
  await expect(page.locator('main')).not.toContainText(/Sintaxe|Assunto retirado/);
  await page.getByRole('button', { name: 'Meu ciclo' }).click();
  await expect(page.locator('.blocos li', { hasText: 'Crase' })).not.toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/Sintaxe|Assunto retirado/);

  await abrirEdicao(page, app);
  await expect(nomes).toHaveCount(1);
  await expect(nomes).toHaveValue('Crase');
  expect(registrosDe(app)).toEqual(registros);
  expect(retirados(app)).toEqual([sintaxe.id]);
});

test('E04-REQ-29: em uma aba, "Desfazer" e salvar mantém o assunto e os registros; excluído e salvo, a barra some', async ({ page, app }) => {
  const { registros, sintaxe } = await comRegistros(app);
  await abrirEdicao(page, app);
  await excluirSintaxe(page);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await salvarEdital(page);
  expect((await assuntosDe(app))[0]).toEqual(sintaxe);
  expect(registrosDe(app)).toEqual(registros);

  await excluirSintaxe(page);
  await salvarEdital(page);
  await expect(page.getByRole('button', { name: 'Desfazer' })).toHaveCount(0);
  expect((await assuntosDe(app)).map((a: any) => a.nome)).toEqual(['Crase']);
  expect(retirados(app)).toEqual([sintaxe.id]);
  expect(registrosDe(app)).toEqual(registros);
});

test('E04-REQ-29: em duas abas, "Desfazer" e salvar na aba antiga devolve o assunto retirado com os registros', async ({ page, context, app }) => {
  const { registros, sintaxe } = await comRegistros(app);
  const antiga = await context.newPage();
  await abrirEdicao(antiga, app);

  await abrirEdicao(page, app);
  await excluirSintaxe(page);
  await salvarEdital(page);
  expect(retirados(app)).toEqual([sintaxe.id]);

  await excluirSintaxe(antiga);
  await antiga.getByRole('button', { name: 'Desfazer' }).click();
  await salvarEdital(antiga);
  expect((await assuntosDe(app))[0]).toEqual(sintaxe);
  expect(retirados(app)).toEqual([]);
  expect(registrosDe(app)).toEqual(registros);
});

// Ticket 5.3: aba esquecida no primeiro acesso, com o cadastro já concluído em outra ----------

const TEXTO_AVISO =
  'O cadastro foi concluído enquanto esta tela estava aberta.' +
  'O que você acabou de mudar aqui não foi salvo. Para mudar o cadastro, vá para a tela inicial e use “Editar cadastro”.' +
  'Ir para a tela inicial';
const aviso = (p: Page) => p.getByRole('alert').filter({ hasText: 'O cadastro foi concluído' });
const naoSalvou = (p: Page) => p.getByRole('alert').filter({ hasText: 'Não consegui salvar.' });
const faltaIsto = (p: Page) => p.getByRole('heading', { name: 'Falta isto para concluir' });
const inicio = (p: Page) => p.getByRole('heading', { name: 'Próximo bloco' });
const passo3 = (p: Page) => p.getByRole('heading', { name: 'Como é a sua semana?' });
const concluirNaTela = (p: Page) => p.getByRole('button', { name: 'Concluir cadastro' }).click();
const irAoInicio = (p: Page) => p.getByRole('button', { name: 'Ir para a tela inicial' }).click();
const foto = async (app: App) => ({ cadastro: await app.ler(), registros: consultar(app, 'SELECT * FROM registro_bloco ORDER BY id') });

/** Só o aviso da conclusão, com a barra (INV-11) em 37%. */
async function soOAviso(p: Page) {
  await expect(aviso(p)).toHaveCount(1);
  await expect(aviso(p)).toHaveText(TEXTO_AVISO);
  await expect(naoSalvou(p)).toHaveCount(0);
  await expect(p.getByRole('button', { name: 'Tentar de novo' })).toHaveCount(0);
  await expect(faltaIsto(p)).toHaveCount(0);
  await expect(p.locator('header.barra')).toHaveText('Edital fechado: 37%');
}

/** Grava pela API pesos 30 e 10, prova e semana. */
async function completar(app: App) {
  const { edital } = await app.ler();
  await app.put('edital', { modo: 'aba', edital: edital.map((m: any, i: number) => ({ ...m, peso: [30, 10][i] })) });
  await app.put('prova', { modo: 'aba', data: dia(90) });
  await app.put('semana', {
    modo: 'aba',
    semana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ tipo: 'sono', dia: d, inicio: 1380, fim: 420 })),
    limites: Array(7).fill(60),
  });
}

/** Abre o primeiro acesso com A e B, sem peso, prova nem semana; ou com tudo preenchido. */
async function abaAntiga(p: Page, app: App, completa: boolean) {
  const m = (nome: string, topicos: string[]) => ({
    nome,
    peso: null,
    faixaBase: false,
    assuntos: [{ nome: `Assunto ${nome}`, topicos: topicos.map((t) => ({ nome: t })) }],
  });
  await app.put('edital', { modo: 'rascunho', edital: [m('A', ['a1', 'a2', 'a3']), m('B', ['b1', 'b2'])] });
  if (completa) await completar(app);
  await p.goto(app.url);
  await expect(nomeMateria(p).first()).toHaveValue('A');
}

/** Fecha a1 e b1: 37%. Com o app aberto, porque `noBanco` o reiniciaria em outra porta. */
function fecharTopicos(app: App) {
  const db = new DatabaseSync(app.dbPath);
  for (const t of ['a1', 'b1'])
    db.exec(`INSERT INTO registro_bloco (assunto_id, topico_id, atividade, tempo_tipo, iniciado_em, minutos, novas, novas_certas)
             SELECT assunto_id, id, 'questoes', 'ativo', '${dia(0)}T08:00:00', 30, 10, 7 FROM topico WHERE nome = '${t}'`);
  db.close();
}

/** Por fora da aba aberta: completa, conclui e registra. De volta à janela, a barra marca 37%. Devolve o que ficou gravado. */
async function concluirPorFora(p: Page, app: App) {
  await completar(app);
  expect((await fetch(`${app.url}/api/cadastro/concluir`, { method: 'POST' })).status).toBe(200);
  fecharTopicos(app);
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(p.locator('header.barra')).toHaveText('Edital fechado: 37%');
  return foto(app);
}

/** Conta os pedidos de conclusão feitos pela tela. */
function contarConclusoes(p: Page) {
  const c = { n: 0 };
  p.on('request', (r) => {
    if (r.url().endsWith('/api/cadastro/concluir')) c.n++;
  });
  return c;
}

/** Segura os pedidos da rota até `soltar`; com `depois`, o servidor já os atendeu; com `perder`, a resposta se perde. `chegou`: há um preso. */
async function reter(p: Page, rota: string, depois = false, perder = false) {
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  let avisar = () => {};
  const chegou = new Promise<void>((ok) => (avisar = ok));
  await p.route(rota, async (r) => {
    const resposta = depois ? await r.fetch() : null;
    avisar();
    await espera;
    if (perder) await r.abort();
    else if (resposta) await r.fulfill({ response: resposta });
    else await r.continue();
  });
  return { soltar, chegou };
}

/** "Editar cadastro" com o que está gravado, sem avisos. */
async function edicaoComOGravado(p: Page) {
  await expect(p.getByRole('heading', { name: 'Seu cadastro' })).toBeVisible();
  await expect(p.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);
  await expect(nomeMateria(p)).toHaveCount(2);
  await expect(nomeMateria(p).nth(0)).toHaveValue('A');
  await expect(nomeMateria(p).nth(1)).toHaveValue('B');
  await expect(p.getByRole('textbox', { name: 'Peso de A' })).toHaveValue('30');
  await expect(p.getByRole('textbox', { name: 'Peso de B' })).toHaveValue('10');
  await p.getByRole('tab', { name: 'Data da prova' }).click();
  await expect(p.locator('#data')).toHaveValue(dia(90));
  await p.getByRole('tab', { name: 'Semana-tipo' }).click();
  for (const d of [0, 1, 2, 3, 4, 5, 6]) await expect(p.locator(`#limite-${d}`)).toHaveValue('1 h');
  await expect(p.getByRole('button', { name: /^Sono de .*Alterar$/ })).not.toHaveCount(0);
  await expect(p.getByRole('button', { name: /^Trabalho de .*Alterar$/ })).toHaveCount(0);
  await expect(p.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);
}

test('E05-REQ-22: mudar o nome na aba antiga avisa, mantém o foco e o digitado, e nada muda no banco', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  const gravado = await concluirPorFora(page, app);
  await nomeMateria(page).first().fill('A mudada');
  await page.keyboard.press('Tab');
  await soOAviso(page);
  await expect(nomeMateria(page).first()).toHaveValue('A mudada');
  await expect(page.getByRole('textbox', { name: 'Peso de A mudada' })).toBeFocused();
  expect(await foto(app)).toEqual(gravado);
  // Desfazer a mudança à mão não gera pedido, mas o aviso continua.
  await nomeMateria(page).first().fill('A');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(200);
  await soOAviso(page);
});

test('E05-REQ-22: o aviso vale nos passos 2 e 3 e fica, um só, ao trocar de passo e mudar outra coisa', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  const gravado = await concluirPorFora(page, app);
  await passo(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(30));
  await soOAviso(page);
  await expect(page.locator('#data')).toBeFocused();
  await expect(page.locator('#data')).toHaveValue(dia(30));

  await passo(page, 'Semana-tipo').click();
  await soOAviso(page);
  await page.getByRole('button', { name: 'Todos os dias' }).click();
  await page.locator('#f-inicio').fill('08:00');
  await page.locator('#f-fim').fill('09:00');
  const recusa = page.waitForResponse('**/api/cadastro/semana');
  await page.getByRole('button', { name: 'Adicionar faixa' }).click();
  expect((await recusa).status()).toBe(422);
  await expect(page.getByRole('button', { name: /08:00–09:00.*Alterar$/ })).toHaveCount(7);
  await soOAviso(page);
  await passo(page, 'Data da prova').click();
  await soOAviso(page);
  await expect(page.locator('#data')).toHaveValue(dia(30));
  expect(await foto(app)).toEqual(gravado);
});

test('E05-REQ-22: no passo 3, a primeira mudança já traz o aviso', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  const gravado = await concluirPorFora(page, app);
  await passo(page, 'Semana-tipo').click();
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toHaveText(TEXTO_AVISO);
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect(page.locator('#limite-1')).toHaveValue('2');
  await expect(page.locator('#limite-2')).toBeFocused();
  expect(await foto(app)).toEqual(gravado);
});

test('E05-REQ-22: o aviso toma o lugar de "Não consegui salvar."', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  await page.route('**/api/cadastro/edital', (r) => r.abort());
  await nomeMateria(page).first().fill('A mudada');
  await page.keyboard.press('Tab');
  await expect(naoSalvou(page)).toBeVisible();
  const gravado = await concluirPorFora(page, app);
  await page.unroute('**/api/cadastro/edital');
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await soOAviso(page);
  await expect(nomeMateria(page).first()).toHaveValue('A mudada');
  expect(await foto(app)).toEqual(gravado);
});

for (const completa of [true, false]) {
  test(`E05-REQ-22: com o aviso à vista, "Concluir cadastro" só leva o foco a ele (aba ${completa ? 'completa' : 'com faltas'})`, async ({ page, app }) => {
    await abaAntiga(page, app, completa);
    const gravado = await concluirPorFora(page, app);
    const conclusoes = contarConclusoes(page);
    await nomeMateria(page).first().fill('A mudada');
    await page.keyboard.press('Tab');
    await expect(aviso(page)).toBeVisible();
    await passo(page, 'Semana-tipo').click();
    await concluirNaTela(page);
    await expect(aviso(page)).toBeFocused();
    await soOAviso(page);
    await expect(passo3(page)).toBeVisible();
    await expect(faltaIsto(page)).toHaveCount(0);
    expect(conclusoes.n).toBe(0);
    expect(await foto(app)).toEqual(gravado);
  });
}

test('E05-REQ-22: "Concluir cadastro" com a última mudança ainda em envio, e recusada, leva ao aviso', async ({ page, app }) => {
  await abaAntiga(page, app, true);
  const gravado = await concluirPorFora(page, app);
  const conclusoes = contarConclusoes(page);
  await passo(page, 'Semana-tipo').click();
  const envio = await reter(page, '**/api/cadastro/semana');
  await page.locator('#limite-1').fill('2');
  await concluirNaTela(page);
  await envio.chegou;
  await expect(aviso(page)).toHaveCount(0);
  envio.soltar();
  await expect(aviso(page)).toBeFocused();
  await expect(aviso(page)).toHaveText(TEXTO_AVISO);
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect(passo3(page)).toBeVisible();
  await expect(page.locator('#limite-1')).toHaveValue('2');
  expect(conclusoes.n).toBe(0);
  expect(await foto(app)).toEqual(gravado);
});

test('E05-REQ-22: "Ir para a tela inicial" abre o que está gravado; "Editar cadastro" não traz o digitado', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  const gravado = await concluirPorFora(page, app);
  await nomeMateria(page).first().fill('A mudada');
  await page.keyboard.press('Tab');
  await passo(page, 'Data da prova').click();
  await page.locator('#data').fill(dia(30));
  await soOAviso(page);
  await irAoInicio(page);
  await expect(inicio(page)).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: /./ })).toHaveCount(0);
  await expect(page.locator('header.barra')).toHaveText('Edital fechado: 37%');
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await edicaoComOGravado(page);
  expect(await foto(app)).toEqual(gravado);
});

test('E05-REQ-22: se a leitura falhar na saída, "Não consegui abrir seu cadastro"; "Tentar de novo" abre a tela inicial', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  await concluirPorFora(page, app);
  await nomeMateria(page).first().fill('A mudada');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toBeVisible();
  await page.route('**/api/cadastro', (r) => r.abort());
  await irAoInicio(page);
  await expect(page.getByRole('heading', { name: 'Não consegui abrir seu cadastro' })).toBeVisible();
  await expect(page.locator('header.barra')).toHaveText('Edital fechado: 37%');
  await page.unroute('**/api/cadastro');
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(inicio(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
});

test('E05-REQ-22: recusa que chega depois da saída não mostra aviso em "Editar cadastro"', async ({ page, app }) => {
  await abaAntiga(page, app, true);
  await concluirPorFora(page, app);
  await passo(page, 'Semana-tipo').click();
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toBeVisible();
  const envio = await reter(page, '**/api/cadastro/semana');
  // O campo com foco grava ao clicar na saída.
  await page.locator('#limite-2').fill('3');
  await irAoInicio(page);
  await envio.chegou;
  await expect(inicio(page)).toBeVisible();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Seu cadastro' })).toBeVisible();
  const recusa = page.waitForResponse('**/api/cadastro/semana');
  envio.soltar();
  expect((await recusa).status()).toBe(422);
  await page.waitForTimeout(200);
  await edicaoComOGravado(page);
});

test('aba antiga sem mudança: completa, "Concluir cadastro" abre a tela inicial, sem aviso', async ({ page, app }) => {
  await abaAntiga(page, app, true);
  await concluirPorFora(page, app);
  await passo(page, 'Semana-tipo').click();
  await concluirNaTela(page);
  await expect(inicio(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
});

test('aba antiga sem mudança: com faltas, mostra o que falta; o aviso vem na primeira mudança', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  const gravado = await concluirPorFora(page, app);
  await passo(page, 'Semana-tipo').click();
  await concluirNaTela(page);
  await expect(faltaIsto(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
  await passo(page, 'Edital').click();
  await page.getByRole('textbox', { name: 'Peso de A' }).fill('5');
  await page.keyboard.press('Tab');
  await soOAviso(page);
  expect(await foto(app)).toEqual(gravado);
});

test('rascunho recusado por outro motivo continua em "Não consegui salvar.", e "Tentar de novo" grava', async ({ page, app }) => {
  await abaAntiga(page, app, false);
  await page.route('**/api/cadastro/edital', (r) => r.fulfill({ status: 422, json: { erros: ['Outro motivo.'] } }));
  await nomeMateria(page).first().fill('A mudada');
  await page.keyboard.press('Tab');
  await expect(naoSalvou(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
  await page.unroute('**/api/cadastro/edital');
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect.poll(async () => (await app.ler()).edital[0].nome).toBe('A mudada');
});

/** "Concluir cadastro" nesta aba, com a resposta presa depois de gravada; com `perder`, ela nunca chega. */
async function concluindo(p: Page, app: App, perder = false) {
  await abaAntiga(p, app, true);
  await passo(p, 'Semana-tipo').click();
  const resposta = await reter(p, '**/api/cadastro/concluir', true, perder);
  await concluirNaTela(p);
  await resposta.chegou;
  return { ...resposta, gravado: await foto(app) };
}

test('E05-REQ-22: mudança durante o "Concluir cadastro", no campo ainda com foco: fica no passo 3, com o aviso', async ({ page, app }) => {
  const { soltar, gravado } = await concluindo(page, app);
  expect(gravado.cadastro.concluido).toBe(true);
  await page.locator('#limite-1').fill('2');
  await expect(page.locator('#limite-1')).toBeFocused();
  soltar();
  await expect(aviso(page)).toBeFocused();
  await expect(aviso(page)).toHaveText(TEXTO_AVISO);
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect(passo3(page)).toBeVisible();
  await expect(page.locator('#limite-1')).toHaveValue('2');
  expect(await foto(app)).toEqual(gravado);
  await irAoInicio(page);
  await expect(inicio(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
});

test('E05-REQ-22: mudança já recusada quando chega a resposta do "Concluir cadastro": fica no passo 3', async ({ page, app }) => {
  const { soltar, gravado } = await concluindo(page, app);
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toBeVisible();
  await expect(page.locator('#limite-2')).toBeFocused();
  soltar();
  await expect(aviso(page)).toBeFocused();
  await expect(passo3(page)).toBeVisible();
  await expect(page.locator('#limite-1')).toHaveValue('2');
  expect(await foto(app)).toEqual(gravado);
});

test('mudança durante o "Concluir cadastro" que falha por outro motivo: "Não consegui salvar.", e tentar de novo leva ao aviso', async ({ page, app }) => {
  const { soltar, gravado } = await concluindo(page, app);
  await page.route('**/api/cadastro/semana', (r) => r.abort());
  await page.locator('#limite-1').fill('2');
  soltar();
  await expect(naoSalvou(page)).toBeVisible();
  await expect(aviso(page)).toHaveCount(0);
  await expect(passo3(page)).toBeVisible();
  await expect(page.locator('#limite-1')).toBeFocused();
  await expect(page.locator('#limite-1')).toHaveValue('2');
  await page.unroute('**/api/cadastro/semana');
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(aviso(page)).toBeFocused();
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect(passo3(page)).toBeVisible();
  expect(await foto(app)).toEqual(gravado);
});

test('a resposta atrasada do "Concluir cadastro" não tira o usuário de "Editar cadastro"', async ({ page, app }) => {
  const { soltar } = await concluindo(page, app);
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await irAoInicio(page);
  await expect(inicio(page)).toBeVisible();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  const resposta = page.waitForResponse('**/api/cadastro/concluir');
  soltar();
  await resposta;
  await page.waitForTimeout(200);
  await edicaoComOGravado(page);
});

test('E05-REQ-22: resposta do "Concluir cadastro" perdida, com a mudança já recusada: foco no aviso, no passo 3', async ({ page, app }) => {
  const { soltar } = await concluindo(page, app, true);
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toBeVisible();
  soltar();
  await expect(aviso(page)).toBeFocused();
  await expect(naoSalvou(page)).toHaveCount(0);
  await expect(passo3(page)).toBeVisible();
});

test('a perda da resposta do "Concluir cadastro" depois da saída não mostra aviso em "Editar cadastro"', async ({ page, app }) => {
  const { soltar } = await concluindo(page, app, true);
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await irAoInicio(page);
  await expect(inicio(page)).toBeVisible();
  await page.getByRole('button', { name: 'Editar cadastro' }).click();
  const perdida = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/cadastro/concluir'));
  soltar();
  await perdida;
  await page.waitForTimeout(200);
  await edicaoComOGravado(page);
});

test('E05-REQ-22: "Concluir cadastro" recusado, com a mudança já recusada: foco no aviso, sem a lista de faltas', async ({ page, app }) => {
  await abaAntiga(page, app, true);
  await concluirPorFora(page, app);
  await passo(page, 'Semana-tipo').click();
  let soltar = () => {};
  const espera = new Promise<void>((ok) => (soltar = ok));
  await page.route('**/api/cadastro/concluir', async (r) => {
    await espera;
    await r.fulfill({ status: 422, json: { erros: ['Falta algo.'] } });
  });
  const pedido = page.waitForRequest('**/api/cadastro/concluir');
  await concluirNaTela(page);
  await pedido;
  await page.locator('#limite-1').fill('2');
  await page.keyboard.press('Tab');
  await expect(aviso(page)).toBeVisible();
  soltar();
  await expect(aviso(page)).toBeFocused();
  await soOAviso(page);
  await expect(passo3(page)).toBeVisible();
});
