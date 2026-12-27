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
  expect(boxes.map(({ id }) => id)).toEqual(['conta', 'ia', 'kit', 'inst', 'acessibilidade', 'dados', 'cookies']);
  for (let index = 1; index < boxes.length; index += 1) {
    expect(Math.abs(boxes[index].x - boxes[0].x)).toBeLessThan(2);
    expect(boxes[index].y).toBeGreaterThan(boxes[index - 1].y);
  }
  // Preferências de aviso não moram mais em Ajustes: têm aba própria.
  await expect(page.getByRole('heading', { name: 'O que você quer receber' })).toHaveCount(0);
  await expect(page.locator('#preferencias-avisos')).toHaveCount(0);
});

test('abas separadas: Notificações junta histórico e preferências; endereço antigo cai nela', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await expect(page.getByRole('link', { name: /Notificações/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ajustes/ })).toBeVisible();
  await page.click('nav a[href="#notificacoes"]');
  await expect(page.getByRole('heading', { name: 'Notificações', level: 1 })).toBeVisible();
  await expect(page.getByText('Nova vaga que combina com você').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'O que você quer receber' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Como chega' })).toBeVisible();
  await expect(page.locator('#emailAvisos')).toBeVisible();
  await page.getByRole('button', { name: 'Ligar ou mudar os avisos' }).click();
  await expect(page.locator('#h-preferencias-avisos')).toBeFocused();
  await page.locator('#emailAvisos').focus();
  await expect(page.locator('#emailAvisos')).toBeFocused();
  // Ajustes continua sem a seção de avisos.
  await page.click('nav a[href="#ajustes"]');
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
  await expect(page.locator('#emailAvisos')).toHaveCount(0);
  // Endereço antigo continua valendo.
  await page.goto('/#avisos');
  await expect(page.getByRole('heading', { name: 'Notificações', level: 1 })).toBeVisible();
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('#notificacoes');
  // Endereço artesanal não trava a abertura: cai em Vagas com aviso genérico.
  await page.goto('/#constructor');
  await expect(page.getByRole('heading', { name: 'Vagas', level: 1 })).toBeVisible();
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
