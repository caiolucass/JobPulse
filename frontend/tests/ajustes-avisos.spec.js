import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

test('ajustes em uma coluna, na ordem do índice e sem misturar assuntos', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#ajustes');
  const panels = page.locator('.ajustes .pagina > .bloco');
  await expect(panels.first()).toBeVisible();
  const boxes = await panels.evaluateAll((items) =>
    items.map((item) => {
      const box = item.getBoundingClientRect();
      return { id: item.id, x: box.x, y: box.y, width: box.width };
    }),
  );
  expect(boxes.map(({ id }) => id)).toEqual([
    'conta',
    'notificacoes',
    'ia',
    'kit',
    'inst',
    'acessibilidade',
    'dados',
    'cookies',
  ]);
  for (let index = 1; index < boxes.length; index += 1) {
    expect(Math.abs(boxes[index].x - boxes[0].x)).toBeLessThan(2);
    expect(boxes[index].y).toBeGreaterThan(boxes[index - 1].y);
  }
  await expect(page.getByRole('heading', { name: 'O que você quer receber' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Como chega' })).toBeVisible();
});

test('candidatura: passos alinhados, mesma largura e número uma vez só', async ({ page }) => {
  const documents = createDocuments();
  documents['candidaturas/v1'] = {
    carta: 'Olá, time.',
    respostas: [{ pergunta: 'Por que esta vaga?', resposta: 'Porque combina.' }],
    confirmar: ['Pretensão salarial'],
    alertas: [],
    criado: '2026-12-25T10:00:00.000Z',
  };
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vaga-v1');
  await page.getByRole('tab', { name: 'Candidatura' }).click();
  const actions = page.locator('.passos-candidatura .passo-acao > :is(button, a.btn)');
  await expect(actions).toHaveCount(4);
  await expect(page.locator('.passo-numero')).toHaveText(['1', '2', '3', '4']);
  await expect(page.getByRole('button', { name: 'Gerar o currículo da vaga', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copiar carta e respostas', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Já enviei', exact: true })).toBeVisible();
  const boxes = await actions.evaluateAll((items) =>
    items.map((item) => {
      const box = item.getBoundingClientRect();
      return { x: box.x, width: box.width };
    }),
  );
  for (const box of boxes.slice(1)) {
    expect(Math.abs(box.x - boxes[0].x)).toBeLessThan(2);
    expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(2);
  }
});

test('administração: botões Remover alinhados numa coluna, desktop e mobile', async ({ page }) => {
  await fakeServer(page, {
    user: { ...ANA, owner: true, role: 'admin' },
    documents: createDocuments(),
    allowedEmails: [
      { email: 'ana@exemplo.com', removable: false, owner: true },
      { email: 'bia@exemplo.com', removable: true, owner: false },
      { email: 'nome.bem.mais.longo@exemplo.com', removable: true, owner: false },
      { email: 'curto@exemplo.com', removable: true, owner: false },
    ],
  });
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#ajustes');
    const panel = page.locator('#acesso');
    const lista = panel.locator('details.lista-usuarios');
    if (!(await lista.evaluate((item) => item.open))) await lista.locator('summary').click();
    const buttons = panel.locator('.lista-usuarios .itens button');
    await expect(buttons).toHaveCount(3);
    await expect(buttons.first()).toBeVisible();
    const boxes = await buttons.evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect();
        return { x: box.x, right: box.right, width: box.width };
      }),
    );
    for (const box of boxes.slice(1)) {
      expect(Math.abs(box.x - boxes[0].x)).toBeLessThan(2);
      expect(Math.abs(box.right - boxes[0].right)).toBeLessThan(2);
      expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(2);
    }
  }
});
