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

const FAILURES = {
  'sem saldo': [400, 'invalid_request_error', 'Your credit balance is too low.', 'está sem saldo'],
  'com chave recusada': [401, 'authentication_error', 'invalid x-api-key', 'chave da IA foi recusada'],
  'fora do ar': [529, 'overloaded_error', 'Overloaded', 'não respondeu'],
};
for (const [name, [status, type, message, reason]] of Object.entries(FAILURES)) {
  test(`IA ${name}: o currículo sai do mesmo jeito, sem erro na tela`, async ({ page, context }) => {
    await openJob(page);
    let calls = 0;
    await context.route('https://api.anthropic.com/v1/messages', (route) => {
      calls++;
      return route.fulfill({
        status,
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        json: { type: 'error', error: { type, message } },
      });
    });
    await page.selectOption('#iaFonte', 'anthropic');
    await page.fill('#iaChave', 'chave-de-teste');
    await page.locator('#fIA button.p').click();
    await page.click('nav a[href="#vagas"]');
    await page.click('#l-v1');
    await page.click('#t-resume');
    await page.click('#bGerar');
    await expect(page.getByRole('region', { name: 'Currículo gerado' })).toContainText('Java');
    await expect(page.locator('#painel')).toContainText(reason);
    await expect(page.locator('#painel')).not.toContainText('Adicione créditos');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    // o que só a pessoa resolve não é tentado de novo a cada vaga
    const before = calls;
    await page.click('#t-analysis');
    await page.click('#bAnalisar');
    await expect(page.locator('.nota')).toContainText('requisitos técnicos');
    if (status !== 529) expect(calls).toBe(before);
  });
}

test('Muse sem chave: nada é exigido, e dá para usar a IA pelo site dela', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openJob(page);
  await page.selectOption('#iaFonte', 'muse');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toHaveText('Sem chave, o próprio app faz tudo, de graça.');
  await expect(page.locator('#msgIA')).not.toHaveClass(/erro/);
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await page.click('#t-resume');
  await page.click('#bGerar');
  const resume = page.getByRole('region', { name: 'Currículo gerado' });
  await expect(resume).toContainText('Java');
  await page.getByText('Usar a minha IA, sem chave').click();
  await page.click('#bCopiarPedido');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Java');
  await page.click('#bUsarResposta');
  await expect(page.locator('#fResposta')).toBeFocused();
  await expect(page.locator('.minha-ia .erro')).toHaveText('Cole a resposta inteira da IA.');
  await page.fill('#fResposta', '# Ana\n\n## Resumo profissional\n\nResposta do Muse com 99% de Java. '.repeat(5));
  await expect(page.locator('.festa')).toHaveCount(0);
  if (process.env.SCREENSHOTS)
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/minha-ia.png`, fullPage: true });
  await page.click('#bUsarResposta');
  await expect(resume).toContainText('Resposta do Muse');
  await expect(page.locator('#painel')).toContainText('número 99%'); // o que não está no currículo base é apontado
});
