import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const box = async (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, right: rect.right, bottom: rect.bottom };
    });
const noOverflow = async (page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('vagas desktop: largura útil, lista e detalhe alinhados', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vaga-v1');
  await expect(page.locator('#detalhe')).toBeVisible();
  const main = await box(page, 'main');
  const lado = await box(page, '#v-vagas .lado');
  const detalhe = await box(page, '#detalhe');
  // Lista + detalhe ocupam a largura útil (sem coluna estreita flutuando).
  expect(detalhe.right - lado.x).toBeGreaterThan(main.width * 0.9);
  expect(lado.width).toBeGreaterThanOrEqual(400);
  expect(detalhe.width).toBeGreaterThan(560);
  expect(Math.abs(lado.y - detalhe.y)).toBeLessThanOrEqual(2);
  await noOverflow(page);
});

test('vagas mobile: uma coluna sem estourar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await expect(page.locator('#lista')).toBeVisible();
  const lista = await box(page, '#lista');
  expect(lista.width).toBeGreaterThan(320);
  await noOverflow(page);
});

test('currículo: folha alinhada ao formulário, desktop e mobile', async ({ page }) => {
  const documents = createDocuments();
  documents['config/perfil'] = {
    ...documents['config/perfil'],
    cv: '# Ana Souza\nDev Java Sênior · Recife\n\n## Resumo\nBackend com Java e Spring.\n\n## Experiência\n### Acme\n- APIs com Kafka',
  };
  await fakeServer(page, { user: ANA, documents });
  for (const viewport of [
    { width: 1440, height: 1000 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#curriculo');
    await expect(page.locator('.cv')).toBeVisible();
    const form = await box(page, '#fPerfil');
    const folha = await box(page, '.cv');
    expect(Math.abs(folha.x - form.x)).toBeLessThanOrEqual(2);
    expect(folha.width).toBeLessThanOrEqual(form.width + 2);
    expect(folha.right).toBeLessThanOrEqual(form.right + 2);
    await noOverflow(page);
  }
});

test('relógio do resumo: painel no fluxo, números sem sobrepor', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/#notificacoes');
    await page.getByRole('button', { name: 'Abrir relógio' }).click();
    const panel = page.locator('.relogio-painel');
    await expect(panel).toBeVisible();
    const panelBox = await box(page, '.relogio-painel');
    const pickerBox = await box(page, '.relogio-resumo');
    // Painel abaixo do campo, sem cobrir o seletor de hora.
    expect(panelBox.y).toBeGreaterThanOrEqual(pickerBox.bottom - 1);
    expect(panelBox.x).toBeGreaterThanOrEqual(0);
    expect(panelBox.right).toBeLessThanOrEqual(viewport.width);
    const numbers = await page.locator('.relogio-numero').evaluateAll((items) =>
      items.map((item) => {
        const rect = item.getBoundingClientRect();
        return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom };
      }),
    );
    expect(numbers).toHaveLength(12);
    for (let i = 0; i < numbers.length; i++) {
      for (let j = i + 1; j < numbers.length; j++) {
        const a = numbers[i];
        const b = numbers[j];
        const dx = (a.x + a.right) / 2 - (b.x + b.right) / 2;
        const dy = (a.y + a.bottom) / 2 - (b.y + b.bottom) / 2;
        expect(Math.hypot(dx, dy), `números ${i} e ${j} sobrepostos`).toBeGreaterThanOrEqual(44);
      }
    }
    await noOverflow(page);
    await page.getByRole('button', { name: 'Pronto' }).click();
  }
});
