import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const findRunningAnimations = () =>
  document.getAnimations().filter((animation) => animation.playState === 'running').length;

async function openJobs(page) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/');
  await expect(page.locator('#l-v3')).toBeVisible();
  return server;
}

test('o destaque diz quantas vagas combinam', async ({ page }) => {
  await openJobs(page);
  await expect(page.locator('.destaque')).toContainText('Ana');
  await expect(page.locator('.destaque')).toContainText('2 vagas combinam com o seu perfil.');
  await expect(page.locator('.achado')).toHaveCount(2);
});

test('nada fica se mexendo sozinho por mais de 5 segundos', async ({ page }) => {
  await openJobs(page);
  await page.waitForTimeout(5000);
  expect(await page.evaluate(findRunningAnimations)).toBe(0);
});

test('menos movimento: a escolha vale na hora e continua depois de recarregar', async ({ page }) => {
  await openJobs(page);
  await page.click('nav a[href="#ajustes"]');
  await page.selectOption('#movimento', 'menos');
  await page.reload();
  await expect(page.locator('#movimento')).toHaveValue('menos');
  await page.click('nav a[href="#vagas"]');
  expect(await page.evaluate(findRunningAnimations)).toBe(0);
  await expect(page.locator('.cartoes li').first()).toHaveCSS('opacity', '1');
});

test('a tela larga é aproveitada', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await openJobs(page);
  for (const name of ['vagas', 'curriculo', 'avisos', 'ajustes']) {
    await page.click(`nav a[href="#${name}"]`);
    await page.waitForTimeout(600);
    const { width } = await page.locator('main section').first().boundingBox();
    expect(width, name).toBeGreaterThan(1500);
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/larga-${name}.png` });
  }
});
