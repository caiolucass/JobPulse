import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Padrão visual da referência: coluna centralizada, navegação no topo,
// rodapé inteiro visível e guia como documento.
test('design: login, guia e currículo na mesma coluna, sem menu lateral', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();
  const porta = await page.locator('main.porta').boundingBox();
  expect(porta.width).toBeLessThanOrEqual(1216 + 1);
  expect(porta.x).toBeGreaterThan(80);
  const radar = await page.locator('.porta-arte .radar').boundingBox();
  expect(radar.width).toBeLessThanOrEqual(180);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/login.png` });

  await page.getByRole('link', { name: 'Ver como funciona: guia rápido' }).click();
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
  const indice = await page.locator('.guia-indice').boundingBox();
  const secao = await page.locator('.guia-secao').first().boundingBox();
  expect(indice.x + indice.width).toBeLessThanOrEqual(secao.x);
  expect(secao.width).toBeLessThan(900);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia.png` });
});

test('design: currículo alinhado e rodapé inteiro na tela', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  // navegação na barra superior, sem menu lateral
  const nav = await page.getByRole('navigation', { name: 'Principal' }).boundingBox();
  expect(nav.y).toBeLessThan(64);
  await page.click('nav a[href="#curriculo"]');
  await expect(page.getByRole('heading', { name: 'Seu currículo base' })).toBeVisible();
  const main = await page.locator('main').boundingBox();
  expect(main.width).toBeLessThanOrEqual(1216 + 1);
  expect(main.x).toBeGreaterThan(80);
  const rodape = await page.locator('.rodape-marca').boundingBox();
  expect(rodape.x).toBeGreaterThanOrEqual(main.x);
  await expect(page.getByText('Prepara cada candidatura. Quem envia é você.')).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo.png` });
});
