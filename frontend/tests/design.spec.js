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

test('design: roxo, preto e verde, rodapé e ícones alinhados, etapas em uma linha', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');

  const cores = await page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement);
    return ['--bg', '--cor', '--lima'].map((nome) => estilo.getPropertyValue(nome).trim());
  });
  expect(cores).toEqual(['#050308', '#a78bfa', '#4ade80']);

  const marca = await page.locator('.barra-topo .marca').boundingBox();
  const main = await page.locator('main').boundingBox();
  expect(Math.abs(marca.x - main.x)).toBeLessThanOrEqual(25);
  for (const seletor of ['.atalhos button', '.atalhos .cores']) {
    const caixas = await page.locator(seletor).evaluateAll((itens) =>
      itens.map((item) => {
        const caixa = item.getBoundingClientRect();
        return { largura: caixa.width, altura: caixa.height, y: caixa.y };
      }),
    );
    for (const caixa of caixas) {
      expect(caixa.largura).toBeGreaterThanOrEqual(44);
      expect(caixa.altura).toBeGreaterThanOrEqual(44);
      expect(Math.abs(caixa.y - caixas[0].y)).toBeLessThanOrEqual(1);
    }
  }

  const rodapeMarca = await page.locator('.rodape-marca').boundingBox();
  const rodapeNav = await page.locator('.rodape nav').boundingBox();
  const rodapeAno = await page.locator('.rodape-ano').boundingBox();
  expect(Math.abs(rodapeMarca.x - main.x)).toBeLessThanOrEqual(25);
  expect(rodapeNav.x).toBeGreaterThan(rodapeMarca.x + rodapeMarca.width);
  expect(Math.abs(rodapeNav.y - rodapeMarca.y)).toBeLessThanOrEqual(8);
  expect(rodapeAno.y).toBeGreaterThan(rodapeMarca.y + rodapeMarca.height);

  await page.click('nav a[href="#vagas"]');
  await page.locator('.cartao').first().click();
  const etapas = await page.locator('.etapa-chip').evaluateAll((itens) =>
    itens.map((item) => {
      const caixa = item.getBoundingClientRect();
      return { y: caixa.y, altura: caixa.height };
    }),
  );
  expect(etapas).toHaveLength(6);
  for (const etapa of etapas) expect(Math.abs(etapa.y - etapas[0].y)).toBeLessThanOrEqual(1);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/vagas-roxo.png` });
});
