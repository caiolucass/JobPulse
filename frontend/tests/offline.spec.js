import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

async function openJob(page) {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
}

test('sem chave nem conta de IA: analisa, gera o PDF e prepara a candidatura', async ({ page }) => {
  await openJob(page);
  await expect(page.locator('#iaFonte')).toHaveValue('offline');
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await expect(page.locator('#painel')).toContainText('Modo sem IA, grátis');
  const skills = page.getByRole('region', { name: 'O que a vaga pede' });
  await expect(skills).toContainText('Dá para destacar');
  await expect(skills.getByRole('list').last()).toHaveText('Kafka');
  await page.click('#bAnalisar');
  await expect(page.locator('.nota')).toContainText('requisitos técnicos');
  if (process.env.SCREENSHOTS)
    await skills.screenshot({ path: `${process.env.SCREENSHOTS}/habilidades.png`, animations: 'disabled' });
  await page.click('#t-resume');
  await expect(page.locator('#painel .aviso')).toContainText('Kafka');
  await page.click('#bGerar');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  await page.click('#t-application');
  await page.click('#bKit');
  await expect(page.locator('#carta')).toHaveValue(/Olá, time da Acme!/);
});

test('IA sem saldo: diz o motivo e entrega a versão sem IA', async ({ page, context }) => {
  await openJob(page);
  await context.route('https://api.anthropic.com/v1/messages', (route) =>
    route.fulfill({
      status: 400,
      headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
      json: { type: 'error', error: { type: 'invalid_request_error', message: 'Your credit balance is too low.' } },
    }),
  );
  await page.selectOption('#iaFonte', 'anthropic');
  await page.fill('#iaChave', 'chave-de-teste');
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await page.click('#bAnalisar');
  await expect(page.locator('#painel .aviso')).toContainText('sem saldo');
  await expect(page.locator('#painel .aviso')).toContainText('Fiz esta versão sem IA.');
  await expect(page.locator('.nota')).toContainText('requisitos técnicos');
});
